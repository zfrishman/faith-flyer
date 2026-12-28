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
  expect(r.lastBad).toBeLessThan(5200); // the last of the storm is behind before the sky has cleared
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
      const s = FF.items().find((it) => it.k === 'shark' && it.kind === 'blue');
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

test('the flood rises as the flight goes on, and nothing good is left under it', async ({ page }) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const { surfaceY, floorY } = await import('/src/flight/floor.js');
    const FF = window.FF;
    window.setDifficulty('steady');
    window.startLevel(1);
    const good = FF.items().filter((it) => ['b', 'f', 'heal', 'gem', 'rain'].includes(it.k));
    return {
      surface: [2500, 3300, 4100, 4900, 5300].map((m) => Math.round(732 - surfaceY(m * 8))),
      under: [2500, 4900].map((m) => Math.round(floorY(m * 8) - surfaceY(m * 8))),
      drowned: good.filter((it) => it.y > surfaceY(it.x) - 60).map((it) => `${it.k}@${Math.round(it.x / 8)}`),
      skim: good.filter((it) => it.skim).length,
      skimUp: good.filter((it) => it.skim).map((it) => Math.round(surfaceY(it.x) - it.y)),
    };
  });
  // 100 units of water at first; from 3,300 m it climbs to 310 and stays there to the end of the storm.
  expect(r.surface[0]).toBe(100);
  expect(r.surface[1]).toBe(100);
  expect(r.surface[2]).toBeGreaterThan(160);
  expect(r.surface[3]).toBe(310);
  expect(r.surface[4]).toBe(310);
  expect(r.under).toEqual([36, 36]); // a plane with no power goes under a little before its flight ends
  expect(r.drowned).toEqual([]);
  // Four rows of five blessings skim the waves, low enough to mean coming down for them.
  expect(r.skim).toBe(20);
  expect(Math.max(...r.skimUp)).toBeLessThan(140);
  await game.expectHealthy();
});

test('three sharks and a whale: the bigger the creature, the higher it leaps', async ({ page }) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const { SEA_KINDS, sharkBody } = await import('/src/render/noah-hazards.js');
    const { surfaceY } = await import('/src/flight/floor.js');
    const FF = window.FF;
    window.setDifficulty('steady');
    window.startLevel(1);
    const top = FF.view().top,
      all = FF.items().filter((it) => it.k === 'shark');
    const out = {
      order: Object.keys(SEA_KINDS),
      colours: new Set(Object.values(SEA_KINDS).map((K) => K.top)).size,
    };
    out.kinds = out.order.map((kind) => {
      const s = all.find((it) => it.kind === kind),
        surf = surfaceY(s.x0);
      // Half-way through its leap it is at the top: how high its back is, and how thick it is.
      s.go = FF.game.t - SEA_KINDS[kind].steps / 2;
      const body = sharkBody(s),
        back = Math.min(...body.map((c) => c.y - c.r));
      s.go = null;
      return {
        kind,
        n: all.filter((it) => it.kind === kind).length,
        size: SEA_KINDS[kind].size,
        share: +((surf - back) / (surf - top)).toFixed(2),
        r: Math.round(body[0].r),
      };
    });
    out.first = all[0].kind;
    out.whaleAt = Math.round(all.find((it) => it.kind === 'whale').x0 / 8);
    return out;
  });
  expect(r.order).toEqual(['little', 'blue', 'great', 'whale']);
  expect(r.colours).toBe(4);
  expect(r.kinds.map((k) => k.share)).toEqual([0.26, 0.4, 0.54, 0.66]);
  for (let i = 1; i < r.kinds.length; i++) {
    expect(r.kinds[i].size).toBeGreaterThan(r.kinds[i - 1].size);
    expect(r.kinds[i].r).toBeGreaterThan(r.kinds[i - 1].r);
  }
  for (const k of r.kinds) expect(k.n).toBeGreaterThan(0);
  expect(r.first).toBe('little'); // the smallest is met first
  expect(r.whaleAt).toBeGreaterThan(4400); // the whale is kept for the end, when the water is highest
  await game.expectHealthy();
});

test('touching the water costs a bar and throws the plane back up; with no power left it ends the flight', async ({
  page,
}) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const { surfaceY } = await import('/src/flight/floor.js');
    const FF = window.FF;
    window.setDifficulty('steady');
    const start = () => {
      window.startLevel(1);
      FF.launch(-150, 80);
      FF.tick(20);
      FF.game.things = FF.items().filter((it) => it.k === 'fin');
      FF.jump(2400 * 8, surfaceY(2400 * 8) - 200);
      FF.p().inv = 0;
    };
    // Let go and sink into the water.
    start();
    const P = FF.p(),
      hp = P.hp;
    let touched = 0,
      deepest = -999;
    for (let i = 0; i < 200 && P.hp === hp; i++) FF.tick(1);
    const after = { lost: hp - P.hp, why: P.last, vy: P.vy, st: FF.st(), stun: P.stun > 1 };
    // Keep sinking: it comes down on the water again and is hurt again, dazed or not.
    for (let i = 0; i < 400 && FF.st() === 'fly' && P.hp > 0; i++) {
      FF.tick(1);
      deepest = Math.max(deepest, P.y - surfaceY(P.x));
      if (P.hp < hp - 1) touched = 1;
    }
    // A fresh plane above the water is not touched.
    start();
    FF.hold(true);
    const hp2 = FF.p().hp;
    FF.tick(60);
    const high = hp2 - FF.p().hp;
    // No fuel: it goes under and the flight is over.
    start();
    FF.hold(false);
    FF.p().fuel = 0;
    for (let i = 0; i < 900 && FF.st() === 'fly'; i++) FF.tick(1);
    return { after, touched, deepest: Math.round(deepest), high, dry: FF.st() };
  });
  expect(r.after.lost).toBe(1);
  expect(r.after.why).toBe('water');
  expect(r.after.vy).toBeLessThan(0); // thrown back up
  expect(r.after.st).toBe('fly'); // the flight goes on
  expect(r.after.stun).toBe(true);
  expect(r.touched).toBe(1); // staying in the water costs another
  expect(r.deepest).toBeLessThan(0); // and a plane with power is never under the surface
  expect(r.high).toBe(0);
  expect(r.dry).not.toBe('fly');
  await game.expectHealthy();
});

test('a close call pays: just under the lightning earns a bonus, far below earns none, a hit earns none', async ({
  page,
}) => {
  const game = await openGame(page);
  const r = await page.evaluate(() => {
    const FF = window.FF;
    window.setDifficulty('steady');
    const fly = (below) => {
      window.startLevel(1);
      FF.launch(-150, 80);
      FF.tick(20);
      const c = FF.items().find((it) => it.k === 'storm' && !it.low);
      FF.game.things = FF.items().filter((it) => it === c || it.k === 'fin');
      const y = c.y + c.boltLen + below;
      FF.jump(c.x - 500, y);
      FF.p().inv = 0;
      const before = FF.game.runB;
      for (let i = 0; i < 110; i++) {
        FF.p().y = y;
        FF.p().vy = 0;
        FF.tick(1);
      }
      return { calls: FF.game.closeCalls, gain: FF.game.runB - before, hit: FF.p().last || '' };
    };
    return { near: fly(30), far: fly(200), hit: fly(-60) };
  });
  expect(r.near).toEqual({ calls: 1, gain: r.near.gain, hit: '' });
  expect(r.near.gain).toBeGreaterThan(0);
  expect(r.far.calls).toBe(0);
  expect(r.hit.hit).toBe('storm');
  expect(r.hit.calls).toBe(0);
  await game.expectHealthy();
});
