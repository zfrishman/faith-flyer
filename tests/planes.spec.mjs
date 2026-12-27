// The planes and their parts (data/planes.js, flight/plane-stats.js): four tiers, one price
// ladder, parts a plane can carry by its tier, health in bars, the boost, and the stories
// that ask for a stronger plane.
import { test, expect } from '@playwright/test';

async function openGame(page, save = {}) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  await page.addInitScript((s) => {
    if (!localStorage.getItem('ff'))
      localStorage.setItem('ff', JSON.stringify({ muted: true, eco: 2, hint: true, fuelTip: true, ...s }));
  }, save);
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  return {
    async expectHealthy() {
      const frames = await page.evaluate(() => window.FF_ERRORS.map((e) => `frame error: ${e.msg}`));
      expect([...problems, ...frames]).toEqual([]);
    },
  };
}

test('the price ladder: everything doubles each tier, and a new tier costs four parts', async ({ page }) => {
  const game = await openGame(page);
  const d = await page.evaluate(async () => {
    const P = await import('./src/data/planes.js');
    return {
      planes: P.PCOST.slice(0, P.SHOP_LAST + 1),
      tiers: P.PLANES.slice(0, P.SHOP_LAST + 1).map((_, i) => P.tierOf(i)),
      parts: Object.fromEntries(
        P.TRACKS.map((t) => [t.k, Array.from({ length: P.capOf(t.k) }, (_, lv) => P.costOf(t.k, lv))]),
      ),
    };
  });
  expect(d.tiers).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4]);
  expect(d.planes).toEqual([0, 100, 100, 800, 200, 200, 1600, 400, 400, 400, 3200, 800, 800]);
  for (const k of ['armor', 'fuel', 'wings', 'magnet']) expect(d.parts[k]).toEqual([100, 200, 400, 800]);
  // The Glider has no engine, so the engine's first level belongs to the second tier.
  expect(d.parts.engine).toEqual([200, 400, 800]);
  await game.expectHealthy();
});

test('a stronger plane carries everything a lesser one can, and more; all planes cruise alike', async ({
  page,
}) => {
  const game = await openGame(page);
  const d = await page.evaluate(async () => {
    const P = await import('./src/data/planes.js');
    const planes = P.PLANES.slice(0, P.SHOP_LAST + 1).map((_, i) => P.planeBase(i));
    return {
      caps: [1, 2, 3, 4].map((t) => P.TRACKS.map((tr) => P.tierCap(tr.k, t))),
      speeds: [...new Set(planes.map((b) => b.speed))],
      tanks: [...new Set(planes.map((b) => b.fuel))],
      // climbing traded for diving: no character is simply better than another
      trade: planes.map((b) => +(b.climb * b.dive).toFixed(3)),
      openers: [0, 3, 6, 10].map((i) => [planes[i].climb, planes[i].dive]),
    };
  });
  for (let t = 1; t < 4; t++) d.caps[t].forEach((cap, n) => expect(cap).toBeGreaterThan(d.caps[t - 1][n]));
  expect(d.speeds).toHaveLength(1);
  expect(d.tanks).toHaveLength(1);
  for (const x of d.trade) {
    expect(x).toBeGreaterThan(0.97);
    expect(x).toBeLessThan(1.03);
  }
  expect(d.openers).toEqual(Array(4).fill([1, 1])); // every tier opens with an even plane
  await game.expectHealthy();
});

test('health is two bars with no armor, one more a level, as far as the plane can carry', async ({
  page,
}) => {
  const bars = async (save, diff = 'steady') => {
    const ctx = await page.context().browser().newContext();
    const p = await ctx.newPage();
    await openGame(p, save);
    const n = await p.evaluate((diff) => {
      window.setDifficulty(diff);
      window.startLevel(0);
      return window.FF.p().hpMax;
    }, diff);
    await ctx.close();
    return n;
  };
  const all = { armor: 4, fuel: 4, wings: 4, magnet: 4, engine: 3 };
  expect(await bars({})).toBe(2);
  expect(await bars({ up: { armor: 1 } })).toBe(3);
  // Four levels bought, but a plane of the first tier carries one.
  expect(await bars({ up: all })).toBe(3);
  expect(await bars({ up: all, owned: 3 })).toBe(4);
  expect(await bars({ up: all, owned: 10 })).toBe(6);
  // The best plane is owned but the Glider is flown: the Glider's limit applies.
  expect(await bars({ up: all, owned: 10, fly: 0 })).toBe(3);
  expect(await bars({}, 'brave')).toBe(1);
  expect(await bars({ up: all, owned: 10 }, 'brave')).toBe(5);
});

test('with two bars a bump takes half and a serpent ends the flight', async ({ page }) => {
  const game = await openGame(page);
  const r = await page.evaluate(() => {
    const FF = window.FF;
    window.startLevel(0);
    FF.launch(-150, 100);
    FF.hurt('bee');
    const afterBee = FF.p().hp;
    FF.p().inv = 0;
    FF.p().hp = FF.p().hpMax;
    FF.hurt('rear');
    return { afterBee, afterSerpent: FF.p().hp };
  });
  expect(r).toEqual({ afterBee: 1, afterSerpent: 0 });
  await game.expectHealthy();
});

test('stories seven to nine ask for the second tier and the last for the third; the map says so', async ({
  page,
}) => {
  const game = await openGame(page, { open: 9 });
  /** True if story `i` starts when asked for. */
  const tryLevel = (i) =>
    page.evaluate((i) => {
      window.startLevel(0);
      window.startLevel(i);
      return window.FF.view().level === i;
    }, i);
  expect(await tryLevel(5)).toBe(true);
  expect(await tryLevel(6)).toBe(false);
  await expect(page.locator('#toast')).toContainText('needs a stronger plane: the Red Biplane');
  await page.evaluate(() => window.openCol('map'));
  await expect(page.locator('#map .mapstop.short')).toHaveCount(4);
  await expect(page.locator('#map .mapstop.short >> nth=0')).toContainText('Needs the Red Biplane');
  await expect(page.locator('#map .mapstop.short >> nth=3')).toContainText('Needs the Gold Biplane');
  await page.evaluate(() => (window.FF.g().owned = 3));
  expect(await tryLevel(8)).toBe(true);
  expect(await tryLevel(9)).toBe(false);
  await page.evaluate(() => (window.FF.g().owned = 6));
  expect(await tryLevel(9)).toBe(true);
  await game.expectHealthy();
});

test('the Glider has no boost; a plane with an engine has a button that spends one', async ({ page }) => {
  const game = await openGame(page, { owned: 3, up: { engine: 1 } });
  const fly = (plane) =>
    page.evaluate((plane) => {
      const FF = window.FF;
      window.show('title');
      FF.g().fly = plane;
      window.startLevel(0);
      FF.launch(-150, 100);
      FF.tick(2);
      return FF.p().charges;
    }, plane);
  expect(await fly(0)).toBe(0);
  await expect(page.locator('#boostbtn')).toBeHidden();
  expect(await page.evaluate(() => window.FF.boost())).toBe(false);

  expect(await fly(3)).toBe(2); // one with the engine, one more for its first level
  await expect(page.locator('#boostbtn')).toBeVisible();
  await expect(page.locator('#boostbtn span i.on')).toHaveCount(2);
  const box = await page.locator('#boostbtn').boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(60);
  // Pressing it boosts, and is not a hold to climb.
  await page.locator('#boostbtn').dispatchEvent('pointerdown');
  const r = await page.evaluate(() => {
    const FF = window.FF,
      before = FF.p().vx;
    FF.tick(20);
    return {
      boosting: FF.p().boost > 0,
      faster: FF.p().vx > before,
      charges: FF.p().charges,
      hold: !!FF.game.touch,
    };
  });
  expect(r).toEqual({ boosting: true, faster: true, charges: 1, hold: false });
  expect(await page.evaluate(() => window.FF.boost())).toBe(false); // not while one is going
  await page.evaluate(() => window.FF.tick(1));
  await expect(page.locator('#boostbtn span i.on')).toHaveCount(1);
  await game.expectHealthy();
});

test('the first flight that falls short always leaves enough for the first armor, once', async ({ page }) => {
  const game = await openGame(page);
  const crash = () =>
    page.evaluate(() => {
      const FF = window.FF;
      window.startLevel(0);
      FF.launch(-150, 100);
      FF.tick(30);
      FF.p().hp = 0;
      for (let i = 0; i < 900 && FF.st() !== 'done'; i++) FF.tick(1);
      return { st: FF.st(), b: FF.g().b };
    });
  const first = await crash();
  expect(first).toEqual({ st: 'done', b: 100 });
  await expect(page.locator('#endc')).toContainText('A gift to get you started');
  await expect(page.locator('#endbuy')).toContainText('Plane Armor 1 · 100');
  await page.locator('#endbuy').click();
  expect(await page.evaluate(() => [window.FF.g().up.armor, window.FF.g().b])).toEqual([1, 0]);
  const second = await crash();
  expect(second.b).toBeLessThan(30); // only what the short flight earned
  await game.expectHealthy();
});
