import { useState } from 'react';
import { Button, Card, Copy, Heading, useGenie } from './parts';
import { supported, syncVault, SyncMessage } from './vault';
import type { Data } from './model';

export function VaultSync({ onRestore }: { onRestore: (d: Data) => void }) {
  const { d } = useGenie();
  const [busy, setBusy] = useState(false);
  const [message, status] = useState('');
  const [confirm, ask] = useState<'sync' | 'remove' | null>(null);
  if (!supported) return null;
  async function run(action: 'sync' | 'read' | 'remove') {
    if (busy) return;
    ask(null);
    setBusy(true);
    status('Contacting Genie…');
    try {
      const copy = await syncVault(action, d);
      if (copy) {
        status('Verified ' + copy.items.length + ' items. Review the restore confirmation below.');
        onRestore(copy);
      } else status(action === 'sync' ? 'Sync verified' : 'Synced copy removed');
    } catch (e) {
      status(
        e instanceof SyncMessage ? e.message : 'Sync did not finish. Your local inventory is unchanged.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Heading>Encrypted device sync</Heading>
      <Copy>
        Sync on demand with this installation. Only this device can open the copy. Uninstalling Genie or
        clearing app data loses the keys.
      </Copy>
      {!!message && <Copy>{message}</Copy>}
      {!busy &&
        (confirm ? (
          <>
            <Copy warm>
              {confirm === 'sync'
                ? 'Upload ' +
                  d.items.length +
                  ' items, photos, trips, preferences and history as an encrypted copy? This replaces the previous synced copy.'
                : 'Delete the synced copy and revoke this registration? Your local collection stays on this phone.'}
            </Copy>
            <Button
              title={confirm === 'sync' ? 'Confirm encrypted sync' : 'Confirm removal'}
              run={() => run(confirm)}
            />
            <Button quiet title="Cancel" run={() => ask(null)} />
          </>
        ) : (
          <>
            <Button title="Sync now" run={() => ask('sync')} />
            <Button quiet title="Review synced copy" run={() => run('read')} />
            <Button quiet title="Remove synced copy" run={() => ask('remove')} />
          </>
        ))}
    </Card>
  );
}
