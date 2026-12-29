import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Button, Copy, Heading, useGenie } from './parts';
import { isLinked, googleClientId, SyncMessage } from './vault';
import { manual } from './autoSync';
import { AccountRecovery } from './AccountRecovery';
import type { Data } from './model';

export function GoogleAccount({
  onRestore,
  busySync,
}: {
  onRestore: (data: Data) => void;
  busySync: boolean;
}) {
  const { d, go } = useGenie();
  const [connected, set] = useState<boolean>();
  const [error, show] = useState('');
  const [busy, wait] = useState(false);
  useEffect(() => {
    if (busySync) return;
    isLinked()
      .then(set)
      .catch(() => show('Could not read the Google connection.'));
  }, [busySync]);
  if (Platform.OS !== 'android') return null;
  async function connect() {
    if (busy || busySync) return;
    wait(true);
    show('');
    try {
      const { GoogleSignin } =
        require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');

      if (connected) {
        await manual('account.unlink', d);
        if (!(await isLinked())) {
          GoogleSignin.configure({});
          await GoogleSignin.signOut();
        }
      } else {
        const webClientId = await googleClientId();
        GoogleSignin.configure({ webClientId });
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const login = await GoogleSignin.signIn();
        if (login.type !== 'success') return;
        if (!login.data.idToken) throw Error();
        await manual('account.link', d, login.data.idToken);
      }
    } catch (error) {
      show(
        error instanceof SyncMessage
          ? error.message
          : (error as { code?: string })?.code === '10'
            ? 'Google rejected the app registration. Check the Android package, signing certificate and Web client project.'
            : 'Could not complete Google sign-in. Check the connection and try again.',
      );
    } finally {
      set(await isLinked().catch(() => undefined));
      wait(false);
    }
  }
  return (
    <>
      <Heading>Google account</Heading>
      <Copy>
        {connected
          ? 'Disconnecting removes this phone’s saved key. Keep the recovery key to access your account backup.'
          : 'Sign in to register this phone and recover an encrypted account backup. Gmail read-only permission is requested separately when you scan for purchases.'}
      </Copy>
      {connected && !busy && (
        <Button quiet title="Find purchases in Gmail" run={() => go('Import', '', 'gmail')} />
      )}
      {connected && !busy && <AccountRecovery onRestore={onRestore} />}
      {connected !== undefined && !busySync && (
        <Button
          quiet
          title={busy ? 'Working…' : connected ? 'Disconnect Google' : 'Sign in with Google'}
          run={connect}
        />
      )}
      {!!error && <Copy warm>{error}</Copy>}
    </>
  );
}
