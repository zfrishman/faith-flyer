// The painted layers behind and in front of a flight, and full-screen story paintings.
import { LEVELS } from '../data/levels.js';
import { overWater } from '../flight/floor.js';
import { game } from '../core/state.js';
import { H, W, X, vOff, vScale, worldH, worldW } from '../core/view.js';
import { GY } from '../data/constants.js';
import { AREAS } from '../data/collections.js';
import { IMG, graded, onArtReady, ready } from '../core/assets.js';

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
    else drawCover(im);
  }
  X.fillStyle = 'rgba(28,22,12,.12)';
  X.fillRect(0, 0, W, H);
  X.restore();
}

// The two copies a scrolling background is drawn from: the picture with its colour grade
// applied, and the same with a soft left edge so that repeats overlap without a seam.
function coverArt(im) {
  if (im._cover) return im._cover;
  const tone = graded(im);
  const soft = document.createElement('canvas');
  soft.width = im.width;
  soft.height = im.height;
  const g = soft.getContext('2d');
  g.drawImage(tone, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  const fade = im.width * 0.15;
  const gr = g.createLinearGradient(0, 0, fade, 0);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, fade, im.height);
  im._cover = { tone, soft };
  return im._cover;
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
  const { tone, soft } = coverArt(im);
  while (x < W + 2 && n < 12) {
    X.drawImage(n ? soft : tone, x, y, dw, dh);
    x += step;
    n++;
  }
}

/** One scene's painting filling the screen during a flight. It is drawn a little larger than
 *  the screen and drifts sideways as `t` goes from 0 to 1, so the view is never still. */
export function drawScenePainting(im, t, alpha) {
  if (!ready(im)) return;
  const sc = Math.max(W / im.width, H / im.height) * 1.16,
    dw = im.width * sc,
    dh = im.height * sc;
  X.globalAlpha = alpha;
  X.drawImage(coverArt(im).tone, -(dw - W) * Math.max(0, Math.min(1, t)), (H - dh) * 0.6, dw, dh);
  X.globalAlpha = 1;
}

/** Start-up step: build each background's drawing copies as soon as it has been decoded,
 *  rather than on the frame that first shows it. */
export function prepareBackdropArt() {
  const names = new Set();
  for (const L of LEVELS) {
    names.add(L.key);
    if (L.fall) names.add(L.fall);
    for (const sc of L.scenes || []) {
      names.add(sc.key);
      if (sc.fall) names.add(sc.fall);
    }
  }
  onArtReady((name, im) => {
    if (!names.has(name)) return;
    if (isEndingKey(name)) storyBlur(im);
    coverArt(im);
  });
}

// ---- Depth: things that slide past at different speeds, so the world seems to have distance.
// Each is painted once on a small canvas (see "Gradients on moving things" in ARCHITECTURE.md).

let cloudPic = null;
function cloudSprite() {
  if (cloudPic) return cloudPic;
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 128;
  const g = c.getContext('2d');
  const puff = (x, y, r) => {
    const gr = g.createRadialGradient(x, y - r * 0.2, r * 0.15, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.95)');
    gr.addColorStop(0.65, 'rgba(255,255,255,.7)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  puff(90, 78, 46);
  puff(150, 62, 58);
  puff(215, 76, 50);
  puff(262, 88, 34);
  puff(52, 90, 30);
  cloudPic = c;
  return c;
}

// Where the n-th of `count` things sits on screen for a layer moving at `speed`.
function slideX(n, count, gap, speed, sw) {
  const span = Math.max(sw + gap, count * gap);
  return ((((n * gap - game.cam * speed) % span) + span) % span) - gap * 0.6;
}

/** Start-up step: paint the depth pictures before any flight needs them. */
export function prepareDepthArt() {
  cloudSprite();
}

export function drawDepth() {
  const sw = worldW(),
    top = -vOff(),
    wh = worldH();
  const haze = X.createLinearGradient(0, top, 0, top + wh);
  haze.addColorStop(0, 'rgba(255,255,255,.1)');
  haze.addColorStop(0.45, 'rgba(255,236,200,.12)');
  haze.addColorStop(1, 'rgba(255,236,200,0)');
  X.fillStyle = haze;
  X.fillRect(-30, top, sw + 60, wh);
  const cloud = cloudSprite();
  // Far clouds: small, faint and slow. Near clouds: bigger and quicker.
  X.globalAlpha = 0.34;
  for (let i = 0; i < 5; i++) {
    const w = 210 + (i % 3) * 40;
    X.drawImage(
      cloud,
      slideX(i, 5, 430, 0.1, sw) - w / 2,
      top + wh * (0.06 + ((i * 7) % 5) * 0.045),
      w,
      w * 0.4,
    );
  }
  X.globalAlpha = 0.5;
  for (let i = 0; i < 4; i++) {
    const w = 380 + (i % 2) * 110;
    X.drawImage(
      cloud,
      slideX(i, 4, 760, 0.34, sw) - w / 2,
      top + wh * (0.12 + ((i * 3) % 4) * 0.085),
      w,
      w * 0.4,
    );
  }
  X.globalAlpha = 1;
}

export function drawForeground() {
  const sw = worldW();
  for (let i = 0; i < 9; i++) {
    const x = slideX(i, 9, 150, 1.2, sw);
    if (overWater(x + game.cam)) continue; // no grass grows on the flood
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
  // Wisps of mist close to the eye that rush past low down. They suit grass, sand and sea alike.
  const cloud = cloudSprite();
  X.globalAlpha = 0.3;
  for (let i = 0; i < 4; i++) {
    const w = 620 + (i % 2) * 200;
    X.drawImage(cloud, slideX(i, 4, 980, 1.8, sw) - w / 2, GY - 40 - (i % 2) * 26, w, w * 0.2);
  }
  X.globalAlpha = 1;
}

/** A landmark standing on the ground at the start of an area. */
export function drawMark(it, x) {
  const im = IMG[AREAS[it.area].mark];
  if (ready(im)) {
    const w = it.area === 2 ? 420 : 560,
      h = (w * im.height) / im.width;
    X.drawImage(im, x - w * 0.35, 750 - h + 10, w, h);
  }
}
