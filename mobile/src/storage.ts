import AsyncStorage from '@react-native-async-storage/async-storage';
import { database, fresh, type Data } from './model';
import { readInventory, writeInventory } from './inventoryStore';
const legacy = 'genie.inventory.v1';
let loading: Promise<Data> | undefined;
export function loadCollection() {
  return (loading ??= load().catch((error) => {
    loading = undefined;
    throw error;
  }));
}
async function load() {
  const stored = await readInventory();
  const raw = await AsyncStorage.getItem(legacy);
  if (stored) {
    // A crash after committing the migration may have left the old copy behind.
    if (raw !== null) {
      if (JSON.stringify(database.parse(JSON.parse(raw))) !== JSON.stringify(stored))
        throw Error('Migration conflict');
      await AsyncStorage.removeItem(legacy);
    }
    return stored;
  }
  const initial = database.parse(raw === null ? fresh() : JSON.parse(raw));
  await writeInventory(initial);
  const verified = await readInventory();
  if (!verified || JSON.stringify(initial) !== JSON.stringify(verified))
    throw Error('Migration verification failed');
  if (raw !== null) await AsyncStorage.removeItem(legacy);
  return verified;
}
export async function saveCollection(data: Data) {
  await writeInventory(data);
  loading = Promise.resolve(data);
}
