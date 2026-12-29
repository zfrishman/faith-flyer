// The two difficulty levels (data/difficulty.js): Steady is the game as tuned, Brave flies
// the same with more hazards, fewer hearts and dearer bumps; the choice is saved, a flight keeps
// the level it started on, and each story remembers the best medal it was finished with.
import { test, expect } from '@playwright/test';

const M = 8; // world pixels per metre (data/constants.js)
const SAVE = {
  open: 9,
  owned: 6, // a plane of the third tier, which every story accepts
  fly: 0,
  hint: true,
  fuelTip: true,
  grabTip: true,
  holdTip: true,
  muted: true,
  eco: 2,
  tips: { snake: true, bolt: true, heat: true, heal: true },
};

/** Opens the game. The save is written only if there is none, so a reload keeps what was played. */
async function openGame(page, save = SAVE) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console error: ' + m.text());
  });
  await page.addInitScript((s) => {
    if (s && !localStorage.getItem('ff')) localStorage.setItem('ff', JSON.stringify(s));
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

/**
 * Starts story `level` on difficulty `diff` and measures it: the plane's cruising speed as the
 * flight starts, the first gap between hazards, and what the game's own data says they should
 * be on Steady.
 */
const measure = (page, level, diff) =>
  page.evaluate(
    async ([level, diff, M]) => {
      const { planeBase } = await import('/src/data/planes.js');
      const { LEVELS } = await import('/src/data/levels.js');
      const { THINGS } = await import('/src/flight/things.js');
      const { hitBars } = await import('/src/flight/plane-stats.js');
      const G = window.FF.g();
      window.setDifficulty(diff);
      window.startLevel(level);
      const bad = window.FF.items()
        // (Eden's grass stands at the same two spots on every level, so it is left out of the gaps.)
        .filter((it) => THINGS[it.k] && THINGS[it.k].bad && it.k !== 'grass')
        .map((it) => it.x0 ?? it.x)
        .sort((a, b) => a - b);
      const out = {
        flying: window.FF.diff().id,
        speed: window.FF.p().vx,
        baseSpeed: planeBase(G.fly).speed + G.up.engine * 0.7,
        gap: (bad[1] - bad[0]) / M,
        baseGap: LEVELS[level].hazGap,
        hazards: bad.length,
        hit: hitBars('rear'),
        bars: window.FF.p().hpMax,
        hitCost: window.FF.diff().hitCost,
      };
      window.show('title');
      return out;
    },
    [level, diff, M],
  );

/** Starts story `n`, jumps to its gate and runs the game until the finish story card. */
const finishLevel = (page, n) =>
  page.evaluate((n) => {
    const FF = window.FF;
    window.startLevel(n);
    FF.launch(-150, 100);
    FF.jump((FF.view().len - 125) * 8, 300);
    for (let i = 0; i < 60 * 30 && FF.st() !== 'win'; i++) FF.tick(1);
    return FF.st();
  }, n);

const medals = (page) =>
  page.evaluate(async () => {
    const { bestMedal } = await import('/src/core/save.js');
    return Array.from({ length: 10 }, (_, i) => bestMedal(i));
  });

/** Puts the switch on the home screen, as the title screen will. */
const mount = (page) =>
  page.evaluate(async () => {
    const { mountDifficultySwitch } = await import('/src/ui/difficulty.js');
    let slot = document.getElementById('diffslot');
    if (!slot) {
      slot = document.createElement('span');
      slot.id = 'diffslot';
      document.querySelector('#title .card').prepend(slot);
    }
    mountDifficultySwitch(slot);
  });

test('a new player and a save from before difficulty both start on Steady', async ({ page }) => {
  const game = await openGame(page, null);
  expect(await page.evaluate(() => window.getDifficulty())).toBe('steady');
  expect(await page.evaluate(() => window.FF.g().diff)).toBe('steady');
  expect(await page.evaluate(() => window.FF.diff().id)).toBe('steady');
  expect(await medals(page)).toEqual(Array(10).fill(0));
  await game.expectHealthy();
});

test('an unknown saved level falls back to Steady, and an unknown choice is ignored', async ({ page }) => {
  const game = await openGame(page, { ...SAVE, diff: 'impossible' });
  expect(await page.evaluate(() => window.getDifficulty())).toBe('steady');
  expect(await page.evaluate(() => window.setDifficulty('nope'))).toBe('steady');
  expect(await page.evaluate(() => window.setDifficulty('brave'))).toBe('brave');
  await game.expectHealthy();
});

for (const level of [0, 5, 9]) {
  test(`story ${level + 1}: Brave flies like Steady, with more hazards, fewer hearts and dearer bumps`, async ({
    page,
  }) => {
    const game = await openGame(page);
    const steady = await measure(page, level, 'steady');
    const brave = await measure(page, level, 'brave');
    expect(steady.flying).toBe('steady');
    // The plane's own number times the game's pace (PACE in flight/plane-stats.js), and
    // nothing else: a level of difficulty never changes how the plane flies.
    expect(steady.speed).toBeCloseTo(steady.baseSpeed * 1.15 + 4.5, 10);
    expect(steady.hit).toBe(2); // bars a serpent costs
    expect(steady.bars).toBe(2); // a plane with no armor
    // Eden places its hazards by hand; every other story's first gap is the record's hazGap,
    // stretched by the calm opening scene (LEVEL_SHAPE[0] in flight/world.js).
    if (level > 0) expect(steady.gap).toBeCloseTo(steady.baseGap * 1.3, 6);

    expect(brave.flying).toBe('brave');
    expect(brave.speed).toBe(steady.speed);
    // (Eden opens with grass that stands in the same place on both levels, so its first gap is the same.)
    if (level > 0) expect(brave.gap).toBeLessThan(steady.gap);
    expect(brave.hazards).toBeGreaterThan(steady.hazards);
    expect(brave.bars).toBe(1);
    expect(brave.hitCost).toBeGreaterThan(steady.hitCost);
    await game.expectHealthy();
  });
}

test('fuel burns the same on both levels', async ({ page }) => {
  const game = await openGame(page);
  const burn = (diff) =>
    page.evaluate((diff) => {
      const FF = window.FF;
      window.setDifficulty(diff);
      window.startLevel(1);
      FF.launch(-150, 100);
      FF.hold(false);
      const before = FF.p().fuel;
      FF.tick(1);
      const used = before - FF.p().fuel;
      window.show('title');
      return used;
    }, diff);
  const steady = await burn('steady');
  // One step is 1/60 s; the launch assist counts as climbing, which burns 8 a second,
  // times the game's pace (PACE in flight/plane-stats.js).
  expect(steady).toBeCloseTo((8 * (1.15 + 4.5 / 6.1)) / 60, 10);
  expect(await burn('brave')).toBe(steady);
  await game.expectHealthy();
});

for (const size of [
  { name: 'phone', width: 900, height: 420 },
  { name: 'tablet', width: 1180, height: 820 },
]) {
  test(`the switch on a ${size.name}: two big buttons, the choice is saved and survives a reload`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const game = await openGame(page);
    await mount(page);
    await mount(page); // drawing it again must not double anything
    const buttons = page.locator('#diffslot .diffb');
    await expect(buttons).toHaveCount(2);
    await expect(buttons).toHaveText(['✈️Steady', '⚡Brave']);
    await expect(page.locator('#diffslot .diffb.on')).toHaveText('✈️Steady');
    // The ids behind the names have not changed.
    expect(await buttons.evaluateAll((els) => els.map((b) => b.dataset.diff))).toEqual(['steady', 'brave']);
    // A phone on its side has a slim banner: the switch is 34 px tall there, its buttons 30 or more.
    const slim = size.height <= 420;
    for (const b of await buttons.all()) {
      const box = await b.boundingBox();
      expect.soft(box.height).toBeGreaterThanOrEqual(slim ? 30 : 44);
      expect(box.width).toBeGreaterThanOrEqual(60);
      expect(await b.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(13);
    }
    const whole = await page.locator('#diffslot .diffsw').boundingBox();
    expect(whole.width).toBeGreaterThanOrEqual(160);
    expect(whole.width).toBeLessThanOrEqual(320);
    expect(whole.height).toBeGreaterThanOrEqual(slim ? 34 : 50);
    expect(whole.height).toBeLessThanOrEqual(slim ? 40 : 58);

    await buttons.nth(1).click();
    await expect(page.locator('#diffslot .diffb.on')).toHaveCount(1);
    await expect(page.locator('#diffslot .diffb.on')).toHaveText('⚡Brave');
    await expect(page.locator('#toast')).toHaveText(/^Brave:/);
    expect(await page.evaluate(() => window.getDifficulty())).toBe('brave');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ff')).diff)).toBe('brave');

    await page.reload();
    await page.waitForFunction(() => window.FF && window.FF.st);
    expect(await page.evaluate(() => window.getDifficulty())).toBe('brave');
    await mount(page);
    await expect(page.locator('#diffslot .diffb.on')).toHaveText('⚡Brave');
    // A choice made in code shows on the switch the next time it is drawn.
    await page.evaluate(() => window.setDifficulty('steady'));
    await mount(page);
    await expect(page.locator('#diffslot .diffb.on')).toHaveText('✈️Steady');
    // Tapping the lit button says what it means, by its new name.
    await page.locator('#diffslot .diffb.on').click();
    await expect(page.locator('#toast')).toHaveText(/^Steady:/);
    await game.expectHealthy();
  });
}

test('changing the level during a flight does not change that flight', async ({ page }) => {
  const game = await openGame(page);
  const r = await page.evaluate(() => {
    const FF = window.FF;
    const world = () =>
      JSON.stringify(FF.items().map((it) => [it.k, Math.round(it.x0 ?? it.x), Math.round(it.y0 ?? it.y)]));
    const cruise = () => {
      FF.hold(false);
      for (let i = 0; i < 240; i++) {
        FF.p().fuel = FF.p().fuelMax;
        FF.p().y = 300;
        FF.p().vy = 0;
        FF.p().inv = 9;
        FF.tick(1);
      }
      return FF.p().vx;
    };
    window.setDifficulty('steady');
    window.startLevel(3);
    FF.launch(-150, 100);
    const before = { world: world(), speed: cruise() };
    window.setDifficulty('brave');
    const after = { world: world(), speed: cruise(), flying: FF.diff().id, chosen: window.getDifficulty() };
    window.startRun();
    FF.launch(-150, 100);
    const next = { flying: FF.diff().id, speed: cruise(), bars: FF.p().hpMax };
    return { before, after, next };
  });
  expect(r.after.chosen).toBe('brave');
  expect(r.after.flying).toBe('steady');
  expect(r.after.world).toBe(r.before.world);
  expect(r.after.speed).toBeCloseTo(r.before.speed, 6);
  expect(r.next.flying).toBe('brave');
  expect(r.next.speed).toBeCloseTo(r.before.speed, 6);
  expect(r.next.bars).toBe(1);
  await game.expectHealthy();
});

test('a Brave finish is a gold medal, pays about half as much again, and is never lowered', async ({
  page,
}) => {
  // Eden's last chapter is open: its gate is the one that finishes the story and wins its medal.
  const game = await openGame(page, { muted: true, eco: 2, hint: true, chap: { eden: 2 } });
  await page.evaluate(() => window.setDifficulty('brave'));
  expect(await finishLevel(page, 0)).toBe('win');
  expect((await medals(page))[0]).toBe(3);
  // Steady pays one blessing for every 100 m of the flight and the gate's prize of 15 (57 for
  // this chapter of 4200 m), plus whatever blessings lie on the way to the gate; Brave pays
  // half as much again for each.
  const base = Math.floor((await page.evaluate(() => window.FF.view().len)) / 100) + 15;
  const brave = await page.evaluate(() => window.FF.g().b);
  expect(brave).toBeGreaterThanOrEqual(Math.floor(base * 1.5));
  // Progress is shared: the next story is open whatever the level.
  expect(await page.evaluate(() => window.FF.g().open)).toBe(1);

  await page.evaluate(() => window.setDifficulty('steady'));
  expect(await finishLevel(page, 0)).toBe('win');
  const steady = (await page.evaluate(() => window.FF.g().b)) - brave;
  expect(steady).toBeGreaterThanOrEqual(base);
  expect(brave / steady).toBeGreaterThan(1.4);
  expect(brave / steady).toBeLessThan(1.6);
  expect(await finishLevel(page, 1)).toBe('win');
  expect((await medals(page)).slice(0, 3)).toEqual([3, 2, 0]);
  expect(await page.evaluate(() => window.FF.g().won)).toEqual({ eden: 3, noah: 2 });

  await page.reload();
  await page.waitForFunction(() => window.FF && window.FF.st);
  expect((await medals(page)).slice(0, 3)).toEqual([3, 2, 0]);
  await game.expectHealthy();
});

test('stories finished before there were levels count as finished on Steady', async ({ page }) => {
  // An old save: three stories finished, the fourth open, the last one finished too.
  const game = await openGame(page, {
    muted: true,
    eco: 2,
    hint: true,
    open: 3,
    stories: ['eden', 'noah', 'abr', 'beth'],
    lb: [5000, 5000, 5000, 1200, 0, 0, 0, 0, 0, 5000],
  });
  const old = await medals(page);
  expect(old.slice(0, 4)).toEqual([2, 2, 2, 0]);
  expect(old.slice(4, 9)).toEqual([0, 0, 0, 0, 0]);
  expect(await page.evaluate(() => window.getDifficulty())).toBe('steady');
  // The same save loaded again is not converted twice, and the level that no longer
  // exists is not a choice: asking for it leaves Steady chosen.
  expect(await page.evaluate(() => window.setDifficulty('gentle'))).toBe('steady');
  expect(await finishLevel(page, 3)).toBe('win');
  await page.reload();
  await page.waitForFunction(() => window.FF && window.FF.st);
  expect((await medals(page)).slice(0, 5)).toEqual([2, 2, 2, 2, 0]);
  await game.expectHealthy();
});

test('a save from when there were three levels keeps what was won on Gentle, as Steady', async ({ page }) => {
  const game = await openGame(page, {
    muted: true,
    eco: 2,
    hint: true,
    open: 2,
    diff: 'gentle',
    won: { eden: 1, noah: 3 },
    rate: { eden: { gentle: 3, steady: 4 }, noah: { brave: 1 } },
  });
  const g = await page.evaluate(() => window.FF.g());
  expect(g.diff).toBe('steady');
  expect(g.won).toMatchObject({ eden: 2, noah: 3 });
  expect(g.rate.eden).toEqual({ steady: 7 });
  expect(g.rate.noah).toEqual({ brave: 1 });
  await game.expectHealthy();
});
