// Noah's Ark, laid out by hand. The story in four parts:
//   sunshine     the first sixth of the flight: open sky, lamps, blessings and a rainbow
//   the storm    the sky darkens and a row of storm clouds must be threaded: under the
//                lightning of a high one, over the top of a low one, in turn
//   the flood    a cloudburst the height of the sky; the ground ends and the water begins
//   the water    the rest of the flight is over the flood, which rises as it goes: three
//                kinds of shark and a whale leap from it, storm clouds hang over it, and
//                rows of blessings skim the waves
// Like Eden's set pieces, everything stands in the same place on both levels of difficulty;
// the hard level has a tighter row of clouds and more sharks.
import { game } from '../core/state.js';
import { bandY, flightTop } from '../core/view.js';
import { GY, M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { SEA_KINDS, cloudSize } from '../render/noah-hazards.js';
import { surfaceY } from './floor.js';
import { flightDiff } from './plane-stats.js';

// The row of storm clouds: metres along, 'high' or 'low', and a share of the way down the
// sky. For a high cloud that is where its lightning ends (fly below it); for a low cloud it
// is the cloud's own middle, and its lightning reaches the ground (fly above it).
const ROW = [
  [1050, 'high', 0.5],
  [1192, 'low', 0.66],
  [1334, 'high', 0.68],
  [1476, 'low', 0.52],
  [1618, 'high', 0.62],
];
const ROW_BRAVE = [
  [1010, 'high', 0.5],
  [1144, 'low', 0.66],
  [1278, 'high', 0.66],
  [1412, 'low', 0.54],
  [1546, 'high', 0.62],
  [1680, 'low', 0.56],
];

// Over the water, which rises as the flight goes on. A sea creature is named by its kind
// (see SEA_KINDS: little, blue, great, whale; each leaps higher than the last). A cloud's
// number is a share of the way down the air above the water; one marked 'timed' strikes in
// a rhythm and can be passed between flashes, the others never stop. Three times a high
// cloud's long lightning leaves only a gap above the waves, and a shark waits just past it:
// under the lightning, then up over the leap at once.
const SEA = [
  [2050, 'little'],
  [2300, 'high', 0.55, 'timed'],
  [2520, 'blue'],
  [2760, 'low', 0.6],
  [2960, 'little'],
  [3150, 'high', 0.74],
  [3290, 'little'],
  [3520, 'great'],
  [3760, 'low', 0.52],
  [3980, 'blue'],
  [4180, 'high', 0.72],
  [4310, 'blue'],
  // The last of the storm, with the water at its highest.
  [4560, 'whale'],
  [4820, 'low', 0.5],
  [4980, 'high', 0.66],
  [5130, 'blue'],
];
const SEA_BRAVE = [
  [2180, 'little'],
  [2640, 'blue'],
  [3410, 'blue'],
  [3880, 'little'],
  [4440, 'great'],
  [3640, 'little'],
];

// Rows of blessings that skim the waves, as [metres where the row starts, units above the
// water]: the reason to come down to where the sharks are. Each ends well before the next
// fin, and two of them run through the gap under a long bolt of lightning.
const SKIM = [
  [1872, 95],
  [2562, 95],
  [3106, 130],
  [4136, 125],
];
const SKIM_STEP = 22,
  SKIM_N = 5;

// In the sunshine the blessings swoop high and low in one long wave: practice for the row
// of clouds. [from, to] in metres, the wave's length, and its middle and reach as shares of the sky.
const SWOOP = { from: 300, to: 940, wave: 320, mid: 0.46, reach: 0.2 };

/** How wide the clouds are, in turn, so no two neighbours are the same size. */
const CLOUD_W = [380, 320, 430, 350];

/** Half the width of the cloudburst that begins the flood. */
const FLOOD_W = 230;

/** Where Noah's two healing fruits are, in metres: half-way, and before the last third. */
export const noahHeal = () => [3040, 4080];

/** The height `share` of the way down the air between the top of the sky and the water at `m` metres. */
const airY = (m, share) => flightTop() + (Math.min(GY, surfaceY(m * M)) - flightTop()) * share;

function cloud(m, where, share, timed, n) {
  const w = CLOUD_W[n % CLOUD_W.length],
    it = {
      k: 'storm',
      x: m * M,
      w,
      phase: m * 0.013,
      period: 2.6,
      warn: 0.8,
      bolt: 0.9,
      steady: timed ? 0 : 1,
    },
    h = cloudSize(it).h;
  if (where === 'low') {
    it.y = airY(m, share);
    it.boltLen = GY + 40 - it.y;
    it.low = 1;
  } else {
    it.y = flightTop() + h * 0.5 + 6;
    it.boltLen = airY(m, share) - it.y;
  }
  return it;
}

/** A sea creature of `kind` at `m` metres. `h` is how high above the ground its leap tops out. */
function creature(m, kind) {
  const surf = surfaceY(m * M);
  return {
    k: 'shark',
    kind,
    x0: m * M,
    x: m * M,
    h: GY - surf + (surf - flightTop()) * SEA_KINDS[kind].leap,
    phase: m * 0.02,
  };
}

export function placeNoah(span) {
  const hard = !!flightDiff().extras,
    water = LEVELS[1].water[0];
  let n = 0;
  for (const [m, where, share] of hard ? ROW_BRAVE : ROW)
    game.things.push(cloud(m, where, share, false, n++));
  game.things.push({ k: 'flood', x: water * M, w: FLOOD_W, top: flightTop() });
  for (const [m, k, share, timed] of hard ? SEA.concat(SEA_BRAVE) : SEA) {
    if (SEA_KINDS[k]) game.things.push(creature(m, k));
    else game.things.push(cloud(m, k, share, timed, n++));
  }
  game.things.sort((a, b) => a.x - b.x);
  liftLamps(span);
}

/** No lamp is left inside a cloud, its lightning, a shark's leap or the cloudburst. */
function liftLamps(span) {
  const top = flightTop();
  for (const f of game.things) {
    if (f.k !== 'f') continue;
    for (const it of game.things) {
      const near = Math.abs(it.x - f.x) < 75 * M;
      if (it.k === 'storm' && near) {
        // Above a low cloud; below a high one's lightning.
        if (it.low) f.y = Math.max(top + 90, it.y - cloudSize(it).h * 0.5 - 150);
        else f.y = Math.min(GY - 150, it.y + it.boltLen + 140);
      } else if (it.k === 'shark' && f.x > it.x - 70 * M && f.x < it.x + 30 * M) {
        f.y = Math.max(top + 90, Math.min(f.y, GY - it.h - 170));
      } else if (it.k === 'flood' && near) {
        f.x = it.x - 90 * M;
        f.y = top + span * 0.3;
      }
    }
    // (and none is left under the water as it rises)
    f.y = Math.min(f.y, surfaceY(f.x) - 150);
  }
}

/**
 * Runs after the blessings are placed, and moves some of them (the story keeps as many as
 * it had):
 *   - in the sunshine they are strung along one long wave, high and low
 *   - none is left inside the cloudburst, where the plane cannot hold a line, and a short
 *     row climbs toward it to show the way in: high
 *   - rows of five skim the waves (see SKIM), each taking the place of the five nearest
 */
export function guideNoah(value) {
  const flood = game.things.find((it) => it.k === 'flood');
  if (!flood) return;
  const isB = (it) => it.k === 'b';
  const plain = (x, y) => ({ x, y, k: 'b', got: 0, v: value, big: 0 });
  // The sunshine.
  const sunny = game.things.filter((it) => isB(it) && it.x >= SWOOP.from * M && it.x <= SWOOP.to * M);
  sunny
    .sort((a, b) => a.x - b.x)
    .forEach((it, i) => {
      const m = SWOOP.from + ((SWOOP.to - SWOOP.from) * i) / Math.max(1, sunny.length - 1);
      it.x = m * M;
      it.y = bandY(SWOOP.mid - SWOOP.reach * Math.sin(((m - SWOOP.from) / SWOOP.wave) * Math.PI * 2));
    });
  // The cloudburst.
  game.things = game.things.filter((it) => !(isB(it) && Math.abs(it.x - flood.x) < flood.w + 60 * M));
  const row = [
    [-110, 0.36],
    [-80, 0.3],
    [-50, 0.25],
  ];
  row.forEach(([dm, share], i) => {
    const b = plain(flood.x + dm * M, bandY(share));
    if (i === row.length - 1) Object.assign(b, { v: value * 2, big: 1 });
    game.things.push(b);
  });
  // The rows that skim the waves.
  for (const [m0, up] of SKIM) {
    const mid = (m0 + (SKIM_STEP * (SKIM_N - 1)) / 2) * M,
      nearest = game.things
        .filter((it) => isB(it) && !it.skim && !it.big && it.x > flood.x + flood.w)
        .sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid))
        .slice(0, SKIM_N);
    game.things = game.things.filter((it) => !nearest.includes(it));
    for (let i = 0; i < SKIM_N; i++) {
      const x = (m0 + i * SKIM_STEP) * M;
      game.things.push({ ...plain(x, surfaceY(x) - up), skim: 1 });
    }
  }
  // Nothing good is left under the water as it rises.
  for (const it of game.things)
    if ((isB(it) && !it.skim) || it.k === 'heal' || it.k === 'rain')
      it.y = Math.min(it.y, surfaceY(it.x) - 150);
  const bless = game.things.filter(isB).sort((a, b) => a.x - b.x);
  game.things = bless.concat(game.things.filter((it) => !isB(it)));
}

/** The numbers that set how hard Noah's chests are. See `npm run chests`. */
const CHEST = { rowBehind: 95, rowUp: 270, whaleBehind: 130, whaleUp: 170, boltUnder: 0.55 };

/**
 * Noah's three chests, as [metres, height], each belonging to one of the story's hazards:
 *   1  low behind the first low cloud of the row: come over the cloud and drop at once
 *   2  in the path of the lightning under the cloud that strikes in a rhythm: go between the flashes
 *   3  just above the water behind the whale: clear its leap and dive to the waves
 */
export function noahChest(n) {
  const of = (k) => game.things.filter((it) => it.k === k).sort((a, b) => a.x - b.x),
    clouds = of('storm');
  if (n === 0) {
    const c = clouds.find((it) => it.low);
    return c ? [c.x / M + CHEST.rowBehind, GY - CHEST.rowUp] : null;
  }
  if (n === 1) {
    const c = clouds.find((it) => !it.steady);
    return c ? [c.x / M, c.y + c.boltLen * CHEST.boltUnder] : null;
  }
  const s = of('shark').find((it) => it.kind === 'whale'),
    m = s && s.x0 / M + CHEST.whaleBehind;
  return s ? [m, surfaceY(m * M) - CHEST.whaleUp] : null;
}
