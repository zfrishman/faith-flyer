// Smoke tests: open the real game in a browser and make sure every level, every
// mini-game and every 3-D flight starts and runs without a single error.
// They do not judge whether the game is fun; they catch "it broke".
import { test, expect } from '@playwright/test';

const STORIES = [
  'eden',
  'noah',
  'abraham',
  'joseph',
  'redsea',
  'jericho',
  'david',
  'daniel',
  'jonah',
  'beth',
];
const LEVEL_COUNT = 10;
const WILD = ['eden', 'noah', 'abr', 'joseph', 'redsea'];

// A save with everything unlocked, so each part of the game can be reached directly.
const FULL_SAVE = {
  open: 9,
  b: 500,
  hint: true,
  fuelTip: true,
  grabTip: true,
  muted: true,
  stories: STORIES,
  lb: Array(10).fill(5000),
  best: 5000,
  tips: { snake: true, bolt: true, heat: true, heal: true },
};

/** Opens the game and collects everything that counts as a failure. */
async function openGame(page, save = FULL_SAVE) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console error: ' + m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  page.on('requestfailed', (r) => problems.push('request failed: ' + r.url()));
  if (save) await page.addInitScript((s) => localStorage.setItem('ff', JSON.stringify(s)), save);
  await page.goto('/?playtest&nosw');
  await expect(page.locator('#title')).toHaveClass(/on/);
  await page.waitForFunction(() => window.FF && window.FF.st);
  return {
    problems,
    async expectHealthy() {
      const frames = await page.evaluate(() =>
        window.FF_ERRORS.map((e) => `frame error in "${e.st}": ${e.msg}`),
      );
      expect([...problems, ...frames]).toEqual([]);
    },
  };
}

const state = (page) => page.evaluate(() => window.FF.st());

/** Pull the sling back and let go, like a finger would. */
async function launch(page) {
  await page.mouse.move(420, 200);
  await page.mouse.down();
  await page.mouse.move(300, 280, { steps: 6 });
  await page.mouse.up();
}

/** Tap and drag around the play area the way a child might. */
async function fidget(page, ms) {
  const end = Date.now() + ms;
  let i = 0;
  while (Date.now() < end) {
    const x = 200 + ((i * 137) % 500),
      y = 120 + ((i * 71) % 220);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 90, y + 50, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(120);
    i++;
  }
}

test('the game boots to the title screen', async ({ page }) => {
  const game = await openGame(page, null);
  await page.waitForTimeout(1500);
  await game.expectHealthy();
});

test('a brand-new player can start the first flight from the title screen', async ({ page }) => {
  const game = await openGame(page, null);
  await page.evaluate(() => window.startLevel(0));
  expect(await state(page)).toBe('aim');
  await launch(page);
  expect(await state(page)).toBe('fly');
  await game.expectHealthy();
});

test('a broken save does not stop the game from starting', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ff', '{not json'));
  const game = await openGame(page, null);
  expect(await page.evaluate(() => localStorage.getItem('ff_corrupt'))).toBe('{not json');
  await game.expectHealthy();
});

for (let i = 0; i < LEVEL_COUNT; i++) {
  test(`level ${i + 1} launches and flies`, async ({ page }) => {
    const game = await openGame(page);
    await page.evaluate((n) => window.startLevel(n), i);
    expect(await state(page)).toBe('aim');
    await page.waitForTimeout(400);
    await launch(page);
    expect(await state(page)).toBe('fly');
    const x0 = await page.evaluate(() => window.FF.p().x);
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => window.FF.p().x)).toBeGreaterThan(x0);
    // Skip ahead to make sure the far end of the level builds and draws too.
    await page.evaluate(() => window.FF.jump(30000, 300));
    await page.waitForTimeout(1200);
    await game.expectHealthy();
  });
}

test('every mini-game starts and survives being played', async ({ page }) => {
  test.setTimeout(180_000);
  const game = await openGame(page);
  const ids = await page.evaluate(() => window.FF.games());
  expect(ids.length).toBeGreaterThanOrEqual(10);
  for (let i = 0; i < ids.length; i++) {
    for (const hard of [false, true]) {
      await page.evaluate(([n, h]) => window.FF.play(n, h), [i, hard]);
      await fidget(page, 2200);
      await game.expectHealthy();
      await page.evaluate(() => window.show('title'));
    }
  }
});

for (const id of WILD) {
  test(`3-D flight "${id}" starts and runs`, async ({ page }) => {
    const game = await openGame(page);
    expect(await page.evaluate(() => typeof window.Wild)).toBe('undefined'); // not loaded until needed
    await page.evaluate((w) => window.startWild(w), id);
    await page.waitForFunction(() => window.FF.st() === 'wild');
    await page.mouse.move(450, 210);
    await page.mouse.down();
    await page.mouse.move(520, 180, { steps: 5 });
    await page.waitForTimeout(3000);
    await page.mouse.up();
    await game.expectHealthy();
  });
}

test('the menus open without errors', async ({ page }) => {
  const game = await openGame(page);
  for (const open of ['openMap', 'openShop', 'openBook', 'openTrophies', 'openMinis', 'openStory']) {
    await page.evaluate((fn) => window[fn] && window[fn](), open);
    await page.waitForTimeout(250);
  }
  await game.expectHealthy();
});

test('running out of fuel ends the flight and shows the results', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.startLevel(1));
  await launch(page);
  await page.evaluate(() => {
    const p = window.FF.p();
    p.fuel = 0;
  });
  await page.waitForFunction(() => window.FF.st() === 'done', null, { timeout: 30_000 });
  await expect(page.locator('#end')).toHaveClass(/on/);
  await game.expectHealthy();
});

for (const level of [0, 4, 9]) {
  test(`reaching the end of level ${level + 1} plays the finish and the story`, async ({ page }) => {
    const game = await openGame(page);
    await page.evaluate((n) => window.startLevel(n), level);
    await launch(page);
    await page.evaluate(() => window.FF.jump(39000, 300));
    await page.waitForFunction(() => window.FF.st() !== 'fly', null, { timeout: 30_000 });
    await page.waitForTimeout(6000);
    await game.expectHealthy();
  });
}

test('the shop sells an upgrade and the pause menu opens during a flight', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.openShop());
  const before = await page.evaluate(() => window.FF.g().up.engine);
  await page.evaluate(() => {
    window.FF.g().b = 99999;
    window.buyUp('engine');
  });
  expect(await page.evaluate(() => window.FF.g().up.engine)).toBe(before + 1);
  await page.evaluate(() => window.startLevel(2));
  await launch(page);
  await page.waitForTimeout(500);
  await page.locator('#pause').dispatchEvent('pointerdown');
  await expect(page.locator('#flightmenu')).toHaveClass(/on/);
  await game.expectHealthy();
});

test('the Play button continues with the newest story the player has opened', async ({ page }) => {
  const game = await openGame(page, { open: 3, muted: true, hint: true });
  await expect(page.locator('#playnext')).toHaveText('▶ Play: Joseph');
  await page.locator('#playnext').click();
  expect(await state(page)).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(3);
  await game.expectHealthy();
});

test('switching away during a flight pauses it', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.startLevel(0));
  await launch(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await state(page)).toBe('pause');
  await expect(page.locator('#flightmenu')).toHaveClass(/on/);
  await game.expectHealthy();
});

test('a flight pays blessings for distance even when it ends early', async ({ page }) => {
  const game = await openGame(page, { muted: true, hint: true });
  await page.evaluate(() => window.startLevel(0));
  await launch(page);
  await page.evaluate(() => {
    window.FF.jump(8 * 1000, 300);
    window.FF.p().fuel = 0;
  });
  await page.waitForFunction(() => window.FF.st() === 'done', null, { timeout: 30_000 });
  expect(await page.evaluate(() => window.FF.g().b)).toBeGreaterThanOrEqual(20); // 1000 m is 20 blessings
  await game.expectHealthy();
});
