// Eden's three chapters (flight/eden-level.js): what each holds, and that its hazards are fair.
// (The save used here has every story open, so `startLevel(0)` flies the last chapter.)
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

/** What chapter `ch` of Eden holds on difficulty `diff`: every hazard as kind and metres, in order. */
const layout = (page, ch, diff) =>
  page.evaluate(
    ([ch, diff]) => {
      const FF = window.FF;
      window.setDifficulty(diff);
      window.startLevel(0, ch);
      FF.tick(2);
      const v = FF.view(),
        sky = v.ground - v.top;
      const bad = ['grass', 'bee', 'wfall', 'drop', 'rock', 'tree', 'rear', 'gust', 'wing'];
      const out = {
        len: v.len,
        haz: FF.items()
          .filter((it) => bad.includes(it.k))
          .map((it) => ({ k: it.k, m: Math.round((it.x0 ?? it.x) / 8), mode: it.mode, nest: !!it.nest }))
          .sort((a, b) => a.m - b.m),
        heal: FF.items().filter((it) => it.k === 'heal').length,
        chests: FF.items()
          .filter((it) => it.k === 'gem')
          .map((it) => ({ m: Math.round(it.x / 8), share: (it.y - v.top) / sky })),
      };
      window.show('title');
      return out;
    },
    [ch, diff],
  );

test('each chapter brings in its own hazards, after 300 m of open sky, and ends in open sky', async ({
  page,
}) => {
  const game = await openGame(page);
  const WANT = [
    {
      len: 2800,
      has: ['grass', 'bee', 'wfall', 'drop', 'rock'],
      not: ['tree', 'rear', 'wing', 'gust'],
      heal: 1,
    },
    {
      len: 3200,
      has: ['tree', 'rear', 'gust', 'bee', 'wfall', 'grass', 'rock'],
      not: ['wing', 'drop'],
      heal: 1,
    },
    {
      len: 4200,
      has: ['wing', 'tree', 'rear', 'wfall', 'gust', 'rock', 'grass'],
      not: ['drop', 'bee'],
      heal: 2,
    },
  ];
  let before = 0;
  for (let ch = 0; ch < 3; ch++) {
    const counts = {};
    for (const diff of ['steady', 'brave']) {
      const L = await layout(page, ch, diff),
        kinds = new Set(L.haz.map((h) => h.k));
      expect(L.len, `chapter ${ch + 1} length`).toBe(WANT[ch].len);
      for (const k of WANT[ch].has) expect(kinds.has(k), `chapter ${ch + 1} (${diff}) has ${k}`).toBe(true);
      for (const k of WANT[ch].not)
        expect(kinds.has(k), `chapter ${ch + 1} (${diff}) has no ${k}`).toBe(false);
      expect(L.haz[0].m, `chapter ${ch + 1} (${diff}): first hazard`).toBeGreaterThanOrEqual(300);
      // The stairs of grass run on from where they start; everything else ends where it stands.
      const last = L.haz[L.haz.length - 1];
      expect(last.m, `chapter ${ch + 1} (${diff}): last hazard`).toBeLessThanOrEqual(L.len - 60 - 130);
      expect(L.heal).toBe(WANT[ch].heal);
      // Three chests, in order along the chapter, each clear of the launch and the gate.
      expect(L.chests).toHaveLength(3);
      for (const c of L.chests) {
        expect(c.m).toBeGreaterThan(300);
        expect(c.m).toBeLessThan(L.len - 300);
      }
      counts[diff] = L.haz.length;
    }
    // The hard level adds hazards; it takes none away.
    expect(counts.brave, `chapter ${ch + 1}: hard has more`).toBeGreaterThan(counts.steady);
    // Each chapter is longer than the one before, and the third is the longest.
    expect(WANT[ch].len).toBeGreaterThan(before);
    before = WANT[ch].len;
  }
  await game.expectHealthy();
});

test('the last chapter ends with the finale: waterfall, wall, three winds, three monkeys, the stairs', async ({
  page,
}) => {
  const game = await openGame(page);
  const L = await layout(page, 2, 'steady');
  const fin = L.haz.filter((h) => h.m >= 2720 && h.k !== 'wing');
  // (the third monkey's own wind stands just before its rock)
  expect(fin.map((h) => (h.k === 'grass' ? h.mode : h.k))).toEqual([
    'wfall',
    'wall',
    'gust',
    'gust',
    'gust',
    'rock',
    'rock',
    'gust',
    'rock',
    'stairs',
  ]);
  // Each idea has room: the winds 100 m apart or more, the monkeys 130 m.
  const at = (k) => fin.filter((h) => h.k === k).map((h) => h.m);
  const winds = at('gust').slice(0, 3),
    rocks = at('rock');
  expect(winds[1] - winds[0]).toBeGreaterThanOrEqual(100);
  expect(winds[2] - winds[1]).toBeGreaterThanOrEqual(100);
  expect(rocks[1] - rocks[0]).toBeGreaterThanOrEqual(130);
  expect(rocks[2] - rocks[1]).toBeGreaterThanOrEqual(130);
  await game.expectHealthy();
});

/**
 * Flies chapter `ch` level at height `y(view)` from `from` metres to `to`, and returns what
 * hurt the plane (kinds), with full health given back after each bump.
 */
const flyLevel = (page, ch, from, to, yOf) =>
  page.evaluate(
    ([ch, from, to, yOf]) => {
      const FF = window.FF;
      window.setDifficulty('steady');
      window.startLevel(0, ch);
      FF.setT(0);
      FF.launch(-150, 80);
      FF.tick(20);
      const v = FF.view(),
        P = FF.p();
      let y = v.top + (v.ground - v.top) * yOf.share;
      if (yOf.blessingNear != null) {
        // The height of the blessing nearest `blessingNear` metres: the line that is drawn there.
        const b = FF.items()
          .filter((it) => it.k === 'b')
          .sort((p, q) => Math.abs(p.x / 8 - yOf.blessingNear) - Math.abs(q.x / 8 - yOf.blessingNear))[0];
        y = b.y;
      }
      FF.jump(from * 8, y);
      const hits = [];
      for (let i = 0; i < 2000 && P.x < to * 8 && FF.st() === 'fly'; i++) {
        P.y = y;
        P.vy = 0;
        P.fuel = P.fuelMax;
        FF.tick(1);
        if (P.hp < P.hpMax) {
          hits.push(P.last);
          P.hp = P.hpMax;
          P.inv = 0;
          P.stun = 0;
        }
      }
      window.show('title');
      return hits;
    },
    [ch, from, to, yOf],
  );

test('the line of blessings over every monkey is safe: no coconut is thrown along it', async ({ page }) => {
  const game = await openGame(page);
  for (let ch = 0; ch < 3; ch++) {
    const L = await layout(page, ch, 'steady');
    const rocks = L.haz.filter((h) => h.k === 'rock');
    for (const rock of rocks) {
      // From before the monkey wakes (175 m away) until well past it, at the height the
      // blessings just before it are drawn at. Monkeys in a row are flown past as a row, so
      // that each wakes when it would in play.
      let from = rock.m;
      for (const r of rocks) if (r.m <= from && from - r.m < 200) from = r.m;
      for (const r of rocks.slice().reverse()) if (r.m <= from && from - r.m < 200) from = r.m;
      const hits = await flyLevel(page, ch, from - 230, rock.m + 40, { blessingNear: rock.m - 50 });
      expect(
        hits.filter((k) => k === 'nut' || k === 'rock'),
        `chapter ${ch + 1}, monkey at ${rock.m} m`,
      ).toEqual([]);
    }
  }
  await game.expectHealthy();
});

test('the fruit bird: the way under it is safe, and its fruit hurts higher up', async ({ page }) => {
  const game = await openGame(page);
  const L = await layout(page, 0, 'steady'),
    bird = L.haz.find((h) => h.k === 'drop');
  expect(bird).toBeTruthy();
  const low = await flyLevel(page, 0, bird.m - 200, bird.m + 130, { share: 0.8 });
  expect(low.filter((k) => k === 'fruit' || k === 'drop')).toEqual([]);
  const mid = await flyLevel(page, 0, bird.m - 200, bird.m + 130, { share: 0.32 });
  expect(mid).toContain('fruit');
  await game.expectHealthy();
});

test('every curtain of winged serpents leaves one window, and a row of blessings runs through it', async ({
  page,
}) => {
  const game = await openGame(page);
  for (const diff of ['steady', 'brave']) {
    const r = await page.evaluate((diff) => {
      const FF = window.FF;
      window.setDifficulty(diff);
      window.startLevel(0, 2);
      FF.tick(2);
      const v = FF.view(),
        wings = FF.items().filter((it) => it.k === 'wing' && !it.nest && !it.rx),
        out = [];
      for (const x of [...new Set(wings.map((w) => w.x0))]) {
        const col = wings.filter((w) => w.x0 === x).sort((a, b) => a.y0 - b.y0);
        if (col.length < 3) continue; // (a serpent of a line)
        const edges = [v.top, ...col.map((w) => w.y0), v.ground];
        let gap = 0,
          mid = 0,
          wide = 0;
        for (let i = 1; i < edges.length; i++) {
          const g = edges[i] - edges[i - 1];
          if (g > 200) wide++;
          if (g > gap) {
            gap = g;
            mid = (edges[i] + edges[i - 1]) / 2;
          }
        }
        const led = FF.items().some(
          (it) => it.k === 'b' && Math.abs(it.x - x) < 400 && Math.abs(it.y - mid) < 40,
        );
        out.push({ m: Math.round(x / 8), gap: Math.round(gap), wide, led });
      }
      window.show('title');
      return out;
    }, diff);
    expect(r.length, `${diff}: curtains`).toBeGreaterThanOrEqual(4);
    for (const c of r) {
      expect(c.wide, `${diff}: curtain at ${c.m} m has one window`).toBe(1);
      // (narrower on the hard level, never narrower than the plane can thread)
      expect(c.gap).toBeGreaterThanOrEqual(diff === 'brave' ? 250 : 290);
      expect(c.led, `${diff}: curtain at ${c.m} m has blessings through its window`).toBe(true);
    }
  }
  await game.expectHealthy();
});
