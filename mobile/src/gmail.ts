import { fashion } from './purchaseWardrobe';
import { toByteArray } from 'base64-js';
import { parseReceipt, type Discovery } from './discovery';

export const gmailScope = 'https://www.googleapis.com/auth/gmail.readonly';
const api = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
const merchants: Record<string, string> = {
  'amazon.in': 'Amazon',
  'flipkart.com': 'Flipkart',
  'myntra.com': 'Myntra',
  'ajio.com': 'Ajio',
  'blinkit.com': 'Blinkit',
  'zepto.com': 'Zepto',
  'zeptonow.com': 'Zepto',
  'swiggy.in': 'Swiggy',
  'swiggy.com': 'Swiggy',
  'bigbasket.com': 'BigBasket',
  'croma.com': 'Croma',
};
type Part = {
  mimeType?: string;
  filename?: string;
  body?: { data?: string };
  parts?: Part[];
  headers?: { name: string; value: string }[];
};
export type Mail = { id: string; internalDate: string; payload: Part; sizeEstimate?: number };
function bodyOf(p: Part, depth = 0): string {
  if (depth > 10 || p.filename) return '';
  if (p.parts?.length) {
    const parts = p.parts
      .slice(0, 50)
      .map((x) => bodyOf(x, depth + 1))
      .filter(Boolean);
    return p.mimeType === 'multipart/alternative'
      ? parts.sort((a, b) => b.length - a.length)[0] || ''
      : parts.join('\n');
  }
  if (!p.body?.data || !['text/html', 'text/plain'].includes(p.mimeType || '')) return '';
  const encoded = p.body.data.replaceAll('-', '+').replaceAll('_', '/');
  const raw = new TextDecoder().decode(
    toByteArray(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=')),
  );
  if (p.mimeType === 'text/plain') return raw;
  return raw
    .slice(0, 600000)
    .replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/<(?:br|\/(?:p|div|tr|li|h\d))\b[^>]*>/gi, '\n')
    .replace(/<[^>]{0,2000}>/g, ' ')
    .replace(/&(?:nbsp|#160);/gi, ' ')
    .replace(/&#(?:8377|x20b9);/gi, '₹')
    .replace(/&amp;/g, '&')
    .replace(/&(?:quot|#34);/gi, '"')
    .replace(/&(?:apos|#39|#x27);/gi, "'")
    .replace(/&(?:zwnj|zwj|shy);|[\u200b-\u200f\ufeff]/gi, '');
}
export function purchaseFromMail(mail: Mail): Discovery | undefined {
  const header = (name: string) =>
    mail.payload.headers?.find((h) => h.name.toLowerCase() === name)?.value ?? '';
  const from = header('from').trim().toLowerCase(),
    subject = header('subject').slice(0, 360);
  const domain = from.match(/@([a-z0-9.-]+)>?$/)?.[1] ?? '';
  const site = Object.keys(merchants).find((k) => domain === k || domain.endsWith('.' + k));
  if (
    !site ||
    !/(order|delivered|invoice|purchase|replacement|warranty|return|refund|exchange|receipt)/i.test(
      subject,
    ) ||
    /cancelled|canceled|failed|offer|payment declined|delivery attempt|undelivered/i.test(subject)
  )
    return;
  // A future or unsuccessful event is not an inventory change. In particular, never
  // offer "refund not processed" as a completed refund for the user to confirm.
  if (
    /\b(?:refund|return|replacement|exchange|delivered)\b/i.test(subject) &&
    /\b(?:not|never|unable|declined|denied|rejected|unsuccessful|wasn't|hasn't|couldn't)\b/i.test(subject)
  )
    return;
  if (
    /\b(?:processed|credited|issued|completed|received|delivered|picked up|collected)\b/i.test(subject) &&
    /\b(?:will be|to be|expected|pending|awaiting)\b/i.test(subject)
  )
    return;
  const text = bodyOf(mail.payload).split(
    /(?:you might also like|frequently bought together|customers also bought|recommended for you|other products you may like|shop more|similar products)/i,
    1,
  )[0];
  // Email templates often render a product, size, quantity and price on separate lines.
  // Ambiguous matches still go through manual review.
  const rows = text
    .split(/\r?\n/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
  const grouped: string[] = [];
  for (let n = 0; n < rows.length; n++) {
    const name = rows[n];
    if (name.length < 150 && fashion(name)?.kind && !/(?:₹|rs\.?|inr)\s*\d/i.test(name)) {
      let end = n + 1,
        qty = '';
      while (
        end < rows.length &&
        end - n < 6 &&
        /^(?:size|colour|color|seller|sold by|qty|quantity)\b/i.test(rows[end])
      ) {
        const amount = rows[end++].match(/^(?:qty|quantity)\s*:?\s*(\d{1,3})\b/i);
        if (amount) qty = ' Qty ' + amount[1];
      }
      if (end < rows.length && /^(?:₹|rs\.?|inr)\s*[\d,.]+$/i.test(rows[end])) {
        grouped.push(name + qty + ' ' + rows[end]);
        n = end;
        continue;
      }
    }
    grouped.push(name);
  }
  const when = new Date(Number(mail.internalDate));
  const found = parseReceipt(
    grouped.join('\n'),
    merchants[site],
    subject,
    Number.isNaN(+when) ? '' : new Date(+when + 330 * 60000).toISOString().slice(0, 10),
    'gmail/' + mail.id,
  );
  if (found.event === 'Purchase' && /\b(?:refund|return)\b/i.test(subject)) return;
  // Some delivery emails omit prices. Show a single explicit product for review only.
  if (!found.lines.length && (found.event === 'Delivered' || found.event === 'Purchase')) {
    const candidates = rows
      .filter(
        (row) =>
          row.length < 140 && /^(?:item|product)\s*:\s*/i.test(row) && !/(?:https?:|@|₹)/i.test(row),
      )
      .map((row) => row.replace(/^(?:item|product)\s*:\s*/i, ''))
      .filter((row) => !!fashion(row));
    for (const name of [...new Set(candidates)].slice(0, 20))
      found.lines.push({ name, price: '', amount: '' });
  }
  const auth = header('authentication-results').toLowerCase().trim();
  const authorized =
    /^mx\.google\.com\s*;/.test(auth) &&
    /\bdmarc=pass\b/.test(auth) &&
    auth.match(/header\.from=([a-z0-9.-]+)/)?.[1] === domain;
  found.strong =
    authorized &&
    !/(?:get up to|cashback|discount code|shop now|order again|recommended)/i.test(subject) &&
    found.event === 'Delivered' &&
    !!found.reference &&
    found.lines.length > 0 &&
    found.lines.length <= 20 &&
    !/\b(?:not|yet|to be|expected|scheduled|unable)\b/i.test(subject) &&
    !/(return|refund|replacement|partially|exchange|undeliver|delivery failed|couldn't|attempted|will be delivered)/i.test(
      subject,
    ) &&
    found.lines.every((line) => !!line.price) &&
    found.lines.every((line) =>
      /₹|\b(?:rs\.?|inr)\s*\d/i.test(text.split(/\r?\n/).find((s) => s.includes(line.name)) ?? ''),
    );
  return found;
}

export type MailPage = { hits: Discovery[]; next: string; checked: number; skipped: number };
export class MailError extends Error {}
export async function listPurchases(
  token: string,
  page: string,
  signal: AbortSignal,
  progress: (n: number, total: number) => void,
  request = fetch,
): Promise<MailPage> {
  function ensureActive() {
    if (signal.aborted) throw new MailError('Scan stopped.');
  }
  async function get(path: string) {
    ensureActive();
    const response = await request(api + path, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal,
    });
    ensureActive();
    if (!response.ok) {
      let detail = '';
      try {
        const errBody = await response.json();
        // Provider messages may contain email addresses, project IDs and URLs.
        const message = String(errBody?.error?.message ?? '');
        if (/Gmail API has not been used in project|accessNotConfigured|SERVICE_DISABLED/i.test(message))
          detail = 'Gmail API has not been used in project before or is disabled.';
        else if (/insufficient (?:authentication )?(?:scopes|permissions)/i.test(message))
          detail = 'Allow Gmail read-only access and retry.';
        else if (/domainPolicy|admin_policy_enforced|administrator/i.test(message))
          detail = 'Your Google Workspace administrator may restrict access.';
      } catch {}
      throw new MailError(
        response.status === 401
          ? 'Google session expired. Connect Gmail again.'
          : response.status === 403
            ? `Check Gmail API access and read-only consent.${detail ? ' (' + detail + ')' : ''}`
            : response.status === 429
              ? 'Gmail is busy. Retry in a few minutes.'
              : `Could not read Gmail (HTTP ${response.status}${detail ? ': ' + detail : ''}).`,
      );
    }
    const body = await response.json();
    ensureActive();
    return body;
  }
  const query =
    '{' +
    Object.keys(merchants)
      .map((k) => 'from:' + k)
      .join(' ') +
    '} {order delivered invoice purchase replacement warranty return refund exchange receipt} -in:spam -in:trash';
  const result = await get(
    '?maxResults=15&q=' +
      encodeURIComponent(query) +
      (page ? '&pageToken=' + encodeURIComponent(page) : ''),
  );
  const msgs: { id: string }[] = (result.messages ?? []).slice(0, 15);
  const hits: Discovery[] = [];
  let skipped = 0;
  for (const [index, m] of msgs.entries()) {
    ensureActive();
    progress(index + 1, msgs.length);
    if (!/^[a-z0-9_-]+$/i.test(m.id)) {
      skipped++;
      continue;
    }
    const path = '/' + m.id;
    const meta = await get(path + '?format=metadata&fields=id,sizeEstimate');
    if (!meta.sizeEstimate || meta.sizeEstimate > 2000000) {
      skipped++;
      continue;
    }
    const mail = await get(path + '?format=full&fields=id,internalDate,payload');
    try {
      const hit = purchaseFromMail(mail);
      if (hit) hits.push(hit);
      else skipped++;
    } catch {
      skipped++;
    }
  }
  return { hits: hits.reverse(), checked: msgs.length, next: result.nextPageToken ?? '', skipped };
}
