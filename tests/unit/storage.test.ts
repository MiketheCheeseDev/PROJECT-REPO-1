import { describe, expect, it } from 'vitest';
import { readJson, writeJson } from '../../src/lib/storage';
import { memoryStorage, throwingStorage } from './support/storage';

describe('storage', () => {
  it('reads what it wrote', () => {
    const s = memoryStorage();
    writeJson('k', { a: 1 }, s);
    expect(readJson('k', s)).toEqual({ a: 1 });
  });

  it('returns null for corrupt JSON', () => {
    const s = memoryStorage({ k: '{oops' });
    expect(readJson('k', s)).toBeNull();
  });

  it('never throws when storage throws', () => {
    expect(readJson('k', throwingStorage())).toBeNull();
    expect(writeJson('k', 1, throwingStorage())).toBe(false);
  });

  it('works with no storage at all', () => {
    expect(readJson('k', null)).toBeNull();
    expect(writeJson('k', 1, null)).toBe(false);
  });
});
