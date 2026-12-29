// Everything that can be in the sky, one record per kind.
//
//   good   worth flying into: drawn with a glow and a gentle bob
//   look   which glow a good thing gets (see LOOKS in render/pickups.js); 'none' for the
//          blessing and the rainbow, which are their own pictures. Left out: gold, or the rare look if it is rare
//   bad    hurts or pushes: drawn with a wobble, and announced at the screen edge
//   big    drawn enlarged around its spot so it reads at a glance
//   spot   where the danger is, for the enlargement and the edge warning
//   markAt where the danger mark is drawn, when that differs from the spot (a moving hazard)
//   mark   false for a hazard large and bold enough to need no danger mark
//   warn   false for a hazard that is not announced at the screen edge (a surprise)
//   still  true for a hazard drawn without the wobble (something rooted in the ground)
//   draw   (it, x) paints it; x is its position on screen
//   near   (it, P) an effect that applies even while the plane is briefly untouchable
//   touch  (it, P) tested at the plane's middle, nose and tail; returns what hit the plane (a name passed to hurt), or nothing.
//          It may instead push the plane itself and return nothing.
//
// To add a hazard: write its drawing in render/hazards.js, add a record here, and place it
// in flight/world.js. Nothing else needs to change.
import { game } from '../core/state.js';
import { worldW } from '../core/view.js';
import { GY } from '../data/constants.js';
import {
  drawBurst,
  drawCurl,
  drawDebris,
  drawDevil,
  drawFall,
  drawFlyer,
  drawGust,
  GUST_H,
  drawHeat,
  drawPillar,
  drawSnake,
  drawThistle,
  drawVine,
  vineAt,
} from '../render/hazards.js';
import {
  drawBanner,
  drawBlessing,
  drawCan,
  drawChestGift,
  drawCol,
  drawHeal,
  drawMagnetGift,
  drawRainbow,
  drawShieldGift,
  drawStarGift,
  drawTreasure,
  drawUpdraft,
} from '../render/pickups.js';
import {
  drawGrass,
  drawRear,
  drawRock,
  drawSwarm,
  drawTree,
  drawWaterfall,
  grassTop,
  NUT_R,
  ROCK_SEAT,
  rockNuts,
  treeDrop,
  rearH,
  treeReach,
} from '../render/eden-hazards.js';
import {
  seaKind,
  boltTop,
  cloudSize,
  drawFlood,
  drawShark,
  drawStormCloud,
  sharkBody,
} from '../render/noah-hazards.js';
import {
  BIRD,
  BIRD_BODY,
  FRUIT_R,
  WING_BODY,
  birdAt,
  birdFruit,
  drawBird,
  drawWing,
  wingAt,
} from '../render/eden-flyers.js';
import { drawFinMark } from '../render/launch.js';
import { drawMark } from '../render/backdrop.js';
import { cycMode, stormMode } from './run.js';
import { windGrip } from './plane-stats.js';
import { floorY } from './floor.js';

/** Peak push of a waterfall, in units a step: more than a held climb, so the plane always loses height in it. */
const FALLS_PUSH = 19;

/** Peak push of a gust, in units a step, by strength. A held climb is about 12.5. */
const GUST_PUSH = [0, 5.5, 10.5, 17];

const at = (it, r) => ({ x: it.x, y: it.y, r });
const onGround = (frac, fallback, r) => (it) => ({ x: it.x, y: GY - (it.h || fallback) * frac, r });
const within = (it, P, rx, ry) => Math.abs(it.x - P.x) < rx && Math.abs(it.y - P.y) < ry;
const flyer = (rad) => ({
  bad: true,
  spot: (it) => at(it, 26),
  draw: drawFlyer,
  touch: (it, P) => within(it, P, rad, rad - 4) && it.k,
});

/** True if point P is inside a serpent's head: an oval `rx` by `ry` centred on (x, y). */
const inHead = (P, x, y, rx, ry) => ((P.x - x) / rx) ** 2 + ((P.y - y) / ry) ** 2 < 1;

export const THINGS = {
  // ---- worth flying into ----
  b: { good: true, look: 'none', draw: (it, x) => !it.got && drawBlessing(it, x) },
  f: { good: true, look: 'fuel', draw: (it, x) => !it.got && drawCan(x, it.y) },
  heal: { good: true, look: 'heal', draw: (it) => !it.got && drawHeal(it) },
  col: { good: true, draw: (it, x) => !it.got && drawCol(x, it) },
  a: { good: true, draw: (it, x) => !it.got && drawTreasure(it, x) },
  t: { good: true, draw: (it, x) => !it.got && drawTreasure(it, x) },
  // The rainbow is its own picture, rays and all, so it gets no ring of light.
  rain: { good: true, look: 'none', draw: (it, x) => !it.got && drawRainbow(it, x) },
  // The star is the third of a story's three: caught here and carried to the gate.
  star: { good: true, look: 'none', draw: (it, x) => !it.got && drawStarGift(it, x) },
  // One of a story's three treasure chests: find all three in one flight for the third star.
  gem: { good: true, look: 'none', draw: (it, x) => !it.got && drawChestGift(it, x) },
  // Power-ups that arrive in later stories: one bump forgiven, and blessings drawn in.
  shield: { good: true, look: 'none', draw: (it, x) => !it.got && drawShieldGift(it, x) },
  mag: { good: true, look: 'none', draw: (it, x) => !it.got && drawMagnetGift(it, x) },

  // ---- scenery and helpers ----
  up: { draw: drawUpdraft },
  fin: { draw: (it, x) => drawFinMark(x) },
  mark: { draw: drawMark },

  // ---- hazards ----
  sn: {
    bad: true,
    spot: (it) => at(it, 26),
    draw: drawSnake,
    touch: (it, P) => within(it, P, 34, 30) && 'sn',
  },
  // A swarm: nine bees circling a spot that drifts up and down. Fly round it.
  bee: {
    bad: true,
    mark: false,
    spot: (it) => at(it, 115),
    draw: drawSwarm,
    touch: (it, P) => within(it, P, 140, 116) && 'bee',
  },
  // Eden's great hazard: a tree with the serpent hidden in its leaves. The tree is scenery.
  // As the plane comes within about two seconds of it the serpent slides down the trunk,
  // and from then it is solid from the leaves down to its chin. Fly under it. It gets no
  // warning at the screen edge: finding out what the tree hides is part of the game.
  tree: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ x: it.x, y: it.y0 + it.len * 0.7, r: 70 }),
    draw: drawTree,
    near(it, P) {
      if (!it.go && it.x - P.x < Math.max(640, (P.vx || 6) * 135)) it.go = game.t;
    },
    // Its body from the leaves down, then its head, which is wider than the body. (The
    // plane's nose and tail are tested as well as its middle: see `touches` in flight/run.js.)
    touch(it, P) {
      if (treeDrop(it) <= 0.15) return;
      const headY = it.y0 + treeReach(it) - 44;
      if (P.x > it.x - 100 && P.x < it.x + 84 && P.y < headY) return 'tree';
      if (inHead(P, it.x - 34, headY, 70, 49)) return 'tree';
    },
  },
  // A long stretch of grass that shoots up as the plane comes near: `w` wide, `h` tall when
  // grown, and `mode` says what it does (a wall, a hill, or one that sinks and rises). Stay above it. Like the serpent's tree it is found out, not announced.
  grass: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ x: it.x + (it.w || 0) / 2, y: GY - it.h * 0.6, r: 70 }),
    draw: drawGrass,
    near(it, P) {
      if (!it.go && it.x - P.x < Math.max(760, (P.vx || 6) * 115)) it.go = game.t;
    },
    touch: (it, P) => P.x > it.x - 10 && P.x < it.x + it.w + 10 && P.y > grassTop(it, P.x) + 14 && 'grass',
  },
  // The serpent rearing out of the grass. Solid from the ground up to its head. Fly over it.
  rear: {
    bad: true,
    mark: false,
    spot: (it) => ({ x: it.x, y: GY - it.h * 0.7, r: 70 }),
    draw: drawRear,
    // It begins to rise the moment it comes onto the screen.
    near(it) {
      if (!it.go && it.x - game.cam < worldW() + 80) it.go = game.t;
    },
    touch(it, P) {
      const headY = GY - rearH(it) + 48;
      if (P.x > it.x - 84 && P.x < it.x + 76 && P.y > headY) return 'rear';
      if (inHead(P, it.x - 22, headY, 78, 55)) return 'rear';
    },
  },
  // A waterfall: a sheet of water `w` to each side of `x`, falling the whole height of the
  // sky onto rocks `h` tall. The water does not hurt; it presses the plane down harder than
  // the plane can climb, and the rocks at its foot do hurt. Go in high.
  wfall: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ x: it.x, y: GY - it.h * 0.5, r: 70 }),
    draw: drawWaterfall,
    near(it, P) {
      const u = (it.x - P.x) / it.w;
      if (Math.abs(u) >= 1) return;
      const push = (1 - u * u) * FALLS_PUSH * windGrip();
      P.y += push;
      P.vy += push * 0.1;
      P.wobT = Math.max(P.wobT || 0, 0.12);
    },
    touch: (it, P) => Math.abs(P.x - it.x) < it.w * 1.35 && P.y > GY - it.h + 26 && 'wfall',
  },
  // A tall rock with a monkey on top. The rock and the monkey are solid; the monkey wakes as
  // the plane comes near and throws coconuts, a high lob and a low toss in turn. Fly over
  // it, between the throws.
  rock: {
    bad: true,
    mark: false,
    still: true,
    spot: (it) => ({ x: it.x, y: GY - it.h * 0.75, r: 70 }),
    draw: drawRock,
    near(it, P) {
      if (!it.go && it.x - P.x < 1400) it.go = game.t;
    },
    touch(it, P) {
      if (Math.abs(P.x - it.x) < 124 && P.y > GY - it.h + ROCK_SEAT) return 'rock';
      if (Math.abs(P.x - it.x + 16) < 84 && P.y > GY - it.h + 30) return 'rock';
      for (const nut of rockNuts(it)) if (Math.hypot(nut.x - P.x, nut.y - P.y) < NUT_R + 4) return 'nut';
    },
  },
  // The fruit bird: it waits where it was put, sets off ahead of the plane as the plane
  // comes near, and lets fruit fall as it flies. The plane catches it up, so the fruit
  // dropped first has fallen far and the last is still high. Fly under it.
  drop: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ ...birdAt(it), r: 80 }),
    draw: drawBird,
    near(it, P) {
      if (!it.go && it.x0 - P.x < BIRD.wake) it.go = game.t;
      // (it is drawn, and cleared away, by where it is now)
      it.x = birdAt(it).x;
    },
    touch(it, P) {
      const b = birdAt(it);
      if (!b.gone && Math.abs(P.x - b.x) < BIRD_BODY.rx && Math.abs(P.y - b.y) < BIRD_BODY.ry) return 'drop';
      for (const f of birdFruit(it))
        if (f.splat == null && Math.hypot(f.x - P.x, f.y - P.y) < FRUIT_R + 4) return 'fruit';
    },
  },
  // A winged serpent, one of a formation (flight/eden-level.js): small, and solid once it
  // is out of the leaves.
  wing: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ x: it.x0, y: it.y0, r: 40 }),
    draw: drawWing,
    touch(it, P) {
      const w = wingAt(it);
      return (
        w.out > 0.6 && Math.abs(P.x - w.x) < WING_BODY.rx && Math.abs(P.y - w.y) < WING_BODY.ry && 'wing'
      );
    },
  },
  bird: flyer(30),
  hawk: flyer(30),
  vine: {
    bad: true,
    spot: (it) => ({ ...vineAt(it, 0.85), r: 22 }),
    draw: drawVine,
    touch(it, P) {
      for (let i = 0; i <= 6; i++) {
        const p = vineAt(it, i / 6);
        if (Math.hypot(p.x - P.x, p.y - P.y) < 32) return 'vine';
      }
    },
  },
  // A storm cloud: a great dark cloud, solid itself, that throws lightning `boltLen` down
  // from its middle. A `steady` one never stops; the others strike in a rhythm, glowing
  // first. A high one is flown under, below its lightning; a low one, whose lightning
  // reaches the water, is flown over.
  storm: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => at(it, 90),
    draw: (it, x) => drawStormCloud(it, x, stormMode(it)),
    touch(it, P) {
      const { w, h } = cloudSize(it);
      if (((P.x - it.x) / (w * 0.45)) ** 2 + ((P.y - it.y) / (h * 0.45)) ** 2 < 1) return 'storm';
      if (
        stormMode(it) === 'bolt' &&
        Math.abs(it.x - P.x) < 38 &&
        P.y > boltTop(it) &&
        P.y < it.y + it.boltLen
      )
        return 'storm';
    },
  },
  // The cloudburst that begins the flood: rain `w` to each side of `x`, the height of the
  // sky. It does not hurt; it presses the plane down, easing off near the water so that it
  // never ditches the plane by itself. Go in high.
  flood: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ x: it.x, y: GY - 120, r: 70 }),
    draw: drawFlood,
    near(it, P) {
      const u = (it.x - P.x) / it.w;
      if (Math.abs(u) >= 1) return;
      const room = Math.max(0, Math.min(1, (floorY(P.x) - 170 - P.y) / 220)),
        push = (1 - u * u) * FALLS_PUSH * windGrip() * room;
      P.y += push;
      P.vy += push * 0.1;
      P.wobT = Math.max(P.wobT || 0, 0.12);
    },
  },
  // A sea creature (three sharks and a whale; see SEA_KINDS): a fin at the surface until
  // the plane is near, then one leap that tops out `h` above the ground, timed so its top
  // comes as the plane arrives, and it is gone. Be above the leap.
  shark: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => ({ x: it.x, y: GY - it.h * 0.6, r: 70 }),
    draw: drawShark,
    near(it, P) {
      const K = seaKind(it);
      if (!it.go && it.x0 - K.run / 2 - P.x < ((P.vx || 10) * K.steps) / 2) it.go = game.t;
    },
    touch(it, P) {
      for (const c of sharkBody(it)) if (Math.hypot(c.x - P.x, c.y - P.y) < c.r + 6) return 'shark';
    },
  },
  heat: {
    bad: true,
    spot: onGround(0.45, 90, 32),
    draw: drawHeat,
    // Hot air drains fuel; it does not hurt.
    near(it, P) {
      if (Math.abs(it.x - P.x) < 70 && P.y > GY - it.h - 20) P.inHeat = 1;
    },
  },
  // A gust is a column of wind that carries the plane up or down (`pow` below zero lifts,
  // above zero presses down). It comes in three strengths (`str`): a breeze the plane can fly
  // against, a strong wind it can only just hold level in, and a gale that carries it
  // whatever the player does. It does not hurt, so it wears no danger mark and gets no
  // warning at the screen edge: those are kept for things that hurt.
  gust: {
    bad: true,
    mark: false,
    warn: false,
    still: true,
    spot: (it) => at(it, 28),
    draw: (it, x) => drawGust(x, it),
    near(it, P) {
      const u = (it.x - P.x) / it.w;
      if (Math.abs(u) >= 1 || Math.abs(it.y - P.y) > (it.hh || GUST_H)) return;
      // Strongest in the middle of the column; a downdraught eases off near the grass so it
      // never lands the plane by itself.
      const dir = Math.sign(it.pow),
        str = it.str || 2,
        room = dir > 0 ? Math.max(0, Math.min(1, (floorY(P.x) - 130 - P.y) / 200)) : 1,
        push = dir * (1 - u * u) * GUST_PUSH[str] * windGrip() * room;
      P.y += push;
      P.vy += push * 0.1;
      // A gale shakes the plane and dulls its steering while it is inside.
      if (str > 2) P.wobT = Math.max(P.wobT || 0, 0.12);
    },
  },
  deb: {
    bad: true,
    big: true,
    draw: drawDebris,
    touch: (it, P) => within(it, P, 34, 26) && 'deb',
  },
  thistle: {
    bad: true,
    big: true,
    spot: (it) => ({ x: it.x, y: GY - (it.h || 40), r: 22 }),
    draw: drawThistle,
    touch: (it, P) => Math.abs(it.x - P.x) < 28 && P.y > GY - it.h - 8 && 'thistle',
  },
  devil: {
    bad: true,
    mark: false,
    warn: false,
    spot: onGround(0.55, 80, 24),
    draw: drawDevil,
    // A dust devil tosses the plane upward; it does not hurt.
    touch(it, P) {
      if (Math.abs(it.x - P.x) < 36 && P.y > GY - it.h && P.y < GY - 40) {
        P.vy -= 3.2;
        P.wobT = Math.max(P.wobT, 0.7);
      }
    },
  },
  pillar: {
    bad: true,
    spot: onGround(0.55, 80, 30),
    draw: drawPillar,
    touch: (it, P) => Math.abs(it.x - P.x) < 32 && P.y > GY - it.h && P.y < GY - 24 && 'pillar',
  },
  burst: {
    bad: true,
    big: true,
    spot: (it) => at(it, 28),
    draw: drawBurst,
    touch(it, P) {
      if (cycMode(it) !== 'hit' || !within(it, P, 56, 48)) return;
      if (it.kind !== 'yawn') return it.kind;
      // A yawn only lifts the plane.
      P.vy -= 2.4;
      P.wobT = Math.max(P.wobT, 0.6);
    },
  },
  fall: {
    bad: true,
    big: true,
    spot: (it) => ({ x: it.x, y: it.y0 || it.y, r: 24 }),
    draw: drawFall,
    touch: (it, P) =>
      cycMode(it) === 'hit' && Math.abs(it.x - P.x) < 36 && Math.abs(it.y0 - P.y) < 36 && 'fall',
  },
  curl: {
    bad: true,
    big: true,
    spot: (it) => at(it, 28),
    // The wave rides up and down; its mark rides with it and is wide enough to show round it.
    markAt: (it) => ({ x: it.x, y: it.y + Math.sin(game.t * 0.08 + it.phase) * it.amp, r: 46 }),
    draw: drawCurl,
    touch: (it, P) =>
      Math.abs(it.x - P.x) < 42 &&
      Math.abs(it.y + Math.sin(game.t * 0.08 + it.phase) * it.amp - P.y) < 34 &&
      'curl',
  },
  flag: {
    bad: true,
    // The danger is the pennant itself, which streams right of its pole and grows and
    // shrinks with the wind. The touch test covers what drawBanner paints, no more.
    spot: (it) => ({ x: it.x + it.len * 0.4, y: it.y + 30, r: it.len * 0.25 }),
    draw: drawBanner,
    touch(it, P) {
      const run = Math.cos(it.ang || 0) * it.len,
        u = (P.x - it.x) / run;
      // 30 either side of the middle at the pole, narrowing to the tip, plus the plane's own size.
      if (u > -0.1 && u < 1.08 && Math.abs(it.y + 30 - P.y) < 30 * (1 - Math.max(0, Math.min(1, u))) + 18)
        return 'flag';
    },
  },
};

/** Where a thing's danger is, for enlarging it and for the warning at the screen edge. */
export function spotOf(it) {
  const T = THINGS[it.k];
  return T && T.spot ? T.spot(it) : { x: it.x, y: it.y || 400, r: 24 };
}
