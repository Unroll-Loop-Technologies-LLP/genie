import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button, Copy, Heading, useGenie } from './parts';
import { s } from './ui';
import { SyncMessage, withAccount, type RecoverySession } from './vault';
import {
  accountStatus,
  prepareRecovery,
  upload,
  restore,
  beginPair,
  claimPair,
  approvePair,
  savedCode,
  forgetAccountKey,
  type AccountStatus,
} from './recoveryClient';
import { runAccountTask } from './autoSync';
import { verifyDevice } from './DeviceLock';
import type { Data } from './model';

type Mode = 'home' | 'unlock' | 'approve' | 'delete';
export function AccountRecovery({ onRestore }: { onRestore: (data: Data) => void }) {
  const { d } = useGenie();
  const [status, set] = useState<AccountStatus>();
  const [mode, select] = useState<Mode>('home');
  const [packet, prepare] = useState<Awaited<ReturnType<typeof prepareRecovery>>>();
  const [pair, pending] = useState<Awaited<ReturnType<typeof beginPair>>>();
  const [input, edit] = useState('');
  const [busy, wait] = useState(false);
  const [message, show] = useState('');
  const [cached, cache] = useState(false);
  const copy = status?.copy;
  const trusted = status?.trusted && cached;
  function clear() {
    edit('');
    prepare(undefined);
    select('home');
    pending(undefined);
    show('');
  }
  async function refresh(session: RecoverySession) {
    const next = await accountStatus(session);
    cache(!!next.copy && !!(await savedCode(next.copy.id)));
    set(next);
  }
  function run(work: (session: RecoverySession) => Promise<void>) {
    if (busy) return;
    wait(true);
    show('Working…');
    void runAccountTask(() => withAccount(work))
      .catch((error) =>
        show(
          error instanceof SyncMessage
            ? error.message
            : 'Could not finish. Check your connection and try again.',
        ),
      )
      .finally(() => wait(false));
  }
  async function authenticate() {
    if (!(await verifyDevice())) throw new SyncMessage('Verify your screen lock to continue.');
  }
  const entry = (label: string, secret: boolean) => (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      value={input}
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect={false}
      onChangeText={edit}
      secureTextEntry={secret}
      maxLength={secret ? 64 : 24}
      style={[s.body, { padding: 14, borderRadius: 14, backgroundColor: 'white' }]}
    />
  );
  const key = (text: string) => (
    <Text selectable style={[s.body, { fontFamily: 'Mono', padding: 12, backgroundColor: 'white' }]}>
      {text}
    </Text>
  );
  return (
    <View style={{ gap: 12 }}>
      <Heading>Account recovery</Heading>
      <Copy>
        Keep a separate encrypted snapshot for a replacement phone. It updates only when you save it
        here.
      </Copy>
      {status && (
        <Copy>
          {copy
            ? 'Saved ' +
              new Date(copy.created).toLocaleString() +
              (trusted ? ' · Trusted phone' : ' · Locked')
            : 'No account backup yet.'}
        </Copy>
      )}
      {!!message && <Copy>{message}</Copy>}
      {!busy &&
        (!status ? (
          <Button
            title="Check account backup"
            run={() =>
              run(async (session) => {
                await refresh(session);
                clear();
              })
            }
          />
        ) : packet ? (
          <>
            <Heading>Save your new recovery key</Heading>
            <Copy>
              Store this key in a password manager. Replacing the backup retires its previous key and
              other phones must pair again. The new key is also saved securely on this phone.
            </Copy>
            {key(packet.code)}
            <Button
              title="I saved my key · Upload backup"
              run={() =>
                run(async (session) => {
                  await upload(session, copy?.id ?? '', packet, show);
                  clear();
                  await refresh(session);
                  show('Encrypted backup saved.');
                })
              }
            />
            <Button quiet title="Cancel" run={clear} />
          </>
        ) : pair && copy ? (
          <>
            <Heading>On your trusted phone</Heading>
            <Copy>
              Open Account recovery and choose Approve another phone. Enter this code there within five
              minutes. Only share it between your own phones.
            </Copy>
            {key(pair.code)}
            <Button
              title="Check approval"
              run={() =>
                run(async (session) => {
                  const data = await claimPair(session, copy, pair.challenge, show);
                  clear();
                  onRestore(data);
                })
              }
            />
            <Button
              quiet
              title="Cancel pairing"
              run={() =>
                run(async (session) => {
                  await session.call('pair.cancel', { challenge: pair.challenge });
                  clear();
                })
              }
            />
          </>
        ) : mode === 'unlock' && copy ? (
          <>
            <Copy>
              Unlocking trusts this phone for the current backup. You can review the collection before
              replacing local items.
            </Copy>
            {entry('Account recovery key', true)}
            <Button
              title="Unlock and review"
              run={() =>
                run(async (session) => {
                  await authenticate();
                  const data = await restore(session, copy, input, show);
                  clear();
                  onRestore(data);
                })
              }
            />
            <Button quiet title="Cancel" run={clear} />
          </>
        ) : mode === 'approve' && copy ? (
          <>
            <Copy>
              Only enter the code shown on your new phone. This gives it access to the entire saved
              snapshot.
            </Copy>
            {entry('Pairing code', false)}
            <Button
              title="Approve this transfer"
              run={() =>
                run(async (session) => {
                  await authenticate();
                  await approvePair(session, copy.id, input);
                  clear();
                  show('Approved. Check approval on the new phone.');
                })
              }
            />
            <Button quiet title="Cancel" run={clear} />
          </>
        ) : mode === 'delete' && copy ? (
          <>
            <Copy warm>
              Delete the account backup and cancel pairing requests? Local items and device sync will
              stay unchanged.
            </Copy>
            <Button
              warn
              title="Delete account backup"
              run={() =>
                run(async (session) => {
                  await authenticate();
                  await session.call('recovery.delete', { id: copy.id });
                  await forgetAccountKey();
                  clear();
                  await refresh(session);
                })
              }
            />
            <Button quiet title="Cancel" run={clear} />
          </>
        ) : (
          <>
            {copy && (
              <Button
                title={trusted ? 'Review account backup' : 'Enter recovery key'}
                run={() => {
                  if (!trusted) {
                    clear();
                    select('unlock');
                    return;
                  }
                  run(async (session) => {
                    await authenticate();
                    const code = await savedCode(copy.id);
                    if (!code) throw Error();
                    const data = await restore(session, copy, code, show);
                    clear();
                    onRestore(data);
                  });
                }}
              />
            )}
            {copy &&
              (trusted ? (
                <Button
                  quiet
                  title="Approve another phone"
                  run={() => {
                    clear();
                    select('approve');
                  }}
                />
              ) : (
                <Button
                  quiet
                  title="Pair with trusted phone"
                  run={() =>
                    run(async (session) => {
                      await authenticate();
                      const next = await beginPair(session, copy.id);
                      clear();
                      pending(next);
                    })
                  }
                />
              ))}
            {(!copy || trusted) && (
              <Button
                title={copy ? 'Replace account backup' : 'Create account backup'}
                run={() =>
                  run(async () => {
                    await authenticate();
                    clear();
                    try {
                      prepare(await prepareRecovery(d));
                    } catch {
                      throw new SyncMessage(
                        'Could not prepare this backup. Use file export for collections above 8 MB.',
                      );
                    }
                  })
                }
              />
            )}
            {trusted && (
              <Button
                quiet
                warn
                title="Remove account backup"
                run={() => {
                  clear();
                  select('delete');
                }}
              />
            )}
            <Button
              quiet
              title="Refresh backup status"
              run={() =>
                run(async (session) => {
                  await refresh(session);
                  clear();
                })
              }
            />
          </>
        ))}
    </View>
  );
}
