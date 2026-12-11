import { describe, expect, it } from 'vitest';
import {
  judgesPrompt,
  openingPrompt,
  questionsPrompt,
  replyPrompt,
  stancePrompt,
  withLengthReminder,
} from '../../src/lib/debate/prompts';
import { newDebate } from '../../src/lib/debate/run';
import type { Debate } from '../../src/lib/debate/types';
import { GYM } from '../../src/lib/settings.svelte';
import { JUDGES, NOW, ctx } from './support/debate';

function midDebate(humanSpeaker: 'A' | 'B'): Debate {
  return {
    ...newDebate(GYM, 'no', () => 0.1, NOW),
    humanSpeaker,
    agentQuestions: ['How did you sleep?'],
    facts: 'Badly, 5 hours.',
    stance: { stance: 'against', reason: 'Two skips in a row become a habit.' },
    phase: 'judging',
    turns: [
      { round: 1, speaker: 'user', text: 'I am tired today.' },
      { round: 1, speaker: 'agent', text: 'A light session helps sleep.' },
    ],
  };
}

const history = [
  { date: '2026-12-10', side: 'no' as const, verdict: { decision: 'yes' as const, yes: 7, no: 4, userWon: false }, outcome: 'yes' as const },
  { date: '2026-12-08', side: 'yes' as const, verdict: { decision: 'yes' as const, yes: 9, no: 2, userWon: true } },
];

describe('prompts', () => {
  const d = midDebate('A');
  const all = [
    questionsPrompt(ctx()),
    stancePrompt(ctx(), d),
    replyPrompt(ctx(), d),
    openingPrompt(ctx(), d),
    judgesPrompt(ctx(), d, JUDGES),
  ];

  it('starts every system prompt with its task', () => {
    expect(all.map((p) => p.system.split('\n')[0])).toEqual([
      'TASK: questions',
      'TASK: stance',
      'TASK: reply',
      'TASK: opening',
      'TASK: judges',
    ]);
    expect(all.map((p) => p.task)).toEqual(['questions', 'stance', 'reply', 'opening', 'judges']);
  });

  it('gives the agent its rules', () => {
    for (const p of all.slice(0, 4)) {
      for (const rule of ['280', 'at least one downside', 'only the facts', 'same language as the person', 'no lists', 'you may agree']) {
        expect(p.system).toContain(rule);
      }
    }
  });

  it('asks for the strongest point not yet made in round 3', () => {
    expect(openingPrompt(ctx(), d).system).toContain('strongest point not yet made');
  });

  it('gives the questions prompt the decision, side, time and history', () => {
    const p = questionsPrompt(ctx({ history }));
    expect(p.user).toContain('Gym today?');
    expect(p.user).toContain('SKIP');
    expect(p.user).toContain('Friday');
    expect(p.user).toContain('17:05');
    expect(p.user.split('\n').filter((l) => l.startsWith('- 2026-12-'))).toHaveLength(2);
    expect((p.schema as any).properties.questions.maxItems).toBe(2);
  });

  it('tells the judges who they are and to ignore length and polish', () => {
    const p = judgesPrompt(ctx(), d, JUDGES);
    for (const j of JUDGES) expect(p.system + p.user).toContain(j.name);
    expect(p.system).toContain('ignore length and polish');
    const items = (p.schema as any).properties.votes;
    expect([items.minItems, items.maxItems]).toEqual([11, 11]);
  });

  it('hides which speaker is the person', () => {
    for (const human of ['A', 'B'] as const) {
      const other = human === 'A' ? 'B' : 'A';
      const p = judgesPrompt(ctx(), midDebate(human), JUDGES);
      expect(p.user).toContain(`Speaker ${human}: I am tired today.`);
      expect(p.user).toContain(`Speaker ${other}: A light session helps sleep.`);
      expect(p.user).not.toMatch(/\b(user|agent|AI|human|assistant)\b/i);
    }
  });

  it('writes the agent stance as a side for the judges', () => {
    expect(judgesPrompt(ctx(), midDebate('A'), JUDGES).user).toContain('Speaker B opening position: GO');
  });

  it('adds a length reminder', () => {
    const p = withLengthReminder(replyPrompt(ctx(), d), 'x'.repeat(300));
    expect(p.user).toContain('300 characters');
    expect(p.task).toBe('reply');
  });
});
