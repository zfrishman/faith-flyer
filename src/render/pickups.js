// Things worth flying into: blessings, fuel, healing gifts, treasures, the rainbow.
import { game } from '../core/state.js';
import { X, vOff, vScale, worldH, hudScale } from '../core/view.js';
import { GY } from '../data/constants.js';
import { itemById } from '../data/items.js';
import { IMG, ready } from '../core/assets.js';

// The lamp's green glow (the colour of the fuel bar) comes from drawGoodGlow.
export function drawCan(x, y) {
  // A white edge and a dark outline round the whole lamp, so it stands off any sky.
  X.lineJoin = 'round';
  for (const [lw, c] of [
    [11, '#ffffff'],
    [6, '#3d2208'],
  ]) {
    X.strokeStyle = c;
    X.lineWidth = lw;
    X.beginPath();
    X.moveTo(x - 16, y - 6);
    X.lineTo(x - 18, y + 16);
    X.quadraticCurveTo(x, y + 32, x + 18, y + 16);
    X.lineTo(x + 16, y - 6);
    X.closePath();
    X.stroke();
    X.strokeRect(x - 14, y - 16, 28, 10);
    X.strokeRect(x - 5, y - 24, 10, 10);
    X.beginPath();
    X.ellipse(x, y - 32, 6, 9, 0, 0, 7);
    X.stroke();
  }
  X.fillStyle = '#f6e2a4';
  X.beginPath();
  X.moveTo(x - 16, y - 6);
  X.lineTo(x - 18, y + 16);
  X.quadraticCurveTo(x, y + 32, x + 18, y + 16);
  X.lineTo(x + 16, y - 6);
  X.closePath();
  X.fill();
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

/**
 * A lamp in a bubble that blinks above the plane while the tank is low (level 1) or nearly
 * empty (level 2): the warning sits where the player is already looking.
 */
export function drawFuelCue(level) {
  if (!level || game.st !== 'fly' || game.P.fuel <= 0) return;
  // About 30 screen pixels across the middle on a tablet, and not lost on a phone.
  const beat = 0.5 + 0.5 * Math.sin(game.t * (level === 2 ? 0.34 : 0.17)),
    R = Math.min(60, 30 / vScale()),
    x = game.P.x - game.cam + 10,
    y = game.P.y - 70 - R - beat * 8;
  X.save();
  X.globalAlpha = 0.65 + 0.35 * beat;
  X.fillStyle = '#fffaf0';
  X.strokeStyle = level === 2 ? '#e2334a' : '#e07818';
  X.lineWidth = R * 0.2;
  X.beginPath();
  X.arc(x, y, R, 0, 7);
  X.fill();
  X.stroke();
  X.translate(x, y + R * 0.12);
  X.scale(R / 46, R / 46);
  drawCan(0, 0);
  X.restore();
}

function heartPath(g, x, y, r) {
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.5, y + r * 0.1, x - r * 1.15, y - r * 1.15, x, y - r * 0.3);
  g.bezierCurveTo(x + r * 1.15, y - r * 1.15, x + r * 1.5, y + r * 0.1, x, y + r * 0.9);
  g.closePath();
}

/** A four-pointed sparkle: the shape of a blessing, here and on every counter. */
function sparklePath(g, x, y, r) {
  const w = r * 0.16; // how far the waist is from the centre: smaller is spikier
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x + w, y - w, x + r, y);
  g.quadraticCurveTo(x + w, y + w, x, y + r);
  g.quadraticCurveTo(x - w, y + w, x - r, y);
  g.quadraticCurveTo(x - w, y - w, x, y - r);
  g.closePath();
}

/** A small plain gold sparkle, for decoration. */
export function sparkle(x, y, r) {
  X.fillStyle = '#ffc02e';
  X.strokeStyle = '#6a3508';
  X.lineJoin = 'round';
  X.lineWidth = Math.max(2, r * 0.18);
  sparklePath(X, x, y, r);
  X.stroke();
  X.fill();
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
  if (it.kind === 'fruit') {
    // A rosy fruit with a white edge and a dark outline: the health bar's colour, not the lamp's.
    for (const [grow, c] of [
      [6, '#ffffff'],
      [3, '#4a1420'],
      [0, '#ee5a6f'],
    ]) {
      X.fillStyle = c;
      X.beginPath();
      X.arc(x, y + 4, 18 + grow, 0, 7);
      X.fill();
      if (grow) {
        X.beginPath();
        X.ellipse(x + 8, y - 16, 10 + grow, 5 + grow, 0.6, 0, 7);
        X.fill();
      }
    }
    X.fillStyle = 'rgba(255,255,255,.55)';
    X.beginPath();
    X.ellipse(x - 7, y - 3, 4, 7, 0.5, 0, 7);
    X.fill();
    X.fillStyle = '#58b04a';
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
  // A red heart with a white cross, the same heart as the health bar's.
  const hx = x + 26,
    hy = y - 22;
  X.fillStyle = '#e2334a';
  X.strokeStyle = '#fff';
  X.lineWidth = 3;
  heartPath(X, hx, hy, 13);
  X.stroke();
  X.fill();
  X.fillStyle = '#fff';
  X.fillRect(hx - 2, hy - 7, 4, 13);
  X.fillRect(hx - 6.5, hy - 2.5, 13, 4);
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
  // The pennant: 60 tall at the pole, tapering to its tip, with a pale edge so it reads
  // against a wall or a crowd. flight/things.js tests for a touch against this same shape.
  X.fillStyle = '#e24b40';
  X.strokeStyle = '#fff3e0';
  X.lineWidth = 3;
  X.lineJoin = 'round';
  X.beginPath();
  X.moveTo(x, it.y);
  X.lineTo(x + Math.cos(ang) * it.len, it.y + 30 + Math.sin(ang) * 14);
  X.lineTo(x, it.y + 60);
  X.closePath();
  X.fill();
  X.stroke();
}

// --- Ready-made pictures -------------------------------------------------------------------
// Glows, rays, the blessing and the "+3" numbers are painted once into small canvases
// and drawn as pictures. A gradient built while flying makes the browser build a graphics
// program the first time it is seen, which froze a flight for 0.2 s when the first rare
// treasure appeared; a picture is also far cheaper per pickup.

const GLOW_PX = 128;
// One look per kind of good thing, so a child can tell them apart by colour alone:
//   gold  an ordinary treasure            rare  a rare one: white-violet, rays, sparkles
//   fuel  green, like the fuel bar        heal  rose, like the health bar
const LOOKS = {
  gold: {
    stops: [
      [0, 'rgba(255,244,190,.95)'],
      [0.4, 'rgba(255,214,110,.7)'],
      [0.75, 'rgba(255,180,60,.3)'],
      [1, 'rgba(230,150,30,0)'],
    ],
    ring: 'rgba(255,236,150,.98)',
    w: 2.2,
    sparks: 0,
  },
  rare: {
    stops: [
      [0, 'rgba(255,255,255,.98)'],
      [0.3, 'rgba(244,222,255,.94)'],
      [0.58, 'rgba(196,140,255,.8)'],
      [0.8, 'rgba(150,90,235,.5)'],
      [1, 'rgba(120,60,210,0)'],
    ],
    ring: 'rgba(255,255,255,.98)',
    w: 3.4,
    sparks: 6,
    rays: 'rare',
  },
  fuel: {
    bare: true,
    stops: [
      [0, 'rgba(236,255,200,.95)'],
      [0.4, 'rgba(150,230,110,.85)'],
      [0.75, 'rgba(70,180,80,.5)'],
      [1, 'rgba(40,150,60,0)'],
    ],
    ring: 'rgba(70,200,90,.98)',
    w: 3.4,
    sparks: 0,
  },
  heal: {
    bare: true,
    stops: [
      [0, 'rgba(255,240,240,.96)'],
      [0.4, 'rgba(255,170,185,.88)'],
      [0.75, 'rgba(235,90,115,.5)'],
      [1, 'rgba(220,60,90,0)'],
    ],
    ring: 'rgba(240,80,105,.98)',
    w: 3.4,
    sparks: 0,
  },
};
const RAY_COLOURS = {
  rare: ['rgba(255,255,255,.75)', 'rgba(200,150,255,.6)'],
  big: ['rgba(255,255,255,.8)', 'rgba(255,214,90,.7)'],
};
const HEART_PX = 96; // half the width of the blessing picture; the heart's own size in it is HEART_R
const HEART_R = 40;

const sprites = {};
// Everything is painted when the game starts. Painting on first use would only move the
// freeze to the moment the first rare treasure comes near.
addEventListener('load', () => {
  Object.keys(LOOKS).forEach(glowSprite);
  Object.keys(RAY_COLOURS).forEach(raySprite);
  heartSprite();
});

function blank(key, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  sprites[key] = c;
  return c.getContext('2d');
}

function glowSprite(look) {
  const key = 'glow-' + look;
  if (sprites[key]) return sprites[key];
  const g = blank(key, GLOW_PX * 2);
  const grad = g.createRadialGradient(GLOW_PX, GLOW_PX, GLOW_PX * 0.08, GLOW_PX, GLOW_PX, GLOW_PX);
  for (const [at, col] of LOOKS[look].stops) grad.addColorStop(at, col);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(GLOW_PX, GLOW_PX, GLOW_PX, 0, 7);
  g.fill();
  return sprites[key];
}

/** A burst of twelve rays, drawn slowly turning behind the things that matter most. */
function raySprite(kind) {
  const key = 'rays-' + kind;
  if (sprites[key]) return sprites[key];
  const g = blank(key, GLOW_PX * 2);
  g.translate(GLOW_PX, GLOW_PX);
  for (let i = 0; i < 12; i++) {
    const long = i % 2 === 0,
      r = GLOW_PX * (long ? 1 : 0.72);
    g.fillStyle = RAY_COLOURS[kind][i % 2];
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(-0.13) * r, Math.sin(-0.13) * r);
    g.lineTo(Math.cos(0.13) * r, Math.sin(0.13) * r);
    g.closePath();
    g.fill();
    g.rotate(Math.PI / 6);
  }
  return sprites[key];
}

/** The blessing: a fat gold sparkle with a little one beside it and a soft light behind. */
function heartSprite() {
  if (sprites.heart) return sprites.heart;
  const g = blank('heart', HEART_PX * 2),
    c = HEART_PX;
  const halo = g.createRadialGradient(c, c, HEART_R * 0.5, c, c, HEART_PX);
  halo.addColorStop(0, 'rgba(255,250,210,.85)');
  halo.addColorStop(0.55, 'rgba(255,226,130,.4)');
  halo.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, c * 2, c * 2);
  g.lineJoin = 'round';
  const fill = g.createLinearGradient(0, c - HEART_R, 0, c + HEART_R);
  fill.addColorStop(0, '#fff0a0');
  fill.addColorStop(0.5, '#ffc02e');
  fill.addColorStop(1, '#f08a12');
  const one = (x, y, r, thick) => {
    sparklePath(g, x, y, r);
    g.strokeStyle = '#fffbe6';
    g.lineWidth = thick * 1.9;
    g.stroke();
    g.strokeStyle = '#6a3508';
    g.lineWidth = thick;
    g.stroke();
    g.fillStyle = fill;
    g.fill();
  };
  one(c - 4, c + 4, HEART_R * 1.12, 8);
  one(c + HEART_R * 0.78, c - HEART_R * 0.74, HEART_R * 0.4, 5);
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.beginPath();
  g.ellipse(c - 4, c + 4, HEART_R * 0.13, HEART_R * 0.34, 0, 0, 7);
  g.fill();
  return sprites.heart;
}

function drawRays(kind, x, y, R) {
  X.save();
  X.translate(x, y);
  X.rotate(game.t * 0.012);
  X.drawImage(raySprite(kind), -R, -R, 2 * R, 2 * R);
  X.restore();
}

/** A blessing. A big one (the reward at the end of a formation) is larger and has rays. */
export function drawBlessing(it, x) {
  const r = it.big ? 42 : 30,
    R = (r * HEART_PX) / HEART_R;
  if (it.big) drawRays('big', x, it.y, R * 1.15);
  X.drawImage(heartSprite(), x - R, it.y - R, 2 * R, 2 * R);
}

/** The light behind something worth flying into. `look` is one of the LOOKS above. */
export function drawGoodGlow(x, y, r, look) {
  const L = LOOKS[look] || LOOKS.gold,
    px = 1 / vScale(),
    pulse = 0.72 + 0.28 * Math.sin(game.t * 0.14 + (x || 0) * 0.01);
  X.save();
  if (L.rays) drawRays(L.rays, x, y, r * 2.5);
  const R = r * 1.85;
  X.globalAlpha = 0.7 + 0.3 * pulse;
  X.drawImage(glowSprite(look in LOOKS ? look : 'gold'), x - R, y - R, 2 * R, 2 * R);
  X.globalAlpha = 1;
  // The lamp and the healing gift are shapes of their own and wear no ring.
  if (!L.bare) {
    X.strokeStyle = 'rgba(32,18,6,.85)';
    X.lineWidth = 2.4 * px;
    X.beginPath();
    X.arc(x, y, r * 0.92, 0, 7);
    X.stroke();
    X.strokeStyle = L.ring;
    X.lineWidth = L.w * px;
    X.beginPath();
    X.arc(x, y, r * (1.08 + 0.1 * pulse), 0, 7);
    X.stroke();
  }
  for (let i = 0; i < L.sparks; i++) {
    const a = game.t * 0.22 + (i * 6.28) / L.sparks;
    X.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(game.t * 0.25 + i));
    X.fillStyle = i % 2 ? '#fff' : '#e2c4ff';
    X.beginPath();
    X.arc(x + Math.cos(a) * (r + 8 * px), y + Math.sin(a * 1.3) * (r * 0.65), 3.4 * px, 0, 7);
    X.fill();
  }
  X.restore();
}

/** A number that floats up from a blessing just collected, so its worth is seen. */
export function plusAt(x, y, n) {
  if (!game.P.puffs) game.P.puffs = [];
  game.P.puffs.push({ x, y: y - 30, vx: 0, vy: -1.6, a: 1, txt: '+' + n });
}

/** Draws one floating number. `p` is a puff made by plusAt. */
export function drawPlus(p) {
  const key = 'plus' + p.txt;
  let c = sprites[key];
  if (!c) {
    // (wide enough for a few words, as in "Close! +2")
    const wide = Math.max(192, p.txt.length * 36),
      g = blank(key, wide);
    c = sprites[key];
    c.height = 80;
    g.font = 'bold 56px Palatino,Georgia,serif';
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.strokeStyle = '#5a2e08';
    g.lineWidth = 10;
    g.strokeText(p.txt, wide / 2, 60);
    g.fillStyle = '#fff1a0';
    g.fillText(p.txt, wide / 2, 60);
  }
  // 30 screen pixels tall on any device.
  const h = 30 / vScale(),
    w = (h * c.width) / c.height;
  X.globalAlpha = Math.max(0, Math.min(1, p.a * 2.5));
  X.drawImage(c, p.x - game.cam - w / 2, p.y - h / 2, w, h);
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

/** An animal ('a') or a trophy ('t'): its picture. */
export function drawTreasure(it, x) {
  const im = IMG[it.id];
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

const RAINBOW_BANDS = ['#e86b6b', '#f0a04a', '#f0c14a', '#7ec87a', '#6aa4e0'];

/** The rainbow: a wide arch of five bands with a cloud at each foot, and turning rays behind. */
export function drawRainbow(it, x) {
  const y = it.y + 26;
  drawRays('big', x, it.y, 120);
  X.lineWidth = 10;
  RAINBOW_BANDS.forEach((col, i) => {
    X.strokeStyle = col;
    X.beginPath();
    X.arc(x, y, 62 - i * 9.5, Math.PI, 0);
    X.stroke();
  });
  X.fillStyle = '#fff';
  X.strokeStyle = 'rgba(90,110,150,.55)';
  X.lineWidth = 2;
  for (const sx of [-1, 1]) {
    X.beginPath();
    X.arc(x + sx * 42, y + 2, 15, 0, 7);
    X.arc(x + sx * 60, y + 6, 12, 0, 7);
    X.arc(x + sx * 26, y + 6, 11, 0, 7);
    X.stroke();
    X.fill();
  }
}

// ---- the star, and the two later power-ups ----

function starPath(x, y, r) {
  X.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.46 : r;
    i
      ? X.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
      : X.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  X.closePath();
}

/** A five-point star in the story's one star colour, with a dark edge so it reads on any sky. */
function paintStar(x, y, r, dim) {
  starPath(x, y, r);
  X.fillStyle = dim ? 'rgba(255,255,255,.5)' : '#ffd23c';
  X.strokeStyle = dim ? 'rgba(90,70,30,.6)' : '#8a5a08';
  X.lineWidth = Math.max(2, r * 0.12);
  X.lineJoin = 'round';
  X.stroke();
  X.fill();
  if (dim) return;
  starPath(x - r * 0.08, y - r * 0.1, r * 0.5);
  X.fillStyle = 'rgba(255,250,210,.75)';
  X.fill();
}

// The star always sits on a dark blue badge with a white rim. Nothing else in the sky is
// that colour, so a gold star among gold blessings still reads at once as "the star".
function starBadge(x, y, r) {
  X.fillStyle = '#26358f';
  X.strokeStyle = '#fff';
  X.lineWidth = Math.max(2, r * 0.1);
  X.beginPath();
  X.arc(x, y, r, 0, 7);
  X.fill();
  X.stroke();
}

/** The star of a story: on its blue badge, beating, with rays and a ring spreading out. */
export function drawStarGift(it, x) {
  const y = it.y + Math.sin(game.t * 0.07) * 6,
    beat = 1 + Math.sin(game.t * 0.16) * 0.07,
    k = (((game.t * 0.014) % 1) + 1) % 1;
  drawRays('big', x, y, 165);
  X.save();
  X.globalAlpha = (1 - k) * 0.8;
  X.strokeStyle = '#fff';
  X.lineWidth = 5;
  X.beginPath();
  X.arc(x, y, 78 + k * 70, 0, 7);
  X.stroke();
  X.restore();
  starBadge(x, y, 76 * beat);
  paintStar(x, y, 56 * beat);
}

/** The star riding above the plane while it is being carried home. */
export function drawCarriedStar() {
  if (game.star !== 1 || !game.P || game.trioAt) return;
  const x = game.P.x - game.cam - 6,
    y = game.P.y - 82 + Math.sin(game.t * 0.12) * 4;
  starBadge(x, y, 27);
  paintStar(x, y, 19);
}

// How far ahead of the screen's right edge the pointer starts to show, in pixels.
const STAR_POINTER_AHEAD = 2600;

/**
 * "The star is coming, at this height": the badge at the right-hand edge, nudging forward,
 * from a few seconds before the star flies into view until it does.
 */
export function drawStarPointer(sw) {
  if (game.star !== 0 || game.st !== 'fly') return;
  const it = game.things.find((q) => (q.k === 'star' || q.k === 'gem') && !q.got && q.x > game.P.x);
  if (!it) return;
  const ahead = it.x - game.cam - sw;
  if (ahead < 60 || ahead > STAR_POINTER_AHEAD) return;
  const x = sw - 92 + Math.sin(game.t * 0.2) * 7,
    y = it.y;
  X.save();
  if (it.k === 'gem') paintChest(x - 4, y, 30);
  else {
    starBadge(x, y, 34);
    paintStar(x - 4, y, 21);
  }
  X.fillStyle = '#fff';
  X.strokeStyle = '#26358f';
  X.lineWidth = 3;
  X.lineJoin = 'round';
  X.beginPath();
  X.moveTo(x + 40, y - 15);
  X.lineTo(x + 58, y);
  X.lineTo(x + 40, y + 15);
  X.closePath();
  X.stroke();
  X.fill();
  X.restore();
}

// ---- the rainbow boost round the plane ----

/**
 * Behind the plane while a rainbow carries it: streaks of wind across the whole sky, a warm
 * glow, and a five-coloured ribbon streaming back. All of it fades over the last half second.
 */
export function drawBoostBehind(sw) {
  const P = game.P;
  if (!P || !(P.boost > 0)) return;
  const a = Math.min(1, P.boost / 0.5),
    x = P.x - game.cam,
    y = P.y,
    top = -vOff(),
    h = worldH();
  X.save();
  X.lineCap = 'round';
  X.strokeStyle = '#fff';
  for (let i = 0; i < 16; i++) {
    const lx = sw + 260 - ((((i * 211 + game.t * (30 + (i % 4) * 7)) % (sw + 520)) + sw + 520) % (sw + 520)),
      ly = top + ((i * 97 + 40) % h),
      len = 110 + (i % 5) * 34;
    X.globalAlpha = a * (0.45 + (i % 3) * 0.18);
    X.lineWidth = 4 + (i % 3) * 2;
    X.beginPath();
    X.moveTo(lx, ly);
    X.lineTo(lx + len, ly);
    X.stroke();
  }
  X.globalAlpha = a * (0.85 + 0.15 * Math.sin(game.t * 0.3));
  const glow = X.createRadialGradient(x, y, 10, x, y, 150);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.55, 'rgba(255,255,255,.6)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  X.fillStyle = glow;
  X.beginPath();
  X.ellipse(x, y, 190, 120, 0, 0, 7);
  X.fill();
  const L = 520;
  X.lineWidth = 17;
  RAINBOW_BANDS.forEach((col, i) => {
    const off = (i - 2) * 15,
      g = X.createLinearGradient(x - 20, 0, x - 20 - L, 0);
    g.addColorStop(0, col);
    g.addColorStop(0.6, col + 'cc');
    g.addColorStop(1, col + '00');
    X.strokeStyle = g;
    X.globalAlpha = a;
    X.beginPath();
    X.moveTo(x - 20, y + off);
    for (let s = 1; s <= 8; s++) {
      const u = s / 8;
      X.lineTo(x - 20 - u * L, y + off * (1 + u * 0.8) + Math.sin(game.t * 0.22 - u * 5) * 22 * u);
    }
    X.stroke();
  });
  X.restore();
}

/** In front of the plane while the boost lasts: two white bow waves curving off the nose. */
export function drawBoostFront() {
  const P = game.P;
  if (!P || !(P.boost > 0)) return;
  const a = Math.min(1, P.boost / 0.5),
    x = P.x - game.cam,
    y = P.y;
  X.save();
  X.lineCap = 'round';
  X.strokeStyle = '#fff';
  for (let i = 0; i < 2; i++) {
    const k = (((game.t * 0.05 + i * 0.5) % 1) + 1) % 1;
    X.globalAlpha = a * (1 - k) * 0.85;
    X.lineWidth = 7 - k * 3;
    X.beginPath();
    X.arc(x + 30 - k * 80, y, 92 + k * 30, -0.8, 0.8);
    X.stroke();
  }
  X.restore();
}

/** The shield power-up: a blue bubble with a shield in it. */
export function drawShieldGift(it, x) {
  const y = it.y + Math.sin(game.t * 0.08 + 1) * 5;
  drawRays('big', x, y, 100);
  X.fillStyle = 'rgba(120,190,255,.45)';
  X.strokeStyle = '#2f7ec4';
  X.lineWidth = 4;
  X.beginPath();
  X.arc(x, y, 46, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = '#2f7ec4';
  X.strokeStyle = '#fff';
  X.lineWidth = 3;
  X.beginPath();
  X.moveTo(x, y - 28);
  X.lineTo(x + 24, y - 18);
  X.quadraticCurveTo(x + 24, y + 14, x, y + 30);
  X.quadraticCurveTo(x - 24, y + 14, x - 24, y - 18);
  X.closePath();
  X.fill();
  X.stroke();
}

/** The bubble round the plane while the shield lasts; it blinks as it runs out. */
export function drawShieldBubble() {
  const P = game.P;
  if (!P || !(P.shield > 0)) return;
  if (P.shield < 3 && (game.t | 0) % 14 < 5) return;
  const x = P.x - game.cam,
    y = P.y;
  X.save();
  X.fillStyle = 'rgba(120,190,255,.2)';
  X.strokeStyle = 'rgba(60,140,220,.9)';
  X.lineWidth = 4;
  X.beginPath();
  X.ellipse(x, y, 104, 70, 0, 0, 7);
  X.fill();
  X.stroke();
  X.strokeStyle = 'rgba(255,255,255,.8)';
  X.lineWidth = 3;
  X.beginPath();
  X.ellipse(x, y, 92, 58, 0, Math.PI * 1.1, Math.PI * 1.45);
  X.stroke();
  X.restore();
}

/** The magnet power-up: a red horseshoe magnet with silver tips. */
export function drawMagnetGift(it, x) {
  const y = it.y + Math.sin(game.t * 0.08 + 2) * 5;
  drawRays('big', x, y, 100);
  X.save();
  X.translate(x, y);
  X.rotate(-0.5);
  X.lineCap = 'butt';
  X.strokeStyle = '#7a1414';
  X.lineWidth = 26;
  X.beginPath();
  X.moveTo(-24, 30);
  X.lineTo(-24, -4);
  X.arc(0, -4, 24, Math.PI, 0);
  X.lineTo(24, 30);
  X.stroke();
  X.strokeStyle = '#e2334a';
  X.lineWidth = 19;
  X.stroke();
  X.fillStyle = '#e8ecf2';
  X.strokeStyle = '#5c6570';
  X.lineWidth = 2.5;
  for (const sx of [-1, 1]) {
    X.beginPath();
    X.rect(sx * 24 - 11.5, 18, 23, 14);
    X.fill();
    X.stroke();
  }
  X.restore();
}

/** A ring pulsing out from the plane while the magnet lasts. */
export function drawMagnetRing() {
  const P = game.P;
  if (!P || !(P.mag > 0)) return;
  const k = (((game.t * 0.02) % 1) + 1) % 1;
  X.save();
  X.globalAlpha = (1 - k) * 0.5;
  X.strokeStyle = '#e2334a';
  X.lineWidth = 4;
  X.beginPath();
  X.arc(P.x - game.cam, P.y, 60 + k * 230, 0, 7);
  X.stroke();
  X.restore();
}

// ---- the three treasure chests of a story ----

/** One chest, `r` half as wide: violet with gold bands, unlike anything else in the sky. `dim` for an empty slot. */
export function paintChest(x, y, r, dim) {
  const w = r,
    h = r * 0.78;
  X.save();
  X.translate(x, y);
  X.lineJoin = 'round';
  const shape = () => {
    X.beginPath();
    X.moveTo(-w, h);
    X.lineTo(-w, -h * 0.35);
    X.quadraticCurveTo(-w, -h, 0, -h);
    X.quadraticCurveTo(w, -h, w, -h * 0.35);
    X.lineTo(w, h);
    X.closePath();
  };
  if (dim) {
    shape();
    X.fillStyle = 'rgba(255,255,255,.4)';
    X.strokeStyle = 'rgba(40,24,70,.7)';
    X.lineWidth = Math.max(2, r * 0.12);
    X.fill();
    X.stroke();
    X.restore();
    return;
  }
  shape();
  X.strokeStyle = '#fff';
  X.lineWidth = r * 0.34;
  X.stroke();
  X.strokeStyle = '#2a1650';
  X.lineWidth = r * 0.18;
  X.stroke();
  const g = X.createLinearGradient(0, -h, 0, h);
  g.addColorStop(0, '#a274f0');
  g.addColorStop(1, '#5b2fb8');
  X.fillStyle = g;
  X.fill();
  // gold bands and the lock
  X.fillStyle = '#ffd23c';
  X.fillRect(-w, -h * 0.12, w * 2, h * 0.24);
  X.fillRect(-w * 0.62, -h * 0.9, w * 0.2, h * 1.9);
  X.fillRect(w * 0.42, -h * 0.9, w * 0.2, h * 1.9);
  X.strokeStyle = '#2a1650';
  X.lineWidth = r * 0.08;
  X.beginPath();
  X.arc(0, h * 0.1, r * 0.2, 0, 7);
  X.fill();
  X.stroke();
  X.restore();
}

/** A treasure chest in the sky: big, beating, with rays. Three in a story; all three win a star. */
export function drawChestGift(it, x) {
  const y = it.y + Math.sin(game.t * 0.07 + it.x) * 6,
    beat = 1 + Math.sin(game.t * 0.16) * 0.06;
  drawRays('big', x, y, 150);
  paintChest(x, y, 62 * beat);
}

/** The flight's three chests as slots under the top-right corner: filled as each is found. */
export function drawChestSlots(sw) {
  if (!game.trioAt || (game.st !== 'fly' && game.st !== 'aim')) return;
  // Drawn in screen pixels, and grown with the HUD they sit under (see hudScale in core/view.js).
  const px = hudScale() / vScale(),
    y = -vOff() + 96 * px;
  for (let i = 0; i < 3; i++) {
    const x = sw - (36 + (2 - i) * 46) * px,
      got = game.things.some((q) => q.k === 'gem' && q.n === i && q.got) || (game.trioGot || [])[i];
    paintChest(x, y, 17 * px, !got);
  }
}
