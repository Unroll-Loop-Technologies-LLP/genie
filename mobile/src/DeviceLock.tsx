import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, View, Text } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { Button, Card, Copy, Heading } from './parts';
import { s } from './ui';

const setting = 'genie.lock.v1';
const Lock = createContext({ enabled: false, change: async () => false });
export async function verifyDevice() {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Verify with Genie',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
      biometricsSecurityLevel: 'strong',
    });
    return result.success;
  } catch {
    return false;
  }
}

export function DeviceLock({
  children,
  onState,
}: {
  children: ReactNode;
  onState?: (state: { ready: boolean; needsUnlock: boolean }) => void;
}) {
  const [enabled, setEnabled] = useState<boolean | null>(Platform.OS === 'web' ? false : null);
  const [locked, lock] = useState(false);
  const [error, failed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [opened, allow] = useState(Platform.OS === 'web');
  useEffect(() => {
    onState?.({ ready: opened || locked || error, needsUnlock: locked || error });
  }, [opened, locked, error, onState]);
  async function init() {
    failed(false);
    try {
      const protectedDevice = (await SecureStore.getItemAsync(setting)) === 'yes';
      lock(protectedDevice);
      setEnabled(protectedDevice);
      allow(!protectedDevice);
    } catch {
      failed(true);
    }
  }
  useEffect(() => {
    if (Platform.OS !== 'web') void init();
  }, []);
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') lock(true);
    });
    return () => sub.remove();
  }, [enabled]);
  async function change() {
    if (!(await verifyDevice())) return false;
    try {
      await SecureStore.setItemAsync(setting, enabled ? 'no' : 'yes', {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      setEnabled(!enabled);
      return true;
    } catch {
      return false;
    }
  }
  async function unlock() {
    if (busy) return;
    setBusy(true);
    const ok = await verifyDevice();
    setBusy(false);
    if (ok && AppState.currentState !== 'background') {
      lock(false);
      allow(true);
    }
  }
  return (
    <Lock.Provider value={{ enabled: !!enabled, change }}>
      {opened && (
        <View
          style={{ flex: 1, display: locked ? 'none' : 'flex' }}
          accessibilityElementsHidden={locked}
          importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
        >
          {children}
        </View>
      )}
      {(!opened || locked) && (
        <View style={[s.center, { flex: 1, gap: 18, padding: 32, backgroundColor: '#FAF9F6' }]}>
          <Text style={s.page}>
            {error ? 'Unable to read lock settings' : locked ? 'Genie is locked' : ''}
          </Text>
          {error ? (
            <Button run={init} title="Retry" />
          ) : locked ? (
            <Button title={busy ? 'Checking…' : 'Unlock Genie'} run={unlock} />
          ) : null}
        </View>
      )}
    </Lock.Provider>
  );
}
export function LockSettings() {
  const { enabled, change } = useContext(Lock);
  const [message, show] = useState('');
  if (Platform.OS === 'web') return null;
  return (
    <Card>
      <Heading>App lock</Heading>
      <Copy>
        Require the phone’s unlock method when Genie opens or returns from the background. Keep a
        separate recovery file before changing devices.
      </Copy>
      <Button
        quiet
        title={enabled ? 'Disable app lock' : 'Enable app lock'}
        run={async () => {
          const ok = await change();
          show(ok ? '' : 'Could not verify. Check your device lock and try again.');
        }}
      />
      {!!message && <Copy warm>{message}</Copy>}
    </Card>
  );
}
