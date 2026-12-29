import { CompactEncrypt, importSPKI } from 'jose';
import { fromByteArray, toByteArray } from 'base64-js';
import type { CryptoModule } from './vault';

// Only a local Metro preview has the same-origin relay. Static exports stay offline.
export function endpoint(origin?: string) {
  if (!__DEV__ || !origin || !/^https:\/\/127\.0\.0\.1:\d{1,5}$/.test(origin)) return;
  if (
    typeof location === 'undefined' ||
    location.hostname !== '127.0.0.1' ||
    !window.isSecureContext ||
    !globalThis.crypto?.subtle ||
    !navigator.locks ||
    !globalThis.indexedDB ||
    !globalThis.CompressionStream ||
    !globalThis.DecompressionStream
  )
    return;
  return '/api/';
}
export const serialise = <T>(fn: () => Promise<T>) => navigator.locks.request('genie-vault-session', fn);
const utf8 = new TextEncoder();
const decode = new TextDecoder('utf-8', { fatal: true });
const bytes = (input: string) => new Uint8Array(toByteArray(input));
type Pair = { sign: CryptoKeyPair; wrap: CryptoKeyPair };
async function storage<T>(op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('genie-device', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('keys', 'readwrite');
      const req = op(tx.objectStore('keys'));
      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
let pair: Pair | undefined;
async function keys(): Promise<Pair> {
  if (pair) return pair;
  const stored = await storage<Pair | undefined>((s) => s.get('installation'));
  if (stored) return (pair = stored);
  const options = { modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) };
  const [sign, wrap] = await Promise.all([
    crypto.subtle.generateKey({ ...options, name: 'RSA-PSS', hash: 'SHA-512' }, false, [
      'sign',
      'verify',
    ]),
    crypto.subtle.generateKey({ ...options, name: 'RSA-OAEP', hash: 'SHA-256' }, false, [
      'wrapKey',
      'unwrapKey',
    ]),
  ]);
  await storage((s) => s.add({ sign, wrap }, 'installation'));
  return (pair = { sign, wrap });
}
export async function forgetBridgeKeys() {
  await storage((s) => s.delete('installation'));
  pair = undefined;
}
const spki = async (key: CryptoKey) =>
  fromByteArray(new Uint8Array(await crypto.subtle.exportKey('spki', key)));
async function gzip(input: Uint8Array<ArrayBuffer>, decompress = false) {
  const transform = decompress ? new DecompressionStream('gzip') : new CompressionStream('gzip');
  const reader = new Blob([input]).stream().pipeThrough(transform).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > (decompress ? 8000000 : 8100000)) {
      await reader.cancel();
      throw Error('Sync size exceeded');
    }
    chunks.push(new Uint8Array(value));
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
function androidOnly(): never {
  throw new Error('Account recovery requires Android');
}
export const bridge: CryptoModule = {
  uuid: () => crypto.randomUUID(),
  async keys() {
    // Another tab may have revoked the previous installation between calls.
    pair = undefined;
    const { sign, wrap } = await keys();
    return { verifyKey: await spki(sign.publicKey), wrapKey: await spki(wrap.publicKey) };
  },
  async envelope(pem, xray, command, json) {
    const key = await importSPKI(decode.decode(bytes(pem)), 'RSA-OAEP-256');
    if ((key.algorithm as RsaKeyAlgorithm).modulusLength !== 3072) throw Error('Invalid server key');
    const requestId = crypto.randomUUID(),
      timestamp = Date.now();
    const action = fromByteArray(utf8.encode(command));
    const compact = await new CompactEncrypt(utf8.encode(json))
      .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM', typ: 'genie-command-v1' })
      .encrypt(key);
    const payload = fromByteArray(utf8.encode(compact));
    const data = utf8.encode(
      JSON.stringify(['genie-v1', 'POST', '/api/', xray, requestId, timestamp, action, payload]),
    );
    const signature = fromByteArray(
      new Uint8Array(
        await crypto.subtle.sign(
          { name: 'RSA-PSS', saltLength: 64 },
          (await keys()).sign.privateKey,
          data,
        ),
      ),
    );
    return JSON.stringify({ v: 1, xray, requestId, timestamp, action, payload, signature });
  },
  async seal(aad, json) {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: utf8.encode(aad) },
      key,
      utf8.encode(json),
    );
    const wrapped = await crypto.subtle.wrapKey('raw', key, (await keys()).wrap.publicKey, 'RSA-OAEP');
    return {
      iv: fromByteArray(iv),
      wrappedKey: fromByteArray(new Uint8Array(wrapped)),
      ciphertext: fromByteArray(new Uint8Array(ciphertext)),
    };
  },
  async open(aad, json) {
    const box = JSON.parse(json);
    const key = await crypto.subtle.unwrapKey(
      'raw',
      bytes(box.wrappedKey),
      (await keys()).wrap.privateKey,
      'RSA-OAEP',
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt'],
    );
    const clear = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes(box.iv), additionalData: utf8.encode(aad) },
      key,
      bytes(box.ciphertext),
    );
    return decode.decode(clear);
  },
  wrapRecovery: androidOnly,
  unwrapRecovery: androidOnly,
  pack: async (value) => fromByteArray(await gzip(utf8.encode(value))),
  unpack: async (value) => decode.decode(await gzip(bytes(value), true)),
};
