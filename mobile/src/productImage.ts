// Standalone safe product image URL extractor from receipt/order HTML.
// Strictly allows HTTPS URLs only and rejects tracking pixels, beacons, logos, and icons.

const BLOCKED_HINTS =
  /(?:pixel|beacon|spacer|tracking|track|unsubscribe|logo|icon|badge|social|facebook|twitter|instagram|linkedin|youtube|1x1|blank\.gif|open\.php)/i;

const PREFERRED_CDNS = [
  'images-amazon.com',
  'media-amazon.com',
  'rukminim',
  'flixcart.com',
  'myntassets.com',
  'ajio.com',
  'bigbasket.com',
  'croma.com',
  'grofers.com',
  'zepto',
  'swiggy.com',
];

function isSafeProductUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    if (BLOCKED_HINTS.test(u.pathname + u.search)) return false;
    if (/\.(?:svg|ico)$/i.test(u.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function extractProductImages(html: string, limit = 6): string[] {
  if (!html) return [];
  const found = new Set<string>();

  // 1. og:image meta tag
  for (const m of html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi)) {
    if (isSafeProductUrl(m[1])) found.add(m[1]);
  }

  // 2. <img> tags excluding tiny explicit widths/heights (<= 48px)
  for (const tag of html.matchAll(/<img\b[^>]*>/gi)) {
    const t = tag[0];
    const w = Number(t.match(/\bwidth=["']?(\d+)/i)?.[1] ?? 0);
    const h = Number(t.match(/\bheight=["']?(\d+)/i)?.[1] ?? 0);
    if ((w > 0 && w <= 48) || (h > 0 && h <= 48)) continue;
    const src = t.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    if (src && isSafeProductUrl(src)) found.add(src);
  }

  // Prefer known merchant product CDNs first
  return [...found]
    .sort((a, b) => {
      const ha = PREFERRED_CDNS.some((d) => a.toLowerCase().includes(d)) ? 0 : 1;
      const hb = PREFERRED_CDNS.some((d) => b.toLowerCase().includes(d)) ? 0 : 1;
      return ha - hb;
    })
    .slice(0, Math.max(1, limit));
}
