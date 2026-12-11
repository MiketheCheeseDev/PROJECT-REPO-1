import type { Prompt } from './debate/prompts';

/**
 * rate_limit: Gemini is busy (a 429 rate limit, or a 5xx such as 503 "high demand"); the app waits and retries.
 * quota: the free daily limit for this model is used up; waiting minutes does not help.
 */
export type GeminiErrorKind = 'rate_limit' | 'quota' | 'bad_key' | 'network' | 'bad_response';

export class GeminiError extends Error {
  override name = 'GeminiError';
  constructor(
    public kind: GeminiErrorKind,
    message: string,
    public retryAfterSec?: number,
  ) {
    super(message);
  }
}

export interface GeminiConfig {
  apiKey: string;
  model: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_RETRY_SEC = 20;
/** A rate limit that asks for a longer wait than this is a used-up quota, not a busy minute. */
const MAX_WAIT_SEC = 300;

function retryDelaySec(body: string): number {
  const match = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body);
  return match ? Math.ceil(Number(match[1])) : DEFAULT_RETRY_SEC;
}

function errorFor(status: number, body: string): GeminiError {
  if (status === 429) {
    const wait = retryDelaySec(body);
    if (/PerDay/.test(body) || wait > MAX_WAIT_SEC) return new GeminiError('quota', 'Daily quota used up', wait);
    return new GeminiError('rate_limit', 'Rate limit reached', wait);
  }
  if (status === 401 || status === 403 || body.includes('API_KEY_INVALID')) {
    return new GeminiError('bad_key', `The API key was refused (HTTP ${status})`);
  }
  if (status >= 500) return new GeminiError('rate_limit', `Gemini is busy (HTTP ${status})`, retryDelaySec(body));
  return new GeminiError('bad_response', `Gemini refused the request (HTTP ${status})`);
}

/** Sends one prompt and returns its JSON answer, checked by `validate`. Throws GeminiError. */
export async function generateJson<T>(
  config: GeminiConfig,
  prompt: Prompt,
  validate: (raw: unknown) => T | null,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs ?? 60_000);
  const request: RequestInit = {
    method: 'POST',
    signal: controller.signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': config.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt.system }] },
      contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: prompt.schema },
    }),
  };
  let res: Response;
  let body: string;
  try {
    const doFetch = config.fetchImpl ?? fetch;
    res = await doFetch(`${ENDPOINT}/${encodeURIComponent(config.model)}:generateContent`, request);
    body = await res.text();
  } catch (err) {
    throw new GeminiError('network', err instanceof Error ? err.message : 'Request failed');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) throw errorFor(res.status, body);
  let parsed: T | null = null;
  try {
    const envelope = JSON.parse(body) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = envelope.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    parsed = validate(JSON.parse(text));
  } catch {
    parsed = null;
  }
  if (parsed === null) throw new GeminiError('bad_response', 'Gemini answered in an unexpected form');
  return parsed;
}
