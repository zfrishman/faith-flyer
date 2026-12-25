// The painted layers behind and in front of a flight, and full-screen story paintings.
import { LEVELS } from '../data/levels.js';
import { game } from '../core/state.js';
import { H, W, X, vOff, vScale, worldH, worldW } from '../core/view.js';
import { GY } from '../data/constants.js';
import { IMG, ready } from '../core/assets.js';

export function drawBackdrop(id, alpha, key) {
  const stageSky = {
    e1: ['#f8e7a0', '#f0c14a', '#9dce78'],
    e2: ['#7ec8f0', '#c5e68a', '#5aaa4a'],
    e3: ['#fff3b0', '#ffe08a', '#7dae5a'],
    e4: ['#e09050', '#f0a030', '#c4843a'],
  };
  const L = LEVELS[id] || LEVELS[0];
  const im = IMG[key || L.fall || L.key];
  const cols = (key && stageSky[key]) || L.sky;
  X.save();
  X.globalAlpha = alpha;
  const g = X.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.55, cols[1]);
  g.addColorStop(1, cols[2]);
  X.fillStyle = g;
  X.fillRect(0, 0, W, H);
  if (ready(im)) {
    if (isEndingKey(key)) drawStoryFit(im);
    else {
      X.filter = 'saturate(1.08) contrast(1.02)';
      drawCover(im);
      X.filter = 'none';
    }
  }
  X.fillStyle = 'rgba(28,22,12,.12)';
  X.fillRect(0, 0, W, H);
  X.restore();
}

function fadeEdge(im) {
  if (im._fade) return im._fade;
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  const fade = im.width * 0.15;
  const gr = g.createLinearGradient(0, 0, fade, 0);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, fade, im.height);
  im._fade = c;
  return c;
}

function isEndingKey(key) {
  return key === 'e4' || !!(key && /-4$/.test(key));
}

function storyBlur(im) {
  if (im._blur) return im._blur;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = Math.max(1, Math.round((48 * im.height) / im.width));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  im._blur = c;
  return c;
}

function drawStoryFit(im) {
  const b = storyBlur(im);
  const sc = Math.max(W / b.width, H / b.height) * 1.15;
  X.save();
  X.filter = 'blur(14px)';
  X.globalAlpha = 0.95;
  X.drawImage(b, (W - b.width * sc) / 2, (H - b.height * sc) / 2, b.width * sc, b.height * sc);
  X.filter = 'none';
  X.globalAlpha = 1;
  const sc2 = Math.min(W / im.width, H / im.height) * 0.96;
  const w2 = im.width * sc2,
    h2 = im.height * sc2;
  X.drawImage(im, (W - w2) / 2, (H - h2) / 2, w2, h2);
  X.restore();
}

function drawCover(im) {
  const sc = Math.max(W / im.width, H / im.height),
    dw = im.width * sc,
    dh = im.height * sc,
    y = H - dh,
    fade = dw * 0.15,
    step = Math.max(8, dw - fade);
  let shift = (game.cam * 0.18 * vScale()) % step;
  if (shift < 0) shift += step;
  let x = -shift,
    n = 0;
  const soft = fadeEdge(im);
  while (x < W + 2 && n < 12) {
    X.drawImage(n ? soft : im, x, y, dw, dh);
    x += step;
    n++;
  }
}

export function drawDepth() {
  const sw = worldW(),
    top = -vOff();
  const haze = X.createLinearGradient(0, top, 0, top + worldH());
  haze.addColorStop(0, 'rgba(255,255,255,.1)');
  haze.addColorStop(0.45, 'rgba(255,236,200,.12)');
  haze.addColorStop(1, 'rgba(255,236,200,0)');
  X.fillStyle = haze;
  X.fillRect(-30, top, sw + 60, worldH());
  X.fillStyle = 'rgba(255,255,255,.42)';
  for (let i = 0; i < 6; i++) {
    const x = ((((i * 260 - game.cam * 0.22) % (sw + 240)) + (sw + 240)) % (sw + 240)) - 50,
      y = top + 30 + (i % 3) * 36;
    X.beginPath();
    X.ellipse(x, y, 46, 14, 0, 0, 7);
    X.ellipse(x + 28, y + 4, 30, 12, 0, 0, 7);
    X.fill();
  }
}

export function drawForeground() {
  const sw = worldW();
  for (let i = 0; i < 9; i++) {
    const x = ((((i * 150 - game.cam * 1.2) % (sw + 200)) + (sw + 200)) % (sw + 200)) - 40;
    X.fillStyle = i % 2 ? '#3c8a42' : '#2d6a34';
    X.beginPath();
    X.ellipse(x, GY + 4, 34, 16, 0, 0, 7);
    X.fill();
    X.fillStyle = '#7dbe62';
    X.beginPath();
    X.ellipse(x - 6, GY - 16, 9, 18, -0.5, 0, 7);
    X.ellipse(x + 10, GY - 12, 8, 14, 0.4, 0, 7);
    X.fill();
  }
}
