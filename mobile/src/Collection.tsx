import { garments, fashion } from './purchaseWardrobe';
import { kinds, kindOf, placements, wearSizes } from './wearables';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useState } from 'react';
import { Text, View, Image } from 'react-native';
import * as Picker from 'expo-image-picker';
import { Row, s, Section } from './ui';
import {
  available,
  away,
  byId,
  consumable,
  create,
  date,
  location,
  lower,
  move,
  owned,
  status,
  stock,
  types,
  validDate,
  type Item,
} from './model';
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
import { roomIcons } from './Dashboard';

export function Spaces() {
  const { d, go, change, notice, r } = useGenie();
  const [name, set] = useState(''),
    [shelf, choose] = useState('All');
  const items = d.items.filter((i) => owned(i) && i.verified);
  if (r.page === 'Space') {
    const inside = items.filter((i) => i.room === r.id),
      shelves = Array.from(new Set(inside.map((i) => i.shelf).filter(Boolean)));
    const shown = inside.filter(
      (i) => shelf === 'All' || i.shelf === shelf || i.shelf.startsWith(shelf + ' · '),
    );
    return (
      <>
        <Header title={r.id} subtitle={inside.length + ' items · ' + shelves.length + ' locations'} />
        <Choices scroll values={['All', ...shelves]} value={shelf} set={choose} />
        <Items items={shown} empty="Add something or move an item here." />
        <Button title="Add item here" run={() => go('Add', '', r.id)} />
        {!!shown.length && (
          <Button
            quiet
            title="Move items together"
            run={() => go('Move', '', JSON.stringify(shown.map((i) => i.id)))}
          />
        )}
        {r.id === 'Kitchen' && <Button quiet title="Open pantry" run={() => go('Pantry')} />}
      </>
    );
  }
  return (
    <>
      <Header subtitle="Browse confirmed locations" />
      <Card tight>
        {d.rooms.map((room, i) => (
          <Row
            key={room}
            icon={roomIcons[room] || 'grid_view'}
            title={room}
            note={items.filter((x) => x.room === room).length + ' items'}
            index={i}
            onPress={() => go('Space', room)}
          />
        ))}
      </Card>
      <Card>
        <Field label="New space" hint="Balcony, studio, garage…" value={name} set={set} />
        <Button
          title="Create space"
          run={() => {
            if (!name.trim() || d.rooms.some((x) => lower(x) === lower(name)))
              return notice('Enter a new space name');
            change('Added ' + name, (x) => {
              x.rooms.push(name.trim());
            });
            set('');
          }}
        />
      </Card>
      <Section title="BAGS & STAYS">
        <Card tight>
          {d.trips.map((t, i) => (
            <Row
              key={t.id}
              index={i}
              title={t.name}
              icon="luggage"
              note={t.bags.length + ' bags · ' + t.stays.length + ' stays'}
              onPress={() => go('Trip', t.id)}
            />
          ))}
          <Row index={d.trips.length} icon="add" title="Plan a trip" onPress={() => go('Trips')} />
        </Card>
      </Section>
      <Button quiet title="All inventory" run={() => go('Inventory')} />
    </>
  );
}

export function Browse() {
  const { d, r, go } = useGenie();
  const [q, set] = useState(r.id),
    [filter, choose] = useState('All');
  const check = r.page === 'Check';
  const items = d.items
    .filter((i) =>
      [i.name, i.note, i.barcode, location(i), i.source, i.serial].some((x) =>
        lower(x).includes(lower(q)),
      ),
    )
    .filter(
      (i) =>
        check ||
        (filter === 'All'
          ? owned(i)
          : filter === 'Unavailable'
            ? !available(i)
            : filter === 'Lent'
              ? !!i.borrower
              : filter === 'Missing'
                ? i.lost
                : filter === 'Shared'
                  ? i.shared
                  : owned(i) && i.kind === filter),
    );
  return (
    <>
      <Header title={check ? 'Check before buying' : 'Inventory'} />
      <Card>
        <Field
          label={check ? 'What are you buying?' : 'Search items, rooms or codes'}
          hint="Travel adapter"
          value={q}
          set={set}
        />
        {check && !!q && (
          <>
            <Heading>
              {items.filter(available).length} available · {items.length} matches
            </Heading>
            <Copy>Check returns, loans and locations before buying again.</Copy>
          </>
        )}
        {!check && (
          <Choices
            scroll
            values={['All', 'Lent', 'Missing', 'Shared', ...types, 'Unavailable']}
            value={filter}
            set={choose}
          />
        )}
      </Card>
      {check && !!q && <Button quiet title="Add to shopping list" run={() => go('Shopping list', q)} />}
      <Items items={items} empty="No matching records on this device." />
      <Button title="Add item" run={() => go('Add', q)} />
    </>
  );
}

export function Editor({ onAccessorySave }: { onAccessorySave?: (item?: Item) => void } = {}) {
  const { d, r: route, go, back, notice, change } = useGenie();
  const r = onAccessorySave ? { page: 'Add', arg: 'accessory', id: '' } : route;
  const edit = r.page === 'Edit',
    photo = r.page === 'Photo';
  const [form, set] = useState<Item>(() =>
    edit
      ? byId(d, r.id)
      : create(r.id, {
          wearType: r.arg === 'accessory' ? 'Watch' : undefined,
          kind:
            r.arg === 'accessory'
              ? 'Accessory'
              : r.arg === 'pantry'
                ? 'Grocery'
                : r.arg === 'clothes'
                  ? 'Clothing'
                  : 'Belonging',
          room: r.arg === 'pantry' ? 'Kitchen' : d.rooms.includes(r.arg) ? r.arg : d.rooms[0],
          barcode: r.arg.startsWith('code:') ? r.arg.slice(5) : '',
        }),
  );
  const patch = (p: Partial<Item>) => set({ ...form, ...p });
  const [extra, expand] = useState(edit || r.arg === 'purchase');
  async function pick(camera: boolean) {
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
        return notice('Camera permission needed. You can choose an image instead.');
      const result = await (camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync)({
        quality: 0.35,
        base64: true,
        mediaTypes: ['images'],
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      let image = asset.base64;
      if (!image || image.length > 499900) {
        const ctx = ImageManipulator.manipulate(asset.uri);
        ctx.resize(asset.width > asset.height ? { width: 600 } : { height: 600 });
        const resized = await ctx.renderAsync();
        image = (
          await resized.saveAsync({
            base64: true,
            compress: 0.7,
            format: asset.mimeType === 'image/png' ? SaveFormat.PNG : SaveFormat.JPEG,
          })
        ).base64;
      }
      if (!image || image.length > 499900) return notice('Choose a smaller photo under 350 KB');
      const mime = image.startsWith('iVBOR') ? 'png' : image.startsWith('UklG') ? 'webp' : 'jpeg';
      patch({ photo: 'data:image/' + mime + ';base64,' + image });
    } catch {
      notice('Photo unavailable. Try the image picker.');
    }
  }
  function save() {
    if (form.kind === 'Accessory' && kindOf(form) === 'Other' && !form.photo)
      return notice('Choose a photo for a custom accessory');
    if (!form.name.trim()) return notice('Give this item a name');
    if (![form.expiry, form.bought, form.warranty, form.returnBy].every(validDate))
      return notice('Use YYYY-MM-DD for dates');
    if (form.barcode && d.items.some((i) => owned(i) && i.barcode === form.barcode && i.id !== form.id))
      return notice('Code already recorded. Search it in Inventory.');
    const item = {
      ...form,
      verified: true,
      updated: date(),
      name: form.name.trim(),
      shelf: form.shelf.trim(),
    };
    change((edit ? 'Edited ' : 'Added ') + item.name, (x) => {
      if (edit) Object.assign(byId(x, item.id), item);
      else x.items.unshift(item);
    });
    if (onAccessorySave) onAccessorySave(item);
    else back();
  }
  const field = (key: keyof Item, label: string, hint?: string) => (
    <Field label={label} hint={hint} value={String(form[key] ?? '')} set={(v) => patch({ [key]: v })} />
  );
  return (
    <>
      {onAccessorySave ? (
        <View style={s.between}>
          <Heading>Add accessory</Heading>
          <Chip title="Cancel" run={() => onAccessorySave()} />
        </View>
      ) : (
        <Header title={edit ? 'Edit item' : photo ? 'Photo capture' : 'Add item'} />
      )}
      {!onAccessorySave && !edit && (
        <Choices
          values={['Manual', 'Scan', 'Import', 'Photo', 'Speak']}
          value={photo ? 'Photo' : 'Manual'}
          set={(v) => go(v === 'Manual' ? 'Add' : (v as 'Photo' | 'Import' | 'Scan' | 'Speak'))}
        />
      )}
      <Card>
        {photo && (
          <Copy>Add a location photo and describe the item below. Photos stay in local storage.</Copy>
        )}
        {form.photo && (
          <Image style={{ width: '100%', height: 156, borderRadius: 16 }} source={{ uri: form.photo }} />
        )}
        <View style={wrap}>
          <Button quiet icon="photo_camera" title="Camera" run={() => pick(true)} />
          <Button quiet title="Choose photo" run={() => pick(false)} />
          {form.photo && <Chip title="Remove photo" run={() => patch({ photo: undefined })} />}
        </View>
        {field('name', 'Item name', 'e.g. Travel adapter')}
        {!onAccessorySave && (
          <Choices
            values={types}
            value={form.kind}
            set={(kind) =>
              patch({
                kind,
                garment: kind === 'Clothing' ? (form.garment ?? fashion(form.name)?.garment) : undefined,
                wearType:
                  kind === 'Accessory'
                    ? form.wearType || fashion(form.name)?.wearType || 'Watch'
                    : undefined,
                style: kind === 'Clothing' ? form.style : '',
              })
            }
          />
        )}
        {form.kind === 'Clothing' && !form.style && (
          <>
            <Text style={s.label}>Wardrobe category</Text>
            <Choices
              values={garments}
              value={form.garment ?? fashion(form.name)?.garment ?? 'Extra'}
              set={(garment) => patch({ garment })}
            />
          </>
        )}
        {form.kind === 'Accessory' && (
          <>
            <Text style={s.label}>Wearable type</Text>
            <Choices values={kinds} value={kindOf(form)} set={(wearType) => patch({ wearType })} />
            {kindOf(form) === 'Other' && (
              <>
                <Text style={s.label}>Where do you wear it?</Text>
                <Choices
                  values={placements}
                  value={form.placement ?? 'Chest'}
                  set={(placement) => patch({ placement })}
                />
                <Text style={s.label}>Preview size</Text>
                <Choices
                  values={wearSizes}
                  value={form.wearSize ?? 'Medium'}
                  set={(wearSize) => patch({ wearSize })}
                />
              </>
            )}
            <Copy>
              Use a front-facing photo with a transparent background for try-on. Without a photo, the
              preview uses a sample of this type. Other needs a photo.
            </Copy>
          </>
        )}
        <Text style={s.label}>Space</Text>
        <Choices values={d.rooms} value={form.room} set={(room) => patch({ room, shelf: '' })} />
        {field('shelf', 'Shelf or container', 'Wardrobe · Top shelf · Blue box')}
        {consumable(form) && (
          <>
            {field('amount', 'Purchased quantity', '1 L')}
            {field('left', 'Remaining', '500 ml')}
            {field('expiry', 'Printed date', 'YYYY-MM-DD')}
            <Choices values={stock} value={form.stock} set={(stock) => patch({ stock })} />
          </>
        )}
        {field('note', 'Notes', 'Colour, description, location hints')}
        <Choices
          values={['Private', 'Family']}
          value={form.shared ? 'Family' : 'Private'}
          set={(v) => patch({ shared: v === 'Family' })}
        />
        <Chip
          title={extra ? 'Hide purchase details' : 'Add purchase details'}
          run={() => expand(!extra)}
        />
        {extra && (
          <>
            {field('source', 'Store or source')}
            {field('receipt', 'Invoice or order reference')}
            {field('price', 'Price', '₹')}
            {field('bought', 'Purchased', 'YYYY-MM-DD')}
            {field('returnBy', 'Return by', 'YYYY-MM-DD')}
            {field('warranty', 'Warranty ends', 'YYYY-MM-DD')}
            {field('serial', 'Serial number')}
            {field('barcode', 'Barcode or QR label')}
          </>
        )}
        <Button title={edit ? 'Save' : 'Add item'} run={save} />
      </Card>
    </>
  );
}
export function Move() {
  const { d, r, back, notice, change } = useGenie();
  const [ids, select] = useState<string[]>(() => (r.id ? [r.id] : r.arg ? JSON.parse(r.arg) : []));
  const [room, choose] = useState(r.id ? byId(d, r.id).room : d.rooms[0]);
  const [shelf, set] = useState(r.id ? byId(d, r.id).shelf : '');
  const [search, filter] = useState('');
  const save = () => {
    if (!ids.length || !room) return notice('Choose items and a destination');
    if (ids.some((id) => away(d, id) || byId(d, id).borrower))
      return notice('Return borrowed or packed items first');
    change('Moved ' + ids.map((id) => byId(d, id).name).join(', ') + ' to ' + room, (x) => {
      ids.forEach((id) => move(byId(x, id), room, shelf.trim()));
    });
    back();
  };
  return (
    <>
      <Header title="Move items" subtitle={r.id ? byId(d, r.id).name : ids.length + ' selected'} />
      <Card>
        <Heading>Destination</Heading>
        <Choices
          values={d.rooms}
          value={room}
          set={(x) => {
            choose(x);
            set('');
          }}
        />
        <Field label="Shelf (optional)" value={shelf} set={set} hint="Top shelf · Blue pouch" />
        <Button title="Save" run={save} />
      </Card>
      {!r.id && (
        <>
          <Field label="Find items" value={search} set={filter} />
          <Card tight>
            {d.items
              .filter((i) => owned(i) && lower(i.name).includes(lower(search)))
              .map((i, n) => (
                <Row
                  key={i.id}
                  title={i.name}
                  note={status(i)}
                  index={n}
                  icon={ids.includes(i.id) ? 'task_alt' : 'radio_button_unchecked'}
                  onPress={() =>
                    select(ids.includes(i.id) ? ids.filter((id) => id !== i.id) : [...ids, i.id])
                  }
                />
              ))}
          </Card>
        </>
      )}
    </>
  );
}
