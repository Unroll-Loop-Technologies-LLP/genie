import { isLinked, googleClientId, withAccount, SyncMessage } from './vault';
import { gmailScope, listPurchases, MailError } from './gmail';

function reason(error: unknown, fallback: string) {
  if (error instanceof MailError || error instanceof SyncMessage) return error.message;
  // Native errors can contain account identifiers or URLs. Show support codes only.
  const code = (error as { code?: unknown })?.code;
  if (typeof code !== 'string' && typeof code !== 'number') return fallback;
  const value = String(code);
  return /^(?:-?\d{1,6}|[A-Z][A-Z_]{1,32})$/.test(value)
    ? `${fallback} (code ${value})`
    : fallback;
}

export async function scanGoogle(
  page: string,
  signal: AbortSignal,
  progress: (i: number, n: number) => void,
) {
  // Native Google calls can't be interrupted. Check again before each subsequent action.
  const ensureActive = () => {
    if (signal.aborted) throw new MailError('Scan stopped.');
  };
  ensureActive();
  if (!(await isLinked())) throw new MailError('First sign in with Google in Privacy & backup.');
  ensureActive();
  const { GoogleSignin } =
    require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
  let webClientId: string;
  try {
    webClientId = await googleClientId();
  } catch (error) {
    throw new MailError(reason(error, 'Could not load Google configuration from the backend.'));
  }
  ensureActive();
  GoogleSignin.configure({ webClientId });

  let session;
  try {
    session = await GoogleSignin.signInSilently();
  } catch (error) {
    throw new MailError(reason(error, 'Google session check failed. Sign in again from Privacy & backup.'));
  }
  ensureActive();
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

  ensureActive();
  let tokens;
  try {
    tokens = await GoogleSignin.getTokens();
  } catch (error) {
    throw new MailError(reason(error, 'Could not retrieve Google access token.'));
  }
  ensureActive();
  const { idToken, accessToken } = tokens;
  if (!idToken || !accessToken) throw new MailError('Sign in to Google again.');

  // The device-account link must still agree with the selected Google account.
  try {
    await withAccount(async ({ call }) => {
      ensureActive();
      await call('account.link', { idToken });
    });
  } catch (error) {
    throw new MailError(reason(error, 'Could not verify Google account link with the Genie backend.'));
  }

  ensureActive();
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
