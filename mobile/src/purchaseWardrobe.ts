import { owned, type Data, type Item } from './model';
import { filters, kindOf, type WearKind } from './wearables';

export const garments = ['Top', 'Bottom', 'Dress', 'Shoes', 'Extra'] as const;
type Garment = (typeof garments)[number];
const clothes: [Garment, RegExp][] = [
  [
    'Shoes',
    /(?:shoe|footwear|sneaker|trainer|loafer|sandal|slider|slipper|flip flop|heels?|flats?|boot|mojari|jutti|jooti|जूते|चप्पल)/,
  ],
  [
    'Dress',
    /(?:shirt dress|dresse|dress|gown|sari|saree|lehenga|anarkali|jumpsuit|playsuit|co ord set|coord set|kurta set|kurta suit|salwar suit|kurta with trousers|kurta with palazzos|suit set|साड़ी|सूट|लहंगा)/,
  ],
  [
    'Bottom',
    /(?:bottom|trouser|jean|pant|palazzo|legging|jogger|short|skirt|chino|cargo|dhoti|salwar|trackpant|pyjama|pajama|जींस|पैंट)/,
  ],
  [
    'Top',
    /(?:shirt|tshirt|tee|polo|blouse|kurta|kurti|top|hoodie|sweater|sweatshirt|jacket|coat|blazer|cardigan|vest|tunic|pullover|sherwani|शर्ट|कुर्ता|कुर्ती)/,
  ],
  ['Extra', /(?:sock|stocking|glove|clothing|कपड़े)/],
];
const accessories: [WearKind, RegExp][] = [
  ['Smartwatch', /smartwatch|smart watch|fitness band/],
  ['Watch', /watch|wristwatch|wrist watch|घड़ी/],
  ['Dupatta', /dupatta|chunni|दुपट्टा/],
  ['Scarf', /scarf|scarves|stole|shawl|muffler/],
  ['Sunglasses', /sunglasses|sunglass|eyeglasses|aviators|चश्मा/],
  ['Earrings', /earring|ear ring|jhumka|jhumki|झुमके/],
  ['Necklace', /necklace|mangalsutra|choker|हार/],
  ['Bangles', /bangle|chudi|चूड़ी/],
  ['Bracelet', /bracelet|kada/],
  ['Chain', /chain|चेन/],
  ['Ring', /ring|अंगूठी/],
  ['Handbag', /handbag|purse|tote bag|sling bag|shoulder bag|hand bag/],
  ['Clutch', /clutch/],
  ['Hat', /hat|fedora/],
  ['Cap', /cap|beanie|टोपी/],
  ['Belt', /belt/],
];
function matches(value: string, rx: RegExp) {
  return new RegExp('(?:^| )(?:' + rx.source + ')(?:s|es)?(?: |$)').test(value);
}
export function fashion(name: string): Pick<Item, 'kind' | 'garment' | 'wearType'> | undefined {
  const value = name
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\d]+/gu, ' ')
    .trim();
  // Exclude household products and parts that share a fashion keyword.
  if (
    matches(
      value,
      /key chain|key ring|keychain|shower cap|bottle cap|lens cap|watch strap|watch charger|watch band|watch case|watch cover|watch protector|shoe rack|shoe bag|shoe polish|shoe cleaner|shoe organiser|shoe organizer|dress material|ring light|ring holder|napkin ring|belt drive|cycle chain|chain lube|clutch plate|pillow cover|table top|top load|top loader|laptop|curtain ring|charging cable|phone case|seat belt|bottle|cap liner|pressure cooker|bangle box|jewellery box/,
    )
  )
    return;
  // Garment sets may contain a dupatta or belt.
  const garment = clothes.find(([, rx]) => matches(value, rx))?.[0];
  if (garment) return { kind: 'Clothing', garment };
  const wearType = accessories.find(([, rx]) => matches(value, rx))?.[0];
  if (wearType) return { kind: 'Accessory', wearType };
}
const titles: Record<Garment, string> = {
  Top: 'Tops',
  Bottom: 'Bottoms',
  Dress: 'Dresses & sets',
  Shoes: 'Shoes',
  Extra: 'Other clothing',
};
export function wardrobeGroup(i: Pick<Item, 'name' | 'kind' | 'wearType' | 'garment'>): string {
  if (i.kind === 'Clothing') return titles[i.garment ?? fashion(i.name)?.garment ?? 'Extra'];
  if (i.kind === 'Accessory')
    return (
      Object.entries(filters).find(([, types]) =>
        (types as readonly string[]).includes(kindOf(i)),
      )?.[0] ?? 'Other accessories'
    );
  return '';
}
export function wardrobeOrders(d: Data) {
  const groups = new Map<string, Item[]>();
  for (const item of d.items) {
    if (!item.receipt || !owned(item)) continue;
    const group = wardrobeGroup(item);
    if (!group) continue;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(item);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}
