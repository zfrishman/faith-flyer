// The journey map is the home screen: a banner, ten picture stops, and three doors (Workshop,
// Collection, Games). These tests hold the promises it makes to a child holding a tablet or a
// phone sideways: the game opens on it, the stop to play next is in view and starts the story,
// nothing needs up-and-down scrolling, the doors are always there, every button is big enough
// for a finger, locked places say what opens them, and after a finish the plane flies on.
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
        const stops = [...document.querySelectorAll('#map .mapstop')];
        const here = document.querySelector('#map .mapstop.next') || stops[stops.length - 1];
        const taps = [...document.querySelectorAll('#map button')].map((b) => {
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
          stops: stops.length,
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
  // Eden has all three stars on Steady and a best score; the others only their finish.
  await openMapWith(page, {
    ...SAVES['mid-game'],
    rate: { eden: { steady: 7, brave: 1 } },
    hi: { eden: 140 },
  });
  const done = page.locator('#map .mapstop.done');
  await expect(done).toHaveCount(4);
  await expect(done.first().locator('.stopstars i')).toHaveCount(3);
  await expect(done.first().locator('.stopstars i.on')).toHaveCount(3);
  await expect(done.first().locator('.stopbest')).toHaveText('Best 140 ✨');
  await expect(done.nth(1).locator('.stopstars i.on')).toHaveCount(0);
  await expect(page.locator('#map .mapprog')).toHaveText('3 of 30 stars');
  // The stars shown are the chosen difficulty's: on Brave, Eden has only the gate.
  await page.locator('.diffsw [data-diff="brave"]').click();
  await expect(done.first().locator('.stopstars.medal3 i.on')).toHaveCount(1);
  await page.locator('.diffsw [data-diff="steady"]').click();
  await done.nth(1).locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await page.evaluate(() => window.FF.view().level)).toBe(1);
});

test('a locked stop says what opens it and does not start', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await openMapWith(page, SAVES['mid-game']);
  const locked = page.locator('#map .mapstop.lock');
  await expect(locked).toHaveCount(5);
  await expect(locked.first().locator('.stopinfo')).toHaveText('Finish Red Sea');
  // The stop is marked aria-disabled, so the test has to insist; a finger just taps it.
  await locked.first().locator('.mapnode').click({ force: true });
  await expect(page.locator('#map')).toHaveClass(/on/);
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  await expect(page.locator('#toast')).toHaveText('Finish Red Sea to open Jericho');
});

test('the game opens straight on the map, with its banner', async ({ page }) => {
  const problems = await openMapWith(page, { ...SAVES['mid-game'], b: 180, fly: 1, owned: 1 });
  await expect(page.locator('#title')).toHaveCount(0);
  await expect(page.locator('#map .maphead h1')).toHaveText('Faith Flyer');
  await expect(page.locator('#homeplane')).toHaveAttribute('src', 'art/plane-eden-2.webp');
  await expect(page.locator('#homebless')).toHaveText('180');
  await expect(page.locator('#homestories')).toHaveText('4 of 30 stars');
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

/** Flies level `n` straight to its gate and waits for the finish story card. */
async function finishLevel(page, n) {
  await page.evaluate((i) => {
    window.startLevel(i);
    window.FF.launch(-120, 80);
    window.FF.tick(30);
    window.FF.jump((window.FF.view().len - 125) * 8, 300);
  }, n);
  await page.waitForFunction(() => window.FF.st() === 'win', null, { timeout: 30_000 });
}
const planeX = (page) =>
  page.locator('#map .stopplane').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2;
  });

test('after a first finish the plane flies along the trail to the story it opened', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, SAVES['a new player']);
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
  await expect(onward).toHaveText("Next stop: Noah's Ark");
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
  await openMapWith(page, SAVES['a new player']);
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

test("a story's page comes before its flight: both levels of difficulty, what is won, what is next", async ({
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
          rate: { eden: { steady: 3, brave: 1 }, noah: { steady: 15 } },
          hi: { eden: 412 },
        }),
      );
  });
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  const won = (mode) => page.locator(`#brief .brow[data-mode="${mode}"] .bslot.won`);
  // Eden: gate and blessings won on Normal, only the gate on Hard.
  await page.locator('#map [data-level="0"]').click();
  await expect(page.locator('#brief')).toBeVisible();
  expect(await page.evaluate(() => window.FF.st())).toBe('menu'); // not flying yet
  await expect(page.locator('#brief h2')).toContainText('Garden of Eden');
  // A row for each level of difficulty, each with the four things to win; the chosen one is lit.
  await expect(page.locator('#brief .brow')).toHaveCount(2);
  await expect(page.locator('#brief .brow .bslot')).toHaveCount(8);
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-mode', 'steady');
  await expect(page.locator('#brief .brow[data-mode="steady"]')).toContainText('Normal');
  await expect(page.locator('#brief .brow[data-mode="brave"]')).toContainText('Hard');
  await expect(won('steady')).toHaveCount(2);
  await expect(won('brave')).toHaveCount(1);
  // A won one wears a seal and its own picture; an unwon one is a ghost with no seal.
  await expect(page.locator('#brief .bslot.won .bseal')).toHaveCount(3);
  await expect(page.locator('#brief .bslot.ghost .bseal')).toHaveCount(0);
  await expect(page.locator('#brief .brow.on [data-goal="1"] img')).toHaveAttribute('src', /gate-eden/);
  await expect(page.locator('#brief .bhead')).toContainText('Chests');
  // Next is the first thing not yet won on the chosen level, with a hint about this story.
  await expect(page.locator('#briefnext')).toContainText('3 chests');
  await expect(page.locator('#briefnext')).toContainText('serpent');
  await expect(page.locator('#brief .bbest')).toContainText('412');
  await expect(page.locator('#brief .bmission')).toContainText('serpent');
  await expect(page.locator('#brief .bstory')).toContainText('Genesis');
  await expect(page.locator('#briefgo')).toContainText('Normal');
  // On a phone on its side with the browser's bars showing, every section and Fly! are on the
  // first view: nothing scrolls and nothing is off the screen.
  for (const [w, h] of [
    [915, 330],
    [844, 390],
    [1024, 700],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    const view = await page.evaluate(() => {
      const main = document.querySelector('#brief .bmain'),
        inside = (el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
        },
        big = (el) => el.getBoundingClientRect().height >= 40;
      return {
        scrolls: main.scrollHeight > main.clientHeight + 1,
        buttons: [...document.querySelectorAll('#brief button')].every((b) => inside(b) && big(b)),
        sections: [...document.querySelectorAll('#brief .bsec')].every(inside),
      };
    });
    expect(view, `${w}x${h}`).toEqual({ scrolls: false, buttons: true, sections: true });
  }
  await page.setViewportSize({ width: 1180, height: 820 });
  // Tapping the other row chooses that level: it is lit, Next and Fly! follow it, and it is saved.
  await page.locator('#brief .brow[data-mode="brave"]').click();
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-mode', 'brave');
  await expect(page.locator('#briefgo')).toContainText('Hard');
  await expect(page.locator('#briefnext')).toContainText('blessings');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ff')).diff)).toBe('brave');
  await page.locator('#brief .brow[data-mode="steady"]').click();
  await page.locator('#briefback').click();
  await expect(page.locator('#map')).toBeVisible();
  // A story with everything won on Normal points to Hard; one never flown starts with the gate.
  await page.locator('#map [data-level="1"]').click();
  await expect(won('steady')).toHaveCount(4);
  await expect(page.locator('#briefnext')).toContainText('All won on Normal');
  await expect(page.locator('#briefnext')).toContainText('Hard');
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
