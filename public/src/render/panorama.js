import { game } from '../core/state.js';
import { H, W, X, worldW } from '../core/view.js';
import { LEVELS, sceneAt } from '../data/levels.js';
import { areaId } from '../flight/world.js';
import { drawBackdrop } from './flight.js';
import { finishX } from '../flight/finish.js';
import { paintStoryScene, storyMeters } from '../flight/story-levels.js';

const PAN_H = 540;

export const PAN = [
  [
    {
      src: 'art/pan/eden-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/eden-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/eden-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/noah-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/noah-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/noah-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/abr-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/abr-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/abr-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/joseph-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/joseph-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/joseph-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/sea-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/sea-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/sea-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/jericho-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/jericho-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/jericho-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/david-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/david-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/david-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/daniel-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/daniel-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/daniel-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/jonah-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/jonah-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/jonah-2.webp',
      w: 564,
      step: 564,
    },
  ],
  [
    {
      src: 'art/pan/beth-0.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/beth-1.webp',
      w: 1024,
      step: 1008,
    },
    {
      src: 'art/pan/beth-2.webp',
      w: 564,
      step: 564,
    },
  ],
];

function panTouch(t) {
  if (!t.im) {
    t.im = new Image();
    t.im.decoding = 'async';
    t.im.src = t.src;
  }
}

function panProgress() {
  const span = Math.max(1, finishX());
  return Math.max(0, Math.min(1, ((game.cam || 0) + worldW() * 0.4) / span));
}

function drawPanorama(id) {
  const tiles = PAN[id];
  if (!tiles) return;
  const skies = [
    ['#1f78c4', '#49b0ea', '#7ec86a'],
    ['#1568b0', '#2f8ec8', '#0e8f98'],
    ['#1a2748', '#6a4e86', '#d4894a'],
    ['#49b0ea', '#f0c14a', '#e0a060'],
    ['#2f7ec4', '#7ec8ea', '#d7b07a'],
    ['#3aa0e8', '#cfe8f6', '#7dae5a'],
    ['#49b0ea', '#d7ee9a', '#5a9a4a'],
    ['#3a2a58', '#e09050', '#6a4030'],
    ['#1a4a78', '#3aa0c8', '#146090'],
    ['#0c1838', '#1c3058', '#243018'],
  ];
  const cols = skies[id] || skies[0];
  const g = X.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.55, cols[1]);
  g.addColorStop(1, cols[2]);
  X.fillStyle = g;
  X.fillRect(0, 0, W, H);
  tiles.forEach(panTouch);
  const scale = H / PAN_H;
  let total = 0;
  tiles.forEach((t, i) => {
    total += i === tiles.length - 1 ? t.w : t.step;
  });
  const scroll = panProgress() * Math.max(0, total * scale - W);
  X.save();
  X.filter = 'saturate(1.08) contrast(1.02)';
  let srcX = 0;
  tiles.forEach((t) => {
    const left = srcX * scale - scroll,
      dw = t.w * scale;
    if (t.im && t.im.complete && t.im.naturalWidth && left < W + 2 && left + dw > -2)
      X.drawImage(t.im, left, 0, dw + 1, H);
    srcX += t.step;
  });
  X.filter = 'none';
  X.fillStyle = 'rgba(28,22,12,.1)';
  X.fillRect(0, 0, W, H);
  X.restore();
}

export function paintScene() {
  const flight =
    game.st === 'fly' || game.st === 'aim' || game.st === 'bump' || game.st === 'skid' || game.st === 'pause';
  if (flight && PAN[game.cur]) {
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
// Main loop. One frame = frame(dt). An error inside a frame is recorded and the next
// frame still runs, so a single bad draw can never freeze the game for good.
