import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import type { Data } from './model';
import { supported, syncVault, SyncConflict, SyncMessage, confirmReview } from './vault';
import { localRevision } from './inventoryStore';

// A single durable watermark. Pending data always comes from the encrypted database.
const marker = 'genie.autoSync.v1';
let current: { data: Data; revision: number } | undefined;
let watermark: number | null = null;
let started = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let delay = 15000;
let state = { busy: false, enabled: false, message: '' };
const callbacks = new Set<() => void>();
export const getSyncState = () => state;
export function subscribeSync(fn: () => void) {
  callbacks.add(fn);
  return () => {
    callbacks.delete(fn);
  };
}
function update(message: string, busy = false) {
  state = { message, busy, enabled: watermark !== null };
  for (const fn of callbacks) fn();
}
function cancel() {
  if (timer) clearTimeout(timer);
  timer = undefined;
}
function pending() {
  return current && watermark !== null && current.revision > watermark;
}
function schedule(ms = 8000) {
  cancel();
  if (
    !pending() ||
    state.busy ||
    AppState.currentState === 'background' ||
    AppState.currentState === 'inactive'
  )
    return;
  timer = setTimeout(() => {
    void automatic();
  }, ms);
}
export async function committed(data: Data) {
  if (!supported) return;
  current = { data, revision: localRevision() };
  if (!started) {
    started = true;
    AppState.addEventListener('change', (next) => {
      if (next === 'active') schedule(1000);
      else cancel();
    });
    try {
      const saved = await AsyncStorage.getItem(marker);
      if (saved !== null && /^\d+$/.test(saved) && Number(saved) <= current.revision)
        watermark = Number(saved);
    } catch {
      update('Unable to read automatic sync settings.');
      return;
    }
  }
  if (state.busy || watermark === null) return;
  update(pending() ? 'Changes queued' : 'Up to date');
  schedule();
}
async function disable() {
  await AsyncStorage.removeItem(marker);
  watermark = null;
  cancel();
}
async function uploaded(revision: number) {
  await AsyncStorage.setItem(marker, String(revision));
  watermark = revision;
  delay = 15000;
}
async function automatic() {
  const snapshot = current;
  if (!snapshot || !pending() || state.busy) return;
  update('Syncing…', true);
  try {
    await syncVault('sync', snapshot.data);
    await uploaded(snapshot.revision);
    update(pending() ? 'Changes queued' : 'Up to date');
    schedule();
  } catch (error) {
    if (error instanceof SyncConflict) {
      try {
        await disable();
      } catch {
        watermark = null;
      }
      update(error.message + ' Automatic sync paused.');
      return;
    }
    update('Changes queued. Genie will retry while open.');
    schedule(delay);
    delay = Math.min(delay * 2, 300000);
  }
}

type Command = 'enable' | 'disable' | 'sync' | 'remove' | 'read' | 'account.link' | 'account.unlink';
export async function manual(action: Command, data: Data, token?: string) {
  if (state.busy) throw new SyncMessage('Wait for sync to finish.');
  cancel();
  const snapshot = current;
  update('Working…', true);
  try {
    if (action === 'enable' || action === 'sync') {
      if (snapshot?.data !== data) throw new SyncMessage('Save local changes before syncing.');
      if (action === 'enable') {
        await uploaded(0);
        update('Changes queued');
        return;
      }
    }
    if (action === 'disable' || action === 'read' || action === 'remove') await disable();
    if (action === 'disable') {
      update('Automatic sync off');
      return;
    }
    const result = await syncVault(action, data, token);
    if (action === 'sync' && snapshot && watermark !== null) await uploaded(snapshot.revision);
    update(
      action === 'sync'
        ? 'Sync verified'
        : action === 'remove'
          ? 'Synced copy removed'
          : action === 'read'
            ? 'Automatic sync off.'
            : action === 'account.link'
              ? 'Google connected'
              : 'Google disconnected',
    );
    return result;
  } catch (error) {
    if (error instanceof SyncConflict) {
      try {
        await disable();
      } catch {
        watermark = null;
      }
    }
    update(
      error instanceof SyncMessage
        ? error.message
        : 'Request did not finish. Check your connection and try again.',
    );
  } finally {
    schedule(action === 'enable' ? 1000 : 8000);
  }
}

// Never publish a reset, new sample collection or restored file without fresh consent.
export async function replaceLocal(data: Data, save: () => Promise<void>) {
  if (!supported) return save();
  if (state.busy) throw new SyncMessage('Wait for sync to finish before replacing your collection.');
  cancel();
  update('Replacing collection…', true);
  try {
    await disable();
    await save();
    // The local commit already succeeded. Failure to save a new sync version must
    // leave the old watermark in place and require a fresh review.
    await confirmReview(data).catch(() => {});
  } finally {
    update(watermark === null ? 'Automatic sync off' : '');
    schedule();
  }
}

export async function runAccountTask<T>(task: () => Promise<T>): Promise<T> {
  if (state.busy) throw new SyncMessage('Wait for sync to finish.');
  cancel();
  const previous = state.message;
  update('', true);
  try {
    return await task();
  } finally {
    update(pending() ? 'Changes queued' : previous);
    schedule();
  }
}
