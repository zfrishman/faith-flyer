// The start and end of a flight: sling, aim arc, speed lines, finish marker.
import { game } from '../core/state.js';
import { $, X, vOff, vScale, worldH, worldW } from '../core/view.js';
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
    n = 5 + Math.floor(sp * 0.7),
    ww = worldW(),
    top = -vOff(),
    span = Math.max(40, worldH()),
    px = 1 / vScale();
  X.save();
  X.lineCap = 'round';
  const len = 18 + sp * 3.2,
    a = Math.min(0.34, 0.26 + sp * 0.006);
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

export function drawFinMark(x) {
  if (game.st === 'cut') return;
  X.save();
  X.globalAlpha = 0.9;
  X.strokeStyle = '#fff6c8';
  X.lineWidth = 6;
  X.strokeRect(x - 18, 250, 36, 220);
  X.restore();
}

export function maybeGrabTip() {
  const el = $('grabtip');
  if (!el) return;
  el.style.display = !G.grabTip && (game.st === 'aim' || game.st === 'fly') ? 'block' : 'none';
}

export function hideGrab() {
  $('grabtip').style.display = 'none';
  G.grabTip = true;
  save();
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
