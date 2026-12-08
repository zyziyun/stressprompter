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
