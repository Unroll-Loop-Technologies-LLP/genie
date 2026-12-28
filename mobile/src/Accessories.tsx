import { Studio, modes, type Mode } from './Studio';
import { Editor } from './Collection';
import { useState, useRef } from 'react';
import { View, ScrollView, Text, useWindowDimensions } from 'react-native';
import { available, away, owned, type Item } from './model';
import { c, s, Section, Icon, Tap } from './ui';
import { Card, Button, Chip, Choices, Heading, Copy, useGenie, wrap } from './parts';
import { PieceCard, PieceImage } from './Piece';
import { Avatar, type Outfit } from './Avatar';
import { kindOf, zone, filters, flippable } from './wearables';

function slotKey(i: Item) {
  const kind = kindOf(i);
  return kind === 'Other' ? 'other-' + (i.placement ?? 'Chest') : zone(kind);
}
export function useAccessories(event: string, picked: string) {
  const { d } = useGenie();
  const inventory = d.items.filter((i) => i.kind === 'Accessory' && owned(i));
  const options = inventory.filter((i) => available(i) && !away(d, i.id));
  const requested = options.find((i) => i.id === picked);
  function load(id: string, extra?: Item) {
    const look = d.looks.find((l) => l.event === id);
    const layers = new Map<string, Item>();
    for (const name of [...(look?.ids ?? []), extra?.id]) {
      const piece = options.find((i) => i.id === name);
      if (piece) layers.set(slotKey(piece), piece);
    }
    return { pieces: [...layers.values()], swapped: look?.swapped ?? [] };
  }
  const [state, set] = useState(() => load(event, requested));
  const { pieces, swapped } = state;
  const ids = pieces.map((i) => i.id);
  function toggle(item: Item) {
    const rest = pieces.filter((p) => slotKey(p) !== slotKey(item));
    set({ ...state, pieces: ids.includes(item.id) ? rest : [...rest, item] });
  }
  return {
    inventory,
    options,
    pieces,
    ids,
    swapped: swapped.filter((id) => ids.includes(id)),
    requested,
    toggle,
    selectEvent: (id: string) => set(load(id)),
    clear: () => set({ pieces: [], swapped: [] }),
    swap: (id: string) =>
      set({
        ...state,
        swapped: swapped.includes(id) ? swapped.filter((i) => i !== id) : [...swapped, id],
      }),
  };
}
export type Selection = ReturnType<typeof useAccessories>;
export function Accessories({
  selection: a,
  mode,
  renderMode,
  look,
  baseOnly,
  save,
  openOutfit,
  children,
}: {
  selection: Selection;
  mode: Mode;
  renderMode: (mode: Mode) => void;
  look: Outfit;
  baseOnly: boolean;
  save: (pack: boolean) => void;
  openOutfit: () => void;
  children?: React.ReactNode;
}) {
  const { go, scrollTop } = useGenie();
  const [adding, add] = useState(false);
  const [category, select] = useState('All');
  const [active, focus] = useState(a.pieces.at(-1)?.id);
  const [zoom, zoomIn] = useState(false);
  const rail = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const size = Math.min(248, useWindowDimensions().width - 80);
  const current = a.pieces.find((i) => i.id === active) ?? a.pieces.at(-1);
  const groups = Object.entries(filters).filter(([, kinds]) =>
    a.options.some((i) => (kinds as readonly string[]).includes(kindOf(i))),
  );
  const shown = a.options.filter(
    (i) =>
      category === 'All' ||
      (groups.find(([k]) => category === k)?.[1] as readonly string[] | undefined)?.includes(kindOf(i)),
  );
  const pick = (item: Item) => {
    const removing = a.ids.includes(item.id);
    a.toggle(item);
    if (removing) zoomIn(false);
    focus(removing ? undefined : item.id);
  };
  if (adding)
    return (
      <Editor
        onAccessorySave={(item) => {
          add(false);
          if (item) {
            select('All');
            pick(item);
          }
        }}
      />
    );
  return (
    <>
      <Card>
        <View style={[s.between, { flexWrap: 'wrap' }]}>
          <Heading>Accessories · {a.pieces.length}</Heading>
          <Chip title="Add accessory" run={() => add(true)} />
        </View>
        {!children && (
          <Choices
            values={modes}
            value={mode}
            set={(v) => {
              zoomIn(false);
              renderMode(v);
            }}
          />
        )}
        {mode !== '2D' && !children ? (
          <Studio look={look} selection={a} pixel={mode === 'Pixel'} />
        ) : (
          <View
            style={[
              s.center,
              { backgroundColor: 'white', borderRadius: 17, overflow: 'hidden', minHeight: 270 },
            ]}
          >
            <Avatar
              state={look}
              height={zoom && current ? size : 270}
              accessories={a.pieces}
              swapped={a.swapped}
              focus={zoom ? current : undefined}
            >
              {children}
            </Avatar>
            <View style={{ position: 'absolute', top: 8, left: 8 }}>
              <Text style={[s.tag, { backgroundColor: '#FFFFFFEC', borderRadius: 8, padding: 4 }]}>
                {zoom && current ? 'DETAIL' : '2D'}
              </Text>
            </View>
            {current && (
              <View style={{ position: 'absolute', bottom: 8, right: 8 }}>
                <Button quiet title={zoom ? 'Full look' : 'Close-up'} run={() => zoomIn(!zoom)} />
              </View>
            )}
          </View>
        )}
        {baseOnly && (
          <Text style={s.small}>
            The base outfit is for display only. Only your selected items will be saved.
          </Text>
        )}
        {current ? (
          <>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{current.name}</Text>
                <Text style={s.small}>
                  {current.photo
                    ? 'Your photo'
                    : current.source === 'Sample wardrobe'
                      ? kindOf(current)
                      : 'Sample preview · ' + kindOf(current)}
                </Text>
              </View>
              {flippable(kindOf(current)) && <Chip title="Switch side" run={() => a.swap(current.id)} />}
              <Tap
                label={'Remove ' + current.name}
                style={[
                  s.center,
                  { width: 34, height: 34, borderRadius: 17, backgroundColor: '#DCEAF9' },
                ]}
                onPress={() => pick(current)}
              >
                <Icon name="close" size={19} />
              </Tap>
            </View>
          </>
        ) : (
          <Text style={s.small}>Tap a piece to wear it. Tap it again to take it off.</Text>
        )}
      </Card>
      {a.options.length > 0 && (
        <View style={{ gap: 10 }}>
          <Choices
            values={['All', ...groups.map(([g]) => g)]}
            value={category}
            set={(v) => {
              select(v);
              rail.current?.scrollTo({ x: 0, animated: false });
            }}
          />
          <ScrollView
            ref={rail}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 3 }}
          >
            {shown.map((i) => (
              <PieceCard key={i.id} item={i} selected={a.ids.includes(i.id)} run={() => pick(i)} />
            ))}
          </ScrollView>
        </View>
      )}
      {a.options.length === 0 && (
        <Card>
          <Copy>
            {a.inventory.length
              ? 'All your accessories are currently unavailable.'
              : 'Add your first watch, ring, scarf or other wearable to try it on.'}
          </Copy>
        </Card>
      )}
      {!!a.ids.length && (
        <Section title="WEARING NOW">
          <Card>
            {a.pieces.map((i) => (
              <View key={i.id} style={s.row}>
                <Tap
                  style={[s.row, { flex: 1 }]}
                  label={'Inspect ' + i.name}
                  onPress={() => {
                    focus(i.id);
                    renderMode('2D');
                    zoomIn(true);
                    scrollTop();
                  }}
                >
                  <PieceImage item={i} width={38} height={38} />
                  <Text style={[s.title, { flex: 1, color: current === i ? c.blue : c.ink }]}>
                    {i.name}
                  </Text>
                </Tap>
                <Chip title="Details" run={() => go('Details', i.id)} />
                <Tap label={'Take off ' + i.name} onPress={() => pick(i)}>
                  <Icon name="close" />
                </Tap>
              </View>
            ))}
            <View style={wrap}>
              <Chip
                title="Clear accessories"
                run={() => {
                  a.clear();
                  zoomIn(false);
                }}
              />
              <Chip title="Change outfit" run={openOutfit} />
            </View>
          </Card>
        </Section>
      )}
      {(!!a.ids.length || !baseOnly) && (
        <>
          <Button title="Save look" run={() => save(false)} />
          <Button quiet icon="luggage" title="Save & add to trip" run={() => save(true)} />
        </>
      )}
    </>
  );
}
