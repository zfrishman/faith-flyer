import { game } from '../core/state.js';
import { bandY, flightTop } from '../core/view.js';
import { GUST_W, GY, LEVEL_M, M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { EDEN_ITEMS } from '../data/items.js';
import { makeCol, pickEden } from './collectibles.js';
import { ABR_T, BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { G } from '../core/save.js';
import { placeStoryCols, placeStoryHaz } from './story-levels.js';
import { THINGS, spotOf } from './things.js';
import { CANOPY } from '../render/eden-hazards.js';
import { flightDiff, speed } from './plane-stats.js';
import { poweredSink } from './run.js';

/** Where the flight ends: the finish line, a little before the story gate. */
export const FINISH_M = LEVEL_M - 60;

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
  for (let m = 420; m < LEVEL_M - 600; m += 700)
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
    x: FINISH_M * M,
    y: 360,
    k: 'fin',
    id,
    got: 0,
  });
  stampGold();
  placeBlessings(id);
  if (id === 0) guideOverGrass();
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
  if (it.boltLen) return [it.y, it.y + it.boltLen];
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
      y = bandY(Math.max(0.1, Math.min(0.88, p)));
    // A treasure or a lamp already on the line takes the blessing's place.
    if (goods.some((g) => Math.abs(g.x - x) < 110 && Math.abs(g.y - y) < 110)) return;
    out.push({ x, y, k: 'b', got: 0, v: big ? value * BIG_TIMES : value, big: big ? 1 : 0 });
  };
  let p = 0.5; // where the last formation ended, so the next one starts within reach
  for (let m = 190; m < FINISH_M - 360; m += FORMATION_GAP) {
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
  for (let m = FINISH_M - 170; m < FINISH_M - 20; m += 40) put(m, 0.46, false);
  // Drawn first, so that hazards and treasures are never hidden behind a blessing.
  game.things = out.concat(game.things);
}

function placeFuel(id) {
  const L = LEVELS[id];
  let m = id === 0 ? 140 : 220,
    n = 0;
  while (m < LEVEL_M - 420) {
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

// Eden's stretches of growing grass: metres along, metres long, what each does, and how much
// of the sky it fills when grown. They are walls that send the plane up into the top of the
// sky, and they open and close the story. The opening teaches it in three steps: a plain wall,
// a long hill to arc over, and one that sinks and rises to be timed. The run to the gate is
// the finale: a long staircase that climbs until only the top of the sky is left, then a last
// tall one that sinks and rises just before the healing fruit and the gate.
/**
 * Where Eden's finale begins, in metres. The last stretch of the story is built by hand, one
 * idea at a time with open sky between them (the plane covers about 85 m a second, so every
 * idea has two or three seconds to itself):
 *   a healing fruit, then
 *   a waterfall that presses the plane down, and a wall of grass after it: climb at once
 *   three sections of wind, each blowing one way the height of the whole sky, with a pause
 *     between: down, then up, then down. Hold a line
 *   three monkeys in a row, a tall rock, a low one and a tall one. The third throws its
 *     coconuts into a rising wind, which sweeps them up fast
 *   the grass that grows in stairs, higher and higher
 *   open sky to the gate
 * A line of blessings shows the way through the winds and over the first two monkeys.
 */
const FINALE_M = 3520;
// Metres past FINALE_M, and what stands there. A wind's number is its strength; + presses
// down, - lifts. A rock's number is its height as a share of the sky; 'windy' gives it a
// rising wind to throw into.
const EDEN_FINALE = [
  [40, 'wfall'],
  [335, 'gust', 2],
  [470, 'gust', -2],
  [605, 'gust', 2],
  [760, 'rock', 0.5],
  [900, 'rock', 0.38],
  [1045, 'rock', 0.5, 'windy'],
];
/** Half the width of a finale wind, in world units: about a second to cross. */
const FINALE_WIND = 330;
/** The third monkey: steps between throws (the others take 70) and how much faster its coconuts fly. */
const WINDY_MONKEY = { every: 44, fast: 1.5 };
/** The wind the third monkey throws into: how far before the rock it stands, and half its width. */
const MONKEY_WIND = { back: 380, w: 130 };
/** Where the finale's guiding blessings run: [from, to, share of the way down the sky]. */
const FINALE_GUIDE = [
  [285, 655, 0.36],
  [705, 945, 0.2],
];
/** Where the finale's last grass begins: between the wall and here the only blessings are the guides. */
const FINALE_STAIRS = 1150;

function placeEdenFinale(span) {
  const top = flightTop();
  // Nothing of the scene's own stands in the finale.
  game.things = game.things.filter(
    (it) =>
      !(
        ['bee', 'gust', 'tree', 'rear', 'wfall', 'rock'].includes(it.k) &&
        (it.x0 ?? it.x) > (FINALE_M - 60) * M
      ),
  );
  for (const [dm, k, n, windy] of EDEN_FINALE) {
    const x = (FINALE_M + dm) * M;
    /** One column of wind, the height of the whole sky. */
    const wind = (wx, w, str) =>
      game.things.push({
        k: 'gust',
        x: wx,
        y: top + span / 2,
        hh: span / 2,
        w,
        str: Math.abs(str),
        pow: Math.sign(str),
        leaf: 1,
      });
    if (k === 'wfall') game.things.push({ k, x, w: 130, h: span * 0.2, top });
    else if (k === 'gust') wind(x, FINALE_WIND, n);
    else {
      const rock = { k, x, h: span * n, reach: span * 0.5 - 40, phase: dm * 0.01 };
      if (windy) {
        // This monkey throws faster and harder than the others.
        rock.every = WINDY_MONKEY.every;
        rock.fast = WINDY_MONKEY.fast;
        rock.wind = { x: x - MONKEY_WIND.back, w: MONKEY_WIND.w, top };
        wind(rock.wind.x, MONKEY_WIND.w, -2);
      }
      game.things.push(rock);
      // A lamp in the coconuts' way is moved to just before the rock, at the height of the way over.
      for (const it of game.things)
        if (it.k === 'f' && it.x > x - 80 * M && it.x < x + 30 * M) {
          it.x = x - 100 * M;
          it.y = bandY(0.22);
        }
    }
  }
  // No lamp stands in the waterfall.
  for (const it of game.things)
    if (it.k === 'f' && it.x > (FINALE_M + 10) * M && it.x < (FINALE_M + 80) * M) it.x = (FINALE_M - 10) * M;
}

/**
 * How long each serpent is, by where it stands in the flow of the story:
 *   short   a serpent with a waterfall, a monkey or grass less than 200 m after it. The
 *           plane has to be on the right line for that next thing, so the serpent must not
 *           send it far off; and a short one is a gentle first meeting.
 *   long    a serpent with open sky round it (180 m before, 230 m after), which is room to
 *           swing wide and come back. These are the big moments: duck right under a serpent
 *           hanging past the middle of the sky, or climb over one rearing past it.
 *   medium  the rest, and the first rearing serpent, which teaches the idea.
 * Even a short tree serpent hangs a head and neck clear of the leaves, so it is seen to drop.
 * The first serpent of each kind is never long.
 */
const SERPENT_SIZE = {
  // (a tree serpent's sizes are shares of the sky below the leaves: see below)
  tree: { short: 0.3, medium: 0.37, long: 0.5 },
  rear: { short: 0.8, long: 1.4, most: 0.56 },
};
function varySerpents(span) {
  const solid = game.things
    .filter((it) => ['tree', 'rear', 'grass', 'wfall', 'rock'].includes(it.k))
    .sort((a, b) => a.x - b.x);
  const met = {};
  for (const s of solid) {
    if (s.k !== 'tree' && s.k !== 'rear') continue;
    const before = Math.min(
        9999,
        ...solid
          .filter((o) => o !== s && o.x <= s.x)
          .map((o) => (s.x - o.x - (o.k === 'grass' ? o.w : 0)) / M),
      ),
      after = Math.min(9999, ...solid.filter((o) => o !== s && o.x > s.x).map((o) => (o.x - s.x) / M)),
      first = !met[s.k];
    met[s.k] = 1;
    const size = after < 200 ? 'short' : !first && before >= 180 && after >= 230 ? 'long' : 'medium',
      S = SERPENT_SIZE[s.k],
      key = s.k === 'tree' ? 'len' : 'h';
    s.size = size;
    // A tree serpent always comes well out of the leaves that hide it: its length is the
    // canopy and then a share of the sky below.
    if (s.k === 'tree') s.len = CANOPY + (span - CANOPY) * S[size];
    else if (size !== 'medium') s[key] = Math.min(span * S.most, s[key] * S[size]);
  }
}

/** Clears the blessings out of the finale's winds and coconuts and lays the guiding lines. */
function guideThroughFinale(value) {
  // Between the wall and the stairs the only blessings are the guiding lines.
  game.things = game.things.filter(
    (it) => !(it.k === 'b' && it.x > (FINALE_M + 200) * M && it.x < (FINALE_M + FINALE_STAIRS - 10) * M),
  );
  for (const [a, b, share] of FINALE_GUIDE)
    for (let m = a; m <= b; m += 90) {
      const last = m + 90 > b;
      game.things.push({
        x: (FINALE_M + m) * M,
        y: bandY(share),
        k: 'b',
        got: 0,
        v: last ? value * BIG_TIMES : value,
        big: last ? 1 : 0,
      });
    }
}

const GRASS = [
  [440, 90, 'wall', 0.64],
  [610, 170, 'hill', 0.84],
  [950, 110, 'pulse', 0.74],
  // The finale (see EDEN_FINALE): a wall straight after the last waterfall, and the stairs
  // that close the story.
  // (90 m after the waterfall: room to climb from where it leaves the plane)
  [FINALE_M + 130, 60, 'wall', 0.6],
  // (the stairs end 140 m short of the gate: a moment of open sky to fly home in)
  [FINALE_M + FINALE_STAIRS, 130, 'stairs', 0.86],
];

/** The extra grass of the hard level: a pulse among the trees and a hill among the winds. */
const GRASS_BRAVE = [
  [1980, 100, 'pulse', 0.7],
  [3090, 130, 'hill', 0.8],
];

/** Puts Eden's grass in, and lifts clear any fuel lamp that would be left inside a stretch. */
function placeGrass(span) {
  // Brave grows two more stretches in the middle of the story.
  for (const [m, len, mode, share] of flightDiff().extras ? GRASS.concat(GRASS_BRAVE) : GRASS) {
    // The grass stands where it was put on every level of difficulty. A swarm that would
    // hover over it is taken away; if a serpent is there the grass gives way.
    const over = (it) => {
      const im = (it.x0 ?? it.x) / M;
      return im > m - 110 && im < m + len + 110;
    };
    if (game.things.some((it) => (it.k === 'tree' || it.k === 'rear') && over(it))) continue;
    if (m + len > FINISH_M - 40) continue;
    game.things = game.things.filter((it) => !(it.k === 'bee' && over(it)));
    const h = span * share;
    game.things.push({ k: 'grass', mode, x: m * M, w: len * M, h });
    for (const it of game.things)
      if (it.k === 'f' && it.x > (m - 12) * M && it.x < (m + len + 12) * M && it.y > GY - h - 150)
        it.y = Math.max(flightTop() + 90, GY - h - 170);
  }
}

/**
 * Eden's set pieces, as metres along and kind: a waterfall closing the first scene and
 * opening the third, and a monkey's rock in the second and third. Like the grass they stand
 * in the same place on both levels of difficulty; Brave adds one more waterfall.
 */
const EDEN_SET = [
  [1180, 'wfall'],
  [1640, 'rock'],
  [2880, 'wfall'],
];
const EDEN_SET_BRAVE = [[2140, 'wfall']];

function placeEdenSet(span) {
  // Room a set piece needs clear of serpents and grass: more after it than before, since a
  // waterfall leaves the plane low and a rock's coconuts are still in the air.
  const busy = (m) =>
    game.things.some((it) => {
      if (!['tree', 'rear', 'grass', 'wfall', 'rock'].includes(it.k)) return false;
      const a = it.x / M,
        b = a + (it.k === 'grass' ? it.w / M : 0);
      // (a rearing serpent needs longer: the third chest lies low behind the last one, and
      // the plane must have room to climb again after fetching it)
      return b > m - (it.k === 'rear' ? 260 : 120) && a < m + 190;
    });
  for (const [m0, k] of flightDiff().extras ? EDEN_SET.concat(EDEN_SET_BRAVE) : EDEN_SET) {
    // Where it was put, or the nearest free place within 500 m either way.
    let m = m0;
    for (let n = 1; n <= 50 && busy(m); n++) m = m0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 20;
    if (busy(m) || m > FINALE_M - 150) continue;
    // Swarms and gusts give way, so each set piece is met alone.
    game.things = game.things.filter(
      (it) => !((it.k === 'bee' || it.k === 'gust') && Math.abs((it.x0 ?? it.x) / M - m) < 150),
    );
    // A lamp in the coconuts' way is moved to just before the rock, at the height of the way over.
    if (k === 'rock')
      for (const it of game.things)
        if (it.k === 'f' && it.x > (m - 80) * M && it.x < (m + 30) * M) {
          it.x = (m - 100) * M;
          it.y = bandY(0.25);
        }
    game.things.push(
      k === 'wfall'
        ? { k, x: m * M, w: 130, h: span * 0.2, top: flightTop() }
        : { k, x: m * M, h: span * 0.5, reach: span * 0.5 - 40, phase: m * 0.01 },
    );
  }
}

/**
 * No blessing is left inside a stretch of grass, and a line of them is drawn over the top of
 * each, ending in a big one: the way over is shown, not guessed. Runs after the blessings
 * are placed.
 */
function guideOverGrass() {
  const value = blessingValue(game.cur),
    roof = flightTop() + 60;
  const grass = game.things.filter((it) => it.k === 'grass');
  for (const g of grass) {
    game.things = game.things.filter(
      (it) => !(it.k === 'b' && it.x > g.x - 160 && it.x < g.x + g.w + 160 && it.y > GY - g.h - 120),
    );
    // A level line just above the tallest the grass gets, so it is safe all the way along.
    const n = Math.max(3, Math.round(g.w / M / 40)),
      y = Math.max(roof, GY - g.h - 95);
    for (let i = 0; i <= n; i++)
      game.things.push({
        x: g.x + (g.w * i) / n,
        y,
        k: 'b',
        got: 0,
        v: i === n ? value * BIG_TIMES : value,
        big: i === n ? 1 : 0,
      });
  }
  guideThroughFinale(value);
  // Blessings stay first in the list and in order along the level.
  const bless = game.things.filter((it) => it.k === 'b').sort((a, b) => a.x - b.x);
  game.things = bless.concat(game.things.filter((it) => it.k !== 'b'));
}

function placeEden(span, hard) {
  const scenes = LEVELS[0].scenes || [];
  scenes.forEach((sc, si) => {
    const a = sc.m0 + 120,
      // (the scenes' own hazards end 220 m before the finale: the third chest lies low behind
      // the last serpent, and the plane must be high again by the waterfall)
      b = Math.min(sc.m1 - 40, FINALE_M - 220),
      wide = flightDiff().hazGap * LEVEL_SHAPE[si], // every gap is stretched or squeezed by the difficulty and the scene
      step = (m) => Math.max(220, (560 - si * 50 - m * 0.02) / hard);
    if (sc.haz.includes('bee')) {
      // The first swarm waits until the plane is well clear of the launch.
      let m = a + (si ? 0 : 200);
      while (m < b) {
        const y = bandY(0.32 + (m % 3) * 0.14);
        game.things.push({
          k: 'bee',
          x0: m * M,
          x: m * M,
          y0: y,
          y,
          phase: m * 0.03,
          amp: span * 0.1,
        });
        m += step(m) * wide;
      }
    }
    // The serpent slides down its tree from the top, the rearing serpent rises from the grass.
    // Where a scene has both they take turns, half a spacing apart, so the plane goes under
    // one and then over the other and never meets the two at once.
    const both = sc.haz.includes('tree') && sc.haz.includes('rear'),
      turn = (step(a) + (both ? 60 : 160)) * wide,
      first = a + (both ? 100 : 180);
    if (sc.haz.includes('tree')) {
      for (let m = first; m < b; m += turn)
        game.things.push({
          k: 'tree',
          x: m * M,
          y0: flightTop(),
          phase: m * 0.02,
          len: span * (0.4 + si * 0.04),
        });
    }
    if (sc.haz.includes('rear')) {
      for (let m = first + (both ? turn / 2 : 0); m < b; m += turn)
        game.things.push({
          k: 'rear',
          x: m * M,
          phase: m * 0.03,
          h: span * (0.3 + si * 0.035),
        });
    }
    if (sc.haz.includes('leaf')) {
      // The garden's winds grow: a breeze first, then a strong wind, then a gale. No gust
      // stands beside a rearing serpent: it would either throw the plane onto the serpent or
      // lift it clear, and a hazard must do neither. Such a gust stands 240 m before the
      // serpent instead, where it is met by itself.
      let m = a + 80,
        n = 0;
      while (m < b) {
        const str = 1 + (n % 3),
          serpent = game.things.find((it) => it.k === 'rear' && it.x > (m - 40) * M && it.x < (m + 130) * M),
          at = serpent ? serpent.x / M - 240 : m;
        game.things.push({
          k: 'gust',
          x: at * M,
          y: bandY(0.42),
          w: GUST_W[str],
          str,
          pow: n % 2 ? -1 : 1,
          leaf: 1,
        });
        n++;
        m += (step(m) + 40) * wide;
      }
    }
    if (sc.haz.includes('sn')) {
      let m = a + 160;
      while (m < b) {
        const y = bandY(0.46 + (m % 2) * 0.16);
        game.things.push({
          k: 'sn',
          x0: m * M,
          x: m * M,
          y0: y,
          y,
          phase: m * 0.02,
          amp: span * 0.045,
        });
        m += Math.max(240, step(m) - 40) * wide;
      }
    }
    if (sc.haz.includes('thistle')) {
      let m = a + 100;
      while (m < b) {
        game.things.push({
          k: 'thistle',
          x: m * M,
          h: span * 0.16,
        });
        m += Math.max(210, step(m) - 20) * wide;
      }
    }
  });
  placeGrass(span);
  placeEdenSet(span);
  placeEdenFinale(span);
  varySerpents(span);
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
      for (let m = sc.m0 + 150; m < sc.m1 - 90; m += step) if (!taken(m) && m < LEVEL_M - 520) return m;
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
      for (let m = sc.m0 + 120; m < Math.min(sc.m1 - 80, LEVEL_M - 520); m += step) {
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
  while (m < LEVEL_M - 500) {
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
export const HEAL_AT = [LEVEL_M * 0.5, LEVEL_M - 280];
/** Eden's second fruit waits just before its finale. */
const healAt = (id) => (id === 0 ? [HEAL_AT[0], FINALE_M - 25] : HEAL_AT);

function placeHeal(id) {
  healAt(id).forEach((m, n) =>
    game.things.push({
      k: 'heal',
      kind: id <= 1 ? 'fruit' : 'jar', // health is a fruit in every story rebuilt to Eden's pattern
      x: m * M,
      y: bandY(n ? 0.42 : clearHeight(m)),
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
  const out = [{ k: 'rain', m: 1350 }];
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
 * a hazard, so fetching it is a choice and a small feat, harder each time:
 *   1  low in the gap between the hill of grass and the grass that sinks and rises: come
 *      down the far side of the hill, take it, and climb out before the next grass is up
 *   2  tucked just under the chin of the serpent in the tree: skim beneath its head
 *   3  low in the grass just behind the last rearing serpent: clear its head and dive at once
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
    if (game.cur === 1 && trioNoah(n)) {
      [m, y] = trioNoah(n);
    } else if (n === 2) {
      // The last rearing serpent of the story. The chest is as far behind it as this plane,
      // at this speed, needs to drop from the serpent's head to the grass if it dives at once.
      const rear = game.things.filter((it) => it.k === 'rear').pop();
      if (rear) {
        // (a taller serpent is a longer drop: the chest lies further behind it in proportion)
        const tall = Math.max(1, rear.h / ((GY - flightTop()) * 0.37)),
          frames = (300 * tall) / (poweredSink() * flightDiff().speed) + 14;
        m = (rear.x + speed() * frames - 48) / M;
        y = GY - 150;
      }
    } else if (n === 0 && trioGap()) {
      [m, y] = trioGap();
    } else if (n === 1 && trioTree()) {
      [m, y] = trioTree();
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

/**
 * Noah's three chests, each belonging to a hazard of the flood (until the story's own
 * obstacles are designed, these are the ones it has):
 *   1  low on the water just past the first driftwood: hop it and drop at once
 *   2  in the path of the lightning under the cloud nearest half-way: go between flashes
 *   3  high under the last cloud, close beneath it, where the flash leaves the least room
 */
function trioNoah(n) {
  const of = (k) => game.things.filter((it) => it.k === k).sort((a, b) => a.x - b.x),
    wood = of('deb')[0],
    clouds = of('storm');
  if (n === 0) return wood ? [(wood.x + 110) / M, wood.y] : null;
  if (!clouds.length) return null;
  if (n === 1) {
    const c = clouds.reduce((a, b) =>
      Math.abs(b.x / M - TRIO_M[1]) < Math.abs(a.x / M - TRIO_M[1]) ? b : a,
    );
    return [c.x / M, c.y + c.boltLen * 0.6];
  }
  const c = clouds[clouds.length - 1];
  return [c.x / M, c.y + c.boltLen * 0.22];
}

/** Where the first chest goes: [metres, height], low in the gap after the hill of grass. */
function trioGap() {
  const grass = game.things.filter((it) => it.k === 'grass').sort((a, b) => a.x - b.x),
    hill = grass.find((g) => g.mode === 'hill'),
    next = hill && grass.find((g) => g.x > hill.x);
  if (!hill || !next) return null;
  const from = hill.x + hill.w,
    gap = next.x - from;
  if (gap < 30 * M || gap > 220 * M) return null;
  return [(from + gap * TRIO_TUNE.gapAlong) / M, GY - TRIO_TUNE.gapUp];
}

/** Where the second chest goes: [metres, height], under the chin of the tree serpent nearest half-way. */
function trioTree() {
  // A tree with nothing else dangerous close by, so the feat is the serpent and only the serpent.
  const all = game.things.filter((it) => it.k === 'tree' && it.x / M < 2600),
    alone = all.filter(
      (t) =>
        !game.things.some(
          (it) =>
            it !== t && THINGS[it.k]?.bad && it.k !== 'gust' && Math.abs((it.x0 ?? it.x) - t.x) < 200 * M,
        ),
    ),
    trees = alone.length ? alone : all;
  if (!trees.length) return null;
  const tree = trees.reduce((a, b) =>
    Math.abs(b.x / M - TRIO_M[1]) < Math.abs(a.x / M - TRIO_M[1]) ? b : a,
  );
  return [(tree.x + TRIO_TUNE.treeBehind) / M, tree.y0 + tree.len + TRIO_TUNE.treeUnder];
}

/** The numbers that set how hard the first two chests are. See `npm run chests`. */
const TRIO_TUNE = { gapAlong: 0.55, gapUp: 560, treeBehind: 190, treeUnder: 5 };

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
