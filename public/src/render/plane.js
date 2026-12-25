// The plane: its sprite, shadow, propeller, trail and crash.
import { game } from '../core/state.js';
import { H, W, X, vScale } from '../core/view.js';
import { GY } from '../data/constants.js';
import { PLANES } from '../data/planes.js';
import { IMG, ready } from '../core/assets.js';
import { G } from '../core/save.js';
import { pullOf } from '../flight/run.js';
import { drawNinjaTrail } from '../flight/story-levels.js';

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

export function pouchOffset() {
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
