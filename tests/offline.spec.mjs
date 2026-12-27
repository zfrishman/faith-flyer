// The game must keep working with no connection once it has been opened online.
import { test, expect } from '@playwright/test';

test('after one online visit the game starts and flies offline', async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() =>
    localStorage.setItem('ff', JSON.stringify({ open: 9, muted: true, eco: 2, hint: true })),
  );
  await page.goto('/?playtest');
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Ask the worker to store everything now instead of waiting for its timer.
  const total = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    reg.active.postMessage('fill');
    const want = (await (await fetch('sw.js')).text()).match(/"[^"]+":"[0-9a-f]{12}"/g).length;
    for (let i = 0; i < 300; i++) {
      const have = (await (await caches.open('faithflyer-files')).keys()).length;
      if (have >= want) return have;
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error('offline store never filled');
  });
  expect(total).toBeGreaterThan(100);

  await context.setOffline(true);
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('requestfailed', (r) => problems.push('request failed: ' + r.url()));
  await page.reload();
  await expect(page.locator('#map')).toHaveClass(/on/);
  await page.waitForFunction(() => window.FF);
  await page.evaluate(() => window.startLevel(3));
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.FF.st())).toBe('aim');
  expect(await page.evaluate(() => window.FF_ERRORS.length)).toBe(0);
  expect(problems).toEqual([]);
});
