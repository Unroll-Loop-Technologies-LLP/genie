import { requireOptionalNativeModule } from 'expo';
import type { CryptoModule } from './vault';

export const bridge = requireOptionalNativeModule<CryptoModule>('GenieVault');
export const forgetBridgeKeys: (() => Promise<void>) | undefined = undefined;
export const serialise = <T>(fn: () => Promise<T>) => fn();
export function endpoint(origin?: string) {
  if (!origin) return;
  if (/^https:\/\/[a-z0-9.-]+$/i.test(origin) || /^https:\/\/127\.0\.0\.1:\d{1,5}$/.test(origin))
    return origin + '/api/';
}
