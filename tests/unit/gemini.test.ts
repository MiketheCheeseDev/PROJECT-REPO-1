import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiError, generateJson } from '../../src/lib/gemini';
import type { Prompt } from '../../src/lib/debate/prompts';
import { parseText } from '../../src/lib/debate/validate';

const prompt: Prompt = { task: 'reply', system: 'TASK: reply\nrules', user: 'the debate', schema: { type: 'OBJECT' } };
const ok = (payload: unknown) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] });
const respond = (status: number, body: unknown) => async () =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

async function failure(fetchImpl: typeof fetch, timeoutMs?: number): Promise<GeminiError> {
  try {
    await generateJson({ apiKey: 'test-key', model: 'm1', fetchImpl, timeoutMs }, prompt, parseText);
  } catch (err) {
    if (err instanceof GeminiError) return err;
    throw err;
  }
  throw new Error('expected a GeminiError');
}

afterEach(() => vi.useRealTimers());

describe('generateJson', () => {
  it('posts the prompt with the key header and the schema', async () => {
    const calls: [string, RequestInit][] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      return new Response(JSON.stringify(ok({ text: 'hi' })), { status: 200 });
    }) as unknown as typeof fetch;
    const out = await generateJson({ apiKey: 'test-key', model: 'm1', fetchImpl }, prompt, parseText);
    expect(out).toEqual({ text: 'hi' });
    expect(calls[0][0]).toBe('https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent');
    expect(new Headers(calls[0][1].headers).get('x-goog-api-key')).toBe('test-key');
    const body = JSON.parse(calls[0][1].body as string);
    expect(body.systemInstruction.parts[0].text).toBe(prompt.system);
    expect(body.contents[0].parts[0].text).toBe(prompt.user);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.responseSchema).toEqual(prompt.schema);
  });

  it('reads the retry delay of a rate limit', async () => {
    const body = {
      error: { code: 429, details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '17s' }] },
    };
    const err = await failure(respond(429, body) as unknown as typeof fetch);
    expect(err.kind).toBe('rate_limit');
    expect(err.retryAfterSec).toBe(17);
  });

  it('waits 20 seconds when a rate limit names no delay', async () => {
    const err = await failure(respond(429, { error: { code: 429 } }) as unknown as typeof fetch);
    expect(err.retryAfterSec).toBe(20);
  });

  it('treats a used-up daily quota as its own error, not a 20-hour wait', async () => {
    const daily = {
      error: {
        code: 429,
        message: 'You exceeded your current quota.',
        details: [
          { '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] },
          { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '72720s' },
        ],
      },
    };
    expect((await failure(respond(429, daily) as unknown as typeof fetch)).kind).toBe('quota');
  });

  it('recognises a bad key', async () => {
    const invalid = { error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } };
    expect((await failure(respond(400, invalid) as unknown as typeof fetch)).kind).toBe('bad_key');
    expect((await failure(respond(403, { error: {} }) as unknown as typeof fetch)).kind).toBe('bad_key');
  });

  it('treats an overloaded or failing Gemini as busy and waits 20 seconds', async () => {
    const overloaded = { error: { code: 503, message: 'This model is currently experiencing high demand.', status: 'UNAVAILABLE' } };
    const err = await failure(respond(503, overloaded) as unknown as typeof fetch);
    expect(err.kind).toBe('rate_limit');
    expect(err.retryAfterSec).toBe(20);
    expect((await failure(respond(500, 'oops') as unknown as typeof fetch)).kind).toBe('rate_limit');
  });

  it('waits up to 60 seconds for a slow answer (real calls took up to 26 s)', async () => {
    vi.useFakeTimers();
    const slow = ((_: string, init: RequestInit) =>
      new Promise((resolve, reject) => {
        // Like a real fetch: an abort rejects it.
        init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        setTimeout(() => resolve(new Response(JSON.stringify(ok({ text: 'late but fine' })), { status: 200 })), 45_000);
      })) as unknown as typeof fetch;
    const answer = generateJson({ apiKey: 'test-key', model: 'm1', fetchImpl: slow }, prompt, parseText);
    const settled = answer.then(
      (v) => v,
      (e: unknown) => e,
    );
    await vi.advanceTimersByTimeAsync(45_000);
    expect(await settled).toEqual({ text: 'late but fine' });
  });

  it('treats failed requests and timeouts as network errors', async () => {
    const rejecting = (async () => {
      throw new TypeError('offline');
    }) as unknown as typeof fetch;
    expect((await failure(rejecting)).kind).toBe('network');
    const hanging = ((_: string, init: RequestInit) =>
      new Promise((_resolve, reject) =>
        init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
      )) as unknown as typeof fetch;
    expect((await failure(hanging, 10)).kind).toBe('network');
  });

  it('rejects answers that are not the expected JSON', async () => {
    const notJson = { candidates: [{ content: { parts: [{ text: 'not json' }] } }] };
    expect((await failure(respond(200, notJson) as unknown as typeof fetch)).kind).toBe('bad_response');
    expect((await failure(respond(200, ok({ text: '' })) as unknown as typeof fetch)).kind).toBe('bad_response');
    expect((await failure(respond(200, { candidates: [] }) as unknown as typeof fetch)).kind).toBe('bad_response');
  });
});
