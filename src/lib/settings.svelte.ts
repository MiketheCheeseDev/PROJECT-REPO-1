import type { Question } from './debate/types';
import { normalizeQuestion } from './debate/normalize';
import { defaultStorage, readJson, writeJson } from './storage';

export interface Settings {
  version: 1;
  apiKey: string;
  model: string;
  favourites: Question[];
}

export const STORAGE_KEY = 'verdict.settings';
export const DEFAULT_MODEL = 'gemini-flash-latest';
export const GYM: Question = { text: 'Gym today?', yesLabel: 'GO', noLabel: 'SKIP', outcomeQuestion: 'Did you go?' };

export function defaultSettings(): Settings {
  return { version: 1, apiKey: '', model: DEFAULT_MODEL, favourites: [{ ...GYM }] };
}

const isText = (v: unknown): v is string => typeof v === 'string';

function isQuestion(v: unknown): v is Question {
  if (typeof v !== 'object' || v === null) return false;
  const q = v as Record<string, unknown>;
  return [q.text, q.yesLabel, q.noLabel, q.outcomeQuestion].every((f) => isText(f) && f.trim() !== '');
}

/** Reads stored settings, falling back to the default for every field that is missing or invalid. */
export function parseSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (typeof raw !== 'object' || raw === null) return d;
  const r = raw as Record<string, unknown>;
  const favourites = Array.isArray(r.favourites) && r.favourites.every(isQuestion) ? r.favourites : d.favourites;
  return {
    version: 1,
    apiKey: isText(r.apiKey) ? r.apiKey : d.apiKey,
    model: isText(r.model) && r.model.trim() !== '' ? r.model : d.model,
    favourites: favourites.map((q) => ({ ...q })),
  };
}

export const settings: Settings = $state(defaultSettings());

let storage: Storage | null = null;

export function initSettings(store: Storage | null | undefined = undefined): void {
  storage = store === undefined ? defaultStorage() : store;
  Object.assign(settings, parseSettings(readJson(STORAGE_KEY, storage)));
}

export function updateSettings(mutate: (s: Settings) => void): void {
  mutate(settings);
  writeJson(STORAGE_KEY, $state.snapshot(settings), storage);
}

/** The favourite with this text, or a plain yes/no question. */
export function questionFor(text: string): Question {
  const key = normalizeQuestion(text);
  const favourite = settings.favourites.find((q) => normalizeQuestion(q.text) === key);
  if (favourite) return { ...favourite };
  return { text: text.trim(), yesLabel: 'YES', noLabel: 'NO', outcomeQuestion: 'Did you follow the verdict?' };
}
