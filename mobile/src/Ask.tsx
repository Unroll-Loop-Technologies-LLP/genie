import { copyFor } from './languages';
import React, { useState } from 'react';
import { z } from 'zod';
import { answer, search } from './intelligence';
import { askModel, supported, SyncMessage } from './vault';
import { runAccountTask } from './autoSync';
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
  date,
  status,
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
        <Text style={[s.tag, { color: c.blue }]}>GENIE · YOUR INVENTORY</Text>
      </View>
      <Text style={s.body}>{text}</Text>
      {children}
    </View>
  );
}

const interpretation = z.object({
  item: z.string().trim().min(1).max(120),
  engine: z.enum(['local', 'cloudflare']),
});
function AssistedSearch({ query, receive }: { query: string; receive: (value: string) => void }) {
  const [busy, wait] = useState(false),
    [message, show] = useState('');
  if (!supported || query.length > 480) return null;
  async function ask() {
    if (busy) return;
    wait(true);
    try {
      const result = interpretation.parse(await runAccountTask(() => askModel(query)));
      receive(result.item);
      show(
        (result.engine === 'local' ? 'Local model' : 'Cloudflare AI') +
          ' · Search term “' +
          result.item +
          '”',
      );
    } catch (e) {
      show(
        e instanceof SyncMessage ? e.message : 'Could not interpret that. Local search is available.',
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Copy>
        Send only this question to Genie for AI interpretation. Your inventory is searched on this phone.
      </Copy>
      {busy ? <Copy>Interpreting…</Copy> : <Button quiet title="Search with Genie" run={ask} />}
      {!!message && <Copy>{message}</Copy>}
    </>
  );
}
function Result({
  query,
  result,
  latest,
  receive,
}: {
  query: string;
  result: ReturnType<typeof answer>;
  latest: boolean;
  receive: (term: string) => void;
}) {
  const { items, steps, error } = result;
  const [done, finish] = useState('');
  const { d, go, change } = useGenie();
  const q = lower(query),
    chosen = items.length === 1 ? items[0] : undefined,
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
  const wardrobe = /outfit|wear|dress|पहन/.test(q);
  return (
    <Reply
      text={
        done ||
        error ||
        (steps.length
          ? latest
            ? 'Review these changes'
            : 'Earlier request'
          : items.length
            ? copy.results + ' · ' + items.length
            : wardrobe && copy === copyFor('English')
              ? 'Try a look for an occasion.'
              : copy.empty)
      }
    >
      {items.length > 0 && <Items items={items} />}
      {!done && latest && steps.length > 0 && (
        <>
          {steps.map((step, index) => (
            <Copy key={index}>{step.label}</Copy>
          ))}
          <Button
            title="Confirm changes"
            run={() => {
              if (done) return;
              change(
                'Applied ' + steps.length + ' Genie step' + (steps.length === 1 ? '' : 's'),
                (x) => {
                  for (const step of steps) step.run(x);
                },
              );
              finish('Changes applied');
            }}
          />
          <Chip title="Cancel" run={() => finish('Cancelled')} />
        </>
      )}
      {latest && !done && !steps.length && !error && <AssistedSearch query={query} receive={receive} />}
      {chosen && (
        <>
          {chosen.lost && chosen.verified && (
            <Copy>
              Last known · {location(chosen)} · {chosen.updated}
            </Copy>
          )}
          {available(chosen) && (
            <Copy>
              {copy.location} · {location(chosen)} · {chosen.updated}
            </Copy>
          )}
          <View style={wrap}>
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
      {!steps.length && !items.length && <Button quiet title="Record an item" run={() => go('Add')} />}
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
  const [hints, setHints] = useState<Record<number, string>>({});
  let prior: Item | undefined;
  return (
    <>
      <Rise style={s.between}>
        <View style={{ gap: 4, flex: 1 }}>
          <Text accessibilityRole="header" style={s.page}>
            Ask Genie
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
      {!questions.length && (
        <Copy>
          Try “Move my passport to Office, top drawer and remind me to check it”. Review each step before
          confirming.
        </Copy>
      )}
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
        const result = answer(d, q, prior, hints[n]);
        prior = result.items.length === 1 ? result.items[0] : undefined;
        return (
          <Rise key={n} style={{ gap: 16 }}>
            <Prompt text={q} />
            <Result
              query={q}
              result={result}
              latest={n === questions.length - 1}
              receive={(term) => setHints((prev) => ({ ...prev, [n]: term }))}
            />
          </Rise>
        );
      })}
    </>
  );
}
