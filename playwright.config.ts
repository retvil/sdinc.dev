import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:4322',
    ...devices['desktop'],
  },
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.05,
      animations: 'disabled',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  outputDir: 'e2e/test-results',
  // In CI: serve the built dist/ on a local port so smoke tests have
  // something to hit. Visual tests (local dev) ignore this because
  // they use the dev server on the same port.
  webServer: {
    command: 'npx -y serve dist -l 4322 --no-clipboard',
    url: 'http://localhost:4322',
    reuseExistingServer: true,
    timeout: 120000,
  },
});
