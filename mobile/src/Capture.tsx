import { garments, fashion, wardrobeGroup, wardrobeOrders } from './purchaseWardrobe';
import { kinds } from './wearables';
import { types } from './model';
import { ReceiptScanner } from './ReceiptScanner';
import { Inbox } from './Inbox';
import { parseReceipt, suggest, norm, type Discovery } from './discovery';
import { useState } from 'react';
import { View, Text, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import {
  Button,
  Card,
  Chip,
  Choices,
  Copy,
  Field,
  Header,
  Heading,
  Items,
  useGenie,
  wrap,
} from './parts';
import { Row, s, Section } from './ui';
import { create, move, byId, owned, lower, date, validDate, type Item } from './model';

function Scanner() {
  const { d, go, notice } = useGenie();
  const [permission, request] = useCameraPermissions();
  const [active, set] = useState(false),
    [code, read] = useState('');
  const matches = d.items.filter((i) => !!code && i.barcode === code);
  return (
    <>
      <Header title="Scan a label" />
      <Card>
        {active ? (
          <>
            <CameraView
              style={{ width: '100%', height: 240 }}
              onBarcodeScanned={(e) => {
                set(false);
                read(e.data.slice(0, 140));
              }}
            />
            <Button quiet title="Stop camera" run={() => set(false)} />
          </>
        ) : (
          <Button
            title="Start camera"
            icon="barcode_scanner"
            run={async () => {
              try {
                if (permission?.granted || (await request()).granted) set(true);
                else notice('Allow camera access or enter the code');
              } catch {
                notice('Use manual entry on this device');
              }
            }}
          />
        )}
        <Field
          label="Barcode or QR value"
          hint="Type the label if scanning is unavailable"
          value={code}
          set={read}
        />
        {!!code.trim() && !matches.length && (
          <Button title="Add with this label" run={() => go('Add', '', 'code:' + code.trim())} />
        )}
      </Card>
      {!!code && <Items items={matches} empty="No matching label in your inventory." />}
    </>
  );
}
function Speech() {
  const { ask } = useGenie();
  const [q, set] = useState('');
  return (
    <>
      <Header title="Speak to Genie" />
      <Card>
        <Heading>Use your keyboard microphone</Heading>
        <Copy>
          Dictate or type in English, Hindi or Hinglish. Review the words before sending. Your device
          manages dictation.
        </Copy>
        <Field label="Question" value={q} set={set} multi />
        {[
          'Adapter kahan hai?',
          'मेरा पासपोर्ट कहाँ है?',
          'Maine travel adapter blue pouch mein rakha hai',
        ].map((x) => (
          <Chip key={x} title={x} run={() => set(x)} />
        ))}
        <Button title="Ask Genie" run={() => ask(q)} />
      </Card>
    </>
  );
}
const sample = 'Travel adapter | ₹899\nSteel lunch box | ₹640\nReading lamp | ₹1299';
function Import() {
  const { d, change, go, notice } = useGenie();
  const [source, via] = useState('Shop bill'),
    [ref, setRef] = useState(''),
    [body, write] = useState(''),
    [deadline, until] = useState('');
  const [lines, edit] = useState<Item[]>([]),
    [skip, omit] = useState<string[]>([]);
  const [origin, setOrigin] = useState<Discovery>();
  const [paste, pasteText] = useState('');
  const [bought, buy] = useState('');
  const [detail, describe] = useState('');
  function populate(hit: Discovery) {
    setOrigin(hit);
    via(hit.source);
    setRef(hit.reference);
    until(hit.deadline);
    buy(hit.day);
    write(hit.lines.map((l) => [l.name, l.price, l.amount].join(' | ')).join('\n'));
    describe(
      hit.lines.length
        ? hit.lines.length + ' product lines found. Check names, quantities and prices.'
        : 'No priced products found. Add the missing lines or edit the original text.',
    );
  }
  function extract(text: string) {
    pasteText(text);
    const hit = parseReceipt(text);
    populate(hit);
  }
  const key = lower(source) + '/' + lower(ref);
  const seen =
    d.receipts.some((e) => e.key === key || (!!origin?.key && e.key === origin.key)) ||
    (!!ref.trim() &&
      d.items.some((i) => norm(i.source) === norm(source) && lower(i.receipt) === lower(ref)));
  async function file() {
    try {
      const result = await getDocumentAsync({
        type: ['text/plain', 'text/csv'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset.size || asset.size > 100000) return notice('Choose a text bill smaller than 100 KB');
      const text = Platform.OS === 'web' ? await asset.file!.text() : await new File(asset.uri).text();
      if (asset.name.toLowerCase().endsWith('.csv')) {
        populate({ ...parseReceipt(''), reference: asset.name });
        write(text);
        pasteText('');
      } else {
        const hit = parseReceipt(text);
        if (hit.lines.length) {
          populate({ ...hit, reference: hit.reference || asset.name });
          pasteText(text);
        } else {
          populate({ ...parseReceipt(''), reference: asset.name });
          write(text);
          pasteText(text);
        }
      }
    } catch {
      notice('Paste the purchase lines below instead');
    }
  }
  const preview = () => {
    if (seen) return notice('Already imported. Check Purchases.');
    if (!validDate(bought)) return notice('Enter the purchase date as YYYY-MM-DD');
    if (!validDate(deadline)) return notice('Enter the return date as YYYY-MM-DD');
    if (!body.trim() || !ref.trim()) return notice('Enter a receipt reference and at least one line');
    const rows = body
      .split(/\n/)
      .filter((s) => s.trim())
      .slice(0, 100)
      .map((line) => {
        const [name, price, amount] = line
          .split(line.includes('|') ? '|' : /,(?!\d{3}(?:,|$))/)
          .map((s) => s.trim());
        const { room, shelf, kind, garment, wearType } = suggest(d, name);
        return create(name, {
          room,
          shelf,
          kind,
          garment,
          wearType,
          bought,
          amount: amount || '',
          price: price || '',
          source,
          receipt: ref.trim(),
          verified: false,
          returnBy: deadline,
        });
      });
    if (rows.some((x) => !x.name)) return notice('Check each product name');
    edit(rows);
    omit(
      rows
        .filter(
          (row, n) =>
            rows.slice(0, n).some((prev) => norm(prev.name) === norm(row.name)) ||
            d.items.some((i) => owned(i) && norm(i.name) === norm(row.name)),
        )
        .map((i) => i.id),
    );
  };
  if (lines.length)
    return (
      <>
        <Header title="Review bill" subtitle={source + ' · ' + ref} />
        <Copy>
          Check each line. Similar names are skipped by default. Confirm locations separately after
          importing.
        </Copy>
        {lines.map((line, n) => {
          const skipped = skip.includes(line.id),
            patch = (p: Partial<Item>) => edit(lines.map((l) => (l === line ? { ...l, ...p } : l)));
          return (
            <Card key={line.id}>
              <View style={wrap}>
                <Chip
                  title={skipped ? 'Skipped · Include' : 'Included · Skip'}
                  on={!skipped}
                  run={() => omit(skipped ? skip.filter((id) => id !== line.id) : [...skip, line.id])}
                />
                {d.items.some((i) => owned(i) && norm(i.name) === norm(line.name)) && (
                  <Text style={s.label}>Possible duplicate</Text>
                )}
              </View>
              <Field
                label={'Item ' + (n + 1)}
                value={line.name}
                set={(name) => {
                  const { kind, garment, wearType, room, shelf } = suggest(d, name);
                  patch({ name, kind, garment, wearType, room, shelf });
                }}
              />
              <Field label="Price" value={line.price} set={(price) => patch({ price })} />
              <Field label="Quantity" value={line.amount} set={(amount) => patch({ amount })} />
              <Copy>
                {wardrobeGroup(line) ? 'Wardrobe · ' + wardrobeGroup(line) : line.kind} ·{' '}
                {suggest(d, line.name).reason}
              </Copy>
              <Choices
                values={types}
                value={line.kind}
                set={(kind) =>
                  patch({
                    kind,
                    garment: kind === 'Clothing' ? (fashion(line.name)?.garment ?? 'Extra') : undefined,
                    wearType:
                      kind === 'Accessory' ? (fashion(line.name)?.wearType ?? 'Other') : undefined,
                  })
                }
              />
              {line.kind === 'Clothing' && (
                <Choices
                  values={garments}
                  value={line.garment ?? 'Extra'}
                  set={(garment) => patch({ garment })}
                />
              )}
              {line.kind === 'Accessory' && (
                <Choices
                  values={kinds}
                  value={line.wearType ?? 'Other'}
                  set={(wearType) => patch({ wearType })}
                />
              )}
              <Text style={s.label}>Suggested location</Text>
              <Choices values={d.rooms} value={line.room} set={(room) => patch({ room, shelf: '' })} />
              <Field label="Shelf or container" value={line.shelf} set={(shelf) => patch({ shelf })} />
            </Card>
          );
        })}
        <Button
          title={
            'Import ' +
            (lines.length - skip.length) +
            (lines.length - skip.length === 1 ? ' item' : ' items')
          }
          run={() => {
            const selected = lines.filter((l) => !skip.includes(l.id));
            if (!selected.length || selected.some((l) => !l.name.trim()) || seen)
              return notice('Check the selected lines');
            change('Imported ' + ref, (x) => {
              x.items.unshift(...selected);
              x.receipts.push({ key, name: ref, day: date() });
              if (origin?.key) x.receipts.push({ key: origin.key, name: ref, day: date() });
            });
            edit([]);
            write('');
            setRef('');
            go('Review');
          }}
        />
        <Button quiet title="Edit bill" run={() => edit([])} />
      </>
    );
  return (
    <>
      <Header title="Import purchases" />
      <Inbox
        review={(hit) => {
          populate(hit);
          pasteText('');
        }}
      />
      <Card>
        <Heading>Choose a source</Heading>
        <Choices
          values={['Shop bill', 'Online order', 'Gmail sample', 'Outlook sample']}
          value={source}
          set={(v) => {
            setOrigin(undefined);
            describe('');
            pasteText('');
            buy('');
            until('');
            via(v);
            if (v.endsWith('sample')) {
              write(sample);
              setRef('IN-548');
            } else {
              write('');
              setRef('');
            }
          }}
        />
        <Copy>
          {source.endsWith('sample')
            ? 'Example only. This does not read your mailbox.'
            : 'Choose a file or paste a receipt to extract product lines.'}
        </Copy>
        <View style={wrap}>
          <Button quiet icon="upload" title="Choose file" run={file} />
          <Button quiet title="Photo" run={() => go('Photo')} />
        </View>
        <ReceiptScanner receive={extract} />
        <Field
          label="Original bill text"
          hint="Paste receipt text, including totals"
          multi
          value={paste}
          set={pasteText}
        />
        {!!paste.trim() && <Button quiet title="Extract products" run={() => extract(paste)} />}
        {!!detail && (
          <Copy>
            {source} · {detail}
          </Copy>
        )}
        <Field label="Receipt reference" hint="Invoice or order number" value={ref} set={setRef} />
        <Field label="Items · one per line, up to 100" value={body} set={write} multi hint={sample} />
        <Field label="Purchased on (optional)" hint="YYYY-MM-DD" value={bought} set={buy} />
        <Field label="Return by (optional)" hint="YYYY-MM-DD" value={deadline} set={until} />
        {seen && <Copy warm>This receipt was already imported.</Copy>}
        <Button title="Review lines" run={preview} />
      </Card>
    </>
  );
}
export function Capture() {
  const { d, r, go, change } = useGenie();
  const [filter, set] = useState('All');
  if (r.page === 'Scan') return <Scanner />;
  if (r.page === 'Speak') return <Speech />;
  if (r.page === 'Import') return <Import />;
  const queue = d.items.filter((i) => owned(i) && !i.verified);
  if (r.page === 'Review')
    return (
      <>
        <Header subtitle={queue.length + ' locations to verify'} />
        {wardrobeOrders(d).length > 0 && (
          <Button quiet title="View wardrobe purchases" run={() => go('Wardrobe', '', 'purchases')} />
        )}

        {queue.length > 1 && queue.every((i) => !!i.room) && (
          <Button
            title="Confirm all suggested rooms"
            run={() =>
              change('Verified ' + queue.length + ' locations', (x) => {
                queue.forEach((i) => move(byId(x, i.id), i.room, i.shelf));
              })
            }
          />
        )}
        {queue.length === 0 && (
          <Card>
            <Heading>All caught up</Heading>
            <Copy>New purchases and replacements appear here for your confirmation.</Copy>
            <Button title="Open inventory" run={() => go('Inventory')} />
          </Card>
        )}
        {queue.map((i) => (
          <Card key={i.id}>
            <Heading>{i.name}</Heading>
            <Copy>
              {i.source} · {i.receipt}
              {wardrobeGroup(i) ? ' · ' + wardrobeGroup(i) : ''}
            </Copy>
            <Text style={s.small}>Suggested location{i.shelf ? ' · ' + i.shelf : ''}</Text>
            <Choices
              values={d.rooms}
              value={i.room}
              set={(room) =>
                change('Corrected suggestion for ' + i.name, (x) => {
                  Object.assign(byId(x, i.id), { room, shelf: '' });
                })
              }
            />
            {i.room ? (
              <Button
                title={'Confirm ' + i.room}
                run={() => change('Located ' + i.name, (x) => move(byId(x, i.id), i.room, i.shelf))}
              />
            ) : (
              <Copy>Choose a room before confirming.</Copy>
            )}
            <Button quiet title="Edit item & shelf" run={() => go('Edit', i.id)} />
          </Card>
        ))}
      </>
    );
  const list = d.items
    .filter((i) => i.receipt || i.bought || i.price || i.state !== 'Owned')
    .filter(
      (i) =>
        filter === 'All' ||
        (filter === 'Pending'
          ? (i.state === 'Returned' && !i.refund) ||
            i.state === 'Replacement due' ||
            i.state === 'Return requested'
          : filter === 'Returned'
            ? i.state === 'Returned'
            : i.state.includes('Replac') || i.previous),
    );
  return (
    <>
      <Header subtitle="Online orders & shop bills" />
      <Card>
        <Button title="Import a receipt" icon="receipt_long" run={() => go('Import')} />
        <View style={wrap}>
          <Chip title="Record manually" run={() => go('Add', '', 'purchase')} />
          <Chip title={'Review · ' + queue.length} run={() => go('Review')} />
        </View>
      </Card>
      <Choices scroll values={['All', 'Pending', 'Returned', 'Replacements']} value={filter} set={set} />
      <Section title="ORDER HISTORY">
        <Card tight={!!list.length}>
          {!list.length && <Copy>No purchases in this view.</Copy>}
          {list.map((i, n) => (
            <Row
              key={i.id}
              index={n}
              icon="shopping_bag"
              title={i.name}
              note={[
                i.source,
                i.receipt,
                i.state === 'Returned' && !i.refund ? 'Refund pending' : i.state,
                i.price,
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={() => go('Details', i.id)}
            />
          ))}
        </Card>
      </Section>
    </>
  );
}
