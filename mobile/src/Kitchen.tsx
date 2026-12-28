import { useState } from 'react';
import { Text, View } from 'react-native';
import { Header, Copy, Field, Choices, Chip, Button, Card, Heading, wrap, useGenie } from './parts';
import { byId, date, stock, lower, owned, consumable, addOnce, type Item } from './model';
import { Badge, c, s, Row, Section } from './ui';

function Batch({ i }: { i: Item }) {
  const { d, go, change } = useGenie();
  const [open, expand] = useState(false);
  const [left, set] = useState(i.left);
  const listed = d.list.some((n) => lower(n) === lower(i.name));
  const expiry = i.stock !== 'Finished' && i.expiry && i.expiry <= date(3);
  return (
    <Card>
      <View style={s.row}>
        <Badge name="shopping_basket" tone={expiry || i.stock === 'Running low' ? 'warm' : 'sky'} />
        <View style={{ flex: 1 }}>
          <Heading>{i.name}</Heading>
          <Text style={s.small}>
            {i.amount || 'Quantity unknown'} · {i.shelf || i.room}
          </Text>
        </View>
        <Chip
          title={open ? 'Done' : 'Update'}
          run={() => {
            set(i.left);
            expand(!open);
          }}
        />
      </View>
      <View style={wrap}>
        <Text
          style={[
            s.label,
            { color: i.stock === 'Finished' ? '#942C26' : i.stock === 'Available' ? '#176549' : c.warm },
          ]}
        >
          {i.stock}
        </Text>
        {!!i.left && <Copy>{i.left} left</Copy>}
        {!!i.expiry && (
          <Copy warm={!!expiry}>
            {expiry ? 'Check expiry' : 'Printed date'} · {i.expiry}
          </Copy>
        )}
      </View>
      {open && (
        <>
          <Choices
            values={stock}
            value={i.stock}
            set={(v) => {
              change(i.name + ' · ' + v, (x) => {
                const item = byId(x, i.id);
                item.stock = v;
                item.left =
                  v === 'Finished'
                    ? '0'
                    : v === 'Check quantity' || i.stock === 'Finished'
                      ? ''
                      : item.left;
              });
              set(v === 'Finished' ? '0' : v === 'Check quantity' || i.stock === 'Finished' ? '' : left);
            }}
          />
          <Field label="Remaining quantity" value={left} set={set} />
          <Button
            title="Save quantity"
            run={() => {
              change('Updated ' + i.name, (x) => {
                const item = byId(x, i.id);
                item.left = left;
                item.stock =
                  left === '0'
                    ? 'Finished'
                    : !left
                      ? 'Check quantity'
                      : item.stock === 'Finished'
                        ? 'Available'
                        : item.stock;
              });
              expand(false);
            }}
          />
          <Button quiet title="View batch & edit dates" run={() => go('Details', i.id)} />
        </>
      )}
      {(open || listed || i.stock === 'Running low' || i.stock === 'Finished') && (
        <Button
          quiet
          title={listed ? 'On shopping list' : 'Add to shopping list'}
          run={() =>
            listed ? go('Shopping list') : change('Listed ' + i.name, (x) => addOnce(x.list, i.name))
          }
        />
      )}
    </Card>
  );
}
export function Kitchen() {
  const { d, r, go, change, notice } = useGenie();
  const [q, set] = useState(r.id),
    [filter, choose] = useState('All');
  const batches = d.items.filter((i) => owned(i) && consumable(i));
  if (r.page === 'Shopping list')
    return (
      <>
        <Header subtitle="Family list · On this device" />
        <Card>
          <Field label="What do you need?" hint="Atta, soap, milk…" value={q} set={set} />
          <Button
            title="Add to list"
            run={() => {
              if (!q.trim() || d.list.some((x) => lower(x) === lower(q)))
                return notice('Enter a new product');
              change('Listed ' + q, (x) => addOnce(x.list, q));
              set('');
            }}
          />
        </Card>
        <Section title={'TO BUY · ' + d.list.length}>
          <Card tight={!!d.list.length}>
            {!d.list.length && <Copy>Nothing on the list yet.</Copy>}
            {d.list.map((n, i) => (
              <Row
                key={n}
                title={n}
                index={i}
                note="Tap to check off"
                icon="radio_button_unchecked"
                onPress={() =>
                  change('Checked off ' + n, (x) => {
                    x.list = x.list.filter((v) => v !== n);
                  })
                }
              />
            ))}
          </Card>
        </Section>
        <Button quiet title="Open pantry" run={() => go('Pantry')} />
      </>
    );
  return (
    <>
      <Header subtitle={batches.length + ' batches'} />
      <View style={wrap}>
        <Button title="Add batch" icon="add" run={() => go('Add', '', 'pantry')} />
        <Button quiet title={'Shopping list · ' + d.list.length} run={() => go('Shopping list')} />
      </View>
      <Choices
        scroll
        values={['All', 'Running low', 'Finished', 'Check expiry']}
        value={filter}
        set={choose}
      />
      {batches
        .filter(
          (i) =>
            filter === 'All' ||
            i.stock === filter ||
            (filter === 'Check expiry' && i.expiry && i.expiry <= date(3) && i.stock !== 'Finished'),
        )
        .sort((a, b) => Number(b.id === r.id) - Number(a.id === r.id))
        .map((i) => (
          <Batch key={i.id} i={i} />
        ))}
      <Card>
        <Text style={s.tag}>COMING IN A FEW DAYS</Text>
        <Heading>Smart grocery tracking</Heading>
        <Copy>
          Day 10 preview · Receipts, fridge photos and voice will suggest new batches. Today, add packs
          and confirm quantities manually.
        </Copy>
      </Card>
    </>
  );
}
