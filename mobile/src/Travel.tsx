import { useState } from 'react';
import { View, Text, Linking } from 'react-native';
import {
  addOnce,
  available,
  away,
  byId,
  location,
  lower,
  move,
  plan,
  trip,
  validDate,
  type Trip,
  type Pack,
  type Item,
} from './model';
import {
  Header,
  Button,
  Card,
  Copy,
  Heading,
  Choices,
  Chip,
  Field,
  Items,
  useGenie,
  wrap,
} from './parts';
import { c, Icon, s, Row, Section, Tap } from './ui';
const policy =
  'https://www.airindia.com/in/en/travel-information/baggage-guidelines/restricted-baggage.html';
export function Trips() {
  const { d, r, go, change, notice } = useGenie();
  const [kind, choose] = useState<Trip['kind']>('Vacation'),
    [name, set] = useState(''),
    [start, from] = useState(''),
    [end, to] = useState('');
  const ids = r.id ? r.id.split(',') : [];
  const open = (t: Trip) => {
    if (ids.length) change('Added to ' + t.name, (x) => plan(x.trips.find((p) => p.id === t.id)!, ids));
    go('Trip', t.id);
  };
  return (
    <>
      <Header
        subtitle={
          ids.length ? 'Choose where to add ' + ids.length + ' items' : 'Plan a day out or a longer stay'
        }
      />
      {d.trips.map((t) => (
        <Tap key={t.id} style={[s.glass, { padding: 18, gap: 12 }]} onPress={() => open(t)}>
          <View style={s.between}>
            <Text style={s.tag}>
              {t.kind.toUpperCase()} · {t.active ? t.start || 'Dates open' : 'Complete'}
            </Text>
            <Icon name="luggage" />
          </View>
          <Text style={s.large}>{t.name}</Text>
          <View style={{ height: 7, borderRadius: 8, backgroundColor: c.sky }}>
            <View
              style={{
                height: 7,
                borderRadius: 8,
                backgroundColor: c.blue,
                width: ((100 * t.list.filter((p) => p.packed).length) / Math.max(1, t.list.length) +
                  '%') as `${number}%`,
              }}
            />
          </View>
          <View style={s.between}>
            <Copy>
              {t.list.filter((p) => p.packed).length} of {t.list.length} packed · {t.stays.length} stays
            </Copy>
            <Icon name="arrow_forward" />
          </View>
        </Tap>
      ))}
      <Section title="NEW PLAN">
        <Card>
          <Choices values={['Vacation', 'Outing'] as const} value={kind} set={choose} />
          <Field label="Destination or plan" hint="Goa, weekend hike…" value={name} set={set} />
          <Field label="Departure" hint="YYYY-MM-DD" value={start} set={from} />
          {kind === 'Vacation' && <Field label="Return" hint="YYYY-MM-DD" value={end} set={to} />}
          <Button
            title="Create plan"
            run={() => {
              const last = kind === 'Vacation' ? end : start;
              if (!name.trim() || !validDate(start) || !validDate(last) || (last && last < start))
                return notice('Check the destination and dates');
              const t = { ...trip(name.trim(), kind), start, end: last };
              plan(t, ids);
              change('Created ' + t.name, (x) => {
                x.trips.unshift(t);
              });
              go('Trip', t.id);
            }}
          />
        </Card>
      </Section>
    </>
  );
}
export function TripView() {
  const { d, r, go, change, back, notice } = useGenie();
  const t = d.trips.find((x) => x.id === r.id)!;
  const [tab, choose] = useState('Packing'),
    [q, set] = useState(''),
    [name, write] = useState(''),
    [type, kind] = useState('Bag'),
    [place, where] = useState(''),
    [spot, detail] = useState(''),
    [leg, flight] = useState(t?.legs[0] || ''),
    [carrier, select] = useState('Unverified');
  if (!t) return <Header title="Plan unavailable" />;
  const update = (msg: string, fn: (t: Trip) => void) =>
    change(t.name + ' · ' + msg, (x) => fn(x.trips.find((v) => v.id === t.id)!));
  const pending = t.list.filter((p) => !p.back && p.packed);
  const row = (p: Pack, n: number) => (
    <Row
      key={p.id}
      index={n}
      icon={p.back ? 'home' : p.packed ? 'task_alt' : 'radio_button_unchecked'}
      title={byId(d, p.id).name}
      note={p.back ? 'Home' : p.packed ? p.place || p.bag : 'Planned · ' + p.bag}
      onPress={() => go('Pack', t.id, p.id)}
    />
  );
  if (r.page === 'Flight check') {
    const battery = (i: Item) =>
      i.id === 'sony' || /power[ -]?bank|spare batter|पावर बैंक/i.test(i.name);
    return (
      <>
        <Header title="Flight check" subtitle={t.name + ' · Manual review'} />
        <Card>
          <Heading>Flight leg</Heading>
          {t.legs.length ? (
            <Choices
              values={t.legs}
              set={(v) => {
                flight(v);
                select('Unverified');
              }}
              value={leg}
            />
          ) : (
            <Copy>Add a flight leg in Bags & stays first.</Copy>
          )}
          <Text style={s.label}>Operating carrier for this check</Text>
          <Choices values={['Unverified', 'Air India', 'Other']} value={carrier} set={select} />
          {carrier === 'Air India' && leg ? (
            <>
              <Copy warm>
                Air India excludes power banks and spare batteries from checked bags. Check the model,
                rating, quantity and storage rules directly with the airline.
              </Copy>
              <Button
                title="Air India · Official restrictions"
                quiet
                run={() =>
                  Linking.openURL(policy).catch(() =>
                    notice('Open the Air India baggage page in your browser'),
                  )
                }
              />
            </>
          ) : (
            <Copy warm>
              No verified coverage. Check cabin and checked baggage rules with the operating carrier.
            </Copy>
          )}
          <Copy>
            Review again if a cabin bag is checked at the gate. This list cannot clear an item for
            travel.
          </Copy>
        </Card>
        <Section title="REVIEW EACH BAG">
          {t.list
            .filter((p) => !p.back)
            .map((p) => {
              const i = byId(d, p.id);
              return (
                <Card key={p.id}>
                  <Heading>{i.name}</Heading>
                  <Copy>
                    {p.bag}
                    {p.packed ? ' · Packed' : ' · Planned'}
                  </Copy>
                  {battery(i) && (
                    <Copy warm>
                      {carrier === 'Air India' && leg && p.bag !== 'Hand baggage'
                        ? 'Check bag assignment. '
                        : ''}
                      Check batteries and power banks before travel.
                    </Copy>
                  )}
                  <Button quiet title="Review bag" run={() => go('Pack', t.id, i.id)} />
                </Card>
              );
            })}
        </Section>
      </>
    );
  }
  if (r.page === 'Pack') {
    const i = byId(d, r.arg),
      p = t.list.find((v) => v.id === r.arg);
    if (!p) return <Header title="Item removed" />;
    const setPack = (msg: string, fn: (p: Pack, i: Item) => void) => {
      change(i.name + ' · ' + msg, (x) => {
        const draft = x.trips.find((v) => v.id === t.id)!;
        fn(draft.list.find((v) => v.id === i.id)!, byId(x, i.id));
        draft.active = true;
      });
      back();
    };
    return (
      <>
        <Header title={i.name} subtitle={t.name} />
        <Card>
          <Heading>{p.back ? 'Back home' : p.packed ? 'Confirmed location' : 'Last seen'}</Heading>
          <Copy>{location(i)}</Copy>
          <Text style={s.label}>Choose a bag</Text>
          <Choices
            values={t.bags}
            value={p.bag}
            set={(bag) => {
              if (p.packed)
                return setPack('Moved to ' + bag, (v, item) => {
                  v.bag = bag;
                  v.place = '';
                  move(item, t.name, bag);
                });
              update('Bag assigned', (v) => {
                v.list.find((l) => l.id === p.id)!.bag = bag;
              });
            }}
          />
          {!p.packed ? (
            <>
              <Copy>Planning leaves the recorded location unchanged.</Copy>
              <Button
                title="Confirm packed"
                run={() => {
                  if (!available(i) || away(d, i.id))
                    return notice('Check availability and other trips first');
                  setPack('Packed in ' + p.bag, (v, item) => {
                    v.home = JSON.stringify([item.room, item.shelf]);
                    v.packed = true;
                    v.back = false;
                    move(item, t.name, v.bag);
                  });
                }}
              />
              <Button
                quiet
                title="Remove from plan"
                run={() => {
                  update('Removed ' + i.name, (v) => {
                    v.list = v.list.filter((k) => k.id !== i.id);
                  });
                  back();
                }}
              />
            </>
          ) : (
            <>
              <Button
                title="Confirm back home"
                run={() =>
                  setPack('Back home', (v, item) => {
                    const [room, shelf] = JSON.parse(v.home);
                    move(item, room, shelf);
                    v.packed = false;
                    v.back = true;
                    v.place = '';
                  })
                }
              />
              {!!p.place && (
                <Button
                  quiet
                  title="Repack in bag"
                  run={() =>
                    setPack('Repacked', (v, item) => {
                      v.place = '';
                      move(item, t.name, v.bag);
                    })
                  }
                />
              )}
            </>
          )}
        </Card>
        {p.packed && t.stays.length > 0 && (
          <Card>
            <Heading>Move to a stay</Heading>
            <Choices values={t.stays} value={place} set={where} />
            <Field label="Where in the room?" hint="Bedside socket" value={spot} set={detail} />
            <Button
              title="Confirm at stay"
              run={() => {
                if (!place) return notice('Choose a stay');
                setPack('Moved to ' + place, (v, item) => {
                  v.place = place;
                  move(item, place, spot.trim());
                });
              }}
            />
          </Card>
        )}
        <Button quiet title="View item" run={() => go('Details', i.id)} />
      </>
    );
  }
  const candidates = d.items.filter(
    (i) =>
      available(i) &&
      !away(d, i.id) &&
      !t.list.some((p) => p.id === i.id) &&
      lower(i.name).includes(lower(q)),
  );
  return (
    <>
      <Header title={t.name} subtitle={[t.kind, t.start, t.end].filter(Boolean).join(' · ')} />
      <Choices values={['Packing', 'Bags & stays', 'Checkout']} value={tab} set={choose} />
      {tab === 'Packing' ? (
        <>
          <Card>
            <View style={s.between}>
              <Heading>
                {t.list.filter((p) => p.packed).length} of {t.list.length} packed
              </Heading>
              <Chip title="Flight check" run={() => go('Flight check', t.id)} />
            </View>
            {t.list.length ? t.list.map(row) : <Copy>Choose an item below to start packing.</Copy>}
            <Button quiet title="Choose an outfit" icon="checkroom" run={() => go('Wardrobe', t.id)} />
          </Card>
          <Section title="ADD TO PLAN">
            <Field
              label="Search available items"
              value={q}
              set={set}
              hint="Camera, passport, adapter…"
            />
            <Items
              items={candidates.slice(0, 6)}
              action={(i) => update('Planned ' + i.name, (v) => plan(v, [i.id]))}
            />
            <View style={wrap}>
              <Button quiet title="Record new item" run={() => go('Add', q)} />
              {!!q.trim() && (
                <Button
                  quiet
                  title="List as unconfirmed"
                  run={() => {
                    update('Added checklist note', (v) => addOnce(v.notes, q));
                    set('');
                  }}
                />
              )}
            </View>
          </Section>
          {t.notes.length > 0 && (
            <Card>
              <Heading>Availability unknown</Heading>
              {t.notes.map((n) => (
                <Button
                  quiet
                  key={n}
                  title={'Remove · ' + n}
                  run={() =>
                    update('Removed note', (v) => {
                      v.notes = v.notes.filter((x) => x !== n);
                    })
                  }
                />
              ))}
            </Card>
          )}
        </>
      ) : tab === 'Bags & stays' ? (
        <>
          <Card>
            <Heading>Add a stop or container</Heading>
            <Choices values={['Bag', 'Hotel', 'Service apartment', 'Flight']} value={type} set={kind} />
            <Field
              label={type + ' name'}
              value={name}
              set={write}
              hint={type === 'Bag' ? 'Suitcase · Blue pouch' : 'Enter name'}
            />
            <Button
              title="Add to plan"
              run={() => {
                if (!name.trim()) return notice('Enter a name');
                update('Added ' + name, (v) => {
                  if (type === 'Bag') addOnce(v.bags, name);
                  else if (type === 'Flight') addOnce(v.legs, name);
                  else addOnce(v.stays, type + ' · ' + name.trim());
                });
                write('');
              }}
            />
          </Card>
          {[...t.bags, ...t.stays].map((label, n) => {
            const list = t.list.filter((p) => !p.back && (p.place || p.bag) === label);
            return (
              <Card key={n}>
                <Heading>{label}</Heading>
                {list.length ? list.map(row) : <Copy>No items here</Copy>}
              </Card>
            );
          })}
          <Button title="Flight check" icon="flight" run={() => go('Flight check', t.id)} />
        </>
      ) : (
        <>
          <Card>
            <Heading>{pending.filter((p) => p.place).length} still at a stay</Heading>
            <Copy>
              Repack each item before leaving your hotel or apartment. Confirm it’s home once you return.
            </Copy>
            {pending.map(row)}
            {t.notes.map((note) => (
              <Copy key={note} warm>
                Unconfirmed · {note}
              </Copy>
            ))}
            {t.active ? (
              <Button
                title="Finish trip"
                run={() => {
                  if (pending.length || t.notes.length)
                    return notice('Review packed items and unconfirmed notes first');
                  update('Trip complete', (v) => {
                    v.active = false;
                  });
                }}
              />
            ) : (
              <Heading>Trip complete</Heading>
            )}
          </Card>
        </>
      )}
    </>
  );
}
