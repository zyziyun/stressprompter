import { config } from '../../src/core/config.ts';
import { test, expect, type Page } from '@playwright/test';

const SCRIPT = 'Today we develop the hierarchy of our Kubernetes cluster behind Nginx.\nWe record every request, then the record goes to PostgreSQL.';

async function paste(page: Page, text = SCRIPT) {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.locator('#script-input').fill(text);
}

const word = (page: Page, text: string) =>
  page.locator('.marked-body .w').filter({ has: page.locator('.sy') }).filter({ hasText: new RegExp(`^${text}`) }).first();

test('paste a script and see the stress marked', async ({ page }) => {
  await paste(page);
  const develop = word(page, 'develop');
  await expect(develop.locator('.sy.p')).toHaveText('vel');
  await expect(word(page, 'hierarchy').locator('.sy.p')).toHaveText('hi');
  await expect(word(page, 'Kubernetes').locator('.sy.p')).toHaveText('net');
  await expect(page.locator('.marked-body .hint', { hasText: 'en-jin-EKS' })).toBeVisible();
  await expect(page.locator('#stats')).toContainText('words');
  await expect(page.locator('#stats')).toContainText('tech name');
});

test('noun and verb readings differ and can be switched', async ({ page }) => {
  await paste(page);
  const records = page.locator('.marked-body .w.pair');
  await expect(records).toHaveCount(2);
  await expect(records.nth(0)).toHaveClass(/verb/);
  await expect(records.nth(0).locator('.sy.p')).toHaveText('cord');
  await expect(records.nth(1)).toHaveClass(/noun/);
  await records.nth(0).click();
  await page.locator('#card [data-c="noun"]').click();
  await expect(page.locator('.marked-body .w.pair').nth(0)).toHaveClass(/noun/);
  await expect(page.locator('#card')).toContainText('You chose this reading');
});

test('word card shows IPA and saves pitfalls across reloads', async ({ page }) => {
  await paste(page);
  await word(page, 'hierarchy').click();
  const card = page.locator('#card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('/ˈhaɪɚˌɑɹki/');
  await expect(card).toContainText('HY-er-ar-kee');
  await card.locator('[data-c="pit"]').click();
  await expect(page.locator('#pitfall-list .chip')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await page.reload();
  await expect(page.locator('#pitfall-list .chip')).toHaveCount(1);
  await expect(page.locator('#script-input')).toHaveValue(SCRIPT);
});

test('tech names link to their source and hide the browser voice', async ({ page }) => {
  await paste(page);
  await page.locator('.marked-body .w.hinted', { hasText: 'Nginx' }).click();
  const card = page.locator('#card');
  await expect(card.locator('a[href="https://nginx.org/en/"]')).toBeVisible();
  await expect(card.locator('[data-c="hear"]')).toHaveCount(0);
});

test('prompter opens, scrolls at a fixed pace and closes', async ({ page }) => {
  await paste(page, Array(30).fill(SCRIPT).join('\n\n'));
  await page.getByRole('button', { name: 'Start prompter' }).click();
  const prompter = page.locator('#prompter');
  await expect(prompter).toBeVisible();
  await expect(prompter.locator('.p-text .w').first()).toBeVisible();
  await expect(prompter.locator('.p-text .sy.p', { hasText: 'vel' }).first()).toBeVisible();
  const scroller = prompter.locator('.p-scroller');
  const before = await scroller.evaluate((el) => el.scrollTop);
  await page.keyboard.press('Space');
  await page.waitForTimeout(6000);
  const after = await scroller.evaluate((el) => el.scrollTop);
  expect(after).toBeGreaterThan(before + 40);
  await page.keyboard.press('ArrowUp');
  await expect(prompter.locator('.p-wpm')).toHaveText('150');
  await page.keyboard.press('m');
  await expect(scroller).toHaveCSS('transform', 'matrix(-1, 0, 0, 1, 0, 0)');
  await page.keyboard.press('Escape');
  await expect(prompter).toBeHidden();
  await expect(page.locator('#target-wpm')).toHaveValue('150');
});

test('recent scripts are kept on this device', async ({ page }) => {
  await paste(page, 'First script about inference latency.');
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'New' }).click();
  await page.locator('#script-input').fill('Second script about embeddings.');
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Recent' }).click();
  const menu = page.locator('#recent-menu');
  await expect(menu).toContainText('First script about inference latency.');
  await menu.getByText('First script about inference latency.').click();
  await expect(page.locator('#script-input')).toHaveValue('First script about inference latency.');
});

test('PDF and custom words are free without a license', async ({page}) => {
  await page.addInitScript(() => {window.print=()=>{document.body.dataset.printed='yes'}});
  await paste(page);
  await page.getByRole('button', {name:/Export PDF/}).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed','yes');
  await expect(page.locator('#pro-dialog, [data-action="open-pro"]')).toHaveCount(0);
  await page.locator('[data-action="open-custom"]').click();
  await expect(page.locator('#custom-dialog')).toBeVisible();
});

test('empty state explains what to do', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#empty-state')).toBeVisible();
  await page.getByRole('button', { name: 'Start prompter' }).click();
  await expect(page.locator('#prompter')).toBeHidden();
  await expect(page.locator('#stats')).toContainText('Paste or type a script first');
});

test('tech word pages are built with SEO tags', async ({ page }) => {
  await page.goto('/words/kubernetes/');
  await expect(page.locator('h1')).toHaveText('How to pronounce Kubernetes');
  await expect(page).toHaveTitle(/koo-ber-NET-eez/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${config.siteUrl}/words/kubernetes/`);
  await page.goto('/words/');
  expect(await page.locator('ul.grid a').count()).toBeGreaterThan(100);
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await context.setOffline(true);
  await page.reload();
  await page.locator('#script-input').fill('We develop offline.');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await expect(word(page, 'develop').locator('.sy.p')).toHaveText('vel');
  await context.setOffline(false);
});
