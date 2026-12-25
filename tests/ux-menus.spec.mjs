// The menus a child meets between flights: the title, the Workshop, the mini-game list,
// the Flight Report and the "turn your tablet sideways" card. These check what a finger and
// an eye need (big enough, far enough apart, on the screen), not only that nothing broke.
import { test, expect } from '@playwright/test';

const MID_GAME = { open: 4, b: 180, hint: true, grabTip: true, fuelTip: true, holdTip: true, muted: true };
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

/**
 * Every button showing inside `screen`: on the screen, at least 44 px each way, and at
 * least 8 px from its neighbours. Returns a list of complaints (empty when all is well).
 */
function fingerProblems(page, screen) {
  return page.evaluate((sel) => {
    const out = [];
    const root = document.querySelector(sel);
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
      if (r.width < 44 || r.height < 44)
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
  }, screen);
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

    test('the title says where the player is, and Play is the biggest thing on it', async ({ page }) => {
      const game = await openGame(page);
      await expect(page.locator('#tprogtxt')).toHaveText('Story 5 of 10');
      await expect(page.locator('#tbless')).toHaveText('180');
      await expect(page.locator('#tdots i.done')).toHaveCount(4);
      await expect(page.locator('#playnext')).toHaveText('▶ Play: Red Sea');
      const area = async (sel) => {
        const b = await page.locator(sel).boundingBox();
        return b.width * b.height;
      };
      const play = await area('#playnext'),
        map = await area('#fly'),
        tile = await area('#title .tile >> nth=0');
      expect(play).toBeGreaterThan(map * 1.5);
      expect(map).toBeGreaterThan(tile * 2);
      expect(await fingerProblems(page, '#title')).toEqual([]);
      expect(await tinyText(page, '#title')).toEqual([]);
      await game.expectHealthy();
    });

    test('the Workshop shows every upgrade, the next plane and Fly! without scrolling', async ({ page }) => {
      const game = await openGame(page);
      await page.evaluate(() => window.openShop());
      await expect(page.locator('#ups .upg')).toHaveCount(6);
      await expect(page.locator('#history')).toBeHidden();
      for (const sel of ['#shopfly', '#planebuybtn', '#ups .upg >> nth=5', '#shop [data-go=home]'])
        await expect(page.locator(sel)).toBeInViewport({ ratio: 1 });
      expect(await scrollNeeded(page, '#shop')).toBe(0);
      expect(await fingerProblems(page, '#shop')).toEqual([]);
      expect(await tinyText(page, '#shop')).toEqual([]);
      await game.expectHealthy();
    });

    test('the mini-game list fits on one screen with its way out in view', async ({ page }) => {
      const game = await openGame(page);
      await page.evaluate(() => window.openMinis());
      await expect(page.locator('#notec .mgtile')).toHaveCount(10);
      await expect(page.locator('#notec [data-go=home]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#notec .mgtile >> nth=9')).toBeInViewport({ ratio: 1 });
      expect(await fingerProblems(page, '#note')).toEqual([]);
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
      await page.locator('#end [data-go=home]').click();
      await expect(page.locator('#title')).toHaveClass(/on/);
      expect(await page.evaluate(() => window.FF.st())).toBe('menu');
      await game.expectHealthy();
    });
  });
}

test('an upgrade the player can afford has a Get button; one they cannot is switched off', async ({
  page,
}) => {
  const game = await openGame(page, { ...MID_GAME, b: 20 });
  await page.evaluate(() => window.openShop());
  const tile = (k) => page.locator(`#ups .upg[data-track="${k}"]`);
  await expect(tile('fuel')).toHaveClass(/can/);
  await expect(tile('fuel').locator('button')).toHaveText('Get · 14 ✨');
  await expect(tile('engine').locator('button')).toBeDisabled();
  await expect(tile('engine').locator('button')).toHaveText('Almost! 24 ✨');
  await expect(page.locator('#planebuybtn')).toHaveCount(0); // 36 is out of reach: a bar instead
  await expect(page.locator('#planebuy .need')).toHaveText('20 / 36 ✨');
  await tile('fuel').locator('button').click();
  expect(await page.evaluate(() => window.FF.g().up.fuel)).toBe(1);
  await expect(page.locator('#sbl')).toHaveText('6');
  await expect(tile('fuel').locator('.pipbar i.on')).toHaveCount(1);
  await expect(tile('fuel').locator('button')).toBeDisabled();
  await game.expectHealthy();
});

test('plane stats are bars that grow with an upgrade, not numbers', async ({ page }) => {
  const game = await openGame(page);
  await page.evaluate(() => window.openShop());
  await expect(page.locator('#myplane')).not.toContainText(/\d/);
  const fuelBar = () =>
    page.locator('#myplane [data-stat="fuel"] .statbar > div').evaluate((el) => parseFloat(el.style.width));
  const before = await fuelBar();
  await page.locator('#ups .upg[data-track="fuel"] button').click();
  expect(await fuelBar()).toBeGreaterThan(before);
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
  await page.locator('#shop [data-go=map]').click();
  await expect(page.locator('#map')).toHaveClass(/on/);
  await game.expectHealthy();
});

test('open mini-games come first in the list and one tap reaches the game', async ({ page }) => {
  const found = (key, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [key + i, 1]));
  const game = await openGame(page, { ...MID_GAME, items: { abr: found('abr', 10) }, starz: { darts: 2 } });
  await page.evaluate(() => window.openMinis());
  const first = page.locator('#notec .mgtile >> nth=0');
  await expect(first).toContainText('Darts');
  await expect(first).toContainText('★★☆');
  await expect(page.locator('#notec .mgtile.lock')).toHaveCount(9);
  await expect(page.locator('#notec .mgtile >> nth=1')).toContainText('Memory Match');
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
      const r = document.getElementById('playnext').getBoundingClientRect();
      return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#turn');
    });
    expect(hit).toBe(true);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#turn')).toBeHidden();
    await page.locator('#playnext').click();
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
