import { defineConfig } from '@playwright/test';

// Loads dist-extension/ unpacked into Chromium. Run `npm run build:ext` first.
export default defineConfig({
  testDir: 'tests',
  timeout: 30000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
});
