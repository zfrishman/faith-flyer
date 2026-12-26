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
 * How fast the whole game flies, on every plane and every level of difficulty. Fuel burns
 * faster by the same amount, so a tank still carries the plane the same distance and the
 * tuning in metres (hazard gaps, lamps, how far a first flight gets) is unchanged; only the
 * time it takes is shorter. The Workshop still shows each plane's own number.
 */
export const PACE = 1.4;

export function speed() {
  return (planeBase(fliesLike(G.fly)).speed + G.up.engine * 0.7) * flightDiff().speed * PACE;
}

/** Fuel burned is multiplied by this. */
export const fuelUse = () => flightDiff().fuelUse * PACE;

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

export function hpSize() {
  return planeBase(fliesLike(G.fly)).hearts + Math.min(ARMOR_MAX, G.up.armor || 0) * 10;
}

export function hitFraction() {
  return Math.max(0.08, 0.23 - (G.up.armor || 0) * 0.025) * flightDiff().damage;
}
