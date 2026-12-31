import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:6006',
    channel: 'chrome',
    headless: true,
    viewport: { width: 1280, height: 900 },
  },
  webServer: {
    command: 'node scripts/serve-storybook.mjs 6006 127.0.0.1',
    url: 'http://127.0.0.1:6006/index.json',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
