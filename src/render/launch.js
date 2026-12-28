// The start and end of a flight: sling, aim arc, speed lines, finish marker.
import { game } from '../core/state.js';
import { $, H, X, vOff, vScale, worldH, worldW, hudScale } from '../core/view.js';
import { GY } from '../data/constants.js';
import { G, save } from '../core/save.js';
import { speed } from '../flight/plane-stats.js';
import { launchPower, pullOf } from '../flight/run.js';
import { pouchOffset } from './plane.js';

export function drawSling() {
  const po = pouchOffset(),
    fx = game.P.x - game.cam,
    fy = game.P.y,
    px = fx + po.x,
    py = fy + po.y;
  X.lineCap = 'round';
  X.lineJoin = 'round';
  X.strokeStyle = '#4e2a10';
  X.lineWidth = 42;
  X.beginPath();
  X.moveTo(fx, fy + 16);
  X.lineTo(fx, fy + 150);
  X.stroke();
  X.strokeStyle = '#c17a32';
  X.lineWidth = 34;
  X.beginPath();
  X.moveTo(fx, fy);
  X.lineTo(fx - 120, fy - 170);
  X.stroke();
  X.beginPath();
  X.moveTo(fx, fy);
  X.lineTo(fx + 120, fy - 170);
  X.stroke();
  X.strokeStyle = '#ffd23a';
  X.lineWidth = 32;
  X.shadowColor = '#ffe98a';
  X.shadowBlur = 30;
  X.beginPath();
  X.moveTo(fx - 120, fy - 170);
  X.lineTo(px, py);
  X.lineTo(fx + 120, fy - 170);
  X.stroke();
  X.shadowBlur = 0;
  X.strokeStyle = '#fff6c2';
  X.lineWidth = 12;
  X.beginPath();
  X.moveTo(fx - 120, fy - 170);
  X.lineTo(px, py);
  X.lineTo(fx + 120, fy - 170);
  X.stroke();
  X.fillStyle = '#f0b020';
  X.strokeStyle = '#7a4a10';
  X.lineWidth = 5;
  X.beginPath();
  X.ellipse(px, py, 34, 22, 0, 0, 7);
  X.fill();
  X.stroke();
}

export function drawArc() {
  const p = pullOf(game.aim),
    mag = launchPower(p.dist),
    po = pouchOffset();
  let x = game.P.x + po.x,
    y = game.P.y + po.y,
    vx = Math.cos(p.ang) * mag * 0.36 + speed() * 0.85,
    vy = Math.sin(p.ang) * mag * 0.58;
  const pts = [];
  for (let i = 0; i < 18; i++) {
    vy += 0.36;
    x += vx * 0.5;
    y += vy * 0.5;
    if (y > GY - 8) break;
    pts.push([x - game.cam, y]);
  }
  if (pts.length < 2) return;
  X.lineCap = 'round';
  X.setLineDash([14, 12]);
  X.strokeStyle = '#8a4e12';
  X.lineWidth = 8;
  X.beginPath();
  pts.forEach((q, i) => (i ? X.lineTo(q[0], q[1]) : X.moveTo(q[0], q[1])));
  X.stroke();
  X.strokeStyle = '#fff8dc';
  X.lineWidth = 4;
  X.stroke();
  X.setLineDash([]);
}

export function drawSpeed() {
  if (game.st !== 'fly') return;
  const sp = Math.max(0, game.P.vx),
    rush = game.P.boost > 0, // in a boost the air streaks past: twice the lines, longer and brighter
    n = (5 + Math.floor(sp * 0.7)) * (rush ? 2 : 1),
    ww = worldW(),
    top = -vOff(),
    span = Math.max(40, worldH()),
    px = 1 / vScale();
  X.save();
  X.lineCap = 'round';
  const len = (18 + sp * 3.2) * (rush ? 2.2 : 1),
    a = rush ? 0.6 : Math.min(0.34, 0.26 + sp * 0.006);
  for (let i = 0; i < n; i++) {
    const y = top + ((i * 83 + 19) % span),
      x = ((((i * 210 - game.t * sp * 2.6) % (ww + 180)) + ww) % (ww + 180)) - 20;
    X.strokeStyle = 'rgba(60,90,130,' + (a * 0.75).toFixed(2) + ')';
    X.lineWidth = 2.8 * px;
    X.beginPath();
    X.moveTo(x, y);
    X.lineTo(x - len, y);
    X.stroke();
    X.strokeStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    X.lineWidth = 1.35 * px;
    X.beginPath();
    X.moveTo(x, y);
    X.lineTo(x - len, y);
    X.stroke();
  }
  X.restore();
}

// The finish line's chequered ribbon, painted once (see "Gradients on moving things").
const CHECK = 32;
let ribbon;
addEventListener('load', () => finishRibbon());

function finishRibbon() {
  if (ribbon) return ribbon;
  ribbon = document.createElement('canvas');
  ribbon.width = CHECK * 2;
  ribbon.height = CHECK * 16;
  const g = ribbon.getContext('2d');
  for (let r = 0; r < 16; r++)
    for (let c = 0; c < 2; c++) {
      g.fillStyle = (r + c) % 2 ? '#fffdf4' : '#2a2018';
      g.fillRect(c * CHECK, r * CHECK, CHECK, CHECK);
    }
  return ribbon;
}

/**
 * The finish line: a chequered ribbon from the top of the sky to the ground, between two
 * gold posts, with FINISH written above it. It is where the flight ends, so it has to read as
 * the goal from the moment it slides into view.
 */
export function drawFinMark(x) {
  if (game.st === 'cut') return;
  // The sign is sized in screen pixels, so it can be read on a phone, and hangs below the
  // rows where messages appear.
  const px = 1 / vScale(),
    fs = 24 * px,
    sw = 128 * px,
    sh = 38 * px,
    sy = -vOff() + (H < 500 ? 96 : 140 * hudScale()) * px,
    top = sy + sh + 14,
    w = 64,
    wave = Math.sin(game.t * 0.08) * 6;
  X.save();
  X.globalAlpha = 0.92;
  X.drawImage(finishRibbon(), x - w / 2 + wave, top, w, GY - top);
  X.globalAlpha = 1;
  X.fillStyle = '#f0b020';
  X.strokeStyle = '#7a4a10';
  X.lineWidth = 3;
  for (const dx of [-w / 2 - 12, w / 2]) {
    X.fillRect(x + dx, top - 14, 12, GY - top + 14);
    X.strokeRect(x + dx, top - 14, 12, GY - top + 14);
  }
  X.fillStyle = '#e4453a';
  X.strokeStyle = '#fffdf4';
  X.lineWidth = 3 * px;
  X.beginPath();
  if (X.roundRect) X.roundRect(x - sw / 2, sy, sw, sh, 10 * px);
  else X.rect(x - sw / 2, sy, sw, sh);
  X.fill();
  X.stroke();
  X.fillStyle = '#fffdf4';
  X.font = `bold ${fs}px Palatino,Georgia,serif`;
  X.textAlign = 'center';
  X.fillText('FINISH', x, sy + sh * 0.72);
  X.restore();
}

// "Hold to climb!" is taught while flying, until the player has held for this long in all.
const HOLD_LEARNED_S = 1.5;
let heldFor = 0,
  holdSeen = 0;

/**
 * A banner in the style of the launch banner, along the bottom of the screen where the HUD
 * and the toasts never reach. It is never drawn smaller than a child can read on a phone.
 */
/** A large message along the bottom of the screen, readable at any zoom. */
export function bottomBanner(msg) {
  const sw = worldW(),
    s = Math.max(1, 22 / (34 * vScale())),
    bh = 70 * s;
  X.save();
  X.fillStyle = 'rgba(255,251,232,.96)';
  X.strokeStyle = '#e0b040';
  X.lineWidth = 4 * s;
  X.font = `bold ${34 * s}px Palatino,Georgia,serif`;
  X.textAlign = 'center';
  const tw = Math.min(sw - 40, X.measureText(msg).width + 56 * s),
    by = (H - 14) / vScale() - vOff() - bh;
  X.beginPath();
  if (X.roundRect) X.roundRect(sw / 2 - tw / 2, by, tw, bh, 20 * s);
  else X.rect(sw / 2 - tw / 2, by, tw, bh);
  X.fill();
  X.stroke();
  X.fillStyle = '#5a3b16';
  X.fillText(msg, sw / 2, by + 46 * s);
  X.restore();
}

/** Shows "Hold to climb!" during a flight and counts, in real time, how long the player has held. */
export function drawHoldTip() {
  // One tip at a time: wait until the first-flight "grab the gold" card is dismissed.
  if (G.holdTip || !G.grabTip || game.st !== 'fly') {
    holdSeen = 0;
    return;
  }
  const now = performance.now();
  if (holdSeen && game.touch) heldFor += Math.min(0.1, (now - holdSeen) / 1000);
  holdSeen = now;
  if (heldFor >= HOLD_LEARNED_S) {
    G.holdTip = true;
    save();
    return;
  }
  bottomBanner('Hold to climb!');
}

/** True while the first-flight card (collect, fuel, fly around) is on screen. */
export const tipShowing = () => !G.grabTip && (game.st === 'aim' || game.st === 'fly');

export function maybeGrabTip() {
  const el = $('grabtip');
  if (!el) return;
  const on = tipShowing();
  el.style.display = on ? 'block' : 'none';
  // Tells the style sheet to move toasts down a row while the card is up.
  document.body.classList.toggle('tip-on', on);
}

export function hideGrab() {
  G.grabTip = true;
  save();
  maybeGrabTip();
}

export function drawFlag(wx) {
  const x = wx - game.cam,
    sw = worldW();
  if (x < -80 || x > sw + 80) return;
  X.strokeStyle = '#8a5a2a';
  X.lineWidth = 5;
  X.beginPath();
  X.moveTo(x, 640);
  X.lineTo(x, 470);
  X.stroke();
  X.fillStyle = '#e05a4f';
  X.beginPath();
  X.moveTo(x, 470);
  X.lineTo(x + 78, 494);
  X.lineTo(x, 518);
  X.closePath();
  X.fill();
  X.fillStyle = '#fffaf0';
  X.font = 'bold 18px Palatino,Georgia,serif';
  X.fillText('Best', x + 12, 500);
}
