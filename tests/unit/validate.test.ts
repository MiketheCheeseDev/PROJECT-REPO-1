import { describe, expect, it } from 'vitest';
import { JUDGES } from '../../src/lib/debate/judges';
import { parseQuestions, parseStance, parseText, parseVotes } from '../../src/lib/debate/validate';
import { votes } from './support/votes';

describe('parseQuestions', () => {
  it('accepts up to two questions', () => {
    expect(parseQuestions({ questions: [] })).toEqual([]);
    expect(parseQuestions({ questions: [' How did you sleep? ', 'Anything sore?'] })).toEqual([
      'How did you sleep?',
      'Anything sore?',
    ]);
  });
  it('rejects three questions or anything else', () => {
    expect(parseQuestions({ questions: ['a', 'b', 'c'] })).toBeNull();
    expect(parseQuestions({ questions: [1] })).toBeNull();
    expect(parseQuestions('x')).toBeNull();
  });
});

describe('parseStance', () => {
  it('accepts the three stances', () => {
    expect(parseStance({ stance: 'mixed', reason: ' r ' })).toEqual({ stance: 'mixed', reason: 'r' });
  });
  it('rejects anything else', () => {
    expect(parseStance({ stance: 'sideways', reason: 'r' })).toBeNull();
    expect(parseStance({ stance: 'with' })).toBeNull();
  });
});

describe('parseText', () => {
  it('needs non-empty text', () => {
    expect(parseText({ text: ' Go. ' })).toEqual({ text: 'Go.' });
    expect(parseText({ text: '  ' })).toBeNull();
    expect(parseText(null)).toBeNull();
  });
});

describe('parseVotes', () => {
  it('returns 11 votes in the judges order', () => {
    const shuffled = [...votes(7, 4)].reverse();
    const parsed = parseVotes({ votes: shuffled }, JUDGES)!;
    expect(parsed).toHaveLength(11);
    expect(parsed.map((v) => v.judgeId)).toEqual(JUDGES.map((j) => j.id));
  });
  it('rejects 10 votes', () => {
    expect(parseVotes({ votes: votes(7, 4).slice(1) }, JUDGES)).toBeNull();
  });
  it('rejects a duplicate judge', () => {
    const v = votes(7, 4);
    v[1] = { ...v[1], judgeId: v[0].judgeId };
    expect(parseVotes({ votes: v }, JUDGES)).toBeNull();
  });
  it('rejects an unknown judge', () => {
    const v = votes(7, 4);
    v[0] = { ...v[0], judgeId: 'nobody' };
    expect(parseVotes({ votes: v }, JUDGES)).toBeNull();
  });
  it('rejects a vote that is not yes or no', () => {
    const v = votes(7, 4) as { judgeId: string; vote: string; reason: string }[];
    v[0] = { ...v[0], vote: 'maybe' };
    expect(parseVotes({ votes: v }, JUDGES)).toBeNull();
  });
  it('cuts a long reason to 120 characters', () => {
    const v = votes(7, 4);
    v[0] = { ...v[0], reason: 'x'.repeat(300) };
    expect(parseVotes({ votes: v }, JUDGES)![0].reason.length).toBeLessThanOrEqual(120);
  });
});
