// Standalone Microsoft Graph (Outlook) read-only purchase message adapter.
// Least-privilege scope: Mail.Read (never Mail.ReadWrite or Mail.Send).

export const outlookScope = 'Mail.Read';
const GRAPH_API = 'https://graph.microsoft.com/v1.0/me/messages';

const SUPPORTED_DOMAINS = [
  'amazon.in',
  'flipkart.com',
  'myntra.com',
  'ajio.com',
  'blinkit.com',
  'zepto.com',
  'zeptonow.com',
  'swiggy.in',
  'bigbasket.com',
  'croma.com',
];

export type OutlookPurchaseMessage = {
  id: string;
  merchant: string;
  subject: string;
  date: string;
  text: string;
};

export class OutlookError extends Error {}

function stripHtml(html: string): string {
  return html
    .slice(0, 600_000)
    .replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<(?:br|\/(?:p|div|tr|li|h\d))\b[^>]*>/gi, '\n')
    .replace(/<[^>]{0,2000}>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function listOutlookPurchases(
  accessToken: string,
  signal: AbortSignal,
  top = 15,
  request = fetch,
): Promise<OutlookPurchaseMessage[]> {
  const params = new URLSearchParams({
    $top: String(Math.min(25, Math.max(1, top))),
    $select: 'id,subject,from,receivedDateTime,body',
    $orderby: 'receivedDateTime desc',
    $search: '"order OR delivered OR invoice OR receipt OR warranty"',
  });

  let res: Response;
  try {
    res = await request(`${GRAPH_API}?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ConsistencyLevel: 'eventual',
      },
      redirect: 'error',
      signal,
    });
  } catch {
    throw new OutlookError('Could not reach Outlook. Check your connection and retry.');
  }

  if (!res.ok) {
    throw new OutlookError(
      res.status === 401
        ? 'Outlook session expired. Connect Outlook again.'
        : res.status === 403
          ? 'Outlook Mail.Read permission is required.'
          : `Could not read Outlook (HTTP ${res.status}).`,
    );
  }

  const data: any = await res.json();
  const rows: any[] = Array.isArray(data?.value) ? data.value : [];
  const out: OutlookPurchaseMessage[] = [];

  for (const row of rows) {
    const email = String(row?.from?.emailAddress?.address ?? '').toLowerCase();
    const domain = email.split('@')[1] ?? '';
    const match = SUPPORTED_DOMAINS.find((d) => domain === d || domain.endsWith('.' + d));
    const subject = String(row?.subject ?? '');
    if (
      !match ||
      !/order|delivered|invoice|purchase|receipt|warranty|return|refund|replacement/i.test(subject) ||
      /cancelled|canceled|offer|cashback|newsletter/i.test(subject)
    ) {
      continue;
    }
    const contentType = String(row?.body?.contentType ?? '').toLowerCase();
    const rawBody = String(row?.body?.content ?? '');
    const text = contentType === 'html' ? stripHtml(rawBody) : rawBody.trim();
    out.push({
      id: String(row.id ?? ''),
      merchant: match.split('.')[0].replace(/^./, (c) => c.toUpperCase()),
      subject,
      date: String(row?.receivedDateTime ?? '').slice(0, 10),
      text,
    });
  }
  return out;
}
