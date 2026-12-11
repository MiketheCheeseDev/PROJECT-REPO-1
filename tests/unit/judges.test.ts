import { expect, it } from 'vitest';
import { JUDGES } from '../../src/lib/debate/judges';

it('has 11 different judges', () => {
  expect(new Set(JUDGES.map((j) => j.id)).size).toBe(11);
  expect(new Set(JUDGES.map((j) => j.name)).size).toBe(11);
});

it('balances the crowd: 4 effort, 4 rest, 3 practical', () => {
  const count: Record<string, number> = {};
  for (const j of JUDGES) count[j.lean] = (count[j.lean] ?? 0) + 1;
  expect(count).toEqual({ effort: 4, rest: 4, practical: 3 });
});

it('gives every judge a soft spot and a pet peeve', () => {
  for (const j of JUDGES) {
    expect(j.softSpot.length).toBeGreaterThan(10);
    expect(j.putOffBy.length).toBeGreaterThan(10);
  }
});
