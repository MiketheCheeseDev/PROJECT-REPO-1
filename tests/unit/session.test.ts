import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GeminiError, type GeminiErrorKind } from '../../src/lib/gemini';
import { history, initHistory } from '../../src/lib/history.svelte';
import { newDebate, type Ask } from '../../src/lib/debate/run';
import { finishDebate, initSession, retry, saveDraft, session, startDebate, submitUser } from '../../src/lib/session.svelte';
import { GYM } from '../../src/lib/settings.svelte';
import { NOW, scriptedAsk } from './support/debate';
import { memoryStorage } from './support/storage';

/** Fails the first `times` calls with `kind`, then answers like the scripted fake. */
function failing(kind: GeminiErrorKind, times: number, retryAfterSec?: number) {
  const fake = scriptedAsk();
  let calls = 0;
  const ask: Ask = async (p, validate) => {
    calls++;
    if (calls <= times) throw new GeminiError(kind, kind, retryAfterSec);
    return fake.ask(p, validate);
  };
  return { ask, calls: () => calls, fake };
}

const current = (store: Storage) => JSON.parse(store.getItem('verdict.current') ?? 'null');

describe('session', () => {
  let store: Storage;
  beforeEach(() => {
    store = memoryStorage();
    initHistory(store);
  });
  afterEach(() => vi.useRealTimers());

  it('a rate limit counts down, retries once by itself, then offers retry', async () => {
    vi.useFakeTimers();
    const f = failing('rate_limit', 2, 3);
    await initSession({ storage: store, ask: f.ask, now: () => NOW });
    const started = startDebate(GYM, 'no');
    await vi.advanceTimersByTimeAsync(0);
    expect(session.status).toEqual({ kind: 'cooldown', secondsLeft: 3 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(session.status).toEqual({ kind: 'cooldown', secondsLeft: 2 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(session.status).toEqual({ kind: 'cooldown', secondsLeft: 1 });
    await vi.advanceTimersByTimeAsync(1000);
    await started;
    expect(session.status).toEqual({ kind: 'error', error: 'rate_limit' });
    expect(f.calls()).toBe(2);
    await retry();
    expect(session.status).toEqual({ kind: 'idle' });
    expect(session.debate?.phase).toBe('answers');
  });

  it('a debate started while an earlier call is still out runs on instead of freezing', async () => {
    const fake = scriptedAsk();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let calls = 0;
    const ask: Ask = async (p, validate) => {
      calls++;
      if (calls === 1) await gate;
      return fake.ask(p, validate);
    };
    await initSession({ storage: store, ask, now: () => NOW });
    const first = startDebate(GYM, 'yes');
    const second = startDebate(GYM, 'no');
    release();
    await Promise.all([first, second]);
    expect(session.debate?.side).toBe('no');
    expect(session.debate?.phase).toBe('answers');
    expect(session.status).toEqual({ kind: 'idle' });
  });

  it('keeps text typed but not sent across a reload, and clears it once sent', async () => {
    const fake = scriptedAsk();
    await initSession({ storage: store, ask: fake.ask, now: () => NOW });
    await startDebate(GYM, 'no');
    saveDraft('Badly, 5 ho');
    expect(current(store).draft).toBe('Badly, 5 ho');
    await initSession({ storage: store, ask: fake.ask, now: () => NOW });
    expect(session.debate?.draft).toBe('Badly, 5 ho');
    await submitUser('Badly, 5 hours.');
    expect(session.debate?.draft ?? '').toBe('');
    expect(current(store).draft ?? '').toBe('');
  });

  it('retries a bad answer once by itself', async () => {
    const f = failing('bad_response', 1);
    await initSession({ storage: store, ask: f.ask, now: () => NOW });
    await startDebate(GYM, 'no');
    expect(f.calls()).toBe(2);
    expect(session.status).toEqual({ kind: 'idle' });
    expect(session.debate?.phase).toBe('answers');
  });

  it('does not wait or retry when the daily quota is used up', async () => {
    const f = failing('quota', 1);
    await initSession({ storage: store, ask: f.ask, now: () => NOW });
    await startDebate(GYM, 'no');
    expect(f.calls()).toBe(1);
    expect(session.status).toEqual({ kind: 'error', error: 'quota' });
  });

  it('does not retry a bad key', async () => {
    const f = failing('bad_key', 1);
    await initSession({ storage: store, ask: f.ask, now: () => NOW });
    await startDebate(GYM, 'no');
    expect(f.calls()).toBe(1);
    expect(session.status).toEqual({ kind: 'error', error: 'bad_key' });
  });

  it('saves the debate after every step', async () => {
    await initSession({ storage: store, ask: scriptedAsk().ask, now: () => NOW });
    await startDebate(GYM, 'no');
    expect(current(store).phase).toBe('answers');
    await submitUser('Badly, 5 hours.');
    expect(current(store).phase).toBe('r1-user');
    expect(current(store).facts).toBe('Badly, 5 hours.');
  });

  it('runs a pending call again after a reload', async () => {
    const waiting = { ...newDebate(GYM, 'no', Math.random, NOW), agentQuestions: ['How did you sleep?'], facts: 'Badly.', phase: 'stance' };
    store.setItem('verdict.current', JSON.stringify(waiting));
    const fake = scriptedAsk();
    await initSession({ storage: store, ask: fake.ask, now: () => NOW });
    expect(fake.tasks()).toEqual(['stance']);
    expect(session.debate?.phase).toBe('r1-user');
  });

  it('stops after the judges and files the debate in history', async () => {
    const fake = scriptedAsk();
    await initSession({ storage: store, ask: fake.ask, now: () => NOW });
    await startDebate(GYM, 'no');
    for (const text of ['Badly.', 'Tired.', 'Still tired.', 'Fine, a short one.']) await submitUser(text);
    expect(session.debate?.phase).toBe('done');
    expect(fake.tasks()).toHaveLength(6);
    finishDebate();
    expect(session.debate).toBeNull();
    expect(history.entries).toHaveLength(1);
    expect(store.getItem('verdict.current')).toBeNull();
  });
});
