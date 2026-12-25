import { game } from '../core/state.js';
import { bandY, flightTop } from '../core/view.js';
import { GY, LEVEL_M, M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { EDEN_ITEMS } from '../data/items.js';
import { makeCol, pickEden } from './collectibles.js';
import { ABR_T, BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { G } from '../core/save.js';
import { placeStoryCols, placeStoryHaz } from './story-levels.js';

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
  for (let m = 70; m < LEVEL_M - 220; m += 36) {
    const x = m * M;
    const wave = 0.5 + 0.28 * Math.sin(m * 0.035);
    game.things.push({
      x,
      y: bandY(wave),
      k: 'b',
      got: 0,
    });
    if (m % 72 < 36)
      game.things.push({
        x: x + (18 * M) / 8,
        y: bandY(1 - wave),
        k: 'b',
        got: 0,
      });
  }
  for (let m = 420; m < LEVEL_M - 600; m += 700)
    game.things.push({
      x: m * M,
      y: bandY(0.5),
      k: 'up',
      r: 120,
    });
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
  placeFuel(id);
  placeCols(id);
  placeHazards(id, hard);
  placeHeal(id);
  game.things.push({
    x: (LEVEL_M - 120) * M,
    y: 360,
    k: 'fin',
    id,
    got: 0,
  });
  stampGold();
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

function placeEden(span, hard) {
  const scenes = LEVELS[0].scenes || [];
  scenes.forEach((sc, si) => {
    const a = sc.m0 + 120,
      b = Math.min(sc.m1 - 40, LEVEL_M - 700),
      step = (m) => Math.max(220, (560 - si * 50 - m * 0.02) / hard);
    if (sc.haz.includes('bee')) {
      let m = a;
      while (m < b) {
        const y = bandY(0.32 + (m % 3) * 0.14);
        game.things.push({
          k: 'bee',
          x0: m * M,
          x: m * M,
          y0: y,
          y,
          phase: m * 0.03,
          amp: span * 0.055,
        });
        m += step(m);
      }
    }
    if (sc.haz.includes('vine')) {
      let m = a + 180;
      while (m < b) {
        game.things.push({
          k: 'vine',
          x: m * M,
          y0: bandY(0.02),
          phase: m * 0.02,
          len: span * (0.26 + si * 0.03),
        });
        m += step(m) + 80;
      }
    }
    if (sc.haz.includes('leaf')) {
      let m = a + 80;
      while (m < b) {
        game.things.push({
          k: 'gust',
          x: m * M,
          y: bandY(0.42),
          w: 150,
          pow: m % 2 ? 1 : -1,
          leaf: 1,
        });
        m += step(m) + 40;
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
        m += Math.max(240, step(m) - 40);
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
        m += Math.max(210, step(m) - 20);
      }
    }
  });
}

function stampGold() {
  for (const it of game.things) {
    if (it.rare || it.tier === 'rare' || it.tier === 'super') continue;
    if (it.k !== 'b' && it.k !== 'a' && it.k !== 't' && it.k !== 'col') continue;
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

function placeHeal(id) {
  game.things.push({
    k: 'heal',
    kind: id === 0 ? 'fruit' : id === 1 ? 'ring' : 'jar',
    x: (LEVEL_M - 280) * M,
    y: bandY(0.42),
    got: 0,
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
