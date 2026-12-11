import { expect, test, type Page } from '@playwright/test';
import { JUDGES } from '../../src/lib/debate/judges';
import { debateAnswers, mockGemini, withKey } from './helpers';

const ids = JUDGES.map((j) => j.id);

async function begin(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await page.getByRole('button', { name: 'SKIP' }).click();
}

async function send(page: Page, text: string) {
  await page.getByRole('textbox', { name: /^Your/ }).fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
}

test.beforeEach(async ({ page }) => {
  await withKey(page);
});

test('a full debate reaches the judges', async ({ page }) => {
  await mockGemini(page, debateAnswers(ids));
  await begin(page);
  await expect(page.getByText('How did you sleep?')).toBeVisible();
  await expect(page.getByText('Anything sore?')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your answers' })).toBeVisible();
  await send(page, 'Badly, 5 hours.');

  await expect(page.getByText(/^you: SKIP\s*· Agent: Mixed$/)).toBeVisible();
  await expect(page.getByText('Round 1 of 3')).toBeVisible();
  await expect(page.getByText('0/280')).toBeVisible();
  const sendButton = page.getByRole('button', { name: 'Send' });
  await expect(sendButton).toBeDisabled();
  await page.getByRole('textbox', { name: 'Your argument' }).fill('   ');
  await expect(sendButton).toBeDisabled();

  await send(page, 'I am tired.');
  await expect(page.getByText('Agent reply 1.')).toBeVisible();
  await expect(page.getByText('Round 2 of 3')).toBeVisible();
  await send(page, 'Still tired.');
  await expect(page.getByText('Agent reply 2.')).toBeVisible();
  await expect(page.getByText('Round 3 of 3')).toBeVisible();
  await expect(page.getByText('Last point: a short session still counts.')).toBeVisible();
  await send(page, 'Fine, but a short one.');

  await expect(page.getByRole('textbox', { name: /^Your/ })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('verdict.current')!).phase)).toBe('done');
});

test('a reload mid-debate resumes at the same round', async ({ page }) => {
  await mockGemini(page, debateAnswers(ids));
  await begin(page);
  await send(page, 'Badly, 5 hours.');
  await send(page, 'I am tired.');
  await expect(page.getByText('Round 2 of 3')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Round 2 of 3')).toBeVisible();
  await expect(page.getByText('Agent reply 1.')).toBeVisible();
  await expect(page.getByText('I am tired.')).toBeVisible();
});

test('a rate limit waits and continues', async ({ page }) => {
  const answers = debateAnswers(ids);
  await mockGemini(page, {
    ...answers,
    reply: (call) => (call.count === 1 ? { status: 429, retryDelay: '2s' } : answers.reply!(call)),
  });
  await begin(page);
  await send(page, 'Badly, 5 hours.');
  await send(page, 'I am tired.');
  await expect(page.getByText(/Waiting for Gemini…/)).toBeVisible();
  await expect(page.getByText('Agent reply 2.')).toBeVisible({ timeout: 10_000 });
});

test('back to home keeps the debate to continue', async ({ page }) => {
  await mockGemini(page, debateAnswers(ids));
  await begin(page);
  await send(page, 'Badly, 5 hours.');
  await expect(page.getByText('Round 1 of 3')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Round 1 of 3')).toBeVisible();
});

test('text typed but not sent survives a reload', async ({ page }) => {
  await mockGemini(page, debateAnswers(ids));
  await begin(page);
  await page.getByRole('textbox', { name: 'Your answers' }).fill('Badly, 5 ho');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Your answers' })).toHaveValue('Badly, 5 ho');
});
