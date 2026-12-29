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
  owned: 6, // a plane of the third tier, which every story accepts
  fly: 0,
  hint: true,
  grabTip: true,
  fuelTip: true,
  holdTip: true,
  muted: true,
  eco: 2,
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

/**
 * Starts level `n` and lets go of the sling, without waiting for real time. `ch` is the
 * chapter of a story told in chapters; left out, it is the newest one the save has opened
 * (with every story open, as here, that is the story's last chapter).
 */
const fly = (page, n = 0, ch = null) =>
  page.evaluate(
    ([n, ch]) => {
      window.startLevel(n, ch ?? undefined);
      window.FF.launch(-150, 100);
      window.FF.tick(2);
    },
    [n, ch],
  );

/** Every flight in the game as [story, chapter]: one for most stories, three for Eden. */
const allFlights = (page) =>
  page.evaluate(async () => {
    const { LEVELS, chaptersOf } = await import('/src/data/levels.js');
    return LEVELS.flatMap((_, i) => Array.from({ length: chaptersOf(i) }, (_, c) => [i, c]));
  });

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
    // (the finish line is 60 m short of the end of the chapter being flown)
    const finish = FF.view().len - 60;
    FF.jump((finish - 520) * 8, 300);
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
    return { before, said, st: FF.st(), finish };
  });
  expect(seen.before).not.toContain('Almost there!');
  expect(seen.finish).toBe(4140); // Eden's last chapter is 4200 m long
  expect(seen.said).toBeGreaterThanOrEqual(seen.finish - 500);
  expect(seen.said).toBeLessThan(seen.finish - 480);
  expect(seen.st).toBe('cut'); // crossing the chequered line starts the finish
  await fly(page, 0);
  await page.evaluate(() => window.FF.jump((window.FF.view().len - 400) * 8, 300));
  await page.waitForFunction(() => document.getElementById('prog').classList.contains('near'));
  await expect(page.locator('#pscene')).toHaveText('Almost there!');
  await game.expectHealthy();
});

test('blessings come in a few large formations, each worth more, and show their worth', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const game = await openGame(page);
  const flights = await allFlights(page);
  expect(flights).toHaveLength(12);
  for (const [level, chapter] of flights) {
    const world = await page.evaluate(
      ([level, chapter]) => {
        window.startLevel(level, chapter);
        const FF = window.FF,
          w = FF.view().w,
          all = FF.items().filter((it) => it.k === 'b');
        let most = 0;
        for (let x = 0; x < 40000; x += 200)
          most = Math.max(most, all.filter((b) => b.x >= x && b.x < x + w).length);
        const worth = [...new Set(all.map((b) => b.v))].sort((a, b) => a - b);
        window.show('title');
        return {
          count: all.length,
          most,
          worth,
          len: FF.view().len,
          last: Math.max(...all.map((b) => b.x)) / 8 - FF.view().len,
        };
      },
      [level, chapter],
    );
    const where = `story ${level + 1}, chapter ${chapter + 1}`;
    // There used to be 196 on every level, and 17 on a phone's screen at once. A story of
    // 5000 m or more has 45 to 80; Eden's chapters are shorter and laid out by hand (a row
    // over each stretch of grass, under the bird, through each window), so they have fewer
    // in all and now and then one or two more on the screen.
    const short = world.len < 5000;
    expect(world.count, where).toBeGreaterThan(short ? 30 : 45);
    expect(world.count, where).toBeLessThan(80);
    expect(world.count / world.len, where).toBeLessThan(80 / 5000); // no thicker than before
    expect(world.most, where).toBeLessThanOrEqual(short ? 12 : 10);
    expect(world.worth).toHaveLength(2); // ordinary and big
    expect(world.worth[0]).toBeGreaterThanOrEqual(1);
    expect(world.worth[1]).toBe(world.worth[0] * 2);
    expect(world.last).toBeLessThan(-60); // short of the finish line, however long the story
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
    const { chaptersOf } = await import('/src/data/levels.js');
    const out = [];
    for (let level = 0; level < 10; level++)
      for (let chapter = 0; chapter < chaptersOf(level); chapter++) {
        window.startLevel(level, chapter);
        const things = window.FF.items();
        for (const b of things.filter((it) => it.k === 'b'))
          for (const h of things.filter((it) => THINGS[it.k] && THINGS[it.k].bad && it.k !== 'gust')) {
            // Most hazards stand at one spot: a blessing within 40 m of it is looked at. A
            // stretch of grass runs from `x` for its whole width `w`, and hurts nowhere else:
            // a blessing anywhere along it, or within 20 m of either end, is looked at.
            const near =
              h.k === 'grass'
                ? b.x > h.x - 20 * 8 && b.x < h.x + h.w + 20 * 8
                : Math.abs((h.x0 ?? h.x) - b.x) <= 40 * 8;
            if (!near) continue;
            const s = spotOf(h);
            const top = h.boltLen ? h.y : h.h ? 732 - h.h : s.y - s.r,
              bottom = h.boltLen ? h.y + h.boltLen : h.h ? 732 : s.y + s.r;
            if (b.y > top - 40 && b.y < bottom + 40)
              out.push(
                `story ${level + 1}, chapter ${chapter + 1}: a blessing at ${Math.round(b.x / 8)} m is within reach of ${h.k} at ${Math.round((h.x0 ?? h.x) / 8)} m`,
              );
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
        window.FF.tick(1); // the healing toast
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
      toast: +document.getElementById('toast').style.opacity
        ? document.getElementById('toast').textContent
        : '',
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
    const n = rains.length;
    for (const r of rains.slice(1)) r.got = 1; // only the first is flown through here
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
    for (let i = 0; i < 600 && p.boost > 0; i++) {
      p.y = rains[0].y; // kept in the air while the boost runs out
      p.vy = 0;
      window.FF.tick(1);
    }
    p.y = rains[0].y;
    window.FF.hold(true);
    window.FF.tick(60);
    return { n, boost, burned, calm: p.vx, fast, got: rains[0].got, left: p.boost };
  });
  expect(seen.n).toBe(1); // one in each chapter of Eden
  expect(seen.got).toBe(1);
  expect(seen.boost).toBeGreaterThan(3.5); // nearly four seconds
  expect(seen.fast).toBeGreaterThan(seen.calm * 1.3); // and over 30% faster
  expect(seen.burned).toBe(0);
  expect(seen.left).toBeLessThanOrEqual(0);
  expect(seen.fast).toBeGreaterThan(seen.calm + 1);
  await game.expectHealthy();
});

test('every story has a healing gift half-way as well as near the end, clear of hazards', async ({
  page,
}) => {
  const game = await openGame(page);
  const healsOf = (level, chapter) =>
    page.evaluate(
      ([level, chapter]) => {
        window.startLevel(level, chapter);
        window.FF.launch(-150, 100);
        window.FF.tick(1);
        const p = window.FF.p();
        p.inv = 999;
        const all = window.FF.items();
        const falls = all.filter((it) => it.k === 'wfall').map((it) => Math.round(it.x / 8));
        return {
          len: window.FF.view().len,
          lastFall: Math.max(...falls),
          heals: all
            .filter((it) => it.k === 'heal')
            .sort((a, b) => a.x - b.x)
            .map((h) => ({
              m: Math.round(h.x / 8),
              // a hazard whose resting place is within reach of the gift
              crowded: all.some(
                (it) =>
                  it !== h && 'phase' in it && Math.abs(it.x - h.x) < 120 && Math.abs((it.y || 0) - h.y) < 70,
              ),
            })),
        };
      },
      [level, chapter],
    );
  for (const level of [3, 6, 9]) {
    const { heals } = await healsOf(level, 0);
    expect(heals.map((h) => h.m)).toEqual([2500, 4720]);
    expect(heals[0].crowded).toBe(false);
  }
  // Eden is told in three chapters. The two short ones have one fruit, about half-way; the
  // long one has one in its first half and another just before its finale, which opens with
  // the chapter's last waterfall.
  for (const chapter of [0, 1, 2]) {
    const { heals, len, lastFall } = await healsOf(0, chapter);
    const where = `Eden, chapter ${chapter + 1}`;
    expect(heals, where).toHaveLength(chapter === 2 ? 2 : 1);
    expect(heals[0].m / len, where).toBeGreaterThan(chapter === 2 ? 0.25 : 0.4);
    expect(heals[0].m / len, where).toBeLessThan(chapter === 2 ? 0.5 : 0.65);
    if (chapter === 2) {
      expect(heals[1].m / len, where).toBeGreaterThan(0.55);
      expect(heals[1].m, where).toBeLessThan(lastFall);
      expect(heals[1].m, where).toBeGreaterThan(lastFall - 150);
    }
    for (const h of heals) expect(h.crowded, `${where}, the fruit at ${h.m} m`).toBe(false);
  }
  await game.expectHealthy();
});

// ---- stars, the star to carry, and the later power-ups ----

const starSave = { muted: true, eco: 2, hint: true, grabTip: true, open: 9, owned: 6, fly: 0 };

async function openWith(page, save) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('ff')) localStorage.setItem('ff', JSON.stringify(s));
  }, save);
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF);
}

/**
 * Starts story `level` (chapter `ch` of it; left out, the newest one open), catches (or not)
 * its star, and flies through the gate. Returns what was saved.
 */
const flyToGate = (page, level, { star = true, bump = false, bless = false, ch = null } = {}) =>
  page.evaluate(
    ([level, star, bump, bless, ch]) => {
      const FF = window.FF;
      window.startLevel(level, ch ?? undefined);
      FF.launch(-150, 100);
      FF.tick(20);
      // The star first: things far behind the plane are cleared away as it flies on.
      // (In a story with three treasure chests, all three stand in for the star.)
      if (star)
        for (const it of FF.items().filter((i) => i.k === 'star' || i.k === 'gem')) {
          FF.p().inv = 5;
          FF.jump(it.x, it.y);
          FF.tick(2);
        }
      if (bless)
        for (const it of FF.items()
          .filter((i) => i.k === 'b')
          .filter((_, n, all) => bless !== 'most' || n < all.length * 0.7)) {
          FF.p().inv = 5;
          FF.jump(it.x, it.y);
          FF.tick(1);
        }
      const carried = FF.game.star;
      if (bump) {
        FF.p().inv = 0;
        FF.p().shield = 0;
        const bad = FF.items().find(
          (i) => i.k === 'bee' || i.k === 'fall' || i.k === 'pillar' || i.k === 'bird',
        );
        FF.hurt('bee', bad);
      }
      const after = FF.game.star;
      FF.p().inv = 60;
      FF.jump((FF.view().len - 65) * 8, 300);
      for (let i = 0; i < 60 * 30 && FF.st() !== 'win'; i++) FF.tick(1);
      const g = FF.g();
      return {
        carried,
        after,
        st: FF.st(),
        rate: g.rate,
        hi: g.hi,
        gift: g.gift.slice(),
        result: FF.game.result,
        chapter: FF.game.ch,
      };
    },
    [level, star, bump, bless, ch],
  );

test('reaching the gate is one star; the blessings and the carried star are the other two', async ({
  page,
}) => {
  await openWith(page, starSave);
  // Eden's first chapter: each chapter has its own gate, its own stars and its own best score.
  const first = { ch: 0 };
  const plain = await flyToGate(page, 0, { ...first, star: false });
  expect(plain.st).toBe('win');
  expect(plain.chapter).toBe(0);
  expect(plain.rate.eden.steady).toBe(1);
  await expect(page.locator('#storyc .fstar.on')).toHaveCount(1);
  await expect(page.locator('#storyc .fresult')).toContainText(`Score: ${plain.hi.eden} ✨`);

  // Most of the blessings: three stars, and the card says how many were found.
  const full = await flyToGate(page, 0, { ...first, star: true, bless: 'most' });
  expect(full.carried).toBe(1);
  expect(full.rate.eden.steady).toBe(7);
  await expect(page.locator('#storyc .fsticker')).toHaveAttribute('data-sticker', 'off');
  await expect(page.locator('#storyc .fsticker')).toContainText(/Blessings found: \d+ of \d+/);
  expect(full.hi.eden).toBeGreaterThan(plain.hi.eden);
  await expect(page.locator('#storyc .fstar.on')).toHaveCount(3);
  await expect(page.locator('#storyc .newbest')).toHaveCount(1);
  // Stars are kept: a plain finish afterwards takes none away.
  const again = await flyToGate(page, 0, { ...first, star: false });
  expect(again.rate.eden.steady).toBe(7);
  await expect(page.locator('#storyc .fstar.kept')).toHaveCount(2);
  // Every blessing in one finished flight: the sticker, kept with the stars but not one of them.
  const all = await flyToGate(page, 0, { ...first, star: false, bless: true });
  expect(all.rate.eden.steady).toBe(15);
  await expect(page.locator('#storyc .fsticker')).toHaveAttribute('data-sticker', 'on');
  await expect(page.locator('#storyc .fstar')).toHaveCount(3);
  const after = await flyToGate(page, 0, { ...first, star: false });
  expect(after.rate.eden.steady).toBe(15);
  await expect(page.locator('#storyc .fsticker')).toHaveAttribute('data-sticker', 'kept');
  // All of it belongs to that chapter alone: the others have nothing yet.
  expect(after.rate['eden.2']).toBeUndefined();
  expect(after.rate['eden.3']).toBeUndefined();
  expect(Object.keys(after.hi)).toEqual(['eden']);
  // Another chapter earns its own, under its own name, and leaves the first one's alone.
  const last = await flyToGate(page, 0, { ch: 2, star: false });
  expect(last.chapter).toBe(2);
  expect(last.rate['eden.3'].steady).toBe(1);
  expect(last.rate.eden.steady).toBe(15);
  expect(last.hi['eden.3']).toBeGreaterThan(0);
  // Each chapter's page shows its own: the first has all four won on Steady (and nothing on
  // Brave), the middle one nothing, the last one only the gate.
  const won = page.locator('#brief .bslot.won');
  const mode = (id) => page.locator(`#brief .bmodeb[data-mode="${id}"]`);
  await page.evaluate(() => window.openBriefing(0, 0));
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-chapter', '0');
  await expect(page.locator('#brief .bmodeb.on')).toHaveAttribute('data-mode', 'steady');
  await expect(page.locator('#brief .bslot')).toHaveCount(4);
  await expect(won).toHaveCount(4);
  await expect(page.locator('#brief .bslot.won[data-goal="8"]')).toHaveCount(1);
  await mode('brave').click();
  await expect(page.locator('#brief .bmodeb.on')).toHaveAttribute('data-mode', 'brave');
  await expect(won).toHaveCount(0);
  await mode('steady').click();
  await page.evaluate(() => window.openBriefing(0, 1));
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-chapter', '1');
  await expect(won).toHaveCount(0);
  await page.evaluate(() => window.openBriefing(0, 2));
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-chapter', '2');
  await expect(won).toHaveCount(1);
  await expect(page.locator('#brief .bslot.won[data-goal="1"]')).toHaveCount(1);
  // On the map each chapter's stop shows its own stars (3, 0 and 1) and the first its sticker;
  // the flag counts the story's stars over all its chapters: 3 + 0 + 1.
  await page.evaluate(() => window.openMap());
  const stops = page.locator('#map .mapland[data-story="0"] .mapstop');
  await expect(stops).toHaveCount(3);
  for (const [c, stars] of [3, 0, 1].entries())
    await expect(stops.nth(c).locator('.stopstars i.on')).toHaveCount(stars);
  await expect(stops.nth(0).locator('.stopstars .stopsticker[data-sticker="on"]')).toHaveCount(1);
  await expect(page.locator('#map .mapland[data-story="0"] .stopsticker')).toHaveCount(1);
  await expect(page.locator('#map .mapland[data-story="0"] .landname em')).toHaveText('4');
});

test('a story told in one flight shows its sticker on the map', async ({ page }) => {
  await openWith(page, { ...starSave, rate: { noah: { steady: 15 }, abr: { steady: 7 } } });
  // (each of these stories is one stop on its own land)
  const stop = (i) => page.locator(`#map .mapland[data-story="${i}"] .mapstop`);
  await expect(stop(1)).toHaveCount(1);
  await expect(stop(1).locator('.stopstars .stopsticker[data-sticker="on"]')).toHaveCount(1);
  await expect(stop(1).locator('.stopstars i.on')).toHaveCount(3);
  await expect(stop(2).locator('.stopstars i.on')).toHaveCount(3);
  await expect(stop(2).locator('.stopsticker')).toHaveCount(0);
  await expect(page.locator('#map .stopsticker')).toHaveCount(1);
  // The sticker is not a star: the flags count three stars each.
  await expect(page.locator('#map .mapland[data-story="1"] .landname em')).toHaveText('3');
  await expect(page.locator('#map .mapland[data-story="2"] .landname em')).toHaveText('3');
});

test('a bump shakes a carried star loose, but three chests once found are kept', async ({ page }) => {
  await openWith(page, starSave);
  // (Abraham still has a star to carry; Eden and Noah have chests.)
  const steady = await flyToGate(page, 2, { star: true, bump: true });
  expect([steady.carried, steady.after]).toEqual([1, 2]);
  expect(steady.rate.abr.steady & 4).toBe(0);
  // Three treasure chests, once found, are not lost to a bump.
  const eden = await flyToGate(page, 0, { ch: 0, star: true, bump: true });
  expect([eden.carried, eden.after]).toEqual([1, 1]);
  expect(eden.rate.eden.steady & 4).toBe(4);
});

test('the track shows the star: faint while it waits, bright on the plane once caught, grey if dropped', async ({
  page,
}) => {
  await openWith(page, starSave);
  const star = page.locator('#pstar');
  const at = () => star.evaluate((e) => parseFloat(e.style.left));
  await page.evaluate(() => {
    window.startLevel(2);
    window.FF.launch(-150, 100);
    window.FF.tick(20);
  });
  await expect(star).toHaveAttribute('data-s', 'off');
  expect(await at()).toBeCloseTo((3250 / 4940) * 100, 0);
  // Caught: it lights up and from then on rides along with the plane's badge.
  await page.evaluate(() => {
    const FF = window.FF,
      it = FF.items().find((i) => i.k === 'star');
    FF.p().inv = 5;
    FF.jump(it.x, it.y);
    FF.tick(2);
    FF.jump(4000 * 8, 300);
    FF.p().boost = 3; // a rainbow's boost draws round the plane without a frame error
    FF.tick(3);
  });
  await expect(star).toHaveAttribute('data-s', 'on');
  expect(await at()).toBeGreaterThan(78);
  await page.evaluate(() => {
    window.FF.p().inv = 0;
    window.FF.p().shield = 0;
    window.FF.hurt('bee');
  });
  await expect(star).toHaveAttribute('data-s', 'lost');
  expect(await at()).toBeCloseTo((3250 / 4940) * 100, 0);
  expect(await page.evaluate(() => window.FF_ERRORS.length)).toBe(0);
  // Flown past without catching it: greyed as well.
  await page.evaluate(() => {
    window.startLevel(2);
    window.FF.launch(-150, 100);
    window.FF.tick(20);
    window.FF.jump(3400 * 8, 300);
    window.FF.tick(2);
  });
  await expect(star).toHaveAttribute('data-s', 'missed');
});

test('a story with three chests marks the next chest on the track and counts them as found', async ({
  page,
}) => {
  await openWith(page, starSave);
  const mark = page.locator('#pstar');
  const state = await page.evaluate(() => {
    const FF = window.FF;
    window.startLevel(0);
    FF.launch(-150, 100);
    FF.tick(20);
    const gems = FF.items().filter((i) => i.k === 'gem');
    const cols = FF.items().filter(
      (i) => i.k === 'col' || i.k === 'a' || i.k === 't' || i.k === 'star',
    ).length;
    const out = { n: gems.length, cols, at: FF.game.trioAt.slice(), trio: [], finish: FF.view().len - 60 };
    for (const it of gems.slice(0, 2)) {
      FF.p().inv = 5;
      FF.jump(it.x, it.y);
      FF.tick(2);
      out.trio.push([FF.game.trio, FF.game.star]);
    }
    return out;
  });
  expect(state.n).toBe(3);
  expect(state.cols).toBe(0);
  expect(state.trio).toEqual([
    [1, 0],
    [2, 0],
  ]);
  // Two found: the mark waits at the third, and no star yet.
  await expect(mark).toHaveAttribute('data-s', 'off');
  expect(await mark.evaluate((e) => parseFloat(e.style.left))).toBeCloseTo(
    (state.at[2] / state.finish) * 100,
    0,
  );
  expect(state.at[2]).toBeLessThan(state.finish - 200);
  // Flown past the third without it: the star needs another flight.
  await page.evaluate(() => {
    window.FF.p().inv = 60;
    window.FF.jump((window.FF.view().len - 100) * 8, -200);
    window.FF.tick(2);
  });
  await expect(mark).toHaveAttribute('data-s', 'missed');
  expect(await page.evaluate(() => window.FF_ERRORS.length)).toBe(0);
});

test('everything won in a story wins its plane, which flies like the best plane bought', async ({ page }) => {
  await openWith(page, starSave);
  const ark = await page.evaluate(() => window.FF.planes().findIndex((p) => p.name === "Noah's Ark"));
  // The three stars are not enough by themselves: the plane also asks for the sticker.
  const three = await flyToGate(page, 1, { star: true, bless: 'most' });
  expect(three.rate.noah.steady).toBe(7);
  expect(three.gift).toEqual([]);
  await expect(page.locator('#storyc')).not.toContainText('You won the');
  // Every blessing in one flight to the gate, on either level of difficulty, completes it.
  await page.evaluate(() => window.setDifficulty('brave'));
  const r = await flyToGate(page, 1, { star: false, bless: true });
  await page.evaluate(() => window.setDifficulty('steady'));
  expect(r.rate.noah).toEqual({ steady: 7, brave: 11 });
  expect(r.gift).toEqual([ark]);
  await expect(page.locator('#storyc .prize', { hasText: 'You won' })).toHaveText(/You won the Noah's Ark!/);
  await page.evaluate(() => {
    window.openShop();
    document.getElementById('tabplanes').click();
  });
  await page.locator(`#history .era >> nth=${ark}`).click();
  expect(await page.evaluate(() => window.FF.g().fly)).toBe(ark);
  // A story plane cannot be bought and one not yet won says how to win it.
  await expect(page.locator('#history .era.prize').first()).toContainText('Win everything in');
  const speeds = await page.evaluate(async () => {
    const { speed } = await import('./src/flight/plane-stats.js');
    const g = window.FF.g(),
      asArk = speed();
    const was = g.fly;
    g.fly = g.owned;
    const asBought = speed();
    g.fly = was;
    return [asArk, asBought];
  });
  expect(speeds[0]).toBe(speeds[1]);
});

test('power-ups arrive one at a time: rainbow, then the shield, then the magnet', async ({ page }) => {
  await openWith(page, starSave);
  const kinds = (level, chapter = 0) =>
    page.evaluate(
      ([level, chapter]) => {
        window.startLevel(level, chapter);
        return window.FF.items()
          .filter((i) => ['rain', 'shield', 'mag', 'star'].includes(i.k))
          .sort((a, b) => a.x - b.x)
          .map((i) => i.k);
      },
      [level, chapter],
    );
  // Each chapter of Eden has one rainbow and nothing else (Eden's star is its three chests).
  for (const chapter of [0, 1, 2]) expect(await kinds(0, chapter)).toEqual(['rain']);
  expect(await kinds(2)).toEqual(['rain', 'shield', 'star']);
  expect(await kinds(5)).toEqual(['rain', 'mag', 'shield', 'star']);

  // One flight, in the order the plane meets them (things far behind are cleared away).
  const seen = await page.evaluate(() => {
    const FF = window.FF;
    FF.launch(-150, 100);
    FF.tick(20);
    // The magnet draws in a blessing the plane would otherwise miss.
    const mag = FF.items().find((i) => i.k === 'mag');
    FF.p().inv = 60;
    FF.jump(mag.x, mag.y);
    FF.tick(2);
    const b = FF.items().find((i) => i.k === 'b' && !i.got && i.x > FF.p().x + 400);
    FF.jump(b.x - 200, b.y + 250);
    const gap0 = Math.hypot(b.x - FF.p().x, b.y - FF.p().y);
    FF.tick(6);
    const pulled = {
      on: FF.p().mag > 0,
      closer: !!b.got || Math.hypot(b.x - FF.p().x, b.y - FF.p().y) < gap0 - 60,
    };
    // The shield takes one bump and is gone; the next bump hurts.
    const it = FF.items().find((i) => i.k === 'shield');
    FF.jump(it.x, it.y);
    FF.tick(2);
    const on = FF.p().shield > 0,
      hp0 = FF.p().hp;
    FF.p().inv = 0;
    FF.hurt('bee');
    const saved = FF.p().hp === hp0 && !(FF.p().shield > 0);
    FF.p().inv = 0;
    FF.hurt('bee');
    return { pulled, shield: { on, saved, hurtNext: FF.p().hp < hp0 } };
  });
  expect(seen.shield).toEqual({ on: true, saved: true, hurtNext: true });
  expect(seen.pulled).toEqual({ on: true, closer: true });
});

test('a flight shows a handful of story treasures, and a different handful next time', async ({ page }) => {
  await openWith(page, starSave);
  const cols = () =>
    page.evaluate(() => {
      window.startLevel(3);
      return window.FF.items()
        .filter((i) => i.k === 'col')
        .map((i) => Math.round(i.x));
    });
  const a = await cols(),
    b = await cols();
  expect(a.length).toBeGreaterThanOrEqual(5);
  expect(a.length).toBeLessThanOrEqual(8);
  expect(b).not.toEqual(a);
});
