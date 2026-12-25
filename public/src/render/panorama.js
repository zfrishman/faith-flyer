import { game } from '../core/state.js';
import { H, W, X, worldW } from '../core/view.js';
import { LEVELS, panOf, sceneAt } from '../data/levels.js';
import { areaId } from '../flight/world.js';
import { wantPanorama } from '../core/assets.js';
import { drawBackdrop } from './backdrop.js';
import { finishX } from '../flight/finish.js';
import { paintStoryScene, storyMeters } from '../flight/story-levels.js';

const PAN_H = 540;

function panProgress() {
  const span = Math.max(1, finishX());
  return Math.max(0, Math.min(1, ((game.cam || 0) + worldW() * 0.4) / span));
}

function drawPanorama(id) {
  const tiles = LEVELS[id] && panOf(id);
  if (!tiles) return;
  const cols = LEVELS[id].sky;
  const g = X.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.55, cols[1]);
  g.addColorStop(1, cols[2]);
  X.fillStyle = g;
  X.fillRect(0, 0, W, H);
  // The strips are asked for when the flight starts (useLevelArt); this covers any other way in.
  if (!tiles[0].im) wantPanorama(id);
  const scale = H / PAN_H;
  let total = 0;
  tiles.forEach((t, i) => {
    total += i === tiles.length - 1 ? t.w : t.step;
  });
  const scroll = panProgress() * Math.max(0, total * scale - W);
  X.save();
  let srcX = 0;
  tiles.forEach((t) => {
    const left = srcX * scale - scroll,
      dw = t.w * scale;
    // t.pic is the strip with its colour grade already applied, made when it was decoded.
    if (t.pic && left < W + 2 && left + dw > -2) X.drawImage(t.pic, left, 0, dw + 1, H);
    srcX += t.step;
  });
  X.fillStyle = 'rgba(28,22,12,.1)';
  X.fillRect(0, 0, W, H);
  X.restore();
}

export function paintScene() {
  const flight =
    game.st === 'fly' || game.st === 'aim' || game.st === 'bump' || game.st === 'skid' || game.st === 'pause';
  if (flight && LEVELS[game.cur]) {
    drawPanorama(game.cur);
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
