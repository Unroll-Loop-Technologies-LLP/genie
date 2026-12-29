import { wardrobeOrders } from './purchaseWardrobe';
import { CalendarSync } from './CalendarSync';
import { AvatarProvider, useProfile } from './AvatarContext';
import { ProfileEditor } from './AvatarProfile';
import { Studio, modes, type Mode } from './Studio';
import { Accessories, useAccessories } from './Accessories';
import { PieceCard } from './Piece';
import { MyLook, photoLayers, personalOutfit } from './MyLook';
import { useState, useRef, useContext } from 'react';
import { useWindowDimensions, Text, View, Animated, PanResponder, ScrollView } from 'react-native';
import { Avatar, type Outfit } from './Avatar';
import {
  slots,
  byId,
  available,
  away,
  location,
  owned,
  plan,
  uid,
  validDate,
  type Layers,
} from './model';
import { Header, Card, Button, Chip, Copy, Field, Heading, Choices, Items, useGenie } from './parts';
import { c, s, Tap, Section, Row, Motion, driver, Icon } from './ui';

export function Events() {
  const { d, go, change, notice } = useGenie();
  const [name, set] = useState(''),
    [day, when] = useState(''),
    [occasion, choose] = useState('Festive');
  return (
    <>
      <Header title="Events" />
      <Card>
        <Heading>Plan a look</Heading>
        <Field label="Event" hint="Wedding reception" value={name} set={set} />
        <Field label="Date" hint="YYYY-MM-DD" value={day} set={when} />
        <Choices values={['Festive', 'Casual', 'Work']} value={occasion} set={choose} />
        <Button
          title="Suggest an outfit"
          run={() => {
            if (!day || !validDate(day) || !name.trim()) return notice('Enter a name and date');
            const id = uid();
            change('Added ' + name, (x) => {
              x.events.unshift({ id, name, day, occasion });
            });
            go('Wardrobe', '', id);
          }}
        />
        <Copy>Enter events manually, or import upcoming events read-only from Google Calendar on Android.</Copy>
      </Card>
      <CalendarSync />
      {d.events.map((e) => (
        <Card key={e.id}>
          <Row
            icon="event"
            title={e.name}
            note={e.day + ' · ' + e.occasion}
            onPress={() => go('Wardrobe', '', e.id)}
          />
          <Button
            quiet
            title="Remove event"
            run={() =>
              change('Removed ' + e.name, (x) => {
                x.events = x.events.filter((v) => v.id !== e.id);
                x.looks = x.looks.filter((v) => v.event !== e.id);
              })
            }
          />
        </Card>
      ))}
    </>
  );
}
type Slot = keyof typeof slots;
const groups = Object.keys(slots) as Slot[];
const labels = { top: 'Tops', bottom: 'Bottoms', dress: 'Dresses & sets', shoe: 'Shoes' };
const base: Outfit = { mode: 'dress', top: 'blue', bottom: 'trouser', dress: 'teal', shoe: 'gold' };
export function Wardrobe() {
  return (
    <AvatarProvider>
      <FittingRoom />
    </AvatarProvider>
  );
}
function FittingRoom() {
  const { dimensions } = useProfile();
  const { d, go, r, change, scrollTop } = useGenie();
  const [event, choose] = useState(d.events.find((e) => e.id === r.arg) || d.events[0]);
  const [rear, turn] = useState(false);
  const [mode, renderMode] = useState<Mode>('2D');
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 375;
  const accessories = useAccessories(event?.id || '', r.arg);
  const purchases = wardrobeOrders(d);
  const [orders, showOrders] = useState(r.arg === 'purchases');
  const clothes = d.items.filter((i) => i.kind === 'Clothing' && owned(i));
  function restoreLayers(id: string): Layers {
    const saved = d.looks.find((l) => l.event === id)?.layers || {};
    return Object.fromEntries(
      Object.entries(saved).filter(([, l]) =>
        clothes.some((i) => i.id === l.id && available(i) && !away(d, i.id)),
      ),
    );
  }
  const [layers, wearLayers] = useState<Layers>(() =>
    clothes.some((i) => i.id === r.arg && !i.style && available(i) && !away(d, i.id))
      ? { [byId(d, r.arg).garment ?? 'Top']: { id: r.arg, x: 0, y: 0, scale: 1 } }
      : restoreLayers(event?.id || ''),
  );
  const [view, tab] = useState(
    r.arg === 'purchases'
      ? 'My clothes'
      : accessories.requested
        ? 'Accessories'
        : Object.keys(layers).length && !clothes.some((i) => i.id === r.arg && i.style)
          ? 'My clothes'
          : 'Try on',
  );
  const [personal, makePersonal] = useState(
    view === 'My clothes' || (view === 'Accessories' && !!Object.keys(layers).length),
  );
  const manual = personal && Object.keys(layers).length > 0;
  function switchTab(v: string) {
    if (v === 'Try on' || v === 'My clothes') makePersonal(v === 'My clothes');
    tab(v);
    scrollTop();
  }
  const find = (style: string) => clothes.find((i) => i.style === style);
  const ready = (style: string) => {
    const i = find(style);
    return !!i && available(i) && !away(d, i.id);
  };
  const options = (slot: Slot) => slots[slot].filter(ready);
  function initial(e: typeof event, picked?: string) {
    const outfit = { ...base };
    if (e?.occasion === 'Work') Object.assign(outfit, { mode: 'separates', shoe: 'black' });
    if (e?.occasion === 'Casual')
      Object.assign(outfit, { mode: 'separates', top: 'stripe', bottom: 'jean', shoe: 'white' });
    const saved =
      d.looks.find((l) => l.event === (e?.id || ''))?.ids.map((id) => byId(d, id)?.style) || [];
    for (const style of [...saved, picked])
      if (style && ready(style))
        for (const slot of groups)
          if (slots[slot].includes(style)) {
            outfit[slot] = style;
            if (slot !== 'shoe') outfit.mode = slot === 'dress' ? 'dress' : 'separates';
          }
    for (const slot of groups) if (!ready(outfit[slot])) outfit[slot] = options(slot)[0] || '';
    if (!outfit.dress) outfit.mode = 'separates';
    if (!outfit.top || !outfit.bottom) outfit.mode = 'dress';
    return outfit;
  }
  const [look, wear] = useState(() => initial(event, r.arg));
  const active: Slot[] = look.mode === 'dress' ? ['dress', 'shoe'] : ['top', 'bottom', 'shoe'];
  const good = active.every((k) => ready(look[k]));
  const ids = [
    ...(manual
      ? Object.values(layers).map((l) => l.id)
      : good
        ? active.map((k) => find(look[k])!.id)
        : []),
    ...accessories.ids,
  ];
  const motion = useContext(Motion);
  const fade = useRef(new Animated.Value(1)).current;
  function update(next: Outfit) {
    wear(next);
    if (motion) {
      fade.setValue(0.55);
      Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: driver }).start();
    }
  }
  function cycle(slot: Slot, step: number) {
    const values = options(slot);
    if (values.length)
      update({
        ...look,
        [slot]: values[(values.indexOf(look[slot]) + step + values.length) % values.length],
      });
  }
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (e, g) => {
      if (Math.abs(g.dx) > 20)
        cycle(
          e.nativeEvent.locationY > 280
            ? 'shoe'
            : look.mode === 'dress'
              ? 'dress'
              : e.nativeEvent.locationY < 135
                ? 'top'
                : 'bottom',
          g.dx > 0 ? -1 : 1,
        );
    },
  });
  const save = (pack = false) => {
    const t = d.trips.find((v) => v.id === r.id);
    change('Saved outfit for ' + (event?.name || 'everyday'), (x) => {
      x.looks = x.looks.filter((l) => l.event !== (event?.id || ''));
      x.looks.push({
        event: event?.id || '',
        ids,
        layers: manual ? layers : undefined,
        swapped: accessories.swapped,
      });
      if (pack && t) plan(x.trips.find((v) => v.id === t.id)!, ids);
    });
    if (pack) t ? go('Trip', t.id) : go('Trips', ids.join(','));
  };
  return (
    <>
      <Header
        subtitle={clothes.length + ' pieces · ' + accessories.inventory.length + ' accessories'}
        right={
          <Tap
            label="Events"
            onPress={() => go('Events')}
            style={[s.glass, s.center, { width: 44, height: 44 }]}
          >
            <Icon name="event" />
          </Tap>
        }
      />
      <View
        style={[
          s.glass,
          { flexDirection: 'row', flexWrap: 'wrap', padding: 4, gap: 2, borderRadius: 24 },
        ]}
      >
        {['Try on', 'Accessories', 'My clothes', 'Saved looks'].map((v, n) => (
          <Tap
            key={v}
            label={v}
            onPress={() => switchTab(v)}
            style={[
              s.center,
              {
                ...(compact
                  ? { flexBasis: '48%' as const, flexGrow: 1 }
                  : { flex: n === 0 ? 0.75 : 1.1 }),
                borderRadius: 20,
                backgroundColor: view === v ? c.blue : 'transparent',
                paddingVertical: 9,
              },
            ]}
          >
            <Text
              style={[
                s.small,
                { textAlign: 'center', fontFamily: 'Medium', color: view === v ? 'white' : c.blue },
              ]}
            >
              {v}
            </Text>
          </Tap>
        ))}
      </View>
      {view === 'My clothes' && (
        <>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip
              title={'From purchases · ' + purchases.reduce((sum, [, items]) => sum + items.length, 0)}
              on={orders}
              run={() => showOrders(!orders)}
            />
            <Chip title="Import a receipt" run={() => go('Import')} />
          </View>
          {orders && (
            <>
              <Copy>
                {purchases.length
                  ? 'Confirm suggested locations before trying items on. Add a clothing photo to preview your own item.'
                  : 'Import a receipt to see clothes, shoes and accessories grouped here.'}
              </Copy>
              {purchases.map(([title, items]) => (
                <Section key={title} title={title.toUpperCase()}>
                  <Items items={items} />
                </Section>
              ))}
            </>
          )}
        </>
      )}
      {view !== 'Saved looks' && !(view === 'My clothes' && orders) && <ProfileEditor />}
      {view === 'Accessories' ? (
        <Accessories
          selection={accessories}
          mode={mode}
          renderMode={renderMode}
          look={manual ? personalOutfit(d, layers) : good ? look : base}
          baseOnly={!good && !manual}
          save={save}
          openOutfit={() => switchTab(manual ? 'My clothes' : 'Try on')}
        >
          {manual ? photoLayers(d, layers, dimensions) : null}
        </Accessories>
      ) : null}
      {view === 'Accessories' ? null : view === 'My clothes' ? (
        <>
          <MyLook
            layers={layers}
            wear={wearLayers}
            trip={r.id}
            event={event?.id || ''}
            accessories={accessories}
          />
          {accessories.inventory.length > 0 && (
            <Section title="ACCESSORIES">
              <Items items={accessories.inventory} />
            </Section>
          )}
          <Items items={clothes} />
        </>
      ) : view === 'Saved looks' ? (
        <>
          {!d.looks.length && (
            <Card>
              <Copy>Save a look to reuse it for a trip or event.</Copy>
            </Card>
          )}
          {d.looks.map((l) => (
            <Card key={l.event}>
              <Heading>{d.events.find((e) => e.id === l.event)?.name || 'Everyday'}</Heading>
              <Button
                quiet
                title="View look"
                run={() => {
                  const e = d.events.find((e) => e.id === l.event);
                  if (e) {
                    choose(e);
                    update(initial(e));
                  } else {
                    update(initial(event));
                  }
                  accessories.selectEvent(l.event);
                  turn(false);
                  wearLayers(restoreLayers(l.event));
                  switchTab(l.layers ? 'My clothes' : 'Try on');
                }}
              />
              {l.ids.map((id) => (
                <Chip key={id} title={byId(d, id).name} run={() => go('Details', id)} />
              ))}
              {l.ids.every((id) => available(byId(d, id)) && !away(d, id)) ? (
                <Button title="Add to trip" run={() => go('Trips', l.ids.join(','))} />
              ) : (
                <Copy warm>Some pieces are unavailable.</Copy>
              )}
            </Card>
          ))}
        </>
      ) : (
        <>
          <Card>
            <View style={s.between}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.tag}>{event?.day || 'EVERYDAY'}</Text>
                <Heading>{event?.name || 'Choose your pieces'}</Heading>
              </View>
              <Chip title="Events" run={() => go('Events')} />
            </View>
            {!!d.events.length && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {d.events.map((e) => (
                  <Chip
                    key={e.id}
                    on={e.id === event?.id}
                    title={e.name}
                    run={() => {
                      choose(e);
                      accessories.selectEvent(e.id);
                      wearLayers(restoreLayers(e.id));
                      update(initial(e));
                    }}
                  />
                ))}
              </ScrollView>
            )}
            <Choices
              values={['Dresses & sets', 'Separates']}
              value={look.mode === 'dress' ? 'Dresses & sets' : 'Separates'}
              set={(v) => update({ ...look, mode: v === 'Separates' ? 'separates' : 'dress' })}
            />
            {good ? (
              <>
                <Choices values={modes} value={mode} set={renderMode} />
                {mode !== '2D' ? (
                  <Studio look={look} selection={accessories} pixel={mode === 'Pixel'} />
                ) : (
                  <View
                    style={[
                      s.center,
                      { backgroundColor: 'white', borderRadius: 20, paddingVertical: 8 },
                    ]}
                    {...pan.panHandlers}
                  >
                    <Animated.View style={{ opacity: fade }} pointerEvents="none">
                      <Avatar
                        state={look}
                        rear={rear}
                        accessories={accessories.pieces}
                        swapped={accessories.swapped}
                      />
                    </Animated.View>
                    <View style={{ position: 'absolute', right: 10, bottom: 12 }}>
                      <Button
                        quiet
                        icon="3d_rotation"
                        title={rear ? 'Front' : 'Back'}
                        run={() => turn(!rear)}
                      />
                    </View>
                    <View style={{ position: 'absolute', left: 8, top: 140 }}>
                      <Tap
                        label="Previous piece"
                        style={[s.center, { width: 40, height: 44 }]}
                        onPress={() => cycle(active[0], -1)}
                      >
                        <Icon name="arrow_back" />
                      </Tap>
                    </View>
                    <View style={{ position: 'absolute', right: 8, top: 140 }}>
                      <Tap
                        label="Next piece"
                        style={[s.center, { width: 40, height: 44 }]}
                        onPress={() => cycle(active[0], 1)}
                      >
                        <Icon name="arrow_forward" />
                      </Tap>
                    </View>
                  </View>
                )}
                <View style={s.between}>
                  <Text style={[s.small, { flex: 1 }]}>
                    {mode !== '2D'
                      ? 'Select a piece below.'
                      : rear && accessories.ids.length
                        ? 'Accessories are visible in the front view.'
                        : 'Swipe the avatar to change pieces.'}
                  </Text>
                  <Chip
                    title={'Accessories · ' + accessories.ids.length}
                    run={() => switchTab('Accessories')}
                  />
                </View>
              </>
            ) : (
              <Copy>
                No complete illustrated outfit is available in this category. Check laundry and packed
                pieces in My clothes.
              </Copy>
            )}
          </Card>
          {active.map((k) => (
            <Section title={labels[k].toUpperCase()} key={k}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
              >
                {options(k).map((style) => (
                  <PieceCard
                    key={style}
                    item={find(style)!}
                    selected={look[k] === style}
                    run={() => update({ ...look, [k]: style })}
                  />
                ))}
              </ScrollView>
            </Section>
          ))}
          {good && (
            <Card>
              {ids.map((id) => (
                <Row
                  key={id}
                  icon="checkroom"
                  title={byId(d, id).name}
                  note={location(byId(d, id))}
                  onPress={() => go('Details', id)}
                />
              ))}
              <Button title="Save look" run={() => save()} />
              <Button quiet icon="luggage" title="Save & add to trip" run={() => save(true)} />
            </Card>
          )}
        </>
      )}
    </>
  );
}
