import {
  AESEncryptionKey,
  AESKeySize,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
} from 'expo-crypto';
import { z } from 'zod';
import { database, type Data } from './model';

const format = 'genie-recovery-v1';
const context = new TextEncoder().encode(format);
const packet = z.object({ format: z.literal(format), sealed: z.string().min(40) }).strict();
export const maxBackupBytes = 32 * 1024 * 1024;

export async function sealJson(value: unknown, context: Uint8Array, maxBytes: number) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  if (bytes.length > maxBytes) throw Error('Backup too large');
  const key = await AESEncryptionKey.generate(AESKeySize.AES256);
  const encrypted = await aesEncryptAsync(bytes, key, { additionalData: context });
  const sealed = await encrypted.combined('base64');
  const code = await key.encoded('base64');
  return { sealed, code };
}
export async function createBackup(data: Data) {
  const { sealed, code } = await sealJson(data, context, maxBackupBytes * 0.75 - 128);
  return { body: JSON.stringify({ format, sealed }), code };
}
export function parseBackup(text: string) {
  const value = JSON.parse(text);
  if (value?.format === format) return packet.parse(value);
  return database.parse(value);
}
export async function openJson(sealed: string, code: string, context: Uint8Array): Promise<unknown> {
  const value = code.trim();
  if (!/^[a-zA-Z0-9+/]{43}=$/.test(value)) throw Error('Invalid recovery key');
  const key = await AESEncryptionKey.import(value, 'base64');
  const bytes = await aesDecryptAsync(AESSealedData.fromCombined(sealed), key, {
    additionalData: context,
    output: 'bytes',
  });
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function decryptBackup(sealed: string, code: string) {
  return database.parse(await openJson(sealed, code, context));
}
