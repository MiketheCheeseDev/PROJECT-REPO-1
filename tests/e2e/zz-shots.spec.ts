import { test } from '@playwright/test';
import { JUDGES } from '../../src/lib/debate/judges';
import { debateAnswers, mockGemini, withKey } from './helpers';

test.skip(!process.env.SHOTS, 'screenshots only on demand');
test.use({ viewport: { width: 390, height: 844 } });

test('screens', async ({ page }) => {
  const dir = process.env.SHOTS!;
  await withKey(page);
  await mockGemini(page, debateAnswers(JUDGES.map((j) => j.id)));
  await page.goto('/');
  await page.screenshot({ path: `${dir}/home.png` });
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await page.screenshot({ path: `${dir}/side.png` });
  await page.getByRole('button', { name: 'SKIP' }).click();
  await page.getByRole('textbox', { name: /^Your/ }).fill('Badly, 5 hours.');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.getByRole('textbox', { name: /^Your/ }).fill('I am tired, and it is raining.');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.getByText('Round 2 of 3').waitFor();
  await page.screenshot({ path: `${dir}/debate.png` });
});
