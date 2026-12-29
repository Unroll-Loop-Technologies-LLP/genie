import { useState, useSyncExternalStore } from 'react';
import { Button, Card, Copy, Heading, useGenie } from './parts';
import { supported, googleClientId, SyncMessage } from './vault';
import { runAccountTask, manual, subscribeSync, getSyncState } from './autoSync';
import { GoogleAccount } from './GoogleAccount';
import type { Data } from './model';

export function VaultSync({ onRestore }: { onRestore: (d: Data | null) => void }) {
  const { d } = useGenie();
  const { busy, message, enabled } = useSyncExternalStore(subscribeSync, getSyncState, getSyncState);
  const [confirm, ask] = useState<'sync' | 'enable' | 'remove' | null>(null);
  const [connection, report] = useState('');
  if (!supported) return null;
  async function check() {
    report('Checking connection…');
    try {
      await runAccountTask(googleClientId);
      report('Connected to Genie. Google sign-in configuration received.');
    } catch (error) {
      report(
        error instanceof SyncMessage
          ? error.message
          : 'Could not reach Genie. Check your connection and try again.',
      );
    }
  }
  async function run(action: 'sync' | 'read' | 'remove' | 'enable' | 'disable') {
    if (busy) return;
    ask(null);
    onRestore(null);
    const copy = await manual(action, d);
    if (copy) onRestore(copy);
  }
  return (
    <Card>
      <Heading>Genie connection</Heading>
      <Copy>
        Check the server and Google configuration using this installation’s device ID. This check sends
        no inventory.
      </Copy>
      {!busy && <Button quiet title="Check connection" run={check} />}
      {!!connection && <Copy>{connection}</Copy>}
      <Heading>Encrypted device sync</Heading>
      <Copy>
        Only this installation can open the synced copy. Clearing storage or removing the app loses the
        keys. Reviewing a copy turns off automatic sync.
      </Copy>
      <Copy>Automatic sync is {enabled ? 'on' : 'off'}.</Copy>
      {!!message && <Copy>{message}</Copy>}
      {!busy &&
        (confirm ? (
          <>
            <Copy warm>
              {confirm === 'remove'
                ? 'Remove device sync and disconnect Google? Your inventory and separate account backup will remain. Keep the recovery key to unlock the account backup.'
                : 'Upload ' +
                  d.items.length +
                  ' items, photos, trips, preferences and history as an encrypted copy? This replaces the previous synced copy.' +
                  (confirm === 'enable'
                    ? ' Genie will sync saved changes and retry while the app is open.'
                    : '')}
            </Copy>
            <Button
              title={
                confirm === 'sync'
                  ? 'Confirm encrypted sync'
                  : confirm === 'enable'
                    ? 'Enable automatic sync'
                    : 'Confirm removal'
              }
              run={() => run(confirm)}
            />
            <Button quiet title="Cancel" run={() => ask(null)} />
          </>
        ) : (
          <>
            <Button title="Sync now" run={() => ask('sync')} />
            <Button
              quiet
              title={enabled ? 'Turn off automatic sync' : 'Set up automatic sync'}
              run={() => (enabled ? run('disable') : ask('enable'))}
            />
            <Button quiet title="Review synced copy" run={() => run('read')} />
            <Button quiet title="Remove synced copy" run={() => ask('remove')} />
          </>
        ))}
      <GoogleAccount onRestore={onRestore} busySync={busy} />
    </Card>
  );
}
