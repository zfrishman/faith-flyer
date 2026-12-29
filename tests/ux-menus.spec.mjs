// The menus a child meets between flights: the home screen (the map), the Workshop, Games,
// the Flight Report and the "turn your tablet sideways" card. These check what a finger and
// an eye need (big enough, far enough apart, on the screen), not only that nothing broke.
import { test, expect } from '@playwright/test';

const MID_GAME = {
  open: 4,
  b: 180,
  hint: true,
  grabTip: true,
  fuelTip: true,
  holdTip: true,
  muted: true,
  eco: 2,
};
const PHONE_SMALL = { width: 667, height: 375 };
const TABLET = { width: 1024, height: 768 };

async function openGame(page, save = MID_GAME) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push('console error: ' + m.text());
  });
  if (save) await page.addInitScript((s) => localStorage.setItem('ff', JSON.stringify(s)), save);
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st);
  return {
    async expectHealthy() {
      const frames = await page.evaluate(() => window.FF_ERRORS.map((e) => e.msg));
      expect([...problems, ...frames]).toEqual([]);
    },
  };
}

// On a phone on its side the bars of a menu are slim, so that what the menu is for gets the
// room: the buttons of the top bar, the Workshop's tabs, its Fly! and its "Get" for the next plane.
const SLIM = '.mbar .mb, #shop .tab, #shopfly, #shop .nextplane button';

/**
 * Every button showing inside `screen`: on the screen, at least 44 px each way (the slim
 * bars of a phone on its side: 34 px tall), and at least 8 px from its neighbours. Returns a
 * list of complaints (empty when all is well).
 */
function fingerProblems(page, screen) {
  return page.evaluate(
    ([sel, slim]) => {
      const out = [];
      const root = document.querySelector(sel);
      const tall = (b) => (innerHeight <= 420 && b.matches(slim) ? 34 : 44);
      const shown = (b) => {
        const r = b.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        // Hidden by a scrolling panel? Then the middle of it is not what a finger would hit.
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!t && (t === b || b.contains(t));
      };
      const all = [...root.querySelectorAll('button:not(:disabled)')];
      const btns = all.filter(shown);
      const name = (b) => (b.textContent || b.id).trim().replace(/\s+/g, ' ').slice(0, 24);
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        if (r.width < 44 || r.height < tall(b))
          out.push(`${name(b)} is ${Math.round(r.width)}x${Math.round(r.height)}`);
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight)
          out.push(`${name(b)} is off the screen`);
      }
      for (let i = 0; i < btns.length; i++)
        for (let j = i + 1; j < btns.length; j++) {
          const a = btns[i].getBoundingClientRect(),
            c = btns[j].getBoundingClientRect();
          const dx = Math.max(a.left, c.left) - Math.min(a.right, c.right),
            dy = Math.max(a.top, c.top) - Math.min(a.bottom, c.bottom);
          if (Math.max(dx, dy) < 8)
            out.push(`${name(btns[i])} and ${name(btns[j])} are ${Math.round(Math.max(dx, dy))}px apart`);
        }
      return out;
    },
    [screen, SLIM],
  );
}

/** Text showing inside `screen` that is smaller than 13 px. */
function tinyText(page, screen) {
  return page.evaluate((sel) => {
    const out = [];
    const walk = document.createTreeWalker(document.querySelector(sel), NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const el = n.parentElement;
      if (!n.textContent.trim() || !el.getClientRects().length) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 13) out.push(`${n.textContent.trim().slice(0, 20)} (${fs}px)`);
    }
    return out;
  }, screen);
}

/** How far the most-scrolled panel inside `screen` would have to scroll to show everything. */
function scrollNeeded(page, screen) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    return Math.max(
      0,
      ...[...root.querySelectorAll('*')]
        .filter((el) => el.getClientRects().length && /auto|scroll/.test(getComputedStyle(el).overflowY))
        .map((el) => el.scrollHeight - el.clientHeight),
    );
  }, screen);
}

for (const [device, viewport] of [
  ['phone', PHONE_SMALL],
  ['tablet', TABLET],
]) {
  test.describe(`on a ${device}`, () => {
    test.use({ viewport });

    test('the home screen says where the player is, and has one Play and three doors', async ({ page }) => {
      const game = await openGame(page);
      await expect(page.locator('#map')).toHaveClass(/on/);
      await expect(page.locator('#homestories')).toHaveText('4 stars');
      await expect(page.locator('#homebless')).toHaveText('180');
      const play = page.locator('#map .stopgo');
      await expect(play).toHaveCount(1);
      await expect(play).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#map .mapstop.next')).toHaveCount(1);
      // (a story told in one flight has its name on its land's flag, not on its stop)
      await expect(page.locator('#map .mapland.here .landname span')).toHaveText('Red Sea');
      await expect(page.locator('#map .mapland[data-story="4"] .mapstop.next .stopgo')).toHaveCount(1);
      const doors = page.locator('#map .mapbar .maproom');
      await expect(doors).toHaveText(['Workshop', 'Collection', 'Games']);
      for (let i = 0; i < 3; i++) {
        await expect(doors.nth(i)).toBeInViewport({ ratio: 1 });
        // Each door has a picture as well as its word.
        await expect(doors.nth(i).locator('svg')).toBeVisible();
        expect((await doors.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(
          // (on a phone on its side the doors are slim)
          viewport.height > 520 ? 56 : viewport.height <= 420 ? 34 : 44,
        );
      }
      expect(await tinyText(page, '#map')).toEqual([]);
      await game.expectHealthy();
    });

    test('the Workshop shows every upgrade, the next plane and Fly! without scrolling', async ({ page }) => {
      const game = await openGame(page);
      await page.evaluate(() => window.openShop());
      await expect(page.locator('#ups .upg')).toHaveCount(5);
      await expect(page.locator('#history')).toBeHidden();
      for (const sel of ['#shopfly', '#planebuybtn', '#ups .upg >> nth=4', '#shop [data-go=home]'])
        await expect(page.locator(sel)).toBeInViewport({ ratio: 1 });
      expect(await scrollNeeded(page, '#shop')).toBe(0);
      expect(await fingerProblems(page, '#shop')).toEqual([]);
      expect(await tinyText(page, '#shop')).toEqual([]);
      await game.expectHealthy();
    });

    test('Games has two headed sections, and its way out stays at the top', async ({ page }) => {
      const game = await openGame(page);
      await page.evaluate(() => window.openMinis());
      await expect(page.locator('#notec .mghead')).toHaveText([/^Mini-games/, /^3-D flights/]);
      await expect(page.locator('#mgminis .mgtile')).toHaveCount(10);
      await expect(page.locator('#mgwild .mgtile')).toHaveCount(5);
      const home = page.locator('#notec [data-go=home]');
      await expect(home).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#notec [data-go]')).toHaveCount(1);
      const box = await home.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(viewport.height <= 420 ? 34 : 44); // (slim on a phone)
      expect(box.y).toBeLessThan(viewport.height * 0.2);
      const last = page.locator('#mgwild .mgtile >> nth=4');
      const problems = await fingerProblems(page, '#note');
      if (device === 'tablet') {
        // A tablet shows all fifteen tiles at once.
        await expect(last).toBeInViewport({ ratio: 1 });
        expect(problems).toEqual([]);
      } else {
        // A phone scrolls the tiles (a row may be cut by the edge) under a bar that stays put.
        expect(problems.filter((p) => !p.includes('off the screen'))).toEqual([]);
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport({ ratio: 1 });
        expect((await home.boundingBox()).y).toBe(box.y);
        await expect(home).toBeInViewport({ ratio: 1 });
      }
      expect(await tinyText(page, '#note')).toEqual([]);
      await game.expectHealthy();
    });

    test('every Flight Report button is finger-sized and Fly Again needs no scrolling', async ({ page }) => {
      const game = await openGame(page);
      await page.evaluate(() => {
        window.startLevel(4);
        window.FF.launch(-120, 80);
        window.FF.tick(30);
        window.FF.jump(9000, 300);
        window.FF.p().fuel = 0;
        window.FF.tick(900);
      });
      await expect(page.locator('#end')).toHaveClass(/on/);
      await expect(page.getByRole('button', { name: 'Fly Again' })).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#endbuy')).toBeInViewport({ ratio: 1 });
      expect(await fingerProblems(page, '#end')).toEqual([]);
      expect(await tinyText(page, '#end')).toEqual([]);
      // Two ways back to the map: Home in the corner, as on every menu, and a Map button
      // beside Fly Again and Workshop.
      await expect(page.locator('#end [data-go]')).toHaveCount(2);
      await page.locator('#end .duo [data-go=map]').click();
      await expect(page.locator('#map')).toHaveClass(/on/);
      expect(await page.evaluate(() => window.FF.st())).toBe('menu');
      await game.expectHealthy();
    });
  });
}

test('an upgrade the player can afford has a Get button; one they cannot is switched off', async ({
  page,
}) => {
  const game = await openGame(page, { ...MID_GAME, b: 170 });
  await page.evaluate(() => window.openShop());
  const tile = (k) => page.locator(`#ups .upg[data-track="${k}"]`);
  await expect(tile('fuel')).toHaveClass(/can/);
  await expect(tile('fuel').locator('button')).toHaveText('Get · 100 ✨');
  // The Glider has no engine: the tile shows the plane that does, not a price.
  await expect(tile('engine')).toHaveClass(/locked/);
  await expect(tile('engine').locator('button')).toHaveCount(0);
  await expect(tile('engine')).toContainText('Needs the Red Biplane');
  await tile('fuel').locator('button').click();
  expect(await page.evaluate(() => window.FF.g().up.fuel)).toBe(1);
  await expect(page.locator('#sbl')).toHaveText('70');
  await expect(tile('fuel').locator('.pipbar i.on')).toHaveCount(1);
  // A plane of the first tier carries one level of a part: the next waits for a stronger plane.
  await expect(tile('fuel')).toHaveClass(/locked/);
  await expect(tile('armor').locator('button')).toBeDisabled();
  await expect(tile('armor').locator('button')).toHaveText('Almost! 100 ✨');
  await expect(page.locator('#planebuybtn')).toHaveCount(0); // 100 is out of reach: a bar instead
  await expect(page.locator('#planebuy .need')).toHaveText('70 / 100 ✨');
  await game.expectHealthy();
});

test('plane stats are pieces to count with their number, and grow with an upgrade', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.openShop());
  const stat = (k) => page.locator(`#myplane [data-stat="${k}"]`);
  // The Glider with no parts: two health bars of six, and no boost.
  await expect(stat('hearts').locator('.statpips i')).toHaveCount(6);
  await expect(stat('hearts').locator('.statpips i.on')).toHaveCount(2);
  await expect(stat('hearts').locator('.statnum')).toHaveText('2/6');
  await expect(stat('boost').locator('.statnum')).toHaveText('0/4');
  await page.locator('#ups .upg[data-track="armor"] button').click();
  await expect(stat('hearts').locator('.statpips i.on')).toHaveCount(3);
  await expect(stat('hearts').locator('.statnum')).toHaveText('3/6');
  // What the Workshop shows is what the flight gives.
  expect(
    await page.evaluate(() => {
      window.startLevel(0);
      return window.FF.p().hpMax;
    }),
  ).toBe(3);
  await game.expectHealthy();
});

test('the planes live behind their own tab, and buying the next one is on the first view', async ({
  page,
}) => {
  const game = await openGame(page);
  await page.evaluate(() => window.openShop());
  await page.locator('#planebuybtn').click();
  await page.locator('#revealok').click();
  await expect(page.locator('#shop')).toHaveClass(/on/);
  expect(await page.evaluate(() => window.FF.g().owned)).toBe(1);
  await page.locator('#tabplanes').click();
  await expect(page.locator('#ups')).toBeHidden();
  await expect(page.locator('#history .era')).toHaveCount(19);
  await expect(page.locator('#shopfly')).toBeInViewport({ ratio: 1 });
  await page.locator('#history .era >> nth=0').click();
  expect(await page.evaluate(() => window.FF.g().fly)).toBe(0);
  await page.locator('#tabups').click();
  await expect(page.locator('#ups')).toBeVisible();
  await page.locator('#shop [data-go=home]').click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  await game.expectHealthy();
});

test('open mini-games come first in the list and one tap reaches the game', async ({ page }) => {
  const found = (key, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [key + i, 1]));
  const game = await openGame(page, { ...MID_GAME, items: { abr: found('abr', 10) }, starz: { darts: 2 } });
  await page.evaluate(() => window.openMinis());
  const first = page.locator('#mgminis .mgtile >> nth=0');
  await expect(first).toContainText('Darts');
  await expect(first).toContainText('★★☆');
  await expect(page.locator('#mgminis .mgtile.lock')).toHaveCount(9);
  await expect(page.locator('#mgminis .mgtile >> nth=1')).toContainText('Memory Match');
  await first.click();
  await expect(page.locator('#notec h2')).toHaveText('Darts');
  await game.expectHealthy();
});

test.describe('held upright', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a card asks for the screen to be turned, and goes away when it is', async ({ page }) => {
    const game = await openGame(page);
    await expect(page.locator('#turn')).toBeVisible();
    await expect(page.locator('#turn h2')).toHaveText('Turn your tablet sideways');
    // Nothing underneath can be tapped.
    const hit = await page.evaluate(() => {
      const r = document.querySelector('#map .mapstop.next .mapnode').getBoundingClientRect();
      return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#turn');
    });
    expect(hit).toBe(true);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#turn')).toBeHidden();
    await page.locator('#map .mapstop.next .mapnode').click();
    await page.locator('#briefgo').click(); // the story's page comes first
    expect(await page.evaluate(() => window.FF.st())).toBe('aim');
    await game.expectHealthy();
  });
});

test('turning the screen upright during a flight pauses it', async ({ page }) => {
  const game = await openGame(page);
  await expect(page.locator('#turn')).toBeHidden(); // the usual sideways screen: no card
  await page.evaluate(() => {
    window.startLevel(0);
    window.FF.launch(-120, 80);
    window.FF.tick(30);
  });
  expect(await page.evaluate(() => window.FF.st())).toBe('fly');
  await page.setViewportSize({ width: 420, height: 900 });
  await expect(page.locator('#turn')).toBeVisible();
  await page.waitForFunction(() => window.FF.st() === 'pause');
  const x = await page.evaluate(() => window.FF.p().x);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.FF.p().x)).toBe(x);
  await page.setViewportSize({ width: 900, height: 420 });
  await expect(page.locator('#turn')).toBeHidden();
  await expect(page.locator('#flightmenu')).toHaveClass(/on/);
  await page.locator('#fmresume').click();
  expect(await page.evaluate(() => window.FF.st())).toBe('fly');
  await game.expectHealthy();
});

test('every Games tile shows the picture and name of its story', async ({ page }) => {
  const game = await openGame(page, {
    ...MID_GAME,
    lb: [5000, 5000, 5000, 5000, 1200],
    wild3: { abr: { best: 900, done: 1 } },
  });
  await page.setViewportSize(TABLET);
  await page.evaluate(() => window.openMinis());
  await expect(page.locator('#notec .mgtile')).toHaveCount(15);
  await page.waitForFunction(() =>
    [...document.querySelectorAll('#notec .mgpic')].every((im) => im.complete && im.naturalWidth > 0),
  );
  const tiles = await page.locator('#notec .mgtile').evaluateAll((els) =>
    els.map((el) => ({
      pic: (el.querySelector('.mgpic') || {}).getAttribute?.('src'),
      story: el.querySelector('.mgstory').textContent,
      shown: el.querySelector('.mgpic').getBoundingClientRect().width >= 40,
    })),
  );
  expect(tiles.every((t) => /^art\/map\/\w+\.webp$/.test(t.pic) && t.story && t.shown)).toBe(true);
  const names = await page.locator('#mgwild .mgstory').allTextContents();
  expect(names).toEqual(['Garden of Eden', "Noah's Ark", 'Abraham', 'Joseph', 'Red Sea']);
  // Open for the finished stories; the garden waits for Bethlehem, and says so beside a lock.
  await expect(page.locator('#mgwild button.mgtile')).toHaveCount(3);
  const garden = page.locator('#mgwild .mgtile[data-wild="eden"]');
  await expect(garden).toHaveClass(/lock/);
  await expect(garden).toContainText('🔒 Finish Bethlehem to open this garden');
  await expect(page.locator('#mgwild .mgtile[data-wild="redsea"]')).toContainText('Finish Red Sea');
  await expect(page.locator('#mgwild .mgtile[data-wild="abr"] .mgstars')).toHaveText('★');
  // An open one goes to its plane picker.
  await page.locator('#mgwild .mgtile[data-wild="noah"]').click();
  await expect(page.locator('#notec h2')).toHaveText("3-D Noah's Ark");
  await expect(page.locator('#notec .planepick button')).not.toHaveCount(0);
  await game.expectHealthy();
});
