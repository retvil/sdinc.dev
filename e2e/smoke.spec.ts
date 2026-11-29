// Playwright smoke test for CI: verifies the site loads and key elements
// exist without console errors. No pixel-diff baselines needed — this is
// a functional gate, not a visual regression test.

import { test, expect } from '@playwright/test';

test.describe('site smoke (CI gate)', () => {
  test('homepage loads with no console errors and key elements present', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      const text = msg.text();
      // The SFX preloader fetches optional .ogg samples; missing files
      // produce browser network-error console messages ("Failed to load
      // resource: 404"). These are expected, not bugs.
      if (text.startsWith('Failed to load resource')) return;
      if (msg.type() === 'error') consoleErrors.push(text);
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));

    await page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });

    // The master image must load (LCP, 6 MB PNG).
    const master = page.locator('#master');
    await expect(master).toBeVisible({ timeout: 30000 });

    // Key interactive elements must be present.
    await expect(page.locator('.tab-control')).toHaveCount(3);
    await expect(page.locator('.node-control')).toHaveCount(4);

    // No console errors during load.
    expect(consoleErrors, `Console errors during load: ${consoleErrors.join('\n')}`).toHaveLength(0);
  });
});
