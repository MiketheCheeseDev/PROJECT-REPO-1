import type { Judge } from './judges';
import type { Side, Stance, Vote } from './types';

const MAX_REASON = 120;

const record = (raw: unknown): Record<string, unknown> | null =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

function cut(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, max - 1).trimEnd() + '…';
}

/** The agent's questions: up to 2, possibly none. */
export function parseQuestions(raw: unknown): string[] | null {
  const qs = record(raw)?.questions;
  if (!Array.isArray(qs) || qs.length > 2 || !qs.every((q) => typeof q === 'string')) return null;
  return qs.map((q: string) => q.trim()).filter((q) => q !== '');
}

export function parseStance(raw: unknown): { stance: Stance; reason: string } | null {
  const r = record(raw);
  const stance = r?.stance;
  const reason = text(r?.reason);
  if ((stance !== 'against' && stance !== 'mixed' && stance !== 'with') || !reason) return null;
  return { stance, reason };
}

export function parseText(raw: unknown): { text: string } | null {
  const t = text(record(raw)?.text);
  return t ? { text: t } : null;
}

/** Exactly one vote per judge, returned in the judges' order; null for anything else. */
export function parseVotes(raw: unknown, judges: readonly Judge[]): Vote[] | null {
  const list = record(raw)?.votes;
  if (!Array.isArray(list) || list.length !== judges.length) return null;
  const byId = new Map<string, Vote>();
  for (const item of list) {
    const v = record(item);
    const judgeId = v?.judgeId;
    const vote = v?.vote;
    const reason = text(v?.reason);
    if (typeof judgeId !== 'string' || byId.has(judgeId)) return null;
    if (!judges.some((j) => j.id === judgeId)) return null;
    if ((vote !== 'yes' && vote !== 'no') || !reason) return null;
    byId.set(judgeId, { judgeId, vote: vote as Side, reason: cut(reason, MAX_REASON) });
  }
  return judges.map((j) => byId.get(j.id)!);
}
