import type { Debate, Phase } from './types';

const ORDER: Phase[] = [
  'questions', 'answers', 'stance', 'r1-user', 'r1-agent', 'r2-user', 'r2-agent', 'r3-agent', 'r3-user', 'judging', 'done',
];
const AGENT: ReadonlySet<Phase> = new Set(['questions', 'stance', 'r1-agent', 'r2-agent', 'r3-agent', 'judging']);

export function isAgentPhase(p: Phase): boolean {
  return AGENT.has(p);
}

export function roundOf(p: Phase): 1 | 2 | 3 | null {
  const m = /^r([123])-/.exec(p);
  return m ? (Number(m[1]) as 1 | 2 | 3) : null;
}

/** The phase after the debate's current one. With no agent questions, the answers are skipped. */
export function nextPhase(d: Debate): Phase {
  if (d.phase === 'questions' && d.agentQuestions.length === 0) return 'stance';
  if (d.phase === 'done') return 'done';
  return ORDER[ORDER.indexOf(d.phase) + 1];
}
