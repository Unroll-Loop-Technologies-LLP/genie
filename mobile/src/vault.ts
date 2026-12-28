import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { z } from 'zod';
import { database, type Data } from './model';

type Box = { iv: string; wrappedKey: string; ciphertext: string };
type CryptoModule = {
  keys(): Promise<{ verifyKey: string; wrapKey: string }>;
  uuid(): string;
  envelope(key: string, xray: string, action: string, payload: string): Promise<string>;
  seal(aad: string, value: string): Promise<Box>;
  open(aad: string, box: string): Promise<string>;
  pack(value: string): Promise<string>;
  unpack(value: string): Promise<string>;
};
const native = requireOptionalNativeModule<CryptoModule>('GenieVault');
const origin = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '');
const server = process.env.EXPO_PUBLIC_API_PUBLIC_KEY?.trim();
export const supported = !!(native && server && origin && /^https:\/\/[a-z0-9.-]+$/i.test(origin));
const stateKey = 'genie.vault.v1';
const identity = z.object({
  xray: z.uuid(),
  root: z.uuid(),
  origin: z.string(),
  registered: z.boolean(),
  version: z.number().int().nonnegative(),
});
const manifest = z.object({
  blocks: z.array(z.uuid()).max(360),
  when: z.string(),
  count: z.number().int().nonnegative(),
});
const record = z.object({
  id: z.uuid(),
  version: z.number().int().positive(),
  box: z.object({ iv: z.string(), wrappedKey: z.string(), ciphertext: z.string() }),
});
let running = false;

export class SyncMessage extends Error {}
type Operation = 'sync' | 'read' | 'remove';
export async function syncVault(mode: Operation, data: Data): Promise<Data | undefined> {
  if (!native || !origin || !supported || !server || running)
    throw new SyncMessage('Sync unavailable or already running.');
  const crypto = native,
    publicKey = server;
  running = true;
  try {
    const raw = await AsyncStorage.getItem(stateKey);
    if (!raw && mode !== 'sync') throw new SyncMessage('No synced copy on this device.');
    const state = raw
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
          const response = await fetch(origin + '/api/', {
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
          if (response.status === 429)
            throw new SyncMessage('Sync limit reached. Try again in a minute.');
          if (response.status === 409)
            throw new SyncMessage('The cloud copy changed. Review it before syncing again.');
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
      throw new SyncMessage('The cloud copy is older than the verified version.');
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
      if (head) await call('object.delete', { id: state.root, version });
      if (previous) await erase(previous.blocks);
      await call('device.revoke', {});
      await AsyncStorage.removeItem(stateKey);
      return;
    }
    if (mode === 'read') {
      if (!previous) throw new SyncMessage('No synced copy on this device.');
      const restored = database.parse(JSON.parse(await retrieve(previous.blocks)));
      state.version = version;
      await persist();
      return restored;
    }
    if (version !== state.version)
      throw new SyncMessage('A newer copy exists. Use Review synced copy first.');
    const json = JSON.stringify(data);
    const packed = await crypto.pack(json);
    const parts = packed.match(/.{1,30000}/g) ?? [];
    if (!parts.length || parts.length > 360)
      throw new SyncMessage('This collection is too large to sync.');
    // New immutable blocks first. Publish the pointer only after round-trip verification.
    const blocks: string[] = [];
    for (const part of parts) {
      const id = crypto.uuid();
      await put(id, 0, part);
      blocks.push(id);
    }
    if ((await retrieve(blocks)) !== json) throw new Error('Round trip failed');
    await put(state.root, version, { blocks, when: new Date().toISOString(), count: data.items.length });
    state.version = version + 1;
    await persist();
    if (previous) await erase(previous.blocks);
  } finally {
    running = false;
  }
}
