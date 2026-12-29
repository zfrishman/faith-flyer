// The journey map is the home screen: a banner, ten stops, and three doors (Workshop,
// Collection, Games). A story is a picture once the player has reached it; the next one is a
// cloud with a question mark, and the ones beyond are not shown at all. These tests hold the
// promises the map makes to a child holding a tablet or a phone sideways: the game opens on
// it, the stop to play next is in view and starts the story, nothing needs up-and-down
// scrolling, the doors are always there, every button is big enough for a finger, a cloud
// says what uncovers it, and after a finish the plane flies on.
import { test, expect } from '@playwright/test';

const BASE = { hint: true, fuelTip: true, grabTip: true, holdTip: true, muted: true, eco: 2 };
const SAVES = {
  'a new player': { ...BASE, open: 0 },
  'mid-game': {
    ...BASE,
    open: 4,
    lb: [5000, 5000, 5000, 5000, 1200],
    items: { eden: { fig: 2, grapes: 1, pom: 3 } },
  },
  'everything finished': {
    ...BASE,
    open: 9,
    lb: Array(10).fill(5000),
    stories: ['eden', 'noah', 'abraham', 'joseph', 'redsea', 'jericho', 'david', 'daniel', 'jonah', 'beth'],
  },
};
const LEVEL_NAMES = [
  'Garden of Eden',
  "Noah's Ark",
  'Abraham',
  'Joseph',
  'Red Sea',
  'Jericho',
  'David & Goliath',
  'Daniel',
  'Jonah',
  'Bethlehem',
];
const SIZES = [
  ['tablet', 1180, 820],
  ['small tablet', 1024, 768],
  ['phone', 844, 390],
  ['small phone', 667, 375],
];

/** Opens the game with a save: it starts on the map. Returns the list of things that went wrong. */
async function openMapWith(page, save) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console error: ' + m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  await page.addInitScript((s) => localStorage.setItem('ff', JSON.stringify(s)), save);
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  await expect(page.locator('#map')).toHaveClass(/on/);
  return problems;
}

for (const [sizeName, width, height] of SIZES) {
  for (const [saveName, save] of Object.entries(SAVES)) {
    test(`the map fits a ${sizeName} for ${saveName}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const problems = await openMapWith(page, save);
      // Every picture has arrived (lazy ones as they come into view).
      await page.waitForFunction(() =>
        [...document.querySelectorAll('#map .stoppic > img')].every(
          (im) => !im.complete || im.naturalWidth > 0,
        ),
      );
      const m = await page.evaluate(() => {
        const inView = (el) => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
        };
        const track = document.querySelector('#map .maptrack');
        const card = document.querySelector('#mapc');
        const every = [...document.querySelectorAll('#map .mapstop')];
        // (stories beyond the next one are in the page but not shown)
        const shown = (el) => el.getBoundingClientRect().width > 0;
        const stops = every.filter(shown);
        const here = document.querySelector('#map .mapstop.next') || stops[stops.length - 1];
        const taps = [...document.querySelectorAll('#map button')].filter(shown).map((b) => {
          const r = b.getBoundingClientRect();
          return {
            t: b.textContent.trim(),
            w: r.width,
            h: r.height,
            l: r.left,
            r: r.right,
            u: r.top,
            d: r.bottom,
          };
        });
        let gap = Infinity;
        for (let i = 0; i < taps.length; i++)
          for (let j = i + 1; j < taps.length; j++) {
            const a = taps[i],
              b = taps[j];
            const dx = Math.max(0, Math.max(a.l, b.l) - Math.min(a.r, b.r)),
              dy = Math.max(0, Math.max(a.u, b.u) - Math.min(a.d, b.d));
            gap = Math.min(gap, Math.max(dx, dy));
          }
        const texts = [];
        const walk = document.createTreeWalker(document.querySelector('#map'), NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());)
          if (n.textContent.trim()) texts.push(parseFloat(getComputedStyle(n.parentElement).fontSize));
        return {
          stops: every.length,
          shown: stops.length,
          clouds: stops.filter((s) => s.classList.contains('fog')).length,
          upDown: Math.max(track.scrollHeight - track.clientHeight, card.scrollHeight - card.clientHeight),
          sideways: track.scrollWidth - track.clientWidth,
          // nothing in the journey is cut off at the bottom of its strip
          cut: stops.filter(
            (s) => s.getBoundingClientRect().bottom > track.getBoundingClientRect().bottom + 1,
          ).length,
          hereInView: inView(here.querySelector('.mapnode')),
          allInView: stops.every(inView),
          bar: [...document.querySelectorAll('#map .mapbar button')].map((b) => [
            b.textContent.trim(),
            inView(b),
          ]),
          doorHeight: Math.min(
            ...[...document.querySelectorAll('#map .mapbar button')].map(
              (b) => b.getBoundingClientRect().height,
            ),
          ),
          banner: [...document.querySelectorAll('#map .maphead > *')].every(inView),
          small: taps.filter((b) => Math.min(b.w, b.h) < 44).map((b) => b.t),
          gap,
          minText: Math.min(...texts),
        };
      });
      expect(m.stops).toBe(10);
      // Every story reached, and one cloud for the story after them.
      expect(m.shown).toBe(Math.min(10, save.open + 2));
      expect(m.clouds).toBe(save.open < 9 ? 1 : 0);
      expect(m.upDown).toBe(0);
      expect(m.cut).toBe(0);
      expect(m.hereInView).toBe(true);
      expect(m.bar).toEqual([
        ['Workshop', true],
        ['Collection', true],
        ['Games', true],
      ]);
      expect(m.doorHeight).toBeGreaterThanOrEqual(width >= 1000 ? 56 : 44);
      expect(m.banner).toBe(true);
      expect(m.small).toEqual([]);
      expect(m.gap).toBeGreaterThanOrEqual(8);
      expect(m.minText).toBeGreaterThanOrEqual(width >= 1000 ? 15 : 13);
      if (width >= 1000) {
        // On a tablet the whole journey is on one screen.
        expect(m.sideways).toBe(0);
        expect(m.allInView).toBe(true);
      }
      expect(problems).toEqual([]);
    });
  }
}

test('the stop to play next says Play and starts its story', async ({ page }) => {
  const problems = await openMapWith(page, SAVES['mid-game']);
  const next = page.locator('#map .mapstop.next');
  await expect(next).toHaveCount(1);
  await expect(next.locator('.stopname')).toHaveText('Red Sea');
  await expect(next.locator('.stopinfo')).toHaveText('Play');
  await next.locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await page.evaluate(() => window.FF.st())).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(4);
  expect(problems).toEqual([]);
});

test('finished stops show their stars and best score, and can be played again', async ({ page }) => {
  // Noah has all three stars on Steady and a best score; Eden, told in three chapters, has
  // 3 + 1 + 2 stars (each chapter at its best difficulty); the others have nothing.
  await openMapWith(page, {
    ...SAVES['mid-game'],
    rate: {
      eden: { steady: 7, brave: 1 },
      'eden.2': { steady: 1 },
      'eden.3': { steady: 1, brave: 3 },
      noah: { steady: 7, brave: 1 },
    },
    hi: { noah: 140 },
  });
  const done = page.locator('#map .mapstop.done');
  await expect(done).toHaveCount(4);
  const eden = done.first(),
    noah = done.nth(1);
  await expect(noah.locator('.stopstars i')).toHaveCount(3);
  await expect(noah.locator('.stopstars i.on')).toHaveCount(3);
  await expect(noah.locator('.stopbest')).toHaveText('Best 140 ✨');
  await expect(done.nth(2).locator('.stopstars i.on')).toHaveCount(0);
  // A story in chapters: a pip for each chapter, and its stars out of three a chapter.
  await expect(eden.locator('.stopstars')).toHaveCount(0);
  await expect(eden.locator('.stopchaps i')).toHaveCount(3);
  await expect(eden.locator('.stopchaps i.done')).toHaveCount(3);
  await expect(eden.locator('.stopsum')).toHaveText('6 of 9');
  await expect(eden.locator('.mapnode')).toHaveAttribute('aria-label', /6 of 9 stars/);
  // The banner counts the stars, and does not say how many there are in all.
  await expect(page.locator('#map .mapprog')).toHaveText('9 stars');
  // The stars shown are the chosen difficulty's: on Brave, Noah has only the gate.
  await page.locator('.diffsw [data-diff="brave"]').click();
  await expect(noah.locator('.stopstars.medal3 i.on')).toHaveCount(1);
  await expect(eden.locator('.stopsum')).toHaveText('6 of 9'); // (the best of either level)
  await page.locator('.diffsw [data-diff="steady"]').click();
  await noah.locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await page.evaluate(() => window.FF.view().level)).toBe(1);
});

test('a story in chapters shows which chapter is next while it is being played', async ({ page }) => {
  // Eden's first chapter is done and the second is open.
  await openMapWith(page, {
    ...SAVES['a new player'],
    chap: { eden: 1 },
    rate: { eden: { steady: 3 } },
  });
  const eden = page.locator('#map .mapstop.next');
  await expect(eden.locator('.stopname')).toHaveText('Garden of Eden');
  await expect(eden.locator('.stopchaps i')).toHaveCount(3);
  await expect(eden.locator('.stopchaps i').nth(0)).toHaveClass('done');
  await expect(eden.locator('.stopchaps i').nth(1)).toHaveClass('now');
  await expect(eden.locator('.stopchaps i').nth(2)).toHaveClass('');
  await expect(eden.locator('.stopgo')).toHaveText('Play');
  await expect(eden.locator('.mapnode')).toHaveAttribute('aria-label', 'Play Garden of Eden, chapter 2 of 3');
  // Play leads to the story's page on that chapter, and Fly! flies it.
  await eden.locator('.mapnode').click();
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '1');
  await page.locator('#briefgo').click();
  expect(
    await page.evaluate(() => [window.FF.view().level, window.FF.game.ch, window.FF.view().len]),
  ).toEqual([0, 1, 3200]);
});

test('a locked stop says what uncovers it and does not start', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await openMapWith(page, SAVES['mid-game']);
  const locked = page.locator('#map .mapstop.fog');
  await expect(locked).toHaveCount(5);
  const near = locked.first();
  await expect(near).toHaveClass(/near/);
  await expect(near.locator('.mapnode')).toHaveAttribute('aria-disabled', 'true');
  await expect(near.locator('.mapnode')).toHaveAttribute('aria-label', /Finish Red Sea/);
  // The stop is marked aria-disabled, so the test has to insist; a finger just taps it.
  await near.locator('.mapnode').click({ force: true });
  await expect(page.locator('#map')).toHaveClass(/on/);
  await expect(page.locator('#brief')).not.toHaveClass(/on/);
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  // It says what to finish, and does not give away what is waiting.
  await expect(page.locator('#toast')).toHaveText('Finish Red Sea to see what comes next');
  // Asking the game for a story not yet reached starts nothing either.
  await page.evaluate(() => window.startLevel(5));
  expect(await page.evaluate(() => [window.FF.st(), window.FF.view().level])).toEqual(['menu', 0]);
});

test('stories not yet reached are clouds with no name, and only the next one is shown', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, SAVES['a new player']);
  const names = LEVEL_NAMES.slice(1);
  await expect(page.locator('#map .mapstop')).toHaveCount(10);
  // The story being played is a picture with its name.
  const eden = page.locator('#map .mapstop').first();
  await expect(eden).not.toHaveClass(/fog/);
  await expect(eden.locator('.stoppic > img:not(.stopplane)')).toHaveCount(1);
  await expect(eden.locator('.stopname')).toHaveText('Garden of Eden');
  // The other nine are clouds: no picture, no number, no name, and nothing to start.
  const fog = page.locator('#map .mapstop.fog');
  await expect(fog).toHaveCount(9);
  await expect(fog.locator('.mapcloud')).toHaveCount(9);
  await expect(fog.locator('img')).toHaveCount(0);
  await expect(fog.locator('.stopnum')).toHaveCount(0);
  await expect(fog.locator('.mapnode[aria-disabled="true"]')).toHaveCount(9);
  // Only the next one can be seen: it wears a question mark where its name would be.
  await expect(page.locator('#map .mapstop.fog.near')).toHaveCount(1);
  await expect(fog.nth(0)).toHaveClass(/near/);
  await expect(fog.nth(0)).toBeVisible();
  await expect(fog.nth(0).locator('.stopq')).toHaveText('?');
  await expect(fog.nth(0).locator('.stopname')).toHaveText('? ? ?');
  for (let i = 1; i < 9; i++) await expect(fog.nth(i)).toBeHidden();
  // No story still to come is named anywhere on the map, to the eye or to a screen reader.
  const said = await page.evaluate(() => {
    const map = document.querySelector('#map');
    return map.textContent + [...map.querySelectorAll('[aria-label]')].map((e) => e.ariaLabel).join(' ');
  });
  for (const n of names) expect(said).not.toContain(n);
  // The trail is drawn as far as the cloud and no farther: nothing leads off across the map.
  const trail = await page.evaluate(() => {
    const box = (el) => el.getBoundingClientRect();
    const way = box(document.querySelector('#map .mapway')),
      bed = box(document.querySelector('#map .trailbed')),
      cloud = box(document.querySelector('#map .fog.near .stoppic'));
    return { right: bed.right - way.left, cloud: cloud.right - way.left };
  });
  expect(trail.right).toBeLessThanOrEqual(trail.cloud + 2);
  // Tapping the cloud says what uncovers it.
  await fog.nth(0).locator('.mapnode').click({ force: true });
  await expect(page.locator('#toast')).toHaveText('Finish Garden of Eden to see what comes next');
  expect(problems).toEqual([]);
});

test('the game opens straight on the map, with its banner', async ({ page }) => {
  const problems = await openMapWith(page, { ...SAVES['mid-game'], b: 180, fly: 1, owned: 1 });
  await expect(page.locator('#title')).toHaveCount(0);
  await expect(page.locator('#map .maphead h1')).toHaveText('Faith Flyer');
  await expect(page.locator('#homeplane')).toHaveAttribute('src', 'art/plane-eden-2.webp');
  await expect(page.locator('#homebless')).toHaveText('180');
  await expect(page.locator('#homestories')).toHaveText('4 stars');
  await expect(page.locator('#homestories')).toHaveAttribute('aria-label', '4 stars; 4 stories finished');
  // One Play on the whole screen, at the plane.
  await expect(page.locator('#map .stopgo')).toHaveCount(1);
  await expect(page.locator('#map .mapstop.next .stopplane')).toHaveCount(1);
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  expect(problems).toEqual([]);
});

for (const [sizeName, width, height] of SIZES) {
  test(`the banner keeps room for the difficulty switch on a ${sizeName}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openMapWith(page, SAVES['everything finished']);
    const slot = page.locator('#diffslot');
    // The real switch is mounted at start-up; empty the slot to measure the room kept for it.
    await slot.evaluate((n) => (n.innerHTML = ''));
    const tall = width >= 1000 ? 52 : 44;
    const before = await slot.boundingBox();
    expect(before.width).toBeGreaterThanOrEqual(240);
    expect(before.height).toBeGreaterThanOrEqual(tall);
    // Mount a stand-in switch of the promised size: nothing moves, overlaps or leaves the screen.
    const m = await page.evaluate((h) => {
      const top = document.querySelector('#map .maptrack').getBoundingClientRect().top;
      document.getElementById('diffslot').innerHTML =
        `<div style="width:240px;height:${h}px;background:#ccc"></div>`;
      const boxes = [...document.querySelectorAll('#map .maphead > *')].map((e) => e.getBoundingClientRect());
      const card = document.querySelector('#mapc').getBoundingClientRect();
      const track = document.querySelector('#map .maptrack');
      return {
        inside: boxes.every((r) => r.left >= card.left && r.right <= card.right && r.width > 0),
        apart: boxes.every((r, i) => i === 0 || r.left >= boxes[i - 1].right + 4),
        moved: track.getBoundingClientRect().top - top,
        upDown: track.scrollHeight - track.clientHeight,
      };
    }, tall);
    expect(m).toEqual({ inside: true, apart: true, moved: 0, upDown: 0 });
  });
}

test('the map carries story flights only: no 3-D flights at its stops', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, SAVES['everything finished']);
  await expect(page.locator('#map [data-wild], #map .mapbonus')).toHaveCount(0);
  await expect(page.locator('#map')).not.toContainText('3-D');
  // Ten stops and three doors: nothing else can be tapped.
  await expect(page.locator('#map button:not(#diffslot button)')).toHaveCount(13);
  expect(problems).toEqual([]);
});

test('the three doors lead to the Workshop, the Collection and Games, and each leads home', async ({
  page,
}) => {
  const problems = await openMapWith(page, SAVES['mid-game']);
  const door = (word) => page.locator('#map .mapbar button', { hasText: word });
  await door('Workshop').click();
  await expect(page.locator('#shop')).toHaveClass(/on/);
  await expect(page.locator('#shop [data-go]')).toHaveCount(1); // one way out, not Home and Map
  await page.locator('#shop [data-go=home]').click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  await door('Collection').click();
  await expect(page.locator('#colc h2')).toHaveText('Collection');
  await expect(page.locator('#map')).not.toHaveClass(/on/);
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  await door('Games').click();
  await expect(page.locator('#notec .mbar h2')).toHaveText('Games');
  await page.locator('#notec [data-go=home]').click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  await expect(page.locator('#map .mapstop')).toHaveCount(10);
  expect(problems).toEqual([]);
});

test('anything that still asks for the old title card gets the map', async ({ page }) => {
  await openMapWith(page, SAVES['mid-game']);
  await page.evaluate(() => window.openShop());
  await page.evaluate(() => window.show('title'));
  await expect(page.locator('#map')).toHaveClass(/on/);
  await expect(page.locator('#map .mapstop.next .stopname')).toHaveText('Red Sea');
});

/**
 * Flies level `n` straight to its gate and waits for the card that follows. `ch` is the
 * chapter; left out, it is the newest one the save has opened.
 */
async function finishLevel(page, n, ch) {
  await page.evaluate(
    ([i, c]) => {
      window.startLevel(i, c ?? undefined);
      window.FF.launch(-120, 80);
      window.FF.tick(30);
      window.FF.jump((window.FF.view().len - 125) * 8, 300);
    },
    [n, ch ?? null],
  );
  await page.waitForFunction(() => window.FF.st() === 'win', null, { timeout: 30_000 });
}
/** A new player who has opened Eden's last chapter: its gate is the one that opens Noah's Ark. */
const LAST_CHAPTER = { ...SAVES['a new player'], chap: { eden: 2 } };
const planeX = (page) =>
  page.locator('#map .stopplane').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2;
  });

test('after a first finish the plane flies along the trail to the story it opened', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, LAST_CHAPTER);
  await finishLevel(page, 0);
  await expect(page.locator('#storyc button', { hasText: 'Fly Again' })).toBeVisible();
  // Stretch the journey so that a busy test machine cannot miss it.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, o) {
      return animate.call(this, frames, { ...o, duration: 3000, delay: 1000 });
    };
  });
  const onward = page.locator('#storyc button.xl');
  // (the button does not give away what the next story is)
  await expect(onward).toHaveText('On to the next story ▶');
  await onward.click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  const next = page.locator('#map .mapstop.next');
  await expect(next.locator('.stopname')).toHaveText("Noah's Ark");
  await expect(next.locator('.stopplane')).toHaveCount(1);
  // It sets off from the stop just finished, while the new stop still wears its lock...
  await expect(next).toHaveClass(/arriving/);
  await expect(next.locator('.stopkey')).toBeVisible();
  const startX = await planeX(page);
  const from = await page.locator('#map .mapstop >> nth=0').boundingBox();
  expect(startX).toBeLessThan(from.x + from.width + 40);
  // ...and lands on the new one, which opens and says Play.
  await expect(next).toHaveClass(/arrived/);
  await expect(next).not.toHaveClass(/arriving/);
  await expect(next.locator('.stopkey')).toBeHidden();
  await expect(next.locator('.stopgo')).toBeVisible();
  const to = await next.locator('.stoppic').boundingBox();
  const endX = await planeX(page);
  expect(endX).toBeGreaterThan(to.x + to.width / 2);
  expect(endX).toBeLessThan(to.x + to.width * 1.3);
  await expect(page.locator('#map .mapstop.done')).toHaveCount(1);
  await next.locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await page.evaluate(() => window.FF.view().level)).toBe(1);
  expect(problems).toEqual([]);
});

test('with reduced motion the plane is simply at the next stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openMapWith(page, LAST_CHAPTER);
  await finishLevel(page, 0);
  await page.locator('#storyc button.xl').click();
  const next = page.locator('#map .mapstop.next');
  await expect(next.locator('.stopname')).toHaveText("Noah's Ark");
  await expect(next.locator('.stopplane')).toHaveCount(1);
  await expect(page.locator('#map .arriving, #map .arrived')).toHaveCount(0);
  await expect(next.locator('.stopgo')).toBeVisible();
});

test('finishing a story again leads back to the map with no journey, and Fly Again replays it', async ({
  page,
}) => {
  await openMapWith(page, SAVES['mid-game']);
  await finishLevel(page, 1);
  await expect(page.locator('#storyc button.xl')).toHaveText('Back to the map');
  await page.locator('#storyc button', { hasText: 'Fly Again' }).click();
  expect(await page.evaluate(() => window.FF.st())).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(1);
  await finishLevel(page, 1);
  await page.locator('#storyc button.xl').click();
  await expect(page.locator('#map .mapstop.next .stopname')).toHaveText('Red Sea');
  await expect(page.locator('#map .arriving, #map .arrived')).toHaveCount(0);
});

test("a story's page comes before its flight: a row for each chapter, both levels of difficulty, what is won, what is next", async ({
  page,
}) => {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('ff'))
      localStorage.setItem(
        'ff',
        JSON.stringify({
          open: 2,
          hint: true,
          muted: true,
          eco: 2,
          diff: 'steady',
          rate: { eden: { steady: 3, brave: 1 }, 'eden.2': { steady: 1 }, noah: { steady: 15 } },
          hi: { eden: 412 },
        }),
      );
  });
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  const row = (c) => page.locator(`#brief .brow[data-chapter="${c}"]`);
  const won = (c) => row(c).locator('.bslot.won');
  const mode = (id) => page.locator(`#brief .bmodes .bmodeb[data-mode="${id}"]`);
  // Eden, chapter 1: gate and blessings won on Normal, only the gate on Hard. Chapter 2: the gate, on Normal.
  await page.locator('#map [data-level="0"]').click();
  await expect(page.locator('#brief')).toBeVisible();
  expect(await page.evaluate(() => window.FF.st())).toBe('menu'); // not flying yet
  await expect(page.locator('#brief h2')).toContainText('Garden of Eden');
  // A switch with both levels of difficulty; the chosen one is lit.
  await expect(page.locator('#brief .bmodes .bmodeb')).toHaveCount(2);
  await expect(mode('steady')).toContainText('Normal');
  await expect(mode('brave')).toContainText('Hard');
  await expect(page.locator('#brief .bmodeb.on')).toHaveAttribute('data-mode', 'steady');
  await expect(mode('steady')).toHaveAttribute('aria-pressed', 'true');
  await expect(mode('brave')).toHaveAttribute('aria-pressed', 'false');
  // A row for each chapter, each with the four things to win, showing what is won on that level.
  await expect(page.locator('#brief .brow')).toHaveCount(3);
  await expect(page.locator('#brief .brow .bslot')).toHaveCount(12);
  await expect(page.locator('#brief .brow.shut')).toHaveCount(0); // (a story already finished: all open)
  await expect(row(0)).toContainText('Morning in the Garden');
  await expect(row(1)).toContainText('The Serpent in the Trees');
  await expect(row(2)).toContainText('Leaving the Garden');
  await expect(won(0)).toHaveCount(2);
  await expect(won(1)).toHaveCount(1);
  await expect(won(2)).toHaveCount(0);
  await expect(row(0)).toContainText('2/3');
  // The page opens on the newest chapter; tapping a row chooses that chapter, and Fly! follows it.
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-chapter', '2');
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '2');
  await expect(page.locator('#brief .bmission')).toContainText('take wing');
  await row(0).click();
  await expect(page.locator('#brief .brow.on')).toHaveCount(1);
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-chapter', '0');
  await expect(row(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '0');
  await expect(page.locator('#briefgo')).toContainText('Chapter 1');
  // A won one wears a seal and its own picture; an unwon one is a ghost with no seal.
  await expect(page.locator('#brief .bslot.won .bseal')).toHaveCount(3);
  await expect(page.locator('#brief .bslot.ghost .bseal')).toHaveCount(0);
  await expect(page.locator('#brief .brow.on [data-goal="1"] img')).toHaveAttribute('src', /gate-eden/);
  await expect(page.locator('#brief .bhead')).toContainText('Chests');
  // Next is the first thing not yet won in the chosen chapter on the chosen level, with a hint
  // about that chapter; the best score and the mission are that chapter's too.
  await expect(page.locator('#briefnext')).toContainText('3 chests');
  await expect(page.locator('#briefnext')).toContainText('waterfall');
  await expect(page.locator('#brief .bbest')).toContainText('412');
  await expect(page.locator('#brief .bmission')).toContainText('bees');
  await expect(page.locator('#brief .bstory')).toContainText('Genesis');
  await expect(page.locator('#briefgo')).toContainText('Normal');
  // The switch chooses the other level: it is lit, the rows, Next and Fly! follow it, the
  // chapter stays chosen, and the level is saved.
  await mode('brave').click();
  await expect(page.locator('#brief .bmodeb.on')).toHaveAttribute('data-mode', 'brave');
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-chapter', '0');
  await expect(won(0)).toHaveCount(1);
  await expect(won(1)).toHaveCount(0);
  await expect(page.locator('#briefgo')).toContainText('Hard');
  await expect(page.locator('#briefnext')).toContainText('blessings');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ff')).diff)).toBe('brave');
  // A chapter never flown starts with its gate, and has no best score.
  await row(2).click();
  await expect(page.locator('#briefnext')).toContainText('Reach the Garden gate');
  await expect(page.locator('#brief .bbest')).toContainText('Not flown yet');
  // Fly! flies the chosen chapter.
  await page.locator('#briefgo').click();
  expect(
    await page.evaluate(() => [
      window.FF.st(),
      window.FF.view().level,
      window.FF.game.ch,
      window.FF.view().len,
    ]),
  ).toEqual(['aim', 0, 2, 4200]);
  await page.evaluate(() => window.openBriefing(0, 0));
  await mode('steady').click();
  await page.locator('#briefback').click();
  await expect(page.locator('#map')).toBeVisible();
  // A story told in one flight has one row. With everything won on Normal it points to Hard.
  await page.locator('#map [data-level="1"]').click();
  await expect(page.locator('#brief .brow')).toHaveCount(1);
  await expect(page.locator('#brief .brow .bslot')).toHaveCount(4);
  await expect(won(0)).toHaveCount(4);
  await expect(page.locator('#briefnext')).toContainText('All won on Normal');
  await expect(page.locator('#briefnext')).toContainText('Hard');
  // One never flown starts with the gate.
  await page.evaluate(() => window.openMap());
  await page.locator('#map [data-level="2"]').click();
  await expect(page.locator('#brief .bslot.won')).toHaveCount(0);
  await expect(page.locator('#brief .bhead')).toContainText('Star');
  await expect(page.locator('#briefnext')).toContainText('Reach the');
  await expect(page.locator('#brief .bbest')).toContainText('Not flown yet');
  // Fly! starts that story.
  await page.locator('#briefgo').click();
  expect(await page.evaluate(() => [window.FF.st(), window.FF.view().level])).toEqual(['aim', 2]);
  expect(problems).toEqual([]);
});

test('a chapter not yet opened is shut on the story page and does not start', async ({ page }) => {
  // Eden's first chapter is done, so the second is open and the third is not.
  await openMapWith(page, { ...SAVES['a new player'], chap: { eden: 1 }, rate: { eden: { steady: 1 } } });
  await page.locator('#map [data-level="0"]').click();
  const row = (c) => page.locator(`#brief .brow[data-chapter="${c}"]`);
  await expect(page.locator('#brief .brow')).toHaveCount(3);
  await expect(page.locator('#brief .brow.shut')).toHaveCount(1);
  await expect(row(2)).toHaveClass(/shut/);
  await expect(row(2)).toHaveAttribute('aria-disabled', 'true');
  await expect(row(2)).toContainText('Finish chapter 2 first');
  await expect(row(2).locator('.bslot.won')).toHaveCount(0);
  for (const c of [0, 1]) await expect(row(c)).not.toHaveAttribute('aria-disabled', 'true');
  // The page opens on the newest open chapter.
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-chapter', '1');
  // Tapping the shut one chooses nothing (it is aria-disabled, so the test has to insist).
  await row(2).click({ force: true });
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-chapter', '1');
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '1');
  // Asking for the page on a shut chapter gives the newest open one; asking to fly it does nothing.
  await page.evaluate(() => window.openBriefing(0, 2));
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '1');
  await page.evaluate(() => window.startLevel(0, 2));
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  // An open one flies.
  await page.evaluate(() => window.startLevel(0, 1));
  expect(await page.evaluate(() => [window.FF.st(), window.FF.game.ch])).toEqual(['aim', 1]);
});

// On a phone on its side with the browser's bars showing, every section and Fly! are on the
// first view: nothing scrolls, nothing is off the screen, and every button is tall enough for a finger.
for (const [what, level, chapter] of [
  ['a story in chapters, on its first chapter', 0, 0],
  ['a story in chapters, on its last chapter', 0, 2],
  ['a story told in one flight', 1, 0],
]) {
  test(`the story page fits a phone on its side: ${what}`, async ({ page }) => {
    await openMapWith(page, {
      ...BASE,
      open: 2,
      rate: { eden: { steady: 3, brave: 1 }, 'eden.2': { steady: 1 }, noah: { steady: 15 } },
      hi: { eden: 412 },
    });
    await page.evaluate(([i, c]) => window.openBriefing(i, c), [level, chapter]);
    await expect(page.locator('#brief')).toBeVisible();
    for (const [w, h] of [
      [915, 330],
      [844, 390],
      [1024, 700],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      const view = await page.evaluate(() => {
        const main = document.querySelector('#brief .bmain'),
          name = (el) => `${el.id || el.className} ${Math.round(el.getBoundingClientRect().height)}px tall`,
          inside = (el) => {
            const r = el.getBoundingClientRect();
            return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
          },
          big = (el) => el.getBoundingClientRect().height >= 40;
        const buttons = [...document.querySelectorAll('#brief button')],
          sections = [...document.querySelectorAll('#brief .bsec')];
        return {
          scrolls: main.scrollHeight > main.clientHeight + 1,
          offScreen: [...buttons, ...sections].filter((el) => !inside(el)).map(name),
          tooSmall: buttons.filter((b) => !big(b)).map(name),
        };
      });
      expect.soft(view, `${w}x${h}`).toEqual({ scrolls: false, offScreen: [], tooSmall: [] });
    }
  });
}
