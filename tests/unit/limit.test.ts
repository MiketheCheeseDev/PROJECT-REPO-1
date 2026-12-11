import { expect, it } from 'vitest';
import { MAX_CHARS, fitToLimit } from '../../src/lib/debate/limit';

it('is 280 characters', () => expect(MAX_CHARS).toBe(280));

it('keeps short text', () => expect(fitToLimit('Short.')).toBe('Short.'));

it('cuts at the last full sentence', () => {
  expect(fitToLimit('First sentence here. ' + 'x'.repeat(300))).toBe('First sentence here.');
});

it('cuts at a word and marks it when there is no sentence end', () => {
  const cut = fitToLimit('word '.repeat(80));
  expect(cut.length).toBeLessThanOrEqual(280);
  expect(cut.endsWith('…')).toBe(true);
});
