import { isLinked, googleClientId, withAccount, SyncMessage } from './vault';
import { gmailScope, listPurchases, MailError } from './gmail';

function reason(error: unknown, fallback: string) {
  if (error instanceof MailError || error instanceof SyncMessage) return error.message;
  const code = (error as { code?: string | number })?.code;
  const msg = (error as { message?: string })?.message;
  if (code !== undefined && String(code)) {
    return `${fallback} (code ${String(code)}${msg ? ': ' + msg.slice(0, 120) : ''})`;
  }
  return msg ? `${fallback} (${msg.slice(0, 140)})` : fallback;
}

export async function scanGoogle(
  page: string,
  signal: AbortSignal,
  progress: (i: number, n: number) => void,
) {
  if (!(await isLinked())) throw new MailError('First sign in with Google in Privacy & backup.');
  const { GoogleSignin } =
    require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
  let webClientId: string;
  try {
    webClientId = await googleClientId();
  } catch (error) {
    throw new MailError(reason(error, 'Could not load Google configuration from the backend.'));
  }
  GoogleSignin.configure({ webClientId });

  let session;
  try {
    session = await GoogleSignin.signInSilently();
  } catch (error) {
    throw new MailError(reason(error, 'Google session check failed. Sign in again from Privacy & backup.'));
  }
  if (session.type !== 'success') {
    throw new MailError('Sign in to Google again from Privacy & backup.');
  }

  const existingScopes = Array.isArray(session.data?.scopes) ? session.data.scopes : [];
  if (!existingScopes.includes(gmailScope)) {
    let grant;
    try {
      grant = await GoogleSignin.addScopes({ scopes: [gmailScope] });
    } catch (error) {
      throw new MailError(reason(error, 'Could not request Gmail read-only permission.'));
    }
    const grantedScopes = Array.isArray(grant?.data?.scopes) ? grant.data.scopes : [];
    if (grant?.type !== 'success' || !grantedScopes.includes(gmailScope)) {
      throw new MailError('Gmail permission was not granted.');
    }
  }

  if (signal.aborted) throw Error();
  let tokens;
  try {
    tokens = await GoogleSignin.getTokens();
  } catch (error) {
    throw new MailError(reason(error, 'Could not retrieve Google access token.'));
  }
  const { idToken, accessToken } = tokens;
  if (!idToken || !accessToken) throw new MailError('Sign in to Google again.');

  // The device-account link must still agree with the selected Google account.
  try {
    await withAccount(async ({ call }) => {
      await call('account.link', { idToken });
    });
  } catch (error) {
    throw new MailError(reason(error, 'Could not verify Google account link with the Genie backend.'));
  }

  if (signal.aborted) throw Error();
  try {
    return await listPurchases(accessToken, page, signal, progress);
  } catch (error) {
    if (error instanceof MailError && error.message.includes('expired')) {
      await GoogleSignin.clearCachedAccessToken(accessToken).catch(() => {});
    }
    throw error instanceof MailError
      ? error
      : new MailError(reason(error, 'Could not reach Gmail. Check internet connection and retry.'));
  }
}
