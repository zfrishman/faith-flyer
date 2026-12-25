// The in-flight HUD, the progress track and the blessings: what a child must be able to
// read, tap and follow while flying, at tablet and phone sizes.
import { test, expect } from '@playwright/test';

const SIZES = [
  ['tablet', 1180, 820],
  ['small tablet', 1024, 768],
  ['phone', 844, 390],
  ['small phone', 667, 375],
];

const SAVE = {
  open: 9,
  hint: true,
  grabTip: true,
  fuelTip: true,
  holdTip: true,
  muted: true,
  tips: { snake: true, bolt: true, heat: true, heal: true },
};

async function openGame(page, save = SAVE) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console error: ' + m.text());
  });
  await page.addInitScript((s) => localStorage.setItem('ff', JSON.stringify(s)), save);
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  return {
    async expectHealthy() {
      const frames = await page.evaluate(() => window.FF_ERRORS.map((e) => `frame error: ${e.msg}`));
      expect([...problems, ...frames]).toEqual([]);
    },
  };
}

/** Starts level `n` and lets go of the sling, without waiting for real time. */
const fly = (page, n = 0) =>
  page.evaluate((n) => {
    window.startLevel(n);
    window.FF.launch(-150, 100);
    window.FF.tick(2);
  }, n);

for (const [name, w, h] of SIZES) {
  test(`on a ${name} every HUD button is finger-sized and every word is readable`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const game = await openGame(page);
    await fly(page);
    await page.waitForTimeout(150); // one drawn frame, so the HUD is up to date
    const seen = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect();
      const buttons = [...document.querySelectorAll('#slim button')].map((b) => ({ id: b.id, r: box(b) }));
      let gap = 999;
      for (const a of buttons)
        for (const b of buttons) {
          if (a === b) continue;
          const dx = Math.max(0, Math.max(a.r.left, b.r.left) - Math.min(a.r.right, b.r.right)),
            dy = Math.max(0, Math.max(a.r.top, b.r.top) - Math.min(a.r.bottom, b.r.bottom));
          gap = Math.min(gap, Math.max(dx, dy));
        }
      const sizes = [];
      const walk = document.createTreeWalker(document.getElementById('slim'), NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        const el = n.parentElement;
        if (!n.textContent.trim() || !box(el).width) continue;
        sizes.push(parseFloat(getComputedStyle(el).fontSize));
      }
      const track = box(document.querySelector('.ptrack')),
        row = box(document.querySelector('#slim .cluster'));
      return {
        smallest: Math.min(...buttons.map((b) => Math.min(b.r.width, b.r.height))),
        gap,
        text: Math.min(...sizes),
        offScreen: buttons
          .filter((b) => b.r.left < 0 || b.r.right > innerWidth || b.r.top < 0)
          .map((b) => b.id),
        track: track.width,
        rowBottom: row.bottom,
        togo: document.getElementById('ptogo').textContent,
      };
    });
    expect(seen.smallest).toBeGreaterThanOrEqual(44);
    expect(seen.gap).toBeGreaterThanOrEqual(8);
    expect(seen.text).toBeGreaterThanOrEqual(h < 500 ? 13 : 16);
    expect(seen.offScreen).toEqual([]);
    expect(seen.track).toBeGreaterThanOrEqual(150);
    // The HUD keeps to the strip the sky is laid out under (see flightTop in core/view.js).
    expect(seen.rowBottom).toBeLessThanOrEqual(h < 500 ? 52 : 110);
    expect(seen.togo).toMatch(/^[\d,]+ m to go$/);
    await game.expectHealthy();
  });
}

test('the progress track marks the four scenes and follows the plane to the flag', async ({ page }) => {
  const game = await openGame(page);
  await fly(page, 4);
  const at = async (m) => {
    await page.evaluate((m) => {
      window.FF.jump(m * 8, 300);
      window.FF.p().fuel = window.FF.p().fuelMax;
      window.FF.hold(true);
      window.FF.tick(1);
    }, m);
    await page.waitForTimeout(120);
    return page.evaluate(() => {
      const track = document.querySelector('.ptrack').getBoundingClientRect(),
        plane = document.getElementById('pplane').getBoundingClientRect();
      return {
        plane: (plane.left + plane.width / 2 - track.left) / track.width,
        ticks: [...document.querySelectorAll('#pticks i')].map((i) => parseFloat(i.style.left)),
        scene: document.getElementById('pscene').textContent,
        near: document.getElementById('prog').classList.contains('near'),
      };
    });
  };
  const early = await at(600),
    middle = await at(2600),
    late = await at(4300);
  expect(early.ticks).toHaveLength(3); // three notches make four scenes
  expect(early.ticks[0]).toBeCloseTo((1250 / 4940) * 100, 0);
  expect(early.plane).toBeCloseTo(600 / 4940, 1);
  expect(middle.plane).toBeCloseTo(2600 / 4940, 1);
  expect(late.plane).toBeGreaterThan(middle.plane);
  expect(early.scene).toBe('Camp by the sea');
  expect(middle.scene).toBe('The water stands up');
  expect(late.near).toBe(false);
  await game.expectHealthy();
});

test('500 m from the finish the game says "Almost there!" once, and the finish line ends the flight', async ({
  page,
}) => {
  const game = await openGame(page);
  await fly(page, 0);
  const seen = await page.evaluate(() => {
    const FF = window.FF,
      toast = () => document.getElementById('toast').textContent;
    FF.jump((4940 - 520) * 8, 300);
    FF.p().fuel = FF.p().fuelMax;
    const before = toast();
    let said = 0;
    for (let i = 0; i < 1500 && FF.st() === 'fly'; i++) {
      const p = FF.p();
      p.inv = 9;
      FF.hold(p.y > 320);
      FF.tick(1);
      if (!said && toast().startsWith('Almost there!')) said = Math.round(p.x / 8);
    }
    return { before, said, st: FF.st() };
  });
  expect(seen.before).not.toContain('Almost there!');
  expect(seen.said).toBeGreaterThanOrEqual(4440);
  expect(seen.said).toBeLessThan(4460);
  expect(seen.st).toBe('cut'); // crossing the chequered line starts the finish
  await fly(page, 0);
  await page.evaluate(() => window.FF.jump(4600 * 8, 300));
  await page.waitForFunction(() => document.getElementById('prog').classList.contains('near'));
  await expect(page.locator('#pscene')).toHaveText('Almost there!');
  await game.expectHealthy();
});

test('blessings come in a few large formations, each worth more, and show their worth', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const game = await openGame(page);
  for (let level = 0; level < 10; level++) {
    const world = await page.evaluate((level) => {
      window.startLevel(level);
      const FF = window.FF,
        w = FF.view().w,
        all = FF.items().filter((it) => it.k === 'b');
      let most = 0;
      for (let x = 0; x < 40000; x += 200)
        most = Math.max(most, all.filter((b) => b.x >= x && b.x < x + w).length);
      const worth = [...new Set(all.map((b) => b.v))].sort((a, b) => a - b);
      window.show('title');
      return { count: all.length, most, worth, last: Math.max(...all.map((b) => b.x)) / 8 };
    }, level);
    // There used to be 196 on every level, and 17 on a phone's screen at once.
    expect(world.count).toBeGreaterThan(45);
    expect(world.count).toBeLessThan(80);
    expect(world.most).toBeLessThanOrEqual(10);
    expect(world.worth).toHaveLength(2); // ordinary and big
    expect(world.worth[0]).toBeGreaterThanOrEqual(3);
    expect(world.worth[1]).toBe(world.worth[0] * 2);
    expect(world.last).toBeLessThan(4940);
  }
  await fly(page, 0);
  const got = await page.evaluate(async () => {
    const { game } = await import('/src/core/state.js');
    const FF = window.FF,
      p = FF.p(),
      before = game.runB;
    // Nothing else within reach, so only these two are collected.
    for (const it of FF.items()) if (it.k !== 'fin') it.got = 1;
    FF.items().push({ k: 'b', x: p.x + 10, y: p.y, v: 3 }, { k: 'b', x: p.x + 12, y: p.y, v: 6, big: 1 });
    FF.tick(1);
    return { earned: game.runB - before, plus: p.puffs.filter((f) => f.txt).map((f) => f.txt) };
  });
  expect(got).toEqual({ earned: 9, plus: ['+3', '+6'] });
  await game.expectHealthy();
});

test('no blessing is placed where a hazard reaches', async ({ page }) => {
  const game = await openGame(page);
  const inside = await page.evaluate(async () => {
    const { THINGS, spotOf } = await import('/src/flight/things.js');
    const out = [];
    for (let level = 0; level < 10; level++) {
      window.startLevel(level);
      const things = window.FF.items();
      for (const b of things.filter((it) => it.k === 'b'))
        for (const h of things.filter((it) => THINGS[it.k] && THINGS[it.k].bad && it.k !== 'gust')) {
          if (Math.abs((h.x0 ?? h.x) - b.x) > 40 * 8) continue;
          const s = spotOf(h);
          const top = h.boltLen ? h.y : h.h ? 732 - h.h : s.y - s.r,
            bottom = h.boltLen ? h.y + h.boltLen : h.h ? 732 : s.y + s.r;
          if (b.y > top - 40 && b.y < bottom + 40)
            out.push(`level ${level + 1}: ${h.k} at ${Math.round(b.x / 8)} m`);
        }
      window.show('title');
    }
    return out;
  });
  expect(inside).toEqual([]);
  await game.expectHealthy();
});

for (const [name, w, h] of [SIZES[0], SIZES[2]]) {
  test(`on a ${name} the first-flight card, a toast and the HUD each have their own row`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    const game = await openGame(page, { ...SAVE, grabTip: false });
    await fly(page);
    const rows = async () => {
      await page.evaluate(() => {
        const p = window.FF.p();
        window.FF.items().push({ k: 'heal', x: p.x + 10, y: p.y });
        p.inv = 9;
        window.FF.tick(1); // "Health restored!"
      });
      return page.evaluate(() => {
        const r = (sel) => {
          const b = document.querySelector(sel).getBoundingClientRect();
          return { top: b.top, bottom: b.bottom, on: b.height > 0 };
        };
        return { hud: r('#slim .cluster'), tip: r('#grabtip'), toast: r('#toast'), ok: r('#grabtip button') };
      });
    };
    const withTip = await rows();
    expect(withTip.tip.on).toBe(true);
    expect(withTip.tip.top).toBeGreaterThanOrEqual(withTip.hud.bottom);
    expect(withTip.toast.top).toBeGreaterThanOrEqual(withTip.tip.bottom);
    expect(withTip.ok.bottom - withTip.ok.top).toBeGreaterThanOrEqual(44);
    await page.locator('#grabtip button').click();
    const after = await rows();
    expect(after.tip.on).toBe(false);
    expect(after.toast.top).toBeGreaterThanOrEqual(after.hud.bottom);
    expect(after.toast.top).toBeLessThan(withTip.toast.top);
    await game.expectHealthy();
  });
}

test('a low tank is announced: a message, a beating bar, and again when nearly empty', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const game = await openGame(page);
  await fly(page);
  const state = () =>
    page.evaluate(() => ({
      toast: +document.getElementById('toast').style.opacity ? document.getElementById('toast').textContent : '',
      cls: document.getElementById('fuelhud').className,
    }));
  const setFuel = (share) =>
    page.evaluate((share) => {
      const p = window.FF.p();
      p.y = 300;
      p.fuel = p.fuelMax * share;
      window.FF.tick(2);
    }, share);

  await setFuel(0.6);
  expect((await state()).toast).not.toMatch(/fuel/i);

  await setFuel(0.3);
  await page.waitForTimeout(120);
  let s = await state();
  expect(s.toast).toMatch(/Fuel is low/);
  expect(s.cls).toContain('low');

  await setFuel(0.1);
  await page.waitForTimeout(120);
  s = await state();
  expect(s.toast).toMatch(/Almost out of fuel/);
  expect(s.cls).toContain('crit');

  // A lamp that refills the tank re-arms the warning.
  await setFuel(0.8);
  await setFuel(0.3);
  await page.waitForTimeout(120);
  expect((await state()).toast).toMatch(/Fuel is low/);
  await game.expectHealthy();
});

test('a rainbow is the one power-up: faster for a few seconds and no fuel burned', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const game = await openGame(page);
  await fly(page);
  expect(await page.locator('#boost').count()).toBe(0); // the old boost button is gone
  const seen = await page.evaluate(() => {
    const rains = window.FF.items().filter((it) => it.k === 'rain');
    const p = window.FF.p();
    p.inv = 99;
    window.FF.jump(rains[0].x - 30, rains[0].y);
    window.FF.tick(1);
    const fuel = p.fuel,
      boost = p.boost;
    window.FF.hold(true);
    window.FF.tick(60); // one second of climbing, which would burn 8 fuel
    const burned = fuel - p.fuel,
      fast = p.vx;
    // The same climb once the boost has worn off.
    window.FF.hold(false);
    window.FF.tick(200);
    p.y = rains[0].y;
    window.FF.hold(true);
    window.FF.tick(60);
    return { n: rains.length, boost, burned, calm: p.vx, fast, got: rains[0].got, left: p.boost };
  });
  expect(seen.n).toBe(2);
  expect(seen.got).toBe(1);
  expect(seen.boost).toBeGreaterThan(2.5);
  expect(seen.burned).toBe(0);
  expect(seen.left).toBeLessThanOrEqual(0);
  expect(seen.fast).toBeGreaterThan(seen.calm + 1);
  await game.expectHealthy();
});

test('every story has a healing gift half-way as well as near the end, clear of hazards', async ({ page }) => {
  const game = await openGame(page);
  for (const level of [0, 3, 6, 9]) {
    const heals = await page.evaluate((level) => {
      window.startLevel(level);
      window.FF.launch(-150, 100);
      window.FF.tick(1);
      const p = window.FF.p();
      p.inv = 999;
      const all = window.FF.items();
      return all
        .filter((it) => it.k === 'heal')
        .map((h) => ({
          m: Math.round(h.x / 8),
          // a hazard whose resting place is within reach of the gift
          crowded: all.some(
            (it) => it !== h && 'phase' in it && Math.abs(it.x - h.x) < 120 && Math.abs((it.y || 0) - h.y) < 70,
          ),
        }));
    }, level);
    expect(heals.map((h) => h.m)).toEqual([2500, 4720]);
    expect(heals[0].crowded).toBe(false);
  }
  await game.expectHealthy();
});
