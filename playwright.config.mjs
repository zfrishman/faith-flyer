import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4517',
    viewport: { width: 900, height: 420 }, // a phone held sideways
  },
  webServer: {
    command: 'node tools/serve.mjs',
    url: 'http://localhost:4517/',
    reuseExistingServer: false,
  },
});
