import { CalendarError, type CalendarEventItem } from './calendarEvents';

export async function scanCalendar(_signal: AbortSignal): Promise<CalendarEventItem[]> {
  throw new CalendarError('Google Calendar sync is available on Android.');
}
