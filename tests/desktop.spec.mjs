// A desktop computer with a big monitor (index.html): the game plays in a window in the middle
// of the screen, on black, and a button on the map switches to filling the screen and back.
// Tablets and phones are never windowed.
import { test, expect } from '@playwright/test';

test.describe('on a big desktop monitor', () => {
  test.use({ viewport: { width: 1920, height: 1000 } });

  test('the game opens in a window on black, and the button on the map fills the screen and comes back', async ({
    page,
  }) => {
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    await page.goto('/?nosw&playtest');
    const frame = page.locator('#gameframe');
    await expect(frame).toHaveCount(1);
    // The window is smaller than the screen, in the middle of it, and the page round it is black.
    const box = await frame.boundingBox();
    expect(box.width).toBeLessThan(1920 * 0.93);
    expect(box.height).toBeLessThan(1000 * 0.86);
    expect(box.width).toBeGreaterThan(1100);
    expect(Math.abs(box.x + box.width / 2 - 960)).toBeLessThan(3);
    expect(Math.abs(box.y + box.height / 2 - 500)).toBeLessThan(3);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(0, 0, 0)');
    // The outer page holds nothing but the window: the game runs once, inside it.
    expect(await page.evaluate(() => !!window.FF)).toBe(false);
    const game = page.frameLocator('#gameframe');
    await expect(game.locator('#map.on')).toHaveCount(1);
    const btn = game.locator('#winsize');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveText('Fill the screen');

    await btn.click();
    await expect(page.locator('#gameframe')).toHaveCount(0);
    await expect(page.locator('#map.on')).toHaveCount(1);
    await expect(page.locator('#winsize')).toHaveText('Smaller window');
    // The choice is kept.
    await page.reload();
    await expect(page.locator('#gameframe')).toHaveCount(0);
    await expect(page.locator('#winsize')).toHaveText('Smaller window');

    await page.locator('#winsize').click();
    await expect(page.locator('#gameframe')).toHaveCount(1);
    await expect(page.frameLocator('#gameframe').locator('#winsize')).toHaveText('Fill the screen');
    expect(problems).toEqual([]);
  });
});

for (const size of [
  { name: 'a tablet', width: 1180, height: 820 },
  { name: 'a phone', width: 915, height: 330 },
]) {
  test(`${size.name} is never windowed, and has no button for it`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/?nosw&playtest');
    await page.waitForFunction(() => window.FF && window.FF.st);
    await expect(page.locator('#gameframe')).toHaveCount(0);
    await expect(page.locator('#winsize')).toBeHidden();
  });
}
