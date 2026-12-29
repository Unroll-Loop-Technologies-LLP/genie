import { useProfile } from './AvatarContext';
import type { Selection } from './Accessories';
import { hasPiece, PieceCard } from './Piece';
import { useState } from 'react';
import { Image } from 'react-native-svg';
import { View, Text, ScrollView } from 'react-native';
import { Card, Heading, Copy, Choices, Button, Chip, useGenie, wrap } from './parts';
import { available, away, byId, plan, slots, type Data, type Layers } from './model';
import { Avatar, type Outfit } from './Avatar';
import { s, Tap } from './ui';

const positions = {
  Top: [30, 45, 70, 92],
  Bottom: [27, 130, 76, 163],
  Dress: [23, 51, 84, 236],
  Shoes: [36, 289, 58, 37],
  Extra: [80, 100, 52, 64],
};
type Slot = keyof typeof positions;
type Layer = { id: string; x: number; y: number; scale: number };
export function personalOutfit(d: Data, layers: Layers): Outfit {
  const sample = (key: Slot) => {
    const item = layers[key] && byId(d, layers[key].id);
    return item && !item.photo && hasPiece(item) ? item.style : undefined;
  };
  return {
    mode: sample('Dress') ? 'dress' : 'separates',
    top: sample('Top') || 'green',
    bottom: sample('Bottom') || 'jean',
    dress: sample('Dress') || 'teal',
    shoe: sample('Shoes') || 'white',
  };
}
export function photoLayers(d: Data, layers: Layers, dimensions: number[]) {
  const unit = 895 / 330;
  return (['Bottom', 'Top', 'Dress', 'Shoes', 'Extra'] as Slot[]).map((k) => {
    const l = layers[k];
    if (!l) return null;
    const uri = byId(d, l.id)?.photo;
    if (!uri) return null;
    const [x, y, w, h] = positions[k];
    const [shoulder, waist, hip] = dimensions;
    const stretch =
      k === 'Shoes'
        ? 1
        : k === 'Top'
          ? Math.max(shoulder, waist)
          : k === 'Dress'
            ? Math.max(shoulder, hip, waist)
            : hip;
    return (
      <Image
        key={k}
        href={{ uri }}
        x={(x + l.x - 64.5 + (w * (1 - l.scale)) / 2) * unit * stretch}
        y={60 + (y + l.y + (h * (1 - l.scale)) / 2) * unit}
        width={w * l.scale * unit * stretch}
        height={h * l.scale * unit}
        preserveAspectRatio="none"
      />
    );
  });
}
export function MyLook({
  trip,
  event,
  accessories,
  layers,
  wear,
}: {
  trip: string;
  event: string;
  accessories: Selection;
  layers: Layers;
  wear: React.Dispatch<React.SetStateAction<Layers>>;
}) {
  const { d, go, change } = useGenie();
  const { dimensions } = useProfile();
  const own = d.items.filter((i) => i.kind === 'Clothing' && available(i) && !away(d, i.id));
  const [slot, set] = useState<Slot>(() => (Object.keys(layers)[0] as Slot) ?? 'Top');
  const patch = (values: Partial<Layer>) =>
    wear((old) => ({ ...old, [slot]: { ...old[slot], ...values } }));
  const pick = (id: string) => {
    const item = byId(d, id);
    const target =
      hasPiece(item) && !item.photo
        ? slots.top.includes(item.style)
          ? 'Top'
          : slots.bottom.includes(item.style)
            ? 'Bottom'
            : slots.dress.includes(item.style)
              ? 'Dress'
              : 'Shoes'
        : (item.garment ?? slot);
    set(target);
    const next = { ...layers };
    for (const k of Object.keys(next) as Slot[]) if (next[k]?.id === id) delete next[k];
    if (target === 'Dress') {
      delete next.Top;
      delete next.Bottom;
    }
    if (target === 'Top' || target === 'Bottom') delete next.Dress;
    next[target] = { id, x: 0, y: 0, scale: 1 };
    wear(next);
  };
  const selected = layers[slot];
  const sample = (layer: Slot) => {
    const item = layers[layer] && byId(d, layers[layer].id);
    return item && !item.photo && hasPiece(item) ? item.style : undefined;
  };
  const ids = [...Object.values(layers).map((l) => l.id), ...accessories.ids];
  const save = (pack: boolean) => {
    change('Saved personal outfit', (x) => {
      x.looks = x.looks.filter((l) => l.event !== event);
      x.looks.push({ event, ids, swapped: accessories.swapped, layers });
      if (pack && trip) plan(x.trips.find((t) => t.id === trip)!, ids);
    });
    if (pack) trip ? go('Trip', trip) : go('Trips', ids.join(','));
  };
  return (
    <>
      <Card>
        <Heading>Style your clothes</Heading>
        <Copy>
          Choose a layer, then a piece. Front-facing cutouts work best. The base outfit stays underneath.
          Save the selected items for packing.
        </Copy>
        <Choices scroll values={Object.keys(positions) as Slot[]} value={slot} set={set} />
        <View style={[s.center, { backgroundColor: 'white', borderRadius: 18, paddingVertical: 8 }]}>
          <View style={{ width: 129, height: 330 }}>
            <Avatar
              accessories={accessories.pieces}
              swapped={accessories.swapped}
              state={personalOutfit(d, layers)}
            >
              {photoLayers(d, layers, dimensions)}
            </Avatar>
          </View>
        </View>
        {selected && (
          <>
            <Heading>{byId(d, selected.id).name}</Heading>
            {byId(d, selected.id).photo ? (
              <View style={wrap}>
                {(
                  [
                    ['←', 'Left', -4, 0],
                    ['→', 'Right', 4, 0],
                    ['↑', 'Up', 0, -4],
                    ['↓', 'Down', 0, 4],
                  ] as const
                ).map(([label, direction, dx, dy]) => (
                  <Tap
                    key={label}
                    label={'Move ' + direction}
                    onPress={() =>
                      patch({
                        x: Math.max(-50, Math.min(50, selected.x + dx)),
                        y: Math.max(-60, Math.min(60, selected.y + dy)),
                      })
                    }
                    style={[s.glass, s.center, { width: 44, height: 44 }]}
                  >
                    <Text style={s.room}>{label}</Text>
                  </Tap>
                ))}
                <Chip title="Larger" run={() => patch({ scale: Math.min(selected.scale + 0.1, 1.6) })} />
                <Chip
                  title="Smaller"
                  run={() => patch({ scale: Math.max(selected.scale - 0.1, 0.5) })}
                />
              </View>
            ) : sample(slot) ? (
              <Copy>Shown on your avatar.</Copy>
            ) : (
              <Copy>This piece has no photo. It can still be saved in a look.</Copy>
            )}
            <View style={wrap}>
              <Chip title="Edit photo" run={() => go('Edit', selected.id)} />
              <Chip
                title="Remove layer"
                run={() => {
                  const next = { ...layers };
                  delete next[slot];
                  wear(next);
                }}
              />
            </View>
          </>
        )}
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }} showsHorizontalScrollIndicator={false}>
          {own
            .slice()
            .sort((a, b) => Number(!!b.photo) - Number(!!a.photo))
            .map((i) => (
              <PieceCard key={i.id} item={i} selected={i.id === selected?.id} run={() => pick(i.id)} />
            ))}
        </ScrollView>
        <Button quiet title="Add clothing" run={() => go('Add', '', 'clothes')} />
      </Card>
      {!!ids.length && (
        <Card>
          <Heading>{d.events.find((e) => e.id === event)?.name || 'Everyday'}</Heading>
          <Copy>{ids.map((id) => byId(d, id).name).join(' · ')}</Copy>
          <Button title="Save look" run={() => save(false)} />
          <Button quiet title="Save & add to trip" run={() => save(true)} />
        </Card>
      )}
    </>
  );
}
