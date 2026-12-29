import { copyFor } from './languages';
import { useState } from 'react';
import { Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Badge, c, Icon, Rise, Round, Row, s, Section, Tap } from './ui';
import { type Page, useGenie, Card, Button, Header, Links, Heading } from './parts';
import { reminders, owned } from './model';
import type { SymbolName } from './symbols';
type Controls = { open: (p: Page) => void; ask: (q: string) => void };

export function Search({
  open,
  ask,
  chat = false,
}: {
  open: Controls['open'];
  ask: Controls['ask'];
  chat?: boolean;
}) {
  const { d } = useGenie();
  const copy = copyFor(d.language);
  const [value, setValue] = useState('');
  const send = () => {
    if (value.trim()) {
      ask(value.trim());
      setValue('');
    }
  };
  const { width, fontScale } = useWindowDimensions();
  const short = (Math.min(width, 430) - (chat ? 190 : 182)) / fontScale < (chat ? 197 : 194);
  const diameter = chat ? 36 : 32;
  return (
    <View
      style={[
        s.glass,
        s.row,
        {
          borderRadius: 60,
          paddingLeft: 16,
          paddingRight: chat ? 8 : 16,
          paddingVertical: chat ? 8 : 12,
          gap: 8,
          backgroundColor: '#FFFFFFBF',
        },
      ]}
    >
      {!chat && <Icon name="search" color={c.slate} />}
      <TextInput
        accessibilityLabel={chat ? 'Message' : 'Search inventory'}
        style={[s.body, { flex: 1, minWidth: 0, padding: 0, minHeight: 26 }]}
        placeholder={
          copy === copyFor('English')
            ? short
              ? 'Ask anything…'
              : copy.search + (chat ? '...' : '')
            : copy.search
        }
        placeholderTextColor={c.muted}
        value={value}
        onChangeText={setValue}
        onSubmitEditing={send}
        returnKeyType={chat ? 'send' : 'search'}
      />
      <Tap label="Voice input" onPress={() => open('Speak')}>
        <Badge name="mic" size={18} box={diameter} tone="sky" />
      </Tap>
      <Tap label="Take photo" onPress={() => open('Photo')}>
        <Badge name="photo_camera" size={18} box={diameter} />
      </Tap>
      {chat && (
        <Tap
          onPress={send}
          label="Send message"
          style={[s.center, { width: 36, height: 36, borderRadius: 18, backgroundColor: c.blue }]}
        >
          <Icon name="arrow_upward" size={18} color="white" />
        </Tap>
      )}
    </View>
  );
}
const actions = [
  [
    ['Scan', 'qr_code_scanner'],
    ['Speak', 'mic'],
    ['Import', 'receipt_long'],
  ],
  [
    ['Move', 'inventory_2'],
    ['Find', 'manage_search'],
    ['Check', 'shopping_cart'],
  ],
] as const;

export const roomIcons: Record<string, SymbolName> = {
  Bedroom: 'bed',
  Kitchen: 'kitchen',
  Office: 'work',
  Storage: 'inventory_2',
};
export const sections = [
  [
    'YOUR THINGS',
    [
      ['inventory_2', 'Inventory', 'Inventory', 'Search everything you own'],
      ['grid_view', 'Spaces', 'Spaces', 'Rooms, shelves and containers'],
      ['shopping_bag', 'Purchases', 'Purchases', 'Orders, returns and replacements'],
      ['task_alt', 'Review', 'Review', 'Check suggested locations'],
      ['shopping_cart', 'Check before buying', 'Check'],
      ['history', 'Activity & reminders', 'Activity'],
    ],
  ],
  [
    'PLAN & ORGANISE',
    [
      ['checkroom', 'Wardrobe', 'Wardrobe', 'Try on outfits and save a look'],
      ['event', 'Events', 'Events', 'Occasions and outfit suggestions'],
      ['luggage', 'Trips', 'Trips', 'Outings, bags, stays and flights'],
      ['kitchen', 'Pantry', 'Pantry', 'Batches and label dates'],
      ['shopping_basket', 'Shopping list', 'Shopping list'],
    ],
  ],
  [
    'CAPTURE & ASK',
    [
      ['add', 'Add an item', 'Add'],
      ['qr_code_scanner', 'Scan a code', 'Scan'],
      ['mic', 'Voice & text', 'Speak'],
      ['add_a_photo', 'Photo', 'Photo'],
      ['receipt_long', 'Import a bill', 'Import'],
      ['auto_awesome', 'Ask Genie', 'Ask Genie'],
    ],
  ],
  [
    'YOUR GENIE',
    [
      ['groups', 'Family', 'Family'],
      ['link', 'Assistants', 'Assistants'],
      ['payments', 'Plans & usage', 'Plans'],
      ['tune', 'Settings', 'Preferences', 'Language & preferences'],
      ['shield', 'Privacy & backup', 'Privacy'],
      ['flag', 'Help & feedback', 'Help'],
    ],
  ],
] as const;
export function Directory() {
  const { d, go, r } = useGenie();
  const profile = r.page === 'Profile';
  return (
    <>
      <Header
        right={
          profile ? undefined : <Round name="person" label="Profile" onPress={() => go('Profile')} />
        }
      />
      {profile && (
        <Card>
          <View style={s.row}>
            <Badge name="person" box={52} size={26} />
            <View style={{ flex: 1 }}>
              <Heading>{d.members[0].name}</Heading>
              <Text style={s.small}>{d.plan} · On this device</Text>
            </View>
          </View>
          <Button title="All features" run={() => go('All features')} />
        </Card>
      )}
      {sections
        .filter((_, i) => !profile || i === 3)
        .map(([title, links]) => (
          <Section key={title} title={title}>
            <Links links={links} />
          </Section>
        ))}
    </>
  );
}
export function Home() {
  const { d, go, ask } = useGenie();
  const copy = copyFor(d.language);
  const items = d.items.filter(owned),
    queue = items.filter((i) => !i.verified),
    tasks = reminders(d);
  const upcoming = d.trips.find((t) => t.active);
  const shortcuts = [
    ['local_mall', 'Purchases'],
    ['checkroom', 'Wardrobe'],
    ['luggage', 'Trips'],
    ['kitchen', 'Pantry'],
  ] as const;
  return (
    <>
      <Rise style={s.between}>
        <Text accessibilityRole="header" style={[s.page, { flex: 1 }]}>
          {copy.greeting}, {d.members[0].name}
        </Text>
        <Round name="notifications" label="Notifications" onPress={() => go('Activity')} />
      </Rise>
      <Rise n={1}>
        <Search open={go} ask={ask} />
      </Rise>
      <Rise n={2} style={[s.glass, s.row, { gap: 0, paddingVertical: 12, paddingHorizontal: 8 }]}>
        {(
          [
            [items.length, copy.items, 'Inventory'],
            [d.rooms.length, copy.spaces, 'Spaces'],
            [d.members.length, copy.members, 'Family'],
          ] as const
        ).map(([n, label, page], i) => (
          <Tap
            key={label}
            onPress={() => go(page)}
            style={[s.center, { flex: 1, gap: 4 }, i > 0 && { borderLeftWidth: 1, borderColor: c.rule }]}
          >
            <Text style={s.metric}>{n}</Text>
            <Text style={[s.small, { textAlign: 'center', lineHeight: 21 }]}>{label}</Text>
          </Tap>
        ))}
      </Rise>
      <Rise n={3} style={{ gap: 12 }}>
        <View style={s.between}>
          <Text style={[s.tag, { paddingLeft: 4, color: c.muted }]}>EXPLORE GENIE</Text>
          <Tap label="All features" onPress={() => go('All features')} style={[s.row, { gap: 3 }]}>
            <Text style={[s.label, { color: c.blue }]}>All features</Text>
            <Icon name="arrow_forward" size={16} />
          </Tap>
        </View>
        <View style={[s.glass, s.row, { gap: 2, paddingVertical: 14 }]}>
          {shortcuts.map(([icon, title], i) => (
            <Tap key={title} onPress={() => go(title)} style={{ flex: 1, alignItems: 'center', gap: 7 }}>
              <Badge name={icon} square tone={i === 1 ? 'warm' : i === 2 ? 'blue' : 'sky'} />
              <Text style={[s.small, { fontFamily: 'Medium', textAlign: 'center' }]}>{title}</Text>
            </Tap>
          ))}
        </View>
      </Rise>
      {!items.length ? (
        <Card>
          <Heading>Remember your first item</Heading>
          <Button title="Add an item" run={() => go('Add')} />
          <Button quiet title="Check a receipt" run={() => go('Import')} />
        </Card>
      ) : (
        <Card tight delay={4}>
          {queue.length ? (
            <Row
              icon="task_alt"
              tone="warm"
              title={'Verify ' + queue.length + ' suggested location' + (queue.length === 1 ? '' : 's')}
              note={queue[0].name + ' · ' + queue[0].room}
              onPress={() => go('Review')}
            />
          ) : upcoming ? (
            <Row
              icon="luggage"
              title={
                upcoming.name +
                ' · ' +
                upcoming.list.filter((p) => p.packed).length +
                ' of ' +
                upcoming.list.length +
                ' packed'
              }
              note={upcoming.start || upcoming.kind}
              onPress={() => go('Trip', upcoming.id)}
            />
          ) : (
            <Row
              icon="history"
              title="Activity & reminders"
              note={tasks.length + ' to check'}
              onPress={() => go('Activity')}
            />
          )}
        </Card>
      )}
      <Rise n={3}>
        <Section title="QUICK ACTIONS">
          {actions.map((row, i) => (
            <View key={i} style={[s.row, { alignItems: 'stretch' }]}>
              {row.map(([name, icon]) => (
                <Tap
                  key={name}
                  style={[
                    s.glass,
                    s.center,
                    { flex: 1, borderRadius: 18, gap: 8, paddingVertical: 16, paddingHorizontal: 8 },
                  ]}
                  onPress={() => (name === 'Find' ? ask('') : go(name))}
                >
                  <Badge name={icon} tone={i ? 'slate' : 'blue'} />
                  <Text style={s.label}>{name}</Text>
                </Tap>
              ))}
            </View>
          ))}
        </Section>
      </Rise>

      <Rise n={4}>
        <Section title="MY SPACES">
          {[0, 2].map(
            (index) =>
              index < d.rooms.length && (
                <View key={index} style={s.row}>
                  {d.rooms.slice(index, index + 2).map((name) => (
                    <Tap
                      key={name}
                      style={[s.glass, { padding: 16, flex: 1, gap: 16 }]}
                      onPress={() => go('Space', name)}
                    >
                      <View style={s.between}>
                        <Badge name={roomIcons[name] || 'grid_view'} tone="sky" square />
                        <Icon name="chevron_right" size={18} color={c.slate} />
                      </View>
                      <View style={{ gap: 4 }}>
                        <Text style={s.room}>{name}</Text>
                        <Text style={s.small}>
                          {items.filter((i) => i.room === name && i.verified).length} items
                        </Text>
                      </View>
                    </Tap>
                  ))}
                </View>
              ),
          )}
        </Section>
      </Rise>
      <Section title="SMART REMINDERS">
        <Card tight>
          {tasks.slice(0, 3).map((t, i) => (
            <Row
              key={t.key}
              icon="notifications"
              tone="warm"
              index={i}
              title={t.title}
              note={t.note}
              onPress={() => go('Details', t.id)}
            />
          ))}
          <Row
            index={tasks.length}
            icon="history"
            title="View activity"
            onPress={() => go('Activity')}
          />
        </Card>
      </Section>
      <Button
        quiet
        title={d.sample ? 'Sample inventory · Manage data' : 'Device storage & backup'}
        run={() => go('Privacy')}
      />
    </>
  );
}
