import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
});

test('samples load from the empty state and the button cycles them', async ({ page }) => {
  await page.getByRole('button', { name: 'Conference talk' }).click();
  await expect(page.locator('#script-input')).toHaveValue(/Good morning/);
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await expect(page.locator('#script-input')).toHaveValue(/platform team/);
});

test('hide script gives the marked text the full width and is remembered', async ({ page }) => {
  await page.getByRole('button', { name: 'Tech demo video' }).click();
  await page.getByRole('button', { name: 'Hide script' }).click();
  await expect(page.locator('#script-input')).toBeHidden();
  await page.reload();
  await expect(page.locator('#script-input')).toBeHidden();
  await page.getByRole('button', { name: 'Show script' }).click();
  await expect(page.locator('#script-input')).toBeVisible();
});

test('names with no pronunciation source stay unmarked', async ({ page }) => {
  await page.locator('#script-input').fill('We moved from Grafana to Ollama and Kubernetes.');
  const g = page.locator('.marked-body .w', { hasText: 'Grafana' });
  await expect(g).toHaveClass(/unverified/);
  await expect(g.locator('.sy.p')).toHaveCount(0);
  await g.click();
  await expect(page.locator('#card')).toContainText('No source states how this name is said');
});

test('prompter text size buttons change the size', async ({ page }) => {
  await page.getByRole('button', { name: 'Tech demo video' }).click();
  await page.getByRole('button', { name: 'Start prompter' }).click();
  const text = page.locator('#prompter .p-text');
  const before = parseFloat(await text.evaluate((el) => getComputedStyle(el).fontSize));
  await page.getByRole('button', { name: 'Bigger text' }).click();
  await page.getByRole('button', { name: 'Bigger text' }).click();
  const after = parseFloat(await text.evaluate((el) => getComputedStyle(el).fontSize));
  expect(after).toBe(before + 8);
});

test('voice follow moves the reading position as words are heard', async ({ page }) => {
  await page.addInitScript(() => {
    class FakeRecognition extends EventTarget {
      lang = ''; continuous = false; interimResults = false; maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null; onend: (() => void) | null = null; onerror: ((e: unknown) => void) | null = null;
      start() { (window as unknown as { __recog: FakeRecognition }).__recog = this; }
      stop() {}
      abort() {}
    }
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, name, { value: FakeRecognition, configurable: true, writable: true });
  });
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.locator('#script-input').fill('Today I want to show you how we deploy our cluster behind a proxy and cut build time.');
  await page.getByRole('button', { name: 'Start prompter' }).click();
  await page.getByRole('radio', { name: /Voice follow/ }).click();
  await page.locator('#prompter .p-play').click();
  await page.waitForFunction(() => Boolean((window as unknown as { __recog?: unknown }).__recog));
  await page.evaluate(() => {
    const r = (window as unknown as { __recog: { onresult: (e: unknown) => void } }).__recog;
    const res = Object.assign([{ transcript: 'today I want to show you how we deploy' }], { isFinal: true });
    r.onresult({ resultIndex: 0, results: [res] });
  });
  await expect(page.locator('#prompter .p-text .w.read')).not.toHaveCount(0);
});

test('word pages have an example sentence that opens in the app', async ({ page }) => {
  await page.goto('/words/kubernetes/');
  await expect(page.locator('.example .w').first()).toBeVisible();
  await page.getByRole('link', { name: 'Practice this sentence' }).click();
  await expect(page.locator('#script-input')).toHaveValue(/Kubernetes/);
  await expect(page).toHaveURL(/\/$/);
});

test('health and 404 pages exist', async ({ page, request }) => {
  const health = await request.get('/health.json');
  expect((await health.json()).status).toBe('ok');
  await page.goto('/404.html');
  await expect(page.locator('h1')).toHaveText('This page does not exist');
});

test('pitfall words can be practiced for free in the prompter', async ({ page }) => {
  await page.locator('#script-input').fill('We deploy Kubernetes today.');
  await page.locator('.marked-body .w', { hasText: 'Kubernetes' }).click();
  await page.locator('#card [data-c="pit"]').click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Practice these' }).click();
  await expect(page.locator('#prompter')).toBeVisible();
  await expect(page.locator('#prompter .p-text')).toContainText('Each service runs');
  await page.locator('#prompter .p-exit').click();
  await expect(page.locator('#script-input')).toHaveValue(/Each service runs/);
});
