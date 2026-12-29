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
  owned: 6, // a plane of the third tier, which every story accepts
  fly: 0,
  hint: true,
  fuelTip: true,
  grabTip: true,
  muted: true,
  eco: 2,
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
  await expect(page.locator('#map')).toHaveClass(/on/); // the journey map is the home screen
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

test('the game boots to the map, its home screen', async ({ page }) => {
  const game = await openGame(page, null);
  await page.waitForTimeout(1500);
  await game.expectHealthy();
});

test('a brand-new player can start the first flight from the home screen', async ({ page }) => {
  const game = await openGame(page, null);
  await page.locator('#map .mapstop.next .mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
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
    await page.evaluate(() => window.FF.jump((window.FF.view().len - 125) * 8, 300));
    await page.waitForFunction(() => window.FF.st() !== 'fly', null, { timeout: 30_000 });
    await page.waitForTimeout(6000);
    await game.expectHealthy();
  });
}

test('the shop sells an upgrade and the pause menu opens during a flight', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.openShop());
  const before = await page.evaluate(() => window.FF.g().up.armor);
  await page.evaluate(() => {
    window.FF.g().b = 99999;
    window.buyUp('armor');
  });
  expect(await page.evaluate(() => window.FF.g().up.armor)).toBe(before + 1);
  await page.evaluate(() => window.startLevel(2));
  await launch(page);
  await page.waitForTimeout(500);
  await page.locator('#pause').dispatchEvent('pointerdown');
  await expect(page.locator('#flightmenu')).toHaveClass(/on/);
  await game.expectHealthy();
});

test('the Play button continues with the newest story the player has opened', async ({ page }) => {
  const game = await openGame(page, { open: 3, muted: true, eco: 2, hint: true });
  const next = page.locator('#map .mapstop.next');
  await expect(next).toHaveCount(1);
  // (a story told in one flight has its name on its land's flag, not on its stop)
  await expect(page.locator('#map .mapland.here .landname span')).toHaveText('Joseph');
  await expect(page.locator('#map .mapland[data-story="3"] .mapstop.next')).toHaveCount(1);
  await expect(next.locator('.stopinfo')).toHaveText('Play');
  await next.locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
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
  const game = await openGame(page, { muted: true, eco: 2, hint: true });
  await page.evaluate(() => window.startLevel(0));
  await launch(page);
  await page.evaluate(() => {
    window.FF.jump(8 * 1000, 300);
    window.FF.p().fuel = 0;
  });
  await page.waitForFunction(() => window.FF.st() === 'done', null, { timeout: 30_000 });
  expect(await page.evaluate(() => window.FF.g().b)).toBeGreaterThanOrEqual(10); // 1000 m is 10 blessings
  await game.expectHealthy();
});

/**
 * Flies level `n` straight to its gate and waits for the card that follows. `ch` is the
 * chapter; left out, it is the newest one the save has opened.
 */
async function finishLevel(page, n, ch) {
  await page.evaluate(([i, c]) => window.startLevel(i, c ?? undefined), [n, ch ?? null]);
  await launch(page);
  await page.evaluate(() => window.FF.jump((window.FF.view().len - 125) * 8, 300));
  await page.waitForFunction(() => window.FF.st() === 'win', null, { timeout: 30_000 });
}

test('finishing pays at least as much as crashing at the gate, and shows the total', async ({ page }) => {
  const game = await openGame(page, { muted: true, eco: 2, hint: true });
  await finishLevel(page, 0);
  const [paid, len] = await page.evaluate(() => [window.FF.g().b, window.FF.view().len]);
  // A crash at the gate pays one blessing for every 100 m of the chapter (28 for Eden's
  // first, 2800 m); the finish adds the gate's prize of 15 on top.
  expect(len).toBeGreaterThanOrEqual(2000);
  expect(paid).toBeGreaterThanOrEqual(Math.floor(len / 100) + 15);
  await expect(page.locator('#storyc')).toContainText(`Score: ${paid} ✨`);
  await game.expectHealthy();
});

test("the finish card's big button leads to the map, where the next story is ready to play", async ({
  page,
}) => {
  // (Eden's last chapter: its gate is the one that ends the story)
  const game = await openGame(page, { muted: true, eco: 2, hint: true, chap: { eden: 2 } });
  await finishLevel(page, 0);
  const next = page.locator('#storyc button.xl');
  await expect(next).toHaveText('On to the next story ▶'); // (it does not say which)
  await next.click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  expect(await state(page)).toBe('menu');
  const stop = page.locator('#map .mapstop.next');
  await expect(stop).toHaveCount(1);
  await expect(page.locator('#map .mapland.here .landname span')).toHaveText("Noah's Ark");
  await expect(page.locator('#map .mapland[data-story="1"] .mapstop.next')).toHaveCount(1);
  await stop.locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await state(page)).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(1);
  await game.expectHealthy();
});

test('the gate of a chapter opens the next chapter, not the next story, and its card flies straight on', async ({
  page,
}) => {
  const game = await openGame(page, { muted: true, eco: 2, hint: true });
  // A new player has only the first chapter: the others do not start.
  await page.evaluate(() => window.startLevel(0, 1));
  expect(await state(page)).toBe('menu');
  await finishLevel(page, 0);
  expect(await page.evaluate(() => [window.FF.game.ch, window.FF.view().len])).toEqual([0, 2800]);
  // Chapter 2 is open; the next story is not, and the story is not finished.
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('ff')));
  expect(g.chap).toEqual({ eden: 1 });
  expect(g.open).toBe(0);
  expect(g.stories).toEqual([]);
  expect(g.won.eden).toBeUndefined();
  expect(g.rate.eden.steady & 1).toBe(1); // the chapter's own gate star
  expect(g.rate['eden.2']).toBeUndefined();
  // A short card: the chapter's name, its stars, and one big button for the next chapter.
  const card = page.locator('#storyc');
  await expect(card.locator('h2')).toContainText('Morning in the Garden: done!');
  await expect(card.locator('h2')).toContainText('Chapter 1 of 3');
  await expect(card.locator('.fstar')).toHaveCount(3);
  await expect(card.locator('.fstar.on[data-star="1"]')).toHaveCount(1);
  await expect(card).not.toContainText('You finished');
  await expect(card).not.toContainText('Genesis'); // the story's ending waits for the last chapter
  await expect(card.locator('button.xl')).toHaveCount(1);
  const next = card.locator('#nextchapter');
  await expect(next).toHaveText('Chapter 2: The Serpent in the Trees ▶');
  await next.click();
  expect(await state(page)).toBe('aim');
  expect(
    await page.evaluate(() => [window.FF.view().level, window.FF.game.ch, window.FF.view().len]),
  ).toEqual([0, 1, 3200]);
  // On the map the story is still the one to play: its first chapter is done, its second is
  // the stop to play next, its third is locked, and the next story is still a cloud.
  await page.evaluate(() => window.openMap());
  await expect(page.locator('#map .mapland.here .landname span')).toHaveText('Garden of Eden');
  const stops = page.locator('#map .mapland[data-story="0"] .mapstop');
  await expect(stops).toHaveCount(3);
  await expect(stops.nth(0)).toHaveClass(/\bdone\b/);
  await expect(stops.nth(1)).toHaveClass(/\bnext\b/);
  await expect(stops.nth(2)).toHaveClass(/\block\b/);
  await expect(page.locator('#map .mapstop.next .stopname')).toHaveText('The Serpent in the Trees');
  await expect(page.locator('#map .mapstop.done')).toHaveCount(1);
  await expect(page.locator('#map .mapstop')).toHaveCount(4);
  await expect(page.locator('#map .mapstop.fog')).toHaveCount(1);
  await expect(page.locator('#map .mapstop').last()).toHaveClass(/fog/);
  await page.evaluate(() => window.startLevel(1));
  expect(await state(page)).toBe('menu');
  await game.expectHealthy();
});

test('only the gate of the last chapter finishes the story and opens the next one', async ({ page }) => {
  const game = await openGame(page, { muted: true, eco: 2, hint: true, chap: { eden: 1 } });
  // The middle chapter opens the last chapter, and nothing more.
  await finishLevel(page, 0);
  expect(await page.evaluate(() => window.FF.game.ch)).toBe(1);
  let g = await page.evaluate(() => JSON.parse(localStorage.getItem('ff')));
  expect([g.chap.eden, g.open, g.stories]).toEqual([2, 0, []]);
  await expect(page.locator('#nextchapter')).toHaveText('Chapter 3: Leaving the Garden ▶');
  await page.locator('#nextchapter').click();
  expect(await page.evaluate(() => [window.FF.game.ch, window.FF.view().len])).toEqual([2, 4200]);
  // The last chapter: the story is finished, the next story is open, and the ending is told.
  await finishLevel(page, 0, 2);
  g = await page.evaluate(() => JSON.parse(localStorage.getItem('ff')));
  expect(g.open).toBe(1);
  expect(g.stories).toEqual(['eden']);
  expect(g.won.eden).toBe(2);
  expect(g.rate['eden.2'].steady & 1).toBe(1);
  expect(g.rate['eden.3'].steady & 1).toBe(1);
  const card = page.locator('#storyc');
  await expect(card.locator('h2')).toHaveText('You finished Garden of Eden!');
  await expect(card).toContainText('Genesis 3:23');
  await expect(card.locator('#nextchapter')).toHaveCount(0);
  await expect(card.locator('button.xl')).toHaveText('On to the next story ▶');
  // The next story now starts; every chapter of the finished one can be flown again.
  await page.evaluate(() => window.startLevel(1));
  expect(await page.evaluate(() => [window.FF.st(), window.FF.view().level])).toEqual(['aim', 1]);
  await page.evaluate(() => window.startLevel(0, 0));
  expect(await page.evaluate(() => [window.FF.st(), window.FF.view().level, window.FF.game.ch])).toEqual([
    'aim',
    0,
    0,
  ]);
  // Flying an earlier chapter again closes nothing and opens nothing more.
  await finishLevel(page, 0, 0);
  g = await page.evaluate(() => JSON.parse(localStorage.getItem('ff')));
  expect([g.chap.eden, g.open, g.stories]).toEqual([2, 1, ['eden']]);
  await game.expectHealthy();
});

test('leaving a 3-D flight, or its plane picker, returns to Games', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.openMinis());
  await page.locator('#mgwild .mgtile[data-wild="noah"]').click();
  await expect(page.locator('#notec h2')).toHaveText("3-D Noah's Ark");
  await page.locator('#notec button', { hasText: 'Back' }).click();
  await expect(page.locator('#notec .mbar h2')).toHaveText('Games');
  await page.locator('#mgwild .mgtile[data-wild="noah"]').click();
  await page.locator('#notec .planepick button >> nth=0').click();
  await page.waitForFunction(() => window.FF.st() === 'wild');
  await page.evaluate(() => window.Wild.pause());
  await expect(page.locator('#wildpause')).toHaveClass(/on/);
  await page.locator('#wildpause button', { hasText: 'Games' }).click();
  await expect(page.locator('#notec .mbar h2')).toHaveText('Games');
  expect(await state(page)).toBe('menu');
  await game.expectHealthy();
});

test('finishing the last story offers the Trophy Case instead of a next story', async ({ page }) => {
  const game = await openGame(page);
  await finishLevel(page, LEVEL_COUNT - 1);
  await expect(page.locator('#storyc')).toContainText('You finished every story!');
  await page.locator('#storyc button.xl').click();
  await expect(page.locator('#collect')).toHaveClass(/on/);
  await expect(page.locator('#colc .chtab.sel')).toContainText('Trophies');
  await game.expectHealthy();
});

test("a hit costs up to two of the flight's blessings and never goes below zero", async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.startLevel(0));
  await launch(page);
  const seen = await page.evaluate(() => {
    const FF = window.FF;
    const bless = () => parseInt(document.getElementById('bless').textContent, 10);
    const hit = () => {
      const p = FF.p();
      p.inv = 0;
      p.hp = p.hpMax;
      p.vy = 0;
      FF.items().push({ k: 'deb', x: p.x + 10, y: p.y, y0: p.y });
      FF.tick(1);
      return { bless: bless(), toast: document.getElementById('toast').textContent, hits: p.hits };
    };
    const p = FF.p();
    for (let i = 0; i < 5; i++) FF.items().push({ k: 'b', x: p.x + 10, y: p.y });
    FF.tick(1);
    return { start: bless(), a: hit(), b: hit(), c: hit() };
  });
  expect(seen.start).toBe(5);
  expect(seen.a).toEqual({ bless: 3, toast: 'Ouch! −2 ✨', hits: 1 });
  expect(seen.b).toEqual({ bless: 1, toast: 'Ouch! −2 ✨', hits: 2 });
  expect(seen.c).toEqual({ bless: 0, toast: 'Ouch! −1 ✨', hits: 3 });
  const last = await page.evaluate(() => {
    const p = window.FF.p();
    p.inv = 0;
    p.hp = p.hpMax;
    window.FF.items().push({ k: 'deb', x: p.x + 10, y: p.y, y0: p.y });
    window.FF.tick(1);
    return document.getElementById('toast').textContent;
  });
  expect(last).toBe('Ouch!');
  await game.expectHealthy();
});

test('the Flight Report sells the next upgrade and stays on the report', async ({ page }) => {
  const game = await openGame(page, { muted: true, eco: 2, hint: true, b: 500 });
  await page.evaluate(() => window.startLevel(0));
  await launch(page);
  await page.evaluate(() => (window.FF.p().fuel = 0));
  await page.waitForFunction(() => window.FF.st() === 'done', null, { timeout: 30_000 });
  const owned = () =>
    page.evaluate(() => {
      const g = window.FF.g();
      return { b: g.b, levels: Object.values(g.up).reduce((a, n) => a + n, 0) };
    });
  const before = await owned();
  await page.locator('#endbuy').click();
  const after = await owned();
  expect(after.levels).toBe(before.levels + 1);
  expect(after.b).toBeLessThan(before.b);
  await expect(page.locator('#end')).toHaveClass(/on/);
  await expect(page.locator('#endc')).toContainText(`You have ${after.b} ✨`);
  await game.expectHealthy();
});

test('the Workshop has a Fly! button that starts the newest open story', async ({ page }) => {
  const game = await openGame(page, { open: 3, muted: true, eco: 2, hint: true });
  await page.evaluate(() => window.openShop());
  await page.locator('#shopfly').click();
  expect(await state(page)).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(3);
  await game.expectHealthy();
});

/** A save's record of the first `n` different treasures of a story. */
const found = (key, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [key + i, 1]));

test('the mini-game list shows unlock progress, and Back returns to the list', async ({ page }) => {
  const game = await openGame(page, {
    muted: true,
    eco: 2,
    hint: true,
    items: { joseph: found('joseph', 4), abr: found('abr', 10) },
  });
  await page.evaluate(() => window.openMinis());
  // Tiles are in the list by story: 0 Eden, 1 Noah, 2 Abraham (open in this save).
  const tile = (i) => page.locator(`#notec .mgtile[data-game="${i}"]`);
  // Eden has three treasure chests and no collectibles: its game opens with all three stars.
  await expect(tile(0)).toContainText('0 / 3 stars');
  // So has Noah. Abraham still opens with ten of its treasures.
  await expect(tile(1)).toContainText('0 / 3 stars');
  await expect(tile(3)).toContainText('4 / 10 treasures');
  expect(
    await tile(3)
      .locator('.bar > div')
      .evaluate((el) => el.style.width),
  ).toBe('40%');
  await tile(2).click();
  await page.locator('#notec [data-leave]').dispatchEvent('click');
  await expect(page.locator('#notec .mbar h2')).toHaveText('Games');
  await game.expectHealthy();
});

test('the treasure that opens a mini-game says so', async ({ page }) => {
  const game = await openGame(page, { ...FULL_SAVE, items: { noah: found('noah', 9) } });
  await page.evaluate(() => window.startLevel(1));
  await launch(page);
  const said = await page.evaluate(() => {
    const FF = window.FF,
      p = FF.p();
    FF.items().push({ k: 'col', kind: 'noah9', x: p.x + 10, y: p.y });
    FF.tick(1);
    return document.getElementById('toast').textContent;
  });
  expect(said).toBe('Mini-game unlocked!');
  await game.expectHealthy();
});

test('holding to climb for a moment is remembered as learned', async ({ page }) => {
  const game = await openGame(page, { muted: true, eco: 2, hint: true, grabTip: true });
  await page.evaluate(() => window.startLevel(0));
  await launch(page);
  expect(await page.evaluate(() => window.FF.g().holdTip)).toBe(false);
  await page.mouse.move(450, 220);
  await page.mouse.down();
  await page.waitForFunction(() => window.FF.g().holdTip === true, null, { timeout: 10_000 });
  await page.mouse.up();
  await game.expectHealthy();
});

// ---- saved progress is never lost to a bad save ----

const PROGRESS = {
  muted: true,
  eco: 2,
  hint: true,
  open: 3,
  b: 120,
  lb: [5000, 5000, 5000, 900],
  up: { fuel: 2 },
};

async function bootWith(page, store) {
  await page.addInitScript((store) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const k in store) localStorage.setItem(k, store[k]);
  }, store);
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF);
  return page.evaluate(() => ({
    open: window.FF.g().open,
    b: window.FF.g().b,
    bak1: localStorage.getItem('ff_bak1'),
    bak2: localStorage.getItem('ff_bak2'),
    corrupt: localStorage.getItem('ff_corrupt'),
  }));
}

test('a good save is copied to a backup when the game opens, once a day', async ({ page }) => {
  const raw = JSON.stringify(PROGRESS);
  const first = await bootWith(page, { ff: raw });
  expect(first.open).toBe(3);
  expect(first.bak1).toBe(raw);
  // Opening again the same day leaves the backup as it was, even though the save has moved on.
  await page.evaluate(() => {
    localStorage.setItem('ff', JSON.stringify({ ...window.FF.g(), b: 999 }));
  });
  await page.reload();
  await page.waitForFunction(() => window.FF);
  expect(await page.evaluate(() => localStorage.getItem('ff_bak1'))).toBe(raw);
});

test('a save that cannot be read is kept aside and the backup is used', async ({ page }) => {
  const got = await bootWith(page, { ff: '{"open":3,"b":12', ff_bak1: JSON.stringify(PROGRESS) });
  expect([got.open, got.b]).toEqual([3, 120]);
  expect(got.corrupt).toBe('{"open":3,"b":12');
});

test('a missing save comes back from the backup, and an empty save never replaces one', async ({ page }) => {
  const got = await bootWith(page, { ff_bak2: JSON.stringify(PROGRESS) });
  expect([got.open, got.b]).toEqual([3, 120]);
  // A brand-new save has nothing in it, so it is not copied over a backup.
  const page2 = await page.context().newPage();
  await page2.addInitScript(() => {
    if (sessionStorage.getItem('seeded2')) return;
    sessionStorage.setItem('seeded2', '1');
    localStorage.clear();
    localStorage.setItem('ff', '{"muted":true}');
    localStorage.setItem('ff_bak1', '{"open":5,"b":7}');
  });
  await page2.goto('/?nosw&playtest');
  await page2.waitForFunction(() => window.FF);
  expect(await page2.evaluate(() => localStorage.getItem('ff_bak1'))).toBe('{"open":5,"b":7}');
});

test('a save code carries progress to another device, and a damaged code is refused', async ({
  page,
  browser,
}) => {
  await bootWith(page, { ff: JSON.stringify({ ...PROGRESS, rate: { eden: { steady: 7 } } }) });
  // There is no button for this: a grown-up adds ?save to the address.
  await page.goto('/?nosw&playtest&save');
  await expect(page.locator('#notec .bknow')).toContainText('story 4 of 10, 3 stars, 120 blessings');
  const code = await page.evaluate(async () => {
    const { makeSaveCode } = await import('./src/core/save.js');
    return makeSaveCode();
  });
  expect(code).toMatch(/^FF1\.[zj][A-Za-z0-9_-]+\.[a-z0-9]+$/);

  // Another device: a new player, who pastes the code in.
  const other = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await other.addInitScript(() => {
    if (!localStorage.getItem('ff')) localStorage.setItem('ff', '{"muted":true,"eco":2,"hint":true,"b":3}');
  });
  await other.goto(new URL('/?nosw&playtest&save', page.url()).href);
  await other.waitForFunction(() => window.FF);
  // A code with its end missing is refused and nothing changes.
  await other.locator('#bkcode').fill(code.slice(0, -9));
  await other.locator('#bkrestore').click();
  await expect(other.locator('#bkmsg')).toHaveClass(/bad/);
  expect(await other.evaluate(() => window.FF.g().open)).toBe(0);
  // The whole code: asked once, then restored. Line breaks from an email do not matter.
  await other.locator('#bkcode').fill(code.replace(/(.{40})/g, '$1\n'));
  await other.locator('#bkrestore').click();
  await expect(other.locator('#bkmsg')).toContainText('story 4 of 10');
  await expect(other.locator('#bkrestore')).toHaveText('Yes, replace');
  await other.locator('#bkrestore').click();
  await other.waitForFunction(() => window.FF && window.FF.g().open === 3);
  const g = await other.evaluate(() => ({
    b: window.FF.g().b,
    rate: window.FF.g().rate.eden.steady,
    before: localStorage.getItem('ff_before_restore'),
  }));
  expect([g.b, g.rate]).toEqual([120, 7]);
  expect(JSON.parse(g.before).b).toBe(3);
});
