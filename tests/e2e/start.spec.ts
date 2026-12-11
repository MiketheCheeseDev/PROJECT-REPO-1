import { expect, test } from '@playwright/test';
import { finishedDebate, withHistory, withKey } from './helpers';

test.beforeEach(async ({ page }) => {
  await withKey(page);
});

test('tapping Gym today? asks for your side', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Gym today?' })).toBeVisible();
  await expect(page.getByText('Which way do you lean?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'GO' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'SKIP' })).toBeVisible();
});

test('a typed question uses YES and NO', async ({ page }) => {
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Start' });
  await expect(start).toBeDisabled();
  await page.getByRole('textbox', { name: 'Another question' }).fill('   ');
  await expect(start).toBeDisabled();
  await page.getByRole('textbox', { name: 'Another question' }).fill('Call Mum?');
  await start.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Call Mum?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'YES' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'NO' })).toBeVisible();
});

test('an open verdict is asked about first', async ({ page }) => {
  await withHistory(page, [finishedDebate()]);
  await page.goto('/');
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await expect(page.getByText('Did you go?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'No', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.getByText('Which way do you lean?')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('verdict.history')!).entries[0].outcome)).toBe('yes');

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await expect(page.getByText('Which way do you lean?')).toBeVisible();
});

test('home links to history and settings', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'History' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible();
});
