// Noah's Ark, laid out by hand. The story in four parts:
//   sunshine     the first sixth of the flight: open sky, lamps, blessings and a rainbow
//   the storm    the sky darkens and a row of storm clouds must be threaded: under the
//                lightning of a high one, over the top of a low one, in turn
//   the flood    a cloudburst the height of the sky; the ground ends and the water begins
//   the water    the rest of the flight is over the flood: sharks leap from it and storm
//                clouds hang over it
// Like Eden's set pieces, everything stands in the same place on both levels of difficulty;
// the hard level has a tighter row of clouds and more sharks.
import { game } from '../core/state.js';
import { bandY, flightTop } from '../core/view.js';
import { GY, M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { cloudSize } from '../render/noah-hazards.js';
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
  [1030, 'high', 0.5],
  [1160, 'low', 0.66],
  [1290, 'high', 0.66],
  [1420, 'low', 0.54],
  [1550, 'high', 0.62],
  [1680, 'low', 0.56],
];

// Over the water. A shark's number is how high it leaps, as a share of the sky. A cloud
// marked 'timed' strikes in a rhythm and can be passed between flashes; the others never
// stop. A high cloud that never stops presses the plane down toward the water, and the shark
// after it must then be climbed over at once.
const SEA = [
  [2060, 'shark', 0.34],
  [2330, 'high', 0.55, 'timed'],
  [2560, 'shark', 0.48],
  [2830, 'low', 0.6],
  [3100, 'shark', 0.62],
  [3350, 'high', 0.64],
  [3520, 'shark', 0.48],
  [3760, 'shark', 0.34],
  [3990, 'low', 0.5],
  [4240, 'shark', 0.62],
  [4470, 'high', 0.66],
  [4640, 'shark', 0.48],
];
const SEA_BRAVE = [
  [2190, 'shark', 0.34],
  [2700, 'shark', 0.48],
  [3240, 'shark', 0.34],
  [3880, 'shark', 0.48],
  [4060, 'shark', 0.34],
  [4860, 'shark', 0.48],
];

/** How wide the clouds are, in turn, so no two neighbours are the same size. */
const CLOUD_W = [380, 320, 430, 350];

/** Half the width of the cloudburst that begins the flood. */
const FLOOD_W = 230;

/** Where Noah's two healing fruits are, in metres: half-way, and before the last third. */
export const noahHeal = () => [3000, 4100];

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
    it.y = bandY(share);
    it.boltLen = GY + 40 - it.y;
    it.low = 1;
  } else {
    it.y = flightTop() + h * 0.5 + 6;
    it.boltLen = bandY(share) - it.y;
  }
  return it;
}

export function placeNoah(span) {
  const hard = !!flightDiff().extras,
    water = LEVELS[1].water[0];
  let n = 0;
  for (const [m, where, share] of hard ? ROW_BRAVE : ROW)
    game.things.push(cloud(m, where, share, false, n++));
  game.things.push({ k: 'flood', x: water * M, w: FLOOD_W, top: flightTop() });
  for (const [m, k, share, timed] of hard ? SEA.concat(SEA_BRAVE) : SEA) {
    if (k === 'shark') game.things.push({ k, x0: m * M, x: m * M, h: span * share, phase: m * 0.02 });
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
  }
}

/**
 * Runs after the blessings are placed. None is left inside the cloudburst, where the plane
 * cannot hold a line, and a short row climbs toward it to show the way in: high.
 */
export function guideNoah(value) {
  const flood = game.things.find((it) => it.k === 'flood');
  if (!flood) return;
  game.things = game.things.filter((it) => !(it.k === 'b' && Math.abs(it.x - flood.x) < flood.w + 60 * M));
  const row = [
    [-110, 0.36],
    [-80, 0.3],
    [-50, 0.25],
  ];
  row.forEach(([dm, share], i) => {
    const last = i === row.length - 1;
    game.things.push({
      x: flood.x + dm * M,
      y: bandY(share),
      k: 'b',
      got: 0,
      v: last ? value * 2 : value,
      big: last ? 1 : 0,
    });
  });
  const bless = game.things.filter((it) => it.k === 'b').sort((a, b) => a.x - b.x);
  game.things = bless.concat(game.things.filter((it) => it.k !== 'b'));
}

/** The numbers that set how hard Noah's chests are. See `npm run chests`. */
const CHEST = { rowBehind: 95, rowUp: 270, sharkBehind: 130, sharkUp: 250, boltUnder: 0.55 };

/**
 * Noah's three chests, as [metres, height], each belonging to one of the story's hazards:
 *   1  low behind the first low cloud of the row: come over the cloud and drop at once
 *   2  in the path of the lightning under the cloud that strikes in a rhythm: go between the flashes
 *   3  just above the water behind the last great shark: clear its leap and dive to the waves
 */
export function noahChest(n) {
  const of = (k) => game.things.filter((it) => it.k === k).sort((a, b) => a.x - b.x),
    clouds = of('storm'),
    sharks = of('shark');
  if (n === 0) {
    const c = clouds.find((it) => it.low);
    return c ? [c.x / M + CHEST.rowBehind, GY - CHEST.rowUp] : null;
  }
  if (n === 1) {
    const c = clouds.find((it) => !it.steady);
    return c ? [c.x / M, c.y + c.boltLen * CHEST.boltUnder] : null;
  }
  const s = sharks.filter((it) => it.h > (GY - flightTop()) * 0.55).pop();
  return s ? [s.x0 / M + CHEST.sharkBehind, GY - CHEST.sharkUp] : null;
}
