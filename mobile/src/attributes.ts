// Standalone product attribute extractor (brand, model, size, colour).
// Pure, deterministic, zero external dependencies — safe to integrate into
// discovery.ts / receipt review without altering existing parsing flows.

export type ProductAttributes = {
  brand?: string;
  model?: string;
  size?: string;
  colour?: string;
};

const BRANDS = [
  'Sony',
  'Apple',
  'Samsung',
  'Dyson',
  'Nike',
  'Adidas',
  'Puma',
  'Reebok',
  'ASICS',
  'New Balance',
  'Skechers',
  'Woodland',
  'Bata',
  'Levi\'s',
  'Levis',
  'H&M',
  'Zara',
  'Uniqlo',
  'Fabindia',
  'Biba',
  'W for Woman',
  'Manyavar',
  'Allen Solly',
  'Van Heusen',
  'Peter England',
  'Louis Philippe',
  'Raymond',
  'U.S. Polo Assn.',
  'Tommy Hilfiger',
  'Fossil',
  'Casio',
  'Titan',
  'Noise',
  'boAt',
  'Boat',
  'OnePlus',
  'Realme',
  'Xiaomi',
  'LG',
  'Whirlpool',
  'Philips',
  'Bosch',
  'Lenovo',
  'HP',
  'Dell',
  'ASUS',
  'Canon',
  'Nikon',
  'Fujifilm',
  'GoPro',
  'Anker',
  'Belkin',
  'Samsonite',
  'American Tourister',
  'Wildcraft',
];

const COLOURS = [
  'Navy Blue',
  'Sky Blue',
  'Royal Blue',
  'Space Grey',
  'Space Gray',
  'Rose Gold',
  'Off White',
  'Dark Green',
  'Olive Green',
  'Mustard Yellow',
  'Maroon',
  'Burgundy',
  'Beige',
  'Ivory',
  'Cream',
  'Charcoal',
  'Black',
  'White',
  'Grey',
  'Gray',
  'Silver',
  'Gold',
  'Blue',
  'Navy',
  'Red',
  'Green',
  'Yellow',
  'Orange',
  'Pink',
  'Purple',
  'Violet',
  'Lavender',
  'Brown',
  'Tan',
  'Teal',
  'Peach',
  'Coral',
  'Indigo',
  'Rust',
  'Sand',
  'Khaki',
];

const SIZE_PATTERNS: RegExp[] = [
  // Shoe sizes: UK 9, US 10.5, EU 42, IND 8
  /\b(?:UK|US|EU|IND)\s*-?\s*(\d{1,2}(?:\.\d)?)\b/i,
  // Explicit size label: Size L, Size: XL, Size 32
  /\bsize\s*[:\-]?\s*(XXS|XS|S|M|L|XL|XXL|XXXL|\dXL|\d{2}(?:\s*\/\s*\d{2})?)\b/i,
  // Standalone apparel size token near end or separated by punctuation
  /(?:^|[\s,\-|/])(XXS|XS|XXL|XXXL|[2-5]XL)(?:$|[\s,\-|/])/i,
  // Common volume/weight/screen sizes (e.g. 14", 65W, 5 kg, 1 L)
  /\b(\d{1,4}(?:\.\d+)?\s?(?:kg|g|ml|l|W|inch|"))(?=$|[\s,\-|/)])/i,
];

const MODEL_PATTERN =
  /\b([A-Z]{1,4}[-\s]?\d{1,4}[A-Z0-9\-]*(?:\s+(?:IV|III|II|V|Pro|Max|Plus|Ultra|Mini|Detect|Air|SE|GM\s*II))?)\b/;

export function extractAttributes(rawName: string): ProductAttributes {
  const name = rawName.replace(/\s+/g, ' ').trim();
  if (!name) return {};

  const out: ProductAttributes = {};
  const lower = name.toLowerCase();

  // Brand (longest match first)
  const brand = [...BRANDS]
    .sort((a, b) => b.length - a.length)
    .find((b) => {
      const escaped = b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lower);
    });
  if (brand) out.brand = brand === 'Levis' ? "Levi's" : brand === 'Boat' ? 'boAt' : brand;

  // Colour (longest match first)
  const colour = [...COLOURS]
    .sort((a, b) => b.length - a.length)
    .find((c) => {
      const escaped = c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lower);
    });
  if (colour) out.colour = colour;

  // Size
  for (const rx of SIZE_PATTERNS) {
    const m = name.match(rx);
    if (m) {
      out.size = (rx === SIZE_PATTERNS[0] ? m[0] : m[1] || m[0]).replace(/\s+/g, ' ').trim();
      break;
    }
  }

  // Model (skip pure size or currency tokens)
  const withoutBrand = out.brand ? name.replace(new RegExp(out.brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ') : name;
  const candidate = withoutBrand
    .replace(/\b(?:₹|Rs\.?|INR)\s*[\d,.]+/gi, ' ')
    .replace(/\b(?:UK|US|EU|IND)\s*-?\s*\d{1,2}(?:\.\d)?\b/gi, ' ')
    .replace(/\b\d+\s?(?:kg|g|ml|l|W|qty)\b/gi, ' ');
  const modelMatch = candidate.match(MODEL_PATTERN);
  if (modelMatch && modelMatch[1].trim().length >= 2) {
    const m = modelMatch[1].replace(/\s+/g, ' ').trim();
    if (!/^(?:IN|ORDER|QTY|SIZE)$/i.test(m)) out.model = m;
  }

  return out;
}
