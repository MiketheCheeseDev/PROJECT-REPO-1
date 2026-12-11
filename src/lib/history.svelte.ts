import { normalizeQuestion } from './debate/normalize';
import type { Debate, HistorySummary, Outcome } from './debate/types';
import { defaultStorage, readJson, writeJson } from './storage';

export { normalizeQuestion };

export const HISTORY_KEY = 'verdict.history';

export const history: { entries: Debate[] } = $state({ entries: [] });

let storage: Storage | null = null;

function isFinished(v: unknown): v is Debate {
  if (typeof v !== 'object' || v === null) return false;
  const d = v as Partial<Debate>;
  return (
    typeof d.id === 'string' &&
    typeof d.startedAt === 'string' &&
    typeof d.question?.text === 'string' &&
    d.phase === 'done' &&
    typeof d.verdict?.yes === 'number'
  );
}

function save(): void {
  writeJson(HISTORY_KEY, { entries: $state.snapshot(history.entries) }, storage);
}

export function initHistory(store: Storage | null | undefined = undefined): void {
  storage = store === undefined ? defaultStorage() : store;
  const raw = readJson(HISTORY_KEY, storage) as { entries?: unknown } | null;
  history.entries = Array.isArray(raw?.entries) ? raw.entries.filter(isFinished) : [];
}

export function saveFinished(d: Debate): void {
  history.entries = [...history.entries.filter((e) => e.id !== d.id), d];
  save();
}

/** Finished debates on this question, newest first. */
export function forQuestion(text: string): Debate[] {
  const key = normalizeQuestion(text);
  return history.entries
    .filter((e) => normalizeQuestion(e.question.text) === key)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** The newest finished debate on this question, if its outcome was not asked yet. */
export function lastUnresolved(text: string): Debate | null {
  const newest = forQuestion(text)[0];
  return newest && !newest.outcome ? newest : null;
}

export function setOutcome(id: string, outcome: Outcome): void {
  history.entries = history.entries.map((e) => (e.id === id ? { ...e, outcome } : e));
  save();
}

function localDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** What the agent and judges are told about earlier debates on this question. */
export function summaries(text: string, limit = 7): HistorySummary[] {
  return forQuestion(text)
    .slice(0, limit)
    .map((d) => ({ date: localDate(d.startedAt), side: d.side, verdict: d.verdict!, outcome: d.outcome }));
}

export function clearHistory(): void {
  history.entries = [];
  save();
}
