import { describe, expect, it } from 'vitest';
import { isAgentPhase } from '../../src/lib/debate/machine';
import { addUserMessage, newDebate, runAgentStep } from '../../src/lib/debate/run';
import type { Debate } from '../../src/lib/debate/types';
import { GYM } from '../../src/lib/settings.svelte';
import { NOW, ctx, scriptedAsk, type Payloads } from './support/debate';

async function play(payloads: Payloads = {}) {
  const fake = scriptedAsk(payloads);
  let d: Debate = newDebate(GYM, 'no', () => 0.3, NOW);
  let n = 0;
  while (d.phase !== 'done') {
    d = isAgentPhase(d.phase) ? await runAgentStep(d, ctx(), fake.ask) : addUserMessage(d, `My point ${++n}.`);
  }
  return { d, fake };
}

describe('a debate', () => {
  it('makes exactly 6 calls when the agent asks questions', async () => {
    const { d, fake } = await play();
    expect(fake.tasks()).toEqual(['questions', 'stance', 'reply', 'reply', 'opening', 'judges']);
    expect(d.verdict).toEqual({ decision: 'yes', yes: 7, no: 4, userWon: false });
    expect(d.facts).toBe('My point 1.');
    expect(d.turns.map((t) => `${t.round}${t.speaker}`)).toEqual(['1user', '1agent', '2user', '2agent', '3agent', '3user']);
    expect(d.humanSpeaker).toBe('A');
  });

  it('skips the answers when the agent asks nothing', async () => {
    const { d, fake } = await play({ questions: () => ({ questions: [] }) });
    expect(fake.tasks()).toHaveLength(6);
    expect(d.facts).toBe('');
    expect(d.turns[0]).toEqual({ round: 1, speaker: 'user', text: 'My point 1.' });
  });

  it('asks an over-long reply once more, then cuts it', async () => {
    const long = 'Too long. ' + 'x'.repeat(300);
    const { d, fake } = await play({ reply: () => ({ text: long }) });
    expect(fake.tasks().filter((t) => t === 'reply')).toHaveLength(4);
    expect(fake.prompts.filter((p) => p.task === 'reply')[1].user).toContain('characters');
    for (const t of d.turns) expect(t.text.length).toBeLessThanOrEqual(280);
  });
});

describe('addUserMessage', () => {
  const answering = { ...newDebate(GYM, 'no'), phase: 'r1-user' as const };

  it('refuses an empty message', () => {
    expect(() => addUserMessage(answering, '   ')).toThrow(RangeError);
  });
  it('refuses more than 280 characters', () => {
    expect(() => addUserMessage(answering, 'x'.repeat(281))).toThrow(RangeError);
    expect(addUserMessage(answering, 'x'.repeat(280)).turns).toHaveLength(1);
  });
  it('refuses a message while it is the agent’s turn', () => {
    expect(() => addUserMessage({ ...answering, phase: 'r1-agent' }, 'hi')).toThrow(RangeError);
  });
});
