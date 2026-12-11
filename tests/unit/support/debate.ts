import { JUDGES } from '../../../src/lib/debate/judges';
import type { Prompt, PromptContext, PromptTask } from '../../../src/lib/debate/prompts';
import type { Ask } from '../../../src/lib/debate/run';
import { GYM } from '../../../src/lib/settings.svelte';
import { votes } from './votes';

export const NOW = new Date(2026, 11, 11, 17, 5); // Friday, 17:05 local time

export const ctx = (over: Partial<PromptContext> = {}): PromptContext => ({
  question: GYM,
  side: 'no',
  now: NOW,
  history: [],
  ...over,
});

export type Payloads = Partial<Record<PromptTask, (n: number, p: Prompt) => unknown>>;

export const defaultPayloads: Required<Payloads> = {
  questions: () => ({ questions: ['How did you sleep?', 'Anything sore?'] }),
  stance: () => ({ stance: 'mixed', reason: 'Rest is fine, but you skipped Tuesday too.' }),
  reply: (n) => ({ text: `Agent reply ${n}.` }),
  opening: () => ({ text: 'Agent opening.' }),
  judges: () => ({ votes: votes(7, 4) }),
};

/** A fake Gemini: answers by task, runs the real validator, records every prompt. */
export function scriptedAsk(payloads: Payloads = {}) {
  const prompts: Prompt[] = [];
  const counts: Record<string, number> = {};
  const all = { ...defaultPayloads, ...payloads };
  const ask: Ask = async (p, validate) => {
    prompts.push(p);
    counts[p.task] = (counts[p.task] ?? 0) + 1;
    const value = validate(all[p.task](counts[p.task], p));
    if (value === null) throw new Error(`invalid payload for ${p.task}`);
    return value;
  };
  return { ask, prompts, tasks: () => prompts.map((p) => p.task) };
}

export { JUDGES };
