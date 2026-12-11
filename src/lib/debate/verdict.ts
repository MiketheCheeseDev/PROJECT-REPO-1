import type { Side, Verdict, Vote } from './types';

/** The majority decides; with 11 judges there is no tie. */
export function tally(votes: Vote[], side: Side): Verdict {
  const yes = votes.filter((v) => v.vote === 'yes').length;
  const no = votes.length - yes;
  const decision: Side = yes > no ? 'yes' : 'no';
  return { decision, yes, no, userWon: decision === side };
}

/** Which letter the human gets in the judges' transcript. */
export function pickHumanSpeaker(random: () => number = Math.random): 'A' | 'B' {
  return random() < 0.5 ? 'A' : 'B';
}
