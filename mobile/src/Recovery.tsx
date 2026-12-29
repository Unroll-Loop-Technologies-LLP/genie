import { useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getDocumentAsync } from 'expo-document-picker';
import { Button, Copy, Heading, useGenie } from './parts';
import { date, type Data } from './model';
import { s } from './ui';
import { createBackup, decryptBackup, maxBackupBytes, parseBackup } from './backupCodec';

async function download(body: string) {
  const name = 'Genie-' + date() + '-' + Date.now() + '.json';
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  } else {
    const out = new File(Paths.cache, name);
    try {
      out.create();
      out.write(body);
      await Sharing.shareAsync(out.uri, {
        mimeType: 'application/json',
        dialogTitle: 'Save encrypted recovery file',
      });
    } finally {
      if (out.exists) out.delete();
    }
  }
}
export function Recovery({ stage }: { stage: (data: Data | null) => void }) {
  const { d } = useGenie();
  const [backup, setBackup] = useState<{ code: string; body: string }>();
  const [sealed, setSealed] = useState('');
  const [code, setCode] = useState('');
  const [busy, wait] = useState(false);
  const [message, show] = useState('');
  function clear() {
    setBackup(undefined);
    setSealed('');
    setCode('');
    show('');
  }
  async function run(action: () => Promise<void>, problem: string) {
    if (busy) return;
    wait(true);
    show('');
    try {
      await action();
    } catch {
      show(problem);
    } finally {
      wait(false);
    }
  }
  async function restore() {
    const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (result.canceled) return;
    const file = result.assets[0];
    const cached = Platform.OS === 'web' ? null : new File(file.uri);
    let body: string;
    try {
      if (!file.size || file.size > maxBackupBytes) throw Error();
      body = cached ? await cached.text() : await file.file!.text();
    } finally {
      if (cached && cached.uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/')) && cached.exists)
        cached.delete();
    }
    const parsed = parseBackup(body);
    if ('sealed' in parsed) setSealed(parsed.sealed);
    else stage(parsed);
  }
  return (
    <>
      <Copy>
        Use an encrypted backup to move to a new device. Each file has its own recovery key. Genie cannot
        replace a lost key.
      </Copy>
      {busy ? (
        <Copy>Working…</Copy>
      ) : backup ? (
        <View style={{ gap: 12 }}>
          <Heading>Save your recovery key</Heading>
          <Copy>Copy the entire key to a password manager. Keep it separate from the file.</Copy>
          <Text
            selectable
            accessibilityLabel="Recovery key"
            style={[s.body, { fontFamily: 'Mono', padding: 12, backgroundColor: '#ffffff' }]}
          >
            {backup.code}
          </Text>
          <Button
            title="I saved my key · Export file"
            run={() =>
              run(async () => {
                await download(backup.body);
                clear();
              }, 'Could not export the file. Try again.')
            }
          />
          <Button quiet title="Cancel" run={clear} />
        </View>
      ) : sealed ? (
        <View style={{ gap: 12 }}>
          <Heading>Unlock your backup</Heading>
          <TextInput
            accessibilityLabel="Enter recovery key"
            placeholder="Paste recovery key"
            secureTextEntry
            autoCorrect={false}
            autoCapitalize="none"
            value={code}
            onChangeText={setCode}
            style={[s.body, { padding: 14, borderRadius: 14, backgroundColor: 'white' }]}
          />
          <Button
            title="Unlock backup"
            run={() =>
              run(async () => {
                const data = await decryptBackup(sealed, code);
                clear();
                stage(data);
              }, 'Wrong key or damaged backup. Nothing was replaced.')
            }
          />
          <Button quiet title="Cancel" run={clear} />
        </View>
      ) : (
        <>
          <Button
            icon="download"
            title="Export backup"
            run={() =>
              run(async () => {
                stage(null);
                setBackup(await createBackup(d));
              }, 'Cannot create this backup. Encrypted files must fit within 32 MB.')
            }
          />
          <Button
            quiet
            icon="upload"
            title="Restore from file"
            run={() =>
              run(async () => {
                stage(null);
                await restore();
              }, 'Choose a valid Genie backup under 32 MB. Nothing was replaced.')
            }
          />
        </>
      )}
      {!!message && <Copy warm>{message}</Copy>}
    </>
  );
}
