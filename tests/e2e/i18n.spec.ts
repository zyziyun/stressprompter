import { test, expect } from '@playwright/test';

test('each locale has its own home page with lang, hreflang and translated UI', async ({ page }) => {
  for (const [path, lang, start] of [['/zh/', 'zh-Hans', /提词/], ['/fr/', 'fr', /prompteur/i], ['/es/', 'es', /teleprompter|apuntador|prompter/i]] as const) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(5);
    await expect(page.locator('#start-btn')).toHaveText(start);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${path}$`));
  }
});

test('the switcher changes language and the choice is remembered on the home page', async ({ page }) => {
  await page.goto('/');
  await page.locator('.lang-pick select').first().selectOption({ label: 'Español' });
  await expect(page).toHaveURL(/\/es\/$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/es\/$/);
  await page.locator('.lang-pick select').first().selectOption({ label: 'English' });
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/');
  await expect(page).not.toHaveURL(/\/es\//);
});

test('?lang= picks a locale for channel links', async ({ page }) => {
  await page.goto('/words/kubernetes/?lang=zh');
  await expect(page).toHaveURL(/\/zh\/words\/kubernetes\/$/);
  await expect(page.locator('h1')).toContainText('Kubernetes');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
});

test.describe('browser language', () => {
  test.use({ locale: 'fr-FR' });
  test('a French browser with no saved choice lands on /fr/', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/fr\/$/);
  });
});

test('the app works in Chinese: stats and the word card are translated', async ({ page }) => {
  await page.goto('/zh/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.locator('#script-input').fill('We deploy Kubernetes today.');
  await expect(page.locator('#stats')).toContainText('词');
  await page.locator('.marked-body .w', { hasText: 'Kubernetes' }).click();
  await expect(page.locator('#card')).toContainText('koo-ber-NET-eez');
  await expect(page.locator('#card [data-c="pit"]')).not.toHaveText(/pitfall/i);
});

test('a saved language is followed on word pages too', async ({ page }) => {
  await page.goto('/');
  await page.locator('.lang-pick select').first().selectOption({ label: 'Français' });
  await expect(page).toHaveURL(/\/fr\/$/);
  await page.goto('/words/kubernetes/');
  await expect(page).toHaveURL(/\/fr\/words\/kubernetes\/$/);
});
