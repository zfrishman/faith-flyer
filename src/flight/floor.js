// The floor of the world. It is the ground, except where a story has water (`water` on its
// level record: [from, to] in metres): there the flood lies over the ground, and the plane
// comes down on the water a little higher up.
import { game } from '../core/state.js';
import { GY, M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';

/** How far above the ground the calm surface of the water lies, and how far above it the plane comes down. */
export const SEA_UP = 100,
  SEA_FLOOR = 64;
/** Units over which the water rises where it begins, and sinks away where it ends. */
const SEA_RISE = 700;

const smooth = (u) => {
  u = Math.max(0, Math.min(1, u));
  return u * u * (3 - 2 * u);
};

/** World x where the water of the story being flown begins and ends, or null if it has none. */
export function seaSpan() {
  const w = LEVELS[game.cur] && LEVELS[game.cur].water;
  return w ? [w[0] * M - SEA_RISE * 0.45, w[1] * M + SEA_RISE * 0.45] : null;
}

/** How high the water stands at world position `wx`: 0 none, 1 full. */
export function seaLevel(wx) {
  const s = seaSpan();
  return s ? Math.min(smooth((wx - s[0]) / SEA_RISE), smooth((s[1] - wx) / SEA_RISE)) : 0;
}

/** The height at which the plane comes down at world position `wx`. */
export const floorY = (wx) => GY - SEA_FLOOR * seaLevel(wx);

/** True if what is under world position `wx` is water. */
export const overWater = (wx) => seaLevel(wx) > 0.5;
