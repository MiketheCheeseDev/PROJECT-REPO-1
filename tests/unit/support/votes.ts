import { JUDGES } from '../../../src/lib/debate/judges';
import type { Side, Vote } from '../../../src/lib/debate/types';

/** One valid vote per judge: the first `yes` judges vote yes, the rest no. */
export function votes(yes: number, no: number): Vote[] {
  if (yes + no !== JUDGES.length) throw new Error('need one vote per judge');
  return JUDGES.map((j, i) => ({ judgeId: j.id, vote: (i < yes ? 'yes' : 'no') as Side, reason: `reason ${i}` }));
}
