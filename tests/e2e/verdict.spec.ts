import { expect, test, type Page } from '@playwright/test';
import { JUDGES } from '../../src/lib/debate/judges';
import { debateAnswers, finishedDebate, mockGemini, withHistory, withKey } from './helpers';

async function debateToVerdict(page: Page) {
  await mockGemini(page, debateAnswers(JUDGES.map((j) => j.id)));
  await page.goto('/');
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await page.getByRole('button', { name: 'SKIP' }).click();
  for (const text of ['Badly, 5 hours.', 'I am tired.', 'Still tired.', 'Fine, a short one.']) {
    await page.getByRole('textbox', { name: /^Your/ }).fill(text);
    await page.getByRole('button', { name: 'Send' }).click();
  }
}

test.beforeEach(async ({ page }) => {
  await withKey(page);
});

test('votes appear one by one, then the verdict', async ({ page }) => {
  await debateToVerdict(page);
  const votes = page.getByRole('list', { name: 'Votes' }).getByRole('listitem');
  await expect(votes.first()).toBeVisible();
  expect(await votes.count()).toBeLessThan(11);
  await expect(votes).toHaveCount(11, { timeout: 10_000 });
  await expect(votes.first()).toContainText(JUDGES[0].name);
  await expect(votes.first()).toContainText(JUDGES[0].job);
  await expect(votes.first()).toContainText('GO');
  await expect(votes.first()).toContainText('Reason of judge 1');
  await expect(votes.last()).toContainText('SKIP');
  await expect(page.getByText('GO 7 : 4')).toBeVisible();
  await expect(page.getByText('You lost')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Verdict' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('verdict.current'))).toBeNull();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('verdict.history')!).entries.length)).toBe(1);
});

test('with reduced motion all votes show at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await debateToVerdict(page);
  await expect(page.getByText('GO 7 : 4')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Votes' }).getByRole('listitem')).toHaveCount(11);
});

test('history lists past debates per question', async ({ page }) => {
  await withHistory(page, [
    finishedDebate(),
    finishedDebate({ id: 'old-0', startedAt: '2026-12-09T16:00:00.000Z', outcome: 'yes' }),
    finishedDebate({
      id: 'mum',
      question: { text: 'Call Mum?', yesLabel: 'YES', noLabel: 'NO', outcomeQuestion: 'Did you follow the verdict?' },
      verdict: { decision: 'no', yes: 3, no: 8, userWon: true },
    }),
  ]);
  await page.goto('/');
  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  const gym = page.getByRole('region', { name: 'Gym today?' }).getByRole('listitem');
  await expect(gym).toHaveCount(2);
  await expect(gym.first()).toContainText('10 Dec');
  await expect(gym.first()).toContainText('you: SKIP');
  await expect(gym.first()).toContainText('GO 7 : 4');
  await expect(gym.last()).toContainText('Did you go? Yes');
  await expect(page.getByRole('region', { name: 'Call Mum?' })).toContainText('NO 3 : 8');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Verdict' })).toBeVisible();
});
