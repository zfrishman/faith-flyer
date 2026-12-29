#!/usr/bin/env node
// Scorecard: what each plane can do, and what each story asks of it, in the same units.
// Run with `npm run score` (or `node tools/lab/score.mjs [tablet|phone] [steady|brave] [story]`).
//
// Three standard pilots fly every story in a plane of every tier, with the parts that tier
// can carry. They differ only in how far ahead they look before steering:
//   careful  about 140 m      average  about 90 m      late  about 55 m
// A pilot steers out of the heights a hazard can reach (the same spans the level builder
// uses), and otherwise for the next blessing or, when the tank is low, the next lamp. It
// never uses the boost, so everything here is true without it. Health is refilled after
// every bump, so a flight always reaches the gate and the bars it lost can be counted.
//
// The headline number is PRESSURE: bars an average pilot loses in the story, divided by the
// bars the plane has. Under 0.5 is comfortable, 0.5 to 1 is fair, over 1 needs better
// flying or a stronger plane.
//
// Each number is the mean of three flights. A rough guide, not the truth: the pilots are
// simple, steer more exactly than a child, and gather nearly every blessing.
// Read the cells against each other. PORT chooses the port of the server it starts.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const DEVICE = process.argv[2] === 'phone' ? 'phone' : 'tablet',
  DIFF = process.argv[3] === 'brave' ? 'brave' : 'steady',
  VIEW = DEVICE === 'phone' ? { width: 844, height: 390 } : { width: 1180, height: 820 },
  ONLY = Number(process.argv[4]) || 0, // a story number, to fly just that one
  CH = (Number(process.env.CH) || 1) - 1, // CH=2 in the environment: the second chapter of a story told in chapters
  PORT = process.env.PORT || 4519,
  PILOTS = [
    ['careful', 1100],
    ['average', 700],
    ['late', 450],
  ],
  // The plane that opens each tier, with every part that tier can carry.
  TIERS = [
    { tier: 1, plane: 0, up: { armor: 1, fuel: 1, wings: 1, magnet: 1, engine: 0 } },
    { tier: 2, plane: 3, up: { armor: 2, fuel: 2, wings: 2, magnet: 2, engine: 1 } },
    { tier: 3, plane: 6, up: { armor: 3, fuel: 3, wings: 3, magnet: 3, engine: 2 } },
    { tier: 4, plane: 10, up: { armor: 4, fuel: 4, wings: 4, magnet: 4, engine: 3 } },
  ],
  BARE = { tier: 0, plane: 0, up: { armor: 0, fuel: 0, wings: 0, magnet: 0, engine: 0 } };

const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore', env: { ...process.env, PORT } });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();

async function withPlane(setup, fn) {
  const ctx = await browser.newContext({ viewport: VIEW });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.addInitScript(
    ([setup, diff]) =>
      localStorage.setItem(
        'ff',
        JSON.stringify({
          muted: true,
          eco: 2,
          hint: true,
          fuelTip: true,
          grabTip: true,
          holdTip: true,
          starter: true,
          open: 9,
          diff,
          owned: setup.plane,
          fly: setup.plane,
          up: setup.up,
        }),
      ),
    [setup, DIFF],
  );
  await page.goto(`http://localhost:${PORT}/?playtest&nosw`);
  await page.waitForFunction(() => window.FF && window.startLevel);
  try {
    return await fn(page);
  } finally {
    await ctx.close();
  }
}

/** What the plane in use can do, measured by flying it in an empty sky. */
const card = (page) =>
  page.evaluate(() => {
    const FF = window.FF;
    const rate = (hold) => {
      window.startLevel(0);
      FF.launch(-150, 100);
      FF.items().splice(0, FF.items().length);
      const v = FF.view(),
        sky = v.ground - v.top,
        y0 = hold ? v.ground - 0.25 * sky : v.top + 0.25 * sky;
      FF.jump(3000, y0);
      const P = FF.p();
      FF.hold(!hold);
      for (let i = 0; i < 40; i++) {
        P.y = y0;
        P.vy = 0;
        P.fuel = P.fuelMax;
        FF.tick(1);
      }
      FF.hold(hold);
      const x0 = P.x;
      let n = 0;
      while (Math.abs(P.y - y0) < 0.3 * sky && n < 600) {
        P.fuel = P.fuelMax;
        FF.tick(1);
        n++;
      }
      return { secs: n / 60, m: (P.x - x0) / 8 };
    };
    const up = rate(true),
      down = rate(false),
      P = FF.p();
    window.show('title');
    return {
      bars: P.hpMax,
      tank: P.fuelMax,
      boosts: P.charges,
      climb: Math.round(30 / up.secs), // % of the sky a second
      dive: Math.round(30 / down.secs),
      climbM: Math.round(up.m), // metres flown while rising 30% of the sky
      diveM: Math.round(down.m),
    };
  });

/** One flight of story `level` by a pilot who looks `look` units ahead and keeps to `home` of the way down the sky. */
const flyOnce = (page, level, look, home) =>
  page.evaluate(
    async ([level, look, home, ch]) => {
      const FF = window.FF,
        { THINGS } = await import('./src/flight/things.js'),
        { BIRD, birdAt, birdFruit, wingAt } = await import('./src/render/eden-flyers.js');
      window.startLevel(level, ch);
      if (FF.view().level !== level || FF.st() !== 'aim') return null;
      FF.setT(0);
      FF.launch(-150, 100);
      const hurts = (it) => {
        const T = THINGS[it.k];
        if (!T || !T.bad || !T.touch || it.k === 'devil') return false;
        // (a shark's fin, whose colour says how high it will leap, is read from close by)
        if (it.k === 'shark') return !!it.go || it.x - FF.p().x < Math.min(look, 520);
        // (not yet shown)
        return !((it.k === 'tree' || it.k === 'grass') && !it.go);
      };
      const b0 = FF.g().b;
      let lost = 0,
        dry = 0,
        lowFuel = 1,
        frames = 0,
        hazards = 0,
        risk = 0;
      const seen = new Set(),
        hits = [];
      while (!['done', 'cut', 'win'].includes(FF.st()) && frames < 60 * 300) {
        const p = FF.p(),
          v = FF.view(),
          sky = v.ground - v.top;
        let want = v.top + sky * home;
        // Something worth having, if nothing is in the way: a lamp when the tank is low,
        // else the next blessing.
        const low = p.fuel / p.fuelMax < 0.5;
        const good = FF.items().find(
          (it) =>
            !it.got &&
            it.x > p.x + 40 &&
            it.x < p.x + look &&
            (low ? it.k === 'f' : it.k === 'b' || it.k === 'f'),
        );
        if (good) want = good.y;
        // Where a thing reaches along the level, and the heights to stay out of near it.
        const reach = (it) =>
          it.k === 'wing'
            ? [it.x0 - (it.rx || 0) - 60, it.x0 + (it.rx || 0) + 60]
            : it.k === 'drop'
              ? [it.x0 - 40, it.x0 + 900]
              : [it.x, it.x + (it.k === 'storm' ? it.w / 2 : it.w || 0)];
        const keepOut = (it) => {
          if (it.k === 'wfall') return [[v.top + sky * 0.3 - 110, v.ground + 110]];
          if (it.k === 'wing') {
            // (a winged serpent is steered round where it is now; one still flying out of
            // its tree, where it is going)
            // A wheel is not threaded: the pilot goes over or under the whole ring.
            if (it.rx) return [[it.y0 - it.ry - 102, it.y0 + it.ry + 102]];
            const w = wingAt(it),
              y = w.out < 1 ? it.y0 : w.y;
            return [[y - 102, y + 102]];
          }
          if (it.k === 'drop') {
            // The bird itself, and each fruit where it will be when the plane gets to it.
            const out = [[v.top - 200, birdAt(it).y + 140]];
            for (const f of birdFruit(it)) {
              if (f.splat != null || f.x < p.x - 120) continue;
              const age = Math.sqrt(Math.max(0, (2 * (f.y - it.y - 56)) / BIRD.pull)),
                then = age + Math.max(0, f.x - p.x) / Math.max(6, p.vx || 11),
                y = it.y + 56 + (BIRD.pull * then * then) / 2;
              if (y < v.ground) out.push([y - 100, y + 100]);
            }
            return out;
          }
          const s = FF.span(it);
          return [[s[0] - 110, s[1] + 110]];
        };
        const ahead = FF.items()
          .filter((it) => hurts(it) && reach(it)[1] > p.x - 150 && reach(it)[0] < p.x + look)
          .sort((a, b) => reach(a)[0] - reach(b)[0]);
        const near = ahead[0];
        if (near) {
          if (!seen.has(near)) {
            seen.add(near);
            hazards++;
            risk += near.k === 'tree' || near.k === 'rear' || near.k === 'storm' ? 2 : 1;
          }
          // Everything that stands with the nearest thing is passed in one move: the
          // heights none of them reaches are the ways through, and the pilot takes the one
          // nearest to where it wanted to be.
          const group = ahead.filter((it) => reach(it)[0] < reach(near)[1] + 260),
            shut = group.flatMap(keepOut).sort((a, b) => a[0] - b[0]),
            ways = [];
          let y = v.top + 40;
          for (const [a, b] of shut) {
            if (a > y) ways.push([y, a]);
            y = Math.max(y, b);
          }
          if (y < v.ground - 40) ways.push([y, v.ground - 40]);
          if (ways.length && !ways.some(([a, b]) => want >= a && want <= b)) {
            const edge = ([a, b]) => {
              const give = Math.min(30, (b - a) / 2);
              return want < a ? a + give : b - give;
            };
            want = ways
              .map(edge)
              .reduce((best, e) => (Math.abs(e - want) < Math.abs(best - want) ? e : best));
          } else if (!ways.length && shut.length) {
            // No way through is clear by the pilot's margin: take the middle of the widest gap.
            let wide = 0;
            let top = v.top + 40;
            for (const [a, b] of shut.concat([[v.ground - 40, v.ground]])) {
              if (a - top > wide) {
                wide = a - top;
                want = (a + top) / 2;
              }
              top = Math.max(top, b);
            }
          }
        }
        FF.hold(p.y > want + 12);
        FF.tick(1);
        frames++;
        if (p.hp < p.hpMax) {
          hits.push(`${p.last}@${Math.round(p.x / 8)}`);
          lost += p.hpMax - p.hp;
          p.hp = p.hpMax;
        }
        lowFuel = Math.min(lowFuel, p.fuel / p.fuelMax);
        if (p.fuel <= 0) {
          dry++;
          p.fuel = p.fuelMax * 0.4;
        }
      }
      const share = FF.game.blessAll ? FF.game.blessGot / FF.game.blessAll : 0;
      for (let i = 0; i < 60 * 12 && FF.st() === 'cut'; i++) FF.tick(1);
      const out = {
        lost,
        hits,
        bars: FF.p().hpMax,
        dry,
        lowFuel,
        share,
        secs: frames / 60,
        paid: FF.g().b - b0,
        hazards,
        risk,
        gate: FF.st() !== 'done',
      };
      window.show('title');
      return out;
    },
    [level, look, home, CH],
  );

/**
 * A pilot's result for a story: the mean of three flights that keep to a slightly different
 * height, so one lucky or unlucky line through the hazards does not decide the number.
 */
const HOMES = [0.38, 0.45, 0.52];
async function fly(page, level, look) {
  const runs = [];
  for (const home of HOMES) {
    const r = await flyOnce(page, level, look, home);
    if (!r) return null;
    runs.push(r);
  }
  const mean = (k) => runs.reduce((a, r) => a + r[k], 0) / runs.length;
  // With HITS=1 in the environment, each flight's bumps are listed: what, and how far along.
  if (process.env.HITS)
    runs.forEach((r, i) => console.log(`    look ${look} home ${HOMES[i]}: ${r.hits.join(' ') || 'clean'}`));
  return {
    lost: mean('lost'),
    bars: runs[0].bars,
    dry: runs.reduce((a, r) => a + r.dry, 0),
    lowFuel: Math.min(...runs.map((r) => r.lowFuel)),
    share: mean('share'),
    secs: mean('secs'),
    paid: Math.round(mean('paid')),
    hazards: Math.round(mean('hazards')),
    risk: Math.round(mean('risk')),
  };
}

const pad = (s, n) => String(s).padEnd(n),
  lpad = (s, n) => String(s).padStart(n),
  P2 = (x) => (x == null ? '   —' : lpad(x.toFixed(2), 4));

console.log(`\nSCORECARD  ${DEVICE}, ${DIFF}\n`);
console.log('WHAT EACH PLANE CAN DO (with the parts its tier can carry)');
console.log(
  '  plane            bars  tank  boosts  climb %sky/s  dive %sky/s   metres to rise / drop 30% of the sky',
);
const cards = [];
for (const setup of [BARE, ...TIERS]) {
  const c = await withPlane(setup, card);
  cards.push(c);
  console.log(
    `  ${pad(setup.tier ? `tier ${setup.tier} equipped` : 'Glider, no parts', 16)} ${lpad(c.bars, 4)}  ${lpad(c.tank, 4)}  ${lpad(c.boosts, 6)}  ${lpad(c.climb, 12)}  ${lpad(c.dive, 11)}   ${c.climbM} m / ${c.diveM} m`,
  );
}

console.log('\nWHAT EACH STORY ASKS');
console.log(
  '  PRESSURE = bars an average pilot loses / bars the plane has   (<0.5 comfortable, 0.5-1 fair, >1 needs more)',
);
console.log(
  '  story  needs | bare  tier1 tier2 tier3 tier4 | careful late | hazards  bars at risk | blessings  low fuel | pays  part costs  flights/part | secs',
);
// The tier a story asks for, and the tier whose prices its pay is meant to match.
const NEED = (i) => (i >= 9 ? 3 : i >= 6 ? 2 : 1),
  PAYS_FOR = (i) => (i >= 9 ? 4 : i >= 6 ? 3 : i >= 3 ? 2 : 1),
  PRICE = (t) => 100 * 2 ** (t - 1);
const rows = [];
for (let level = 0; level < 10; level++) {
  if (ONLY && level !== ONLY - 1) continue;
  const need = NEED(level),
    cells = [];
  let own = null,
    careful = null,
    late = null;
  for (const setup of [BARE, ...TIERS]) {
    if (setup.tier === 0 && level > 2) {
      cells.push(null);
      continue;
    }
    const r = await withPlane(setup, (page) => fly(page, level, PILOTS[1][1]));
    cells.push(r ? r.lost / r.bars : null);
    if (setup.tier === need) {
      own = r;
      careful = await withPlane(setup, (page) => fly(page, level, PILOTS[0][1]));
      late = await withPlane(setup, (page) => fly(page, level, PILOTS[2][1]));
    }
  }
  rows.push({ level, need, cells, own });
  console.log(
    `  ${lpad(level + 1, 5)}  tier ${need} | ${cells.map(P2).join('  ')} |   ${P2(careful.lost / careful.bars)} ${P2(late.lost / late.bars)} | ${lpad(own.hazards, 7)}  ${lpad(own.risk, 12)} | ${lpad(Math.round(own.share * 100) + '%', 9)}  ${lpad(own.dry ? 'RAN DRY' : Math.round(own.lowFuel * 100) + '%', 8)} | ${lpad(own.paid, 4)}  ${lpad(PRICE(PAYS_FOR(level)), 10)}  ${lpad((PRICE(PAYS_FOR(level)) / Math.max(1, own.paid)).toFixed(1), 12)} | ${lpad(Math.round(own.secs), 4)}`,
  );
}
console.log(
  '\n  bare = the Glider with no parts (stories 1-3 only).  — = that plane may not fly that story.',
);
console.log(
  '  careful / late: the same story and plane as the "needs" column, flown by the other two pilots.',
);
console.log('  blessings, low fuel, pays, secs: the average pilot in the plane the story needs.');
console.log('  part costs: one part of the tier the story pays toward (stories 1-3, 4-6, 7-9, 10).\n');
await browser.close();
srv.kill();
