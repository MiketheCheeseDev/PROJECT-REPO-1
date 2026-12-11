import { expect, test, type Page } from '@playwright/test';
import { withKey } from './helpers';

/** Paragraphs are spaced by the stack they sit in, never by the browser's default margins. */
async function paragraphMargins(page: Page) {
  return page.locator('main p').evaluateAll((ps) =>
    ps.map((p) => `${getComputedStyle(p).marginTop} ${getComputedStyle(p).marginBottom}`),
  );
}

test('key setup paragraphs keep no default margins', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your Gemini API key' })).toBeVisible();
  const margins = await paragraphMargins(page);
  expect(margins.length).toBeGreaterThan(0);
  for (const m of margins) expect(m).toBe('0px 0px');
});

test('settings paragraphs keep no default margins', async ({ page }) => {
  await withKey(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  const margins = await paragraphMargins(page);
  expect(margins.length).toBeGreaterThan(0);
  for (const m of margins) expect(m).toBe('0px 0px');
});
