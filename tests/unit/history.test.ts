import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearHistory,
  forQuestion,
  history,
  initHistory,
  lastUnresolved,
  saveFinished,
  setOutcome,
  summaries,
} from '../../src/lib/history.svelte';
import { newDebate } from '../../src/lib/debate/run';
import type { Debate } from '../../src/lib/debate/types';
import { GYM } from '../../src/lib/settings.svelte';
import { memoryStorage } from './support/storage';

function finished(day: number, text = GYM.text): Debate {
  const d = newDebate({ ...GYM, text }, 'no', Math.random, new Date(2026, 11, day, 17, 0));
  return { ...d, phase: 'done', verdict: { decision: 'yes', yes: 7, no: 4, userWon: false } };
}

describe('history', () => {
  beforeEach(() => initHistory(memoryStorage()));

  it('finds a question however it is typed', () => {
    saveFinished(finished(10));
    expect(forQuestion('  gym TODAY? ')).toHaveLength(1);
  });

  it('asks only about the newest verdict', () => {
    const older = finished(9);
    const newer = finished(10);
    saveFinished(older);
    saveFinished(newer);
    expect(lastUnresolved('Gym today?')?.id).toBe(newer.id);
    setOutcome(newer.id, 'yes');
    expect(lastUnresolved('Gym today?')).toBeNull();
  });

  it('summarises at most 7, newest first', () => {
    for (let day = 1; day <= 9; day++) saveFinished(finished(day));
    const s = summaries('Gym today?');
    expect(s).toHaveLength(7);
    expect(s[0].date).toBe('2026-12-09');
    expect(s[0].verdict.yes).toBe(7);
  });

  it('keeps questions apart and can be cleared', () => {
    saveFinished(finished(10));
    saveFinished(finished(10, 'Call Mum?'));
    expect(forQuestion('Call Mum?')).toHaveLength(1);
    clearHistory();
    expect(history.entries).toEqual([]);
  });

  it('survives a reload', () => {
    const store = memoryStorage();
    initHistory(store);
    saveFinished(finished(10));
    initHistory(store);
    expect(forQuestion('Gym today?')).toHaveLength(1);
  });

  it('starts empty from corrupt storage', () => {
    initHistory(memoryStorage({ 'verdict.history': '{"entries": 5' }));
    expect(history.entries).toEqual([]);
  });

  it('works in memory without storage', () => {
    initHistory(null);
    expect(() => saveFinished(finished(10))).not.toThrow();
    expect(forQuestion('Gym today?')).toHaveLength(1);
  });
});
