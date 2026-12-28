import { copyFor, matchesTerm } from './languages';
import React from 'react';
import { Text, View } from 'react-native';
import { Badge, c, Rise, Round, Row, s } from './ui';
import { Chip, Button, Copy, Items, useGenie, wrap } from './parts';
import {
  lower,
  location,
  available,
  owned,
  byId,
  addOnce,
  away,
  plan,
  move,
  date,
  status,
  type Data,
  type Item,
} from './model';

function Prompt({ text }: { text: string }) {
  return (
    <View
      style={[
        s.glass,
        {
          alignSelf: 'flex-end',
          maxWidth: '85%',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomRightRadius: 10,
          borderColor: '#FFFFFF4D',
          backgroundColor: '#005284E6',
          boxShadow: '0px 10px 24px -6px rgba(0,82,132,.3)',
        },
      ]}
    >
      <Text style={[s.body, { color: c.white }]}>{text}</Text>
    </View>
  );
}
function Reply({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <View style={[s.glass, { padding: 16, gap: 12, backgroundColor: '#FFFFFFA6' }]}>
      <View style={[s.row, { gap: 8 }]}>
        <Badge name="auto_awesome-fill" box={28} size={16} />
        <Text style={[s.tag, { color: c.blue }]}>GENIE · LOCAL SEARCH</Text>
      </View>
      <Text style={s.body}>{text}</Text>
      {children}
    </View>
  );
}

const aliases: Record<string, string[]> = {
  sony: ['battery', 'batteries', 'camera', 'कैमरा', 'lens'],
  passport: ['पासपोर्ट'],
  adapter: ['अडैप्टर', 'एडाप्टर', 'एडॉप्टर', 'adapter'],
  milk: ['दूध', 'doodh'],
  atta: ['आटा'],
  rice: ['चावल', 'chawal'],
  charger: ['चार्जर'],
};
export function search(d: Data, query: string, prior?: Item) {
  const q = lower(query);
  const preferred = d.prefs.find((p) => q.includes(lower(p.phrase)));
  if (preferred) return d.items.filter((i) => i.id === preferred.id);
  if (/lent|borrow|उधार/.test(q) && !q.includes('mark')) return d.items.filter((i) => i.borrower);
  if (/warrant|वारंटी/.test(q))
    return d.items.filter(
      (i) => owned(i) && i.warranty && i.warranty >= date() && i.warranty <= date(30),
    );
  if (/duplicate/.test(q))
    return d.items.filter((i) => d.items.some((x) => x !== i && lower(x.name) === lower(i.name)));
  const matches = d.items.filter((i) => {
    const name = lower(i.name);
    return (
      matchesTerm(i.id, q, d.language) ||
      name.includes(q) ||
      q.includes(name) ||
      aliases[i.id]?.some((a) => q.includes(a)) ||
      name.split(' ').some((v) => v.length > 3 && q.split(/[^a-z0-9]+/).includes(v)) ||
      [i.barcode, i.note, location(i)].some((x) => x && lower(x).includes(q))
    );
  });
  return !matches.length && prior && /it\b|this|that|isko|इसे|remind|pack|lend|move/.test(q)
    ? [prior]
    : matches;
}
function Result({ query, items }: { query: string; items: Item[] }) {
  const { d, go, change } = useGenie();
  const q = lower(query),
    chosen = items.find(available) || items[0],
    trip = d.trips.find((t) => t.active && q.includes(lower(t.name))) || d.trips.find((t) => t.active);
  const remind = 'Check ' + (chosen?.name || 'item') + (trip ? ' before ' + trip.name : '');
  const planned = trip?.list.some((x) => x.id === chosen?.id);
  const copy = copyFor(
    d.language === 'English'
      ? /[\u0900-\u097F]/.test(q)
        ? 'Hindi'
        : q.includes('kahan')
          ? 'Hinglish'
          : 'English'
      : d.language,
  );
  const proposal = /blue pouch|ब्लू पाउच/.test(q) && /rakha|move|रखा/.test(q);
  const wardrobe = /outfit|wear|dress|पहन/.test(q);
  return (
    <Reply
      text={
        items.length
          ? copy.results + ' · ' + items.length
          : wardrobe && copy === copyFor('English')
            ? 'Try a look for an occasion.'
            : copy.empty
      }
    >
      {items.length > 0 && <Items items={items} />}
      {chosen && (
        <>
          {available(chosen) && (
            <Copy>
              {copy.location} · {location(chosen)} · {chosen.updated}
            </Copy>
          )}
          <View style={wrap}>
            {proposal && available(chosen) && !away(d, chosen.id) && (
              <Button
                title="Confirm move to Blue pouch"
                run={() =>
                  change('Moved ' + chosen.name, (x) =>
                    move(byId(x, chosen.id), chosen.room, 'Blue pouch'),
                  )
                }
              />
            )}
            {available(chosen) && trip && !away(d, chosen.id) && (
              <Button
                quiet
                title={planned ? 'Open ' + trip.name : 'Add ' + chosen.name + ' to ' + trip.name}
                run={() =>
                  planned
                    ? go('Trip', trip.id)
                    : change('Planned ' + chosen.name, (x) =>
                        plan(x.trips.find((t) => t.id === trip.id)!, [chosen.id]),
                      )
                }
              />
            )}
            {!d.tasks.includes(remind) && (
              <Chip
                title="Remind me in Activity"
                run={() => change('Saved reminder', (x) => addOnce(x.tasks, remind))}
              />
            )}
            {owned(chosen) && <Chip title="Correct location" run={() => go('Move', chosen.id)} />}
            {available(chosen) && !away(d, chosen.id) && (
              <Chip title="Lend" run={() => go('Lend', chosen.id)} />
            )}
            <Chip title="Remember phrase" run={() => go('Preferences', chosen.id, query)} />
          </View>
        </>
      )}
      {wardrobe && <Button title="Open wardrobe" run={() => go('Wardrobe')} />}
      {!items.length && <Button quiet title="Record an item" run={() => go('Add')} />}
      {/list|shopping|kharid|लिस्ट/.test(q) && chosen && (
        <Button quiet title="Add to shopping list" run={() => go('Shopping list', chosen.name)} />
      )}
      <Chip title="Report a mistake" run={() => go('Help')} />
    </Reply>
  );
}
export function Ask() {
  const { d, go, ask, questions } = useGenie();
  const words = copyFor(d.language);
  const camera = byId(d, 'sony'),
    w = search(d, 'warranties');
  let prior: Item | undefined = camera;
  return (
    <>
      <Rise style={s.between}>
        <View style={{ gap: 4, flex: 1 }}>
          <Text accessibilityRole="header" style={s.page}>
            Ask AI
          </Text>
          <Text style={s.small}>
            {d.items.filter(owned).length} {words.items} · {d.rooms.length} {words.spaces}
          </Text>
        </View>
        <Round name="notifications" label="Notifications" onPress={() => go('Activity')} />
      </Rise>
      <Rise n={1} style={wrap}>
        {(words === copyFor('English')
          ? ["Where's my passport?", 'Items lent out', 'Duplicate gear', 'Adapter kahan hai?']
          : [words.passport, words.sony, words.milk]
        ).map((q) => (
          <Chip key={q} title={q} run={() => ask(q)} />
        ))}
      </Rise>
      {words === copyFor('English') && camera && (
        <>
          <Prompt text="Where did I put my Sony camera and spare batteries?" />
          <Reply
            text={
              available(camera)
                ? 'Your ' +
                  camera.name.replace(/ Kit$/, '') +
                  ' and 2 NP-FZ100 spare batteries are stored in ' +
                  camera.room +
                  '.'
                : camera.name + ' · ' + status(camera)
            }
          >
            <Items items={[camera]} />
            <View style={wrap}>
              {camera.verified && owned(camera) && !away(d, camera.id) && (
                <Chip title={'Locate in ' + camera.room} run={() => go('Space', camera.room)} />
              )}
              {(camera.borrower || (available(camera) && !away(d, camera.id))) && (
                <Chip
                  title={camera.borrower ? 'Mark as returned' : 'Mark as lent'}
                  run={() => go('Lend', camera.id)}
                />
              )}
            </View>
          </Reply>
        </>
      )}
      {words === copyFor('English') && !!w.length && (
        <>
          <Prompt text="Which warranties are expiring soon?" />
          <Reply text={'You have ' + w.length + ' warranties expiring within the next 30 days.'}>
            <View style={[s.glass, { paddingHorizontal: 12 }]}>
              {w.map((i, n) => (
                <Row
                  key={i.id}
                  title={i.name}
                  index={n}
                  note={i.room + ' · ' + i.warranty}
                  icon="verified_user"
                  tone="warm"
                  onPress={() => go('Details', i.id)}
                />
              ))}
            </View>
          </Reply>
        </>
      )}
      {words !== copyFor('English') && !questions.length && (
        <Reply text={words.search}>
          <Chip title={words.language + ' · ' + d.language} run={() => go('Language')} />
        </Reply>
      )}
      {questions.map((q, n) => {
        const items = search(d, q, prior);
        prior = items.find(available) || items[0] || prior;
        return (
          <Rise key={n} style={{ gap: 16 }}>
            <Prompt text={q} />
            <Result query={q} items={items} />
          </Rise>
        );
      })}
    </>
  );
}
