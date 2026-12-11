import { JUDGES } from './judges';
import { MAX_CHARS, fitToLimit } from './limit';
import { isAgentPhase, nextPhase, roundOf } from './machine';
import {
  judgesPrompt,
  openingPrompt,
  questionsPrompt,
  replyPrompt,
  stancePrompt,
  withLengthReminder,
  type Prompt,
  type PromptContext,
} from './prompts';
import { parseQuestions, parseStance, parseText, parseVotes } from './validate';
import { pickHumanSpeaker, tally } from './verdict';
import type { Debate, Question, Side } from './types';

export type Ask = <T>(p: Prompt, validate: (raw: unknown) => T | null) => Promise<T>;

export function newDebate(question: Question, side: Side, random: () => number = Math.random, now = new Date()): Debate {
  return {
    id: `${now.getTime().toString(36)}-${Math.floor(random() * 1e9).toString(36)}`,
    startedAt: now.toISOString(),
    question,
    side,
    humanSpeaker: pickHumanSpeaker(random),
    agentQuestions: [],
    facts: '',
    turns: [],
    phase: 'questions',
  };
}

const advance = (d: Debate): Debate => ({ ...d, phase: nextPhase(d) });

/** Asks for a short text; an over-long answer is asked once more, then cut. */
async function shortText(p: Prompt, ask: Ask): Promise<string> {
  const first = await ask(p, parseText);
  if (first.text.length <= MAX_CHARS) return first.text;
  const second = await ask(withLengthReminder(p, first.text), parseText);
  return fitToLimit(second.text);
}

/** Runs the Gemini call for the debate's current (agent) phase and moves to the next phase. */
export async function runAgentStep(d: Debate, ctx: PromptContext, ask: Ask): Promise<Debate> {
  switch (d.phase) {
    case 'questions':
      return advance({ ...d, agentQuestions: await ask(questionsPrompt(ctx), parseQuestions) });
    case 'stance':
      return advance({ ...d, stance: await ask(stancePrompt(ctx, d), parseStance) });
    case 'r1-agent':
    case 'r2-agent': {
      const text = await shortText(replyPrompt(ctx, d), ask);
      return advance({ ...d, turns: [...d.turns, { round: roundOf(d.phase)!, speaker: 'agent', text }] });
    }
    case 'r3-agent': {
      const text = await shortText(openingPrompt(ctx, d), ask);
      return advance({ ...d, turns: [...d.turns, { round: 3, speaker: 'agent', text }] });
    }
    case 'judging': {
      const votes = await ask(judgesPrompt(ctx, d, JUDGES), (raw) => parseVotes(raw, JUDGES));
      return advance({ ...d, votes, verdict: tally(votes, d.side) });
    }
    default:
      throw new Error(`Not an agent phase: ${d.phase}`);
  }
}

/** Adds the user's answers or argument and moves on. Throws RangeError for an empty or too long text, or out of turn. */
export function addUserMessage(d: Debate, text: string): Debate {
  const t = text.trim();
  if (t === '') throw new RangeError('Message is empty');
  if (t.length > MAX_CHARS) throw new RangeError(`Message is longer than ${MAX_CHARS} characters`);
  if (isAgentPhase(d.phase) || d.phase === 'done') throw new RangeError('It is not your turn');
  if (d.phase === 'answers') return advance({ ...d, facts: t });
  return advance({ ...d, turns: [...d.turns, { round: roundOf(d.phase)!, speaker: 'user', text: t }] });
}
