import { View, Text } from 'react-native';
import { useState } from 'react';
import { useProfile, Face, type Sex, type Shape, type Profile } from './AvatarContext';
import * as Files from 'expo-file-system/legacy';
import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import dimensionsByShape from './fit.json';
import { Button, Card, Chip, Choices, Copy, wrap } from './parts';
import { s } from './ui';

export function ProfileEditor() {
  const { profile, save } = useProfile();
  const [draft, edit] = useState<Profile>();
  const [error, report] = useState('');
  const [busy, wait] = useState(false);
  async function pick() {
    if (busy || !draft) return;
    report('');
    wait(true);
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (result.canceled) return;
      const { uri, width, height } = result.assets[0],
        side = Math.min(width, height);
      const ctx = ImageManipulator.manipulate(uri);
      ctx.crop({
        width: side,
        height: side,
        originX: Math.floor((width - side) / 2),
        originY: Math.floor((height - side) / 2),
      });
      ctx.resize({ width: 512, height: 512 });
      const photo = await ctx.renderAsync();
      const { base64, uri: temporary } = await photo.saveAsync({
        base64: true,
        format: SaveFormat.JPEG,
        compress: 0.88,
      });
      // Only delete the intermediate JPEG that this editor just created.
      if (Files.cacheDirectory && temporary.startsWith(Files.cacheDirectory) && temporary !== uri)
        await Files.deleteAsync(temporary, { idempotent: true }).catch(() => {});
      if (!base64 || base64.length > 600000) throw Error();
      edit(
        (old) =>
          old && { ...old, face: { uri: 'data:image/jpeg;base64,' + base64, zoom: 1.35, x: 0, y: 0 } },
      );
    } catch {
      report('Could not open this photo. Try a different portrait.');
    } finally {
      wait(false);
    }
  }
  if (!draft)
    return (
      <View style={[wrap, { justifyContent: 'space-between', paddingHorizontal: 4 }]}>
        <Text style={s.label}>
          {profile.sex} · {profile.shape}
          {profile.face ? ' · My face' : ''}
        </Text>
        <Chip
          title="Edit avatar"
          run={() => {
            report('');
            edit(profile);
          }}
        />
      </View>
    );
  const { face } = draft;
  function adjust(dx: number, dy: number, dz = 0) {
    if (!draft || !face) return;
    const zoom = Math.min(5, Math.max(1, face.zoom + dz));
    const clamp = (v: number, b: number) => Math.min(b, Math.max(-b, v));
    edit({
      ...draft,
      face: {
        ...face,
        zoom,
        x: clamp(face.x + dx, (zoom - 1 / 1.3) / 2),
        y: clamp(face.y + dy, (zoom - 1) / 2),
      },
    });
  }
  return (
    <Card>
      <Text style={s.label}>Avatar</Text>
      <Choices
        values={['Female', 'Male'] as Sex[]}
        value={draft.sex}
        set={(sex) => edit({ ...draft, sex })}
      />
      <Text style={s.label}>Body type</Text>
      <Choices
        values={Object.keys(dimensionsByShape.Female) as Shape[]}
        value={draft.shape}
        set={(shape) => edit({ ...draft, shape })}
      />
      <Copy>
        Use a centred, front-facing portrait. Your photo stays on this device for this session only.
      </Copy>
      {face && (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Face face={face} width={108} />
          <View style={[wrap, { justifyContent: 'center' }]}>
            {(
              [
                ['Left', -0.035, 0, 0],
                ['Right', 0.035, 0, 0],
                ['Up', 0, -0.035, 0],
                ['Down', 0, 0.035, 0],
                ['Zoom in', 0, 0, 0.12],
                ['Zoom out', 0, 0, -0.12],
              ] as const
            ).map(([name, x, y, z]) => (
              <Chip key={name} title={name} run={() => adjust(x, y, z)} />
            ))}
          </View>
        </View>
      )}
      {!!error && <Copy>{error}</Copy>}
      <View style={wrap}>
        <Chip title={busy ? 'Opening…' : face ? 'Replace photo' : 'Choose face photo'} run={pick} />
        {face && <Chip title="Remove photo" run={() => edit({ ...draft, face: undefined })} />}
      </View>
      <View style={wrap}>
        <Button
          title="Apply avatar"
          run={() => {
            if (!busy) {
              save(draft);
              edit(undefined);
            }
          }}
        />
        <Button title="Cancel" quiet run={() => edit(undefined)} />
      </View>
    </Card>
  );
}
