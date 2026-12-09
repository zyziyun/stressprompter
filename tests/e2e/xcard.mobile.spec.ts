import { test, expect } from '@playwright/test';
test('X card sits inline on a phone, not over the script', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.locator('#script-input').fill('Today we deploy our Kubernetes cluster behind Nginx.');
  await page.clock.fastForward(6000);
  await page.locator('#start-btn').click();
  await page.clock.fastForward(12000);
  await page.locator('.p-exit').click();
  const card = page.locator('#xcard');
  await expect(card).toBeVisible();
  await expect(card).toHaveClass(/xcard-inline/);
});
