// Eden's set pieces (flight/world.js EDEN_SET): the waterfall and the monkey's rock.
import { test, expect } from '@playwright/test';

async function openGame(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('ff'))
      localStorage.setItem('ff', JSON.stringify({ open: 9, hint: true, muted: true, eco: 2, fuelTip: true }));
  });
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
 * Flies past the first `kind` in Eden with every other thing taken away. The plane is held
 * at `share` of the way down the sky until it reaches the piece; from there it is held
 * level (`level`), or left to the player's thumb, pressed (`hold`) or not.
 */
const pass = (page, kind, share, mode) =>
  page.evaluate(
    ([kind, share, mode]) => {
      const FF = window.FF;
      window.setDifficulty('steady');
      window.startLevel(0);
      FF.launch(-150, 100);
      const L = FF.items(),
        it = L.find((x) => x.k === kind);
      for (let i = L.length - 1; i >= 0; i--) if (L[i] !== it) L.splice(i, 1);
      const v = FF.view(),
        y = v.top + (v.ground - v.top) * share;
      FF.jump(it.x - 1700, y);
      const hp = FF.p().hp;
      let low = y;
      for (let i = 0; i < 330 && FF.p().x < it.x + 400; i++) {
        const P = FF.p();
        P.fuel = P.fuelMax;
        if (mode === 'level' || P.x < it.x - 170) {
          P.y = y;
          P.vy = 0;
          FF.hold(false);
        } else FF.hold(mode === 'hold');
        FF.tick(1);
        low = Math.max(low, FF.p().y);
      }
      const out = { lost: hp - FF.p().hp, sank: (low - y) / (v.ground - v.top) };
      window.show('title');
      return out;
    },
    [kind, share, mode],
  );

for (const size of [
  { name: 'phone', width: 844, height: 390 },
  { name: 'tablet', width: 1180, height: 820 },
]) {
  test(`${size.name}: a waterfall presses the plane down even against a held climb, and its rocks hurt`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const game = await openGame(page);
    const high = await pass(page, 'wfall', 0.1, 'hold');
    expect(high.lost).toBe(0);
    expect(high.sank).toBeGreaterThan(0.12); // it cannot be out-climbed
    expect(high.sank).toBeLessThan(0.4); // but going in high and climbing is always safe
    const low = await pass(page, 'wfall', 0.65, 'hold');
    expect(low.lost).toBe(1);
    await game.expectHealthy();
  });

  test(`${size.name}: the monkey's rock can be passed, and its coconuts and the rock itself hurt`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    const game = await openGame(page);
    const lost = [];
    for (const share of [0.04, 0.16, 0.22, 0.28, 0.34, 0.46, 0.7])
      lost.push((await pass(page, 'rock', share, 'level')).lost);
    expect(lost[0]).toBe(1); // the high lob
    expect(lost.slice(1, 5)).toEqual([0, 0, 0, 0]); // the way over, between the throws
    expect(lost[5]).toBe(1); // the low toss, or the monkey
    expect(lost[6]).toBe(1); // the rock
    await game.expectHealthy();
  });
}

test('the set pieces stand clear of serpents and grass on both levels', async ({ page }) => {
  const game = await openGame(page);
  for (const diff of ['steady', 'brave']) {
    const r = await page.evaluate((diff) => {
      window.setDifficulty(diff);
      window.startLevel(0);
      const L = window.FF.items(),
        // (the finale, from 3900 m, is built by hand)
        set = L.filter((it) => (it.k === 'wfall' || it.k === 'rock') && it.x < 3900 * 8),
        solid = L.filter((it) => ['tree', 'rear', 'grass'].includes(it.k));
      const close = set.filter((s) =>
        solid.some((o) => o.x + (o.k === 'grass' ? o.w : 0) > s.x - 110 * 8 && o.x < s.x + 180 * 8),
      ).length;
      window.show('title');
      return { kinds: set.map((s) => s.k).sort(), close };
    }, diff);
    expect(r.close).toBe(0);
    // Brave's extra serpents leave room for only one rock before the finale's own.
    expect(r.kinds.filter((k) => k === 'rock').length).toBe(diff === 'brave' ? 1 : 2);
    expect(r.kinds.filter((k) => k === 'wfall').length).toBe(diff === 'brave' ? 3 : 2);
  }
  await game.expectHealthy();
});

test("Eden's finale: a fruit, a waterfall, a wall of grass, three sections of wind, the monkey, then the stairs", async ({
  page,
}) => {
  const game = await openGame(page);
  for (const diff of ['steady', 'brave']) {
    const order = await page.evaluate((diff) => {
      window.setDifficulty(diff);
      window.startLevel(0);
      const out = window.FF.items()
        .filter(
          (it) =>
            it.x >= 3870 * 8 &&
            ['heal', 'wfall', 'grass', 'gust', 'rock', 'tree', 'rear', 'bee'].includes(it.k),
        )
        .sort((a, b) => a.x - b.x)
        .map(
          (it) => it.k + (it.k === 'gust' ? (it.pow > 0 ? '+' : '-') : it.k === 'grass' ? ':' + it.mode : ''),
        );
      window.show('title');
      return out.filter((k, i) => k !== out[i - 1]); // a gust is two columns, one above the other
    }, diff);
    expect(order).toEqual([
      'heal',
      'wfall',
      'grass:wall',
      'gust+', // three sections of wind, each blowing one way
      'gust-',
      'gust+',
      'rock',
      'grass:stairs',
    ]);
  }
  await game.expectHealthy();
});

test("the ideas of Eden's finale stand apart, with open sky between them", async ({ page }) => {
  const game = await openGame(page);
  const at = await page.evaluate(() => {
    window.startLevel(0);
    const L = window.FF.items().filter((it) => it.x >= 3870 * 8),
      m = (it) => Math.round(it.x / 8),
      grass = L.filter((it) => it.k === 'grass').sort((a, b) => a.x - b.x),
      winds = L.filter((it) => it.k === 'gust').sort((a, b) => a.x - b.x);
    return {
      wallEnd: m(grass[0]) + Math.round(grass[0].w / 8),
      down: m(winds[0]),
      up: m(winds[1]),
      last: m(winds[2]),
      windHalf: Math.round(winds[0].w / 8),
      rock: m(L.find((it) => it.k === 'rock')),
      stairs: m(grass[1]),
      // the guiding blessings: a level line through both winds
      guide: new Set(
        L.filter((it) => it.k === 'b' && m(it) > m(winds[0]) - 50 && m(it) < m(winds[2]) + 50).map((it) =>
          Math.round(it.y),
        ),
      ).size,
    };
  });
  // The plane covers about 85 m a second: 100 m of open sky is over a second to breathe.
  expect(at.down - at.windHalf - at.wallEnd).toBeGreaterThanOrEqual(100);
  expect(at.up - at.down).toBeGreaterThanOrEqual(2 * at.windHalf + 50);
  expect(at.last - at.up).toBeGreaterThanOrEqual(2 * at.windHalf + 50);
  expect(at.rock - (at.last + at.windHalf)).toBeGreaterThanOrEqual(100);
  expect(at.stairs - at.rock).toBeGreaterThanOrEqual(100);
  expect(at.guide).toBe(1);
  await game.expectHealthy();
});
