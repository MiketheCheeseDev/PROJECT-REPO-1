import { describe, expect, it } from 'vitest';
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

  it('recognises a bad key', async () => {
    const invalid = { error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } };
    expect((await failure(respond(400, invalid) as unknown as typeof fetch)).kind).toBe('bad_key');
    expect((await failure(respond(403, { error: {} }) as unknown as typeof fetch)).kind).toBe('bad_key');
  });

  it('treats server errors, failed requests and timeouts as network errors', async () => {
    expect((await failure(respond(500, 'oops') as unknown as typeof fetch)).kind).toBe('network');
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
