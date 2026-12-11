import type { Page, Route } from '@playwright/test';

export type Task = 'questions' | 'stance' | 'reply' | 'opening' | 'judges';
export type Failure = { status: number; retryDelay?: string; body?: unknown };
export type Handler = (call: { system: string; user: string; count: number }) => unknown | Failure;

const isFailure = (v: unknown): v is Failure =>
  typeof v === 'object' && v !== null && 'status' in v && typeof (v as Failure).status === 'number';

/** Answers Gemini calls by task (the first line of the system prompt: "TASK: <task>"). */
export async function mockGemini(page: Page, handlers: Partial<Record<Task, Handler>>) {
  const counts: Record<string, number> = {};
  await page.route(
    (url) => url.hostname === 'generativelanguage.googleapis.com',
    async (route: Route) => {
      const body = route.request().postDataJSON() as {
        systemInstruction: { parts: { text: string }[] };
        contents: { parts: { text: string }[] }[];
      };
      const system = body.systemInstruction.parts[0].text;
      const user = body.contents[0].parts[0].text;
      const task = /^TASK: (\w+)/.exec(system)?.[1] ?? 'unknown';
      counts[task] = (counts[task] ?? 0) + 1;
      const handler = handlers[task as Task];
      if (!handler) return route.fulfill({ status: 500, body: `no handler for ${task}` });
      const result = handler({ system, user, count: counts[task] });
      if (isFailure(result)) {
        const details = result.retryDelay
          ? [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: result.retryDelay }]
          : [];
        return route.fulfill({
          status: result.status,
          contentType: 'application/json',
          body: JSON.stringify(result.body ?? { error: { code: result.status, message: 'mocked', details } }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] }),
      });
    },
  );
  return counts;
}

/** Starts the app with a saved (fake) API key. */
export async function withKey(page: Page, extra: Record<string, unknown> = {}) {
  await page.addInitScript((stored) => {
    if (!localStorage.getItem('verdict.settings')) {
      localStorage.setItem('verdict.settings', JSON.stringify(stored));
    }
  }, { version: 1, apiKey: 'test-key', ...extra });
}

export const GYM = { text: 'Gym today?', yesLabel: 'GO', noLabel: 'SKIP', outcomeQuestion: 'Did you go?' };

/** A finished debate as the app stores it in history. */
export function finishedDebate(over: Record<string, unknown> = {}) {
  return {
    id: 'old-1',
    startedAt: '2026-12-10T16:00:00.000Z',
    question: GYM,
    side: 'no',
    humanSpeaker: 'A',
    agentQuestions: [],
    facts: '',
    turns: [],
    phase: 'done',
    votes: [],
    verdict: { decision: 'yes', yes: 7, no: 4, userWon: false },
    ...over,
  };
}

/** Puts entries into the stored history before the app starts (only once per test). */
export async function withHistory(page: Page, entries: unknown[]) {
  await page.addInitScript((list) => {
    if (!localStorage.getItem('verdict.history')) localStorage.setItem('verdict.history', JSON.stringify({ entries: list }));
  }, entries);
}

/** Gemini answers for one whole debate: 2 questions, a mixed stance, replies, and 7 GO : 4 SKIP. */
export function debateAnswers(judgeIds: string[]): Partial<Record<Task, Handler>> {
  return {
    questions: () => ({ questions: ['How did you sleep?', 'Anything sore?'] }),
    stance: () => ({ stance: 'mixed', reason: 'Rest is fine, but you skipped Tuesday too.' }),
    reply: ({ count }) => ({ text: `Agent reply ${count}.` }),
    opening: () => ({ text: 'Last point: a short session still counts.' }),
    judges: () => ({
      votes: judgeIds.map((judgeId, i) => ({ judgeId, vote: i < 7 ? 'yes' : 'no', reason: `Reason of judge ${i + 1}` })),
    }),
  };
}
