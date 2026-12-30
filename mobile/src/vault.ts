import AsyncStorage from '@react-native-async-storage/async-storage';
import { bridge, endpoint, forgetBridgeKeys, serialise } from './vaultBridge';
import { digestStringAsync, CryptoDigestAlgorithm, CryptoEncoding } from 'expo-crypto';
import { z } from 'zod';
import { database, type Data } from './model';

type Box = { iv: string; wrappedKey: string; ciphertext: string };
export type CryptoModule = {
  keys(): Promise<{ verifyKey: string; wrapKey: string }>;
  uuid(): string;
  envelope(key: string, xray: string, action: string, payload: string): Promise<string>;
  seal(aad: string, value: string): Promise<Box>;
  open(aad: string, box: string): Promise<string>;
  wrapRecovery(publicKey: string, key: string): Promise<string>;
  unwrapRecovery(wrapped: string): Promise<string>;
  pack(value: string): Promise<string>;
  unpack(value: string): Promise<string>;
};
const native = bridge;
const origin = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '');
const server = process.env.EXPO_PUBLIC_API_PUBLIC_KEY?.trim();
const url = endpoint(origin);
export const supported = !!(native && server && url);
async function clearRecoveryKey() {
  if (forgetBridgeKeys) return forgetBridgeKeys();
  const store = require('expo-secure-store') as typeof import('expo-secure-store');
  await store.deleteItemAsync(accountKey);
}
export const accountKey = 'genie.account.recovery.v1';
const stateKey = 'genie.vault.v1';
const identity = z.object({
  xray: z.uuid(),
  root: z.uuid(),
  origin: z.string(),
  registered: z.boolean(),
  linked: z.boolean().optional(),
  version: z.number().int().nonnegative(),
});
const manifest = z.object({
  blocks: z.array(z.uuid()).max(360),
  digests: z.array(z.string().length(44)).max(360).optional(),
  when: z.string(),
  count: z.number().int().nonnegative(),
});
const record = z.object({
  id: z.uuid(),
  version: z.number().int().positive(),
  box: z.object({ iv: z.string(), wrappedKey: z.string(), ciphertext: z.string() }),
});
let running = false;
const reviews = new WeakMap<Data, { root: string; version: number }>();
export async function isLinked() {
  const raw = await AsyncStorage.getItem(stateKey);
  return !!raw && !!identity.parse(JSON.parse(raw)).linked;
}
export async function confirmReview(data: Data) {
  const accepted = reviews.get(data);
  if (!accepted) return;
  reviews.delete(data);
  const state = identity.parse(JSON.parse((await AsyncStorage.getItem(stateKey)) ?? 'null'));
  if (accepted.root !== state.root || state.version > accepted.version)
    throw new SyncMessage('Please review the synced copy again.');
  await AsyncStorage.setItem(stateKey, JSON.stringify({ ...state, version: accepted.version }));
}

export class SyncMessage extends Error {}
type Operation = 'sync' | 'read' | 'remove' | 'account.link' | 'account.unlink';
export class SyncConflict extends SyncMessage {}
type VaultSession = {
  crypto: CryptoModule;
  state: z.infer<typeof identity>;
  keys: Awaited<ReturnType<CryptoModule['keys']>>;
  call: (action: string, params: object) => Promise<any>;
  persist: () => Promise<void>;
};
export type RecoverySession = Pick<VaultSession, 'call' | 'keys' | 'crypto'>;
export function withAccount<T>(fn: (session: RecoverySession) => Promise<T>) {
  return withVault('account', async (session) => {
    if (!session.state.linked) throw new SyncMessage('Connect your Google account first.');
    return fn(session);
  });
}
export function googleClientId() {
  return withVault('account.config', async ({ call }) => {
    const result = await call('account.config', {});
    return z
      .string()
      .regex(/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i)
      .parse(result.clientId);
  });
}
export function askModel(question: string) {
  return withVault('genie.interpret', async ({ call }) => call('genie.interpret', { question }));
}
function withVault<T>(
  mode: Operation | 'account' | 'account.config' | 'genie.interpret',
  fn: (session: VaultSession) => Promise<T>,
): Promise<T> {
  return serialise(() => performRequest(mode, fn));
}
async function performRequest<T>(
  mode: Operation | 'account' | 'account.config' | 'genie.interpret',
  fn: (session: VaultSession) => Promise<T>,
): Promise<T> {
  if (!native || !origin || !url || !supported || !server || running)
    throw new SyncMessage('Sync unavailable or already running.');
  const crypto = native,
    publicKey = server;
  running = true;
  try {
    const raw = await AsyncStorage.getItem(stateKey);
    if (
      !raw &&
      mode !== 'sync' &&
      mode !== 'account.link' &&
      mode !== 'account.config' &&
      mode !== 'genie.interpret'
    )
      throw new SyncMessage('No synced copy on this device.');
    const state: z.infer<typeof identity> = raw
      ? identity.parse(JSON.parse(raw))
      : { xray: crypto.uuid(), root: crypto.uuid(), origin, registered: false, version: 0 };
    if (state.origin !== origin)
      throw new SyncMessage('The sync service has changed. Your local collection is safe.');
    const persist = () => AsyncStorage.setItem(stateKey, JSON.stringify(state));
    const keys = await crypto.keys();
    let session = '';
    async function call(action: string, params: object) {
      const read = action === 'object.get';
      for (let attempt = 0; attempt < 2; attempt++) {
        const body = await crypto.envelope(
          publicKey,
          state.xray,
          action,
          JSON.stringify(read && session ? { ...params, readSession: session } : params),
        );
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        try {
          const response = await fetch(url!, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            signal: controller.signal,
            redirect: 'error',
          });
          const result = await response.json();
          if (response.ok) {
            if (read) session = response.headers.get('x-genie-read-session') || '';
            return result;
          }
          if (read && result.error === 'read_session_expired' && session) {
            session = '';
            continue;
          }
          if (read && response.status === 404 && result.error === 'not_found') return undefined;
          if (action === 'device.register' && result.error === 'already_registered') return;
          if (result.error === 'sign_in_required') {
            state.linked = false;
            await persist();
            throw new SyncMessage('Reconnect this device to Google.');
          }
          if (result.error === 'pair_expired')
            throw new SyncMessage('This pairing request expired or was used. Start again.');
          if (result.error === 'approval_required')
            throw new SyncMessage('Unlock this backup before managing it.');
          if (result.error === 'copy_changed' || result.error === 'upload_invalid')
            throw new SyncMessage('Backup changed or upload incomplete. Refresh and try again.');
          if (result.error === 'invalid_google_token')
            throw new SyncMessage('Could not verify Google sign-in. Sign in again.');
          if (result.error === 'account_mismatch')
            throw new SyncMessage('A different account is linked. Disconnect it first.');
          if (result.error === 'sign_in_disabled')
            throw new SyncMessage('Google sign-in is not configured on this server.');
          if (result.error === 'ai_disabled' || result.error === 'ai_unavailable')
            throw new SyncMessage('Language model unavailable. Local search is still available.');
          if (result.error === 'ai_limit')
            throw new SyncMessage('Daily model limit reached. You can still search locally.');
          if (response.status === 429)
            throw new SyncMessage('Sync limit reached. Try again in a minute.');
          if (response.status === 409)
            throw new SyncConflict('The cloud copy changed. Review it before syncing again.');
          if (response.status === 401)
            throw new SyncMessage('Device verification failed. Check the date and time.');
          throw new SyncMessage('Sync service unavailable (' + response.status + ').');
        } finally {
          clearTimeout(timer);
        }
      }
      throw new Error('Session expired');
    }
    if (!state.registered) {
      await persist();
      await call('device.register', keys);
      state.registered = true;
      await persist();
    }
    return await fn({ crypto, state, keys, call, persist });
  } finally {
    running = false;
  }
}

export async function syncVault(
  mode: Operation,
  data: Data,
  idToken?: string,
): Promise<Data | undefined> {
  return withVault(mode, async ({ crypto, state, call, persist }) => {
    if (mode === 'account.link' || mode === 'account.unlink') {
      await call(mode, mode === 'account.link' ? { idToken } : {});
      state.linked = mode === 'account.link';
      await persist();
      if (!state.linked) await clearRecoveryKey();
      return;
    }
    const aad = (id: string, version: number) =>
      JSON.stringify(['genie-box-v1', state.xray, id, version]);
    async function get(id: string) {
      const raw = await call('object.get', { id });
      if (!raw) return;
      const row = record.parse(raw);
      if (row.id !== id) throw new Error('Wrong record');
      const value = JSON.parse(await crypto.open(aad(id, row.version), JSON.stringify(row.box)));
      return { value, version: row.version };
    }
    async function put(id: string, version: number, value: unknown) {
      const box = await crypto.seal(aad(id, version + 1), JSON.stringify(value));
      const result = await call('object.put', { id, version, box });
      if (result.id !== id || result.version !== version + 1) throw new Error('Version mismatch');
    }
    const head = await get(state.root);
    const previous = head ? manifest.parse(head.value) : undefined;
    const version = head?.version ?? 0;
    if (version < state.version)
      throw new SyncConflict('The cloud copy is older than the verified version.');
    const retrieve = async (blocks: string[]) => {
      const parts = [];
      for (const id of blocks) {
        const part = await get(id);
        if (!part || part.version !== 1 || typeof part.value !== 'string')
          throw new Error('Incomplete copy');
        parts.push(part.value);
      }
      return await crypto.unpack(parts.join(''));
    };
    const erase = async (blocks: string[]) => {
      for (const id of blocks) {
        await call('object.delete', { id, version: 1 });
      }
    };
    if (mode === 'remove') {
      if (version !== state.version) throw new SyncConflict('Review the newer copy before removing it.');
      if (head) await call('object.delete', { id: state.root, version });
      if (previous) await erase(previous.blocks);
      await call('account.softDelete', {});
      await AsyncStorage.removeItem(stateKey);
      await clearRecoveryKey();

      return;
    }
    if (mode === 'read') {
      if (!previous) throw new SyncMessage('No synced copy on this device.');
      const restored = database.parse(JSON.parse(await retrieve(previous.blocks)));
      // Reading a newer snapshot must never authorize replacing it automatically.
      reviews.set(restored, { root: state.root, version });
      return restored;
    }
    if (version !== state.version)
      throw new SyncConflict('A newer copy exists. Review it before continuing.');
    const json = JSON.stringify(data);
    if (new TextEncoder().encode(json).length > 8000000)
      throw new SyncConflict('Collection exceeds the 8 MB sync limit. Export a recovery file instead.');
    const packed = await crypto.pack(json);
    const parts = packed.match(/.{1,30000}/g) ?? [];
    if (!parts.length || parts.length > 360)
      throw new SyncConflict('This collection is too large to sync. Export a recovery file instead.');
    // New immutable blocks first. Publish the pointer only after round-trip verification.
    const blocks: string[] = [];
    const digests: string[] = [];
    // Hash only inside the encrypted manifest. Never send plaintext fingerprints to D1.
    for (const [n, part] of parts.entries()) {
      const digest = await digestStringAsync(CryptoDigestAlgorithm.SHA256, part, {
        encoding: CryptoEncoding.BASE64,
      });
      digests.push(digest);
      if (previous?.digests?.[n] === digest && previous.blocks[n]) {
        blocks.push(previous.blocks[n]);
        continue;
      }
      const id = crypto.uuid();
      await put(id, 0, part);
      blocks.push(id);
    }

    if (
      previous &&
      previous.blocks.length === blocks.length &&
      blocks.every((id, n) => previous.blocks[n] === id)
    )
      return;
    if ((await retrieve(blocks)) !== json) throw new Error('Round trip failed');
    await put(state.root, version, {
      blocks,
      digests,
      when: new Date().toISOString(),
      count: data.items.length,
    });
    state.version = version + 1;
    await persist();
    if (previous) await erase(previous.blocks.filter((id) => !blocks.includes(id)));
  });
}
