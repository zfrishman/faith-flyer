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
        // (the finale, from 3520 m, is built by hand)
        set = L.filter((it) => (it.k === 'wfall' || it.k === 'rock') && it.x < 3520 * 8),
        solid = L.filter((it) => ['tree', 'rear', 'grass'].includes(it.k));
      const close = set.filter((s) =>
        solid.some((o) => o.x + (o.k === 'grass' ? o.w : 0) > s.x - 110 * 8 && o.x < s.x + 180 * 8),
      ).length;
      window.show('title');
      return { kinds: set.map((s) => s.k).sort(), close };
    }, diff);
    expect(r.close).toBe(0);
    // One monkey is met by itself early on; the others wait in the finale.
    expect(r.kinds.filter((k) => k === 'rock').length).toBe(1);
    expect(r.kinds.filter((k) => k === 'wfall').length).toBe(diff === 'brave' ? 3 : 2);
  }
  await game.expectHealthy();
});

test("Eden's finale: a fruit, a waterfall, a wall of grass, three sections of wind, three monkeys, then the stairs", async ({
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
            it.x >= 3490 * 8 &&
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
      'rock', // two monkeys (the list drops repeats)
      'gust-', // the wind the third monkey throws into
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
    const L = window.FF.items().filter((it) => it.x >= 3490 * 8),
      rocks = L.filter((it) => it.k === 'rock').sort((a, b) => a.x - b.x),
      m = (it) => Math.round(it.x / 8),
      grass = L.filter((it) => it.k === 'grass').sort((a, b) => a.x - b.x),
      winds = L.filter((it) => it.k === 'gust').sort((a, b) => a.x - b.x);
    return {
      wallEnd: m(grass[0]) + Math.round(grass[0].w / 8),
      down: m(winds[0]),
      up: m(winds[1]),
      last: m(winds[2]),
      windHalf: Math.round(winds[0].w / 8),
      rock: m(rocks[0]),
      rocks: rocks.length,
      windy: rocks.filter((r) => r.wind).length,
      lastRock: m(rocks[rocks.length - 1]),
      stairs: m(grass[1]),
      stairsEnd: m(grass[1]) + Math.round(grass[1].w / 8),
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
  expect([at.rocks, at.windy]).toEqual([3, 1]);
  expect(at.stairs - at.lastRock).toBeGreaterThanOrEqual(100);
  // The gate (4940 m) stands well clear of the last grass.
  expect(4940 - at.stairsEnd).toBeGreaterThanOrEqual(130);
  expect(at.guide).toBe(1);
  await game.expectHealthy();
});

test('the third monkey throws faster, and the wind carries its coconuts up the sky, where they still hurt', async ({
  page,
}) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const FF = window.FF,
      { rockNuts } = await import('./src/render/eden-hazards.js');
    window.startLevel(0);
    FF.launch(-150, 100);
    const rock = FF.items().find((it) => it.k === 'rock' && it.wind),
      plain = FF.items().find((it) => it.k === 'rock' && !it.wind);
    FF.jump(rock.x - 1300, FF.view().top + 80);
    FF.p().inv = 999;
    // The fastest any coconut of each monkey climbs, in units a step, over six seconds.
    const was = new Map();
    let windy = 0,
      calm = 0,
      inWind = null;
    plain.go = rock.go = FF.game.t;
    for (let i = 0; i < 360; i++) {
      FF.game.t++;
      for (const [it, set] of [
        [rock, 1],
        [plain, 0],
      ])
        for (const nut of rockNuts(it)) {
          const key = set + ':' + nut.n,
            rise = was.has(key) ? was.get(key) - nut.y : 0;
          was.set(key, nut.y);
          if (set) windy = Math.max(windy, rise);
          else calm = Math.max(calm, rise);
          if (set && !inWind && Math.abs(nut.x - rock.wind.x) < 60 && nut.y > FF.view().top + 150)
            inWind = { x: nut.x, y: nut.y, t: FF.game.t };
        }
    }
    // Put the plane on a coconut that is inside the wind.
    FF.p().inv = 0;
    const P = FF.p(),
      full = P.hp;
    FF.jump(inWind.x, inWind.y);
    FF.game.t = inWind.t - 1;
    FF.tick(1);
    const thrown = (set) => [...was.keys()].filter((k) => k.startsWith(set + ':')).length,
      top = Math.min(...[...was.entries()].filter(([k]) => k.startsWith('1:')).map(([, y]) => y));
    return {
      windy: Math.round(windy),
      calm: Math.round(calm),
      thrown: [thrown(1), thrown(0)],
      reachedTop: top < FF.view().top + 60,
      lost: full - P.hp,
      why: P.last,
    };
  });
  expect(r.thrown[0]).toBeGreaterThanOrEqual(r.thrown[1] * 1.5); // half as many throws again, or more
  expect(r.reachedTop).toBe(true);
  expect(r.windy).toBeLessThan(30); // carried up, not shot out of sight
  expect(r.lost).toBe(1);
  await game.expectHealthy();
});

test('serpents come in three sizes, by where they stand in the story', async ({ page }) => {
  const game = await openGame(page);
  for (const diff of ['steady', 'brave']) {
    const r = await page.evaluate((diff) => {
      window.setDifficulty(diff);
      window.startLevel(0);
      const v = window.FF.view(),
        span = v.ground - v.top,
        L = window.FF.items(),
        solid = L.filter((it) => ['tree', 'rear', 'grass', 'wfall', 'rock'].includes(it.k)).sort(
          (a, b) => a.x - b.x,
        ),
        snakes = solid.filter((it) => it.k === 'tree' || it.k === 'rear');
      const out = snakes.map((s) => ({
        k: s.k,
        size: s.size,
        share: (s.k === 'tree' ? s.len : s.h) / span,
        out: s.k === 'tree' ? s.len - 215 : 0,
        after: Math.min(9999, ...solid.filter((o) => o.x > s.x).map((o) => (o.x - s.x) / 8)),
      }));
      window.show('title');
      return out;
    }, diff);
    const sizes = new Set(r.map((s) => s.size));
    expect(sizes.has('short') && sizes.has('long')).toBe(true);
    // The first of each kind is never long, and a long one always has open sky after it.
    expect(r.find((s) => s.k === 'tree').size).not.toBe('long');
    expect(r.find((s) => s.k === 'rear').size).not.toBe('long');
    for (const s of r) {
      if (s.size === 'long') expect(s.after).toBeGreaterThanOrEqual(230);
      if (s.after < 200) expect(s.size).toBe('short');
      // No serpent closes the sky: there is always a third of it left to fly through.
      expect(s.share).toBeLessThanOrEqual(0.67);
      // A tree serpent of any size hangs at least a head and neck below the leaves (215).
      if (s.k === 'tree') expect(s.out).toBeGreaterThanOrEqual(85);
    }
    const of = (k, size) => r.filter((s) => s.k === k && s.size === size).map((s) => s.share);
    for (const k of ['tree', 'rear'])
      for (const long of of(k, 'long'))
        for (const other of [...of(k, 'short'), ...of(k, 'medium')])
          expect(long).toBeGreaterThan(other * 1.1);
  }
  await game.expectHealthy();
});

test('a rearing serpent is low when it comes onto the screen and rises as the plane comes', async ({
  page,
}) => {
  const game = await openGame(page);
  const r = await page.evaluate(async () => {
    const FF = window.FF,
      { rearH } = await import('./src/render/eden-hazards.js');
    window.startLevel(0);
    FF.launch(-150, 100);
    const rear = FF.items().find((it) => it.k === 'rear'),
      v = FF.view();
    FF.jump(rear.x - v.w - 600, v.top + 60);
    FF.p().inv = 999;
    const seen = [];
    let firstOn = null;
    for (let i = 0; i < 400 && FF.p().x < rear.x - 150; i++) {
      FF.p().fuel = FF.p().fuelMax;
      FF.p().y = v.top + 60;
      FF.p().vy = 0;
      FF.tick(1);
      const onScreen = rear.x - FF.view().cam < FF.view().w;
      if (onScreen) {
        if (firstOn === null) firstOn = rearH(rear) / rear.h;
        seen.push(rearH(rear) / rear.h);
      }
    }
    // Its head hurts where it is now, not where it will be: put the plane at the full height.
    return {
      firstOn,
      rising: seen.filter((h, i) => i && h > seen[i - 1]).length,
      atArrival: seen[seen.length - 1],
      steps: seen.length,
    };
  });
  expect(r.firstOn).toBeLessThan(0.45); // seen low at first
  expect(r.rising).toBeGreaterThan(40); // and watched rising for most of a second
  expect(r.atArrival).toBe(1); // at its full height before the plane is there
  expect(r.steps - r.rising).toBeGreaterThan(10); // with a moment to spare
  await game.expectHealthy();
});
