import { test, expect } from '@playwright/test';

// The Collection screen once opened blank because a broken tag in the page swallowed it.
test('the Collection screen opens with its contents and a way back', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ff', JSON.stringify({ hint: true, muted: true })));
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF);
  await page.evaluate(() => window.openCol('title'));
  await expect(page.locator('#collect')).toBeVisible();
  expect(await page.locator('#colc button').count()).toBeGreaterThan(5);
});
