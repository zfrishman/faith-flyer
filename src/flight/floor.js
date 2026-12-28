// The floor of the world. It is the ground, except where a story has water (`water` on its
// level record: [from, to] in metres): there the flood lies over the ground, and the plane
// comes down on the water a little higher up.
import { game } from '../core/state.js';
import { GY, M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';

/** How far above the ground the calm surface of the water lies before the tide rises. */
export const SEA_UP = 100;
/** How far under the surface a plane with no power left sinks before its flight is over. */
const SEA_SINK = 36;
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

/** How much of the water is there at world position `wx`: 0 none, 1 all of it. */
export function seaLevel(wx) {
  const s = seaSpan();
  return s ? Math.min(smooth((wx - s[0]) / SEA_RISE), smooth((s[1] - wx) / SEA_RISE)) : 0;
}

/** How much higher than `SEA_UP` the tide has lifted the water at `wx` (a story's `tide`). */
export function tideUp(wx) {
  const t = LEVELS[game.cur] && LEVELS[game.cur].tide;
  return t ? t[2] * smooth((wx / M - t[0]) / (t[1] - t[0])) : 0;
}

/** The height of the calm surface of the water at `wx` (below the ground where there is none). */
export const surfaceY = (wx) => GY + 60 - (60 + SEA_UP + tideUp(wx)) * seaLevel(wx);

/** The height at which a flight ends at `wx`: the ground, or a little under the water. */
export const floorY = (wx) => GY - Math.max(0, SEA_UP + tideUp(wx) - SEA_SINK) * seaLevel(wx);

/** True if what is under world position `wx` is water. */
export const overWater = (wx) => seaLevel(wx) > 0.5;
