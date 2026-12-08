import { test, expect } from '@playwright/test';

test('phone layout stacks and does not scroll sideways', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.getByRole('button', { name: 'Try a sample' }).click();
  await expect(page.locator('.marked-body .w').first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.locator('.marked-body .w', { hasText: 'hierarchy' }).first().tap();
  const card = page.locator('#card');
  await expect(card).toBeVisible();
  const box = await card.boundingBox();
  const vw = page.viewportSize()!.width;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(vw + 1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Start prompter' }).tap();
  await expect(page.locator('#prompter .p-bar')).toBeVisible();
});

test('phone sizes: body text at least 17px and every control at least 48px tall', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.getByRole('button', { name: 'Tech demo video' }).click();
  const body = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(body).toBeGreaterThanOrEqual(17);
  const small = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('button, a, input, summary, label.toggle'))
      .filter((el) => el.offsetParent !== null && !el.closest('label.toggle input, .foot, .hero, .c-src, .inline-btn, details p, .how-grid, .preview'))
      .map((el) => ({ t: (el.textContent || el.getAttribute('aria-label') || el.id).trim().slice(0, 30), h: el.getBoundingClientRect().height }))
      .filter((x) => x.h < 47.5),
  );
  expect(small).toEqual([]);
});

test('phone prompter bar is one row with the rest under More', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.getByRole('button', { name: 'Tech demo video' }).click();
  await page.getByRole('button', { name: 'Start prompter' }).tap();
  const bar = page.locator('#prompter .p-bar');
  expect((await bar.boundingBox())!.height).toBeLessThan(72);
  await expect(page.getByRole('button', { name: 'Mirror' })).toBeHidden();
  await page.getByRole('button', { name: 'More' }).tap();
  await expect(page.getByRole('button', { name: 'Mirror' })).toBeVisible();
});

