import { ARMOR_MAX, TANK_MAX, planeBase } from '../data/planes.js';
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

/**
 * How fast the whole game flies. Every plane's own number is scaled a little and then lifted
 * by the same amount, so the first planes are much quicker than their numbers say while the
 * fastest are barely changed: the game is lively from the first flight and never frantic.
 * Fuel burns faster by the same share, so a tank still carries each plane the same distance
 * and the tuning in metres (hazard gaps, lamps, how far a first flight gets) is unchanged;
 * only the time it takes is shorter. The Workshop still shows each plane's own number.
 */
export const PACE = { scale: 1.15, lift: 4.5 };

const ownSpeed = () => planeBase(fliesLike(G.fly)).speed + G.up.engine * 0.7;
/** How many times faster than its own number the plane in use flies. */
export const pace = () => PACE.scale + PACE.lift / ownSpeed();

export function speed() {
  return ownSpeed() * pace() * flightDiff().speed;
}

/** Fuel burned is multiplied by this. */
export const fuelUse = () => flightDiff().fuelUse * pace();

/**
 * How much of a gust's push reaches the plane. Later planes are heavier and better wings
 * hold a line, so both are carried less; the level of difficulty scales the wind itself.
 */
export const windGrip = () =>
  (flightDiff().wind || 1) / (1 + (G.up.wings || 0) * 0.07 + (fliesLike(G.fly) | 0) * 0.012);

/** What `n` blessings are worth on this flight's level. */
export const pay = (n) => Math.round(n * flightDiff().blessings);

export function collectR() {
  return 76 + G.up.magnet * 14;
}

/** How close the plane must pass to a fuel lamp to pick it up. Lamps are generous; the magnet helps more. */
export function fuelR() {
  return 128 + G.up.magnet * 10;
}

export function tankSize() {
  return planeBase(fliesLike(G.fly)).fuel + Math.min(TANK_MAX, G.up.fuel) * 40;
}

/**
 * Health is counted in bars: five on Steady and three on Brave (`bars` in data/difficulty.js),
 * on every plane. Each two levels of Armor add one.
 */
export function hpSize() {
  return (
    ((flightDiff() || chosenDifficulty()).bars || 5) + Math.floor(Math.min(ARMOR_MAX, G.up.armor || 0) / 2)
  );
}

/** The great hazards: a bump from one costs more than one bar (see `bigHit` in data/difficulty.js). */
const BIG_HAZARDS = ['tree', 'rear', 'storm'];

/** How many health bars a bump from hazard `kind` costs on this flight. */
export function hitBars(kind) {
  return BIG_HAZARDS.includes(kind) ? flightDiff().bigHit || 2 : 1;
}
