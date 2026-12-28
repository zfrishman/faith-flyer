// Noah's Ark (flight/noah-level.js): sunshine, a row of storm clouds, the flood, then water.
import { test, expect } from '@playwright/test';

async function openGame(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('ff'))
      localStorage.setItem('ff', JSON.stringify({ open: 9, hint: true, muted: true, eco: 2, fuelTip: true }));
  });
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  return {
    async expectHealthy() {
      const frames = await page.evaluate(() => window.FF_ERRORS.map((e) => `frame error: ${e.msg}`));
      expect([...problems, ...frames]).toEqual([]);
    },
  };
}

test('the story is longer than the others, starts in sunshine, darkens, floods, and clears', async ({
  page,
}) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const { stormDark } = await import('/src/render/noah-hazards.js');
    const { floorY, overWater } = await import('/src/flight/floor.js');
    const { THINGS } = await import('/src/flight/things.js');
    const FF = window.FF;
    window.setDifficulty('steady');
    window.startLevel(1);
    const things = FF.items(),
      bad = things.filter((it) => THINGS[it.k] && THINGS[it.k].bad),
      at = (k) => things.filter((it) => it.k === k).map((it) => Math.round(it.x / 8));
    return {
      len: FF.view().len,
      dark: [300, 800, 1300, 3000, 5600].map((m) => +stormDark(m).toFixed(2)),
      wet: [1000, 1700, 2000, 5000, 5800].map((m) => overWater(m * 8)),
      floor: [1000, 3000, 5900].map((m) => Math.round(floorY(m * 8))),
      firstBad: Math.min(...bad.map((it) => it.x / 8)),
      lastBad: Math.max(...bad.map((it) => it.x / 8)),
      marked: [...new Set(bad.map((it) => it.k))].filter((k) => THINGS[k].mark !== false),
      row: things.filter((it) => it.k === 'storm' && it.x < 1800 * 8).map((it) => (it.low ? 'low' : 'high')),
      widths: new Set(things.filter((it) => it.k === 'storm').map((it) => it.w)).size,
      flood: at('flood'),
      sharks: at('shark').length,
      landSharks: things.filter((it) => it.k === 'shark' && !overWater(it.x)).length,
      chests: at('gem'),
    };
  });
  expect(r.len).toBe(6000);
  // Clear sky for the first sixth, dark by the row of clouds and over the water, clear at the gate.
  expect(r.dark).toEqual([0, 0, 1, 1, 0]);
  expect(r.wet).toEqual([false, false, true, true, false]);
  expect(r.floor).toEqual([732, 668, 732]); // the plane comes down on the water, above the old ground
  expect(r.firstBad).toBeGreaterThan(1000);
  expect(r.lastBad).toBeLessThan(5000);
  expect(r.marked).toEqual([]); // no hazard wears the ringed "!" mark
  expect(r.row).toEqual(['high', 'low', 'high', 'low', 'high']);
  expect(r.widths).toBeGreaterThanOrEqual(3); // clouds of several sizes
  expect(r.flood).toEqual([1800]);
  expect(r.sharks).toBeGreaterThanOrEqual(6);
  expect(r.landSharks).toBe(0);
  expect(r.chests).toEqual([...r.chests].sort((a, b) => a - b));
  await game.expectHealthy();
});

test('a storm cloud is solid, and so is its lightning; clear air beside it is safe', async ({ page }) => {
  const game = await openGame(page);
  const r = await page.evaluate(() => {
    const FF = window.FF;
    window.setDifficulty('steady');
    const fly = (pick, dy) => {
      window.startLevel(1);
      FF.launch(-150, 80);
      FF.tick(20);
      const c = FF.items().filter((it) => it.k === 'storm')[pick],
        y = typeof dy === 'function' ? dy(c) : dy;
      for (const it of FF.items()) if (it !== c && it.k !== 'fin') it.got = 1;
      FF.game.things = FF.items().filter((it) => it === c || it.k === 'fin');
      FF.jump(c.x - 500, y);
      for (let i = 0; i < 90; i++) {
        FF.p().y = y;
        FF.p().vy = 0;
        FF.tick(1);
      }
      return FF.p().last || '';
    };
    return {
      cloud: fly(0, (c) => c.y), // straight into a high cloud
      bolt: fly(0, (c) => c.y + c.boltLen * 0.7), // through its lightning
      under: fly(0, (c) => c.y + c.boltLen + 120), // below the lightning
      over: fly(1, (c) => c.y - c.w * 0.46 * 0.5 - 120), // above a low cloud
      lowBolt: fly(1, (c) => c.y + 200), // under a low cloud there is no way
    };
  });
  expect(r).toEqual({ cloud: 'storm', bolt: 'storm', under: '', over: '', lowBolt: 'storm' });
  await game.expectHealthy();
});

test('a shark leaps as the plane arrives: low is bitten, above the leap is safe, and it is gone after', async ({
  page,
}) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const { sharkAt } = await import('/src/render/noah-hazards.js');
    const FF = window.FF;
    window.setDifficulty('steady');
    const fly = (up) => {
      window.startLevel(1);
      FF.launch(-150, 80);
      FF.tick(20);
      const s = FF.items().find((it) => it.k === 'shark');
      FF.game.things = FF.items().filter((it) => it === s || it.k === 'fin');
      const y = 732 - s.h + up;
      FF.jump(s.x0 - 1500, y);
      const before = sharkAt(s).u;
      let top = 9999;
      for (let i = 0; i < 260; i++) {
        FF.p().y = y;
        FF.p().vy = 0;
        FF.tick(1);
        if (s.go) top = Math.min(top, sharkAt(s).y);
      }
      return {
        before,
        hit: FF.p().last || '',
        top: Math.round(732 - top),
        h: Math.round(s.h),
        gone: sharkAt(s).u > 1,
      };
    };
    return { low: fly(160), high: fly(-130) };
  });
  expect(r.low.before).toBe(-1); // only a fin until the plane is near
  expect(r.low.hit).toBe('shark');
  expect(r.high.hit).toBe('');
  expect(r.high.gone).toBe(true);
  // Its back reaches the height the level asked for, give or take its thickness.
  expect(Math.abs(r.high.top + 50 - r.high.h)).toBeLessThan(15);
  await game.expectHealthy();
});

test('the cloudburst presses the plane down but never into the water by itself', async ({ page }) => {
  const game = await openGame(page);
  const r = await page.evaluate(() => {
    const FF = window.FF;
    window.setDifficulty('steady');
    window.startLevel(1);
    FF.launch(-150, 80);
    FF.tick(20);
    const f = FF.items().find((it) => it.k === 'flood'),
      v = FF.view();
    FF.game.things = FF.items().filter((it) => it === f || it.k === 'fin');
    const y0 = v.top + (v.ground - v.top) * 0.3;
    FF.jump(f.x - 600, y0);
    FF.p().vy = 0;
    FF.hold(true); // climbing the whole way
    let low = 0;
    for (let i = 0; i < 130; i++) {
      FF.tick(1);
      low = Math.max(low, FF.p().y);
    }
    return { dropped: low - y0, st: FF.st(), hp: FF.p().hp === FF.p().hpMax };
  });
  expect(r.dropped).toBeGreaterThan(60); // even a held climb loses height in it
  expect(r.st).toBe('fly');
  expect(r.hp).toBe(true);
  await game.expectHealthy();
});
