import { ARMOR_MAX, TANK_MAX } from '../data/planes.js';
import { G } from '../core/save.js';

export function planeBase(i) {
  i = i | 0;
  if (i === 11)
    return {
      speed: 14.4,
      glide: 5.4,
      fuel: 176,
      hearts: 152,
    };
  if (i === 12)
    return {
      speed: 12.2,
      glide: 7.1,
      fuel: 230,
      hearts: 200,
    };
  if (i === 13)
    return {
      speed: 15.2,
      glide: 5.0,
      fuel: 188,
      hearts: 168,
    };
  if (i === 14)
    return {
      speed: 11.6,
      glide: 8.0,
      fuel: 260,
      hearts: 220,
    };
  if (i === 15)
    return {
      speed: 13.2,
      glide: 6.2,
      fuel: 210,
      hearts: 184,
    };
  if (i === 16)
    return {
      speed: 15.6,
      glide: 4.8,
      fuel: 200,
      hearts: 190,
    };
  if (i === 17)
    return {
      speed: 12.6,
      glide: 7.4,
      fuel: 240,
      hearts: 210,
    };
  if (i === 18)
    return {
      speed: 13.6,
      glide: 6.4,
      fuel: 250,
      hearts: 230,
    };
  return {
    speed: 6.1 + i * 0.55,
    glide: 9.8 - i * 0.22,
    fuel: 100 + i * 6,
    hearts: 100 + i * 4,
  };
}

export function speed() {
  return planeBase(G.fly).speed + G.up.engine * 0.7;
}

export function collectR() {
  return 76 + G.up.magnet * 14;
}

/** How close the plane must pass to a fuel lamp to pick it up. Lamps are generous; the magnet helps more. */
export function fuelR() {
  return 128 + G.up.magnet * 10;
}

export function tankSize() {
  return planeBase(G.fly).fuel + Math.min(TANK_MAX, G.up.fuel) * 40;
}

export function hpSize() {
  return planeBase(G.fly).hearts + Math.min(ARMOR_MAX, G.up.armor || 0) * 10;
}

export function hitFraction() {
  return Math.max(0.08, 0.23 - (G.up.armor || 0) * 0.025);
}
