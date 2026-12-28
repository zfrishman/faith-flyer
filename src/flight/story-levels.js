import { game } from '../core/state.js';
import { X, bandY, flightTop } from '../core/view.js';
import { GUST_W, GY, M } from '../data/constants.js';
import { LEVELS, levelM, sceneAt } from '../data/levels.js';
import { makeCol } from './collectibles.js';
import { flightDiff } from './plane-stats.js';
import { IMG, loadArt, ready } from '../core/assets.js';
import { LEVEL_SHAPE, metersOf } from './world.js';
import { drawBackdrop } from '../render/backdrop.js';
import { SHAPES, drawTreasure, hookInk } from '../render/treasure.js';
/** Builds each story level's treasure list and starts loading its scene paintings. */
function bootStory() {
  for (const L of LEVELS) {
    if (!L.treasures) continue;
    L.catalog = {
      need: 0,
      items: L.treasures.map((name, n) => {
        const shape = SHAPES[n % SHAPES.length];
        const tier = n >= 14 ? 'rare' : n >= 10 ? 'uncommon' : 'common';
        return {
          id: L.key + n,
          name,
          tier,
          w: [1, 1, 1, 1],
          text: name + " is part of God's story.",
          verse: L.verseLine + ' (' + L.verseRef + ')',
          draw: (g, x, y, s) => drawTreasure(g, x, y, s, shape),
        };
      }),
    };
    L.scenes.forEach((sc) => {
      IMG[sc.key] = loadArt('art/' + sc.key + '.webp');
    });
  }
}
function sceneKey(sc) {
  if (!sc) return '';
  const im = IMG[sc.key];
  if (ready(im)) return sc.key;
  return sc.fall || sc.key;
}
export function storyMeters() {
  if (game.st === 'cut') return levelM() - 30;
  return game.P ? metersOf(Math.max(0, game.P.x)) : 0;
}
export function paintStoryScene() {
  const flying =
    game.st === 'fly' ||
    game.st === 'aim' ||
    game.st === 'cut' ||
    game.st === 'bump' ||
    game.st === 'skid' ||
    game.st === 'pause';
  if (!flying || game.cur < 1 || !LEVELS[game.cur] || !LEVELS[game.cur].scenes) return false;
  const info = sceneAt(game.cur, storyMeters());
  if (!info) return false;
  drawBackdrop(game.cur, info.fade ? 1 - info.fade : 1, sceneKey(info.s));
  if (info.next && info.fade > 0.01) drawBackdrop(game.cur, info.fade, sceneKey(info.next));
  return true;
}
export function placeStoryHaz(id) {
  const L = LEVELS[id],
    span = GY - flightTop();
  L.scenes.forEach((sc, si) => {
    const kinds = sc.haz || ['gust'];
    // Nothing dangerous in the first 320 m: the player has only just let go of the sling.
    const a = sc.m0 + (si === 0 ? 320 : 150),
      b = Math.min(sc.m1 - 40, levelM() - 760);
    let m = a,
      step = 0;
    while (m < b) {
      const k = kinds[step % kinds.length];
      const x = m * M;
      if (k === 'storm') {
        const y = bandY(0.1);
        game.things.push({
          k: 'storm',
          x,
          y,
          phase: m * 0.01,
          period: 3.2,
          warn: 1,
          bolt: 0.42,
          boltLen: Math.max(90, bandY(0.62) - y),
        });
      } else if (k === 'gust')
        game.things.push({
          k: 'gust',
          x,
          y: bandY(0.38 + (m % 3) * 0.12),
          w: GUST_W[1 + (step % 3)],
          str: 1 + (step % 3),
          pow: m % 2 ? 1 : -1,
          sand: id > 1 ? 1 : 0, // Noah's wind is rain-grey; the desert stories blow sand
        });
      else if (k === 'deb')
        game.things.push({
          k: 'deb',
          x,
          y: bandY(0.86),
          y0: bandY(0.86),
        });
      else if (k === 'heat')
        game.things.push({
          k: 'heat',
          x,
          h: span * 0.36,
          phase: m * 0.02,
        });
      else if (k === 'hawk' || k === 'bird') {
        const y = bandY(0.28);
        game.things.push({
          k,
          x0: x,
          x,
          y0: y,
          y,
          phase: m * 0.03,
          amp: span * 0.08,
        });
      } else if (k === 'fall')
        game.things.push({
          k: 'fall',
          x,
          y0: bandY(0.34),
          phase: m * 0.02,
          period: 3.1,
          warn: 1,
          amp: span * 0.1,
        });
      else if (k === 'burst')
        game.things.push({
          k: 'burst',
          kind: 'spray',
          x,
          y: bandY(0.42),
          phase: m * 0.02,
          period: 3.3,
          warn: 1,
          hit: 0.45,
        });
      else if (k === 'curl')
        game.things.push({
          k: 'curl',
          x,
          y: bandY(0.55),
          phase: m * 0.02,
          amp: span * 0.08,
        });
      else if (k === 'flag')
        game.things.push({
          k: 'flag',
          x,
          y: bandY(0.36),
          phase: m * 0.04,
          len: span * 0.22,
        });
      else if (k === 'pillar')
        game.things.push({
          k: 'pillar',
          kind: 'obelisk',
          x,
          h: span * 0.42,
        });
      else if (k === 'vine')
        game.things.push({
          k: 'vine',
          x,
          y0: bandY(0.05),
          phase: m * 0.02,
          len: span * 0.32,
        });
      else
        game.things.push({
          k: 'gust',
          x,
          y: bandY(0.45),
          w: GUST_W[1 + (step % 3)],
          str: 1 + (step % 3),
          pow: 1,
        });
      m += Math.max(170, L.hazGap - si * 20) * LEVEL_SHAPE[si] * flightDiff().hazGap;
      step++;
    }
  });
}
export function placeStoryCols(id) {
  const L = LEVELS[id];
  if (!L || !L.catalog) return;
  let n = 0;
  L.catalog.items.forEach((it, i) => {
    const si = Math.min(3, (i / 4) | 0),
      sc = L.scenes[si];
    let m = sc.m0 + 180 + (i % 4) * 240;
    if (m > sc.m1 - 100) m = sc.m0 + 200 + (i % 3) * 160;
    game.things.push(makeCol(m * M, bandY(0.2 + (n++ % 3) * 0.24), it.id));
  });
  for (let k = 0; k < 4; k++) {
    const it = L.catalog.items[k];
    game.things.push(makeCol((700 + k * 900) * M, bandY(0.62), it.id));
  }
}
function drawShuriken(x, y, s, rot) {
  X.save();
  X.translate(x, y);
  X.rotate(rot);
  X.fillStyle = '#e4e7ee';
  X.strokeStyle = '#5c6570';
  X.lineWidth = 2;
  X.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? s * 0.32 : s;
    i ? X.lineTo(Math.cos(a) * r, Math.sin(a) * r) : X.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#9aa3b0';
  X.beginPath();
  X.arc(0, 0, s * 0.2, 0, 7);
  X.fill();
  X.strokeStyle = '#6a7380';
  X.stroke();
  X.restore();
}
export function drawNinjaTrail() {
  if (game.trail.length < 2 || game.st !== 'fly') return;
  X.save();
  game.trail.forEach((p, i) => {
    const spin = game.t * 0.45 + i * 0.9,
      back = 16 + (game.trail.length - i) * 14,
      s = 8 + (i / game.trail.length) * 18;
    drawShuriken(p.x - game.cam - back, p.y + Math.sin(spin) * 12, s, spin);
  });
  X.restore();
}
export function buildStoryLevels() {
  bootStory();
  hookInk();
}
