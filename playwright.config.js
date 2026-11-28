import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4176',
    browserName: 'chromium',
    reducedMotion: 'no-preference',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: 'node scripts/serve.mjs --dist',
    url: 'http://127.0.0.1:4176',
    env: { PORT: '4176' }
  }
});
