import { expect, it } from 'vitest';
import { isAgentPhase, nextPhase, roundOf } from '../../src/lib/debate/machine';
import { newDebate } from '../../src/lib/debate/run';
import type { Debate, Phase } from '../../src/lib/debate/types';
import { GYM } from '../../src/lib/settings.svelte';

function walk(agentQuestions: string[]): Phase[] {
  let d: Debate = { ...newDebate(GYM, 'no'), agentQuestions };
  const seen: Phase[] = [d.phase];
  while (d.phase !== 'done') {
    d = { ...d, phase: nextPhase(d) };
    seen.push(d.phase);
  }
  return seen;
}

it('runs the phases in the agreed order', () => {
  expect(walk(['How did you sleep?'])).toEqual([
    'questions', 'answers', 'stance', 'r1-user', 'r1-agent', 'r2-user', 'r2-agent', 'r3-agent', 'r3-user', 'judging', 'done',
  ]);
});

it('skips the answers when the agent asks nothing', () => {
  expect(walk([]).slice(0, 2)).toEqual(['questions', 'stance']);
});

it('knows which phases are the agent’s', () => {
  const all: Phase[] = ['questions', 'answers', 'stance', 'r1-user', 'r1-agent', 'r2-user', 'r2-agent', 'r3-agent', 'r3-user', 'judging', 'done'];
  expect(all.filter(isAgentPhase)).toEqual(['questions', 'stance', 'r1-agent', 'r2-agent', 'r3-agent', 'judging']);
  expect(roundOf('r2-agent')).toBe(2);
  expect(roundOf('stance')).toBeNull();
});
