import { expect, it } from 'vitest';
import { pickHumanSpeaker, tally } from '../../src/lib/debate/verdict';
import { votes } from './support/votes';

it('the majority decides and says whether the user won', () => {
  expect(tally(votes(7, 4), 'no')).toEqual({ decision: 'yes', yes: 7, no: 4, userWon: false });
  expect(tally(votes(5, 6), 'no')).toEqual({ decision: 'no', yes: 5, no: 6, userWon: true });
});

it('picks which speaker letter the human gets', () => {
  expect(pickHumanSpeaker(() => 0.2)).toBe('A');
  expect(pickHumanSpeaker(() => 0.7)).toBe('B');
});
