import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_MODEL,
  GYM,
  initSettings,
  parseSettings,
  questionFor,
  settings,
  updateSettings,
} from '../../src/lib/settings.svelte';
import { memoryStorage } from './support/storage';

describe('settings', () => {
  beforeEach(() => initSettings(memoryStorage()));

  it('starts with no key, the default model and the gym favourite', () => {
    expect(settings.apiKey).toBe('');
    expect(settings.model).toBe('gemini-flash-latest');
    expect(DEFAULT_MODEL).toBe('gemini-flash-latest');
    expect(settings.favourites).toEqual([GYM]);
    expect(GYM).toEqual({ text: 'Gym today?', yesLabel: 'GO', noLabel: 'SKIP', outcomeQuestion: 'Did you go?' });
  });

  it('falls back to defaults field by field', () => {
    expect(parseSettings('nonsense')).toEqual(parseSettings(undefined));
    expect(parseSettings({ version: 9 }).model).toBe(DEFAULT_MODEL);
    const parsed = parseSettings({ version: 1, apiKey: 'k', favourites: [{ text: 'X?', yesLabel: 'YES' }] });
    expect(parsed.apiKey).toBe('k');
    expect(parsed.favourites).toEqual([GYM]);
  });

  it('keeps valid stored values', () => {
    const fav = { text: 'Call Mum?', yesLabel: 'YES', noLabel: 'NO', outcomeQuestion: 'Did you follow the verdict?' };
    const parsed = parseSettings({ version: 1, apiKey: 'k', model: 'm2', favourites: [GYM, fav] });
    expect(parsed).toEqual({ version: 1, apiKey: 'k', model: 'm2', favourites: [GYM, fav] });
  });

  it('saves every change', () => {
    const store = memoryStorage();
    initSettings(store);
    updateSettings((s) => (s.apiKey = 'test-key'));
    expect(JSON.parse(store.getItem('verdict.settings')!).apiKey).toBe('test-key');
    initSettings(store);
    expect(settings.apiKey).toBe('test-key');
  });

  it('finds a favourite however it is typed', () => {
    expect(questionFor(' gym TODAY? ')).toEqual(GYM);
  });

  it('gives other questions YES and NO', () => {
    expect(questionFor('Call Mum?')).toEqual({
      text: 'Call Mum?',
      yesLabel: 'YES',
      noLabel: 'NO',
      outcomeQuestion: 'Did you follow the verdict?',
    });
  });

  it('runs without storage', () => {
    expect(() => initSettings(null)).not.toThrow();
    expect(() => updateSettings((s) => (s.model = 'x'))).not.toThrow();
  });
});
