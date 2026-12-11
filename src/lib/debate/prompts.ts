import type { Judge } from './judges';
import { MAX_CHARS } from './limit';
import type { Debate, HistorySummary, Question, Side } from './types';

export type PromptTask = 'questions' | 'stance' | 'reply' | 'opening' | 'judges';

export interface Prompt {
  task: PromptTask;
  system: string;
  user: string;
  schema: object;
}

export interface PromptContext {
  question: Question;
  side: Side;
  now: Date;
  history: HistorySummary[];
}

const AGENT_RULES = [
  'You are the advisor in a short debate about a real decision a person has to make today.',
  'Rules:',
  '- Be honest and give your real view; you may agree with the person if you see real benefit in their side.',
  "- Even when you agree, name at least one downside of the person's side.",
  '- Use only the facts the person gave and the history. Never invent facts about the person.',
  `- Write plain sentences, no lists or headings, at most ${MAX_CHARS} characters.`,
  "- Write in the same language as the person's messages (or the decision, before they wrote anything).",
].join('\n');

const TEXT_SCHEMA = {
  type: 'OBJECT',
  properties: { text: { type: 'STRING' } },
  required: ['text'],
};

export const label = (q: Question, side: Side): string => (side === 'yes' ? q.yesLabel : q.noLabel);
const other = (side: Side): Side => (side === 'yes' ? 'no' : 'yes');

function formatNow(now: Date): string {
  const day = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return `${day}, ${time}`;
}

function historyBlock(ctx: PromptContext): string {
  if (ctx.history.length === 0) return 'History of this decision: no earlier debates.';
  const q = ctx.question;
  const lines = ctx.history.map((h) => {
    const after = h.outcome ? `asked "${q.outcomeQuestion}" afterwards: ${h.outcome}` : 'not asked afterwards yet';
    return `- ${h.date}: the person leaned ${label(q, h.side)}; the judges said ${label(q, h.verdict.decision)} ${h.verdict.yes}:${h.verdict.no}; ${after}`;
  });
  return ['History of this decision (newest first):', ...lines].join('\n');
}

function decisionBlock(ctx: PromptContext, withSide: boolean): string {
  const q = ctx.question;
  return [
    `Decision: "${q.text}" Options: ${q.yesLabel} (do it) or ${q.noLabel} (don't).`,
    withSide ? `The person leans ${label(q, ctx.side)}.` : '',
    `Now: ${formatNow(ctx.now)}.`,
    historyBlock(ctx),
  ]
    .filter(Boolean)
    .join('\n');
}

function factsBlock(d: Debate): string {
  if (d.agentQuestions.length === 0) return 'Facts about the person: none asked.';
  return ['Facts about the person:', `Questions asked: ${d.agentQuestions.join(' / ')}`, `Answer: ${d.facts}`].join('\n');
}

function agentTranscript(d: Debate): string {
  const lines = d.turns.map((t) => `${t.speaker === 'user' ? 'Person' : 'You'} (round ${t.round}): ${t.text}`);
  const stance = d.stance ? `Your opening position: ${d.stance.stance}. ${d.stance.reason}` : '';
  return ['Debate so far:', stance, ...lines].filter(Boolean).join('\n');
}

function agentUser(ctx: PromptContext, d?: Debate): string {
  return [decisionBlock(ctx, true), d ? factsBlock(d) : '', d ? agentTranscript(d) : ''].filter(Boolean).join('\n\n');
}

export function questionsPrompt(ctx: PromptContext): Prompt {
  return {
    task: 'questions',
    system: [
      'TASK: questions',
      AGENT_RULES,
      'Before the debate, ask up to 2 short questions about facts you need to judge this decision (for example sleep, pain, time). Ask none if you already know enough.',
    ].join('\n'),
    user: agentUser(ctx),
    schema: {
      type: 'OBJECT',
      properties: { questions: { type: 'ARRAY', items: { type: 'STRING' }, maxItems: 2 } },
      required: ['questions'],
    },
  };
}

export function stancePrompt(ctx: PromptContext, d: Debate): Prompt {
  return {
    task: 'stance',
    system: [
      'TASK: stance',
      AGENT_RULES,
      "Say where you stand on the person's side: \"against\", \"mixed\" or \"with\", and one short sentence why.",
    ].join('\n'),
    user: agentUser(ctx, d),
    schema: {
      type: 'OBJECT',
      properties: { stance: { type: 'STRING', enum: ['against', 'mixed', 'with'] }, reason: { type: 'STRING' } },
      required: ['stance', 'reason'],
    },
  };
}

export function replyPrompt(ctx: PromptContext, d: Debate): Prompt {
  return {
    task: 'reply',
    system: ['TASK: reply', AGENT_RULES, "Answer the person's last message."].join('\n'),
    user: agentUser(ctx, d),
    schema: TEXT_SCHEMA,
  };
}

export function openingPrompt(ctx: PromptContext, d: Debate): Prompt {
  return {
    task: 'opening',
    system: [
      'TASK: opening',
      AGENT_RULES,
      'This is the last round and you speak first. Make your strongest point not yet made. The person answers you and has the last word.',
    ].join('\n'),
    user: agentUser(ctx, d),
    schema: TEXT_SCHEMA,
  };
}

export function withLengthReminder(p: Prompt, tooLong: string): Prompt {
  return {
    ...p,
    user: `${p.user}\n\nYour last answer was ${tooLong.length} characters: "${tooLong}"\nSay it again in at most ${MAX_CHARS} characters.`,
  };
}

function describeJudge(j: Judge): string {
  return `- ${j.id}: ${j.name}, ${j.age}, ${j.job}. Values ${j.values}. Persuaded by ${j.persuadedBy}. Put off by ${j.putOffBy}. Soft spot: ${j.softSpot}.`;
}

export function judgesPrompt(ctx: PromptContext, d: Debate, judges: readonly Judge[]): Prompt {
  const q = ctx.question;
  const human = d.humanSpeaker;
  const advisor = human === 'A' ? 'B' : 'A';
  const speaker = (who: 'user' | 'agent') => (who === 'user' ? human : advisor);
  const stanceLine = d.stance
    ? `Speaker ${advisor} opening position: ${
        d.stance.stance === 'mixed' ? 'mixed' : label(q, d.stance.stance === 'with' ? d.side : other(d.side))
      }. ${d.stance.reason}`
    : '';
  const transcript = d.turns.map((t) => `Speaker ${speaker(t.speaker)}: ${t.text}`);
  return {
    task: 'judges',
    system: [
      'TASK: judges',
      `You play a fixed group of ${judges.length} judges: ordinary people with different views. Each judge votes on the decision itself: "yes" means do it (${q.yesLabel}), "no" means don't (${q.noLabel}).`,
      'Each judge votes only from their own character: what they value, what persuades them, what puts them off and their soft spot. Judges often disagree; do not make them agree.',
      'Judge the reasoning and the facts; ignore length and polish.',
      'Two speakers argued. One of them is the person making the decision; you are not told which.',
      'Give every judge exactly one vote and a reason of at most 100 characters, in the same language as the debate.',
      'Judges:',
      ...judges.map(describeJudge),
    ].join('\n'),
    user: [decisionBlock(ctx, false), factsBlock(d), ['Debate:', stanceLine, ...transcript].filter(Boolean).join('\n')].join(
      '\n\n',
    ),
    schema: {
      type: 'OBJECT',
      properties: {
        votes: {
          type: 'ARRAY',
          minItems: judges.length,
          maxItems: judges.length,
          items: {
            type: 'OBJECT',
            properties: {
              judgeId: { type: 'STRING', enum: judges.map((j) => j.id) },
              vote: { type: 'STRING', enum: ['yes', 'no'] },
              reason: { type: 'STRING' },
            },
            required: ['judgeId', 'vote', 'reason'],
          },
        },
      },
      required: ['votes'],
    },
  };
}
