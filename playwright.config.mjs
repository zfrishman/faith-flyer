import { defineConfig } from '@playwright/test';

// PORT lets two checkouts run their tests at the same time.
const port = Number(process.env.PORT) || 4517;

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 900, height: 420 }, // a phone held sideways
  },
  webServer: {
    command: 'node tools/serve.mjs',
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
  },
});
