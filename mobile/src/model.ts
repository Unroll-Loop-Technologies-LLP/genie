import { catalogue, kinds, placements, wearSizes, type WearKind } from './wearables';
import { z } from 'zod';
import type { SymbolName } from './symbols';
// Static, fictional wardrobe shared by the two local walkthroughs.
export const wardrobe: Record<string, string[]> = {
  bomber: ['Cherry bomber', 'Wardrobe · Rail 2', 'Myntra', '#a52033'],
  blue: ['Sky shirt', 'Wardrobe · Rail 1', 'Ajio', '#abc5ea'],
  green: ['Forest tee', 'Dresser · Top', 'Local shop', '#21513e'],
  stripe: ['Breton top', 'Dresser · Top', 'Myntra', '#e1ddd4'],
  trouser: ['Black trousers', 'Wardrobe · Rail 1', 'Myntra', '#212025'],
  jean: ['Indigo jeans', 'Dresser · Lower', 'Ajio', '#164068'],
  sand: ['Sand trousers', 'Wardrobe · Rail 1', 'Local boutique', '#d4bfa6'],
  cargo: ['Olive cargos', 'Dresser · Lower', 'Ajio', '#696b4f'],
  white: ['White sneakers', 'Shoe rack · Lower', 'Myntra', '#eee'],
  teal: ['Teal anarkali', 'Wardrobe · Rail 1', 'Myntra', '#096961'],
  rose: ['Rose kurta set', 'Wardrobe · Rail 2', 'Local boutique', '#ac495a'],
  ink: ['Indigo shirt dress', 'Wardrobe · Rail 1', 'Ajio', '#334872'],
  rust: ['Terracotta midi dress', 'Wardrobe · Rail 2', 'Myntra', '#b44e2f'],
  gold: ['Gold flats', 'Shoe rack · Top', 'Local shop', '#b58a45'],
  tan: ['Tan loafers', 'Shoe rack · Lower', 'Ajio', '#8d4b2c'],
  black: ['Black flats', 'Shoe rack · Top', 'Myntra', '#272932'],
};

export const slots = {
  top: ['bomber', 'blue', 'green', 'stripe'],
  bottom: ['trouser', 'jean', 'sand', 'cargo'],
  dress: ['teal', 'rose', 'ink', 'rust'],
  shoe: ['gold', 'black', 'tan', 'white'],
};
export const types = ['Belonging', 'Clothing', 'Accessory', 'Grocery', 'Supply'] as const;
export const stock = ['Available', 'Running low', 'Check quantity', 'Finished'] as const;
export const lifecycle = [
  'Owned',
  'Return requested',
  'Returned',
  'Replacement due',
  'Replaced',
  'Transferred',
] as const;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
export const date = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
export function validDate(d: string) {
  return !d || z.iso.date().safeParse(d).success;
}
const text = z.string();
const photo = z
  .string()
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
  .max(500000);
const itemSchema = z.object({
  id: text,
  name: text.min(1),
  kind: z.enum(types),
  garment:z.enum(['Top','Bottom','Dress','Shoes','Extra']).optional(),
  wearType: z.enum(kinds).optional(),
  placement: z.enum(placements).optional(),
  wearSize: z.enum(wearSizes).optional(),
  room: text,
  shelf: text,
  verified: z.boolean(),
  updated: text,
  source: text,
  borrower: text,
  lost: z.boolean(),
  shared: z.boolean(),
  laundry: z.boolean(),
  state: z.enum(lifecycle),
  note: text,
  barcode: text,
  expiry: text,
  stock: z.enum(stock),
  amount: text,
  left: text,
  price: text,
  bought: text,
  warranty: text,
  claim: z.boolean(),
  refund: z.boolean(),
  returnBy: text,
  receipt: text,
  serial: text,
  photo: photo.optional(),
  previous: text,
  style: text,
});
export type Item = z.infer<typeof itemSchema>;
const pack = z.object({
  id: text,
  bag: text,
  packed: z.boolean(),
  home: text,
  place: text,
  back: z.boolean(),
});
const tripSchema = z.object({
  id: text,
  name: text,
  kind: z.enum(['Vacation', 'Outing']),
  start: text,
  end: text,
  bags: z.array(text),
  stays: z.array(text),
  legs: z.array(text),
  list: z.array(pack),
  notes: z.array(text),
  active: z.boolean(),
});
export type Trip = z.infer<typeof tripSchema>;
export type Pack = z.infer<typeof pack>;
export function trip(name: string, kind: Trip['kind'] = 'Vacation'): Trip {
  return {
    id: uid(),
    name,
    kind,
    start: '',
    end: '',
    bags: ['Hand baggage', 'Check-in suitcase'],
    stays: [],
    legs: [],
    list: [],
    notes: [],
    active: true,
  };
}
function validHome(raw: string) {
  try {
    return z.tuple([text, text]).safeParse(JSON.parse(raw)).success;
  } catch {
    return false;
  }
}
const layer = z.object({
  id: text,
  x: z.number().min(-50).max(50),
  y: z.number().min(-60).max(60),
  scale: z.number().min(0.5).max(1.6),
});
const layers = z.partialRecord(z.enum(['Top', 'Bottom', 'Dress', 'Shoes', 'Extra']), layer);
export type Layers = z.infer<typeof layers>;
export const database = z
  .object({
    version: z.literal(1),
    items: z.array(itemSchema),
    rooms: z.array(text),
    trips: z.array(tripSchema),
    events: z.array(z.object({ id: text, name: text, day: text, occasion: text })),
    looks: z.array(
      z.object({
        event: text,
        ids: z.array(text),
        layers: layers.optional(),
        swapped: z.array(text).optional(),
      }),
    ),
    list: z.array(text),
    members: z.array(z.object({ name: text, child: z.boolean() })),
    plan: text,
    annual: z.boolean(),
    limit: text,
    language: text,
    provider: text,
    history: z.array(z.object({ label: text, when: text })),
    muted: z.array(text),
    tasks: z.array(text),
    prefs: z.array(z.object({ phrase: text, id: text })),
    routes: z.array(text),
    external: z.array(text),
    receipts: z.array(z.object({ key: text, name: text, day: text })),
    sample: z.boolean(),
    accessorySamples: z.boolean().optional(),
  })
  .refine((d) => {
    const ids = new Set(d.items.map((i) => i.id));
    return (
      ids.size === d.items.length &&
      d.items.every((i) => !i.previous || ids.has(i.previous)) &&
      d.trips.every(
        (t) =>
          t.bags.length > 0 && t.list.every((p) => ids.has(p.id) && (!p.packed || validHome(p.home))),
      ) &&
      d.looks.every((l) => l.ids.every((id) => ids.has(id))) &&
      d.members.length >= 1 &&
      d.rooms.length > 0
    );
  })
  .transform((d) => {
    // Only extend older demo collections. Private inventories never receive sample products.
    if (d.sample && !d.accessorySamples) {
      const used = new Set(d.items.map((i) => i.id));
      d.items.push(...sampleAccessories().filter((i) => !used.has(i.id)));
      d.accessorySamples = true;
    }
    return d;
  });
export type Data = z.infer<typeof database>;
export function create(name: string, props: Partial<Item> = {}): Item {
  return {
    id: uid(),
    name,
    kind: 'Belonging',
    room: '',
    shelf: '',
    verified: true,
    updated: date(),
    source: 'Manual',
    borrower: '',
    lost: false,
    shared: false,
    laundry: false,
    state: 'Owned',
    note: '',
    barcode: '',
    expiry: '',
    stock: 'Available',
    amount: '',
    left: '',
    price: '',
    bought: '',
    warranty: '',
    claim: false,
    refund: false,
    returnBy: '',
    receipt: '',
    serial: '',
    previous: '',
    style: '',
    ...props,
  };
}
export const owned = (i: Item) => !['Returned', 'Replaced', 'Transferred'].includes(i.state);
export const consumable = (i: Item) => i.kind === 'Grocery' || i.kind === 'Supply';
export const available = (i: Item) =>
  i.state === 'Owned' && !i.borrower && !i.lost && !i.laundry && i.stock !== 'Finished' && i.verified;
export const location = (i: Item) => [i.room, i.shelf].filter(Boolean).join(' · ') || 'Location unknown';
export const status = (i: Item) =>
  i.state !== 'Owned'
    ? i.state
    : i.borrower
      ? 'With ' + i.borrower
      : i.lost
        ? 'Missing'
        : i.laundry
          ? 'In laundry'
          : !i.verified
            ? 'Suggested · ' + location(i)
            : consumable(i)
              ? i.stock
              : location(i);
export function icon(i: Item): SymbolName {
  return i.kind === 'Clothing' || i.kind === 'Accessory'
    ? 'checkroom'
    : consumable(i)
      ? 'shopping_basket'
      : i.id === 'sony'
        ? 'photo_camera'
        : i.id === 'passport'
          ? 'menu_book'
          : 'inventory_2';
}
export function byId(d: Data, id: string) {
  return d.items.find((i) => i.id === id)!;
}
export function plan(t: Trip, ids: string[]) {
  for (const id of new Set(ids))
    if (!t.list.some((p) => p.id === id))
      t.list.push({ id, bag: t.bags[0], packed: false, home: '', place: '', back: false });
  t.active = true;
}
export function away(d: Data, id: string) {
  return d.trips.find((t) => t.list.some((p) => p.id === id && p.packed && !p.back));
}
export function move(item: Item, room: string, shelf = '') {
  Object.assign(item, { room, shelf, verified: true, updated: date(), lost: false });
}
export const lower = (x: string) => x.trim().toLowerCase();
export function addOnce(list: string[], name: string) {
  if (name.trim() && !list.some((n) => lower(n) === lower(name))) list.push(name.trim());
}
function sampleAccessories() {
  return (Object.keys(catalogue) as Exclude<WearKind, 'Other'>[]).map((wearType) => {
    const [name, , place] = catalogue[wearType];
    return create(name, {
      id: 'acc-' + wearType,
      kind: 'Accessory',
      wearType,
      room: 'Bedroom',
      shelf: 'Wardrobe · ' + place,
      source: 'Sample wardrobe',
    });
  });
}
export function fresh(sample = true): Data {
  const d: Data = {
    version: 1,
    sample,
    accessorySamples: sample,
    rooms: ['Bedroom', 'Kitchen', 'Office', 'Storage'],
    items: [],
    trips: [],
    events: [],
    looks: [],
    list: [],
    members: [{ name: 'Hades', child: false }],
    plan: 'Free',
    limit: '300',
    annual: false,
    language: 'English',
    provider: 'OpenAI GPT',
    history: [],
    muted: [],
    tasks: [],
    prefs: [],
    routes: [],
    external: [],
    receipts: [],
  };
  if (!sample) return d;
  d.members.push(
    { name: 'Riya', child: false },
    { name: 'Kabir', child: true },
    { name: 'Meera', child: true },
  );
  d.items = [
    create('Sony A7 IV Kit', {
      id: 'sony',
      room: 'Office',
      shelf: 'Top Shelf',
      source: 'Camera store',
      bought: '2025-10-14',
      price: '$2,498',
      serial: 'SN-4829-A7IV',
      note: 'Full-Frame Mirrorless · 24–70mm GM II',
      warranty: date(425),
      receipt: 'KIT-4829',
    }),
    create('MacBook Pro 14"', {
      id: 'mac',
      room: 'Office',
      shelf: 'Desk',
      warranty: date(12),
      source: 'Apple',
      receipt: 'IN-724',
    }),
    create('Dyson V15 Detect', {
      id: 'dyson',
      room: 'Storage',
      warranty: date(28),
      source: 'Dyson',
      receipt: 'IN-631',
    }),
    create('Passport', { id: 'passport', room: 'Bedroom', shelf: 'Document drawer' }),
    create('Travel adapter', {
      id: 'adapter',
      room: 'Bedroom',
      shelf: 'Blue pouch',
      receipt: 'IN-437',
      source: 'Amazon',
      shared: true,
    }),
    create('Travel adapter', {
      id: 'oldadapter',
      state: 'Returned',
      refund: true,
      source: 'Amazon',
      receipt: 'IN-332',
    }),
    create('Power bank', {
      id: 'power',
      room: 'Office',
      shelf: 'Desk drawer',
      note: 'Check battery label before flying',
    }),
    create('USB-C charger', { id: 'charger', room: 'Office', shelf: 'Desk' }),
    create('Tripod', { id: 'tripod', room: 'Storage', borrower: 'Arjun' }),
    create('Umbrella', { id: 'umbrella', room: 'Storage', borrower: 'Nisha' }),
    create('Water bottle', {
      id: 'bottle',
      room: 'Kitchen',
      verified: false,
      source: 'Gmail sample',
      receipt: 'IN-224',
      returnBy: date(5),
    }),
    ...Object.entries(wardrobe).map(([id, [name, place, source]]) =>
      create(name, { kind: 'Clothing', id, style: id, room: 'Bedroom', shelf: place, source }),
    ),
    ...sampleAccessories(),
    ...['Atta', 'Milk', 'Rice', 'Cooking oil', 'Curd'].map((name, i) =>
      create(name, {
        id: lower(name),
        room: 'Kitchen',
        shelf: i === 1 || i === 4 ? 'Fridge' : 'Pantry',
        kind: 'Grocery',
        amount: ['5 kg', '1 L', '10 kg', '2 L', '400 g'][i],
        left: ['600 g', '1 L', '', '0', '200 g'][i],
        stock: stock[[1, 0, 2, 3, 0][i]],
        expiry: i === 4 ? date(1) : '',
        shared: true,
      }),
    ),
  ];
  const goa = trip('Goa');
  goa.start = date(6);
  goa.end = date(10);
  goa.stays = ['Hotel · Panaji', 'Service apartment · Candolim'];
  goa.legs = ['Mumbai → Goa', 'Goa → Mumbai'];
  plan(goa, ['adapter', 'charger', 'power']);
  d.trips.push(goa);
  d.events = [
    { id: 'reception', name: 'Wedding reception', day: date(7), occasion: 'Festive' },
    { id: 'brunch', name: 'Sunday brunch', day: date(3), occasion: 'Casual' },
    { id: 'meeting', name: 'Client meeting', day: date(4), occasion: 'Work' },
  ];
  return d;
}
export function reminders(d: Data) {
  const list: { key: string; title: string; note: string; id: string }[] = [];
  for (const i of d.items) {
    const add = (type: string, title: string, note: string) =>
      list.push({ key: i.id + type + note, title: i.name + ' · ' + title, note, id: i.id });
    if (i.state === 'Returned' && !i.refund) add('refund', 'Refund pending', i.source);
    if (!owned(i)) continue;
    if (i.borrower) add('loan', 'On loan', i.borrower);
    if (i.lost) add('lost', 'Missing', location(i));
    if (!i.verified) add('review', 'Verify location', location(i));
    if (i.warranty && i.warranty >= date() && i.warranty <= date(30))
      add('warranty', 'Warranty ending', i.warranty);
    if (i.expiry && i.stock !== 'Finished' && i.expiry <= date(3))
      add('expiry', 'Check expiry', i.expiry);
    if (i.returnBy && i.returnBy >= date() && i.state === 'Owned')
      add('return', 'Return by', i.returnBy);
    if (i.state === 'Replacement due' || i.state === 'Return requested')
      add('pending', i.state, i.source);
  }
  return list.filter((x) => !d.muted.includes(x.key));
}
