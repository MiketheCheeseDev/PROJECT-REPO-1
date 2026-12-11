import { expect, test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { withKey } from './helpers';

/**
 * One real debate against Gemini, only on demand: REAL_GEMINI=1 npm run e2e -- zz-real
 * The key comes from REAL_GEMINI_KEY, or is put in by the network proxy when HTTPS_PROXY is set.
 * REAL_GEMINI_MODEL picks another model. REAL_OUT=<file> writes the transcript and the votes there.
 */
test.skip(!process.env.REAL_GEMINI, 'real Gemini only on demand');
test.use({
  viewport: { width: 390, height: 844 },
  actionTimeout: 30_000,
  proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined,
});
test.setTimeout(Number(process.env.REAL_TIMEOUT ?? 10 * 60_000));

const WAIT = { timeout: Number(process.env.REAL_WAIT ?? 180_000) };

const BOXES = ['Your answers', 'Your argument', 'Your answer'];

/** Waits until the agent is done; returns the composer's label. Fails with the app's own message if a call failed. */
async function turn(page: Page): Promise<string> {
  const alert = page.getByRole('alert');
  const busy = page.getByRole('status').first(); // Thinking… or the rate-limit countdown
  await expect
    .poll(async () => ((await alert.isVisible()) ? 'alert' : (await busy.isVisible()) ? 'busy' : 'ready'), {
      ...WAIT,
      intervals: [500],
    })
    .not.toBe('busy');
  if (await alert.isVisible()) throw new Error(`App error: ${await alert.innerText()}`);
  for (const name of BOXES) if (await page.getByRole('textbox', { name, exact: true }).isVisible()) return name;
  return 'none';
}

async function say(page: Page, box: string, text: string) {
  expect(await turn(page)).toBe(box);
  await page.getByRole('textbox', { name: box, exact: true }).fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
}

test('one real debate', async ({ page }) => {
  const started = new Map<string, number>();
  page.on('request', (r) => r.url().includes('googleapis') && started.set(r.url() + r.postData()?.slice(0, 80), Date.now()));
  page.on('requestfinished', async (r) => {
    if (!r.url().includes('googleapis')) return;
    const res = await r.response();
    const task = /TASK: (\w+)/.exec(r.postData() ?? '')?.[1];
    const ms = Date.now() - (started.get(r.url() + r.postData()?.slice(0, 80)) ?? Date.now());
    const body = res && res.status() !== 200 ? ` ${(await res.text()).slice(0, 200)}` : '';
    console.log(`gemini ${task}: ${res?.status()} in ${ms} ms${body}`);
  });
  page.on('requestfailed', (r) => r.url().includes('googleapis') && console.log(`gemini failed: ${r.failure()?.errorText}`));
  await withKey(page, {
    apiKey: process.env.REAL_GEMINI_KEY ?? 'put-in-by-proxy',
    ...(process.env.REAL_GEMINI_MODEL ? { model: process.env.REAL_GEMINI_MODEL } : {}),
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Gym today?' }).click();
  await page.getByRole('button', { name: 'SKIP' }).click();

  if ((await turn(page)) === 'Your answers') {
    await say(page, 'Your answers', 'Slept 6 hours. Legs still a bit sore from Wednesday.');
  }
  await say(page, 'Your argument', 'My legs are sore and I slept badly. A rest day today means a better session tomorrow.');
  await say(page, 'Your argument', 'I already trained twice this week. One more rest day is recovery, not a habit.');
  await say(page, 'Your answer', "A long walk gives me movement without loading sore legs. I'll go tomorrow morning.");

  const result = page.getByText(/^You (won|lost)$/);
  await expect(result.or(page.getByRole('alert')).first()).toBeVisible(WAIT);
  if (await page.getByRole('alert').isVisible()) throw new Error(`App error: ${await page.getByRole('alert').innerText()}`);
  await page.waitForTimeout(6_000); // the votes appear one by one

  const debate = await page.evaluate(() => localStorage.getItem('verdict.current'));
  const screen = await page.locator('main').innerText();
  const report = `${screen}\n\n--- stored debate ---\n${debate}\n`;
  if (process.env.REAL_OUT) writeFileSync(process.env.REAL_OUT, report);
  console.log(report);
});
