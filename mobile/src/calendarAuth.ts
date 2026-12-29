import { isLinked, googleClientId, withAccount, SyncMessage } from './vault';
import {
  calendarEventsScope,
  CalendarError,
  listUpcomingCalendarEvents,
} from './calendarEvents';

function fail(error: unknown, fallback: string): CalendarError {
  if (error instanceof CalendarError || error instanceof SyncMessage) {
    return error instanceof CalendarError ? error : new CalendarError(error.message);
  }
  const code = (error as { code?: string | number })?.code;
  const tag = code !== undefined && /^(?:\d{1,5}|[A-Z0-9_]{2,32})$/.test(String(code)) ? String(code) : '';
  return new CalendarError(tag ? `${fallback} (code ${tag})` : fallback);
}

export async function scanCalendar(signal: AbortSignal) {
  if (signal.aborted) throw new CalendarError('Scan stopped.');
  if (!(await isLinked())) throw new CalendarError('First sign in with Google in Privacy & backup.');
  if (signal.aborted) throw new CalendarError('Scan stopped.');

  const { GoogleSignin } =
    require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');

  let webClientId: string;
  try {
    webClientId = await googleClientId();
  } catch (error) {
    throw fail(error, 'Could not load Google configuration.');
  }
  if (signal.aborted) throw new CalendarError('Scan stopped.');
  GoogleSignin.configure({ webClientId });

  let session;
  try {
    session = await GoogleSignin.signInSilently();
  } catch (error) {
    throw fail(error, 'Sign in to Google again from Privacy & backup.');
  }
  if (session.type !== 'success') {
    throw new CalendarError('Sign in to Google again from Privacy & backup.');
  }
  if (signal.aborted) throw new CalendarError('Scan stopped.');

  const existing = Array.isArray(session.data?.scopes) ? session.data.scopes : [];
  if (!existing.includes(calendarEventsScope)) {
    let grant;
    try {
      grant = await GoogleSignin.addScopes({ scopes: [calendarEventsScope] });
    } catch (error) {
      throw fail(error, 'Could not request Google Calendar read-only permission.');
    }
    const granted = Array.isArray(grant?.data?.scopes) ? grant.data.scopes : [];
    if (grant?.type !== 'success' || !granted.includes(calendarEventsScope)) {
      throw new CalendarError('Calendar permission was not granted.');
    }
  }
  if (signal.aborted) throw new CalendarError('Scan stopped.');

  let tokens;
  try {
    tokens = await GoogleSignin.getTokens();
  } catch (error) {
    throw fail(error, 'Could not retrieve Google access token.');
  }
  if (!tokens.idToken || !tokens.accessToken) {
    throw new CalendarError('Sign in to Google again from Privacy & backup.');
  }
  if (signal.aborted) throw new CalendarError('Scan stopped.');

  try {
    await withAccount(async ({ call }) => {
      await call('account.link', { idToken: tokens.idToken });
    });
  } catch (error) {
    throw fail(error, 'Could not verify Google account link.');
  }
  if (signal.aborted) throw new CalendarError('Scan stopped.');

  try {
    return await listUpcomingCalendarEvents(tokens.accessToken, signal, 15);
  } catch (error) {
    if (error instanceof CalendarError && error.message.includes('expired')) {
      await GoogleSignin.clearCachedAccessToken(tokens.accessToken).catch(() => {});
    }
    throw fail(error, 'Could not read Google Calendar. Check permissions and retry.');
  }
}
