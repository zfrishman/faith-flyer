// The in-flight HUD on tablets of different sizes: the bars fill the same share of the screen
// on a big tablet as on a small one, the row fits, and it stays in the strip above the sky.
// Also here: what a locked plane costs is shown in the Workshop.
import { expect, test } from '@playwright/test';

const open = async (page, save = {}) => {
  await page.addInitScript(
    (save) =>
      localStorage.setItem(
        'ff',
        JSON.stringify({
          muted: true,
          eco: 2,
          hint: true,
          grabTip: true,
          holdTip: true,
          fuelTip: true,
          open: 9,
          ...save,
        }),
      ),
    save,
  );
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF && window.startLevel);
};

const TABLETS = [
  ['small Android tablet', 960, 600],
  ['iPad mini', 1133, 744],
  ['iPad', 1080, 810],
  ['iPad Air', 1180, 820],
  ['iPad Pro 11', 1194, 834],
  ['Android tablet', 1280, 800],
  ['iPad Pro 12.9', 1366, 1024],
];

for (const [name, w, h] of TABLETS)
  test(`the HUD keeps its share of the screen on a ${name} (${w} x ${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    const seen = await page.evaluate(() => {
      const FF = window.FF;
      window.startLevel(0);
      FF.launch(-150, 100);
      FF.tick(30);
      const box = (id) => document.getElementById(id).getBoundingClientRect();
      const row = [...document.querySelectorAll('#slim .cluster > *')].map((e) => e.getBoundingClientRect());
      const v = FF.view();
      return {
        bar: box('healthhud').height / innerHeight,
        fuel: box('fuelhud').height / innerHeight,
        text: parseFloat(getComputedStyle(document.getElementById('bless')).fontSize) / innerHeight,
        pause: box('pause').height,
        track: box('prog').width,
        right: Math.max(...row.map((r) => r.right)),
        overlap: row.some((a, i) =>
          row.some((b, j) => j > i && a.right > b.left + 1 && b.right > a.left + 1),
        ),
        rowBottom: Math.max(...row.map((r) => r.bottom)),
        skyTopPx: (v.top + v.off) * v.scale,
      };
    });
    // Health and fuel bars: between 3.3% and 4.3% of the screen's height on every tablet.
    expect(seen.bar).toBeGreaterThan(0.033);
    expect(seen.bar).toBeLessThan(0.043);
    expect(seen.fuel).toBeGreaterThan(0.033);
    expect(seen.text).toBeGreaterThan(0.029);
    expect(seen.pause).toBeGreaterThanOrEqual(56);
    expect(seen.track).toBeGreaterThanOrEqual(200);
    expect(seen.right).toBeLessThanOrEqual(w);
    expect(seen.overlap).toBe(false);
    // The row ends above the line the sky is laid out under.
    expect(seen.rowBottom).toBeLessThanOrEqual(seen.skyTopPx);
  });

test('a locked Workshop plane shows what it costs, and tapping it says so', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await open(page, { b: 120 });
  await page.evaluate(() => window.openShop());
  await page.locator('#tabplanes').click();
  const costs = await page.locator('#history .era.lock:not(.prize) .cost').allTextContents();
  expect(costs.length).toBeGreaterThan(5);
  for (const c of costs) expect(c).toMatch(/^\d+ ✨$/);
  // The planes stand on shelves, one a tier, each headed by what the tier adds; the plane that
  // opens a tier is marked, and every Workshop plane says how it flies.
  await expect(page.locator('#history .shelf:not(.pilots)')).toHaveCount(5); // (and one more shelf for the pilot)
  await expect(page.locator('#history .shelf[data-tier="2"] h3')).toContainText('Adds the boost');
  await expect(page.locator('#history .shelf[data-tier="2"] h3')).toContainText('Opens with the Red Biplane');
  await expect(page.locator('#history .era.opener')).toHaveCount(3);
  await expect(page.locator('#history .era .kind')).toHaveCount(13);
  // The next plane in line: its price and what the child has.
  await page.locator('#history .era.lock:not(.prize)').first().click();
  await expect(page.locator('#planenote')).toContainText(/costs \d+ ✨\. You have 120 ✨/);
  // One further on: its price, and that the planes before it come first.
  await page.locator('#history .era.lock:not(.prize)').nth(2).click();
  await expect(page.locator('#planenote')).toContainText(/costs \d+ ✨\. Get the planes before it first/);
});
