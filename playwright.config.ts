import { defineConfig, devices } from '@playwright/test';

// Node global; declared here so the config type-checks without adding @types/node.
declare const process: { env: Record<string, string | undefined> };

const isCi = !!process.env['CI'];

/**
 * E2E against `ng serve` on :3001 in phone viewports. Native plugins are faked through the
 * core/native wrappers' web fallbacks (docs/guides/testing.md). Flows that sign in need the
 * backend stack running.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 2 : 0,
  reporter: isCi ? [['github'], ['html', { open: 'never' }]] : 'line',
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
    {
      name: 'small-android',
      use: { ...devices['Pixel 7'], viewport: { width: 360, height: 640 } },
    },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3001',
    reuseExistingServer: !isCi,
    timeout: 120_000,
  },
});
