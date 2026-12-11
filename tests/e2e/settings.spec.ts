import { expect, test } from '@playwright/test';
import { withKey } from './helpers';

test('without a key the app opens on key setup', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your Gemini API key' })).toBeVisible();
  const field = page.getByRole('textbox', { name: 'Gemini API key' });
  await expect(field).toHaveAttribute('type', 'password');
  await expect(page.getByRole('link', { name: /Google AI Studio/ })).toHaveAttribute('href', 'https://aistudio.google.com/apikey');
  await expect(page.getByText(/free tier/)).toBeVisible();
  const save = page.getByRole('button', { name: 'Save key' });
  await expect(save).toBeDisabled();
  await field.fill('test-key');
  await save.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Verdict' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gym today?' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('verdict.settings')!).apiKey)).toBe('test-key');
});

test('settings change the model, favourites and history', async ({ page }) => {
  await withKey(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('verdict.history')) localStorage.setItem('verdict.history', JSON.stringify({ entries: [] }));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

  const model = page.getByRole('textbox', { name: 'Model' });
  await expect(model).toHaveValue('gemini-flash-latest');
  await model.fill('gemini-other');
  await model.blur();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('verdict.settings')!).model)).toBe('gemini-other');

  await page.getByRole('textbox', { name: 'New favourite' }).fill('Call Mum?');
  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'Call Mum?' })).toBeVisible();

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Remove Call Mum?' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'Call Mum?' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(page.getByText('Clear all history?')).toBeVisible();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.getByText('Clear all history?')).toHaveCount(0);

  await page.getByRole('button', { name: 'Remove key' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your Gemini API key' })).toBeVisible();
});
