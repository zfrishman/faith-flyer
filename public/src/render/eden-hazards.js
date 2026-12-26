// The Garden of Eden's own hazards, in three sizes:
//   the serpent's tree    a great tree; the serpent hides in its leaves and slides down the
//                         trunk as the plane comes near: fly under it
//   the rearing serpent   rising out of the grass: fly over it
//   the bee swarm         a cloud of bees that drifts up and down: fly round it
// Each is painted like a sticker (a cream edge, then a dark outline) in colours the garden's
// backdrop does not use, so it stands clear of the painting behind it. The sizes here are
// the sizes flight/things.js tests for a touch against.
import { game } from '../core/state.js';
import { X } from '../core/view.js';
import { GY } from '../data/constants.js';
import { IMG, ready } from '../core/assets.js';

const CREAM = '#fffdf2',
  INK = '#35100c',
  SERPENT = '#d8402f',
  SERPENT_DARK = '#a3261d',
  BELLY = '#ffd84a',
  BARK_INK = '#2e190a',
  LEAF = '#2f8a3c',
  LEAF_LIGHT = '#57b85a';

/** Strokes the current path three times: cream edge, dark outline, then its own colour. */
function sticker(path, width, colour, ink = INK) {
  for (const [w, c] of [
    [width + 22, CREAM],
    [width + 9, ink],
    [width, colour],
  ]) {
    path();
    X.lineWidth = w;
    X.strokeStyle = c;
    X.stroke();
  }
}

function blob(x, y, rx, ry, colour, ink = INK, edge = true) {
  if (edge) {
    X.fillStyle = CREAM;
    X.beginPath();
    X.ellipse(x, y, rx + 11, ry + 11, 0, 0, 7);
    X.fill();
  }
  X.fillStyle = ink;
  X.beginPath();
  X.ellipse(x, y, rx + 4.5, ry + 4.5, 0, 0, 7);
  X.fill();
  X.fillStyle = colour;
  X.beginPath();
  X.ellipse(x, y, rx, ry, 0, 0, 7);
  X.fill();
}

/** The serpent's head, looking left towards the plane, with a flicking tongue. */
function serpentHead(x, y, tilt, size = 1) {
  X.save();
  X.translate(x, y);
  X.rotate(tilt);
  X.scale(size, size);
  // Tongue: out for part of each second.
  if (Math.sin(game.t * 0.14) > 0.2) {
    X.strokeStyle = '#7a0f18';
    X.lineWidth = 6;
    X.beginPath();
    X.moveTo(-50, 8);
    X.lineTo(-84, 10);
    X.lineTo(-100, 0);
    X.moveTo(-84, 10);
    X.lineTo(-100, 22);
    X.stroke();
  }
  X.fillStyle = CREAM;
  X.beginPath();
  X.ellipse(0, 0, 70, 49, 0, 0, 7);
  X.fill();
  X.fillStyle = INK;
  X.beginPath();
  X.ellipse(0, 0, 63, 42, 0, 0, 7);
  X.fill();
  X.fillStyle = SERPENT;
  X.beginPath();
  X.ellipse(0, 0, 58, 37, 0, 0, 7);
  X.fill();
  X.fillStyle = BELLY;
  X.beginPath();
  X.ellipse(-8, 20, 40, 13, 0.1, 0, 7);
  X.fill();
  // The eye: large and yellow with a slit, so the head reads as a face from far off.
  X.fillStyle = '#fff36b';
  X.strokeStyle = INK;
  X.lineWidth = 4;
  X.beginPath();
  X.ellipse(-18, -10, 17, 14, -0.2, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = INK;
  X.beginPath();
  X.ellipse(-22, -10, 5, 12, 0, 0, 7);
  X.fill();
  // A frowning brow.
  X.lineWidth = 6;
  X.beginPath();
  X.moveTo(-44, -22);
  X.lineTo(2, -32);
  X.stroke();
  X.restore();
}

/** Yellow diamonds along a serpent's back. `at(u)` gives a point on the body. */
function diamonds(at, n) {
  X.fillStyle = BELLY;
  for (let i = 1; i <= n; i++) {
    const p = at(i / (n + 1));
    X.beginPath();
    X.moveTo(p.x, p.y - 13);
    X.lineTo(p.x + 10, p.y);
    X.lineTo(p.x, p.y + 13);
    X.lineTo(p.x - 10, p.y);
    X.fill();
  }
}

const bez = (a, b, c, d, u) => {
  const o = 1 - u;
  return o * o * o * a + 3 * o * o * u * b + 3 * o * u * u * c + u * u * u * d;
};

/** How far the serpent has slid down its tree: 0 hidden in the leaves, 1 fully down. */
export function treeDrop(it) {
  if (!it.go) return 0;
  const u = Math.max(0, Math.min(1, (game.t - it.go - 12) / 45));
  return u * u * (3 - 2 * u);
}

// How deep the leaves hang below the top of the sky; the serpent hides behind them.
const CANOPY = 215;

/** Where the serpent's chin is: `it.len` below the top once it is all the way down. */
export const treeReach = (it) => CANOPY + (it.len - CANOPY) * treeDrop(it);

/**
 * The great tree. It is scenery: the plane flies in front of its trunk and leaves. The
 * danger is the serpent, which waits out of sight in the leaves and slides down the trunk
 * as the plane comes near. `it.go` is when it started; flight/things.js sets it.
 */
export function drawTree(it) {
  const top = it.y0,
    d = treeDrop(it),
    reach = treeReach(it),
    since = it.go ? game.t - it.go : -1,
    rustle = since >= 0 && since < 40 ? Math.sin(game.t * 1.3) * 7 * (1 - since / 40) : 0;
  X.save();
  X.translate(it.x - game.cam, 0);
  X.lineCap = 'round';
  X.lineJoin = 'round';
  // The trunk, ground to sky, painted as scenery: no cream edge, softer colours.
  X.fillStyle = '#8a5a2e';
  X.strokeStyle = BARK_INK;
  X.lineWidth = 5;
  X.beginPath();
  X.moveTo(-120, GY + 14);
  X.quadraticCurveTo(-58, GY - 40, -52, GY - 200);
  X.lineTo(-44, top + 40);
  X.lineTo(44, top + 40);
  X.lineTo(52, GY - 200);
  X.quadraticCurveTo(58, GY - 40, 124, GY + 14);
  X.closePath();
  X.fill();
  X.stroke();
  X.strokeStyle = 'rgba(46,25,10,.35)';
  X.lineWidth = 5;
  for (const dx of [-22, 4, 26]) {
    X.beginPath();
    X.moveTo(dx, GY - 60);
    X.bezierCurveTo(dx - 10, GY - 400, dx + 10, top + 500, dx, top + 150);
    X.stroke();
  }
  // The serpent, winding down the trunk from the leaves to its head.
  if (d > 0) {
    const y0 = top + 90,
      y1 = top + reach - 70,
      body = (u) => {
        const y = y0 + (y1 - y0) * u;
        return { x: Math.sin((y - top) * 0.02) * 54, y };
      },
      sway = Math.sin(game.t * 0.05 + (it.phase || 0)) * 8;
    sticker(
      () => {
        X.beginPath();
        for (let i = 0; i <= 24; i++) {
          const p = body(i / 24);
          i ? X.lineTo(p.x, p.y) : X.moveTo(p.x, p.y);
        }
        X.quadraticCurveTo(30, y1 + 50, -20 + sway, top + reach - 40);
      },
      40,
      SERPENT,
    );
    diamonds(body, Math.max(1, Math.round((y1 - y0) / 80)));
    serpentHead(-34 + sway, top + reach - 44, 0.12 + sway * 0.006);
  }
  // The leaves, over the top of the trunk and the serpent's hiding place.
  X.translate(rustle, top);
  X.scale(1.35, 1.35);
  X.translate(0, -top);
  for (const [lx, ly, r] of [
    [-300, 40, 120],
    [300, 30, 126],
    [-170, 96, 104],
    [170, 100, 100],
    [-60, 20, 130],
    [90, 10, 124],
    [0, 104, 96],
  ])
    blob(lx, top + ly, r, r * 0.72, LEAF, '#143d1c', false);
  X.fillStyle = LEAF_LIGHT;
  for (const [lx, ly] of [
    [-320, 10],
    [270, 0],
    [-180, 70],
    [150, 76],
    [-80, -10],
    [70, -18],
    [-10, 84],
  ]) {
    X.beginPath();
    X.ellipse(lx, top + ly, 44, 24, -0.4, 0, 7);
    X.fill();
  }
  // Fruit.
  for (const [fx, fy] of [
    [-250, 96],
    [-110, 150],
    [120, 158],
    [250, 90],
    [20, 60],
  ]) {
    X.fillStyle = '#143d1c';
    X.beginPath();
    X.arc(fx, top + fy, 21, 0, 7);
    X.fill();
    X.fillStyle = '#f2b632';
    X.beginPath();
    X.arc(fx, top + fy, 17, 0, 7);
    X.fill();
  }
  // Leaves shaken loose as the serpent starts down.
  if (since >= 0 && since < 70) {
    X.fillStyle = LEAF_LIGHT;
    X.strokeStyle = '#143d1c';
    X.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      X.beginPath();
      X.ellipse(
        -150 + i * 62 + Math.sin(since * 0.1 + i) * 16,
        top + 170 + since * (3 + (i % 3)),
        15,
        8,
        since * 0.07 + i,
        0,
        7,
      );
      X.fill();
      X.stroke();
    }
  }
  X.restore();
}

/**
 * The serpent rearing out of the grass. `it.h` is how high it stands above the ground;
 * everything from the ground up to the top of its head is solid.
 */
export function drawRear(it) {
  const h = it.h,
    sway = Math.sin(game.t * 0.06 + (it.phase || 0)) * 14,
    body = (u) => ({
      x: bez(70, -90, 90 + sway, -10 + sway, u),
      y: bez(10, -h * 0.3, -h * 0.55, -h + 62, u),
    });
  X.save();
  X.translate(it.x - game.cam, GY);
  X.lineCap = 'round';
  X.lineJoin = 'round';
  sticker(
    () => {
      X.beginPath();
      X.moveTo(70, 10);
      X.bezierCurveTo(-90, -h * 0.3, 90 + sway, -h * 0.55, -10 + sway, -h + 62);
    },
    50,
    SERPENT,
  );
  // A darker underside line and the diamonds give the body its roundness.
  X.strokeStyle = SERPENT_DARK;
  X.lineWidth = 12;
  X.beginPath();
  for (let i = 0; i <= 12; i++) {
    const p = body(i / 12);
    i ? X.lineTo(p.x + 14, p.y + 6) : X.moveTo(p.x + 14, p.y + 6);
  }
  X.stroke();
  diamonds(body, 6);
  serpentHead(-22 + sway, -h + 48, -0.1 + sway * 0.004, 1.12);
  // Grass the serpent rises from.
  for (let i = -4; i <= 4; i++) {
    const gx = 30 + i * 30,
      gh = 54 + ((i * 37) & 31);
    X.fillStyle = i % 2 ? '#2f8a3c' : '#1f6a2f';
    X.strokeStyle = '#143d1c';
    X.lineWidth = 3;
    X.beginPath();
    X.moveTo(gx - 20, 22);
    X.quadraticCurveTo(gx - 6, -gh * 0.5, gx + i * 3, -gh);
    X.quadraticCurveTo(gx + 8, -gh * 0.4, gx + 20, 22);
    X.closePath();
    X.fill();
    X.stroke();
  }
  X.restore();
}

function paintedBee(flap) {
  X.fillStyle = CREAM;
  X.beginPath();
  X.ellipse(0, 0, 36, 28, 0, 0, 7);
  X.fill();
  X.fillStyle = 'rgba(255,255,255,.95)';
  X.strokeStyle = '#3a2414';
  X.lineWidth = 3;
  for (const s of [-1, 1]) {
    X.beginPath();
    X.ellipse(s * 12, -22 - flap * s * 5, 17, 9, s * 0.6, 0, 7);
    X.fill();
    X.stroke();
  }
  X.fillStyle = '#3a2414';
  X.beginPath();
  X.ellipse(0, 0, 29, 21, 0, 0, 7);
  X.fill();
  X.fillStyle = '#ffcf2e';
  X.beginPath();
  X.ellipse(0, 0, 25, 17, 0, 0, 7);
  X.fill();
  X.fillStyle = '#3a2414';
  X.fillRect(-10, -16, 7, 32);
  X.fillRect(5, -15, 7, 30);
  X.beginPath();
  X.arc(-19, -3, 3.4, 0, 7);
  X.fill();
}

// How the swarm's bees circle its middle: [distance, turns per second-ish, start angle].
const SWARM = [
  [0, 0, 0],
  [100, 0.05, 0.4],
  [116, -0.043, 2.3],
  [142, 0.036, 4.1],
  [78, -0.061, 5.2],
  [150, 0.03, 1.2],
  [128, -0.034, 3.2],
  [60, 0.07, 0.1],
  [146, 0.041, 5.9],
];

/** A swarm of bees: nine of them circling one spot, which itself drifts up and down. */
export function drawSwarm(it) {
  const x = it.x - game.cam,
    y = it.y,
    im = ready(IMG.hazBee) ? IMG.hazBee : null;
  // A dark haze behind the bees, so the swarm reads as one big thing and yellow bees
  // still show against a yellow sky.
  for (const [grow, colour] of [
    [12, 'rgba(255,253,242,.95)'],
    [0, 'rgba(58,34,14,.72)'],
  ]) {
    X.fillStyle = colour;
    X.beginPath();
    X.ellipse(x - 24, y + 8, 196 + grow, 128 + grow, -0.2, 0, 7);
    X.fill();
    X.beginPath();
    X.ellipse(x + 56, y - 28, 150 + grow, 108 + grow, 0.3, 0, 7);
    X.fill();
  }
  SWARM.forEach(([r, w, a0], i) => {
    const a = a0 + game.t * w,
      bx = x + Math.cos(a) * r * 1.1,
      by = y + Math.sin(a * 1.2) * r * 0.82,
      flap = Math.sin(game.t * 0.8 + i * 1.7);
    X.save();
    X.translate(bx, by);
    if (im) {
      const s = i ? 118 : 160;
      X.scale(1, 1 - Math.abs(flap) * 0.1);
      X.drawImage(im, -s / 2, -s / 2, s, (s * im.height) / im.width);
    } else {
      X.scale(i ? 1.25 : 1.6, i ? 1.25 : 1.6);
      paintedBee(flap);
    }
    X.restore();
  });
}
