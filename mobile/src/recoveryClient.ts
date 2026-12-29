import {
  AESEncryptionKey,
  AESKeySize,
  CryptoDigestAlgorithm,
  CryptoEncoding,
  digestStringAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import { openJson, sealJson } from './backupCodec';
import { database, type Data } from './model';
import { accountKey as storageKey, SyncMessage, type RecoverySession } from './vault';

const context = new TextEncoder().encode('genie-account-recovery-v1');
const statusSchema = z.object({
  linked: z.boolean(),
  trusted: z.boolean(),
  copy: z
    .object({ id: z.uuid(), parts: z.number().int().min(1).max(384), created: z.number().int() })
    .nullable(),
});
export type AccountStatus = z.infer<typeof statusSchema>;
type Copy = NonNullable<AccountStatus['copy']>;
type Progress = (message: string) => void;
const stored = z.object({ id: z.uuid(), code: z.string().length(44) });

export async function forgetAccountKey() {
  await SecureStore.deleteItemAsync(storageKey);
}
async function remember(id: string, code: string) {
  await SecureStore.setItemAsync(storageKey, JSON.stringify({ id, code }), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}
export async function savedCode(id: string) {
  const raw = await SecureStore.getItemAsync(storageKey);
  if (!raw) return;
  const value = stored.parse(JSON.parse(raw));
  return value.id === id ? value.code : undefined;
}
export async function accountStatus({ call }: RecoverySession) {
  const result = statusSchema.parse(await call('account.status', {}));
  if (!result.linked) throw new SyncMessage('Disconnect and sign in again to continue.');
  return result;
}
export async function prepareRecovery(data: Data) {
  const proof = await (await AESEncryptionKey.generate(AESKeySize.AES256)).encoded('base64');
  const verifier = await digestStringAsync(CryptoDigestAlgorithm.SHA256, proof, {
    encoding: CryptoEncoding.BASE64,
  });
  const { code, sealed } = await sealJson({ proof, data }, context, 8000000);
  return { code, sealed, verifier };
}
export async function upload(
  s: RecoverySession,
  previous: string,
  packet: Awaited<ReturnType<typeof prepareRecovery>>,
  progress: Progress,
) {
  const blocks = packet.sealed.match(/.{1,30000}/g)!;
  const { id } = z
    .object({ id: z.uuid() })
    .parse(
      await s.call('recovery.begin', { previous, parts: blocks.length, verifier: packet.verifier }),
    );
  for (const [part, body] of blocks.entries()) {
    progress('Uploading ' + (part + 1) + ' of ' + blocks.length);
    const result = await s.call('recovery.put', { id, part, body });
    if (result.part !== part) throw Error();
  }
  if ((await s.call('recovery.commit', { id })).id !== id) throw Error();
  await remember(id, packet.code);
}
export async function restore(s: RecoverySession, copy: Copy, code: string, progress: Progress) {
  const blocks: string[] = [];
  for (let part = 0; part < copy.parts; part++) {
    progress('Downloading ' + (part + 1) + ' of ' + copy.parts);
    const { body } = await s.call('recovery.get', { id: copy.id, part });
    blocks.push(z.string().min(1).max(30000).parse(body));
  }
  const packet = await openJson(blocks.join(''), code, context).catch(() => {
    throw new SyncMessage('Wrong recovery key or damaged backup. Nothing was replaced.');
  });
  const { data, proof } = z.object({ proof: z.string().length(44), data: database }).parse(packet);
  const result = await s.call('recovery.unlock', { id: copy.id, proof });
  if (result.trusted !== true) throw Error();
  await remember(copy.id, code.trim());
  return data;
}
async function pairingCode(challenge: string, wrapKey: string) {
  const hash = await digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    JSON.stringify(['genie-pair-v1', challenge, wrapKey]),
  );
  return hash.slice(0, 16).toUpperCase().match(/.{4}/g)!.join(' ');
}
export async function beginPair(s: RecoverySession, id: string) {
  const { challenge, expires } = z
    .object({ challenge: z.uuid(), expires: z.number().int() })
    .parse(await s.call('pair.begin', { id }));
  return { challenge, expires, code: await pairingCode(challenge, s.keys.wrapKey) };
}
export async function approvePair(s: RecoverySession, id: string, typed: string) {
  const code = await savedCode(id);
  if (!code) throw new SyncMessage('Unlock the current backup on this phone first.');
  const { requests } = z
    .object({
      requests: z.array(z.object({ challenge: z.uuid(), wrapKey: z.string().max(700) })).max(10),
    })
    .parse(await s.call('pair.pending', { id }));
  for (const { challenge, wrapKey } of requests) {
    if (
      (await pairingCode(challenge, wrapKey)).replace(/ /g, '') !==
      typed.toUpperCase().replace(/\s/g, '')
    )
      continue;
    const wrapped = await s.crypto.wrapRecovery(wrapKey, code);
    await s.call('pair.approve', { id, challenge, wrapped });
    return;
  }
  throw new SyncMessage('No matching request. Check the account, code and five-minute window.');
}
export async function claimPair(s: RecoverySession, copy: Copy, challenge: string, progress: Progress) {
  const result = await s.call('pair.claim', { id: copy.id, challenge });
  if (result.waiting) throw new SyncMessage('Waiting for approval on the trusted phone.');
  const wrapped = z.string().length(512).parse(result.wrapped);
  return restore(s, copy, await s.crypto.unwrapRecovery(wrapped), progress);
}
