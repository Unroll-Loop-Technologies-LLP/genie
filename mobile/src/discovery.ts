import { fashion } from './purchaseWardrobe';
import { away, create, date, lower, owned, uid, validDate, type Data, type Item } from './model';

type Box = { text: string; x: number; y: number; height: number };
export function alignRows(lines: Box[]) {
  const groups: Box[][] = [];
  for (const line of [...lines].sort((a, b) => a.y - b.y)) {
    const group = groups.at(-1),
      anchor = group?.[0];
    if (anchor && Math.abs(anchor.y - line.y) < Math.min(anchor.height, line.height) * 0.55)
      group!.push(line);
    else groups.push([line]);
  }
  return groups
    .map((group) =>
      group
        .sort((a, b) => a.x - b.x)
        .map((x) => x.text)
        .join('  '),
    )
    .join('\n');
}
export const norm = (s: string) =>
  lower(s.normalize('NFKC'))
    .replace(/[^\p{L}\p{M}\d]+/gu, ' ')
    .trim();
const category = [
  [
    'Kitchen',
    'Grocery',
    /rice|milk|curd|atta|dahi|doodh|चावल|दूध|आटा|bread|cooking oil|flour|dal|coffee|tea powder|sugar|ghee/,
  ],
  [
    'Kitchen',
    'Belonging',
    /utensil|lunch|bottle|mug|steel|spoon|cup|kitchen|cooker|saucepan|kettle|blender|jar|plate|pan|बर्तन/,
  ],
  [
    'Office',
    'Belonging',
    /adapter|camera|phone|keyboard|mouse|laptop|charger|lamp|monitor|computer|printer|चार्जर/,
  ],
  ['Storage', 'Supply', /cleaner|detergent|soap|shampoo|tissue/],
] as const;
export function suggest(d: Data, name: string) {
  const exact = d.items.filter(
    (i) =>
      i.verified &&
      owned(i) &&
      !i.lost &&
      !i.borrower &&
      !away(d, i.id) &&
      d.rooms.includes(i.room) &&
      norm(i.name) === norm(name),
  );
  const wearable = fashion(name);
  const match = category.find(([, , pattern]) =>
    new RegExp('(?:^| )(?:' + pattern.source + ')(?:s|es)?(?: |$)').test(norm(name)),
  );
  const known = exact.length > 0 && exact.every((i) => i.room === exact[0].room);
  const proposed = wearable ? 'Bedroom' : match?.[0];
  const room = known ? exact[0].room : proposed && d.rooms.includes(proposed) ? proposed : '';
  const shelf = known && exact.every((i) => i.shelf === exact[0].shelf) ? exact[0].shelf : '';
  return {
    room,
    shelf,
    kind: known ? exact[0].kind : (wearable?.kind ?? match?.[1] ?? 'Belonging'),
    garment: known ? exact[0].garment : wearable?.garment,
    wearType: known ? exact[0].wearType : wearable?.wearType,
    reason: known ? 'Similar confirmed item' : room ? 'Product category' : 'Choose a room',
  };
}
export type Line = { name: string; price: string; amount: string };
export type EventKind =
  | 'Purchase'
  | 'Delivered'
  | 'Return requested'
  | 'Returned'
  | 'Refund'
  | 'Replacement due'
  | 'Replacement received'
  | 'Warranty raised';
export type Discovery = {
  source: string;
  reference: string;
  day: string;
  event: EventKind;
  lines: Line[];
  key: string;
  deadline: string;
  strong: boolean;
};
const ignored =
  /^(?:size|colour|color|quantity|sold by|shipping address|tracking|delivery charge|grand total|total amount|time|store|pin code|pincode|india|phone number|your order|order placed|estimated|arriving|delivered|you paid|promo|packaging fee|return window|recommendations|sub\s*total|total|tax|balance|cash|paid|cgst|sgst|igst|gst|discount|saving|delivery|shipping|invoice|order|bill|seller|customer|item\s*(?:qty|description|price)|description|product\s+name|payment|transaction|payable|amount|mrp|date|unit price|round off|qty|refund|handling|coupon|convenience|platform fee|shipping fee|packaging|offer|tip|upi|address|contact|mobile|phone no|gstin|hsn|page|visit|thank you|you saved|return by|www\.|https?:)(?:\s|$|[:.#-])|^(?:कुल|योग|छूट|बिल|राशि)/i;
const clean = (value: string) =>
  value
    .replace(/[०-९]/g, (n) => String(n.charCodeAt(0) - 2406))
    .replace(/\u00a0/g, ' ')
    .trim();
function parseDate(value: string) {
  const m = value.match(/\b(\d{1,4})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (!m) return '';
  const [, a, b, c] = m;
  const parts = a.length === 4 ? [a, b, c] : [c.length === 2 ? '20' + c : c, b, a];
  const iso = parts.map((v) => v.padStart(2, '0')).join('-');
  return validDate(iso) ? iso : '';
}
export function parseLines(text: string): Line[] {
  const lines: Line[] = [];
  const rows = text.slice(0, 100000).split(/\r?\n/).map(clean).filter(Boolean);
  for (let i = 0; i < rows.length && lines.length < 100; i++) {
    let row = rows[i].replace(/^\d{1,3}[.)]\s+/, '').replace(/^(?:product|item)\s*:\s*/i, '');
    if (row.length > 240 || ignored.test(row) || /(?:@|https?:|www\.|unsubscribe|invoice no)/i.test(row))
      continue;
    const next = rows[i + 1] ?? '';
    if (
      /^(?:(?:qty|quantity)[: ]+\d+\s+)?(?:₹|rs\.?|inr)\s*[\d,.]+$/i.test(next) &&
      !/(?:₹|rs\.?|inr)\s*[\d,.]+$/i.test(row)
    )
      row += ' ' + rows[++i];
    const price = row.match(/(?:\s|\||,|^)(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d{1,2})?)\s*(?:\/-)?$/i);
    if (!price || !price.index) continue;
    const value = Number(price[1].replaceAll(',', ''));
    if (!Number.isFinite(value) || value <= 0 || value > 10000000) continue;
    let name = row
        .slice(0, price.index)
        .replace(/[\s:,|–-]+$/, '')
        .trim(),
      amount = '';
    const prefix = name.match(/^(\d{1,3})\s*[x×]\s+/i);
    if (prefix) {
      amount = prefix[1];
      name = name.slice(prefix[0].length);
    }
    const qty = name.match(
      /(?:\s+|[|,])(?:(?:qty|quantity|x|×)\s*:?\s*)?(\d{1,3}(?:\.\d+)?\s*(?:kg|ml|g|l|pcs?|litres?|किलो|लीटर)?)(?:\s+(?:[x×]\s*)?(?:₹\s*)?\d+(?:\.\d\d)?)?$/i,
    );
    if (
      qty &&
      qty.index &&
      (/\b(?:qty|quantity|kg|ml|pcs?|g|l|litres?)\b|[×|,]|\s[xX]\s*|\d+\s+\d+|किलो|लीटर/i.test(qty[0]) ||
        Number(qty[1]) <= 10)
    ) {
      amount = qty[1].trim();
      name = name.slice(0, qty.index).trim();
    }
    if (
      name.length < 2 ||
      name.length > 140 ||
      !/\p{L}/u.test(name) ||
      ignored.test(name) ||
      /^\d{5,}/.test(name)
    )
      continue;
    lines.push({ name, price: '₹' + price[1], amount });
  }
  return lines;
}
export function parseReceipt(
  text: string,
  source = 'Shop bill',
  subject = '',
  day = '',
  key = '',
): Discovery {
  const raw = clean(subject + '\n' + text.slice(0, 100000));
  const reference =
    raw
      .match(
        /\b(?:order|receipt|invoice|bill)\b(?:[ \t]*(?:id|number|no\.?))?[ \t]*[:#-]*[ \t]*([A-Z0-9][A-Z0-9/_-]{2,56})/gi,
      )
      ?.map((x) => x.match(/[a-z0-9][a-z0-9/_-]{2,56}$/i)?.[0])
      .find((x) => x && /\d/.test(x)) ?? '';
  const merchantOrder =
    source === 'Amazon'
      ? raw.match(/\b\d{3}-\d{7}-\d{7}\b/)?.[0]
      : source === 'Flipkart'
        ? raw.match(/\bOD\d{10,25}\b/i)?.[0]
        : undefined;
  const eventText = subject || raw.slice(0, 180);
  const event: EventKind =
    !/\b(?:not|failed|unable|will be|to be|expected)\b/i.test(eventText) &&
    /replacement.*(?:delivered|received)|(?:received|delivered).*replacement/i.test(eventText)
      ? 'Replacement received'
      : /replacement|exchange/i.test(eventText)
        ? 'Replacement due'
        : /refund.*(?:processed|issued|credited|completed|successful)/i.test(eventText)
          ? 'Refund'
          : /return.*(?:picked up|collected|completed|received)|item returned/i.test(eventText)
            ? 'Returned'
            : /return.*(?:requested|initiated|scheduled|approved|accepted|pickup)/i.test(eventText)
              ? 'Return requested'
              : /warranty.*(?:claim|case|ticket)/i.test(eventText)
                ? 'Warranty raised'
                : /\bdelivered\b/i.test(eventText) &&
                    !/\b(?:not|yet|unable|will be|to be|cancelled|failed|expected|could not be)\b/i.test(
                      eventText,
                    )
                  ? 'Delivered'
                  : 'Purchase';
  const lines = parseLines(text);
  const deadline = parseDate(raw.match(/return (?:by|until|before)[^\n]*/i)?.[0] ?? '');
  const billDay = parseDate(raw.match(/(?:invoice date|order date|date)\s*:?[^\n]*/i)?.[0] ?? '');
  return {
    source,
    reference: reference || (source === 'Flipkart' || source === 'Amazon' ? (merchantOrder ?? '') : ''),
    event,
    lines,
    deadline,
    day: billDay || day,
    key,
    strong: false,
  };
}
export const purchased = (hit: Discovery) => hit.event === 'Delivered' || hit.event === 'Purchase';
export function linked(d: Data, h: Discovery) {
  if (!h.reference) return [];
  const same = d.items.filter(
    (i) => lower(i.receipt) === lower(h.reference) && norm(i.source) === norm(h.source),
  );
  return same.filter((i) => !same.some((child) => child.previous === i.id));
}
export function canApply(d: Data, h: Discovery, item: Item) {
  if (
    !h.key ||
    processed(d, h, item) ||
    away(d, item.id) ||
    item.borrower ||
    !linked(d, h).some((i) => i.id === item.id)
  )
    return false;
  switch (h.event) {
    case 'Return requested':
      return item.state === 'Owned';
    case 'Returned':
      return ['Owned', 'Return requested'].includes(item.state);
    case 'Refund':
      return item.state === 'Returned' && !item.refund;
    case 'Replacement due':
      return item.state === 'Owned';
    case 'Replacement received':
      return item.state === 'Replacement due';
    case 'Warranty raised':
      return item.state === 'Owned' && !item.claim;
    default:
      return false;
  }
}
export function replacement(i: Item): Item {
  return {
    ...i,
    id: uid(),
    state: 'Owned',
    verified: false,
    previous: i.id,
    serial: '',
    barcode: '',
    updated: date(),
    claim: false,
    photo: undefined,
    returnBy: '',
    warranty: '',
    refund: false,
    shared: false,
    borrower: '',
    lost: false,
  };
}
function eventKey(h: Discovery, i: Item) {
  return h.key + '/' + (i.previous || i.id);
}
export const processed = (d: Data, h: Discovery, item?: Item) =>
  d.receipts.some((r) => r.key === h.key || (!!item && r.key === eventKey(h, item)));
export function recordEvent(d: Data, h: Discovery, itemId: string) {
  const i = d.items.find((row) => row.id === itemId);
  if (!i || !canApply(d, h, i)) return;
  switch (h.event) {
    case 'Replacement received':
      d.items.unshift(replacement(i));
      i.state = 'Replaced';
      i.shared = false;
      break;
    case 'Refund':
      i.refund = true;
      break;
    case 'Warranty raised':
      i.claim = true;
      break;
    case 'Returned':
      i.state = 'Returned';
      i.shared = false;
      break;
    case 'Return requested':
    case 'Replacement due':
      i.state = h.event;
      break;
    default:
      return;
  }
  d.receipts.push({ key: eventKey(h, i), name: h.reference, day: date() });
}
export function drafts(d: Data, h: Discovery) {
  return h.lines.map((line) => {
    const { room, shelf, kind, garment, wearType } = suggest(d, line.name);
    return create(line.name, {
      source: h.source,
      receipt: h.reference,
      bought: h.day,
      returnBy: h.deadline,
      price: line.price,
      amount: line.amount,
      kind,
      garment,
      wearType,
      room,
      shelf,
      verified: false,
    });
  });
}
export function importDeliveries(d: Data, hits: Discovery[]) {
  let count = 0;
  for (const h of hits) {
    if (
      !h.key ||
      !h.strong ||
      h.event !== 'Delivered' ||
      !h.reference ||
      processed(d, h) ||
      linked(d, h).length ||
      !h.lines.length
    )
      continue;
    if (
      hits.some(
        (other) =>
          other !== h &&
          other.source === h.source &&
          other.reference === h.reference &&
          (!purchased(other) || other.event === 'Delivered'),
      )
    )
      continue;
    const rows = drafts(d, h);
    const names = new Set(rows.map((i) => norm(i.name)));
    if (
      names.size !== rows.length ||
      rows.some(
        (i) => !i.room || !i.price || d.items.some((x) => owned(x) && norm(x.name) === norm(i.name)),
      )
    )
      continue;
    d.items.unshift(...rows);
    d.receipts.push({ key: h.key, name: h.reference, day: date() });
    count += rows.length;
  }
  return count;
}
