// Things worth flying into: blessings, fuel, hearts, treasures.
import { game } from '../core/state.js';
import { X, vScale } from '../core/view.js';
import { GY } from '../data/constants.js';
import { itemById } from '../data/items.js';
import { IMG, ready } from '../core/assets.js';

export function drawCan(x, y) {
  const g = X.createRadialGradient(x, y, 4, x, y, 42);
  g.addColorStop(0, 'rgba(255,214,90,.9)');
  g.addColorStop(1, 'rgba(255,170,40,0)');
  X.fillStyle = g;
  X.beginPath();
  X.arc(x, y, 42, 0, 7);
  X.fill();
  X.fillStyle = '#f6e2a4';
  X.strokeStyle = '#c47a28';
  X.lineWidth = 3;
  X.beginPath();
  X.moveTo(x - 16, y - 6);
  X.lineTo(x - 18, y + 16);
  X.quadraticCurveTo(x, y + 32, x + 18, y + 16);
  X.lineTo(x + 16, y - 6);
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#f0b429';
  X.beginPath();
  X.ellipse(x, y + 8, 9, 11, 0, 0, 7);
  X.fill();
  X.fillStyle = '#e07a2f';
  X.fillRect(x - 14, y - 16, 28, 10);
  X.fillRect(x - 5, y - 24, 10, 10);
  X.fillStyle = '#fff3b0';
  X.beginPath();
  X.ellipse(x, y - 32, 6, 9, 0, 0, 7);
  X.fill();
  X.fillStyle = '#ff9a3c';
  X.beginPath();
  X.ellipse(x, y - 30, 3, 5, 0, 0, 7);
  X.fill();
}

export function heart(x, y, r) {
  X.fillStyle = '#e7a52e';
  X.strokeStyle = '#3a2410';
  X.lineWidth = Math.max(2.5, r * 0.22);
  X.beginPath();
  X.moveTo(x, y + r * 0.9);
  X.bezierCurveTo(x - r * 1.5, y + r * 0.1, x - r * 1.15, y - r * 1.15, x, y - r * 0.3);
  X.bezierCurveTo(x + r * 1.15, y - r * 1.15, x + r * 1.5, y + r * 0.1, x, y + r * 0.9);
  X.fill();
  X.stroke();
}

function drawArrow(x, y) {
  const bob = Math.sin(game.t * 0.14) * 10;
  X.fillStyle = '#fff6d2';
  X.strokeStyle = '#e09020';
  X.lineWidth = 3;
  X.beginPath();
  X.moveTo(x, y - 46 + bob);
  X.lineTo(x - 16, y - 72 + bob);
  X.lineTo(x + 16, y - 72 + bob);
  X.closePath();
  X.fill();
  X.stroke();
}

export function drawHeal(it) {
  const x = it.x - game.cam,
    y = it.y + Math.sin(game.t * 0.08 + it.x) * 6;
  const g = X.createRadialGradient(x, y, 4, x, y, 54);
  g.addColorStop(0, 'rgba(255,230,140,.9)');
  g.addColorStop(1, 'rgba(255,210,80,0)');
  X.fillStyle = g;
  X.beginPath();
  X.arc(x, y, 54, 0, 7);
  X.fill();
  if (it.kind === 'fruit') {
    X.fillStyle = '#f0a050';
    X.beginPath();
    X.arc(x, y + 4, 18, 0, 7);
    X.fill();
    X.fillStyle = '#7dae5a';
    X.beginPath();
    X.ellipse(x + 8, y - 16, 10, 5, 0.6, 0, 7);
    X.fill();
  } else if (it.kind === 'ring') {
    ['#e86b6b', '#f0c14a', '#7ec87a', '#6aa4e0', '#b48ad4'].forEach((c, i) => {
      X.strokeStyle = c;
      X.lineWidth = 5;
      X.beginPath();
      X.ellipse(x, y, 22 + i * 7, 12 + i * 4, 0, 0, 7);
      X.stroke();
    });
  } else {
    X.fillStyle = '#7eb6e0';
    X.strokeStyle = '#4d84a4';
    X.lineWidth = 3;
    X.beginPath();
    X.moveTo(x - 14, y - 8);
    X.lineTo(x - 16, y + 16);
    X.quadraticCurveTo(x, y + 28, x + 16, y + 16);
    X.lineTo(x + 14, y - 8);
    X.closePath();
    X.fill();
    X.stroke();
    X.fillStyle = '#d7f0ff';
    X.fillRect(x - 12, y - 16, 24, 10);
    X.fillStyle = '#fff';
    X.beginPath();
    X.ellipse(x - 4, y + 4, 4, 7, 0, 0, 7);
    X.fill();
  }
  drawArrow(x, y);
}

export function drawCol(x, it) {
  const meta = itemById(it.kind);
  if (meta) {
    meta.draw(X, x, it.y, it.tier === 'super' ? 1.9 : it.tier === 'rare' ? 1.5 : 1.2);
    return;
  }
  const y = it.y + Math.sin(game.t * 0.08 + x) * 6,
    k = it.kind;
  if (k === 'fig') {
    X.fillStyle = '#6a3a5a';
    X.strokeStyle = '#3a2030';
    X.lineWidth = 2;
    X.beginPath();
    X.ellipse(x, y, 8, 12, 0, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#3aaa4a';
    X.fillRect(x - 1, y - 16, 3, 6);
  } else if (k === 'grapes') {
    X.fillStyle = '#6a3a8a';
    [
      [0, 0],
      [7, 4],
      [-7, 4],
      [4, 10],
      [-3, 10],
      [1, 16],
    ].forEach(([dx, dy]) => {
      X.beginPath();
      X.arc(x + dx, y - 6 + dy, 5, 0, 7);
      X.fill();
    });
    X.strokeStyle = '#2f6b32';
    X.lineWidth = 2;
    X.beginPath();
    X.moveTo(x, y - 14);
    X.quadraticCurveTo(x + 8, y - 22, x + 14, y - 12);
    X.stroke();
  } else if (k === 'pom') {
    X.fillStyle = '#c43848';
    X.strokeStyle = '#6a2030';
    X.lineWidth = 2;
    X.beginPath();
    X.arc(x, y, 12, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#3aaa4a';
    X.beginPath();
    X.arc(x, y - 12, 4, 0, 7);
    X.fill();
  } else if (k === 'orange') {
    X.fillStyle = '#f08a28';
    X.strokeStyle = '#a85b12';
    X.lineWidth = 2;
    X.beginPath();
    X.arc(x, y, 12, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#3aaa4a';
    X.fillRect(x - 1, y - 16, 3, 6);
  } else if (k === 'berry') {
    X.fillStyle = '#c43868';
    [
      [-6, 0],
      [6, 0],
      [0, 7],
      [-3, -6],
      [4, -5],
    ].forEach(([dx, dy]) => {
      X.beginPath();
      X.arc(x + dx, y + dy, 4, 0, 7);
      X.fill();
    });
  } else if (k === 'leaf') {
    X.fillStyle = '#3aaa4a';
    X.beginPath();
    X.ellipse(x, y, 16, 8, -0.6, 0, 7);
    X.fill();
  } else if (k === 'fruit') {
    X.fillStyle = '#f08a28';
    X.beginPath();
    X.arc(x, y, 12, 0, 7);
    X.fill();
    X.fillStyle = '#3aaa4a';
    X.fillRect(x - 2, y - 16, 4, 8);
  } else if (k === 'pair') {
    X.fillStyle = '#f0c14a';
    X.beginPath();
    X.arc(x - 8, y, 10, 0, 7);
    X.arc(x + 8, y, 10, 0, 7);
    X.fill();
  } else if (k === 'wheat') {
    X.strokeStyle = '#e6b422';
    X.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      X.beginPath();
      X.moveTo(x + i * 4, y + 8);
      X.quadraticCurveTo(x + i * 6, y - 6, x + i * 3, y - 14);
      X.stroke();
    }
  } else if (k === 'coat') {
    ['#e24b40', '#f0c14a', '#3aaa4a', '#2f7ec4', '#7a4ec4'].forEach((c, i) => {
      X.fillStyle = c;
      X.fillRect(x - 12, y - 12 + i * 5, 24, 5);
    });
  } else if (k === 'shell') {
    X.fillStyle = '#f0a0c0';
    X.beginPath();
    X.arc(x, y, 12, Math.PI, 0);
    X.fill();
  } else if (k === 'horn') {
    X.strokeStyle = '#e6b422';
    X.lineWidth = 4;
    X.beginPath();
    X.arc(x, y, 12, 0.4, 2.4);
    X.stroke();
  } else if (k === 'note') {
    X.fillStyle = '#5a3b16';
    X.beginPath();
    X.arc(x - 4, y + 4, 5, 0, 7);
    X.fill();
    X.fillRect(x, y - 12, 3, 16);
  } else if (k === 'rock') {
    X.fillStyle = '#b7b0a4';
    X.beginPath();
    X.ellipse(x, y, 12, 8, 0, 0, 7);
    X.fill();
  } else if (k === 'sheep') {
    X.fillStyle = '#f7f4ee';
    X.beginPath();
    X.arc(x, y, 10, 0, 7);
    X.fill();
  } else if (k === 'crown') {
    X.fillStyle = '#f0c14a';
    X.beginPath();
    X.moveTo(x - 12, y + 6);
    X.lineTo(x - 12, y - 8);
    X.lineTo(x - 4, y);
    X.lineTo(x, y - 10);
    X.lineTo(x + 4, y);
    X.lineTo(x + 12, y - 8);
    X.lineTo(x + 12, y + 6);
    X.fill();
  } else if (k === 'paw') {
    X.fillStyle = '#c4843a';
    X.beginPath();
    X.arc(x, y + 2, 7, 0, 7);
    X.arc(x - 8, y - 6, 3, 0, 7);
    X.arc(x, y - 8, 3, 0, 7);
    X.arc(x + 8, y - 6, 3, 0, 7);
    X.fill();
  } else if (k === 'drop') {
    X.fillStyle = '#4aa0e0';
    X.beginPath();
    X.moveTo(x, y - 12);
    X.quadraticCurveTo(x + 10, y, x, y + 10);
    X.quadraticCurveTo(x - 10, y, x, y - 12);
    X.fill();
  } else if (k === 'fish') {
    X.fillStyle = '#f08a28';
    X.beginPath();
    X.ellipse(x, y, 12, 6, 0, 0, 7);
    X.fill();
  } else if (k === 'lantern') {
    X.fillStyle = '#f6e27a';
    X.fillRect(x - 6, y - 8, 12, 16);
    X.fillStyle = '#8a5a2a';
    X.fillRect(x - 2, y - 12, 4, 4);
  } else {
    X.fillStyle = '#ffe14a';
    X.beginPath();
    for (let i = 0; i < 10; i++) {
      const th = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 6 : 14;
      i
        ? X.lineTo(x + Math.cos(th) * r, y + Math.sin(th) * r)
        : X.moveTo(x + Math.cos(th) * r, y + Math.sin(th) * r);
    }
    X.closePath();
    X.fill();
  }
}

export function drawBanner(it) {
  const x = it.x - game.cam,
    ang = it.ang || 0;
  X.strokeStyle = '#8a5a2a';
  X.lineWidth = 5;
  X.beginPath();
  X.moveTo(x, GY - 20);
  X.lineTo(x, it.y);
  X.stroke();
  X.fillStyle = '#e24b40';
  X.beginPath();
  X.moveTo(x, it.y);
  X.lineTo(x + Math.cos(ang) * it.len, it.y + Math.sin(ang) * 16);
  X.lineTo(x, it.y + 22);
  X.fill();
}

const GLOW_PX = 128;
const glowSprites = {};
// Both are painted when the game starts. Painting one on first use would only move the
// freeze to the moment the first rare treasure comes near.
addEventListener('load', () => [false, true].forEach(glowSprite));

function glowSprite(rare) {
  const key = rare ? 'rare' : 'gold';
  if (glowSprites[key]) return glowSprites[key];
  const c = document.createElement('canvas');
  c.width = c.height = GLOW_PX * 2;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(GLOW_PX, GLOW_PX, GLOW_PX * (0.15 / 1.85), GLOW_PX, GLOW_PX, GLOW_PX);
  const stops = rare
    ? [
        [0, 'rgba(255,248,220,.98)'],
        [0.28, 'rgba(255,210,120,.92)'],
        [0.55, 'rgba(240,160,70,.8)'],
        [0.78, 'rgba(232,140,60,.55)'],
        [1, 'rgba(200,110,40,0)'],
      ]
    : [
        [0, 'rgba(255,236,110,.98)'],
        [0.32, 'rgba(255,176,24,.9)'],
        [0.68, 'rgba(255,140,16,.55)'],
        [1, 'rgba(200,90,0,0)'],
      ];
  for (const [at, col] of stops) grad.addColorStop(at, col);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(GLOW_PX, GLOW_PX, GLOW_PX, 0, 7);
  g.fill();
  return (glowSprites[key] = c);
}

export function drawGoodGlow(x, y, r, rare) {
  const px = 1 / vScale(),
    pulse = 0.72 + 0.28 * Math.sin(game.t * 0.14 + (x || 0) * 0.01);
  X.save();
  // A ready-made picture of the glow, not a gradient built every frame: a new kind of gradient
  // makes the browser build a graphics program the first time it is seen, which froze a flight
  // for 0.2 s when the first rare treasure appeared. It is also far cheaper per pickup.
  const R = r * 1.85;
  X.globalAlpha = 0.7 + 0.3 * pulse;
  X.drawImage(glowSprite(rare), x - R, y - R, 2 * R, 2 * R);
  X.globalAlpha = 1;
  X.strokeStyle = 'rgba(32,18,6,.92)';
  X.lineWidth = 2.4 * px;
  X.beginPath();
  X.arc(x, y, r * 0.92, 0, 7);
  X.stroke();
  X.strokeStyle = rare ? 'rgba(255,255,230,.98)' : 'rgba(255,220,70,.98)';
  X.lineWidth = (rare ? 3.2 : 2.2) * px;
  X.beginPath();
  X.arc(x, y, r * (1.08 + 0.1 * pulse), 0, 7);
  X.stroke();
  const n = rare ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = game.t * (rare ? 0.22 : 0.16) + (i * 6.28) / n;
    X.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(game.t * 0.25 + i));
    X.fillStyle = rare ? (i % 2 ? '#fff' : '#ffe14a') : '#fff6c0';
    X.beginPath();
    X.arc(
      x + Math.cos(a) * (r + 8 * px),
      y + Math.sin(a * 1.3) * (r * 0.65),
      rare ? 3.4 * px : 2.4 * px,
      0,
      7,
    );
    X.fill();
  }
  X.restore();
}

export function burstAt(x, y, n, gold) {
  if (!game.P.puffs) game.P.puffs = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      sp = gold ? 2.7 : 1.45;
    game.P.puffs.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 0.3,
      a: 1,
      spark: 1,
      c: gold ? (i % 2 ? '#fff' : '#ffe14a') : i % 2 ? '#fff6c0' : '#b7e38a',
    });
  }
}

/** An animal ('a') or a trophy ('t'): a picture, the trophy with a small heart behind it. */
export function drawTreasure(it, x) {
  const im = IMG[it.id];
  if (it.k === 't') heart(x, it.y, 8);
  if (ready(im)) {
    const w = it.k === 'a' ? 76 : 54,
      h = (w * im.height) / Math.max(1, im.width);
    X.drawImage(im, x - w / 2, it.y - h / 2, w, h);
  }
}

/** A column of rising air that lifts the plane. */
export function drawUpdraft(it, x) {
  X.fillStyle = 'rgba(255,255,255,.28)';
  X.beginPath();
  X.ellipse(x, it.y + ((game.t * 3) % 80) - 40, 26, 50, 0, 0, 7);
  X.fill();
}

export function drawRainbow(it, x) {
  X.lineWidth = 6;
  ['#e86b6b', '#f0c14a', '#7ec87a', '#6aa4e0'].forEach((col, i) => {
    X.strokeStyle = col;
    X.beginPath();
    X.arc(x, it.y + 30, 28 + i * 7, Math.PI, 0);
    X.stroke();
  });
}
