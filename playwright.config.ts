import { defineConfig, devices } from '@playwright/test';

// E2E smoke tests against the production build (vite preview), on a phone-sized viewport.
// Locally: set PW_CHANNEL=msedge (or chrome) to use an installed browser instead of downloading Chromium.
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    ...devices['Pixel 7'],
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
