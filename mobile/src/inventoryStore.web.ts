import { database, type Data } from './model';

// This prevents plaintext inventory records on disk. Same-origin scripts can
// use the key, so this preview is not a substitute for an authenticated device.
type RecordV2 = {
  revision: number;
  key: CryptoKey;
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
};
let db: Promise<IDBDatabase> | undefined;
let previous: RecordV2 | undefined;
function connect() {
  return (db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('genie-v2', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('vault');
    req.onerror = () => {
      db = undefined;
      reject(req.error);
    };
    req.onsuccess = () => resolve(req.result);
  }));
}
export async function readInventory() {
  const connection = await connect();
  const stored = await new Promise<RecordV2 | undefined>((resolve, reject) => {
    const req = connection.transaction('vault').objectStore('vault').get('inventory');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  if (!stored) return;
  const raw = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: stored.iv },
    stored.key,
    stored.ciphertext,
  );
  const value = database.parse(JSON.parse(new TextDecoder().decode(raw)));
  previous = stored;
  return value;
}
export async function writeInventory(data: Data) {
  const connection = await connect();
  const revision = previous?.revision ?? 0;
  const key =
    previous?.key ??
    (await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify(data)),
  );
  const next = { revision: revision + 1, iv, key, ciphertext };
  await new Promise<void>((resolve, reject) => {
    const tx = connection.transaction('vault', 'readwrite');
    tx.onabort = () => reject(tx.error ?? Error('Collection changed in another tab'));
    tx.oncomplete = () => resolve();
    const store = tx.objectStore('vault');
    const read = store.get('inventory');
    read.onsuccess = () => {
      if ((read.result?.revision ?? 0) !== revision) {
        tx.abort();
        return;
      }
      store.put(next, 'inventory');
    };
  });
  previous = next;
}

export const localRevision = () => previous?.revision ?? 0;
