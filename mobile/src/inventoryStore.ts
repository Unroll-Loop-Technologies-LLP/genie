import { File } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import { AESEncryptionKey, AESKeySize } from 'expo-crypto';
import { database, type Data } from './model';
import { schema, applyChanges, decodeRows, type StoredRow } from './inventoryRows';

const keyName = 'genie.database.key.v1';
let opened: Promise<SQLite.SQLiteDatabase> | undefined;
let last: Data | undefined;
let revision = 0;

async function open() {
  const name = 'genie-v2.db';
  const dir = SQLite.defaultDatabaseDirectory;
  const file = new File(dir.startsWith('/') ? 'file://' + dir : dir, name);
  const hasData = file.exists && file.size > 0;
  const db = await SQLite.openDatabaseAsync(name);
  try {
    // SQLite silently ignores unknown pragmas. Never create tables in a plaintext build.
    const cipher = await db.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
    if (!cipher?.cipher_version) throw Error('SQLCipher unavailable');
    let secret = await SecureStore.getItemAsync(keyName);
    if (!secret) {
      if (hasData) throw Error('Missing key for existing collection');
      const key = await AESEncryptionKey.generate(AESKeySize.AES256);
      secret = await key.encoded('hex');
      await SecureStore.setItemAsync(keyName, secret, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      if ((await SecureStore.getItemAsync(keyName)) !== secret) throw Error('Cannot save database key');
    }
    if (!/^[0-9a-f]{64}$/i.test(secret)) throw Error('Invalid device key');
    await db.execAsync(`PRAGMA key = "x'${secret}'";`);
    await db.execAsync(schema);
    return db;
  } catch (e) {
    await db.closeAsync();
    throw e;
  }
}
async function connection() {
  if (!opened)
    opened = open().catch((e) => {
      opened = undefined;
      throw e;
    });
  return opened;
}

export async function readInventory() {
  const db = await connection();
  const header = await db.getFirstAsync<{ revision: number; body: string }>(
    'SELECT revision,body FROM collection WHERE id=1',
  );
  const rows = await db.getAllAsync<StoredRow>('SELECT id,body FROM belongings');
  if (!header) {
    if (rows.length) throw Error('Missing collection header');
    return;
  }
  const data = database.parse(decodeRows(header.body, rows));
  last = data;
  revision = header.revision;
  return data;
}
export async function writeInventory(data: Data) {
  const db = await connection();
  // Use this connection for the entire transaction so the SQLCipher key stays in scope.
  await db.withTransactionAsync(() => applyChanges(db, last, data, revision));
  revision++;
  last = data;
}

export const localRevision = () => revision;
