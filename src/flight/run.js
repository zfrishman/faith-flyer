import { THINGS } from './things.js';
import { useLevelArt } from '../core/assets.js';
import { game } from '../core/state.js';
import { $, bandY, flightTop, vScale, worldW } from '../core/view.js';
import { GY } from '../data/constants.js';
import { floorY, overWater, surfaceY } from './floor.js';
import { LAST_LEVEL, LEVELS, finishM, levelM, tierNeeded, useChapter } from '../data/levels.js';
import { paintIco } from '../render/item-icons.js';
import { itemById } from '../data/items.js';
import { ALL_T, AREAS } from '../data/collections.js';
import { PCOST, PLANES, SHOP_LAST, TRACKS, costOf, tierCap, tierOf, tierPlane } from '../data/planes.js';
import { buyPlane, buyUp } from '../ui/shop.js';
import { STORIES } from '../data/stories.js';
import { BLESS_SHARE, G, bestDistance, openChapter, planeFits, recordDistance, save } from '../core/save.js';
import { SFX, ac, tone } from '../core/audio.js';
import { blessingValue, ensureWorld, metersOf } from './world.js';
import { gameUnlocked } from './collectibles.js';
import {
  boostMax,
  climbShare,
  collectR,
  diveShare,
  flightDiff,
  flying,
  smashing,
  fuelR,
  fuelUse,
  hitBars,
  hpSize,
  latchDifficulty,
  pay,
  speed,
  tankSize,
} from './plane-stats.js';
import { hud, show, toast } from '../ui/hud.js';
import { burstAt, plusAt } from '../render/pickups.js';
import { maybeGrabTip } from '../render/launch.js';
import { planeHalfLength } from '../render/plane.js';
import { openFlightMenu } from '../ui/flight-menu.js';
import { menuBar } from '../ui/menu-nav.js';
/**
 * Starts a flight of story `i`. `ch` is the chapter (0 for the first); left out, it is the
 * newest chapter of that story the player has opened.
 */
export function startLevel(i, ch) {
  if (i > G.open || i > LAST_LEVEL) return;
  const c = ch == null ? openChapter(i) : ch | 0;
  if (c < 0 || c > openChapter(i)) return;
  // The later stories ask for a stronger plane (data/levels.js).
  if (!planeFits(i)) {
    toast(`${LEVELS[i].n} needs a stronger plane: the ${PLANES[tierPlane(tierNeeded(i))].name}`, 2600);
    return;
  }
  useChapter(i, c);
  startRun();
}
export function startRun() {
  useLevelArt(game.cur);
  ac();
  SFX.click();
  game.st = 'aim';
  latchDifficulty();
  game.sceneNote = {
    i: -1,
    t: 0,
  };
  const tank = tankSize(),
    hp = hpSize(),
    x0 = Math.max(260, worldW() * 0.26);
  game.P = {
    x: x0,
    y: bandY(0.48),
    vx: speed(),
    vy: 0,
    ang: -0.25,
    fuel: tank,
    fuelMax: tank,
    hp,
    hpMax: hp,
    charges: boostMax(),
    inv: 0,
    shake: 0,
    flash: 0,
    hits: 0,
    last: '',
    assist: 0,
    air: 0,
    boost: 0,
    shield: 0,
    mag: 0,
    bounces: 0,
    puffs: [],
    sput: 0,
    smoke: 0,
    bump: 0,
    wobT: 0,
    inHeat: 0,
  };
  game.cam = Math.max(0, x0 - worldW() * 0.26);
  game.things = [];
  game.nextSeg = 0;
  game.runB = 0;
  game.closeCalls = 0;
  game.runCol = 0;
  game.star = 0;
  game.trio = 0;
  game.trioGot = [0, 0, 0];
  game.blessStar = 0;
  // Counted so that each flight shows a different handful of the story's treasures.
  G.flights = (G.flights || 0) + 1;
  game.runBest = bestDistance(game.cur, game.ch);
  game.passed = 0;
  game.runAreas = [LEVELS[game.cur].n];
  game.runStories = [];
  game.aim = null;
  game.touch = null;
  game.trail = [];
  ensureWorld(0);
  show(null);
  hud();
  maybeGrabTip();
}
export function pullOf(a) {
  if (!a)
    return {
      dist: 0,
      ang: -0.55,
    };
  const dx = (a.x - a.x0) / vScale(),
    dy = (a.y - a.y0) / vScale(),
    dist = Math.min(360, Math.hypot(dx, dy));
  let ang = Math.atan2(-dy, -dx);
  if (dist < 12 || !(ang < -0.18 && ang > -1.4)) ang = -0.55;
  ang = Math.max(-1.25, Math.min(-0.22, ang));
  return {
    dist,
    ang,
  };
}
export function launchPower(dist) {
  const pull = Math.min(1, Math.max(0, dist) / 260),
    mult = 1;
  return (8.4 + pull * 10) * mult;
}
export function launchFrom(a) {
  const p = pullOf(a),
    mag = launchPower(p.dist);
  game.P.vx = Math.cos(p.ang) * mag * 0.36 + speed() * 0.85;
  game.P.vy = Math.sin(p.ang) * mag * 0.58;
  game.P.assist = 0.55;
  game.P.ang = p.ang * 0.5;
  game.st = 'fly';
  game.aim = null;
  game.touch = null;
  SFX.twang();
}
// How the plane feels in the hand. A glider should float when the finger lifts and lean into
// a climb when it presses, not flip between a full climb and a full dive.
const FEEL = {
  climb: 12.5, // rise speed while holding
  climbEase: 0.2, // how quickly a press turns into a climb (1 = at once)
  sink: 0.8, // share of a plane's glide figure that becomes its sink speed
  sinkEase: 0.13, // how quickly a release turns into a descent
  diveSpeed: 0.13, // forward speed gained per unit of descent (and lost per unit of climb)
  tilt: 0.62, // how much of the true flight angle the picture leans
};
/** What a bump does besides costing health: the plane flies at `speed` of its pace and steers sluggishly for `seconds`. */
const STUN = { seconds: 2.2, speed: 0.6 };

/** A boost from the plane's own engine: shorter than a rainbow's, and the player chooses when. */
const BOOST = { seconds: 1.8 };

/**
 * Spends one of the plane's boosts, if it has one and is not already boosting. Never needed
 * to finish a story: it is there for the fun of it, and for a tight spot.
 */
export function useBoost() {
  const P = game.P;
  if (game.st !== 'fly' || !P || !(P.charges > 0) || P.boost > 0 || P.fuel <= 0 || P.hp <= 0) return false;
  P.charges--;
  P.boost = BOOST.seconds;
  P.flash = 0.2;
  SFX.win();
  return true;
}

// The one power-up: flying through a rainbow. For `seconds` the plane is `speed` faster and
// burns no fuel, and it leaves a trail in the rainbow's colours.
// A rainbow is a real burst: over a third faster for nearly four seconds.
const RAINBOW = { seconds: 3.8, speed: 4.2, bless: 3 };
const RAINBOW_COLOURS = ['#e86b6b', '#f0c14a', '#7ec87a', '#6aa4e0', '#b48ad4'];
let trailIn = 0,
  trailN = 0;
function rainbowTrail(dt) {
  trailIn -= dt;
  if (trailIn > 0) return;
  trailIn = 0.03;
  if (!game.P.puffs) game.P.puffs = [];
  game.P.puffs.push({
    x: game.P.x - 50,
    y: game.P.y + ((trailN % 5) - 2) * 7,
    a: 0.8,
    spark: 1,
    c: RAINBOW_COLOURS[trailN++ % 5],
  });
}

// The shield forgives one bump and then is gone; unused, it fades after `seconds`.
const SHIELD = { seconds: 14 };
// The magnet draws in every blessing within `reach` pixels for `seconds`.
const MAGNET = { seconds: 7, reach: 330 };

function magnetPull(dt) {
  const P = game.P,
    k = Math.min(1, dt * 7);
  for (const it of game.things) {
    if (it.k !== 'b' || it.got) continue;
    const dx = P.x - it.x,
      dy = P.y - it.y;
    if (Math.abs(dx) > MAGNET.reach || Math.abs(dy) > MAGNET.reach) continue;
    it.x += dx * k;
    it.y += dy * k;
  }
}

// Extra fuel burned per second while flying through desert heat.
const HEAT_FUEL_DRAIN = 4;

/** How fast the plane in use sinks, in units a step, with fuel in the tank and no finger down. */
export function poweredSink() {
  return flying().glide * diveShare() * FEEL.sink;
}

export function step(k, dt) {
  const hold = !!game.touch,
    powered = game.P.fuel > 0 && game.P.hp > 0,
    climbing = powered && (hold || game.P.assist > 0);
  if (powered) {
    // Diving trades height for speed and climbing gives some back.
    const spd =
      (speed() + (game.P.boost > 0 ? RAINBOW.speed : 0)) * (game.P.stun > 0 ? STUN.speed : 1) +
      game.P.vy * FEEL.diveSpeed;
    game.P.vx += (spd - game.P.vx) * 0.08 * k;
  } else game.P.vx += (3.2 - game.P.vx) * 0.035 * k;
  const hpF = game.P.hpMax ? Math.max(0, Math.min(1, game.P.hp / game.P.hpMax)) : 1;
  const target = climbing ? -FEEL.climb * climbShare() : powered ? poweredSink() : 2.35;
  const steer = game.P.wobT > 0 ? 0.42 : 1;
  game.P.vy += (target - game.P.vy) * (climbing ? FEEL.climbEase : powered ? FEEL.sinkEase : 0.1) * k * steer;
  const vmax = powered ? 16 : 2.6;
  game.P.vy = Math.max(-vmax, Math.min(vmax, game.P.vy));
  if (!powered && game.P.vy < 0) game.P.vy += (0.25 - game.P.vy) * 0.14 * k;
  game.P.x += game.P.vx * k;
  game.P.y += game.P.vy * k;
  game.P.air += dt;
  const top = flightTop(),
    cush = Math.max(36, (GY - top) * 0.07);
  if (game.P.y < top + cush && game.P.vy < 0) {
    const u = Math.max(0, (game.P.y - top) / cush);
    game.P.vy *= 0.35 + 0.65 * u;
  }
  if (game.P.y < top) {
    game.P.y += (top - game.P.y) * 0.4;
    if (game.P.vy < 0) game.P.vy *= 0.5;
  }
  // A rainbow carries the plane: no fuel is burned while its boost lasts.
  if (game.P.fuel > 0 && !(game.P.boost > 0))
    game.P.fuel = Math.max(
      0,
      game.P.fuel -
        (climbing ? 8 : 1.45) * dt * fuelUse() -
        (game.P.inHeat ? HEAT_FUEL_DRAIN * dt * fuelUse() : 0),
    );
  warnLowFuel();
  if (game.P.wobT > 0) {
    game.P.wobT -= dt;
    game.P.vy += Math.sin(game.t * 0.9) * 0.55;
  }
  if (game.P.stun > 0) game.P.stun -= dt;
  if (game.P.assist > 0) game.P.assist -= dt;
  if (game.P.boost > 0) {
    game.P.boost -= dt;
    rainbowTrail(dt);
  }
  if (game.P.shield > 0) game.P.shield -= dt;
  if (game.P.mag > 0) {
    game.P.mag -= dt;
    magnetPull(dt);
  }
  if (game.P.inv > 0) game.P.inv -= dt;
  if (game.P.flash > 0) game.P.flash = Math.max(0, game.P.flash - dt * 1.5);
  if (game.P.hitFlash > 0) game.P.hitFlash = Math.max(0, game.P.hitFlash - dt * 2.1);
  if (game.P.screenShake > 0) game.P.screenShake = Math.max(0, game.P.screenShake - dt * 18);
  if (game.P.shake > 0) game.P.shake = Math.max(0, game.P.shake - dt * 24);
  if (!powered) {
    game.P.sput = (game.P.sput || 0) + dt;
    if (game.P.sput >= 0.48) {
      game.P.sput = 0;
      if (!game.P.puffs) game.P.puffs = [];
      game.P.puffs.push({
        x: game.P.x - 48,
        y: game.P.y + 2,
        a: 0.7,
        c: '#f4efe6',
      });
      tone(155, 0.06, 'sine', 0.028, 100);
    }
  } else if (hpF < 0.42) {
    game.P.smoke = (game.P.smoke || 0) + dt;
    if (game.P.smoke >= 0.34) {
      game.P.smoke = 0;
      if (!game.P.puffs) game.P.puffs = [];
      game.P.puffs.push({
        x: game.P.x - 36,
        y: game.P.y + 4,
        a: 0.55,
        c: '#e4dce8',
      });
    }
  }
  driftPuffs(dt);
  checkHazards();
  const wob = (1 - hpF) * Math.sin(game.t * 0.2) * 0.1;
  const want = Math.max(-0.5, Math.min(0.46, Math.atan2(game.P.vy, Math.max(3.2, game.P.vx)) * FEEL.tilt));
  game.P.ang += (want + wob - game.P.ang) * 0.16 * k;
  touchWater(dt);
  const gy = floorY(game.P.x);
  if (game.P.y > gy) {
    game.P.y = gy;
    if (game.P.vy > 2.2 && game.P.bounces < 1) {
      game.P.vy = -game.P.vy * 0.2;
      game.P.vx *= 0.86;
      game.P.bounces++;
      SFX.bump();
    } else startBump();
  }
}
/**
 * The water: `belly` is how far under the plane's middle the water is touched, `skip` how
 * hard the plane is thrown back up off it, `again` the seconds before it can be hurt by the
 * water again, and `daze` the seconds its steering is dulled (shorter than for other bumps,
 * so that pulling up at once gets it clear).
 */
export const WATER = { belly: 20, skip: 12, again: 0.45, daze: 0.6 };

/**
 * Water is not ground, and it is not scenery. Every time the plane touches it, it loses a
 * bar, is slowed as by any bump, and is thrown high off the surface in a sheet of spray:
 * pull up at once, or it comes down on the water again and loses another. Being dazed from
 * an earlier bump does not protect it. A plane with no power left goes under, and the
 * flight is over.
 */
function touchWater(dt) {
  const P = game.P;
  if (P.wet > 0) P.wet -= dt;
  if (!overWater(P.x) || !(P.fuel > 0 && P.hp > 0)) return;
  const top = surfaceY(P.x) - WATER.belly;
  if (P.y <= top) return;
  P.y = top;
  if (P.wet > 0) {
    if (P.vy > 0) P.vy = 0;
    return;
  }
  P.inv = 0;
  hurt('water');
  if (!(P.hp > 0)) return;
  P.wet = WATER.again;
  P.vy = -WATER.skip;
  P.wobT = WATER.daze;
  P.splash = { x: P.x, t: game.t };
  spray(16);
  SFX.bump();
}

/** Puffs of spray thrown up where the plane is in the water. */
function spray(n) {
  const P = game.P;
  if (!P.puffs) P.puffs = [];
  for (let i = 0; i < n; i++)
    P.puffs.push({
      x: P.x - 40 + ((i * 37) % 90),
      y: surfaceY(P.x) - 6 - (i % 3) * 14,
      vx: -1.5 + (i % 4),
      vy: -1.2 - (i % 3) * 0.7,
      a: 0.9,
      c: '#eaf6ff',
    });
}

/** The share of the tank at which the fuel bar turns amber, and then red. The HUD uses the same. */
export const FUEL_LOW = 0.34,
  FUEL_CRIT = 0.16;

/** 0 while there is plenty of fuel, 1 when it is low, 2 when it is nearly gone. */
export function fuelAlarm() {
  const P = game.P;
  if (!P || !P.fuelMax) return 0;
  const f = P.fuel / P.fuelMax;
  return f <= FUEL_CRIT ? 2 : f <= FUEL_LOW ? 1 : 0;
}

// Says so, once, each time the tank drops to low and again when it is nearly empty. A lamp
// that lifts the tank back above the line re-arms the warning.
function warnLowFuel() {
  const lvl = fuelAlarm(),
    was = game.P.fuelWarn || 0;
  game.P.fuelWarn = lvl;
  if (lvl <= was || game.P.fuel <= 0) return;
  toast(lvl === 2 ? 'Almost out of fuel! Find a lamp!' : 'Fuel is low. Grab a lamp!', 2400);
  SFX.lowFuel(lvl);
}

// Smoke, dust and sparks left behind the plane fade and float away.
function driftPuffs(dt) {
  if (!game.P.puffs) return;
  game.P.puffs = game.P.puffs.filter((p) => {
    p.a -= dt * (p.spark ? 1.5 : 1);
    p.x += p.vx || 0;
    p.y += (p.vy || 0) - (p.spark ? 6 : 14) * dt;
    if (p.vx) {
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    return p.a > 0;
  });
}
export function stormMode(it) {
  if (it.steady) return 'bolt';
  const cyc = (game.t / 60 + it.phase) % it.period;
  const boltAt = it.period - it.bolt,
    warnAt = boltAt - it.warn;
  if (cyc >= boltAt) return 'bolt';
  if (cyc >= warnAt) return 'warn';
  return 'calm';
}
// Blessings dropped when the plane is hit.
const HIT_COST = 3;

export function hurt(kind) {
  if (!game.P || game.P.inv > 0 || game.P.hp <= 0 || game.st !== 'fly') return;
  if (game.P.shield > 0) {
    // The shield takes this one, and is gone.
    game.P.shield = 0;
    game.P.inv = 1.2;
    game.P.flash = 0.2;
    burstAt(game.P.x, game.P.y, 10, 0);
    toast('The shield took the bump!');
    SFX.pop();
    return;
  }
  game.P.hp = Math.max(0, game.P.hp - hitBars(kind));
  // The plane is stunned: for a couple of seconds it flies slowly and answers the finger
  // sluggishly, then it is itself again. Nothing can hurt it until just after it recovers.
  game.P.stun = STUN.seconds;
  game.P.inv = STUN.seconds + 0.3;
  game.P.shake = 4;
  game.P.hitFlash = 0.7;
  game.P.screenShake = 12;
  game.P.flash = 0;
  game.P.wobT = STUN.seconds;
  // The knock is visible: the nose is thrown up and the plane drops a little.
  game.P.ang -= 0.55;
  game.P.vy += 1.6;
  game.P.hits = (game.P.hits || 0) + 1;
  game.P.last = kind;
  if (!game.P.puffs) game.P.puffs = [];
  game.P.puffs.push({
    x: game.P.x + 8,
    y: game.P.y,
    a: 0.85,
    c: '#f6e2a8',
  });
  // A hit knocks a few of this flight's blessings loose: enough to notice, never a debt.
  const lost = Math.min((flightDiff().hitCost || HIT_COST) * blessingValue(game.cur), game.runB);
  game.runB -= lost;
  if (lost) burstAt(game.P.x, game.P.y, 5, 1);
  // A bump shakes loose a star that is being carried (three chests, once found, are kept).
  if (game.star === 1 && !game.trioAt) {
    game.star = 2;
    burstAt(game.P.x, game.P.y - 70, 12, 1);
    toast('Ouch! The star slipped away!', 2200);
  } else toast((kind === 'water' ? 'Splash! Pull up!' : 'Ouch!') + (lost ? ` −${lost} ✨` : ''));
  SFX.hit();
  try {
    navigator.vibrate?.(60);
  } catch (e) {}
}
/**
 * A close call: the plane passed a thing that hurts within `reach` units of it, above or
 * below, and was not hit by it. It pays `pay` blessings (times what one is worth in the
 * story) once the thing is `behind` units behind the plane. This is how precise flying is
 * rewarded: the touch test itself stays a little forgiving.
 */
export const CLOSE = { reach: 58, pay: 1, behind: 150 };
/** Things that push the plane instead of hurting it: flying close to one is no feat. */
const NO_CLOSE = ['devil', 'burst', 'heat', 'gust', 'flood', 'wfall'];

/** Notes a close call as it happens, and pays for it when the thing is safely behind. */
function closeCall(T, it, P) {
  if (it.struck || it.paidClose || NO_CLOSE.includes(it.k)) return;
  if (!it.close) {
    const y = P.y,
      vy = P.vy;
    for (const dy of [-CLOSE.reach, CLOSE.reach]) {
      P.y = y + dy;
      if (T.touch(it, P)) it.close = 1;
    }
    P.y = y;
    P.vy = vy;
    return;
  }
  if (P.x < (it.x0 ?? it.x) + (it.k === 'grass' ? it.w || 0 : 0) + CLOSE.behind) return;
  it.paidClose = 1;
  const worth = pay(CLOSE.pay * blessingValue(game.cur));
  game.runB += worth;
  game.closeCalls = (game.closeCalls || 0) + 1;
  if (!P.puffs) P.puffs = [];
  P.puffs.push({ x: P.x, y: P.y - 54, vx: 0, vy: -1.4, a: 1, txt: 'Close! +' + worth });
  SFX.pop();
}

function checkHazards() {
  const P = game.P;
  if (!P || P.hp <= 0) return;
  P.inHeat = 0;
  for (const it of game.things) {
    const T = THINGS[it.k];
    if (!T) continue;
    if (T.near) T.near(it, P);
    if (P.inv > 0 || !T.touch) continue;
    const why = touches(T, it, P);
    if (!why && T.bad) closeCall(T, it, P);
    if (why) {
      it.struck = 1;
      // A top-tier plane in a boost knocks a small hazard aside and takes no harm.
      if (smashing() && hitBars(why) === 1) {
        P.inv = 0.5;
        burstAt(P.x, P.y, 8, 0);
        SFX.pop();
        return;
      }
      hurt(why);
      return;
    }
  }
}

/** How much of the drawn plane counts, from its middle: a little inside the picture, so a near miss stays a miss. */
const PLANE_GIVE = 0.82;

/**
 * Tests a hazard against the whole plane, not only its middle: its middle, the tip of its
 * nose and its tail, along the way it is tilted. Returns what hit it, or nothing. Every
 * hazard is tested the same way, so none is more forgiving than another.
 */
function touches(T, it, P) {
  const half = planeHalfLength() * PLANE_GIVE,
    a = Math.max(-0.75, Math.min(0.7, P.ang || 0)),
    x = P.x,
    y = P.y,
    vy = P.vy;
  let why;
  for (const along of [0, 1, -0.8]) {
    P.x = x + Math.cos(a) * half * along;
    P.y = y + Math.sin(a) * half * along;
    why = T.touch(it, P);
    // A hazard that pushes instead of hurting (a dust devil) has pushed: once is enough.
    if (why || P.vy !== vy) break;
  }
  P.x = x;
  P.y = y;
  return why;
}
export function moveHazards() {
  for (const it of game.things) {
    if (it.k === 'sn' || it.k === 'bee') {
      it.x =
        it.x0 + Math.sin(game.t * (it.k === 'bee' ? 0.09 : 0.05) + it.phase) * (it.k === 'bee' ? 18 : 30);
      it.y = it.y0 + Math.sin(game.t * (it.k === 'bee' ? 0.12 : 0.08) + it.phase) * it.amp;
    } else if (it.k === 'bird' || it.k === 'hawk') {
      it.x = it.x0 + Math.sin(game.t * 0.04 + it.phase) * 50;
      it.y = it.y0 + Math.sin(game.t * (it.k === 'bird' ? 0.11 : 0.07) + it.phase) * it.amp;
    } else if (it.k === 'vine' || it.k === 'flag') it.ang = Math.sin(game.t * 0.045 + (it.phase || 0)) * 0.95;
    else if (it.k === 'deb') it.y = (it.y0 || bandY(0.91)) + Math.sin(game.t * 0.05 + it.x) * 12;
  }
}
export function cycMode(it) {
  const per = it.period || 3.4,
    cyc = (game.t / 60 + (it.phase || 0)) % per,
    hit = it.hit || 0.45,
    warn = it.warn || 1,
    hitAt = per - hit;
  if (cyc >= hitAt) return 'hit';
  if (cyc >= hitAt - warn) return 'warn';
  return 'calm';
}
export function skid() {
  startBump();
}
function startBump() {
  if (game.st === 'bump' || game.st === 'done') return;
  game.st = 'bump';
  game.touch = null;
  game.aim = null;
  game.P.bump = 0;
  game.P.y = floorY(game.P.x);
  game.P.wings = [
    {
      x: game.P.x - 10,
      y: game.P.y - 8,
      vx: -2.4,
      vy: -3.6,
      rot: -0.2,
    },
    {
      x: game.P.x + 10,
      y: game.P.y - 8,
      vx: 2.6,
      vy: -3.2,
      rot: 0.2,
    },
  ];
  // A puff of dust where it touches down.
  if (!game.P.puffs) game.P.puffs = [];
  for (let i = 0; i < 7; i++)
    game.P.puffs.push({
      x: game.P.x - 30 + i * 12,
      y: floorY(game.P.x) - 4,
      vx: (i - 3) * 0.9,
      vy: -0.6 - (i % 3) * 0.5,
      a: 0.8,
      c: overWater(game.P.x) ? '#eaf6ff' : '#e9dcc0',
    });
  game.P.stars = [];
  for (let i = 0; i < 6; i++)
    game.P.stars.push({
      a: i * 1.05,
      r: 16 + i * 3,
    });
  SFX.bump();
}
export function stepBump(k, dt) {
  game.P.bump += dt;
  driftPuffs(dt);
  game.P.y =
    floorY(game.P.x) -
    Math.abs(Math.sin(Math.min(1.2, game.P.bump) * 6)) * Math.max(0, 96 - game.P.bump * 55);
  game.P.ang = Math.sin(game.P.bump * 5) * 0.5;
  game.P.vx *= Math.pow(0.88, k);
  game.P.x += game.P.vx * k;
  if (game.P.wings)
    for (const w of game.P.wings) {
      w.x += w.vx * k * 1.3;
      w.y += w.vy * k;
      w.vy += 0.12 * k;
      w.rot += 0.2 * k;
    }
  if (game.P.bump > 1.45) endRun();
}
export function pickup(it) {
  // Blessings are drawn large, so they are picked up from as far away as they look.
  const R =
    it.k === 'heal'
      ? 160
      : it.k === 'rain' || it.k === 'shield' || it.k === 'mag'
        ? 130 // as wide as it is drawn
        : it.k === 'star' || it.k === 'gem'
          ? 96
          : it.k === 'f'
            ? fuelR()
            : it.k === 'b'
              ? collectR() + (it.big ? 44 : 28)
              : collectR() + 8;
  if (it.k === 'up') {
    if (Math.abs(it.x - game.P.x) < it.r && Math.abs(it.y - game.P.y) < it.r + 40) game.P.vy -= 0.8;
    return;
  }
  if (it.k === 'mark') {
    if (!it.got && game.P.x > it.x) {
      it.got = 1;
      const id = AREAS[it.area].id;
      if (!G.stories.includes(id)) {
        G.stories.push(id);
        save();
        game.runStories.push(id);
        toast('A new story is waiting!');
      }
    }
    return;
  }
  if (it.got) return;
  if (Math.abs(it.x - game.P.x) > R || Math.abs(it.y - game.P.y) > R) return;
  it.got = 1;
  if (it.k === 'b') {
    // What it is worth is set where it is placed (flight/world.js).
    const worth = pay(it.v || 1 + Math.floor(game.cur / 3));
    game.runB += worth;
    plusAt(it.x, it.y, worth);
    game.blessGot += it.v || 0;
    if (!game.blessStar && game.blessAll && game.blessGot >= game.blessAll * BLESS_SHARE) {
      game.blessStar = 1;
      SFX.rare();
      toast('⭐ Blessing star!', 2200);
    }
    if (game.blessAll && game.blessGot >= game.blessAll && !game.blessFull) {
      game.blessFull = 1;
      SFX.rare();
      toast('🏅 Every blessing! Now reach the gate.', 2600);
    }
    if (it.big) {
      SFX.chime();
      burstAt(it.x, it.y, 12, 1);
    } else {
      SFX.coin();
      burstAt(it.x, it.y, 6, 0);
    }
  } else if (it.k === 'f') {
    const chunk = Math.max(26, game.P.fuelMax * 0.28);
    game.P.fuel = Math.min(game.P.fuelMax, game.P.fuel + chunk);
    SFX.fuel();
    burstAt(it.x, it.y, 7, 0);
    const hudEl = $('fuelhud');
    hudEl.classList.remove('pop');
    void hudEl.offsetWidth;
    hudEl.classList.add('pop');
  } else if (it.k === 'heal') {
    // One fruit mends one bar.
    const mended = game.P.hp < game.P.hpMax;
    game.P.hp = Math.min(game.P.hpMax, game.P.hp + 1);
    game.P.flash = 0.25;
    SFX.heal();
    toast(mended ? '+1 health!' : 'Health is full!');
    burstAt(it.x, it.y, 10, 0);
  } else if (it.k === 'a') {
    game.runB += pay((it.rare ? 5 : 3) * blessingValue(game.cur));
    if (it.rare) {
      SFX.rare();
      toast('⭐ Rare!');
    } else SFX.pair();
    burstAt(it.x, it.y, it.rare ? 14 : 7, !!it.rare);
    if (!G.found.a.includes(it.id)) {
      G.found.a.push(it.id);
      save();
      if (!it.rare) toast('You found ' + it.pair + '!');
    }
  } else if (it.k === 't') {
    game.runB += pay((it.rare ? 5 : 3) * blessingValue(game.cur));
    const meta = ALL_T.find((t) => t.id === it.id);
    const first = !G.found.t.includes(it.id);
    if (first) {
      G.found.t.push(it.id);
      save();
    }
    if (it.rare) {
      SFX.rare();
      toast(first ? 'NEW!' : '⭐ Rare!');
    } else {
      SFX.pair();
      if (first) toast((meta ? meta.name : 'A treasure') + '!');
    }
    burstAt(it.x, it.y, it.rare ? 14 : 7, !!it.rare);
  } else if (it.k === 'gem') {
    game.trio++;
    game.trioGot[it.n] = 1;
    burstAt(it.x, it.y, 14, 1);
    if (game.trio >= 3) {
      game.star = 1;
      SFX.fanfare();
      toast('All three treasures! You earned a star!', 2600);
    } else {
      SFX.rare();
      toast(`Treasure ${game.trio} of 3!`, 2000);
    }
  } else if (it.k === 'star') {
    game.star = 1;
    SFX.rare();
    burstAt(it.x, it.y, 14, 1);
    toast('You caught the star! Carry it to the gate!', 2400);
  } else if (it.k === 'shield') {
    game.P.shield = SHIELD.seconds;
    SFX.heal();
    burstAt(it.x, it.y, 8, 0);
    toast('Shield on!');
  } else if (it.k === 'mag') {
    game.P.mag = MAGNET.seconds;
    SFX.chime();
    burstAt(it.x, it.y, 8, 0);
    toast('Magnet! Blessings come to you!');
  } else if (it.k === 'rain') {
    game.runB += pay(RAINBOW.bless * blessingValue(game.cur));
    game.P.boost = RAINBOW.seconds;
    game.P.flash = 0.25;
    // A rainbow also gives back one of the plane's own boosts.
    game.P.charges = Math.min(boostMax(), (game.P.charges || 0) + 1);
    game.P.vy -= 1.2;
    SFX.win();
    toast('Rainbow boost!');
    burstAt(it.x, it.y, 8, 0);
  } else if (it.k === 'col') {
    const key = LEVELS[game.cur].key;
    const meta = itemById(it.kind);
    const tier = it.rare === 'gold' ? 'rare' : it.tier || (meta && meta.tier) || 'common';
    const w = tier === 'rare' || tier === 'super' ? 5 : 1;
    const wasOpen = gameUnlocked(game.cur);
    G.col[key] = (G.col[key] || 0) + w;
    game.runCol += w;
    if (!G.items) G.items = {};
    if (!G.items[key]) G.items[key] = {};
    const first = !G.items[key][it.kind];
    G.items[key][it.kind] = (G.items[key][it.kind] || 0) + w;
    if (it.rare === 'gold' && it.kind) {
      if (!G.stars) G.stars = {};
      G.stars[it.kind] = 1;
    }
    save();
    if (tier === 'super') SFX.fanfare();
    else if (tier === 'rare') SFX.rare();
    else if (tier === 'uncommon') SFX.chime();
    else SFX.pop();
    burstAt(
      it.x,
      it.y,
      tier === 'super' ? 18 : tier === 'rare' ? 14 : 7,
      tier !== 'common' && tier !== 'uncommon',
    );
    if (!wasOpen && gameUnlocked(game.cur)) {
      SFX.fanfare();
      toast('Mini-game unlocked!', 3000);
    } else if (meta && first) toast('NEW!');
    else if (tier === 'rare' || tier === 'super') toast('⭐ Rare!');
    else if (meta) toast(meta.name + '!');
    else
      toast(
        it.kind === 'star'
          ? 'A promise star!'
          : it.kind === 'pair'
            ? 'An animal pair!'
            : it.kind === 'fruit'
              ? 'Garden fruit!'
              : 'A glowing leaf!',
      );
  }
}
/** Blessings paid for distance alone: one blessing's worth for every 100 metres flown. */
export function distanceBonus(meters) {
  return Math.floor(meters / 100) * blessingValue(game.cur);
}

/** What reaching the gate adds: fifteen blessings' worth. */
export const gatePrize = () => 15 * blessingValue(game.cur);

// What the Flight Report shows; kept so the report can be redrawn after a purchase.
let report = null;

function endRun() {
  if (game.st === 'done') return;
  game.st = 'done';
  game.aim = null;
  game.touch = null;
  game.pid = null;
  game.touchId = null;
  const m = Math.min(levelM(), metersOf(game.P.x));
  // Every flight pays for the distance covered, so even a short one moves the player
  // toward the next upgrade.
  const distB = pay(distanceBonus(m));
  game.runB += distB;
  G.b += game.runB;
  // The first flight that falls short always leaves enough for the first Plane Armor: a
  // bare plane has two health bars, and the way on is to buy the third.
  let gift = 0;
  if (!G.starter) {
    G.starter = true;
    if (!G.up.armor) gift = Math.max(0, costOf('armor', 0) - G.b);
    G.b += gift;
  }
  const rec = recordDistance(game.cur, game.ch, m);
  if (m > G.best) G.best = m;
  save();
  report = { m, distB, rec, gift, earned: game.runB, glided: game.P.fuel > 0 && game.P.hp > 0 };
  if (rec) SFX.best();
  else SFX.land();
  showReport();
}

function showReport() {
  const { m, distB, rec, earned, glided } = report;
  // One piece of advice at most: a child reads one line, not three.
  const advice = report.gift
    ? `A gift to get you started: +${report.gift} ✨. Get Plane Armor for one more health bar!`
    : game.P.hp <= 0
      ? 'Your plane needs a rest! Upgrade Plane Armor to fly farther.'
      : game.P.fuel <= 0
        ? 'The tank ran dry. Grab the glowing lamps next time.'
        : glided
          ? 'Hold your finger down to climb!'
          : '';
  // Why the flight ended, as a picture: what gave out, and how far short of the gate the
  // plane came down. The part offered below is the one that would have helped.
  const why = game.P.hp <= 0 ? 'hp' : game.P.fuel <= 0 ? 'fuel' : '',
    at = Math.max(5, Math.min(93, (m / finishM()) * 100)),
    whyText =
      why === 'hp'
        ? 'The plane ran out of health'
        : why === 'fuel'
          ? 'The plane ran out of fuel'
          : 'The plane came down';
  const picture = `<div class="whyrow" data-why="${why}" role="img" aria-label="${whyText} ${Math.round(at)} percent of the way to the gate"><span class="whyico">${why === 'hp' ? '💔' : why === 'fuel' ? '⛽' : '🪂'}</span><div class="whytrack"><i style="width:${at}%"></i><img class="whyplane" alt="" src="${PLANES[G.fly | 0].src}" style="left:${at}%"><span class="whygate">🏁</span></div></div>`;
  const nxt = nextGoal(why === 'hp' ? 'armor' : why === 'fuel' ? 'fuel' : '');
  report.goalFor = why === 'hp' ? 'armor' : why === 'fuel' ? 'fuel' : '';
  const pct = nxt ? Math.min(100, Math.round((G.b / nxt.cost) * 100)) : 100;
  const goal = !nxt
    ? ''
    : G.b >= nxt.cost
      ? `<button class="g" type="button" id="endbuy">Get ${nxt.label} · ${nxt.cost} ✨</button>`
      : `<p>Next: ${nxt.label}</p><div class="bar"><div style="width:${pct}%"></div></div>`;
  const stories = game.runStories
    .map((id) => `<button class="b" type="button" onclick="openStory('${id}')">📖 ${STORIES[id].t}</button>`)
    .join('');
  // Home and Map sit in the top corners, as on every menu; the row at the bottom is extras.
  const head = `<div class="rephead">${rec ? '<span class="ribbon">NEW BEST!</span>' : '<h2>Flight Report</h2>'}<span class="bigstat"><b>${m.toLocaleString('en-US')} m</b></span></div>`;
  $('endc').innerHTML =
    `${menuBar(head)}<p class="repbless">Blessings: <b>+${earned}</b> ✨${distB ? ` <small>(${distB} for distance)</small>` : ''} &nbsp; You have <b>${G.b}</b> ✨</p>${picture}${advice ? `<p class="advice">${advice}</p>` : ''}${goal}<div class="duo"><button class="g xl" type="button" onclick="startRun()">Fly Again</button><button class="xl" type="button" data-ico="tool" onclick="openShop()">Workshop</button><button class="b xl" type="button" data-go="map">🗺️ Map</button></div><div class="minirow">${stories}<button type="button" onclick="takePhoto()">📷 Picture</button><button type="button" onclick="openBook('end')">🦁 Animals</button></div>`;
  const buy = $('endbuy');
  if (buy) buy.onclick = buyFromReport;
  show('end');
  paintIco();
}

/** Buys the upgrade the Flight Report is offering and shows the report again. */
function buyFromReport() {
  const nxt = nextGoal(report.goalFor);
  if (!nxt || G.b < nxt.cost) return;
  if (nxt.kind === 'plane') buyPlane(showReport);
  else if (buyUp(nxt.key, true)) showReport();
}
/**
 * What to save for next: the part that would have helped (`prefer`), if the best plane
 * bought can carry another level of it; otherwise whatever costs least.
 */
function nextGoal(prefer) {
  let best = null;
  const helped = TRACKS.find((tr) => tr.k === prefer);
  if (helped && G.up[prefer] < tierCap(prefer, tierOf(G.owned | 0)))
    return {
      label: helped.n + ' ' + (G.up[prefer] + 1),
      cost: costOf(prefer, G.up[prefer]),
      kind: 'up',
      key: prefer,
    };
  for (const tr of TRACKS) {
    const lv = G.up[tr.k],
      cap = tierCap(tr.k, tierOf(G.owned | 0)); // only what the best plane bought can carry
    if (lv >= cap) continue;
    const c = costOf(tr.k, lv);
    if (!best || c < best.cost)
      best = {
        label: tr.n + ' ' + (lv + 1),
        cost: c,
        kind: 'up',
        key: tr.k,
      };
  }
  if ((G.owned | 0) < SHOP_LAST) {
    const c = PCOST[(G.owned | 0) + 1];
    if (!best || c < best.cost)
      best = {
        label: PLANES[(G.owned | 0) + 1].name,
        cost: c,
        kind: 'plane',
      };
  }
  return best;
}
export function pauseGame(e) {
  openFlightMenu(e);
}
export function resume() {
  game.st = game.pausedFrom || 'fly';
  game.pausedFrom = null;
  show(null);
  hud();
  maybeGrabTip();
}
