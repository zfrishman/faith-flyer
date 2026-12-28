import { game } from '../core/state.js';
import { H, W, X } from '../core/view.js';
import { LEVELS, sceneAt } from '../data/levels.js';
import { areaId } from '../flight/world.js';
import { IMG, ready } from '../core/assets.js';
import { drawBackdrop, drawScenePainting } from './backdrop.js';
import { paintStoryScene, storyMeters } from '../flight/story-levels.js';

// How many metres before a scene ends the next one starts to appear.
const BLEND_M = 260;

// A flight's background: the current scene's painting, drifting slowly. Near the end of a
// scene the next painting dissolves in through a soft glow of light, so two pictures are
// never seen half-and-half for long.
function drawFlightScenes(id) {
  const L = LEVELS[id],
    cols = L.sky,
    m = storyMeters();
  const g = X.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.55, cols[1]);
  g.addColorStop(1, cols[2]);
  X.fillStyle = g;
  X.fillRect(0, 0, W, H);
  const info = sceneAt(id, m),
    s = info.s,
    next = info.next;
  // Each painting drifts from before its scene begins (while it dissolves in) to its end.
  const drift = (sc) => (m - (sc.m0 - BLEND_M)) / (sc.m1 - sc.m0 + BLEND_M);
  const pic = (sc) => (ready(IMG[sc.key]) ? IMG[sc.key] : IMG[sc.fall || L.fall || L.key]);
  let mix = next ? Math.max(0, Math.min(1, (m - (s.m1 - BLEND_M)) / BLEND_M)) : 0;
  mix = mix * mix * (3 - 2 * mix);
  X.save();
  drawScenePainting(pic(s), drift(s), 1);
  if (mix > 0.004) {
    drawScenePainting(pic(next), drift(next), mix);
    X.fillStyle = `rgba(255,246,222,${(0.42 * Math.sin(Math.PI * mix)).toFixed(3)})`;
    X.fillRect(0, 0, W, H);
  }
  X.fillStyle = 'rgba(28,22,12,.1)';
  X.fillRect(0, 0, W, H);
  X.restore();
}

export function paintScene() {
  const flight =
    game.st === 'fly' ||
    game.st === 'aim' ||
    game.st === 'bump' ||
    game.st === 'skid' ||
    game.st === 'pause' ||
    // (the landing is flown in front of the same painting as the flight, not a framed still)
    game.st === 'cut';
  if (flight && LEVELS[game.cur]) {
    drawFlightScenes(game.cur);
    return;
  }
  if (paintStoryScene()) return;
  const flying = flight || game.st === 'cut';
  if (flying && game.cur === 0 && LEVELS[0].scenes) {
    const info = sceneAt(0, storyMeters());
    drawBackdrop(0, info && info.fade ? 1 - info.fade : 1, info && info.s.key);
    if (info && info.next && info.fade > 0.01) drawBackdrop(0, info.fade, info.next.key);
    return;
  }
  const id =
    game.st === 'menu'
      ? 0
      : game.st === 'wave'
        ? 1
        : game.st === 'dart'
          ? 2
          : game.st === 'pit'
            ? 3
            : areaId();
  drawBackdrop(id, 1);
}
