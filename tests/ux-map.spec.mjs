// The Level Map: a journey of ten picture stops. These tests hold the promises the map makes
// to a child holding a tablet or a phone sideways: the stop to play next is in view and starts
// the story, nothing needs up-and-down scrolling, the bar is always there, every button is big
// enough for a finger, and locked places say what opens them.
import { test, expect } from '@playwright/test';

const BASE = { hint: true, fuelTip: true, grabTip: true, holdTip: true, muted: true };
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

/** Opens the game with a save, then the map. Returns the list of things that went wrong. */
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
  await page.evaluate(() => window.openMap());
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
        ['Home', true],
        ['Collection', true],
        ['Workshop', true],
      ]);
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
  expect(await page.evaluate(() => window.FF.st())).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(4);
  expect(problems).toEqual([]);
});

test('finished stops show treasures found, and can be played again', async ({ page }) => {
  await openMapWith(page, SAVES['mid-game']);
  const done = page.locator('#map .mapstop.done');
  await expect(done).toHaveCount(4);
  await expect(done.first().locator('.stopinfo')).toHaveText('3 of 18 treasures');
  await expect(page.locator('#map .mapprog')).toHaveText('4 of 10 stories');
  await done.nth(1).locator('.mapnode').click();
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

test('each 3-D bonus flight sits at its own story stop', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, SAVES['mid-game']);
  // Open for the finished stories that have one; the garden flight waits for Bethlehem.
  await expect(page.locator('#map button.mapbonus')).toHaveCount(3);
  await expect(page.locator('#map .mapstop').first().locator('.mapbonus.lock')).toContainText(
    'Finish Bethlehem',
  );
  await page.locator('#map .mapstop').nth(1).locator('button.mapbonus').click();
  await expect(page.locator('#note')).toHaveClass(/on/);
  await expect(page.locator('#notec h2')).toHaveText("3-D Noah's Ark");
  expect(problems).toEqual([]);
});

test('the bar leads to the collection, the workshop and home', async ({ page }) => {
  await openMapWith(page, SAVES['mid-game']);
  await page.locator('#map .mapbar button', { hasText: 'Collection' }).click();
  await expect(page.locator('#colc h2')).toHaveText('Treasure Chest');
  await expect(page.locator('#map')).not.toHaveClass(/on/);
  await page.evaluate(() => window.openMap());
  await page.locator('#map .mapbar button', { hasText: 'Workshop' }).click();
  await expect(page.locator('#shop')).toHaveClass(/on/);
  await page.evaluate(() => window.openMap());
  await page.locator('#map .mapbar button', { hasText: 'Home' }).click();
  await expect(page.locator('#title')).toHaveClass(/on/);
});
