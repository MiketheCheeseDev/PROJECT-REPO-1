import { isAgentPhase } from './debate/machine';
import { addUserMessage, newDebate, runAgentStep, type Ask } from './debate/run';
import type { Debate, Question, Side } from './debate/types';
import { GeminiError, generateJson, type GeminiErrorKind } from './gemini';
import { saveFinished, summaries } from './history.svelte';
import { settings } from './settings.svelte';
import { defaultStorage, readJson, removeKey, writeJson } from './storage';

export type Status =
  | { kind: 'idle' }
  | { kind: 'thinking' }
  | { kind: 'cooldown'; secondsLeft: number }
  | { kind: 'error'; error: GeminiErrorKind };

export const CURRENT_KEY = 'verdict.current';

export const session: { debate: Debate | null; status: Status } = $state({ debate: null, status: { kind: 'idle' } });

const geminiAsk: Ask = (p, validate) => generateJson({ apiKey: settings.apiKey, model: settings.model }, p, validate);

let storage: Storage | null = null;
let ask: Ask = geminiAsk;
let now: () => Date = () => new Date();
let running: Promise<void> | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function isDebate(v: unknown): v is Debate {
  if (typeof v !== 'object' || v === null) return false;
  const d = v as Partial<Debate>;
  return typeof d.id === 'string' && typeof d.question?.text === 'string' && typeof d.phase === 'string' && Array.isArray(d.turns);
}

function persist(): void {
  if (session.debate) writeJson(CURRENT_KEY, $state.snapshot(session.debate), storage);
  else removeKey(CURRENT_KEY, storage);
}

/**
 * One agent step, with one automatic retry for a rate limit (after a countdown) or a bad answer.
 * Returns false to stop the run. If the debate was replaced or cleared meanwhile, it returns true
 * so the run carries on with whatever debate is current now.
 */
async function step(): Promise<boolean> {
  let retried = false;
  for (;;) {
    const d = session.debate;
    if (!d) return false;
    session.status = { kind: 'thinking' };
    try {
      const ctx = { question: d.question, side: d.side, now: now(), history: summaries(d.question.text) };
      const next = await runAgentStep(d, ctx, ask);
      if (session.debate?.id !== d.id) return true;
      session.debate = next;
      persist();
      return true;
    } catch (err) {
      const kind: GeminiErrorKind = err instanceof GeminiError ? err.kind : 'bad_response';
      if (!(err instanceof GeminiError)) console.error(err);
      if (session.debate?.id !== d.id) return true;
      if (retried || (kind !== 'rate_limit' && kind !== 'bad_response')) {
        session.status = { kind: 'error', error: kind };
        return false;
      }
      retried = true;
      if (kind === 'rate_limit' && err instanceof GeminiError) {
        for (let s = err.retryAfterSec ?? 20; s > 0; s--) {
          session.status = { kind: 'cooldown', secondsLeft: s };
          await sleep(1000);
          if (session.debate?.id !== d.id) return true;
        }
      }
    }
  }
}

async function loop(): Promise<void> {
  while (session.debate && isAgentPhase(session.debate.phase)) {
    if (!(await step())) return;
  }
  session.status = { kind: 'idle' };
}

/** Runs agent phases until it is the user's turn, the debate is done, or a call fails. One run at a time. */
function drive(): Promise<void> {
  if (running) return running;
  const run: Promise<void> = loop().finally(() => {
    if (running === run) running = null;
  });
  running = run;
  return run;
}

/** Loads an unfinished debate and resumes a call that was pending when the app closed. */
export function initSession(deps: { storage?: Storage | null; ask?: Ask; now?: () => Date } = {}): Promise<void> {
  storage = deps.storage === undefined ? defaultStorage() : deps.storage;
  ask = deps.ask ?? geminiAsk;
  now = deps.now ?? (() => new Date());
  running = null;
  const stored = readJson(CURRENT_KEY, storage);
  session.debate = isDebate(stored) ? stored : null;
  session.status = { kind: 'idle' };
  return drive();
}

/** Starts a new debate, replacing an unfinished one. */
export function startDebate(question: Question, side: Side): Promise<void> {
  session.debate = newDebate(question, side, Math.random, now());
  persist();
  return drive();
}

/** The user's answers or argument for the current round. Throws RangeError out of turn or for an invalid text. */
export function submitUser(text: string): Promise<void> {
  if (!session.debate) throw new RangeError('No debate');
  session.debate = { ...addUserMessage(session.debate, text), draft: '' };
  persist();
  return drive();
}

/** Keeps what the person has typed but not sent, so closing the app does not lose it. */
export function saveDraft(text: string): void {
  if (!session.debate) return;
  session.debate.draft = text;
  persist();
}

export function retry(): Promise<void> {
  return drive();
}

/** Files a finished debate in history and clears it. */
export function finishDebate(): void {
  if (session.debate?.phase === 'done') saveFinished($state.snapshot(session.debate) as Debate);
  session.debate = null;
  session.status = { kind: 'idle' };
  persist();
}
