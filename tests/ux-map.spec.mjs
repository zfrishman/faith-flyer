// The journey map is the home screen: a banner, one trail that scrolls sideways, and three
// doors (Workshop, Collection, Games). Each story reached is a piece of land with its name on
// a flag and a stop for each of its chapters; after the last land comes one cloud with a
// question mark, and the stories beyond are not on the map at all. These tests hold the
// promises the map makes to a child holding a tablet or a phone sideways: the game opens on
// it, the stop to play next is in view and opens its chapter's page, nothing needs
// up-and-down scrolling, the doors are always there, every button is big enough for a finger,
// a cloud or a locked chapter says what opens it, and after a finish the plane flies on.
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
// How many flights each story is told in: the Garden of Eden has three chapters.
const CHAPTERS = [3, 1, 1, 1, 1, 1, 1, 1, 1, 1];
const EDEN_CHAPTERS = ['Morning in the Garden', 'The Serpent in the Trees', 'Leaving the Garden'];
/** The stops on the map of a player who has opened story `open`: a stop for each chapter, and the cloud. */
const stopsFor = (open) => CHAPTERS.slice(0, open + 1).reduce((a, b) => a + b, 0) + (open < 9 ? 1 : 0);
/** The land of story `i`, and the name on its flag. */
const land = (page, i) => page.locator(`#map .mapland[data-story="${i}"]`);
const hereName = (page) => page.locator('#map .mapland.here .landname span');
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
      // A phone on its side has slim bars (the doors and the switch); a tablet has full ones.
      const slim = height <= 420;
      const m = await page.evaluate((slim) => {
        const inView = (el) => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
        };
        const track = document.querySelector('#map .maptrack');
        const card = document.querySelector('#mapc');
        const stops = [...document.querySelectorAll('#map .mapstop')];
        const here = document.querySelector('#map .mapstop.next') || stops[stops.length - 1];
        const shown = (el) => el.getBoundingClientRect().width > 0;
        // (the slim switch of a phone has its own test of its size, in difficulty.spec.mjs)
        const taps = [...document.querySelectorAll(slim ? '#map button:not(.diffb)' : '#map button')]
          .filter(shown)
          .map((b) => {
            const r = b.getBoundingClientRect();
            return {
              land: b.closest('.mapland'),
              t: b.textContent.trim(),
              w: r.width,
              h: r.height,
              l: r.left,
              r: r.right,
              u: r.top,
              d: r.bottom,
            };
          });
        // The chapters of one story stand side by side on its land, their stops touching: what
        // a finger aims at there is the picture, so those are measured picture to picture below.
        let gap = Infinity;
        for (let i = 0; i < taps.length; i++)
          for (let j = i + 1; j < taps.length; j++) {
            const a = taps[i],
              b = taps[j];
            if (a.land && a.land === b.land) continue;
            const dx = Math.max(0, Math.max(a.l, b.l) - Math.min(a.r, b.r)),
              dy = Math.max(0, Math.max(a.u, b.u) - Math.min(a.d, b.d));
            gap = Math.min(gap, Math.max(dx, dy));
          }
        const texts = [];
        const walk = document.createTreeWalker(document.querySelector('#map'), NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());)
          if (n.textContent.trim()) texts.push(parseFloat(getComputedStyle(n.parentElement).fontSize));
        const lefts = stops.map((s) => s.getBoundingClientRect().left);
        const pics = [...document.querySelectorAll('#map .stoppic')].map((p) => p.getBoundingClientRect());
        const sw = document.querySelector('#map .diffsw').getBoundingClientRect();
        return {
          stops: stops.length,
          shown: stops.filter(shown).length,
          lands: document.querySelectorAll('#map .mapland:not(.fog)').length,
          here: [...document.querySelectorAll('#map .mapland.here')].map((l) => +l.dataset.story),
          clouds: stops.filter((s) => s.classList.contains('fog')).length,
          lastIsCloud: stops[stops.length - 1].classList.contains('fog'),
          upDown: Math.max(track.scrollHeight - track.clientHeight, card.scrollHeight - card.clientHeight),
          sideways: track.scrollWidth - track.clientWidth,
          flow: [getComputedStyle(track).overflowX, getComputedStyle(track).overflowY],
          // one trail: every stop stands to the right of the one before it
          oneTrail: lefts.every((x, i) => i === 0 || x > lefts[i - 1]),
          // nothing in the journey is cut off at the top or the bottom of its strip
          cut: [...stops, ...document.querySelectorAll('#map .landname')].filter((s) => {
            const r = s.getBoundingClientRect(),
              t = track.getBoundingClientRect();
            return r.bottom > t.bottom + 1 || r.top < t.top - 1;
          }).length,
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
          banner: [...document.querySelectorAll('#map .maphead > *')].filter(shown).every(inView),
          switchHeight: sw.height,
          taps: taps.map((b) => [b.t, Math.min(b.w, b.h)]),
          gap,
          picGap: Math.min(...pics.slice(1).map((p, i) => p.left - pics[i].right)),
          minText: Math.min(...texts),
        };
      }, slim);
      // Every chapter of every story reached, and one cloud for the story after them.
      expect(m.stops).toBe(stopsFor(save.open));
      expect(m.shown).toBe(m.stops);
      expect(m.lands).toBe(save.open + 1);
      expect(m.here).toEqual([save.open]);
      expect(m.clouds).toBe(save.open < 9 ? 1 : 0);
      expect(m.lastIsCloud).toBe(save.open < 9);
      // The trail goes sideways on every screen, and never up and down.
      expect(m.upDown).toBe(0);
      expect(m.flow).toEqual(['auto', 'hidden']);
      expect(m.oneTrail).toBe(true);
      expect(m.cut).toBe(0);
      expect(m.hereInView).toBe(true);
      // Ten stories never fit one screen; a journey that does fit is all in view.
      if (save.open === 9) expect(m.sideways).toBeGreaterThan(0);
      if (m.sideways === 0) expect(m.allInView).toBe(true);
      expect(m.bar).toEqual([
        ['Workshop', true],
        ['Collection', true],
        ['Games', true],
      ]);
      expect(m.doorHeight).toBeGreaterThanOrEqual(width >= 1000 ? 56 : slim ? 34 : 44);
      expect(m.switchHeight).toBeGreaterThanOrEqual(slim ? 34 : 44);
      expect(m.banner).toBe(true);
      expect(m.taps.filter(([, size]) => size < (slim ? 34 : 44))).toEqual([]);
      // The stops themselves are never slim.
      expect(m.taps.filter(([t, size]) => !/^(Workshop|Collection|Games)$/.test(t) && size < 44)).toEqual([]);
      expect(m.gap).toBeGreaterThanOrEqual(8);
      expect(m.picGap).toBeGreaterThanOrEqual(30);
      expect.soft(m.minText).toBeGreaterThanOrEqual(width >= 1000 ? 15 : 13);
      expect(problems).toEqual([]);
    });
  }
}

test('the stop to play next says Play and starts its story', async ({ page }) => {
  const problems = await openMapWith(page, SAVES['mid-game']);
  const next = page.locator('#map .mapstop.next');
  await expect(next).toHaveCount(1);
  // It stands on the land of the story being flown, whose flag carries the number and the name.
  await expect(land(page, 4)).toHaveClass(/here/);
  await expect(land(page, 4).locator('.mapstop.next')).toHaveCount(1);
  await expect(hereName(page)).toHaveText('Red Sea');
  await expect(land(page, 4).locator('.landname b')).toHaveText('5');
  // A story told in one flight has its name on the flag only: its stop has no name or number.
  await expect(next.locator('.stopname, .stopnum')).toHaveCount(0);
  await expect(next.locator('.stopinfo')).toHaveText('Play');
  await expect(next.locator('.mapnode')).toHaveAttribute('aria-label', 'Play Red Sea');
  await next.locator('.mapnode').click();
  await expect(page.locator('#brief h2')).toHaveText('Story 5 Red Sea');
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await page.evaluate(() => window.FF.st())).toBe('aim');
  expect(await page.evaluate(() => window.FF.view().level)).toBe(4);
  expect(problems).toEqual([]);
});

test('finished stops show their stars for the chosen difficulty, and can be played again', async ({
  page,
}) => {
  // Noah has all three stars and the sticker on Normal, and the gate on Hard. Eden, told in
  // three chapters, has 3, 1 and 1 on Normal and 1, 0 and 2 on Hard; the others have nothing.
  await openMapWith(page, {
    ...SAVES['mid-game'],
    rate: {
      eden: { steady: 7, brave: 1 },
      'eden.2': { steady: 1 },
      'eden.3': { steady: 1, brave: 3 },
      noah: { steady: 15, brave: 1 },
    },
    hi: { noah: 140 },
  });
  // Eden's three chapters, Noah, Abraham and Joseph are done; the Red Sea is next.
  const done = page.locator('#map .mapstop.done');
  await expect(done).toHaveCount(6);
  const eden = (c) => land(page, 0).locator('.mapstop').nth(c),
    noah = land(page, 1).locator('.mapstop'),
    on = (stop) => stop.locator('.stopstars i.on');
  await expect(land(page, 0).locator('.mapstop.done')).toHaveCount(3);
  await expect(noah).toHaveCount(1);
  await expect(noah.locator('.stopstars i')).toHaveCount(3);
  await expect(on(noah)).toHaveCount(3);
  await expect(noah.locator('.stopstars')).toHaveClass(/medal2/);
  await expect(noah.locator('.stopstars .stopsticker[data-sticker="on"]')).toHaveCount(1);
  await expect(noah.locator('.mapnode')).toHaveAttribute(
    'aria-label',
    "Noah's Ark. Finished. 3 of 3 stars on Normal, every blessing found. Play again.",
  );
  await expect(on(land(page, 2))).toHaveCount(0);
  await expect(land(page, 2).locator('.stopstars i')).toHaveCount(3);
  // A story in chapters: each chapter's stop has its own name, number and stars.
  for (const [c, stars] of [3, 1, 1].entries()) {
    await expect(eden(c).locator('.stopname')).toHaveText(EDEN_CHAPTERS[c]);
    await expect(eden(c).locator('.stopnum')).toHaveText(String(c + 1));
    await expect(eden(c).locator('.stopstars i')).toHaveCount(3);
    await expect(on(eden(c))).toHaveCount(stars);
    await expect(eden(c).locator('.mapnode')).toHaveAttribute(
      'aria-label',
      `${EDEN_CHAPTERS[c]}. Finished. ${stars} of 3 stars on Normal. Play again.`,
    );
  }
  await expect(page.locator('#map .stopsticker')).toHaveCount(1);
  // The flag adds up the story's stars, each chapter at its best: 3 + 1 + 2, and Noah's 3.
  await expect(land(page, 0).locator('.landname em')).toHaveText('6');
  await expect(land(page, 1).locator('.landname em')).toHaveText('3');
  await expect(land(page, 2).locator('.landname em')).toHaveCount(0); // (none yet: no count)
  // The old best score, sum and chapter pips are gone from the stops.
  await expect(page.locator('#map .stopbest, #map .stopsum, #map .stopchaps')).toHaveCount(0);
  // The banner counts the stars, and does not say how many there are in all.
  await expect(page.locator('#map .mapprog')).toHaveText('9 stars');
  // The stars shown are the chosen difficulty's: on Hard, Noah has only the gate and no sticker.
  await page.locator('.diffsw [data-diff="brave"]').click();
  await expect(page.locator('#toast')).toContainText(/^Hard:/);
  await expect(noah.locator('.stopstars.medal3 i.on')).toHaveCount(1);
  await expect(page.locator('#map .stopsticker')).toHaveCount(0);
  for (const [c, stars] of [1, 0, 2].entries()) await expect(on(eden(c))).toHaveCount(stars);
  await expect(eden(2).locator('.mapnode')).toHaveAttribute('aria-label', /2 of 3 stars on Hard/);
  await expect(land(page, 0).locator('.landname em')).toHaveText('6'); // (the best of either level)
  await page.locator('.diffsw [data-diff="steady"]').click();
  await expect(page.locator('#toast')).toContainText(/^Normal:/);
  await noah.locator('.mapnode').click();
  await page.locator('#briefgo').click(); // the story's page comes first
  expect(await page.evaluate(() => window.FF.view().level)).toBe(1);
  // A finished chapter opens its own page, and flies again.
  await page.evaluate(() => window.openMap());
  await eden(0).locator('.mapnode').click();
  await expect(page.locator('#brief h2')).toHaveText('Garden of Eden · Chapter 1 Morning in the Garden');
  await page.locator('#briefgo').click();
  expect(await page.evaluate(() => [window.FF.view().level, window.FF.game.ch])).toEqual([0, 0]);
});

/** Eden's first chapter is done (three stars on Normal) and the second is open. */
const SECOND_CHAPTER = { ...BASE, open: 0, chap: { eden: 1 }, rate: { eden: { steady: 7 } } };

test('a story in chapters has a stop for each chapter: done, next and locked, with the cloud after it', async ({
  page,
}) => {
  const problems = await openMapWith(page, SECOND_CHAPTER);
  // One land, the Garden of Eden, with three stops; then the cloud.
  await expect(page.locator('#map .mapland:not(.fog)')).toHaveCount(1);
  const eden = land(page, 0);
  await expect(eden).toHaveClass(/here/);
  await expect(eden.locator('.landname b')).toHaveText('1');
  await expect(eden.locator('.landname span')).toHaveText('Garden of Eden');
  await expect(eden.locator('.landname em')).toHaveText('3');
  const stops = eden.locator('.mapstop');
  await expect(stops).toHaveCount(3);
  await expect(stops.locator('.stopname')).toHaveText(EDEN_CHAPTERS);
  await expect(stops.locator('.stopnum')).toHaveText(['1', '2', '3']);
  await expect(stops.nth(0)).toHaveClass(/\bdone\b/);
  await expect(stops.nth(1)).toHaveClass(/\bnext\b/);
  await expect(stops.nth(2)).toHaveClass(/\block\b/);
  await expect(page.locator('#map .mapstop.done')).toHaveCount(1);
  await expect(page.locator('#map .mapstop.next')).toHaveCount(1);
  await expect(page.locator('#map .mapstop.lock')).toHaveCount(1);
  // Done: its stars. Next: Play and the plane. Locked: a lock, switched off, nothing to start.
  await expect(stops.nth(0).locator('.stopstars i.on')).toHaveCount(3);
  await expect(stops.nth(1).locator('.stopgo')).toHaveText('Play');
  await expect(stops.nth(1).locator('.stopplane')).toHaveCount(1);
  await expect(stops.nth(1).locator('.mapnode')).toHaveAttribute(
    'aria-label',
    'Play The Serpent in the Trees',
  );
  await expect(page.locator('#map .stopgo, #map .stopplane')).toHaveCount(2);
  await expect(stops.nth(2).locator('.maplock')).toBeVisible();
  await expect(stops.nth(2).locator('.stopstars, .stopgo')).toHaveCount(0);
  await expect(stops.nth(2).locator('.mapnode')).toHaveAttribute('aria-disabled', 'true');
  await expect(stops.nth(2).locator('.mapnode')).toHaveAttribute(
    'aria-label',
    'Leaving the Garden. Finish the chapter before to open it.',
  );
  for (const c of [0, 1]) await expect(stops.nth(c).locator('.mapnode')).not.toHaveAttribute('aria-disabled');
  // The cloud comes after the land, and is the last thing on the trail.
  await expect(page.locator('#map .mapstop')).toHaveCount(4);
  await expect(page.locator('#map .mapland')).toHaveCount(2);
  await expect(page.locator('#map .mapland').last()).toHaveClass(/fog/);
  await expect(page.locator('#map .mapland.fog .mapstop.fog.near')).toHaveCount(1);
  await expect(page.locator('#map .mapstop').last()).toHaveClass(/fog/);
  // Tapping the locked chapter says which chapter opens it, shakes, and stays on the map (it
  // is aria-disabled, so the test has to insist; a finger just taps it).
  await stops.nth(2).locator('.mapnode').click({ force: true });
  await expect(page.locator('#toast')).toHaveText('Finish The Serpent in the Trees first');
  await expect(stops.nth(2).locator('.mapnode')).toHaveClass(/nope/);
  await expect(page.locator('#map')).toHaveClass(/on/);
  await expect(page.locator('#brief')).not.toHaveClass(/on/);
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  // Tapping the next stop opens the page of that chapter, and Fly! flies it.
  await stops.nth(1).locator('.mapnode').click();
  await expect(page.locator('#brief')).toHaveClass(/on/);
  await expect(page.locator('#brief h2')).toHaveText('Garden of Eden · Chapter 2 The Serpent in the Trees');
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-chapter', '1');
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '1');
  await page.locator('#briefgo').click();
  expect(
    await page.evaluate(() => [window.FF.view().level, window.FF.game.ch, window.FF.view().len]),
  ).toEqual([0, 1, 3200]);
  expect(problems).toEqual([]);
});

test('a chapter not yet opened cannot be reached: not from the map, the page or the game', async ({
  page,
}) => {
  await openMapWith(page, SECOND_CHAPTER);
  // Asking for the page of a locked chapter gives the newest open one.
  await page.evaluate(() => window.openBriefing(0, 2));
  await expect(page.locator('#brief h2')).toHaveText('Garden of Eden · Chapter 2 The Serpent in the Trees');
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-chapter', '1');
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '1');
  // The page is for one chapter: there are no rows for the others to choose from.
  await expect(page.locator('#brief .brow[data-chapter], #brief .shut, #brief .bwhich')).toHaveCount(0);
  expect(await page.evaluate(() => typeof window.briefChapter)).toBe('undefined');
  // Asking to fly a locked chapter does nothing.
  await page.evaluate(() => window.startLevel(0, 2));
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  // An open one flies.
  await page.evaluate(() => window.startLevel(0, 1));
  expect(await page.evaluate(() => [window.FF.st(), window.FF.game.ch])).toEqual(['aim', 1]);
});

test('the cloud says what uncovers it and does not start', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await openMapWith(page, SAVES['mid-game']);
  // Only the story after the newest one is on the map, as one cloud; the four beyond are not there.
  const cloud = page.locator('#map .mapstop.fog');
  await expect(cloud).toHaveCount(1);
  await expect(page.locator('#map .mapstop')).toHaveCount(stopsFor(4));
  await expect(page.locator('#map .mapstop').last()).toHaveClass(/fog/);
  await expect(cloud).toHaveClass(/near/);
  await expect(cloud.locator('.mapnode')).toHaveAttribute('data-level', '5');
  await expect(cloud.locator('.mapnode')).toHaveAttribute('aria-disabled', 'true');
  await expect(cloud.locator('.mapnode')).toHaveAttribute('aria-label', /Finish Red Sea/);
  // The stop is marked aria-disabled, so the test has to insist; a finger just taps it.
  await cloud.locator('.mapnode').click({ force: true });
  await expect(page.locator('#map')).toHaveClass(/on/);
  await expect(page.locator('#brief')).not.toHaveClass(/on/);
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  // It says what to finish, and does not give away what is waiting.
  await expect(page.locator('#toast')).toHaveText('Finish Red Sea to see what comes next');
  await expect(cloud.locator('.mapnode')).toHaveClass(/nope/);
  // Asking the game for a story not yet reached starts nothing either.
  await page.evaluate(() => window.startLevel(5));
  expect(await page.evaluate(() => [window.FF.st(), window.FF.view().level])).toEqual(['menu', 0]);
});

test('stories not yet reached are not on the map: one cloud with no name stands for the next', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, SAVES['a new player']);
  const names = LEVEL_NAMES.slice(1);
  // Eden's three chapters and the cloud.
  await expect(page.locator('#map .mapstop')).toHaveCount(4);
  await expect(page.locator('#map .mapland')).toHaveCount(2);
  // The story being played is a land with its name on a flag and a picture at each chapter.
  const eden = land(page, 0);
  await expect(eden).toHaveClass(/here/);
  await expect(eden).not.toHaveClass(/fog/);
  await expect(eden.locator('.landname span')).toHaveText('Garden of Eden');
  await expect(eden.locator('.landname em')).toHaveCount(0); // (no stars yet)
  await expect(eden.locator('.mapstop')).toHaveCount(3);
  await expect(eden.locator('.stoppic > img:not(.stopplane)')).toHaveCount(3);
  await expect(eden.locator('.stopname')).toHaveText(EDEN_CHAPTERS);
  // A new player: the first chapter is next, the other two are locked.
  await expect(eden.locator('.mapstop').nth(0)).toHaveClass(/\bnext\b/);
  await expect(eden.locator('.mapstop.lock')).toHaveCount(2);
  await expect(eden.locator('.mapstop.lock .mapnode[aria-disabled="true"]')).toHaveCount(2);
  // The story after it is a cloud: no picture, no number, no name, and nothing to start.
  const fog = page.locator('#map .mapstop.fog');
  await expect(fog).toHaveCount(1);
  await expect(page.locator('#map .mapland.fog .mapstop')).toHaveCount(1);
  await expect(page.locator('#map .mapland').last()).toHaveClass(/fog/);
  await expect(fog).toHaveClass(/near/);
  await expect(fog).toBeVisible();
  await expect(fog.locator('.mapcloud')).toHaveCount(1);
  await expect(fog.locator('img')).toHaveCount(0);
  await expect(fog.locator('.stopnum, .stopname')).toHaveCount(0);
  await expect(fog.locator('.mapnode[aria-disabled="true"]')).toHaveCount(1);
  // It wears a question mark, and question marks where its name would be; its flag is blank.
  await expect(fog.locator('.stopq')).toHaveText('?');
  await expect(fog.locator('.stopinfo')).toHaveText('? ? ?');
  expect((await page.locator('#map .mapland.fog .landname').textContent()).trim()).toBe('');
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
  await fog.locator('.mapnode').click({ force: true });
  await expect(page.locator('#toast')).toHaveText('Finish Garden of Eden to see what comes next');
  expect(problems).toEqual([]);
});

test('with every story reached there is no cloud, and every story has its land', async ({ page }) => {
  await openMapWith(page, SAVES['everything finished']);
  await expect(page.locator('#map .mapstop')).toHaveCount(12);
  await expect(page.locator('#map .fog')).toHaveCount(0);
  await expect(page.locator('#map .mapland .landname span')).toHaveText(LEVEL_NAMES);
  await expect(page.locator('#map .mapland .landname b')).toHaveText(
    LEVEL_NAMES.map((n, i) => String(i + 1)),
  );
  await expect(page.locator('#map .mapland.here')).toHaveAttribute('data-story', '9');
  // Only the Garden of Eden is told in chapters: only its stops have a name and a number.
  await expect(page.locator('#map .stopname')).toHaveText(EDEN_CHAPTERS);
  await expect(page.locator('#map .stopnum')).toHaveCount(3);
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
    // (a phone on its side has a slim banner)
    const tall = width >= 1000 ? 52 : height <= 420 ? 34 : 44;
    const before = await slot.boundingBox();
    expect(before.width).toBeGreaterThanOrEqual(240);
    expect(before.height).toBeGreaterThanOrEqual(tall);
    // Mount a stand-in switch of the promised size: nothing moves, overlaps or leaves the screen.
    const m = await page.evaluate((h) => {
      const top = document.querySelector('#map .maptrack').getBoundingClientRect().top;
      document.getElementById('diffslot').innerHTML =
        `<div style="width:240px;height:${h}px;background:#ccc"></div>`;
      const boxes = [...document.querySelectorAll('#map .maphead > *')]
        .filter((e) => !e.hidden)
        .map((e) => e.getBoundingClientRect());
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
  // Twelve stops (the Garden of Eden has three) and three doors: nothing else can be tapped.
  await expect(page.locator('#map .mapnode')).toHaveCount(12);
  await expect(page.locator('#map button:not(#diffslot button):not([hidden])')).toHaveCount(15);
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
  await expect(page.locator('#map .mapstop')).toHaveCount(stopsFor(4));
  expect(problems).toEqual([]);
});

test('anything that still asks for the old title card gets the map', async ({ page }) => {
  await openMapWith(page, SAVES['mid-game']);
  await page.evaluate(() => window.openShop());
  await page.evaluate(() => window.show('title'));
  await expect(page.locator('#map')).toHaveClass(/on/);
  await expect(hereName(page)).toHaveText('Red Sea');
  await expect(land(page, 4).locator('.mapstop.next')).toHaveCount(1);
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
  await expect(hereName(page)).toHaveText("Noah's Ark");
  await expect(land(page, 1).locator('.mapstop.next')).toHaveCount(1);
  await expect(next.locator('.stopplane')).toHaveCount(1);
  // It sets off from the stop just finished, while the new stop still wears its lock...
  await expect(next).toHaveClass(/arriving/);
  await expect(next.locator('.stopkey')).toBeVisible();
  const startX = await planeX(page);
  // (Eden's last chapter, the stop just before the new one)
  const from = await land(page, 0).locator('.mapstop').last().boundingBox();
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
  // Every chapter of the story just finished is behind the plane.
  await expect(page.locator('#map .mapstop.done')).toHaveCount(3);
  await expect(land(page, 0).locator('.mapstop.done')).toHaveCount(3);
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
  await expect(hereName(page)).toHaveText("Noah's Ark");
  await expect(land(page, 1).locator('.mapstop.next')).toHaveCount(1);
  await expect(next.locator('.stopplane')).toHaveCount(1);
  await expect(page.locator('#map .arriving, #map .arrived')).toHaveCount(0);
  await expect(next.locator('.stopgo')).toBeVisible();
});

test("a chapter's finish card has a Map button, and the plane flies on to the next chapter's stop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  const problems = await openMapWith(page, SAVES['a new player']);
  await finishLevel(page, 0);
  await expect(page.locator('#nextchapter')).toBeVisible();
  // Stretch the journey so that a busy test machine cannot miss it.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, o) {
      return animate.call(this, frames, { ...o, duration: 3000, delay: 1000 });
    };
  });
  const row = page.locator('#storyc .minirow button');
  await expect(row).toHaveText(['Fly Again', 'Workshop', '🗺️ Map']);
  await expect(page.locator('#storyc')).not.toContainText('Chapters');
  await row.nth(2).click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  expect(await page.evaluate(() => window.FF.st())).toBe('menu');
  // The first chapter is done, the second is next, and the plane is on its way there.
  const stops = land(page, 0).locator('.mapstop');
  await expect(stops.nth(0)).toHaveClass(/\bdone\b/);
  await expect(stops.nth(1)).toHaveClass(/\bnext\b/);
  await expect(stops.nth(2)).toHaveClass(/\block\b/);
  await expect(stops.nth(1)).toHaveClass(/arriving/);
  await expect(stops.nth(1).locator('.stopkey')).toBeVisible();
  const from = await stops.nth(0).boundingBox();
  expect(await planeX(page)).toBeLessThan(from.x + from.width + 40);
  await expect(stops.nth(1)).toHaveClass(/arrived/);
  await expect(stops.nth(1)).not.toHaveClass(/arriving/);
  await expect(stops.nth(1).locator('.stopgo')).toBeVisible();
  const to = await stops.nth(1).locator('.stoppic').boundingBox();
  expect(await planeX(page)).toBeGreaterThan(to.x + to.width / 2);
  // The story is still the one being flown, and the next is still a cloud.
  await expect(hereName(page)).toHaveText('Garden of Eden');
  await expect(page.locator('#map .mapstop')).toHaveCount(4);
  await expect(page.locator('#map .mapstop.fog')).toHaveCount(1);
  expect(problems).toEqual([]);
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
  await expect(hereName(page)).toHaveText('Red Sea');
  await expect(land(page, 4).locator('.mapstop.next')).toHaveCount(1);
  await expect(page.locator('#map .arriving, #map .arrived')).toHaveCount(0);
});

test("a chapter's page comes before its flight: a row for each level of difficulty, what is won, what is next", async ({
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
          b: 37,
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
  const row = (id) => page.locator(`#brief .brow[data-mode="${id}"]`);
  const won = (id) => row(id).locator('.bslot.won');
  const stop = (i, c) => page.locator(`#map .mapnode[data-level="${i}"][data-chapter="${c}"]`);
  // Eden, chapter 1: gate and blessings won on Normal, only the gate on Hard. Chapter 2: the gate, on Normal.
  await stop(0, 0).click();
  await expect(page.locator('#brief')).toBeVisible();
  expect(await page.evaluate(() => window.FF.st())).toBe('menu'); // not flying yet
  // The bar: back to the map, the story and chapter over the chapter's name, and the Workshop.
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-brief', '0');
  await expect(page.locator('#brief .mbar')).toHaveAttribute('data-chapter', '0');
  await expect(page.locator('#briefback')).toHaveText('🗺️Map');
  await expect(page.locator('#brief h2 small')).toHaveText('Garden of Eden · Chapter 1');
  await expect(page.locator('#brief h2')).toHaveText('Garden of Eden · Chapter 1 Morning in the Garden');
  const shop = page.locator('#briefshop');
  await expect(shop).toHaveClass(/\bmb\b/);
  await expect(shop).toHaveClass(/\bshopgo\b/);
  await expect(shop).toContainText('Upgrade my plane');
  await expect(shop).toContainText('37 ✨ to spend');
  // (the picture is the player's own plane, the one in the map's banner)
  await expect(shop.locator('img')).toHaveAttribute(
    'src',
    await page.locator('#homeplane').getAttribute('src'),
  );
  // "Your stars": a row for each level of difficulty; the chosen one is lit.
  await expect(page.locator('#brief .bprog h3')).toHaveText('Your stars');
  await expect(page.locator('#brief .brow')).toHaveCount(2);
  await expect(row('steady')).toContainText('Normal');
  await expect(row('brave')).toContainText('Hard');
  await expect(page.locator('#brief .brow.on')).toHaveCount(1);
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-mode', 'steady');
  await expect(row('steady')).toHaveAttribute('aria-pressed', 'true');
  await expect(row('brave')).toHaveAttribute('aria-pressed', 'false');
  await expect(row('steady')).toContainText('Flying this');
  await expect(row('brave')).toContainText('Tap to fly this');
  // Each row has the four things to win, showing what is won in this chapter on that level.
  await expect(page.locator('#brief .brow .bslot')).toHaveCount(8);
  for (const id of ['steady', 'brave']) {
    await expect(row(id).locator('.bslot')).toHaveCount(4);
    expect(
      await row(id)
        .locator('.bslot')
        .evaluateAll((els) => els.map((e) => e.dataset.goal)),
    ).toEqual(['1', '2', '4', '8']);
  }
  await expect(won('steady')).toHaveCount(2);
  await expect(won('brave')).toHaveCount(1);
  await expect(row('steady')).toContainText('2/3');
  await expect(row('brave')).toContainText('1/3');
  await expect(row('steady')).toHaveAttribute('aria-label', 'Normal: 2 of 3 stars, chosen');
  // The old chapter rows and the separate switch are gone.
  await expect(
    page.locator('#brief .brow[data-chapter], #brief .bmodes, #brief .bmodeb, #brief .bwhich, #brief .shut'),
  ).toHaveCount(0);
  // A won one wears a seal and its own picture; an unwon one is a ghost with no seal.
  await expect(page.locator('#brief .bslot.won .bseal')).toHaveCount(3);
  await expect(page.locator('#brief .bslot.ghost')).toHaveCount(5);
  await expect(page.locator('#brief .bslot.ghost .bseal')).toHaveCount(0);
  await expect(page.locator('#brief .brow.on [data-goal="1"] img')).toHaveAttribute('src', /gate-eden/);
  await expect(page.locator('#brief .bhead')).toContainText('Chests');
  // Next is the first thing not yet won in this chapter on the chosen level, with a hint
  // about this chapter; the best score and the mission are this chapter's too.
  await expect(page.locator('#briefnext')).toContainText('3 chests');
  await expect(page.locator('#briefnext')).toContainText('waterfall');
  await expect(page.locator('#brief .bbest')).toContainText('412');
  await expect(page.locator('#brief .bmission')).toContainText('bees');
  await expect(page.locator('#brief .bstory')).toContainText('Genesis');
  // Fly! says the level and nothing else, and is for this chapter.
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '0');
  await expect(page.locator('#briefgo small')).toHaveText('✈️ Normal');
  // Tapping the other row chooses that level: it is lit, Next and Fly! follow it, the
  // chapter stays the same, and the level is saved.
  await row('brave').click();
  await expect(page.locator('#brief .brow.on')).toHaveCount(1);
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-mode', 'brave');
  await expect(row('brave')).toHaveAttribute('aria-pressed', 'true');
  await expect(row('steady')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#brief h2')).toContainText('Morning in the Garden');
  await expect(won('steady')).toHaveCount(2);
  await expect(won('brave')).toHaveCount(1);
  await expect(page.locator('#briefgo small')).toHaveText('⚡ Hard');
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '0');
  await expect(page.locator('#briefnext')).toContainText('blessings');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ff')).diff)).toBe('brave');
  // The map's stops follow the level chosen here: on Hard the first chapter has one star.
  await page.locator('#briefback').click();
  await expect(page.locator('#map')).toBeVisible();
  await expect(land(page, 0).locator('.mapstop >> nth=0').locator('.stopstars.medal3 i.on')).toHaveCount(1);
  // The second chapter has its own page: its own name, stars and mission.
  await stop(0, 1).click();
  await expect(page.locator('#brief h2')).toHaveText('Garden of Eden · Chapter 2 The Serpent in the Trees');
  await expect(won('steady')).toHaveCount(1);
  await expect(won('brave')).toHaveCount(0);
  await page.locator('#briefback').click();
  // A chapter never flown starts with its gate, and has no best score.
  await stop(0, 2).click();
  await expect(page.locator('#brief h2')).toHaveText('Garden of Eden · Chapter 3 Leaving the Garden');
  await expect(page.locator('#brief .bslot.won')).toHaveCount(0);
  await expect(page.locator('#brief .bmission')).toContainText('take wing');
  await expect(page.locator('#briefnext')).toContainText('Reach the Garden gate');
  await expect(page.locator('#brief .bbest')).toContainText('Not flown yet');
  // Fly! flies the chapter of the page.
  await expect(page.locator('#briefgo')).toHaveAttribute('data-chapter', '2');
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
  await row('steady').click();
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-mode', 'steady');
  await page.locator('#briefback').click();
  await expect(page.locator('#map')).toBeVisible();
  // A story told in one flight: "Story 2" over its name, and the same two rows. With
  // everything won on Normal it points to Hard.
  await stop(1, 0).click();
  await expect(page.locator('#brief h2 small')).toHaveText('Story 2');
  await expect(page.locator('#brief h2')).toHaveText("Story 2 Noah's Ark");
  await expect(page.locator('#brief .brow')).toHaveCount(2);
  await expect(page.locator('#brief .brow .bslot')).toHaveCount(8);
  await expect(won('steady')).toHaveCount(4);
  await expect(won('brave')).toHaveCount(0);
  await expect(page.locator('#briefnext')).toContainText('All won on Normal');
  await expect(page.locator('#briefnext')).toContainText('Hard');
  // One never flown starts with the gate.
  await page.evaluate(() => window.openMap());
  await stop(2, 0).click();
  await expect(page.locator('#brief .bslot.won')).toHaveCount(0);
  await expect(page.locator('#brief .bhead')).toContainText('Star');
  await expect(page.locator('#briefnext')).toContainText('Reach the');
  await expect(page.locator('#brief .bbest')).toContainText('Not flown yet');
  // The blue button leads to the Workshop.
  await page.locator('#briefshop').click();
  await expect(page.locator('#shop')).toHaveClass(/on/);
  // Fly! starts that story.
  await page.evaluate(() => window.openBriefing(2));
  await page.locator('#briefgo').click();
  expect(await page.evaluate(() => [window.FF.st(), window.FF.view().level])).toEqual(['aim', 2]);
  expect(problems).toEqual([]);
});

test("the level chosen on a chapter's page is the one lit on the map's switch", async ({ page }) => {
  await openMapWith(page, { ...BASE, open: 2, diff: 'steady', rate: { eden: { steady: 3, brave: 1 } } });
  await page.locator('#map .mapnode[data-level="0"][data-chapter="0"]').click();
  await page.locator('#brief .brow[data-mode="brave"]').click();
  await expect(page.locator('#brief .brow.on')).toHaveAttribute('data-mode', 'brave');
  await page.locator('#briefback').click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  expect(await page.evaluate(() => window.getDifficulty())).toBe('brave');
  // The stops show Hard's stars, so the switch above them must say Hard too.
  await expect(land(page, 0).locator('.mapstop >> nth=0').locator('.stopstars')).toHaveClass(/medal3/);
  await expect(page.locator('#map .diffb.on')).toHaveCount(1);
  await expect(page.locator('#map .diffb.on')).toHaveAttribute('data-diff', 'brave');
  await expect(page.locator('#map .diffb[data-diff="brave"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#map .diffb[data-diff="steady"]')).toHaveAttribute('aria-checked', 'false');
});

// On a phone on its side with the browser's bars showing, every section and Fly! are on the
// first view: nothing scrolls, nothing is off the screen, and every button is tall enough for a finger
// (the two buttons in the bar are slim on a phone on its side, as on every menu).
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
          slim = (el) => innerHeight <= 420 && el.matches('.mbar .mb'),
          big = (el) => el.getBoundingClientRect().height >= (slim(el) ? 34 : 40);
        const buttons = [...document.querySelectorAll('#brief button')],
          sections = [...document.querySelectorAll('#brief .bsec')];
        return {
          buttons: buttons.length,
          rows: document.querySelectorAll('#brief .brow').length,
          scrolls: main.scrollHeight > main.clientHeight + 1,
          offScreen: [...buttons, ...sections].filter((el) => !inside(el)).map(name),
          tooSmall: buttons.filter((b) => !big(b)).map(name),
        };
      });
      // Map, Upgrade my plane, Fly! and the two rows of difficulty.
      expect
        .soft(view, `${w}x${h}`)
        .toEqual({ buttons: 5, rows: 2, scrolls: false, offScreen: [], tooSmall: [] });
    }
  });
}
