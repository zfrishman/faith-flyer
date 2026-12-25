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

function placeHazards(id, hard) {
  if (id > 0 && LEVELS[id] && LEVELS[id].scenes) {
    placeStoryHaz(id);
    return;
  }
  const end = LEVEL_M - 700,
    span = GY - flightTop();
  if (id === 0) placeEden(span, hard);
  else if (id === 1) {
    let m = 380;
    while (m < end) {
      const gap = Math.max(300, (640 - m * 0.035) / hard);
      const y = bandY(0.06 + (m % 3) * 0.025),
        boltEnd = bandY(0.68);
      game.things.push({
        k: 'storm',
        x: m * M,
        y,
        phase: (m % 9) * 0.37,
        period: 3.3,
        warn: 1,
        bolt: 0.45,
        boltLen: Math.max(80, boltEnd - y),
      });
      m += gap;
    }
    m = 300;
    while (m < end) {
      const y = bandY(0.91);
      game.things.push({
        k: 'deb',
        x: m * M,
        y,
        y0: y,
      });
      m += Math.max(260, 420 / hard);
    }
    m = 420;
    while (m < end) {
      game.things.push({
        k: 'gust',
        x: m * M,
        y: bandY(0.48),
        w: 160,
        pow: m % 2 ? 1 : -1,
      });
      m += Math.max(320, 500 / hard);
    }
  } else if (id === 2) {
    let m = 340;
    while (m < end) {
      const gap = Math.max(260, (560 - m * 0.03) / hard);
      game.things.push({
        k: 'heat',
        x: m * M,
        h: span * (0.32 + (m % 4) * 0.06),
        phase: m * 0.02,
      });
      m += gap;
    }
    m = 480;
    while (m < end) {
      const y = bandY(0.24);
      game.things.push({
        k: 'hawk',
        x0: m * M,
        x: m * M,
        y0: y,
        y,
        phase: m * 0.04,
        amp: span * 0.08,
      });
      m += Math.max(280, 460 / hard);
    }
    m = 560;
    while (m < end) {
      game.things.push({
        k: 'devil',
        x: m * M,
        h: span * 0.3,
        phase: m * 0.03,
      });
      m += Math.max(340, 520 / hard);
    }
  } else placeLate(id, hard, end, span);
}

function placeLate(id, hard, end, span) {
  const gap = (m) => Math.max(230, (680 - m * 0.028) / hard);
  if (id === 3) {
    let m = 380;
    while (m < end) {
      game.things.push({
        k: 'gust',
        x: m * M,
        y: bandY(0.4 + (m % 3) * 0.15),
        w: 170,
        pow: m % 2 ? 1 : -1,
        sand: 1,
      });
      m += gap(m);
    }
    m = 560;
    while (m < end) {
      const y = bandY(0.28);
      game.things.push({
        k: 'hawk',
        x0: m * M,
        x: m * M,
        y0: y,
        y,
        phase: m * 0.03,
        amp: span * 0.1,
      });
      m += gap(m) + 60;
    }
    m = 740;
    while (m < end) {
      game.things.push({
        k: 'pillar',
        kind: m % 2 ? 'palm' : 'obelisk',
        x: m * M,
        h: span * (0.42 + (m % 3) * 0.06),
      });
      m += gap(m) + 90;
    }
  } else if (id === 4) {
    let m = 420;
    while (m < end) {
      game.things.push({
        k: 'burst',
        kind: 'spray',
        x: m * M,
        y: bandY(0.25 + (m % 4) * 0.16),
        phase: m * 0.02,
        period: 3.4,
        warn: 1,
        hit: 0.5,
      });
      m += gap(m);
    }
    m = 640;
    while (m < end) {
      game.things.push({
        k: 'curl',
        x: m * M,
        y: bandY(0.55),
        phase: m * 0.02,
        amp: span * 0.08,
      });
      m += gap(m) + 40;
    }
    m = 900;
    while (m < end) {
      game.things.push({
        k: 'burst',
        kind: 'dust',
        x: m * M,
        y: bandY(0.62),
        phase: m * 0.03,
        period: 3.6,
        warn: 1,
        hit: 0.45,
      });
      m += gap(m) + 70;
    }
  } else if (id === 5) {
    let m = 400;
    while (m < end) {
      game.things.push({
        k: 'fall',
        x: m * M,
        y0: bandY(0.3 + (m % 3) * 0.18),
        phase: m * 0.02,
        period: 3.3,
        warn: 1,
      });
      m += gap(m);
    }
    m = 620;
    while (m < end) {
      game.things.push({
        k: 'flag',
        x: m * M,
        y: bandY(0.34),
        phase: m * 0.04,
        len: span * 0.22,
      });
      m += gap(m) + 50;
    }
    m = 800;
    while (m < end) {
      const y = bandY(0.22);
      game.things.push({
        k: 'bird',
        x0: m * M,
        x: m * M,
        y0: y,
        y,
        phase: m * 0.03,
        amp: span * 0.08,
      });
      m += gap(m) + 40;
    }
  } else if (id === 6) {
    let m = 400;
    while (m < end) {
      game.things.push({
        k: 'fall',
        kind: 'boulder',
        x: m * M,
        y0: bandY(0.35 + (m % 3) * 0.16),
        phase: m * 0.025,
        period: 2.8,
        warn: 0.9,
        amp: span * 0.1,
      });
      m += gap(m);
    }
    m = 600;
    while (m < end) {
      const y = bandY(0.24);
      game.things.push({
        k: 'hawk',
        x0: m * M,
        x: m * M,
        y0: y,
        y,
        phase: m * 0.03,
        amp: span * 0.09,
      });
      m += gap(m) + 30;
    }
    m = 780;
    while (m < end) {
      game.things.push({
        k: 'pillar',
        kind: 'spire',
        x: m * M,
        h: span * (0.4 + (m % 3) * 0.07),
      });
      m += gap(m) + 80;
    }
  } else if (id === 7) {
    let m = 420;
    while (m < end) {
      game.things.push({
        k: 'pillar',
        kind: 'tower',
        x: m * M,
        h: span * (0.38 + (m % 3) * 0.06),
      });
      m += gap(m) + 40;
    }
    m = 600;
    while (m < end) {
      game.things.push({
        k: 'vine',
        x: m * M,
        y0: bandY(0.04),
        phase: m * 0.02,
        len: span * 0.34,
      });
      m += gap(m) + 70;
    }
    m = 760;
    while (m < end) {
      game.things.push({
        k: 'burst',
        kind: 'yawn',
        x: m * M,
        y: bandY(0.58),
        phase: m * 0.02,
        period: 3.5,
        warn: 1.1,
        hit: 0.5,
      });
      m += gap(m);
    }
  } else if (id === 8) {
    let m = 360;
    while (m < 1800) {
      const y = bandY(0.08),
        boltEnd = bandY(0.62);
      game.things.push({
        k: 'storm',
        x: m * M,
        y,
        phase: (m % 7) * 0.3,
        period: 3.4,
        warn: 1,
        bolt: 0.4,
        boltLen: Math.max(80, boltEnd - y),
      });
      m += gap(m) + 80;
    }
    m = 500;
    while (m < end) {
      game.things.push({
        k: 'burst',
        kind: 'wave',
        x: m * M,
        y: bandY(0.72),
        phase: m * 0.02,
        period: 3.2,
        warn: 1,
        hit: 0.4,
      });
      m += gap(m);
    }
    m = 700;
    while (m < end) {
      game.things.push({
        k: 'burst',
        kind: 'spout',
        x: m * M,
        y: bandY(0.4),
        phase: m * 0.03,
        period: 3.6,
        warn: 1.1,
        hit: 0.55,
      });
      m += gap(m) + 40;
    }
    m = 880;
    while (m < end) {
      const y = bandY(0.26);
      game.things.push({
        k: 'bird',
        x0: m * M,
        x: m * M,
        y0: y,
        y,
        phase: m * 0.04,
        amp: span * 0.07,
      });
      m += gap(m) + 60;
    }
  } else {
    let m = 340;
    while (m < end) {
      game.things.push({
        k: 'gust',
        x: m * M,
        y: bandY(0.35 + (m % 3) * 0.18),
        w: 150,
        pow: m % 2 ? 1 : -1,
      });
      m += gap(m);
    }
    m = 560;
    while (m < end) {
      game.things.push({
        k: 'pillar',
        kind: 'cypress',
        x: m * M,
        h: span * (0.46 + (m % 3) * 0.06),
      });
      m += gap(m) + 50;
    }
    m = 760;
    while (m < end) {
      game.things.push({
        k: 'pillar',
        kind: 'roof',
        x: m * M,
        h: span * (0.28 + (m % 2) * 0.08),
      });
      m += gap(m) + 70;
    }
  }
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
