// The Garden of Eden's own hazards, in three sizes:
//   the serpent's bough   a great limb reaching down from the top of the sky: fly under it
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
  BARK = '#7a4a22',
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

/**
 * The serpent's bough. `it.y0` is the top of the sky and `it.len` how far down it reaches;
 * everything from the top down to the serpent's chin is solid.
 */
export function drawBough(it) {
  const L = it.len,
    sway = Math.sin(game.t * 0.05 + (it.phase || 0)) * 10,
    // The limb's middle line, top to tip.
    limb = (u) => ({
      x: bez(-20, -70, 60, 10, u),
      y: bez(-80, L * 0.22, L * 0.42, L * 0.7, u),
    });
  X.save();
  X.translate(it.x - game.cam, it.y0);
  X.lineCap = 'round';
  X.lineJoin = 'round';
  sticker(
    () => {
      X.beginPath();
      X.moveTo(-20, -80);
      X.bezierCurveTo(-70, L * 0.22, 60, L * 0.42, 10, L * 0.7);
    },
    74,
    BARK,
    BARK_INK,
  );
  // Bark lines.
  X.strokeStyle = 'rgba(46,25,10,.45)';
  X.lineWidth = 5;
  for (const dx of [-16, 14]) {
    X.beginPath();
    for (let i = 0; i <= 10; i++) {
      const p = limb(0.08 + i * 0.08);
      i ? X.lineTo(p.x + dx, p.y) : X.moveTo(p.x + dx, p.y);
    }
    X.stroke();
  }
  // Leaves crowd the top, where the limb leaves the tree.
  for (const [lx, ly, r] of [
    [-150, 6, 74],
    [128, 0, 80],
    [-66, 44, 62],
    [62, 50, 58],
    [0, -6, 70],
  ])
    blob(lx, ly, r, r * 0.74, LEAF, '#143d1c');
  X.fillStyle = LEAF_LIGHT;
  for (const [lx, ly] of [
    [-166, -8],
    [112, -14],
    [-76, 30],
    [52, 36],
    [-10, -20],
  ]) {
    X.beginPath();
    X.ellipse(lx, ly, 30, 17, -0.4, 0, 7);
    X.fill();
  }
  // The serpent: three coils across the limb, then the neck hanging off its tip.
  for (const u of [0.34, 0.52, 0.7]) {
    const c = limb(u);
    sticker(
      () => {
        X.beginPath();
        X.moveTo(c.x - 62, c.y - 30);
        X.quadraticCurveTo(c.x, c.y + 34, c.x + 62, c.y - 12);
      },
      40,
      SERPENT,
    );
    X.fillStyle = BELLY;
    X.beginPath();
    X.moveTo(c.x, c.y - 9);
    X.lineTo(c.x + 11, c.y + 6);
    X.lineTo(c.x, c.y + 21);
    X.lineTo(c.x - 11, c.y + 6);
    X.fill();
  }
  const tip = limb(1),
    hx = -46 + sway,
    hy = L - 44;
  sticker(
    () => {
      X.beginPath();
      X.moveTo(tip.x + 30, tip.y - 20);
      X.bezierCurveTo(tip.x + 70, tip.y + 70, hx + 90, hy + 10, hx + 30, hy - 4);
    },
    38,
    SERPENT,
  );
  serpentHead(hx, hy, 0.12 + sway * 0.006);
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
  [84, 0.05, 0.4],
  [96, -0.043, 2.3],
  [116, 0.036, 4.1],
  [66, -0.061, 5.2],
  [122, 0.03, 1.2],
];

/** A swarm of bees: six of them circling one spot, which itself drifts up and down. */
export function drawSwarm(it) {
  const x = it.x - game.cam,
    y = it.y,
    im = ready(IMG.hazBee) ? IMG.hazBee : null;
  // A dusky haze behind the bees, so yellow bees still show against a yellow sky.
  X.fillStyle = 'rgba(70,40,10,.2)';
  X.beginPath();
  X.ellipse(x - 20, y + 6, 150, 96, -0.2, 0, 7);
  X.ellipse(x + 46, y - 22, 110, 80, 0.3, 0, 7);
  X.fill();
  SWARM.forEach(([r, w, a0], i) => {
    const a = a0 + game.t * w,
      bx = x + Math.cos(a) * r * 1.1,
      by = y + Math.sin(a * 1.2) * r * 0.82,
      flap = Math.sin(game.t * 0.8 + i * 1.7);
    X.save();
    X.translate(bx, by);
    if (im) {
      const s = i ? 96 : 128;
      X.scale(1, 1 - Math.abs(flap) * 0.1);
      X.drawImage(im, -s / 2, -s / 2, s, (s * im.height) / im.width);
    } else {
      if (!i) X.scale(1.3, 1.3);
      paintedBee(flap);
    }
    X.restore();
  });
}
