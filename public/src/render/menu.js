import { game } from '../core/state.js';
import { worldW } from '../core/view.js';
import { sparkle } from './pickups.js';

export function drawMenu() {
  game.cam = 0;
  if (!game.P)
    game.P = {
      x: 0,
      y: 400,
      ang: 0,
      fuel: 1,
      fuelMax: 1,
      vy: 0,
      vx: 4,
    };
  const sw = worldW();
  for (let i = 0; i < 4; i++) sparkle((i * 260 + 40) % sw, 160 + i * 70, 12);
}
