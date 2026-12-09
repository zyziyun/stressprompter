import { test, expect, type Page } from '@playwright/test';

const SCRIPT = 'Today we deploy our Kubernetes cluster behind Nginx, then we record every request.';

async function readOnce(page: Page, seconds: number) {
  await page.clock.install();
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.locator('#script-input').fill(SCRIPT);
  await expect(page.locator('#xcard')).toHaveCount(0);
  await page.clock.fastForward(6000);
  await page.locator('#start-btn').click();
  await page.clock.fastForward(seconds * 1000);
  await page.keyboard.press('Escape');
}

test('X card is hidden on load and after a short peek at the prompter', async ({ page }) => {
  await readOnce(page, 2);
  await expect(page.locator('#xcard')).toHaveCount(0);
});

test('X card shows after a prompter session and links to the profile', async ({ page }) => {
  await readOnce(page, 12);
  const card = page.locator('#xcard');
  await expect(card).toBeVisible();
  await expect(card).toContainText('@Wendy_YunZi');
  const follow = card.locator('a.xcard-follow');
  await expect(follow).toHaveAttribute('href', 'https://x.com/Wendy_YunZi');
  await expect(follow).toHaveAttribute('target', '_blank');
  await expect(follow).toHaveAttribute('rel', /noopener/);
  // never on top of the marked script or the start button
  const box = (await card.boundingBox())!;
  for (const sel of ['#marked', '#start-btn']) {
    const b = (await page.locator(sel).boundingBox())!;
    const hit = box.x < b.x + b.width && b.x < box.x + box.width && box.y < b.y + b.height && b.y < box.y + box.height;
    expect(hit, sel).toBe(false);
  }
});

test('X card stays hidden after it is dismissed', async ({ page }) => {
  await readOnce(page, 12);
  await page.locator('#xcard .xcard-close').click();
  await expect(page.locator('#xcard')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('xcard:dismissed'))).toBe('1');
  await page.locator('#start-btn').click();
  await page.clock.fastForward(12000);
  await page.keyboard.press('Escape');
  await expect(page.locator('#xcard')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#xcard')).toHaveCount(0);
});

test('Escape closes the X card', async ({ page }) => {
  await readOnce(page, 12);
  await expect(page.locator('#xcard')).toBeVisible();
  // Chromium swallows an Escape that arrives while it is still leaving the prompter's fullscreen
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.waitForTimeout(400);
  await page.locator('#xcard .xcard-follow').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#xcard')).toHaveCount(0);
});
