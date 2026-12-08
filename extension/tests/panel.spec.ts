import { test as base, expect, chromium, type BrowserContext, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { termOfDay } from '../../src/core/data/daily.ts';

const EXT = resolve(import.meta.dirname, '../../dist-extension');
const SHOTS = process.env.SHOTS;

const test = base.extend<{ context: BrowserContext; panel: Page }>({
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      viewport: { width: 400, height: 1000 },
      deviceScaleFactor: 2,
      args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
    });
    await use(context);
    await context.close();
  },
  panel: async ({ context }, use) => {
    const sw = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    const id = new URL(sw.url()).host;
    const page = await context.newPage();
    await page.goto(`chrome-extension://${id}/panel.html`);
    await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
    await use(page);
  },
});

const SCRIPT = 'Today I want to walk you through how we deploy Kubernetes behind Nginx. We record every request, then I will contribute the analysis to the team.';

test('shows the word of the day from the shared rotation', async ({ panel }) => {
  const word = termOfDay(new Date()).word;
  await expect(panel.locator('#daily .dw-word')).toHaveText(word);
  await expect(panel.locator('#daily .dw-word .sy.p')).toHaveCount(1);
  await expect(panel.locator('#daily a', { hasText: 'How to say it' })).toHaveAttribute('href', /\/words\/[a-z0-9-]+\/$/);
  await expect(panel.locator('#daily a', { hasText: 'Practice it' })).toHaveAttribute('href', /\?practice=/);
});

test('marks pasted text with the site renderer', async ({ panel }) => {
  await panel.fill('#input', SCRIPT);
  const k8s = panel.locator('#out .w', { hasText: 'Kubernetes' }).first();
  await expect(k8s.locator('.sy.p')).toHaveText('net');
  await expect(k8s.locator('.hint')).toHaveText('koo-ber-NET-eez');
  await expect(panel.locator('#out .w.pair', { hasText: 'record' })).toHaveCount(1);
  await expect(panel.locator('#out .w', { hasText: 'contribute' }).locator('.sy.p')).toHaveText('trib');
});

test('saves a pitfall word and keeps it after reload', async ({ panel }) => {
  await panel.fill('#input', SCRIPT);
  await panel.locator('#out .w', { hasText: 'contribute' }).click();
  await expect(panel.locator('#detail')).toContainText('kun-TRIB-yoot');
  await panel.click('#save');
  await expect(panel.locator('#save')).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.locator('#pits .chip')).toHaveCount(1);
  await expect(panel.locator('#out .w.mine', { hasText: 'contribute' })).toHaveCount(1);
  await panel.reload();
  await expect(panel.locator('body')).toHaveAttribute('data-dict', 'ready');
  await expect(panel.locator('#pits .chip')).toContainText('contribute');
  await panel.click('#pits button[aria-label="Remove contribute"]');
  await expect(panel.locator('#pits .chip')).toHaveCount(0);
});

test('takes text sent by the right-click menu', async ({ panel }) => {
  await panel.evaluate((text) => chrome.storage.session.set({ pending: { ok: true, text, at: Date.now() } }), 'Our analytics pipeline uses PostgreSQL.');
  await expect(panel.locator('#input')).toHaveValue('Our analytics pipeline uses PostgreSQL.');
  await expect(panel.locator('#out .w', { hasText: 'analytics' }).locator('.sy.p')).toHaveText('lyt');
});

test('explains when the page selection cannot be read', async ({ panel, context }) => {
  const doc = await context.newPage();
  await doc.setContent('<p>Select me</p>');
  await panel.bringToFront();
  await panel.click('#grab');
  await expect(panel.locator('#status')).toContainText('paste it here');
});

test('screenshots', async ({ panel }) => {
  test.skip(!SHOTS, 'set SHOTS=<dir> to write screenshots');
  mkdirSync(SHOTS!, { recursive: true });
  await panel.screenshot({ path: `${SHOTS}/ext-panel-empty.png`, fullPage: true });
  await panel.fill('#input', SCRIPT);
  await panel.locator('#out .w', { hasText: 'Nginx' }).click();
  await panel.click('#save');
  await panel.locator('#out .w', { hasText: 'Kubernetes' }).click();
  await panel.screenshot({ path: `${SHOTS}/ext-panel-marked.png`, fullPage: true });
});
