// Everything in the sky that hurts or pushes the plane, and the warnings that announce it.
import { game } from '../core/state.js';
import { H, X, flightTop, vOff, vScale, worldH } from '../core/view.js';
import { GY } from '../data/constants.js';
import { IMG, ready } from '../core/assets.js';
import { cycMode, stormMode } from '../flight/run.js';
import { THINGS, spotOf } from '../flight/things.js';
import { hazCol } from './treasure.js';

function softBlob(x, y, w, h) {
  X.save();
  X.fillStyle = 'rgba(20,30,20,.22)';
  X.beginPath();
  X.ellipse(x, y, w, h, 0, 0, 7);
  X.fill();
  X.restore();
}

export function drawSnake(it) {
  const x = it.x - game.cam,
    y = it.y;
  if (ready(IMG.hazSnake)) {
    const w = 128,
      h = (w * IMG.hazSnake.height) / IMG.hazSnake.width;
    X.save();
    X.translate(x, y);
    X.rotate(Math.sin(game.t * 0.22 + (it.phase || 0)) * 0.12);
    softBlob(0, h * 0.28, w * 0.32, 8);
    X.drawImage(IMG.hazSnake, -w * 0.45, -h * 0.45, w, h);
    X.restore();
    return;
  }
  const flap = Math.sin(game.t * 0.22);
  softBlob(x - 16, y + 24, 40, 9);
  for (let i = 7; i >= 0; i--) {
    const a = it.phase + game.t * 0.08 - i * 0.42,
      px = x - i * 13,
      py = y + Math.sin(a) * 12;
    const g = X.createRadialGradient(px - 4, py - 4, 2, px, py, 15);
    g.addColorStop(0, '#e4f6c4');
    g.addColorStop(0.5, '#6aaa48');
    g.addColorStop(1, '#2d6230');
    X.fillStyle = g;
    X.beginPath();
    X.ellipse(px, py, 14, 10, Math.sin(a) * 0.35, 0, 7);
    X.fill();
    X.strokeStyle = 'rgba(40,80,30,.35)';
    X.lineWidth = 1;
    X.beginPath();
    X.arc(px, py, 6, -0.4, 0.8);
    X.stroke();
  }
  X.fillStyle = 'rgba(210,236,170,.95)';
  X.beginPath();
  X.ellipse(x - 6, y - 18, 22, 8, -0.55 + flap * 0.5, 0, 7);
  X.fill();
  X.beginPath();
  X.ellipse(x + 18, y - 16, 22, 8, 0.6 - flap * 0.5, 0, 7);
  X.fill();
  const hg = X.createRadialGradient(x + 8, y - 6, 2, x + 16, y, 18);
  hg.addColorStop(0, '#f2ffd8');
  hg.addColorStop(1, '#4e8c38');
  X.fillStyle = hg;
  X.beginPath();
  X.ellipse(x + 16, y, 20, 14, 0.12, 0, 7);
  X.fill();
  X.fillStyle = '#fff';
  X.beginPath();
  X.arc(x + 22, y - 5, 5.2, 0, 7);
  X.fill();
  X.fillStyle = '#3a2414';
  X.beginPath();
  X.arc(x + 23, y - 5, 2.3, 0, 7);
  X.fill();
  X.strokeStyle = '#3d6b32';
  X.lineWidth = 2;
  X.beginPath();
  X.arc(x + 22, y + 4, 6, 0.2, 2.5);
  X.stroke();
}

export function drawStorm(it) {
  const x = it.x - game.cam,
    y = it.y,
    mode = stormMode(it);
  if (ready(IMG.hazStorm)) {
    const w = mode === 'bolt' ? 150 : 120,
      h = (w * IMG.hazStorm.height) / IMG.hazStorm.width;
    X.save();
    X.globalAlpha = mode === 'warn' ? (Math.sin(game.t * 0.9) > 0 ? 1 : 0.7) : 1;
    X.translate(x, y);
    X.rotate(Math.sin(game.t * 0.12) * 0.05);
    softBlob(0, h * 0.32, w * 0.3, 8);
    X.drawImage(IMG.hazStorm, -w / 2, -h * 0.42, w, h);
    X.restore();
  } else {
    const puff = mode === 'bolt' ? 1.65 : 1;
    softBlob(x, y + 36 * puff, 70 * puff, 12);
    X.fillStyle = mode === 'bolt' ? '#3d4d66' : '#7f98b4';
    [
      [0, 8, 48],
      [40, -10, 36],
      [-42, -4, 34],
    ].forEach(([dx, dy, r]) => {
      X.beginPath();
      X.arc(x + dx * puff, y + dy, r * puff, 0, 7);
      X.fill();
    });
  }
  if (mode === 'bolt') {
    X.save();
    X.strokeStyle = '#ffe14a';
    X.lineWidth = 18;
    X.lineJoin = 'round';
    X.lineCap = 'round';
    X.shadowColor = '#fff6c0';
    X.shadowBlur = 18;
    X.beginPath();
    X.moveTo(x, y + 20);
    let yy = y + 20;
    for (let i = 0; i < 8; i++) {
      yy += (it.boltLen || 160) / 8;
      X.lineTo(x + (i % 2 ? 24 : -24), yy);
    }
    X.stroke();
    X.restore();
  }
}

export function drawHeat(it) {
  const x = it.x - game.cam,
    top = GY - it.h;
  if (ready(IMG.hazHeat)) {
    const h = Math.max(140, it.h || 180),
      w = (h * IMG.hazHeat.width) / IMG.hazHeat.height;
    X.save();
    X.translate(x, GY - h * 0.45);
    X.rotate(Math.sin(game.t * 0.16 + (it.phase || 0)) * 0.08);
    X.drawImage(IMG.hazHeat, -w / 2, -h / 2, w, h);
    X.restore();
    return;
  }
  X.save();
  const sun = X.createRadialGradient(x, top + 10, 6, x, top + 10, 46);
  sun.addColorStop(0, 'rgba(255,250,210,.95)');
  sun.addColorStop(0.4, 'rgba(255,190,70,.7)');
  sun.addColorStop(1, 'rgba(255,160,40,0)');
  X.fillStyle = sun;
  X.beginPath();
  X.arc(x, top + 10, 46, 0, 7);
  X.fill();
  const g = X.createLinearGradient(x, GY, x, top);
  g.addColorStop(0, 'rgba(176,90,30,.72)');
  g.addColorStop(0.45, 'rgba(230,160,70,.5)');
  g.addColorStop(1, 'rgba(255,220,150,0)');
  X.fillStyle = g;
  X.beginPath();
  X.moveTo(x - 34, GY);
  for (let y = GY; y > top; y -= 14) X.lineTo(x + 28 + Math.sin(y * 0.05 + game.t * 0.2 + it.phase) * 18, y);
  X.lineTo(x, top - 10);
  for (let y = top; y < GY; y += 14)
    X.lineTo(x - 28 - Math.sin(y * 0.05 + game.t * 0.2 + it.phase + 2) * 18, y);
  X.closePath();
  X.fill();
  X.fillStyle = 'rgba(210,150,80,.8)';
  for (let i = 0; i < 6; i++) {
    const a = game.t * 0.16 + i * 1.1 + it.phase;
    X.beginPath();
    X.ellipse(x + Math.cos(a) * (18 + i * 6), top + 30 + i * 28, 9, 4, a, 0, 7);
    X.fill();
  }
  X.restore();
}

export function drawFlyer(it) {
  const x = it.x - game.cam,
    y = it.y;
  if (ready(IMG.hazHawk)) {
    const w = it.k === 'hawk' ? 118 : 100,
      h = (w * IMG.hazHawk.height) / IMG.hazHawk.width,
      flap = Math.sin(game.t * 0.28);
    X.save();
    X.translate(x, y);
    X.scale(1, 1 - Math.abs(flap) * 0.08);
    softBlob(0, h * 0.35, w * 0.3, 7);
    X.drawImage(IMG.hazHawk, -w * 0.45, -h * 0.45, w, h);
    X.restore();
    return;
  }
  const flap = Math.sin(game.t * 0.28),
    hawk = it.k === 'hawk';
  softBlob(x, y + 16, 28, 6);
  X.fillStyle = hawk ? '#c49a62' : '#d7e4ee';
  X.beginPath();
  X.moveTo(x - 6, y);
  X.lineTo(x - 34, y - 8 - flap * 14);
  X.lineTo(x - 8, y - 2);
  X.lineTo(x - 30, y + 10 + flap * 10);
  X.closePath();
  X.fill();
  X.strokeStyle = hawk ? '#6b3e1a' : '#3a4a5a';
  X.lineWidth = 1.5;
  X.stroke();
  const g = X.createRadialGradient(x + 6, y - 3, 2, x + 8, y, 12);
  g.addColorStop(0, hawk ? '#f0d2a0' : '#f7f4ee');
  g.addColorStop(1, hawk ? '#8a5a2a' : '#4a6a84');
  X.fillStyle = g;
  X.beginPath();
  X.ellipse(x + 8, y, 14, 8, 0.2, 0, 7);
  X.fill();
  X.fillStyle = '#3a2414';
  X.beginPath();
  X.arc(x + 16, y - 1, 1.6, 0, 7);
  X.fill();
}

export function vineAt(it, u) {
  const ang = it.ang || 0,
    y0 = it.y0 || flightTop(),
    len = it.len || 200,
    o = 1 - u;
  const x0 = it.x,
    x1 = it.x + Math.sin(ang) * len * 0.25,
    x2 = it.x + Math.sin(ang) * len * 0.9,
    y1 = y0 + len * 0.45,
    y2 = y0 + len;
  return {
    x: o * o * x0 + 2 * o * u * x1 + u * u * x2,
    y: o * o * y0 + 2 * o * u * y1 + u * u * y2,
  };
}

export function drawVine(it) {
  const a = vineAt(it, 0),
    b = vineAt(it, 0.5),
    c = vineAt(it, 1);
  if (ready(IMG.hazVine)) {
    const w = 90,
      h = (w * IMG.hazVine.height) / IMG.hazVine.width;
    X.save();
    X.translate(c.x - game.cam, c.y);
    X.rotate(Math.sin(game.t * 0.2) * 0.1);
    X.drawImage(IMG.hazVine, -w / 2, -h * 0.7, w, h);
    X.restore();
    return;
  }
  softBlob(c.x - game.cam, c.y + 12, 16, 5);
  X.strokeStyle = '#246b32';
  X.lineWidth = 11;
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(a.x - game.cam, a.y);
  X.quadraticCurveTo(b.x - game.cam, b.y, c.x - game.cam, c.y);
  X.stroke();
  X.strokeStyle = '#7ec87a';
  X.lineWidth = 3;
  X.stroke();
  X.fillStyle = '#3aaa4a';
  for (let i = 0; i < 4; i++) {
    const u = 0.3 + i * 0.18,
      p = vineAt(it, u);
    X.beginPath();
    X.ellipse(p.x - game.cam + (i % 2 ? 10 : -8), p.y, 9, 5, i * 0.4, 0, 7);
    X.fill();
  }
}

/** Half the height of a gust's column of wind. */
export const GUST_H = 250;

/**
 * A gust: a column of wind `it.w` either side of `x` and GUST_H above and below `it.y`.
 * Long streaks, rows of arrowheads and a stream of leaves (or sand) all rush the way it
 * blows, and the leaves spill out past its far end, so what it will do to the plane reads
 * before the plane arrives.
 */
// The wind is drawn calmly: it drifts rather than races, with few leaves, so a screen with
// wind on it is still restful to look at. Strength shows in the size and darkness of the
// arrows, not in how busy the column is.
// How each strength of wind is painted: a breeze is one thin lane of small arrows and a few
// leaves; a strong wind is three lanes; a gale is three lanes of doubled arrows, darker and
// much faster, in a thicker column with a storm of leaves.
const GUST_LOOK = [
  null,
  {
    lanes: [0],
    arrow: 0.72,
    twin: 0,
    march: 1.5,
    streaks: 2,
    leaves: 5,
    veil: 0.2,
    ink: '#3f7fb3',
    sandInk: '#94692f',
  },
  {
    lanes: [-1, 0, 1],
    arrow: 1,
    twin: 0,
    march: 2,
    streaks: 3,
    leaves: 8,
    veil: 0.28,
    ink: '#2c5f8a',
    sandInk: '#7a5320',
  },
  {
    lanes: [-1, 0, 1],
    arrow: 1.25,
    twin: 0,
    march: 2.6,
    streaks: 4,
    leaves: 12,
    veil: 0.36,
    ink: '#173a5c',
    sandInk: '#5c3c12',
  },
];

export function drawGust(x, it) {
  const dir = Math.sign(it.pow) || 1,
    L = GUST_LOOK[it.str || 2],
    w = it.w * 1.12,
    Hh = it.hh || GUST_H,
    ink = it.sand ? L.sandInk : L.ink,
    gap = 150,
    run = (game.t * L.march * dir) % gap;
  X.save();
  X.translate(x, it.y);
  // The column itself: a soft pale band, fading at top and bottom.
  const g = X.createLinearGradient(0, -Hh, 0, Hh);
  const tint = it.sand ? '226,190,130' : '255,255,255';
  g.addColorStop(0, `rgba(${tint},0)`);
  g.addColorStop(0.22, `rgba(${tint},${L.veil})`);
  g.addColorStop(0.78, `rgba(${tint},${L.veil})`);
  g.addColorStop(1, `rgba(${tint},0)`);
  X.fillStyle = g;
  X.beginPath();
  X.ellipse(0, 0, w, Hh * 1.05, 0, 0, 7);
  X.fill();
  X.lineCap = 'round';
  X.lineJoin = 'round';
  // Long streaks of wind, each a wavering line that slides along the column.
  for (let i = 0; i < L.streaks; i++) {
    const lx = ((i + 0.5) / L.streaks - 0.5) * w * 1.7,
      len = 150 + (i % 3) * 40,
      span = Hh * 2 + len,
      y = ((((i * 131 + game.t * L.march * 1.9 * dir) % span) + span) % span) - span / 2,
      a = Math.max(0, 1 - Math.abs(y) / (span / 2));
    X.globalAlpha = a * 0.9;
    X.strokeStyle = '#ffffff';
    X.lineWidth = 5 + (it.str || 2);
    X.beginPath();
    X.moveTo(lx, y - (len / 2) * dir);
    X.quadraticCurveTo(lx + 26 * (i % 2 ? 1 : -1), y, lx, y + (len / 2) * dir);
    X.stroke();
  }
  // Arrowheads marching up or down.
  const ah = 26 * L.arrow,
    aw = 44 * L.arrow;
  for (const lane of L.lanes) {
    const lx = lane * w * 0.5,
      reach = Hh * (lane ? 0.72 : 0.95);
    for (let i = -4; i <= 4; i++) {
      const y = i * gap + run + (lane ? gap / 2 : 0);
      if (Math.abs(y) > reach) continue;
      X.globalAlpha = Math.min(1, (1 - Math.abs(y) / reach) * 1.6);
      for (let t = 0; t <= L.twin; t++) {
        const yy = y - t * ah * 1.5 * dir;
        for (const [lw, c] of [
          [26 * L.arrow, ink],
          [15 * L.arrow, '#ffffff'],
        ]) {
          X.strokeStyle = c;
          X.lineWidth = lw;
          X.beginPath();
          X.moveTo(lx - aw, yy - ah * dir);
          X.lineTo(lx, yy + ah * dir);
          X.lineTo(lx + aw, yy - ah * dir);
          X.stroke();
        }
      }
    }
  }
  // A stream of leaves or grains: they enter at one end, tumble through, and are thrown
  // out well past the other.
  X.strokeStyle = it.sand ? '#7a5320' : '#143d1c';
  X.lineWidth = 3;
  const span = Hh * 2.9,
    rush = 0.0022 * L.march;
  for (let i = 0; i < L.leaves; i++) {
    const u = (((i * 0.137 + game.t * rush * (1 + (i % 4) * 0.18)) % 1) + 1) % 1, // 0 entering, 1 thrown clear
      y = (u - 0.42) * span * dir,
      fan = u > 0.7 ? (u - 0.7) * 3.3 : 0, // past the end they spread out
      lx = (((i * 67) % 200) / 100 - 1) * w * (0.75 + fan * 0.9) + Math.sin(game.t * 0.1 + i * 2.1) * 18,
      size = 1 + (i % 3) * 0.28;
    X.globalAlpha = Math.min(1, u * 6, (1 - u) * 3);
    X.fillStyle = it.sand
      ? i % 2
        ? '#d2b48c'
        : '#e8cf9c'
      : i % 3
        ? '#57b85a'
        : i % 2
          ? '#2f8a3c'
          : '#e6b33a';
    X.beginPath();
    X.ellipse(lx, y, 19 * size, 10 * size, game.t * 0.11 * (i % 2 ? 1 : -1) + i, 0, 7);
    X.fill();
    X.stroke();
  }
  X.restore();
}

export function drawBee(it) {
  const x = it.x - game.cam,
    y = it.y;
  if (ready(IMG.hazBee)) {
    const flap = Math.sin(game.t * 0.8);
    X.save();
    X.translate(x, y);
    X.scale(1, 1 - Math.abs(flap) * 0.12);
    softBlob(0, 28, 22, 6);
    X.drawImage(IMG.hazBee, -36, -36, 72, (72 * IMG.hazBee.height) / IMG.hazBee.width);
    X.restore();
    return;
  }
  for (let i = 0; i < 4; i++) {
    const a = game.t * 0.4 + i * 1.6,
      bx = x + Math.cos(a) * 18,
      by = y + Math.sin(a * 1.3) * 12,
      flap = Math.sin(game.t * 0.8 + i);
    X.fillStyle = 'rgba(255,255,255,.9)';
    X.beginPath();
    X.ellipse(bx - 8, by - 6 - flap * 2, 7, 3, -0.6, 0, 7);
    X.ellipse(bx + 8, by - 6 + flap * 2, 7, 3, 0.6, 0, 7);
    X.fill();
    const g = X.createRadialGradient(bx - 2, by - 2, 1, bx, by, 9);
    g.addColorStop(0, '#ffe98a');
    g.addColorStop(1, '#e0a020');
    X.fillStyle = g;
    X.beginPath();
    X.ellipse(bx, by, 9, 6, 0, 0, 7);
    X.fill();
    X.fillStyle = '#3a2414';
    X.fillRect(bx - 4, by - 4, 2.2, 8);
    X.fillRect(bx + 1.5, by - 4, 2.2, 8);
    X.fillStyle = '#5a3b16';
    X.beginPath();
    X.arc(bx + 7, by, 1.4, 0, 7);
    X.fill();
  }
}

export function drawThistle(it) {
  const x = it.x - game.cam,
    top = GY - it.h;
  softBlob(x, GY - 6, 14, 4);
  X.strokeStyle = '#1d5a28';
  X.lineWidth = 6;
  X.beginPath();
  X.moveTo(x, GY - 8);
  X.lineTo(x, top + 6);
  X.stroke();
  X.fillStyle = '#7dae5a';
  for (let i = 0; i < 3; i++) {
    X.beginPath();
    X.ellipse(x + (i - 1) * 8, top + 20 + i * 8, 8, 4, 0.4, 0, 7);
    X.fill();
  }
  const g = X.createRadialGradient(x - 2, top - 2, 2, x, top, 14);
  g.addColorStop(0, '#e6c0f0');
  g.addColorStop(1, '#6a3a8a');
  X.fillStyle = g;
  X.beginPath();
  X.arc(x, top, 12, 0, 7);
  X.fill();
  X.strokeStyle = '#3a2460';
  X.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 3.5 - Math.PI / 2;
    X.beginPath();
    X.moveTo(x, top);
    X.lineTo(x + Math.cos(a) * 18, top + Math.sin(a) * 18);
    X.stroke();
  }
}

export function drawDevil(it) {
  if (ready(IMG.hazHeat)) {
    drawHeat(it);
    return;
  }
  const x = it.x - game.cam,
    top = GY - it.h;
  softBlob(x, GY - 8, 28, 7);
  for (let i = 0; i < 5; i++) {
    const yy = top + 18 + i * ((GY - top - 20) / 5),
      spin = Math.sin(game.t * 0.22 + i + it.phase),
      rw = 10 + i * 8;
    const g = X.createRadialGradient(x - 6, yy, 2, x, yy, rw + 8);
    g.addColorStop(0, 'rgba(255,230,180,.85)');
    g.addColorStop(1, 'rgba(176,120,60,.15)');
    X.fillStyle = g;
    X.beginPath();
    X.ellipse(x + spin * 10, yy, rw, 7, spin * 0.4, 0, 7);
    X.fill();
    X.strokeStyle = 'rgba(140,90,40,.55)';
    X.lineWidth = 2;
    X.stroke();
  }
}

export function drawPillar(it) {
  const x = it.x - game.cam,
    top = GY - it.h;
  if (it.kind === 'palm' || it.kind === 'cypress') {
    X.strokeStyle = it.kind === 'palm' ? '#8a5a2a' : '#2a4a28';
    X.lineWidth = 10;
    X.beginPath();
    X.moveTo(x, GY - 16);
    X.lineTo(x, top + 30);
    X.stroke();
    X.fillStyle = it.kind === 'palm' ? '#2f8a3a' : '#1d3a22';
    for (let i = 0; i < 5; i++) {
      X.beginPath();
      X.ellipse(x + Math.cos(i) * 18, top + 10 + i * 6, 16, 28, 0, 0, 7);
      X.fill();
    }
  } else if (it.kind === 'roof') {
    X.fillStyle = '#c4843a';
    X.fillRect(x - 28, top, 56, GY - top - 16);
    X.fillStyle = '#8a3a2a';
    X.beginPath();
    X.moveTo(x - 36, top);
    X.lineTo(x, top - 22);
    X.lineTo(x + 36, top);
    X.fill();
  } else {
    X.fillStyle = it.kind === 'tower' ? '#d7c4a0' : '#e6d2a8';
    X.fillRect(x - 16, top, 32, GY - top - 16);
    X.fillStyle = '#f4e2b0';
    X.beginPath();
    X.moveTo(x - 22, top + 8);
    X.lineTo(x, top - 28);
    X.lineTo(x + 22, top + 8);
    X.fill();
  }
}

const burstSprites = {};
// Painted when the game starts, not on first use (see glowSprite in pickups.js).
addEventListener('load', () => [false, true].forEach(burstSprite));

function burstSprite(dust) {
  const key = dust ? 'dust' : 'spray';
  if (burstSprites[key]) return burstSprites[key];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,.9)');
  grad.addColorStop(0.5, dust ? 'rgba(210,170,110,.75)' : 'rgba(120,200,230,.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(64, 64, 64, 0, 7);
  g.fill();
  return (burstSprites[key] = c);
}

export function drawBurst(it) {
  const x = it.x - game.cam,
    y = it.y,
    mode = cycMode(it);
  if (mode === 'warn') {
    X.strokeStyle = 'rgba(255,230,150,.9)';
    X.lineWidth = 4;
    X.beginPath();
    X.arc(x, y, 18 + Math.sin(game.t * 0.4) * 8, 0, 7);
    X.stroke();
    X.fillStyle = 'rgba(180,220,255,.75)';
    for (let i = 0; i < 5; i++) {
      X.beginPath();
      X.arc(x + (i - 2) * 8, y - 8 - i * 7, 4, 0, 7);
      X.fill();
    }
  } else if (mode === 'hit') {
    // A ready-made picture, for the same reason as the pickup glow (see drawGoodGlow).
    X.save();
    X.translate(x, y);
    X.rotate(Math.sin(game.t * 0.2) * 0.3);
    X.drawImage(burstSprite(it.kind === 'dust'), -62, -40, 124, 80);
    X.restore();
  }
}

export function drawFall(it) {
  const x = it.x - game.cam,
    mode = cycMode(it);
  if (ready(IMG.hazRock) && mode !== 'calm') {
    const y = mode === 'hit' ? it.y0 : it.y0 - 70,
      w = 78,
      h = (w * IMG.hazRock.height) / IMG.hazRock.width;
    softBlob(x, it.y0 + 16, 24, 7);
    X.save();
    X.translate(x, y);
    X.rotate(game.t * 0.15);
    X.drawImage(IMG.hazRock, -w / 2, -h / 2, w, h);
    X.restore();
    return;
  }
  softBlob(x, it.y0 + 16, 24, 7);
  if (mode === 'warn') {
    X.strokeStyle = 'rgba(255,210,120,.85)';
    X.lineWidth = 3;
    X.beginPath();
    X.arc(x, it.y0, 26 + Math.sin(game.t * 0.5) * 4, 0, 7);
    X.stroke();
  }
  if (mode !== 'calm') {
    const y = mode === 'hit' ? it.y0 : it.y0 - 80,
      r = it.kind === 'boulder' ? 20 : 13;
    const g = X.createRadialGradient(x - 4, y - 4, 2, x, y, r);
    g.addColorStop(0, '#f0e6d4');
    g.addColorStop(1, it.kind === 'boulder' ? '#6a5a4a' : '#6b4423');
    X.fillStyle = g;
    X.beginPath();
    X.arc(x, y, r, 0, 7);
    X.fill();
    X.strokeStyle = 'rgba(40,24,10,.4)';
    X.stroke();
  }
}

export function drawCurl(it) {
  const x = it.x - game.cam,
    // The same rise and fall as the wave's touch test in flight/things.js.
    y = it.y + Math.sin(game.t * 0.08 + it.phase) * (it.amp || 12);
  if (ready(IMG.hazWave)) {
    const w = 120,
      h = (w * IMG.hazWave.height) / IMG.hazWave.width;
    X.save();
    X.translate(x, y);
    X.rotate(Math.sin(game.t * 0.15) * 0.08);
    softBlob(0, h * 0.3, w * 0.25, 7);
    X.drawImage(IMG.hazWave, -w / 2, -h / 2, w, h);
    X.restore();
    return;
  }
  softBlob(x, y + 18, 30, 7);
  const g = X.createLinearGradient(x - 30, y, x + 30, y);
  g.addColorStop(0, 'rgba(20,90,140,.2)');
  g.addColorStop(0.5, '#1a78b0');
  g.addColorStop(1, '#d7f4ff');
  X.strokeStyle = g;
  X.lineWidth = 16;
  X.lineCap = 'round';
  X.beginPath();
  X.arc(x, y, 36, 0.2 + Math.sin(game.t * 0.15) * 0.1, 2.7);
  X.stroke();
  X.strokeStyle = 'rgba(255,255,255,.7)';
  X.lineWidth = 4;
  X.stroke();
  X.fillStyle = 'rgba(255,255,255,.65)';
  for (let i = 0; i < 4; i++) {
    X.beginPath();
    X.arc(x + Math.cos(game.t * 0.2 + i) * 20, y + Math.sin(game.t * 0.2 + i) * 12, 3, 0, 7);
    X.fill();
  }
}

/**
 * The mark every hazard wears: a pale disc with a ring in the story's warning colour and a
 * small "!" on its shoulder, the same colour and sign as the warning at the screen's edge.
 * Things to collect glow gold; things to avoid wear this.
 */
export function drawDangerMark(x, y, r, front) {
  const px = 1 / vScale(),
    beat = 1 + Math.sin(game.t * 0.18 + x * 0.01) * 0.05,
    R = Math.max(r * 1.9, 30 * px) * beat;
  X.save();
  // The ring goes behind the hazard's picture and the "!" in front of it, so a large picture
  // can never hide the sign.
  if (front) dangerSign(x, y, R, px);
  else dangerRing(x, y, R, px);
  X.restore();
}

function dangerRing(x, y, R, px) {
  X.fillStyle = 'rgba(255,255,255,.5)';
  X.beginPath();
  X.arc(x, y, R, 0, 7);
  X.fill();
  X.strokeStyle = '#fff';
  X.lineWidth = Math.max(7, 7 * px);
  X.stroke();
  X.strokeStyle = hazCol();
  X.lineWidth = Math.max(4, 4 * px);
  X.stroke();
}

function dangerSign(x, y, R, px) {
  const br = Math.max(13, 13 * px),
    bx = x + R * 0.72,
    by = y - R * 0.72;
  X.fillStyle = hazCol();
  X.strokeStyle = '#fff';
  X.lineWidth = Math.max(2, 2 * px);
  X.beginPath();
  X.arc(bx, by, br, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = '#fff';
  X.font = 'bold ' + br * 1.5 + 'px Palatino,Georgia,serif';
  X.textAlign = 'center';
  X.textBaseline = 'middle';
  X.fillText('!', bx, by + br * 0.08);
}

export function drawEdgeWarns(sw) {
  if (game.st !== 'fly' || !game.P) return;
  const px = 1 / vScale(),
    lead = Math.max(280, (game.P.vx || 6) * 60),
    top = -vOff() + (H < 500 ? 64 : 108) * px,
    bot = -vOff() + worldH() - 36 * px;
  let n = 0;
  const ys = [];
  for (const it of game.things) {
    if (!(THINGS[it.k] && THINGS[it.k].bad) || THINGS[it.k].warn === false) continue;
    const sx = it.x - game.cam;
    if (sx < sw + 8 || sx > sw + lead) continue;
    const spot = spotOf(it);
    let y = Math.max(top, Math.min(bot, spot.y));
    if (ys.some((o) => Math.abs(o - y) < 40 * px)) continue;
    ys.push(y);
    const pw = 44 * px,
      ph = 32 * px,
      x = sw - pw - 12 * px;
    X.save();
    X.fillStyle = hazCol();
    X.strokeStyle = '#fff';
    X.lineWidth = 2.4 * px;
    X.beginPath();
    if (X.roundRect) X.roundRect(x, y - ph / 2, pw, ph, ph / 2);
    else X.rect(x, y - ph / 2, pw, ph);
    X.fill();
    X.stroke();
    X.fillStyle = '#fff';
    X.font = 'bold ' + 20 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.textBaseline = 'middle';
    X.fillText('!', x + pw / 2, y + px);
    X.textAlign = 'left';
    X.textBaseline = 'alphabetic';
    X.restore();
    if (++n >= 3) break;
  }
}

export function drawDebris(it, x) {
  X.fillStyle = '#6b4423';
  X.fillRect(x - 22, it.y, 44, 16);
  X.fillStyle = '#8a5a2a';
  X.fillRect(x - 18, it.y + 4, 36, 8);
}
