import { defineConfig, devices } from '@playwright/test';
import { AUTH_FILE, BASE_URL } from './utils/constants';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 10_000 },

  // Parallel execution: run spec files concurrently, both locally and across
  // CI shards (see the GitHub Actions matrix in .github/workflows/playwright.yml).
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['allure-playwright', { outputFolder: 'allure-results' }],
    // JUnit XML for Test Failure Analyzer (and any CI tool that reads JUnit).
    ['junit', { outputFile: process.env.PLAYWRIGHT_JUNIT_OUTPUT_NAME || 'reports/junit.xml' }],
    ...(process.env.CI ? [['github'] as const] : []),
  ],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry', // capture a full trace only when a test fails+retries, for debugging
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
  },

  projects: [
    // Runs once, logs in, and writes playwright/.auth/user.json.
    // Every browser project below depends on it and reuses that session.
    { name: 'setup', testMatch: /.*\.setup\.ts/, testDir: './fixtures' },

    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
  ],
});
