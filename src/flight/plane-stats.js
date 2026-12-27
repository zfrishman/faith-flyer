import { planeBase, tierCap } from '../data/planes.js';
import { G, chosenDifficulty, fliesLike } from '../core/save.js';
import { game } from '../core/state.js';

/**
 * The difficulty record (data/difficulty.js) of the flight in progress. Everything in a
 * flight that difficulty changes reads its multiplier from here.
 */
export const flightDiff = () => game.diff;

/** Called once as a flight starts: the flight keeps this level even if the choice changes. */
export function latchDifficulty() {
  game.diff = chosenDifficulty();
}

/** The plane in use, as the game flies it: a story plane flies like the best plane bought. */
export const flying = () => planeBase(fliesLike(G.fly));

/**
 * The level of part `k` at work on the plane in use: what has been bought, up to what a
 * plane of its tier can carry. Parts are kept when a lesser plane is flown; it just cannot
 * use all of them.
 */
export const part = (k) => Math.min(G.up[k] || 0, tierCap(k, flying().tier));

/**
 * How fast the game flies. Every plane cruises at the same speed: a plane's own number is
 * scaled and lifted, as it always was, but the number is now the same for all of them.
 */
export const PACE = { scale: 1.15, lift: 4.5 };
export const pace = () => PACE.scale + PACE.lift / flying().speed;

export function speed() {
  return flying().speed * pace();
}

/** Fuel burned is multiplied by this. */
export const fuelUse = () => pace();

/** How much of the game's rise and sink the plane in use has: its character, sharpened by Wings. */
const WING_TURN = 0.05;
export const climbShare = () => flying().climb * (1 + part('wings') * WING_TURN);
export const diveShare = () => flying().dive * (1 + part('wings') * WING_TURN);

/**
 * How much of a gust's push reaches the plane. Wings hold a line; the level of difficulty
 * scales the wind itself. A plane of the third tier or better is not pushed at all while it
 * boosts.
 */
export const windGrip = () =>
  game.P && game.P.boost > 0 && flying().tier >= 3 ? 0 : (flightDiff().wind || 1) / (1 + part('wings') * 0.1);

/** How many boosts the plane in use carries: none without an engine (tier 1), then one and one more a level. */
export const boostMax = () => (flying().tier >= 2 ? 1 + part('engine') : 0);

/** True while a boost carries a plane of the top tier, which then knocks small hazards aside. */
export const smashing = () => !!(game.P && game.P.boost > 0 && flying().tier >= 4);

/** What `n` blessings are worth on this flight's level. */
export const pay = (n) => Math.round(n * flightDiff().blessings);

export function collectR() {
  return 76 + part('magnet') * 14;
}

/** How close the plane must pass to a fuel lamp to pick it up. Lamps are generous; the magnet helps more. */
export function fuelR() {
  return 128 + part('magnet') * 10;
}

export function tankSize() {
  return flying().fuel + part('fuel') * 40;
}

/**
 * Health is counted in bars. A plane with no armor has two: one bump takes half, and a
 * serpent ends the flight. Each level of Armor adds one. The hard level takes one away.
 */
export const BARE_BARS = 2;
export function hpSize() {
  return Math.max(1, BARE_BARS + part('armor') - ((flightDiff() || chosenDifficulty()).barsLess || 0));
}

/** The great hazards: a bump from one costs more than one bar (see `bigHit` in data/difficulty.js). */
const BIG_HAZARDS = ['tree', 'rear', 'storm'];

/** How many health bars a bump from hazard `kind` costs on this flight. */
export function hitBars(kind) {
  return BIG_HAZARDS.includes(kind) ? flightDiff().bigHit || 2 : 1;
}
