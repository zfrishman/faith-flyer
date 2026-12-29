import { game } from '../core/state.js';
import { bandY, flightTop } from '../core/view.js';
import { GY, M } from '../data/constants.js';
import { LEVELS, finishM, levelM } from '../data/levels.js';
import { EDEN_ITEMS } from '../data/items.js';
import { makeCol, pickEden } from './collectibles.js';
import { ABR_T, BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { G } from '../core/save.js';
import { placeStoryCols, placeStoryHaz } from './story-levels.js';
import { THINGS, spotOf } from './things.js';
import { cloudSize } from '../render/noah-hazards.js';
import { floorY } from './floor.js';
import { edenChest, edenHeal, edenRainbows, guideEden, placeEden } from './eden-level.js';
import { guideNoah, noahChest, noahHeal, placeNoah } from './noah-level.js';

export const areaIndex = () => game.cur,
  areaId = () => LEVELS[game.cur].bg,
  metersOf = (x) => Math.max(0, Math.floor(x / M));

function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildSegment() {
  const id = game.cur,
    rnd = mulberry((id + 1) * 9973 + 17),
    hard = 1 + id * 0.18;
  for (let m = 420; m < levelM() - 600; m += 700)
    game.things.push({
      x: m * M,
      y: bandY(0.5),
      k: 'up',
      r: 120,
    });
  // A story with three treasure chests scatters no other collectibles.
  const trio = !!LEVELS[id].trio;
  if (!trio) placeBookTreasures(id, rnd);
  placeFuel(id);
  if (!trio) {
    placeCols(id);
    thinTreasures();
  }
  placeHazards(id, hard);
  placeHeal(id);
  placePowerUps(id);
  if (!trio) placeStar(id);
  game.things.push({
    x: finishM() * M,
    y: 360,
    k: 'fin',
    id,
    got: 0,
  });
  stampGold();
  placeBlessings(id);
  if (id === 0) guideEden(blessingValue(id));
  if (id === 1) guideNoah(blessingValue(id));
  game.trioAt = null;
  if (trio) placeTrio();
  // What every blessing in the story is worth together: the second star is a share of this.
  game.blessAll = game.things.reduce((n, it) => n + (it.k === 'b' ? it.v : 0), 0);
  game.blessGot = 0;
  game.blessFull = 0;
}

/** The older book treasures and artefacts, in the stories that still scatter them. */
function placeBookTreasures(id, rnd) {
  const left = BOOK.filter((a) => !G.found.a.includes(a.id));
  const bag = (left.length ? left : BOOK).slice();
  const count = id === 1 ? 4 : 2;
  for (let n = 0; n < count && bag.length; n++) {
    const j = Math.floor(rnd() * bag.length),
      a = bag.splice(j, 1)[0];
    game.things.push({
      x: (700 + n * 900) * M,
      y: bandY(0.55),
      k: 'a',
      id: a.id,
      pair: a.pair,
      got: 0,
    });
  }
  const list = id === 0 ? EDEN_MAIN.concat(EDEN_BONUS) : id === 1 ? NOAH_T : id === 2 ? ABR_T : [];
  list.forEach((tr, n) => {
    if (G.found.t.includes(tr.id)) return;
    game.things.push({
      x: (560 + n * 420) * M,
      y: tr.rare ? bandY(0.28) : bandY(0.62),
      k: 't',
      id: tr.id,
      got: 0,
    });
  });
}

// --- The shape of a story ------------------------------------------------------------------
// Every story has four scenes and the same rhythm: a calm opening, one new hazard met on its
// own terms, a challenge stretch where the hazards crowd in, and an easy run to the gate.
// Each number stretches (above 1) or squeezes the gaps between hazards in that scene.
export const LEVEL_SHAPE = [1.3, 1.05, 0.82, 1.25];

/** How many story treasures one flight shows. The rest take their turn on later flights. */
export const TREASURES_PER_FLIGHT = 7;

/**
 * Leaves only a handful of the story's treasures in the sky, a different handful each flight,
 * so that a treasure is a find and not wallpaper. Every treasure comes round in a few flights.
 */
function thinTreasures() {
  const cols = game.things.filter((it) => it.k === 'col').sort((a, b) => a.x - b.x);
  const stride = Math.ceil(cols.length / TREASURES_PER_FLIGHT);
  if (stride < 2) return;
  const turn = (G.flights || 0) % stride;
  const drop = new Set(cols.filter((_, n) => n % stride !== turn));
  game.things = game.things.filter((it) => !drop.has(it));
}

// --- Blessings ---------------------------------------------------------------------------
// Blessings come in small formations with open sky between them, so that only one or two
// shapes are on screen at a time and each one suggests a line to fly: a hill, a dip, a climb,
// a dive, or a level row that threads the safe gap beside a hazard and ends in a big one.
// There are about a third as many as the old unbroken wave, and each is worth more
// (`blessingValue`), so a flight earns about what it did.

/** Metres from the start of one formation to the start of the next. */
const FORMATION_GAP = 310;
/** A big blessing, the reward at the end of a climb or just past a hazard, is worth this many. */
const BIG_TIMES = 2;
// Each shape: metres along and fraction of the sky up (negative) or down, per blessing.
const SHAPES = {
  hill: [
    [0, 0],
    [26, -0.09],
    [52, -0.12],
    [78, -0.09],
    [104, 0],
  ],
  dip: [
    [0, 0],
    [26, 0.09],
    [52, 0.12],
    [78, 0.09],
    [104, 0],
  ],
  climb: [
    [0, 0],
    [28, -0.08],
    [56, -0.16],
    [84, -0.24],
  ],
  dive: [
    [0, 0],
    [28, 0.08],
    [56, 0.16],
    [84, 0.24],
  ],
};

/**
 * What one ordinary blessing is worth on level `id`: 1 in the first three stories, then 2,
 * then 4, then 7 in the last. Everything a flight pays is a multiple of this, and the
 * Workshop's prices double each tier beside it (data/planes.js), so one good flight in the
 * stories of a tier pays for about one part of that tier.
 */
const WORTH = [1, 1, 1, 2, 2, 2, 4, 4, 4, 7];
export function blessingValue(id) {
  return WORTH[Math.max(0, Math.min(WORTH.length - 1, id | 0))];
}

/** The heights a hazard can reach, as [top, bottom]: what a pilot must stay out of. */
export function dangerSpan(it) {
  const s = spotOf(it);
  if (it.boltLen) return [it.y - cloudSize(it).h * 0.45, it.y + it.boltLen];
  if (it.h) return [GY - it.h, GY];
  if (it.len) return it.y0 != null ? [it.y0, it.y0 + it.len] : [s.y - it.len * 0.5, s.y + it.len * 0.5];
  const reach = Math.max(60, (it.amp || 0) + s.r);
  return [s.y - reach, s.y + reach];
}

function placeBlessings(id) {
  const rnd = mulberry((id + 1) * 7919 + 5),
    top = flightTop(),
    span = GY - top,
    value = blessingValue(id);
  const bad = [],
    goods = [];
  for (const it of game.things) {
    const T = THINGS[it.k];
    if (T && T.bad) {
      // A wide hazard (the grass) counts all along its length, not only where it starts.
      const m0 = (it.x0 ?? it.x) / M;
      for (let dm = 0; dm <= (it.w && it.k === 'grass' ? it.w / M : 0); dm += 40)
        bad.push({ m: m0 + dm, span: dangerSpan(it) });
    } else if (T && T.good) goods.push(it);
  }
  /** How far height `y` is from everything the hazards in `near` can reach. */
  const clearance = (near, y) =>
    Math.min(...near.map((h) => (y < h.span[0] ? h.span[0] - y : y > h.span[1] ? y - h.span[1] : 0)));
  const out = [];
  const put = (m, p, big) => {
    const x = m * M,
      // (over water the lowest blessings ride well clear of the waves)
      y = Math.min(bandY(Math.max(0.1, Math.min(0.88, p))), floorY(x) - 190);
    // A treasure or a lamp already on the line takes the blessing's place.
    if (goods.some((g) => Math.abs(g.x - x) < 110 && Math.abs(g.y - y) < 110)) return;
    out.push({ x, y, k: 'b', got: 0, v: big ? value * BIG_TIMES : value, big: big ? 1 : 0 });
  };
  let p = 0.5; // where the last formation ended, so the next one starts within reach
  for (let m = 190; m < finishM() - 360; m += FORMATION_GAP) {
    const near = bad.filter((h) => h.m > m - 40 && h.m < m + 150);
    if (near.length) {
      // A level row through a safe gap beside the hazard, then the reward. Of the heights
      // well clear of it, take the one nearest the middle and the last formation, so the row
      // is never pressed against the ground or the top of the sky without need.
      const aim = (p + 0.5) / 2;
      let bestP = -1,
        widest = -1,
        widestP = 0.5;
      for (let q = 0.22; q <= 0.79; q += 0.07) {
        const c = clearance(near, bandY(q));
        if (c > widest) {
          widest = c;
          widestP = q;
        }
        if (c >= span * 0.16 && (bestP < 0 || Math.abs(q - aim) < Math.abs(bestP - aim))) bestP = q;
      }
      if (bestP < 0 && widest < span * 0.1) continue; // no safe line here: leave it empty
      p = bestP < 0 ? widestP : bestP;
      const hm = near[0].m;
      for (const dm of [-56, -24, 8]) put(hm + dm, p, false);
      put(hm + 56, p, true);
      continue;
    }
    // (no free formation right at the launch: the plane is still on the arc it was thrown on)
    if (m < 250) continue;
    const pick = rnd();
    const name =
      p > 0.6
        ? 'climb'
        : p < 0.36
          ? 'dive'
          : pick < 0.3
            ? 'hill'
            : pick < 0.6
              ? 'dip'
              : pick < 0.8
                ? 'climb'
                : 'dive';
    const shape = SHAPES[name];
    shape.forEach(([dm, dp], i) => put(m + dm, p + dp, name === 'climb' && i === shape.length - 1));
    p += shape[shape.length - 1][1];
  }
  // The last few lead straight to the finish line.
  for (let m = finishM() - 170; m < finishM() - 20; m += 40) put(m, 0.46, false);
  // Drawn first, so that hazards and treasures are never hidden behind a blessing.
  game.things = out.concat(game.things);
}

function placeFuel(id) {
  const L = LEVELS[id];
  let m = id === 0 ? 140 : 220,
    n = 0;
  while (m < levelM() - 420) {
    const gap = m < 1600 ? L.fuelGap[0] : L.fuelGap[1];
    game.things.push({
      x: m * M + 20,
      y: bandY(n % 2 ? 0.5 + L.fuelSpread : 0.5 - L.fuelSpread),
      k: 'f',
      got: 0,
    });
    m += gap;
    n++;
  }
}

function stampGold() {
  for (const it of game.things) {
    if (it.rare || it.tier === 'rare' || it.tier === 'super') continue;
    if (it.k !== 'a' && it.k !== 't' && it.k !== 'col') continue;
    const h = Math.imul((it.x | 0) + game.cur * 17, 2654435761) >>> 0;
    if (h % 15 === 0) {
      it.rare = 'gold';
      if (!it.tier) it.tier = 'rare';
    }
  }
}

function placeCols(id) {
  if (LEVELS[id] && LEVELS[id].catalog) {
    if (id !== 0) {
      placeStoryCols(id);
      return;
    }
    const rnd = mulberry(9001),
      used = [];
    const taken = (m) => used.some((u) => Math.abs(u - m) < 90);
    const slot = (si) => {
      const sc = LEVELS[0].scenes[si],
        step = si === 3 ? 260 : 140;
      for (let m = sc.m0 + 150; m < sc.m1 - 90; m += step) if (!taken(m) && m < levelM() - 520) return m;
      return null;
    };
    let n = 0;
    EDEN_ITEMS.forEach((it) => {
      let si = it.w.indexOf(Math.max.apply(null, it.w));
      if (!(it.w[si] > 0)) si = it.w.findIndex((w) => w > 0);
      let m = slot(si);
      if (m == null) for (let j = 0; j < 4 && m == null; j++) if (it.w[j] > 0) m = slot(j);
      if (m != null) {
        used.push(m);
        game.things.push(makeCol(m * M, bandY(0.2 + (n++ % 3) * 0.24), it.id));
      }
    });
    LEVELS[0].scenes.forEach((sc, si) => {
      const step = si === 3 ? 320 : 165;
      for (let m = sc.m0 + 120; m < Math.min(sc.m1 - 80, levelM() - 520); m += step) {
        if (si === 3 && rnd() < 0.28) continue;
        if (taken(m)) continue;
        const it = pickEden(si, rnd);
        if (!it) continue;
        used.push(m);
        game.things.push(makeCol(m * M, bandY(0.22 + (n++ % 3) * 0.24), it.id));
      }
    });
    return;
  }
  const pairs = [
    ['leaf', 'fruit'],
    ['pair', 'pair'],
    ['star', 'star'],
    ['wheat', 'coat'],
    ['shell', 'shell'],
    ['horn', 'note'],
    ['rock', 'sheep'],
    ['crown', 'paw'],
    ['drop', 'fish'],
    ['star', 'lantern'],
  ];
  const pair = pairs[id] || pairs[0];
  let m = 180,
    n = 0;
  while (m < levelM() - 500) {
    game.things.push({
      x: m * M,
      y: bandY(0.18 + (m % 3) * 0.28),
      k: 'col',
      kind: pair[n % 2],
      got: 0,
    });
    m += 170;
    n++;
  }
}

// Eden has its own hand-made garden; every other story places what its scenes list
// (the `haz` entries on the level records in data/levels.js).
function placeHazards(id, hard) {
  if (id === 0) placeEden(GY - flightTop(), hard);
  else if (id === 1) placeNoah(GY - flightTop());
  else placeStoryHaz(id);
}

/**
 * The height, as a share of the sky, that is farthest from every hazard, lamp and treasure
 * near `m` metres along. Gifts are put there, so that reaching one never means flying into
 * something and no gift sits on top of another.
 */
function clearHeight(m) {
  const near = game.things.filter(
    (it) => (THINGS[it.k]?.bad || THINGS[it.k]?.good) && Math.abs((it.x0 ?? it.x) / M - m) < 130,
  );
  let best = 0.42,
    room = -1;
  for (const p of [0.42, 0.3, 0.55, 0.2, 0.68]) {
    const y = bandY(p);
    const r = Math.min(
      999,
      ...near.map((it) => {
        const [a, b] = THINGS[it.k].bad ? dangerSpan(it) : [it.y - 130, it.y + 130];
        return y < a ? a - y : y > b ? y - b : 0;
      }),
    );
    if (r > room) {
      room = r;
      best = p;
    }
  }
  return best;
}

/** Where the healing gifts are: one half-way, where a hurt plane needs it, and one near the end. */
export const healSpots = () => [levelM() * 0.5, levelM() - 280];
/** Eden and Noah say where their own fruit stands. */
const healAt = (id) => (id === 0 ? edenHeal() : id === 1 ? noahHeal() : healSpots());

function placeHeal(id) {
  healAt(id).forEach((m, n) =>
    game.things.push({
      k: 'heal',
      kind: id <= 1 ? 'fruit' : 'jar', // health is a fruit in every story rebuilt to Eden's pattern
      x: m * M,
      y: bandY(n && id ? 0.42 : clearHeight(m)),
      got: 0,
    }),
  );
}

/**
 * The power-ups of story `id`, as kind and metres along. They arrive one at a time: the
 * rainbow from the first story, the shield from the third, the magnet from the sixth. The
 * shield sits just before the star, where a bump would cost the most.
 */
export function powerUpsOf(id) {
  if (id === 0) return edenRainbows().map((m) => ({ k: 'rain', m }));
  // (Noah's first rainbow comes in the sunshine, before the storm clouds)
  const out = [{ k: 'rain', m: id === 1 ? 560 : 1350 }];
  if (id >= 5) out.push({ k: 'mag', m: 2050 });
  out.push(id >= 2 ? { k: 'shield', m: 2900 } : { k: 'rain', m: 3450 });
  return out;
}

function placePowerUps(id) {
  for (const p of powerUpsOf(id))
    game.things.push({ k: p.k, x: p.m * M, y: bandY(clearHeight(p.m)), got: 0 });
}

/** Where the star is: in the challenge stretch, so it must be carried a long way home. */
export const STAR_M = 3250;

/**
 * One star in every story, the third of its three. It hangs out of the way, high in one
 * story and low in the next, so reaching it is a choice; if a hazard owns that corner it
 * takes the clearest height instead.
 */
function placeStar(id) {
  const near = game.things.filter((it) => THINGS[it.k]?.bad && Math.abs((it.x0 ?? it.x) / M - STAR_M) < 110);
  const room = (p) =>
    Math.min(
      999,
      ...near.map((it) => {
        const [a, b] = dangerSpan(it),
          y = bandY(p);
        return y < a ? a - y : y > b ? y - b : 0;
      }),
    );
  const want = id % 2 ? [0.8, 0.14] : [0.14, 0.8];
  const p = want.find((q) => room(q) >= 90) ?? clearHeight(STAR_M);
  game.things.push({ k: 'star', x: STAR_M * M, y: bandY(p), got: 0 });
}

/** About where the three chests are, in metres, when the hazard each belongs to is missing. */
const TRIO_M = [950, 2200, 4000];

/**
 * A story's three treasure chests. Each sits off the line the blessings draw and belongs to
 * a hazard, so fetching it is a choice and a small feat, harder each time. A story laid out
 * by hand says where its own lie (edenChest, noahChest).
 * Finding all three in one flight earns the third star. `npm run chests` flies many routes
 * at each one and says what share of them work; run it after moving a chest or a hazard.
 */
function placeTrio() {
  const bless = game.things.filter((it) => it.k === 'b'),
    bad = game.things.filter((it) => THINGS[it.k]?.bad && THINGS[it.k].touch);
  const roomAt = (m, y) => {
    const haz = bad
      .filter((it) => Math.abs((it.x0 ?? it.x) / M - m) < 130)
      .map((it) => {
        const [a, b] = dangerSpan(it);
        return y < a ? a - y : y > b ? y - b : 0;
      });
    const path = bless.filter((it) => Math.abs(it.x / M - m) < 70).map((it) => Math.abs(it.y - y));
    return { haz: Math.min(999, ...haz), path: Math.min(999, ...path) };
  };
  game.trioAt = TRIO_M.map((m0, n) => {
    let m = m0,
      y = bandY(0.5);
    const own = game.cur === 0 ? edenChest(n) : game.cur === 1 ? noahChest(n) : null;
    if (own) {
      [m, y] = own;
    } else {
      // The clearest spot near here that is off the path but not far: try a few metres along.
      // The first hangs high and the second low where both are free.
      let best = -1;
      for (const dm of [0, 60, -60, 120, -120])
        for (const p of n ? [0.78, 0.2, 0.7, 0.28] : [0.2, 0.78, 0.28, 0.7]) {
          const r = roomAt(m0 + dm, bandY(p)),
            score = Math.min(r.haz, 260) + Math.min(r.path, 220);
          if (r.haz >= 140 && score > best) {
            best = score;
            m = m0 + dm;
            y = bandY(p);
          }
        }
    }
    game.things.push({ k: 'gem', n, x: m * M, y, got: 0 });
    return m;
  });
}

let pruneIn = 0; // steps until things far behind the plane are next cleared away

export function ensureWorld(x) {
  if (!game.nextSeg) {
    buildSegment();
    game.nextSeg = 1;
    pruneIn = 0;
  }
  // Things far behind are out of reach of everything (the nearest reader looks 500 px
  // back), so clearing them is only housekeeping and need not happen every step.
  if (--pruneIn > 0) return;
  pruneIn = 30;
  game.things = game.things.filter((it) => it.x > x - 4200 || it.k === 'fin');
}
