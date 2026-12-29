import { useState } from 'react';
import { Platform, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as Picker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { alignRows } from './discovery';
import { Button, Choices, Copy, wrap } from './parts';

const scanner = requireOptionalNativeModule<{
  receiptLines: (uri: string, hindi: boolean) => Promise<Parameters<typeof alignRows>[0]>;
}>('GenieVault');
export function ReceiptScanner({ receive }: { receive: (text: string) => void }) {
  const [script, set] = useState('English'),
    [msg, show] = useState(''),
    [busy, wait] = useState(false);
  if (Platform.OS !== 'android' || !scanner?.receiptLines) return null;
  async function scan(camera: boolean) {
    if (busy) return;
    wait(true);
    show('');
    const temp: File[] = [];
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
        show('Camera permission is needed. You can choose a screenshot instead.');
        return;
      }
      const response = await (camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync)({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (response.canceled) return;
      const asset = response.assets[0];
      if (asset.uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/'))) temp.push(new File(asset.uri));
      const ctx = ImageManipulator.manipulate(asset.uri);
      if (Math.max(asset.width, asset.height) > 2600)
        ctx.resize(asset.width > asset.height ? { width: 2600 } : { height: 2600 });
      const image = await ctx.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
      temp.push(new File(saved.uri));
      const text = alignRows(await scanner!.receiptLines(saved.uri, script === 'Hindi'));
      if (!text.trim()) {
        show('No readable text. Use a sharper picture taken straight above the bill.');
        return;
      }
      receive(text);
      show('Read on this phone. Check the receipt and prices before importing.');
    } catch {
      show('Could not scan that bill. Choose another picture or paste the text.');
    } finally {
      for (const file of temp) {
        try {
          if (file.exists) file.delete();
        } catch {}
      }
      wait(false);
    }
  }
  return (
    <>
      <Copy>Read a bill or screenshot on this phone</Copy>
      <Choices values={['English', 'Hindi']} value={script} set={set} />
      {busy ? (
        <Copy>Reading bill…</Copy>
      ) : (
        <View style={wrap}>
          <Button quiet title="Scan bill" run={() => scan(true)} />
          <Button quiet title="Choose bill image" run={() => scan(false)} />
        </View>
      )}
      {!!msg && <Copy>{msg}</Copy>}
    </>
  );
}
