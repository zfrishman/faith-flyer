// The plane: its sprite, shadow, propeller, trail and crash.
import { pilotOf } from '../data/pilots.js';
import { drawPilot } from './pilot.js';
import { game } from '../core/state.js';
import { H, W, X, vScale } from '../core/view.js';
import { GY } from '../data/constants.js';
import { floorY, overWater } from '../flight/floor.js';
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

/** Every plane's picture is drawn at this share of its listed size, to leave more sky round it. */
const PLANE_SCALE = 0.8;

function planeVis() {
  // On a tablet the plane is drawn a fifth larger than its listed size allows for, so it is
  // not lost on the big screen; on a phone it is enlarged further, below, to stay readable.
  if (Math.min(W, H) >= 700) return 1.35;
  const screen = 136 * vScale();
  return Math.max(1, Math.min(2.4, 82 / Math.max(8, screen)));
}

/**
 * Half the length of the plane as it is drawn right now, in world units: from its middle to
 * its nose. Hazards are tested against this, so a touch on screen is a touch in the game
 * whatever the plane and whatever the size of the screen.
 */
export function planeHalfLength() {
  return (PLANE_W * PLANE_SCALE * planeVis()) / 2;
}

export function drawPlaneShadow() {
  if (!game.P || game.st === 'aim' || overWater(game.P.x)) return; // no shadow lies on the waves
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

/** Every plane's picture is drawn this wide, whatever its shape: one length for all, and the length hazards are tested against. */
const PLANE_W = 200;

// Every plane wears a cream edge, like a sticker, so it stands clear of whatever is painted
// behind it: sand, sheep, a crowd. A pale plane has a thin dark edge inside that as well.
// The edged picture is made once per plane and kept.
const outlinedPics = new Map();
const STICKER = '#fffdf2';

function silhouette(im, color) {
  const shape = document.createElement('canvas');
  shape.width = im.width;
  shape.height = im.height;
  const sg = shape.getContext('2d');
  sg.drawImage(im, 0, 0);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = color;
  sg.fillRect(0, 0, im.width, im.height);
  return shape;
}

function outlined(im, color) {
  let pic = outlinedPics.get(im);
  if (pic) return pic;
  const inner = color ? Math.max(2, Math.round(im.width * 0.012)) : 0,
    edge = inner + Math.max(3, Math.round(im.width * 0.02));
  // The edge is part of the picture, so the result keeps the picture's proportions.
  pic = document.createElement('canvas');
  pic.width = im.width;
  pic.height = im.height;
  const g = pic.getContext('2d');
  const k = (im.width - 2 * edge) / im.width;
  g.translate(edge, (im.height * (1 - k)) / 2);
  g.scale(k, k);
  const ring = (shape, r) => {
    for (let a = 0; a < 24; a++)
      g.drawImage(shape, (Math.cos((a * Math.PI) / 12) * r) / k, (Math.sin((a * Math.PI) / 12) * r) / k);
  };
  ring(silhouette(im, STICKER), edge);
  if (inner) ring(silhouette(im, color), inner);
  g.drawImage(im, 0, 0);
  outlinedPics.set(im, pic);
  return pic;
}

export function drawPlane() {
  const im = IMG.planes[G.fly] || IMG.planes[0];
  const plane = PLANES[G.fly | 0] || PLANES[0];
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
  X.scale(planeVis() * PLANE_SCALE, planeVis() * PLANE_SCALE);
  X.shadowColor = 'rgba(24,16,8,.75)';
  X.shadowBlur = 8;
  X.shadowOffsetY = 6;
  // Until the plane's picture has loaded, a simple painted plane stands in for it.
  if (!ready(im)) {
    drawRedBiplane();
    X.shadowBlur = 0;
    X.shadowOffsetY = 0;
    spinProp(150, 70);
  } else {
    const w = PLANE_W,
      h = (w * im.height) / Math.max(1, im.width);
    X.drawImage(outlined(im, plane.outline), -w * 0.5, -h * 0.5, w, h);
    X.shadowBlur = 0;
    X.shadowOffsetY = 0;
    if (plane.seat) seatPilot(plane.seat, w, h);
    if (plane.prop !== false) spinProp(w, h);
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

/**
 * The chosen child, in a plane with an open cockpit: head and shoulders above the cockpit's
 * rim, and nothing of them below it. `w` and `h` are the size the plane's picture is drawn.
 */
function seatPilot(seat, w, h) {
  const x = -w * 0.5 + seat.x * w,
    rim = -h * 0.5 + seat.y * h,
    r = h * seat.r;
  X.save();
  X.beginPath();
  X.rect(x - r * 4, rim - r * 4, r * 8, r * 4 + 1);
  X.clip();
  drawPilot(X, pilotOf(G.pilot), x, rim - r * 0.72, r, true);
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

/** Draws what the plane leaves behind, as its record's `wake` describes. */
export function drawTrail() {
  const plane = PLANES[G.fly | 0] || PLANES[0],
    wake = plane.wake || {};
  if (wake.ninja) {
    drawNinjaTrail();
    return;
  }
  if (game.trail.length < 2 || game.st !== 'fly') return;
  const col = plane.trail || '#fff',
    last = game.trail[game.trail.length - 1];
  X.save();
  X.lineCap = 'round';
  const line = (off) => {
    X.beginPath();
    game.trail.forEach((p, i) => {
      const x = p.x - game.cam - 24,
        y = p.y + off;
      i ? X.lineTo(x, y) : X.moveTo(x, y);
    });
    X.stroke();
  };
  if (wake.ribbons)
    for (const [color, width, off, alpha] of wake.ribbons) {
      X.strokeStyle = color;
      X.globalAlpha = alpha;
      X.lineWidth = width;
      line(off);
    }
  if (wake.puff) {
    X.fillStyle = wake.puff;
    X.beginPath();
    X.arc(last.x - game.cam - 40, last.y, 5, 0, 7);
    X.fill();
  }
  if (wake.bubbles) {
    X.strokeStyle = wake.bubbles;
    X.globalAlpha = 0.8;
    for (let i = 0; i < 4; i++) {
      X.beginPath();
      X.arc(last.x - game.cam - 30 - i * 16, last.y + Math.sin(game.t * 0.3 + i) * 6, 4 + i, 0, 7);
      X.stroke();
    }
  }
  if (wake.sparkles)
    game.trail.forEach((p, i) => {
      X.fillStyle = wake.sparkles[(i + 1) % 2];
      X.beginPath();
      X.arc(p.x - game.cam - 18 - i * 6, p.y + Math.sin(game.t * 0.4 + i) * 7, 3 + (i % 3), 0, 7);
      X.fill();
    });
  if (!wake.ribbons && !wake.bubbles) {
    // The plain trail: two thin lines in the plane's colour.
    X.strokeStyle = col;
    X.globalAlpha = 0.7;
    X.lineWidth = wake.twin || 2;
    line(-8);
    line(8);
    if (wake.dot) {
      X.fillStyle = col;
      X.beginPath();
      X.arc(last.x - game.cam - 36, last.y + Math.sin(game.t * 0.4) * 5, 2.5, 0, 7);
      X.fill();
    }
  }
  X.restore();
}

export function drawCrash() {
  if (game.st !== 'bump' || !game.P.wings) return;
  X.fillStyle = 'rgba(222,190,130,.72)';
  X.beginPath();
  X.ellipse(game.P.x - game.cam, floorY(game.P.x) - 2, 50 + game.P.bump * 70, 18, 0, 0, 7);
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
