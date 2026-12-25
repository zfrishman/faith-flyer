import { game } from '../core/state.js';
import { H, W, X } from '../core/view.js';
import { IMG, ready } from '../core/assets.js';
import { viewBox } from '../minigames/mini.js';
import { drawSprite } from '../minigames/sling.js';

function liteMotion() {
  return Math.min(W, H) < 520;
}

export function drawAlive(im, im2, x, y, h, anchor, opt) {
  opt = opt || {};
  const tm = (game.MG && game.MG.t) || 0;
  const walking = !!opt.walk;
  const frame = ready(im) ? im : null;
  const bob =
    Math.sin(tm * (walking ? 7.5 : 2.2)) * (walking ? (liteMotion() ? 6 : 11) : liteMotion() ? 2 : 5);
  const tilt = (opt.tilt || 0) + Math.sin(tm * 1.5) * (walking ? 0.05 : 0.03);
  const oof = opt.oof ? 1 : 0;
  const sx = oof ? 1.12 : 1 + Math.sin(tm * 2.1) * 0.02;
  const sy = oof ? 0.86 : 1 / sx;
  X.save();
  X.translate(x, y + bob);
  X.rotate(tilt);
  X.scale(sx, sy);
  if (frame) drawSprite(frame, 0, 0, h, anchor);
  X.restore();
}

export function drawLion(x, y, h, L) {
  const tm = (game.MG && game.MG.t) || 0;
  const sleep = !!L.sleep;
  const walking = !sleep;
  const bob =
    Math.sin(tm * (walking ? 7.5 : 2.2)) * (walking ? (liteMotion() ? 6 : 11) : liteMotion() ? 2 : 5);
  const tilt = (sleep ? 0.12 : 0) + Math.sin(tm * 1.5) * (walking ? 0.05 : 0.03);
  const sx = sleep ? 1.08 : 1 + Math.sin(tm * 2.1) * 0.02;
  const sy = sleep ? 0.82 : 1 / sx;
  const lid = sleep ? 1 : Math.max(0, Math.min(1, ((L.calm || 0) - 0.35) / 0.65));
  X.save();
  X.translate(x, y + bob);
  if (sleep) X.rotate(0.18);
  X.rotate(tilt);
  X.scale(sx, sy);
  if (ready(IMG.lion)) drawSprite(IMG.lion, 0, 0, h, 'mid');
  if (lid > 0.08 && ready(IMG.lion)) {
    const eyes = [
      [-0.21 * h, -0.205 * h],
      [-0.047 * h, -0.185 * h],
    ];
    eyes.forEach(([ex, ey]) => {
      X.fillStyle = '#f0c56a';
      X.beginPath();
      X.ellipse(ex, ey, h * 0.046, h * 0.04 * lid, 0, 0, 7);
      X.fill();
      X.strokeStyle = '#5a3b16';
      X.lineWidth = Math.max(2, h * 0.016);
      X.lineCap = 'round';
      X.beginPath();
      X.arc(ex, ey + h * 0.004, h * 0.034, 0.25, Math.PI - 0.25);
      X.stroke();
    });
  }
  X.restore();
}

export function drawLife(mode) {
  const v = viewBox();
  const tm = (game.MG && game.MG.t) || 0;
  const n = liteMotion() ? 3 : 7;
  if (mode === 'night') {
    for (let i = 0; i < n + 4; i++) {
      const x = (i * 97) % v.w,
        y = v.top + 20 + ((i * 53) % (v.h * 0.45));
      X.fillStyle = 'rgba(255,246,210,' + (0.25 + 0.75 * Math.abs(Math.sin(tm * 3 + i))) + ')';
      X.beginPath();
      X.arc(x, y, 1.5 + (i % 3), 0, 7);
      X.fill();
    }
  } else if (mode !== 'under' && mode !== 'den') {
    for (let i = 0; i < n; i++) {
      const x = ((i * 160 + tm * 26) % (v.w + 90)) - 40,
        y = v.top + 30 + ((i * 41) % (v.h * 0.28));
      X.fillStyle = 'rgba(255,255,255,.5)';
      X.beginPath();
      X.ellipse(x, y, 16, 7, 0, 0, 7);
      X.ellipse(x + 10, y - 3, 11, 6, 0, 0, 7);
      X.fill();
    }
  }
  if (mode !== 'under') {
    const birds = liteMotion() ? 1 : 3;
    for (let i = 0; i < birds; i++) {
      const x = ((tm * 55 + i * 220) % (v.w + 80)) - 30,
        y = v.top + v.h * (0.12 + i * 0.06) + Math.sin(tm * 2 + i) * 10;
      X.strokeStyle = 'rgba(50,36,20,.75)';
      X.lineWidth = 2;
      const flap = Math.sin(tm * 8 + i) * 5;
      X.beginPath();
      X.moveTo(x - 10, y);
      X.quadraticCurveTo(x - 4, y - 8 - flap, x, y);
      X.quadraticCurveTo(x + 4, y - 8 - flap, x + 10, y);
      X.stroke();
    }
  }
  if (mode === 'sea' || mode === 'under') {
    X.strokeStyle = 'rgba(255,255,255,.5)';
    X.lineWidth = 3;
    X.beginPath();
    for (let x = 0; x <= v.w; x += 14) {
      const y = v.top + v.h * (mode === 'under' ? 0.78 : 0.58) + Math.sin(x * 0.03 + tm * 2.4) * 7;
      x ? X.lineTo(x, y) : X.moveTo(x, y);
    }
    X.stroke();
  }
  if (mode === 'den' || mode === 'pit') {
    for (let i = 0; i < n; i++) {
      const x = (i * 80 + tm * 14) % v.w,
        y = v.top + ((i * 60 + tm * 22) % v.h);
      X.fillStyle = 'rgba(255,220,160,.4)';
      X.beginPath();
      X.arc(x, y, 2, 0, 7);
      X.fill();
    }
  }
}
