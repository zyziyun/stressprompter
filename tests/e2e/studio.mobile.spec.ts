import { test, expect } from '@playwright/test';
test('phone starts with an editable field and keeps the start button in view', async ({ page }) => {
  for (const [width, height, locale] of [
    [320, 568, 'fr'],
    [375, 667, 'zh'],
    [390, 844, 'es'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/' + locale + '/');
    await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
    const editor = page.locator('#script-input');
    await expect(editor).toBeVisible();
    await editor.fill('Today we deploy Kubernetes. '.repeat(40) + 'Finally.');
    await page.tap('#read');
    await expect(page.locator('#marked .w').last()).toBeInViewport();
    await expect(page.locator('#start-btn')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.tap('#edit');
    await expect(editor).toHaveValue(/Finally/);
    await editor.fill('');
    await page.reload();
  }
});
