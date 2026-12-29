import type { MailPage } from './gmail';
export async function scanGoogle(
  _page: string,
  _signal: AbortSignal,
  _progress: (i: number, n: number) => void,
): Promise<MailPage> {
  throw Error('Android only');
}
