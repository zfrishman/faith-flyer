// Every hazard record: what touching it does, and that each kind can be drawn.
import { test, expect } from '@playwright/test';

test('each hazard hits, pushes or spares the plane as its record says', async ({ page }) => {
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF);
  const got = await page.evaluate(async () => {
    const { THINGS, spotOf } = await import('/src/flight/things.js');
    const { GY } = await import('/src/data/constants.js');
    const { game } = await import('/src/core/state.js');
    const { BIRD_BODY, WING_BODY, birdFruit } = await import('/src/render/eden-flyers.js');
    game.t = 0;
    const plane = (y) => ({ x: 1000, y, vy: 0, wobT: 0, inHeat: 0 });
    const out = {};
    const touch = (k, it, y) => {
      const P = plane(y);
      const T = THINGS[k];
      const why = T.touch ? T.touch({ k, x: 1000, ...it }, P) : undefined;
      if (T.near) T.near({ k, x: 1000, ...it }, P);
      return why || (P.vy < 0 ? 'lifted' : P.vy > 0 ? 'pushed' : P.inHeat ? 'heated' : 'nothing');
    };
    // On target.
    out.sn = touch('sn', { y: 400 }, 400);
    out.bee = touch('bee', { y: 400 }, 400);
    out.bird = touch('bird', { y: 400 }, 400);
    out.hawk = touch('hawk', { y: 400 }, 400);
    out.deb = touch('deb', { y: 400 }, 400);
    out.vine = touch('vine', { y: 0, y0: 0, len: 300, sway: 0, ph: 0, phase: 0 }, 150);
    out.thistle = touch('thistle', { h: 60 }, GY - 30);
    out.pillar = touch('pillar', { h: 200 }, GY - 100);
    out.devil = touch('devil', { h: 200 }, GY - 100);
    out.heat = touch('heat', { h: 120 }, GY - 60);
    out.gust = touch('gust', { y: 400, w: 80, pow: 5 }, 400);
    out.curl = touch('curl', { y: 400, phase: 0, amp: 0 }, 400);
    out.flag = touch('flag', { y: 400, ang: 0, len: 80 }, 400);
    // The fruit bird: its body is solid, and so is each fruit it has let fall; the sky
    // under it is open until it wakes.
    out.drop = touch('drop', { x0: 1000, y: 400 }, 400);
    out.dropUnder = touch('drop', { x0: 1000, y: 400 }, 400 + BIRD_BODY.ry + 30);
    game.t = 100;
    const bird = { x0: 1000, y: 300, go: 40 }; // (it woke 60 steps ago and has let fruit go)
    const fruit = birdFruit(bird)[0];
    bird.x0 -= fruit.x - 1000; // (the first fruit is now straight above or below the plane)
    out.fruit = touch('drop', bird, fruit.y);
    out.fruitMissed = touch('drop', bird, fruit.y + 120);
    game.t = 0;
    // A winged serpent: solid at its place in a formation, not while it waits in the leaves.
    out.wing = touch('wing', { x0: 1000, y0: 400 }, 400);
    out.wingClear = touch('wing', { x0: 1000, y0: 400 }, 400 + WING_BODY.ry + 30);
    out.wingInLeaves = touch('wing', { x0: 1000, y0: 400, nest: { x: 1000, y0: 250 } }, 400);
    // Well clear.
    out.snFar = touch('sn', { y: 400 }, 480);
    out.pillarAbove = touch('pillar', { h: 200 }, GY - 260);
    out.thistleAbove = touch('thistle', { h: 60 }, GY - 200);
    // Everything has a spot with a position and a size.
    out.spots = Object.keys(THINGS).every((k) => {
      const s = spotOf({ k, x: 10, x0: 10, y: 20, h: 50, y0: 20, len: 100, sway: 0, ph: 0 });
      return Number.isFinite(s.x) && Number.isFinite(s.y) && s.r > 0;
    });
    out.kinds = Object.keys(THINGS).length;
    out.allDraw = Object.values(THINGS).every((T) => typeof T.draw === 'function');
    return out;
  });
  expect(got).toMatchObject({
    sn: 'sn',
    bee: 'bee',
    bird: 'bird',
    hawk: 'hawk',
    deb: 'deb',
    thistle: 'thistle',
    pillar: 'pillar',
    devil: 'lifted',
    heat: 'heated',
    gust: 'pushed',
    drop: 'drop',
    dropUnder: 'nothing',
    fruit: 'fruit',
    fruitMissed: 'nothing',
    wing: 'wing',
    wingClear: 'nothing',
    wingInLeaves: 'nothing',
    curl: 'curl',
    flag: 'flag',
    snFar: 'nothing',
    pillarAbove: 'nothing',
    thistleAbove: 'nothing',
    spots: true,
    allDraw: true,
  });
  expect(got.kinds).toBeGreaterThanOrEqual(26);
  expect(got.vine).toMatch(/vine|nothing/); // shape depends on fields set when it is placed
});

test('every kind the levels place has a record', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'ff',
      JSON.stringify({ open: 9, owned: 6, fly: 0, muted: true, eco: 2, hint: true, grabTip: true }),
    ),
  );
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF);
  const missing = await page.evaluate(async () => {
    const { THINGS } = await import('/src/flight/things.js');
    const { chaptersOf } = await import('/src/data/levels.js');
    const unknown = new Set(),
      seen = new Set(),
      flown = [];
    // Every story, and every chapter of a story told in chapters.
    for (let lv = 0; lv < 10; lv++)
      for (let ch = 0; ch < chaptersOf(lv); ch++) {
        window.startLevel(lv, ch);
        window.FF.launch(-120, 80);
        flown.push([window.FF.view().level, window.FF.game.ch].join('.'));
        for (let m = 0; m < window.FF.view().len + 200; m += 150) {
          window.FF.jump(m * 8, 300); // world units: 8 to a metre
          window.FF.tick(2);
          for (const it of window.FF.items()) {
            seen.add(it.k);
            if (!THINGS[it.k]) unknown.add(it.k);
          }
        }
        window.show('title');
      }
    return { unknown: [...unknown], seen: [...seen].sort(), flown };
  });
  expect(missing.unknown).toEqual([]);
  expect(missing.flown).toEqual([
    '0.0',
    '0.1',
    '0.2',
    '1.0',
    '2.0',
    '3.0',
    '4.0',
    '5.0',
    '6.0',
    '7.0',
    '8.0',
    '9.0',
  ]);
  expect(missing.seen.length).toBeGreaterThan(12); // the sweep really did meet the hazards
  // Eden's three chapters between them: the fruit bird, the tree and rearing serpents, the winged serpents.
  for (const k of ['drop', 'tree', 'rear', 'wing']) expect(missing.seen).toContain(k);
  console.log('kinds met:', missing.seen.join(' '));
});
