import { game } from '../core/state.js';
import { $, H, W, X, bandY, flightTop, vOff, vScale, worldH, worldW } from '../core/view.js';
import { GY } from '../data/constants.js';
import { itemById } from '../data/items.js';
import { PLANES } from '../data/planes.js';
import { IMG, ready } from '../core/assets.js';
import { G, save } from '../core/save.js';
import { speed } from '../flight/plane-stats.js';
import { cycMode, launchPower, pullOf, stormMode } from '../flight/run.js';
import { hazCol } from './treasure.js';
import { drawLandmarkFinish, drawNinjaTrail } from '../flight/story-levels.js';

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

function drawParallax(canvas, sy, sh, dy, dh, speed) {
  if (!canvas || sh < 2 || dh < 2) return;
  const half = canvas.width / 2,
    scale = dh / sh,
    tileW = half * scale;
  let shift = game.cam * speed * vScale();
  const start = Math.floor(shift / tileW);
  let x = -(shift % tileW);
  if (x > 0) x -= tileW;
  let i = start;
  while (x < W + 2) {
    const flip = ((i % 2) + 2) % 2 === 1,
      yOff = flip ? 12 : 0;
    X.save();
    if (flip) {
      X.translate(x + tileW, dy + yOff);
      X.scale(-1, 1);
      X.drawImage(canvas, 0, sy, half, sh, 0, 0, tileW, dh);
    } else X.drawImage(canvas, 0, sy, half, sh, x, dy, tileW, dh);
    X.restore();
    x += tileW;
    i++;
  }
}

export function drawBackdrop(id, alpha, key) {
  const names = [
    'eden',
    'noah',
    'abraham',
    'joseph',
    'redsea',
    'jericho',
    'david',
    'daniel',
    'jonah',
    'beth',
  ];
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
  const stageSky = {
    e1: ['#f8e7a0', '#f0c14a', '#9dce78'],
    e2: ['#7ec8f0', '#c5e68a', '#5aaa4a'],
    e3: ['#fff3b0', '#ffe08a', '#7dae5a'],
    e4: ['#e09050', '#f0a030', '#c4843a'],
  };
  const im = IMG[key || names[id] || names[0]];
  const cols = (key && stageSky[key]) || skies[id] || skies[0];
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

function spinProp(w, h) {
  if (!game.P || game.st !== 'fly') return;
  const ratio = Math.max(0, game.P.fuel) / Math.max(1, game.P.fuelMax);
  if (ratio <= 0 && (game.t | 0) % 28 > 10) return;
  const ang = game.t * (0.1 + ratio * 1.25);
  X.save();
  X.translate(w * 0.42, h * 0.02);
  X.fillStyle = 'rgba(90,58,28,.2)';
  X.beginPath();
  X.arc(0, 0, 34, 0, 7);
  X.fill();
  for (let i = 0; i < 6; i++) {
    X.save();
    X.rotate(ang + (i * Math.PI) / 3);
    X.globalAlpha = i % 2 ? 0.38 : 0.92;
    X.fillStyle = '#5c3a1e';
    X.fillRect(-4, -32, 8, 64);
    X.restore();
  }
  X.fillStyle = '#f0d090';
  X.beginPath();
  X.arc(0, 0, 9, 0, 7);
  X.fill();
  X.restore();
}

function pouchOffset() {
  const p = pullOf(game.aim),
    pd = Math.min(210, 36 + p.dist * 0.6);
  return {
    x: -Math.cos(p.ang) * pd,
    y: -Math.sin(p.ang) * pd,
    ang: p.ang,
    dist: p.dist,
  };
}

function planeVis() {
  if (Math.min(W, H) >= 700) return 1;
  const screen = 136 * vScale();
  return Math.max(1, Math.min(2.4, 82 / Math.max(8, screen)));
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

export function drawPlaneShadow() {
  if (!game.P || game.st === 'aim') return;
  const alt = Math.max(0, GY - 12 - (game.P.y || 0)),
    fade = Math.max(0.2, 1 - alt / 480),
    w = 64 + alt * 0.05;
  X.save();
  X.fillStyle = 'rgba(24,36,16,' + 0.32 * fade + ')';
  X.beginPath();
  X.ellipse(game.P.x - game.cam, GY - 8, w, 13, 0, 0, 7);
  X.fill();
  X.restore();
}

export function drawPlane() {
  const im = IMG.planes[G.fly] || IMG.planes[0];
  const s = game.P.shake || 0,
    po =
      game.st === 'aim'
        ? pouchOffset()
        : {
            x: 0,
            y: 0,
          };
  X.save();
  X.globalAlpha = game.P.inv > 0 && (game.t | 0) % 8 < 4 ? 0.82 : 1;
  X.translate(
    game.P.x - game.cam + po.x + Math.sin(game.t * 1.4) * s,
    game.P.y + po.y + Math.cos(game.t * 1.1) * s * 0.5,
  );
  X.rotate(Math.max(-0.75, Math.min(0.7, game.P.ang || 0)));
  const bank = Math.max(-0.6, Math.min(0.6, -((game.P.vy || 0) * 0.045)));
  X.transform(1, 0, bank * 0.45, 1 - Math.abs(bank) * 0.12, 0, 0);
  X.scale(planeVis(), planeVis());
  X.shadowColor = 'rgba(24,16,8,.75)';
  X.shadowBlur = 8;
  X.shadowOffsetY = 6;
  if ((G.fly | 0) === 0 || !ready(im)) {
    drawRedBiplane();
    X.shadowBlur = 0;
    X.shadowOffsetY = 0;
    spinProp(150, 70);
  } else {
    const flyN = G.fly | 0;
    let w = flyN === 12 ? 196 : flyN === 11 ? 150 : flyN >= 13 ? 250 : 136,
      h = (w * im.height) / Math.max(1, im.width);
    if (flyN >= 13) {
      const need = flyN === 13 || flyN === 18 ? 172 : 148;
      if (h < need) {
        w *= need / h;
        h = need;
      }
    }
    X.drawImage(im, -w * 0.5, -h * 0.5, w, h);
    X.shadowBlur = 0;
    X.shadowOffsetY = 0;
    if (flyN < 11) spinProp(w, h);
    X.save();
    X.globalAlpha = 0.34;
    X.fillStyle = '#fff';
    X.beginPath();
    X.ellipse(-w * 0.08, -h * 0.16, w * 0.2, h * 0.1, -0.25, 0, 7);
    X.fill();
    X.restore();
  }
  if ((game.P.hitFlash || 0) > 0) {
    X.save();
    X.globalAlpha = Math.min(0.55, game.P.hitFlash);
    X.fillStyle = '#ff4a3c';
    X.beginPath();
    X.ellipse(8, 0, 70, 24, 0, 0, 7);
    X.fill();
    X.restore();
  }
  X.restore();
}

function drawRedBiplane() {
  X.fillStyle = '#f2c84a';
  X.fillRect(-78, -30, 132, 12);
  X.fillRect(-64, 12, 108, 10);
  X.fillStyle = '#e23b2f';
  X.beginPath();
  X.ellipse(6, 0, 64, 16, 0, 0, 7);
  X.fill();
  X.fillStyle = '#b4231c';
  X.fillRect(-62, -8, 16, 16);
  X.beginPath();
  X.moveTo(-58, -4);
  X.lineTo(-86, -26);
  X.lineTo(-70, 2);
  X.lineTo(-86, 16);
  X.lineTo(-58, 6);
  X.fill();
  X.fillStyle = '#2a241c';
  X.beginPath();
  X.ellipse(22, -6, 13, 8, 0, 0, 7);
  X.fill();
  X.fillStyle = '#f7f4ee';
  X.beginPath();
  X.ellipse(24, -7, 5, 3, -0.4, 0, 7);
  X.fill();
  X.strokeStyle = '#5a3214';
  X.lineWidth = 3;
  X.beginPath();
  X.moveTo(-18, -24);
  X.lineTo(-14, 14);
  X.moveTo(24, -24);
  X.lineTo(18, 14);
  X.stroke();
  X.fillStyle = '#241c14';
  X.beginPath();
  X.arc(-8, 18, 7, 0, 7);
  X.arc(28, 18, 7, 0, 7);
  X.fill();
  X.fillStyle = '#f0c14a';
  X.beginPath();
  X.arc(-8, 18, 3, 0, 7);
  X.arc(28, 18, 3, 0, 7);
  X.fill();
  X.fillStyle = '#f4e2a8';
  X.fillRect(52, -5, 14, 10);
}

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

export function drawTrail() {
  if ((G.fly | 0) === 11) {
    drawNinjaTrail();
    return;
  }
  if (game.trail.length < 2 || game.st !== 'fly') return;
  const flyN = G.fly | 0,
    col = (PLANES[flyN] || PLANES[0]).trail || '#fff';
  X.save();
  X.lineCap = 'round';
  const stroke = (color, width, off, alpha) => {
    X.strokeStyle = color;
    X.globalAlpha = alpha;
    X.lineWidth = width;
    X.beginPath();
    game.trail.forEach((p, i) => {
      const x = p.x - game.cam - 24,
        y = p.y + off;
      i ? X.lineTo(x, y) : X.moveTo(x, y);
    });
    X.stroke();
  };
  if (flyN === 12) {
    ['#ff5b6a', '#ff9a3a', '#ffe14a', '#5dce7a', '#4aa3ff', '#b07cff'].forEach((c, i) =>
      stroke(c, 3.4, (i - 2.5) * 3.2, 0.88),
    );
  } else if (flyN === 11) {
    stroke('#6a78ff', 4.4, -7, 0.82);
    stroke('#c9a6ff', 3.4, 7, 0.78);
  } else if (flyN === 13) {
    stroke('#c4a882', 3.2, 0, 0.8);
    const p = game.trail[game.trail.length - 1];
    X.fillStyle = '#b7b1a6';
    X.beginPath();
    X.arc(p.x - game.cam - 40, p.y, 5, 0, 7);
    X.fill();
  } else if (flyN === 14) {
    stroke('#8fd0ea', 4, -6, 0.8);
    stroke('#f7f4ee', 3, 6, 0.85);
  } else if (flyN === 15) {
    const p = game.trail[game.trail.length - 1];
    X.strokeStyle = '#e8fbff';
    X.globalAlpha = 0.8;
    for (let i = 0; i < 4; i++) {
      X.beginPath();
      X.arc(p.x - game.cam - 30 - i * 16, p.y + Math.sin(game.t * 0.3 + i) * 6, 4 + i, 0, 7);
      X.stroke();
    }
  } else if (flyN === 16) {
    stroke('#f6c15a', 5, -4, 0.85);
    stroke('#f08a20', 3.5, 5, 0.7);
  } else if (flyN === 17) {
    ['#e24b40', '#f0c14a', '#3aaa4a', '#2f7ec4'].forEach((c, i) => stroke(c, 3.2, (i - 1.5) * 4, 0.88));
  } else if (flyN === 18) {
    stroke('#ffe14a', 2.4, 0, 0.7);
    game.trail.forEach((p, i) => {
      const s = 3 + (i % 3);
      X.fillStyle = i % 2 ? '#fff6c0' : '#ffe14a';
      X.beginPath();
      X.arc(p.x - game.cam - 18 - i * 6, p.y + Math.sin(game.t * 0.4 + i) * 7, s, 0, 7);
      X.fill();
    });
  } else {
    X.strokeStyle = col;
    X.globalAlpha = 0.7;
    X.lineWidth = flyN > 4 ? 3 : 2;
    for (const off of [-8, 8]) {
      X.beginPath();
      game.trail.forEach((p, i) => {
        const x = p.x - game.cam - 24,
          y = p.y + off;
        i ? X.lineTo(x, y) : X.moveTo(x, y);
      });
      X.stroke();
    }
    if (flyN >= 4) {
      const p = game.trail[game.trail.length - 1];
      X.fillStyle = col;
      X.beginPath();
      X.arc(p.x - game.cam - 36, p.y + Math.sin(game.t * 0.4) * 5, 2.5, 0, 7);
      X.fill();
    }
  }
  X.restore();
}

export function drawCrash() {
  if (game.st !== 'bump' || !game.P.wings) return;
  X.fillStyle = 'rgba(222,190,130,.72)';
  X.beginPath();
  X.ellipse(game.P.x - game.cam, GY - 2, 50 + game.P.bump * 70, 18, 0, 0, 7);
  X.fill();
  (game.P.stars || []).forEach((s) => {
    const a = s.a + game.P.bump * 6,
      x = game.P.x - game.cam + Math.cos(a) * (34 + s.r),
      y = game.P.y - 36 + Math.sin(a) * 22;
    X.save();
    X.translate(x, y);
    X.rotate(a);
    X.fillStyle = '#ffe14a';
    X.strokeStyle = '#e09020';
    X.lineWidth = 2;
    X.beginPath();
    for (let i = 0; i < 5; i++) {
      const r = i % 2 ? 5 : 12,
        th = (i * Math.PI * 2) / 5 - Math.PI / 2;
      i ? X.lineTo(Math.cos(th) * r, Math.sin(th) * r) : X.moveTo(Math.cos(th) * r, Math.sin(th) * r);
    }
    X.closePath();
    X.fill();
    X.stroke();
    X.restore();
  });
  for (const w of game.P.wings) {
    X.save();
    X.translate(w.x - game.cam, w.y);
    X.rotate(w.rot);
    X.fillStyle = '#f7e2b8';
    X.strokeStyle = '#6b3e1a';
    X.lineWidth = 4;
    X.beginPath();
    X.moveTo(-30, 0);
    X.quadraticCurveTo(0, -16, 32, 2);
    X.quadraticCurveTo(0, 10, -30, 0);
    X.fill();
    X.stroke();
    X.restore();
  }
}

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

export function drawGust(x, it) {
  X.strokeStyle = it.sand ? 'rgba(214,176,110,.85)' : 'rgba(255,255,255,.8)';
  X.lineWidth = 5;
  X.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const wob = Math.sin(game.t * 0.25 + i) * 0.3;
    X.beginPath();
    X.moveTo(x - 36, it.y - 24 + i * 14);
    X.quadraticCurveTo(x, it.y - 34 + i * 14 + wob * 8, x + 40 * it.pow, it.y - 18 + i * 14);
    X.stroke();
  }
  if (it.leaf || it.sand) {
    X.fillStyle = it.sand ? '#d2b48c' : '#7dae5a';
    for (let i = 0; i < 5; i++) {
      const lx = x - 24 + i * 14 + Math.sin(game.t * 0.3 + i) * 6,
        ly = it.y - 16 + Math.sin(game.t * 0.2 + i) * 8;
      X.beginPath();
      X.ellipse(lx, ly, 8, 4, -0.6 + Math.sin(game.t * 0.2 + i) * 0.2, 0, 7);
      X.fill();
    }
  }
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
    const g = X.createRadialGradient(x, y, 4, x, y, 60);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(0.5, it.kind === 'dust' ? 'rgba(210,170,110,.75)' : 'rgba(120,200,230,.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    X.fillStyle = g;
    X.beginPath();
    X.ellipse(x, y, 62, 40, Math.sin(game.t * 0.2) * 0.3, 0, 7);
    X.fill();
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

export function drawCurl(it) {
  const x = it.x - game.cam,
    y = it.y + Math.sin(game.t * 0.1 + it.phase) * (it.amp || 12);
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

function drawScenery() {
  if (game.cur < 3) return;
  const sw = worldW(),
    L = game.cam,
    R = game.cam + sw;
  if (game.cur === 3) {
    X.fillStyle = '#2f9adf';
    X.fillRect(L, GY - 64, R, 80);
    X.fillStyle = '#e6c48a';
    X.fillRect(L, GY - 86, R, 26);
    for (let i = 0; i < 3; i++) {
      const x = 180 + i * 520;
      X.fillStyle = '#e2b15a';
      X.beginPath();
      X.moveTo(x, GY - 86);
      X.lineTo(x + 70, GY - 250);
      X.lineTo(x + 140, GY - 86);
      X.fill();
      X.fillStyle = '#c4843a';
      X.fillRect(x + 180, GY - 190, 90, 104);
      X.beginPath();
      X.arc(x + 225, GY - 190, 46, Math.PI, 0);
      X.fill();
      X.fillStyle = '#f0c14a';
      X.beginPath();
      X.ellipse(x + 200, GY - 150, 28, 12, 0, 0, 7);
      X.fill();
    }
    X.fillStyle = '#e24b40';
    X.fillRect(260, GY - 150, 22, 36);
    X.fillStyle = '#2f7ec4';
    X.fillRect(260, GY - 138, 22, 8);
    X.fillStyle = '#f0c14a';
    X.fillRect(260, GY - 126, 22, 8);
  } else if (game.cur === 4) {
    X.fillStyle = '#e6c48a';
    X.fillRect(L, GY - 36, R, 50);
    X.fillStyle = '#1478b4';
    X.beginPath();
    X.moveTo(L, GY - 20);
    X.bezierCurveTo(R * 0.22, GY - 80, R * 0.12, -vOff() + 80, L, -vOff());
    X.lineTo(L, GY);
    X.fill();
    X.beginPath();
    X.moveTo(R, GY - 20);
    X.bezierCurveTo(R * 0.78, GY - 80, R * 0.88, -vOff() + 80, R, -vOff());
    X.lineTo(R, GY);
    X.fill();
    X.fillStyle = '#ffe08a';
    for (let i = 0; i < 6; i++) {
      X.beginPath();
      X.arc(R * 0.55, bandY(0.2) + i * 18, 5, 0, 7);
      X.fill();
    }
    X.fillStyle = '#f08a28';
    X.beginPath();
    X.ellipse(80, bandY(0.45), 16, 8, 0, 0, 7);
    X.fill();
    X.fillStyle = '#2f7ec4';
    X.beginPath();
    X.ellipse(R - 90, bandY(0.5), 14, 7, 0.4, 0, 7);
    X.fill();
  } else if (game.cur === 5) {
    X.fillStyle = '#7dae5a';
    X.fillRect(L, GY - 50, R, 70);
    X.fillStyle = '#d7c4a0';
    X.fillRect(R * 0.45, GY - 230, R * 0.4, 180);
    for (let i = 0; i < 4; i++) {
      X.fillRect(R * 0.48 + i * R * 0.08, GY - 280, 28, 60);
    }
    X.fillStyle = '#f4f0e4';
    for (let i = 0; i < 3; i++) {
      const x = R * 0.52 + i * 70;
      X.fillRect(x, GY - 300, 16, 40);
      X.fillStyle = '#e6b422';
      X.beginPath();
      X.moveTo(x + 8, GY - 330);
      X.quadraticCurveTo(x + 30, GY - 310, x + 8, GY - 300);
      X.fill();
      X.fillStyle = '#f4f0e4';
    }
    X.fillStyle = '#e24b40';
    X.fillRect(R * 0.72, GY - 250, 16, 22);
  } else if (game.cur === 6) {
    X.fillStyle = '#6aaa4a';
    X.fillRect(L, GY - 40, R, 60);
    X.fillStyle = '#3a8ec8';
    X.fillRect(L, GY - 18, R, 14);
    X.fillStyle = '#3aaa4a';
    X.beginPath();
    X.arc(90, GY - 70, 28, 0, 7);
    X.fill();
    X.fillStyle = '#2f8a3a';
    X.fillRect(86, GY - 70, 8, 40);
    X.fillStyle = '#e7c07a';
    X.beginPath();
    X.arc(150, GY - 78, 10, 0, 7);
    X.fill();
    X.fillStyle = '#5a8a3a';
    X.fillRect(140, GY - 70, 8, 36);
    X.fillStyle = '#f7f4ee';
    X.beginPath();
    X.arc(130, GY - 48, 10, 0, 7);
    X.arc(168, GY - 46, 10, 0, 7);
    X.fill();
    X.fillStyle = '#c4843a';
    X.beginPath();
    X.ellipse(R * 0.62, GY - 70, 70, 36, 0, 0, 7);
    X.fill();
    X.fillStyle = '#e6d2a8';
    X.beginPath();
    X.arc(R * 0.62, GY - 120, 28, 0, 7);
    X.fill();
    X.fillStyle = '#5a3b16';
    X.fillRect(R * 0.6, GY - 150, 22, 16);
  } else if (game.cur === 7) {
    X.fillStyle = '#2a4a8a';
    X.fillRect(R * 0.5, GY - 220, R * 0.42, 180);
    X.fillStyle = '#e6c14a';
    X.strokeRect(R * 0.62, GY - 160, 70, 90);
    X.fillStyle = '#f0d090';
    X.beginPath();
    X.arc(R * 0.35, GY - 60, 16, 0, 7);
    X.fill();
    X.fillStyle = '#6aa4e0';
    X.fillRect(R * 0.33, GY - 48, 16, 30);
    X.fillStyle = '#c4843a';
    for (let i = 0; i < 4; i++) {
      X.beginPath();
      X.ellipse(R * 0.18 + i * 48, GY - 36, 22, 12, 0, 0, 7);
      X.fill();
    }
    X.fillStyle = 'rgba(255,230,140,.45)';
    X.beginPath();
    X.moveTo(R * 0.35, -vOff() + 20);
    X.lineTo(R * 0.42, GY - 40);
    X.lineTo(R * 0.28, GY - 40);
    X.fill();
  } else if (game.cur === 8) {
    X.fillStyle = '#146090';
    X.fillRect(L, GY - 80, R, 100);
    X.fillStyle = '#8a5a2a';
    X.fillRect(80, GY - 150, 70, 40);
    X.beginPath();
    X.moveTo(70, GY - 150);
    X.lineTo(115, GY - 210);
    X.lineTo(160, GY - 150);
    X.fill();
    X.fillStyle = '#2f7ec4';
    X.beginPath();
    X.ellipse(R * 0.42, GY - 130, 90, 48, 0, 0, 7);
    X.fill();
    X.fillStyle = '#f4f7fb';
    X.beginPath();
    X.arc(R * 0.5, GY - 140, 10, 0, 7);
    X.fill();
    X.fillStyle = '#e24b40';
    X.beginPath();
    X.arc(R * 0.52, GY - 128, 8, 0, 7);
    X.fill();
    X.fillStyle = '#e6c98a';
    for (let i = 0; i < 5; i++) {
      X.fillRect(R * 0.72, GY - 160 - i * 28, 36 + i * 8, 22);
    }
  } else {
    X.fillStyle = '#1a2840';
    X.fillRect(L, GY - 30, R, 50);
    X.fillStyle = '#243018';
    X.fillRect(L, GY - 48, R, 22);
    for (let i = 0; i < 6; i++) {
      X.fillStyle = '#f6e27a';
      X.fillRect(80 + i * R * 0.12, GY - 90 - (i % 3) * 16, 8, 10);
    }
    X.fillStyle = '#c4843a';
    X.fillRect(R * 0.72, GY - 70, 50, 36);
    X.beginPath();
    X.moveTo(R * 0.68, GY - 70);
    X.lineTo(R * 0.78, GY - 100);
    X.lineTo(R * 0.9, GY - 70);
    X.fill();
    X.fillStyle = '#ffe14a';
    X.beginPath();
    X.arc(R * 0.8, -vOff() + 70, 16, 0, 7);
    X.fill();
    X.strokeStyle = 'rgba(255,225,80,.55)';
    X.lineWidth = 10;
    X.beginPath();
    X.moveTo(R * 0.8, -vOff() + 70);
    X.lineTo(R * 0.78, GY - 100);
    X.stroke();
  }
}

function drawLateFinish(sw, top, bot, cx) {
  const label =
    [
      '',
      '',
      '',
      'Wheat arch',
      'Through the sea',
      'The walls fall',
      'Bonk!',
      'Angel light',
      'The spout',
      'The star',
    ][game.cur] || 'Finish';
  if (game.cur === 3) {
    X.strokeStyle = '#e6b422';
    X.lineWidth = 22;
    X.beginPath();
    X.moveTo(cx - 180, bot - 80);
    X.quadraticCurveTo(cx, top + 40, cx + 180, bot - 80);
    X.stroke();
    X.fillStyle = '#f0c14a';
    for (let i = 0; i < 9; i++) {
      X.beginPath();
      X.ellipse(cx - 160 + i * 40, top + 160 + Math.sin(i) * 20, 16, 8, -0.4, 0, 7);
      X.fill();
    }
  } else if (game.cur === 4) {
    X.strokeStyle = '#7ec8ea';
    X.lineWidth = 26;
    X.shadowColor = '#fff';
    X.shadowBlur = 16;
    X.beginPath();
    X.arc(cx, bot - 40, 200, Math.PI, 0);
    X.stroke();
    X.shadowBlur = 0;
    X.fillStyle = '#ffe08a';
    X.beginPath();
    X.arc(cx, bandY(0.35), 30, 0, 7);
    X.fill();
  } else if (game.cur === 5) {
    X.fillStyle = '#d7c4a0';
    X.fillRect(cx - 220, top + 160, 160, bot - top - 200);
    X.fillRect(cx + 60, top + 160, 160, bot - top - 200);
    X.fillStyle = 'rgba(255,230,120,.85)';
    X.fillRect(cx - 60, top + 180, 120, bot - top - 220);
    for (let i = 0; i < 8; i++) {
      X.fillStyle = '#fff6c2';
      X.fillRect(cx - 40 + ((i * 37) % 80), top + 200 + i * 30, 6, 6);
    }
  } else if (game.cur === 6) {
    const fall = Math.min(1, (game.P.cut || 0) / 1.3);
    X.fillStyle = 'rgba(40,80,30,.28)';
    X.beginPath();
    X.ellipse(cx, bot - 70, 90, 18, 0, 0, 7);
    X.fill();
    X.save();
    X.translate(cx, bot - 170);
    X.rotate(fall * 0.85);
    X.fillStyle = '#c4843a';
    X.strokeStyle = '#5a3b16';
    X.lineWidth = 4;
    X.beginPath();
    X.ellipse(0, 48, 86, 40, 0, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#f0c8a4';
    X.beginPath();
    X.arc(8, -10, 32, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#8a6a32';
    X.beginPath();
    X.ellipse(8, -28, 34, 16, 0, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#5a3b16';
    X.beginPath();
    X.arc(0, -8, 3, 0, 7);
    X.arc(16, -8, 3, 0, 7);
    X.fill();
    X.strokeStyle = '#a85b4a';
    X.lineWidth = 2;
    X.beginPath();
    X.arc(8, -2, 8, 0.2, 2.8);
    X.stroke();
    X.restore();
    if ((game.P.cut || 0) > 1.1) {
      X.fillStyle = 'rgba(255,248,230,.94)';
      X.fillRect(cx - 120, top + 96, 240, 70);
      X.fillStyle = '#e24b40';
      X.font = 'bold 58px Palatino,Georgia,serif';
      X.textAlign = 'center';
      X.fillText('BONK!', cx, top + 148);
      X.fillStyle = '#ffe14a';
      X.strokeStyle = '#c4842c';
      for (let i = 0; i < 5; i++) {
        X.beginPath();
        X.arc(cx + Math.cos(i * 1.2 + game.t * 0.2) * 70, top + 130 + Math.sin(i) * 20, 9, 0, 7);
        X.fill();
        X.stroke();
      }
    }
    X.strokeStyle = '#a86a12';
    X.lineWidth = 22;
    X.beginPath();
    X.arc(cx + 180, bot - 70, 96, Math.PI * 1.15, Math.PI * 1.9);
    X.stroke();
    X.strokeStyle = '#f0c14a';
    X.lineWidth = 10;
    X.stroke();
  } else if (game.cur === 7) {
    X.strokeStyle = 'rgba(255,230,150,.95)';
    X.lineWidth = 24;
    X.shadowColor = '#fff1b0';
    X.shadowBlur = 20;
    X.beginPath();
    X.arc(cx, bot - 60, 180, Math.PI, 0);
    X.stroke();
    X.shadowBlur = 0;
  } else if (game.cur === 8) {
    X.strokeStyle = '#7ec8ea';
    X.lineWidth = 20;
    X.beginPath();
    X.arc(cx, bot - 40, 170, Math.PI, 0);
    X.stroke();
    X.fillStyle = 'rgba(180,220,255,.5)';
    X.beginPath();
    X.ellipse(cx, top + 140, 40, 18, 0, 0, 7);
    X.fill();
  } else {
    X.fillStyle = 'rgba(255,230,120,.55)';
    X.beginPath();
    X.moveTo(cx - 30, top + 40);
    X.lineTo(cx + 36, bot - 90);
    X.lineTo(cx - 8, bot - 90);
    X.closePath();
    X.fill();
    X.fillStyle = '#ffe14a';
    X.shadowColor = '#ffe14a';
    X.shadowBlur = 22;
    X.beginPath();
    X.arc(cx, top + 36, 18, 0, 7);
    X.fill();
    X.shadowBlur = 0;
  }
  X.fillStyle = 'rgba(246,237,212,.92)';
  X.fillRect(cx - 170, top + 48, 340, 46);
  X.fillStyle = '#5a3b16';
  X.font = 'bold 32px Palatino,Georgia,serif';
  X.textAlign = 'center';
  X.fillText(label, cx, top + 80);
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

function drawFinish() {
  if (game.cur >= 1 && drawLandmarkFinish()) {
    X.textAlign = 'left';
    return;
  }
  const sw = worldW(),
    top = -vOff(),
    bot = top + worldH(),
    cx = sw * 0.62;
  X.save();
  if (game.cur >= 3) {
    drawLateFinish(sw, top, bot, cx);
    X.restore();
    X.textAlign = 'left';
    return;
  }
  if (game.cur === 0) {
    const g = X.createLinearGradient(cx + 40, 0, sw, 0);
    g.addColorStop(0, 'rgba(196,150,90,0)');
    g.addColorStop(0.35, 'rgba(176,132,78,.55)');
    g.addColorStop(1, 'rgba(120,86,48,.78)');
    X.fillStyle = g;
    X.fillRect(cx - 20, top, sw, bot - top);
    [
      [cx + 240, bot - 80, 48, 18, '#8a6844'],
      [cx + 330, bot - 110, 30, 14, '#6e5034'],
      [cx + 400, bot - 64, 36, 16, '#a07848'],
    ].forEach(([x, y, w, h, c]) => {
      X.fillStyle = c;
      X.beginPath();
      X.ellipse(x, y, w, h, 0, 0, 7);
      X.fill();
    });
    const pillar = (px) => {
      X.fillStyle = '#e6b422';
      X.fillRect(px - 34, top + 230, 68, bot - top - 280);
      X.fillStyle = '#fff1a8';
      X.fillRect(px - 40, top + 210, 80, 28);
      X.fillRect(px - 46, bot - 90, 92, 26);
      X.fillStyle = '#c4842c';
      X.beginPath();
      X.arc(px, top + 250, 16, 0, 7);
      X.fill();
    };
    pillar(cx - 200);
    pillar(cx + 200);
    X.strokeStyle = '#f0c14a';
    X.lineWidth = 26;
    X.lineCap = 'round';
    X.shadowColor = '#ffe98a';
    X.shadowBlur = 30;
    X.beginPath();
    X.moveTo(cx - 200, top + 240);
    X.bezierCurveTo(cx - 200, top + 30, cx + 200, top + 30, cx + 200, top + 240);
    X.stroke();
    X.shadowBlur = 0;
    X.strokeStyle = '#fff6c2';
    X.lineWidth = 8;
    X.stroke();
    X.fillStyle = '#fff1a8';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i * Math.PI) / 8;
      X.beginPath();
      X.arc(cx + Math.cos(a) * 200, top + 150 + Math.sin(a) * 90, 8, 0, 7);
      X.fill();
    }
    X.fillStyle = '#fff8e0';
    X.font = 'bold 42px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.shadowColor = 'rgba(90,50,10,.45)';
    X.shadowBlur = 8;
    X.fillText('The garden gate', cx, top + 88);
    X.shadowBlur = 0;
  } else if (game.cur === 1) {
    const g = X.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(120,190,240,.55)');
    g.addColorStop(1, 'rgba(255,220,140,.35)');
    X.fillStyle = g;
    X.fillRect(-20, top, sw + 40, bot - top);
    ['#e4453a', '#f0a020', '#ffe14a', '#3aaa4a', '#2f7ec4', '#7a4ec4'].forEach((c, i) => {
      X.strokeStyle = c;
      X.lineWidth = 22;
      X.beginPath();
      X.arc(cx, bot - 120, 220 + i * 28, Math.PI, 0);
      X.stroke();
    });
    X.fillStyle = '#7dae5a';
    X.beginPath();
    X.ellipse(cx, bot - 90, 260, 50, 0, 0, 7);
    X.fill();
    X.fillStyle = '#8a5a2a';
    X.fillRect(cx - 110, bot - 230, 220, 70);
    X.beginPath();
    X.moveTo(cx - 130, bot - 230);
    X.lineTo(cx, bot - 310);
    X.lineTo(cx + 130, bot - 230);
    X.fill();
    X.fillStyle = '#fff';
    X.beginPath();
    X.ellipse(cx - 220, top + 180, 22, 12, -0.5, 0, 7);
    X.fill();
    X.strokeStyle = '#3aaa4a';
    X.lineWidth = 4;
    X.beginPath();
    X.moveTo(cx - 200, top + 176);
    X.lineTo(cx - 176, top + 168);
    X.stroke();
    X.fillStyle = '#14344c';
    X.font = 'bold 36px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('The rainbow promise', cx, top + 100);
  } else {
    X.fillStyle = 'rgba(8,14,40,.72)';
    X.fillRect(-30, top - 10, sw + 60, bot - top + 20);
    X.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
      X.globalAlpha = 0.4 + (0.6 * ((i * 17) % 5)) / 5;
      X.beginPath();
      X.arc((i * 137) % sw, top + 40 + ((i * 89) % Math.max(80, bot - top - 80)), (i % 4) + 1, 0, 7);
      X.fill();
    }
    X.globalAlpha = 1;
    X.fillStyle = '#ffe14a';
    X.shadowColor = '#ffe14a';
    X.shadowBlur = 18;
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + (i * Math.PI) / 10;
      X.beginPath();
      X.arc(cx + Math.cos(a) * 210, bot - 280 + Math.sin(a) * 170, i % 2 ? 10 : 16, 0, 7);
      X.fill();
    }
    X.shadowBlur = 0;
    X.fillStyle = '#fff8e4';
    X.font = 'bold 34px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('As many as the stars', cx, top + 110);
  }
  X.restore();
  X.textAlign = 'left';
}

export const GOODK = {
  b: 1,
  f: 1,
  heal: 1,
  col: 1,
  a: 1,
  t: 1,
  rain: 1,
};

export const BADK = {
  sn: 1,
  bee: 1,
  vine: 1,
  storm: 1,
  heat: 1,
  bird: 1,
  hawk: 1,
  deb: 1,
  gust: 1,
  thistle: 1,
  devil: 1,
  pillar: 1,
  burst: 1,
  fall: 1,
  flag: 1,
  curl: 1,
};

export function drawGoodGlow(x, y, r, rare) {
  const px = 1 / vScale(),
    pulse = 0.72 + 0.28 * Math.sin(game.t * 0.14 + (x || 0) * 0.01);
  X.save();
  const g = X.createRadialGradient(x, y, r * 0.15, x, y, r * 1.85);
  if (rare) {
    g.addColorStop(0, 'rgba(255,248,220,.98)');
    g.addColorStop(0.28, 'rgba(255,210,120,' + 0.92 * pulse + ')');
    g.addColorStop(0.55, 'rgba(240,160,70,' + 0.8 * pulse + ')');
    g.addColorStop(0.78, 'rgba(232,140,60,' + 0.55 * pulse + ')');
    g.addColorStop(1, 'rgba(200,110,40,0)');
  } else {
    g.addColorStop(0, 'rgba(255,236,110,.98)');
    g.addColorStop(0.32, 'rgba(255,176,24,.9)');
    g.addColorStop(0.68, 'rgba(255,140,16,' + 0.55 * pulse + ')');
    g.addColorStop(1, 'rgba(200,90,0,0)');
  }
  X.fillStyle = g;
  X.beginPath();
  X.arc(x, y, r * 1.85, 0, 7);
  X.fill();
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

function drawBadRing(x, y, r) {
  const px = 1 / vScale();
  X.save();
  const g = X.createRadialGradient(x, y, r * 0.35, x, y, r * 1.45);
  g.addColorStop(0, 'rgba(226,24,16,0)');
  g.addColorStop(0.5, 'rgba(226,28,18,.35)');
  g.addColorStop(0.74, 'rgba(220,16,10,.9)');
  g.addColorStop(1, 'rgba(180,8,0,0)');
  X.fillStyle = g;
  X.beginPath();
  X.arc(x, y, r * 1.45, 0, 7);
  X.fill();
  X.strokeStyle = '#ff2a1c';
  X.shadowColor = 'rgba(160,0,0,.85)';
  X.shadowBlur = 5 * px;
  X.lineWidth = 8 * px;
  X.beginPath();
  X.arc(x, y, r, 0, 7);
  X.stroke();
  X.restore();
}

export function badSpot(it) {
  if (it.k === 'vine') {
    const c = vineAt(it, 0.85);
    return {
      x: c.x,
      y: c.y,
      r: 22,
    };
  }
  if (it.k === 'bee')
    return {
      x: it.x,
      y: it.y,
      r: 30,
    };
  if (it.k === 'thistle')
    return {
      x: it.x,
      y: GY - (it.h || 40),
      r: 22,
    };
  if (it.k === 'pillar' || it.k === 'devil')
    return {
      x: it.x,
      y: GY - (it.h || 80) * 0.55,
      r: it.k === 'pillar' ? 30 : 24,
    };
  if (it.k === 'heat')
    return {
      x: it.x,
      y: GY - (it.h || 90) * 0.45,
      r: 32,
    };
  if (it.k === 'fall')
    return {
      x: it.x,
      y: it.y0 || it.y,
      r: 24,
    };
  if (it.k === 'storm')
    return {
      x: it.x,
      y: it.y,
      r: 42,
    };
  if (it.k === 'flag')
    return {
      x: it.x,
      y: it.y,
      r: 22,
    };
  if (it.k === 'gust' || it.k === 'burst' || it.k === 'curl')
    return {
      x: it.x,
      y: it.y,
      r: 28,
    };
  if (it.k === 'sn' || it.k === 'bird' || it.k === 'hawk')
    return {
      x: it.x,
      y: it.y,
      r: 26,
    };
  return {
    x: it.x,
    y: it.y || 400,
    r: 24,
  };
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
    if (!BADK[it.k]) continue;
    const sx = it.x - game.cam;
    if (sx < sw + 8 || sx > sw + lead) continue;
    const spot = badSpot(it);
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
