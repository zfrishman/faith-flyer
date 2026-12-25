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

// Opened mid-flight, the way back must be at the top and always on screen, however long the list.
test('the chest opened in a flight has its close button at the top and returns to the flight', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() =>
    localStorage.setItem(
      'ff',
      JSON.stringify({ hint: true, grabTip: true, fuelTip: true, holdTip: true, muted: true }),
    ),
  );
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF);
  await page.evaluate(() => {
    window.startLevel(0);
    window.FF.launch(-120, 80);
    window.FF.tick(60);
  });
  await page.locator('#chest').click();
  await expect(page.locator('#colc button', { hasText: /Play|Games/ })).toHaveCount(0);
  const close = page.locator('#colc .chclose');
  await expect(close).toBeVisible();
  const box = await close.boundingBox();
  expect(box.y).toBeLessThan(80);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await page.locator('#colc .chbody').evaluate((n) => (n.scrollTop = n.scrollHeight));
  expect((await close.boundingBox()).y).toBe(box.y);
  await page.locator('#colc .chtile').nth(3).click();
  await expect(page.locator('#colc .chinfo h3')).toHaveText('Joseph');
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#collect')).not.toBeVisible();
  expect(await page.evaluate(() => window.FF.st())).toBe('fly');
});
