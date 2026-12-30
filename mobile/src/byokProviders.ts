// Standalone BYOK (Bring Your Own Key) provider adapter module.
// Aligned with docs/product/PRICING.md:
// - Never logs or persists raw API keys
// - Never silently falls back to another provider or paid Genie endpoint
// - Returns ONLY a bounded search term; model output never executes writes.

export type ByokProviderId = 'openai' | 'anthropic' | 'gemini';

export type ByokConfig = {
  provider: ByokProviderId;
  model: string;
  apiKey: string;
};

export type ByokResult = {
  provider: ByokProviderId;
  model: string;
  term: string;
};

export class ByokError extends Error {}

export const DEFAULT_BYOK_MODELS: Record<ByokProviderId, string> = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  gemini: 'gemini-2.0-flash',
};

const SYSTEM_PROMPT =
  'Extract only the 1-3 word inventory search term from the user question. Respond with plain text only, no punctuation or explanation.';

export function validateByokKey(provider: ByokProviderId, rawKey: string): boolean {
  const key = rawKey.trim();
  if (key.length < 16 || /\s/.test(key)) return false;
  if (provider === 'openai') return key.startsWith('sk-');
  if (provider === 'anthropic') return key.startsWith('sk-ant-');
  if (provider === 'gemini') return key.startsWith('AIza') || key.length >= 20;
  return false;
}

function cleanTerm(raw: string): string {
  return raw
    .replace(/[\r\n"'.`!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export async function interpretWithByok(
  config: ByokConfig,
  question: string,
  signal?: AbortSignal,
  request = fetch,
): Promise<ByokResult> {
  const q = question.trim().slice(0, 480);
  if (!q) throw new ByokError('Enter a question first.');
  const key = config.apiKey.trim();
  if (!validateByokKey(config.provider, key)) {
    throw new ByokError(`Invalid ${config.provider} API key format. No request was sent.`);
  }
  const model = (config.model || DEFAULT_BYOK_MODELS[config.provider]).trim();

  let url = '';
  let headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let body = '';

  if (config.provider === 'openai') {
    url = 'https://api.openai.com/v1/chat/completions';
    headers.Authorization = `Bearer ${key}`;
    body = JSON.stringify({
      model,
      max_tokens: 24,
      temperature: 0,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: q },
      ],
    });
  } else if (config.provider === 'anthropic') {
    url = 'https://api.anthropic.com/v1/messages';
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
    body = JSON.stringify({
      model,
      max_tokens: 24,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: q }],
    });
  } else {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    headers['x-goog-api-key'] = key;
    body = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: q }] }],
      generationConfig: { maxOutputTokens: 24, temperature: 0 },
    });
  }

  let res: Response;
  const controller = !signal ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), 15_000) : undefined;
  try {
    res = await request(url, {
      method: 'POST',
      headers,
      body,
      redirect: 'error',
      signal: signal ?? controller?.signal,
    });
  } catch {
    throw new ByokError(`Could not reach ${config.provider}. Use manual search instead.`);
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (!res.ok) {
    throw new ByokError(
      res.status === 401 || res.status === 403
        ? `Your ${config.provider} key was rejected (HTTP ${res.status}). No Genie credit was charged.`
        : `${config.provider} returned HTTP ${res.status}. No fallback provider was called.`,
    );
  }

  const data: any = await res.json();
  let raw = '';
  if (config.provider === 'openai') raw = data?.choices?.[0]?.message?.content ?? '';
  else if (config.provider === 'anthropic') raw = data?.content?.[0]?.text ?? '';
  else raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  const term = cleanTerm(String(raw));
  if (!term) throw new ByokError(`${config.provider} returned an empty search term.`);

  return { provider: config.provider, model, term };
}
