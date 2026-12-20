import { test, expect } from '@playwright/test';
const script = 'Today we deploy a Kubernetes cluster. Let’s record the demo and check the results.\n\n'.repeat(26);
test('a long script follows edits at the end and in the middle after reflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  const editor = page.locator('#script-input');
  await editor.fill(script);
  await expect(page.locator('#marked .w').last()).toHaveText('results');
  for (const [at, word] of [
    [script.length, 'Finally'],
    [script.length / 2, 'Middle'],
    [0, 'Beginning'],
  ] as const) {
    await editor.evaluate((e: HTMLTextAreaElement, n) => e.setSelectionRange(n, n), at);
    await page.keyboard.insertText(word + ' ');
    const match = page.locator('#marked .w', { hasText: word });
    await expect(match).toBeInViewport({ ratio: 0.9 });
  }
});
test('existing local draft and reading preferences survive the upgrade', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((text) => {
    localStorage.setItem('sp.current', JSON.stringify({ id: 'old', text, title: 'Draft', updated: Date.now() }));
    localStorage.setItem('sp.settings', JSON.stringify({ wpm: 175, readingView: true, sayHints: false }));
  }, script);
  await page.reload();
  await expect(page.locator('#script-input')).toBeHidden();
  await page.click('#focusmode');
  await expect(page.locator('#script-input')).toHaveValue(script);
  await expect(page.locator('#target-wpm')).toHaveValue('175');
  await expect(page.locator('#opt-say')).not.toBeChecked();
});

test('whole-script paste starts at the top and partial edits follow the cursor', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-dict', 'ready');
  await page.evaluate((text) => navigator.clipboard.writeText(text), script);
  const editor = page.locator('#script-input');
  await editor.focus();
  await page.keyboard.press('ControlOrMeta+v');
  await expect(editor).toHaveValue(script);
  await expect(page.locator('#marked .w').first()).toBeInViewport();
  await editor.evaluate((e: HTMLTextAreaElement) => e.setSelectionRange(e.value.length, e.value.length));
  await page.keyboard.insertText('Conclusion');
  await expect(page.locator('#marked .w').last()).toHaveText('Conclusion');
  await expect(page.locator('#marked .w').last()).toBeInViewport();
});
