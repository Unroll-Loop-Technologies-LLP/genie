// Standalone Google Calendar read-only adapter & event classifier.
// Uses read-only scope: https://www.googleapis.com/auth/calendar.events.readonly
// Evaluate narrower scope https://www.googleapis.com/auth/calendar.events.owned.readonly before production review.

export const calendarEventsScope = 'https://www.googleapis.com/auth/calendar.events.readonly';
const CALENDAR_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export type OccasionTag = 'Wedding' | 'Trip' | 'Work' | 'Party' | 'Casual';

export type CalendarEventItem = {
  id: string;
  title: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate?: string;
  location?: string;
  occasion: OccasionTag;
  isTrip: boolean;
};

export class CalendarError extends Error {}

export function classifyEvent(title: string, location = ''): { occasion: OccasionTag; isTrip: boolean } {
  const text = `${title} ${location}`.toLowerCase();
  if (/\b(?:flight|trip|vacation|holiday|travel|hotel|check-in|goa|airport|train|resort)\b/.test(text)) {
    return { occasion: 'Trip', isTrip: true };
  }
  if (/\b(?:wedding|reception|sangeet|mehendi|haldi|shaadi|engagement|bride|groom)\b/.test(text)) {
    return { occasion: 'Wedding', isTrip: false };
  }
  if (/\b(?:party|birthday|dinner|brunch|concert|festival|diwali|celebration)\b/.test(text)) {
    return { occasion: 'Party', isTrip: false };
  }
  if (/\b(?:meeting|conference|summit|interview|office|client|presentation|workshop)\b/.test(text)) {
    return { occasion: 'Work', isTrip: false };
  }
  return { occasion: 'Casual', isTrip: false };
}

export async function listUpcomingCalendarEvents(
  accessToken: string,
  signal: AbortSignal,
  maxResults = 15,
  nowIso = new Date().toISOString(),
  request = fetch,
): Promise<CalendarEventItem[]> {
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: nowIso,
    maxResults: String(Math.min(50, Math.max(1, maxResults))),
    fields: 'items(id,summary,location,start,end)',
  });

  let res: Response;
  try {
    res = await request(`${CALENDAR_API}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      redirect: 'error',
      signal,
    });
  } catch {
    throw new CalendarError('Could not reach Google Calendar. Check your connection.');
  }

  if (!res.ok) {
    throw new CalendarError(
      res.status === 401
        ? 'Google session expired. Connect Calendar again.'
        : res.status === 403
          ? 'Calendar read-only permission is required.'
          : `Could not read Google Calendar (HTTP ${res.status}).`,
    );
  }

  const data: any = await res.json();
  const rows: any[] = Array.isArray(data?.items) ? data.items : [];
  const out: CalendarEventItem[] = [];

  for (const row of rows) {
    const startRaw: string = row?.start?.date ?? row?.start?.dateTime ?? '';
    const startDate = startRaw.slice(0, 10);
    if (!startDate || !row?.summary) continue;
    const endRaw: string = row?.end?.date ?? row?.end?.dateTime ?? '';
    const title = String(row.summary).trim();
    const location = row?.location ? String(row.location).trim() : undefined;
    const { occasion, isTrip } = classifyEvent(title, location ?? '');
    out.push({
      id: String(row.id ?? `${startDate}-${out.length}`),
      title,
      startDate,
      endDate: endRaw ? endRaw.slice(0, 10) : undefined,
      location,
      occasion,
      isTrip,
    });
  }
  return out;
}
