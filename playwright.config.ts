import { defineConfig } from '@playwright/test';
import { env } from './src/config/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: env.baseUrl,
    // Traces store unmasked tokens and passwords. Failed tests attach a masked API log instead.
    trace: 'off',
  },
  webServer: env.useMockApi
    ? {
        command: 'bun run mock',
        url: 'http://localhost:3000/api/health',
        reuseExistingServer: !process.env.CI,
      }
    : undefined,
});
