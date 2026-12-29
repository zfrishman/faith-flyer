// The Garden of Eden, laid out by hand in three chapters. Each chapter brings in new things
// one at a time, alone first and then together with what came before; the third is the
// longest and the hardest, and ends with the story's finale.
//
//   1  Morning in the Garden      growing grass, bees, the waterfall, the fruit bird, the monkeys
//   2  The Serpent in the Trees   the serpent in the tree, the rearing serpent, the winds
//                                 (with bees, the waterfall, grass and a monkey from chapter 1)
//   3  Leaving the Garden         winged serpents that fly in patterns, each leaving one way
//                                 through; then the finale: waterfall, winds, three monkeys and
//                                 the grass that grows in stairs
//
// The rules every chapter keeps (DESIGN.md, "Chapters"):
//   the first 300 m hold no hazard
//   on the normal level two hazards are at least 140 m apart unless they are one idea
//     (a waterfall and the wall behind it, a serpent and its brood)
//   a healing fruit stands before the hardest stretch
//   everything stands in the same place on both levels of difficulty; the hard level adds
//     the hazards in the *_BRAVE lists and narrows the gaps the winged serpents leave
//
// A row is [metres along, kind, ...what that kind needs]:
//   grass   length in metres, what it does (wall, hill, pulse, stairs), share of the sky it fills
//   bee     share of the way down the sky
//   wfall
//   bird    (the fruit bird: it flies on from here)
//   rock    its height as a share of the sky; 'windy' gives it a rising wind to throw into
//   tree    the serpent's size (short, medium, long); then its brood, if it has one
//   rear    its height as a share of the sky
//   wind    strength: + presses down, - lifts
//   line    winged serpents in a row that ripples: share of the way down the sky
//   curtain winged serpents one above another with one window: the window's share down the sky
//   wheel   winged serpents turning in a ring: share of the way down the sky of its middle
import { game } from '../core/state.js';
import { bandY, flightTop } from '../core/view.js';
import { GY, M } from '../data/constants.js';
import { CANOPY } from '../render/eden-hazards.js';
import { flightDiff, speed } from './plane-stats.js';
import { poweredSink } from './run.js';

const CH1 = [
  [420, 'grass', 90, 'wall', 0.6],
  // (low: the plane has just come over the wall and can stay high)
  [660, 'bee', 0.64],
  [880, 'grass', 170, 'hill', 0.8],
  [1220, 'grass', 110, 'pulse', 0.72],
  [1500, 'wfall'],
  [1740, 'bird'],
  [2080, 'rock', 0.5],
  [2330, 'wfall'],
  [2420, 'grass', 60, 'wall', 0.6],
  [2590, 'rock', 0.38],
];
const CH1_BRAVE = [
  // (high, straight after the low swarm: under these, then up over the hill)
  [760, 'bee', 0.34],
  [1870, 'grass', 60, 'wall', 0.42],
  [2000, 'bee', 0.6],
];

const CH2 = [
  [380, 'tree', 'medium'],
  [520, 'bee', 0.62],
  [640, 'rear', 0.32],
  [900, 'tree', 'long'],
  [1120, 'rear', 0.4],
  // (low, so that the plane is already high for the grass that follows)
  [1310, 'bee', 0.64],
  [1450, 'grass', 70, 'pulse', 0.6],
  [1560, 'wfall'],
  [1730, 'rear', 0.3],
  [1960, 'wind', 2],
  [2095, 'wind', -2],
  [2230, 'wind', 2],
  [2440, 'tree', 'medium'],
  [2580, 'grass', 70, 'wall', 0.55],
  [2770, 'rock', 0.5],
  [2920, 'tree', 'short'],
  [3010, 'rear', 0.3],
];
const CH2_BRAVE = [
  [770, 'bee', 0.34],
  [2335, 'rear', 0.34],
  [2675, 'bee', 0.68],
];

/** Where chapter 3's finale begins, in metres. */
const FINALE_M = 2720;
const CH3 = [
  [360, 'line', 0.5],
  [640, 'curtain', 0.42],
  [790, 'line', 0.72],
  [930, 'tree', 'medium', 'floor'],
  [1210, 'rear', 0.36],
  [1210, 'line', 0.2],
  // Three curtains in a row: high, low, middle. The dive from the first window to the
  // second is the longest move the starter plane is asked for (it drops 30% of the sky in 80 m).
  [1500, 'curtain', 0.26],
  [1680, 'curtain', 0.66],
  [1860, 'curtain', 0.42],
  [2150, 'wheel', 0.5],
  [2290, 'rear', 0.3],
  [2420, 'tree', 'short', 'sweep'],
  // The finale: one idea at a time, with open sky between (the plane covers about 85 m a
  // second, so each has two or three seconds to itself).
  [FINALE_M + 40, 'wfall'],
  [FINALE_M + 130, 'grass', 60, 'wall', 0.6],
  [FINALE_M + 335, 'wind', 2],
  [FINALE_M + 470, 'wind', -2],
  [FINALE_M + 605, 'wind', 2],
  [FINALE_M + 760, 'rock', 0.5],
  [FINALE_M + 900, 'rock', 0.38],
  [FINALE_M + 1045, 'rock', 0.5, 'windy'],
  // (the stairs end 140 m short of the gate: a moment of open sky to fly home in)
  [FINALE_M + 1150, 'grass', 130, 'stairs', 0.86],
];
const CH3_BRAVE = [
  [1060, 'line', 0.34],
  [2010, 'line', 0.28],
  [2570, 'line', 0.26],
];

const CHAPTERS = [
  { rows: CH1, brave: CH1_BRAVE, heal: [1385], rain: [1345] },
  { rows: CH2, brave: CH2_BRAVE, heal: [1850], rain: [1690] },
  { rows: CH3, brave: CH3_BRAVE, heal: [1385, FINALE_M - 30], rain: [2030] },
];
const chapter = () => CHAPTERS[game.ch | 0] || CHAPTERS[0];
const rows = () => (flightDiff().extras ? chapter().rows.concat(chapter().brave) : chapter().rows);

/** Where the healing fruit of the chapter being flown stands, in metres. */
export const edenHeal = () => chapter().heal;
/** Where its rainbows stand, in metres. */
export const edenRainbows = () => chapter().rain;

// ---- sizes ----

/** How far a tree serpent comes down below the leaves, as a share of the sky under them. */
const TREE_SIZE = { short: 0.3, medium: 0.37, long: 0.5 };
/** Half the width of a section of wind, in world units: about a second to cross. */
const WIND_W = 330;
/**
 * A monkey on a low rock throws its first coconut this many steps later than one on a tall
 * rock. Thrown at once, its high lob tops out a fifth of the way down the sky just as the
 * plane arrives, which is where the blessings lead: the safe line would be the one line
 * that is always hit. With the wait, the lob is still low as the plane goes over.
 */
const LOW_ROCK = { under: 0.45, wait: 80 };
/** The safe way over a monkey, as a share of the way down the sky: where the blessings lead. */
const ROCK_WAY = 0.2;
/** The third monkey of the finale: steps between throws (the others take 70) and how much faster its coconuts fly. */
const WINDY_MONKEY = { every: 44, fast: 1.5 };
/** The wind that monkey throws into: how far before the rock it stands, and half its width. */
const MONKEY_WIND = { back: 380, w: 130 };
/**
 * The winged serpents' formations, in world units and steps:
 *   apart   from one serpent to the next in a curtain or a brood
 *   window  the opening a curtain leaves, between the middles of the serpents above and
 *           below it (their bodies take about 64 of it), on the normal and the hard level
 *   drift   how far a curtain and its window ride up and down, and how fast
 *   line    how many serpents in a line, how far apart, how far each rides up and down,
 *           how fast, and how far behind its neighbour each is in the ripple
 *   wheel   how many serpents, the ring's size, and how fast it turns
 */
const WINGS = {
  apart: 118,
  window: [300, 260],
  drift: [56, 0.034],
  line: { n: 5, apart: 128, amp: 96, sp: 0.05, lag: 0.75 },
  wheel: { n: 4, r: 236, sp: 0.021 },
};
const windowSize = () => WINGS.window[flightDiff().extras ? 1 : 0];

// ---- placing ----

const wing = (x0, y0, more) => ({ k: 'wing', x: x0, x0, y0, y: y0, ...more });

/** A column of winged serpents the height of the sky at `x`, open about height `gapY`. */
function curtain(x, gapY, nest) {
  const top = flightTop(),
    [ry, sp] = WINGS.drift,
    half = windowSize() / 2,
    ph = x * 0.004;
  let late = 0;
  for (let y = GY - 64; y > top + 40; y -= WINGS.apart) {
    if (Math.abs(y - gapY) < half) continue;
    game.things.push(wing(x, y, { ry, amp: ry, sp, ph, nest, late: nest ? (late += 5) : 0 }));
  }
}

/** A row of winged serpents about height `y`, rippling like one long serpent. */
function line(x, y, nest, n = WINGS.line.n) {
  const L = WINGS.line;
  for (let i = 0; i < n; i++)
    game.things.push(
      wing(x + (i - (n - 1) / 2) * L.apart, y, {
        ry: L.amp,
        amp: L.amp,
        sp: L.sp,
        ph: -i * L.lag,
        nest,
        late: i * 4,
      }),
    );
}

/** A ring of winged serpents turning about (`x`, `y`). */
function wheel(x, y) {
  const W = WINGS.wheel;
  for (let i = 0; i < W.n; i++)
    game.things.push(wing(x, y, { rx: W.r, ry: W.r, amp: W.r, sp: W.sp, ph: (i * 2 * Math.PI) / W.n }));
}

/**
 * The brood of a tree serpent: winged serpents that wait in the leaves and fly out as the
 * great serpent starts down. Either way they leave one way through, just under its chin:
 *   floor   they stand one above another from the grass up
 *   sweep   they ripple in a row low over the grass
 */
function brood(tree, kind) {
  const chin = tree.y0 + tree.len,
    nest = tree;
  if (kind === 'sweep') line(tree.x + 150, Math.min(GY - 150, chin + windowSize() + 110), nest, 4);
  else curtain(tree.x + 170, chin + windowSize() / 2 - 16, nest);
  tree.brood = kind;
}

/** Puts in everything the chapter being flown holds. `span` is the height of the sky. */
export function placeEden(span) {
  const top = flightTop();
  const wind = (x, w, str) =>
    game.things.push({
      k: 'gust',
      x,
      y: top + span / 2,
      hh: span / 2,
      w,
      str: Math.abs(str),
      pow: Math.sign(str),
      leaf: 1,
    });
  for (const [m, k, a, b, c] of rows()) {
    const x = m * M;
    if (k === 'grass') game.things.push({ k, mode: b, x, w: a * M, h: span * c });
    else if (k === 'bee') {
      const y = bandY(a);
      game.things.push({ k, x0: x, x, y0: y, y, phase: m * 0.03, amp: span * 0.1 });
    } else if (k === 'wfall') game.things.push({ k, x, w: 130, h: span * 0.2, top });
    else if (k === 'bird') game.things.push({ k: 'drop', x, x0: x, y: top + 96 });
    else if (k === 'rock') {
      const rock = { k, x, h: span * a, reach: span * 0.5 - 40, phase: m * 0.01 };
      // A low rock's monkey waits a moment before its first throw (see LOW_ROCK).
      if (a < LOW_ROCK.under) rock.wait = LOW_ROCK.wait;
      if (b === 'windy') {
        // This monkey throws faster and harder than the others, into a wind that sweeps
        // its coconuts up the sky.
        rock.every = WINDY_MONKEY.every;
        rock.fast = WINDY_MONKEY.fast;
        rock.wind = { x: x - MONKEY_WIND.back, w: MONKEY_WIND.w, top };
        wind(rock.wind.x, MONKEY_WIND.w, -2);
      }
      game.things.push(rock);
    } else if (k === 'tree') {
      const tree = { k, x, y0: top, phase: m * 0.02, size: a, len: CANOPY + (span - CANOPY) * TREE_SIZE[a] };
      game.things.push(tree);
      if (b) brood(tree, b);
    } else if (k === 'rear') game.things.push({ k, x, phase: m * 0.03, h: span * a });
    else if (k === 'wind') wind(x, WIND_W, a);
    else if (k === 'line') line(x, bandY(a));
    else if (k === 'curtain') curtain(x, bandY(a));
    else if (k === 'wheel') wheel(x, bandY(a));
  }
  moveLamps();
}

const SOLID = ['grass', 'wfall', 'rock', 'tree', 'rear', 'drop', 'wing', 'bee'];

/**
 * A fuel lamp is never left inside something that hurts. Lamps are put down first, in a
 * plain zig-zag; here each one that a hazard would cover is moved to the safe side of it.
 */
function moveLamps() {
  const roof = flightTop() + 90;
  for (const lamp of game.things) {
    if (lamp.k !== 'f') continue;
    for (const it of game.things) {
      if (!SOLID.includes(it.k)) continue;
      const dx = (lamp.x - (it.x0 ?? it.x)) / M;
      if (it.k === 'grass') {
        if (dx > -14 && dx < it.w / M + 14) lamp.y = Math.max(roof, Math.min(lamp.y, GY - it.h - 170));
      } else if (it.k === 'wfall') {
        if (Math.abs(dx) < 60) lamp.x = it.x - 75 * M;
      } else if (it.k === 'rock') {
        // (out of the coconuts' way: just before the rock, at the height of the way over)
        if (dx > -80 && dx < 30) {
          lamp.x = it.x - 100 * M;
          lamp.y = bandY(0.22);
        }
      } else if (it.k === 'tree') {
        if (Math.abs(dx) < 40) lamp.y = Math.max(lamp.y, it.y0 + it.len + 130);
      } else if (it.k === 'rear') {
        if (Math.abs(dx) < 40) lamp.y = Math.min(lamp.y, GY - it.h - 150);
      } else if (it.k === 'drop') {
        // (under the bird the way is low)
        if (dx > -20 && dx < 130) lamp.y = bandY(0.8);
      } else if (it.k === 'bee') {
        if (Math.abs(dx) < 40 && Math.abs(lamp.y - it.y0) < 260)
          lamp.y = it.y0 + (it.y0 > bandY(0.5) ? -300 : 300);
      } else if (Math.abs(dx) < 32 && Math.abs(lamp.y - it.y0) < (it.amp || 0) + 110) {
        // A winged serpent: the lamp goes to the nearest height none of its formation covers.
        lamp.y = clearOfWings(lamp.x, lamp.y);
      }
    }
  }
}

/** The height nearest `y` that no winged serpent within 40 m of `x` can reach. */
function clearOfWings(x, y) {
  const near = game.things.filter((it) => it.k === 'wing' && Math.abs(it.x0 - x) < 40 * M);
  const room = (h) => Math.min(999, ...near.map((it) => Math.abs(h - it.y0) - (it.amp || 0) - 40));
  let best = y,
    most = -999;
  for (let p = 0.12; p <= 0.9; p += 0.04) {
    const h = bandY(p),
      r = Math.min(room(h), 130) - Math.abs(h - y) * 0.1;
    if (r > most) {
      most = r;
      best = h;
    }
  }
  return best;
}

// ---- the blessings that show the way ----

/** A level row of blessings from `a` to `b` metres at height `y`, ending in a big one. */
function row(a, b, y, value, big = true) {
  for (let m = a; m <= b + 0.5; m += 40) {
    const last = big && m + 40 > b + 0.5;
    game.things.push({ x: m * M, y, k: 'b', got: 0, v: last ? value * 2 : value, big: last ? 1 : 0 });
  }
}

const clearBlessings = (a, b, keep = () => false) => {
  game.things = game.things.filter((it) => !(it.k === 'b' && it.x > a * M && it.x < b * M && !keep(it)));
};

/**
 * Runs after the story's ordinary blessings are placed. No blessing is left inside
 * something that hurts, and where there is one way through, a row is laid along it: over
 * each stretch of grass, under the bird, through each window, along the finale's winds.
 */
export function guideEden(value) {
  const top = flightTop(),
    roof = top + 60;
  for (const it of game.things.slice()) {
    if (it.k === 'grass') {
      const a = it.x / M,
        len = it.w / M,
        y = Math.max(roof, GY - it.h - 95);
      clearBlessings(a - 20, a + len + 20, (b) => b.y <= GY - it.h - 120);
      const n = Math.max(3, Math.round(len / 40));
      for (let i = 0; i <= n; i++)
        game.things.push({
          x: it.x + (it.w * i) / n,
          y,
          k: 'b',
          got: 0,
          v: i === n ? value * 2 : value,
          big: i === n ? 1 : 0,
        });
    } else if (it.k === 'wfall') {
      // (nothing to collect inside the falling water: it cannot be held against)
      clearBlessings(it.x / M - 24, it.x / M + 24);
    } else if (it.k === 'drop') {
      // Under the bird: the fruit hangs in a slope from low at first to high at the end.
      const a = it.x0 / M;
      clearBlessings(a - 30, a + 150);
      row(a, a + 80, bandY(0.8), value);
    } else if (it.k === 'rock' && game.ch !== 2) {
      // Over a monkey: high enough to be clear of its rock and of the coconuts' way.
      // (The three monkeys of the finale have one long row of their own, below.)
      const a = it.x / M;
      clearBlessings(a - 130, a + 90);
      row(a - 90, a + 30, bandY(ROCK_WAY), value);
    } else if (it.k === 'tree' && it.brood) {
      const a = it.x / M,
        y = it.y0 + it.len + (it.brood === 'sweep' ? 150 : windowSize() / 2 - 16);
      clearBlessings(a - 60, a + 110);
      row(a - 40, a + 40, y, value);
    }
  }
  // One row through each curtain's window (a curtain is the winged serpents that share a
  // place and ride up and down together), and none left where a formation flies.
  const wings = game.things.filter((it) => it.k === 'wing' && !it.nest);
  const curtains = [...new Set(wings.filter((w) => !w.rx).map((w) => w.x0))].filter(
    (x) => wings.filter((w) => w.x0 === x).length > 2,
  );
  for (const x of curtains) {
    const col = wings.filter((w) => w.x0 === x).sort((p, q) => p.y0 - q.y0);
    const edges = [top, ...col.map((w) => w.y0), GY];
    let gap = 0,
      mid = 0;
    for (let i = 1; i < edges.length; i++)
      if (edges[i] - edges[i - 1] > gap) {
        gap = edges[i] - edges[i - 1];
        mid = (edges[i] + edges[i - 1]) / 2;
      }
    const a = x / M;
    clearBlessings(a - 70, a + 70);
    row(a - 40, a + 40, mid, value);
  }
  for (const w of wings) {
    const reach = (w.amp || 0) + 90;
    clearBlessings(
      (w.x0 - (w.rx || 0)) / M - 14,
      (w.x0 + (w.rx || 0)) / M + 14,
      (b) => Math.abs(b.y - w.y0) > reach || curtains.includes(w.x0),
    );
  }
  if (game.ch === 1) {
    // Through the three winds of chapter 2: a line to hold, broken where the middle wind lifts.
    const winds = game.things.filter((it) => it.k === 'gust').sort((a, b) => a.x - b.x);
    if (winds.length > 2) {
      const a = winds[0].x / M,
        b = winds[2].x / M;
      clearBlessings(a - 45, b + 45);
      row(a - 40, a + 40, bandY(0.4), value, false);
      row(b - 40, b + 40, bandY(0.4), value);
    }
  }
  if (game.ch === 2) {
    // Through the finale: between the wall and the stairs the only blessings are these.
    clearBlessings(FINALE_M + 200, FINALE_M + 1140);
    // (the row breaks where the middle wind lifts: nothing is to be collected against it)
    row(FINALE_M + 285, FINALE_M + 405, bandY(0.36), value, false);
    row(FINALE_M + 560, FINALE_M + 680, bandY(0.36), value);
    row(FINALE_M + 705, FINALE_M + 1105, bandY(ROCK_WAY), value);
  }
  // Straight after the launch the plane is still on the arc it was thrown on: nothing low
  // is asked of it there.
  clearBlessings(0, 300, (b) => b.y < bandY(0.7));
  // Blessings stay first in the list and in order along the level.
  const bless = game.things.filter((it) => it.k === 'b').sort((a, b) => a.x - b.x);
  game.things = bless.concat(game.things.filter((it) => it.k !== 'b'));
}

// ---- the three chests ----

/** The numbers that set how hard the chests are. See `npm run chests`. */
const CHEST = {
  gapAlong: 0.55, // chapter 1, first: how far along the gap after the hill of grass, and how high
  gapUp: 560,
  fallBehind: 100, // chapter 1, second: metres behind the first waterfall, and how high
  fallUp: 170,
  // (the starter plane drops 30% of the sky in 80 m, and starts from above the monkey)
  rockBehind: 160, // chapter 1, third: metres behind the first monkey's rock, and how high
  rockUp: 360,
  treeBehind: 190, // chapter 2, first: units behind a tree serpent, and how far under its chin
  treeUnder: 5,
  windUp: 0.12, // chapter 2, third: share of the way down the sky, in the first wind
  curtainBehind: 80, // chapter 3, first: metres behind the second curtain of the three, and how low
  curtainUp: 0.88,
  windLow: 180, // chapter 3, third: how high above the grass, in the finale's second wind
};

const nth = (kind, n = 0) => game.things.filter((it) => it.k === kind).sort((a, b) => a.x - b.x)[n];

/**
 * Where chest `n` (0, 1, 2) of the chapter being flown lies, as [metres, height], or null.
 * Each belongs to one of the chapter's hazards and lies off the line the blessings draw, so
 * fetching it is a choice and a small feat, harder each time.
 */
export function edenChest(n) {
  const C = CHEST,
    ch = game.ch | 0;
  if (ch === 0) {
    if (n === 0) {
      // Low in the gap between the hill of grass and the grass that sinks and rises.
      const grass = game.things.filter((it) => it.k === 'grass').sort((a, b) => a.x - b.x),
        hill = grass.find((g) => g.mode === 'hill'),
        next = hill && grass.find((g) => g.x > hill.x);
      if (!next) return null;
      const from = hill.x + hill.w;
      return [(from + (next.x - from) * C.gapAlong) / M, GY - C.gapUp];
    }
    // Low behind the first waterfall; low behind the first monkey's rock.
    const it = nth(n === 1 ? 'wfall' : 'rock');
    return it && [it.x / M + (n === 1 ? C.fallBehind : C.rockBehind), GY - (n === 1 ? C.fallUp : C.rockUp)];
  }
  if (ch === 1) {
    if (n === 0) {
      // Tucked under the chin of the second tree serpent, the long one.
      const tree = nth('tree', 1);
      return tree && [(tree.x + C.treeBehind) / M, tree.y0 + tree.len + C.treeUnder];
    }
    if (n === 1) {
      // Low behind the second rearing serpent: as far behind it as this plane, at this
      // speed, needs to drop from the serpent's head to the grass if it dives at once.
      const rear = nth('rear', 1);
      if (!rear) return null;
      const tall = Math.max(1, rear.h / ((GY - flightTop()) * 0.37)),
        frames = (300 * tall) / (poweredSink() * flightDiff().speed) + 14;
      return [(rear.x + speed() * frames - 48) / M, GY - 150];
    }
    // High in the first wind, which presses down: go in high and hold against it.
    const gust = nth('gust');
    return gust && [gust.x / M, bandY(C.windUp)];
  }
  if (n === 0) {
    // Low behind the second curtain of the three in a row, whose window is low; the next
    // window is in the middle, so it is a dip and a quick climb.
    const first = game.things
      .filter((it) => it.k === 'wing' && !it.nest && !it.rx && it.x0 > 1600 * M)
      .sort((a, b) => a.x0 - b.x0)[0];
    return first && [first.x0 / M + C.curtainBehind, bandY(C.curtainUp)];
  }
  if (n === 1) {
    // In the middle of the wheel.
    const hub = game.things.find((it) => it.k === 'wing' && it.rx);
    return hub && [hub.x0 / M, hub.y0];
  }
  // Low in the second wind of the finale, the one that lifts: the first wind presses the
  // plane down to it and this one carries it back up.
  const lift = nth('gust', 1);
  return lift && [lift.x / M, GY - C.windLow];
}
