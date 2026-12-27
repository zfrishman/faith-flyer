// The Garden of Eden's own hazards, in three sizes:
//   the serpent's tree    a great tree; the serpent hides in its leaves and slides down the
//                         trunk as the plane comes near: fly under it
//   the rearing serpent   rising out of the grass: fly over it
//   the growing grass     a stretch of grass that shoots up as the plane nears: stay above it
//   the bee swarm         a cloud of bees that drifts up and down: fly round it
// Each is painted like a sticker (a cream edge, then a dark outline) in colours the garden's
// backdrop does not use, so it stands clear of the painting behind it. The sizes here are
// the sizes flight/things.js tests for a touch against.
import { game } from '../core/state.js';
import { X } from '../core/view.js';
import { GY } from '../data/constants.js';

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

/** One cross bee, facing left: thick dark outline, frowning brow, red eye, sting behind. */
function angryBee(flap) {
  const INK = '#2a1608';
  X.lineJoin = 'round';
  // wings
  X.fillStyle = 'rgba(235,246,255,.96)';
  X.strokeStyle = INK;
  X.lineWidth = 3.5;
  for (const s of [-1, 1]) {
    X.beginPath();
    X.ellipse(4 + s * 11, -24 - flap * s * 6, 19, 10, s * 0.55, 0, 7);
    X.fill();
    X.stroke();
  }
  // sting
  X.fillStyle = INK;
  X.beginPath();
  X.moveTo(28, -6);
  X.lineTo(48, 0);
  X.lineTo(28, 6);
  X.closePath();
  X.fill();
  // body: a white edge, then the dark outline, then yellow and stripes
  X.fillStyle = '#fff';
  X.beginPath();
  X.ellipse(0, 0, 37, 27, 0, 0, 7);
  X.fill();
  X.fillStyle = INK;
  X.beginPath();
  X.ellipse(0, 0, 33, 23, 0, 0, 7);
  X.fill();
  X.fillStyle = '#ffc61a';
  X.beginPath();
  X.ellipse(0, 0, 28, 18, 0, 0, 7);
  X.fill();
  X.save();
  X.beginPath();
  X.ellipse(0, 0, 28, 18, 0, 0, 7);
  X.clip();
  X.fillStyle = INK;
  X.fillRect(-4, -20, 9, 40);
  X.fillRect(13, -20, 9, 40);
  X.restore();
  // a red eye under a slanted brow
  X.fillStyle = '#fff';
  X.beginPath();
  X.arc(-17, -2, 7, 0, 7);
  X.fill();
  X.fillStyle = '#d81e1e';
  X.beginPath();
  X.arc(-19, -1, 4, 0, 7);
  X.fill();
  X.strokeStyle = INK;
  X.lineWidth = 5;
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(-29, -6);
  X.lineTo(-9, -14);
  X.stroke();
}

/**
 * A swarm of bees: nine of them circling one spot, which itself drifts up and down. There is
 * nothing behind them: each bee carries its own outline, and red buzz marks flicker round the
 * swarm so it reads as trouble.
 */
export function drawSwarm(it) {
  const x = it.x - game.cam,
    y = it.y;
  X.save();
  X.strokeStyle = '#d81e1e';
  X.lineWidth = 6;
  X.lineCap = 'round';
  X.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.4,
      on = Math.sin(game.t * 0.3 + i * 1.9);
    if (on < -0.2) continue;
    const r = 205 + on * 10,
      cx = x + Math.cos(a) * r * 1.05,
      cy = y + Math.sin(a) * r * 0.74;
    X.globalAlpha = 0.55 + on * 0.4;
    X.save();
    X.translate(cx, cy);
    X.rotate(a + Math.PI / 2);
    X.beginPath();
    X.moveTo(-22, 0);
    X.lineTo(-11, -10);
    X.lineTo(0, 0);
    X.lineTo(11, -10);
    X.lineTo(22, 0);
    X.stroke();
    X.restore();
  }
  X.restore();
  SWARM.forEach(([r, w, a0], i) => {
    const a = a0 + game.t * w,
      bx = x + Math.cos(a) * r * 1.1,
      by = y + Math.sin(a * 1.2) * r * 0.82,
      flap = Math.sin(game.t * 0.8 + i * 1.7),
      k = i ? 1.35 : 1.8;
    X.save();
    X.translate(bx, by);
    X.scale(k, k);
    angryBee(flap);
    X.restore();
  });
}

// ---- the growing grass ----

const PETALS = ['#ff7eb6', '#ffffff', '#b99cf0', '#ffb347'];

/** One flower: five petals round a yellow middle, outlined, `r` across its petals. */
function bloom(x, y, r, colour, turn) {
  X.save();
  X.translate(x, y);
  X.rotate(turn);
  X.fillStyle = colour;
  X.strokeStyle = '#3a1a2a';
  X.lineWidth = Math.max(2, r * 0.14);
  for (let i = 0; i < 5; i++) {
    X.rotate((Math.PI * 2) / 5);
    X.beginPath();
    X.ellipse(0, -r * 0.62, r * 0.36, r * 0.5, 0, 0, 7);
    X.fill();
    X.stroke();
  }
  X.fillStyle = '#ffd23c';
  X.beginPath();
  X.arc(0, 0, r * 0.34, 0, 7);
  X.fill();
  X.stroke();
  X.restore();
}

/**
 * What grows out of the grass, each with a job:
 *   thorn tips   dark red points on the blades: this grass is sharp
 *   blossoms     small flowers that open among the blades as it grows, for depth
 *   crest blooms a tall flower on a stem at each high point (the top of the hill, each
 *                stair, both ends of a wall), so the height to clear is marked by something
 *   seeds        a puff of petals thrown up while it is shooting up: it is moving, look out
 */
function grassGrowth(it, topAt, grown, n) {
  X.save();
  // Thorn tips on every other near blade.
  X.fillStyle = '#a3261d';
  X.strokeStyle = '#0f3a17';
  X.lineWidth = 3;
  for (let i = 0; i <= n; i += 2) {
    const bx = (i / n) * it.w,
      tall = topAt(bx) * (0.86 + 0.14 * Math.abs(Math.sin(i * 12.9 + 4.1))),
      lean = Math.sin(game.t * 0.07 + i * 0.9 + 1) * (8 + grown * 16) + (i % 2 ? 10 : -10);
    X.beginPath();
    X.moveTo(bx + lean, -tall - 4);
    X.lineTo(bx + lean * 0.8 - 7, -tall * 0.9);
    X.lineTo(bx + lean * 0.8 + 7, -tall * 0.9);
    X.closePath();
    X.fill();
    X.stroke();
  }
  // Blossoms: they open one after another once the grass is most of the way up.
  for (let i = 1; i < n; i += 3) {
    const bx = ((i + 0.3) / n) * it.w,
      open = Math.max(0, Math.min(1, grown * 2.4 - 0.9 - (i % 4) * 0.12));
    if (!open) continue;
    const up = topAt(bx) * (0.42 + 0.34 * Math.abs(Math.sin(i * 7.3))),
      sway = Math.sin(game.t * 0.06 + i) * 7;
    bloom(bx + sway, -up, 20 * open, PETALS[i % PETALS.length], i + Math.sin(game.t * 0.04 + i) * 0.2);
  }
  // Crest blooms: a tall flower standing at each high point, its head level with the top.
  const crests = it.mode === 'hill' ? [0.5] : it.mode === 'stairs' ? [0.17, 0.5, 0.84] : [0.08, 0.92];
  crests.forEach((u, i) => {
    const bx = u * it.w,
      top = topAt(bx),
      open = Math.max(0, Math.min(1, grown * 2 - 0.7)),
      sway = Math.sin(game.t * 0.05 + i * 2) * 9;
    if (!open) return;
    X.strokeStyle = '#0f3a17';
    X.lineWidth = 9;
    X.beginPath();
    X.moveTo(bx, -top * 0.5);
    X.quadraticCurveTo(bx + sway * 0.4, -top * 0.8, bx + sway, -top + 6);
    X.stroke();
    X.strokeStyle = '#3fae3a';
    X.lineWidth = 5;
    X.stroke();
    bloom(bx + sway, -top + 6, 40 * open, i % 2 ? '#ffffff' : '#ff7eb6', game.t * 0.01 + i);
  });
  // Seeds and petals thrown up while it grows, drifting off afterwards.
  if (it.go) {
    const age = game.t - it.go - 8;
    if (age > 0 && age < 150)
      for (let i = 0; i < 14; i++) {
        const u = (i * 0.618) % 1,
          bx = u * it.w,
          rise = Math.min(1, age / 60),
          y = -topAt(bx) - 20 - rise * (60 + (i % 5) * 26) - Math.max(0, age - 60) * 0.6,
          x = bx + Math.sin(age * 0.05 + i * 1.7) * 26 + Math.max(0, age - 40) * 0.5;
        X.globalAlpha = Math.max(0, Math.min(1, age / 12, (150 - age) / 60));
        X.fillStyle = i % 3 ? PETALS[i % PETALS.length] : '#fffdf2';
        X.strokeStyle = '#3a1a2a';
        X.lineWidth = 2;
        X.beginPath();
        X.ellipse(x, y, 9, 5, age * 0.08 + i, 0, 7);
        X.fill();
        X.stroke();
      }
  }
  X.restore();
}

/** How tall the grass stands before the plane comes near. */
const GRASS_LOW = 46;

/** 0 while the grass is short, 1 once it has shot up. It starts a moment after `it.go`. */
function grassGrow(it) {
  if (!it.go) return 0;
  const u = Math.max(0, Math.min(1, (game.t - it.go - 8) / 50));
  return u * u * (3 - 2 * u);
}

/**
 * How tall the grass is `u` of the way along it (0 to 1), in units. Its `mode` is what it does:
 *   wall   one height all along, and it stays up
 *   hill   low at both ends and tallest in the middle
 *   pulse  one height all along that sinks and rises again, so it can be timed
 *   stairs three steps, each taller than the last
 */
function grassHeight(it, u) {
  const g = grassGrow(it);
  let share = grassShare(it.mode, u);
  if (it.mode === 'pulse' && it.go) share = 0.66 + 0.34 * Math.cos((game.t - it.go - 58) * 0.05);
  return GRASS_LOW + (it.h * share - GRASS_LOW) * g;
}

/** The share of its full height that grass of this `mode` reaches `u` of the way along it. */
export function grassShare(mode, u) {
  if (mode === 'hill') return 0.3 + 0.7 * Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
  if (mode === 'stairs') return u < 0.34 ? 0.55 : u < 0.67 ? 0.78 : 1;
  return 1;
}

/** The height on screen of the top of the grass at world position `x`: the plane must stay above it. */
export const grassTop = (it, x = it.x + (it.w || 0) / 2) => GY - grassHeight(it, (x - it.x) / (it.w || 1));

/**
 * A stretch of tall, sharp grass: a row of pointed blades with dark outlines, swaying, that
 * grows from ankle height to half the sky as the plane comes near. A pale line runs along the
 * tops so the height to clear is plain.
 */
export function drawGrass(it) {
  const x0 = it.x - game.cam,
    topAt = (bx) => grassHeight(it, bx / it.w),
    grown = grassGrow(it),
    n = Math.max(6, Math.round(it.w / 30));
  X.save();
  X.translate(x0, GY + 6);
  X.lineJoin = 'round';
  // The far row is darker and a little shorter; the near row is bright.
  for (const [row, fill, edge, scale] of [
    [0, '#1f6b2c', '#0f3a17', 0.86],
    [1, '#3fae3a', '#0f3a17', 1],
  ]) {
    X.fillStyle = fill;
    X.strokeStyle = edge;
    X.lineWidth = 4;
    for (let i = 0; i <= n; i++) {
      const bx = ((i + (row ? 0 : 0.5)) / n) * it.w,
        tall = topAt(bx) * scale * (0.86 + 0.14 * Math.abs(Math.sin(i * 12.9 + row * 4.1))),
        lean = Math.sin(game.t * 0.07 + i * 0.9 + row) * (8 + grown * 16) + (i % 2 ? 10 : -10),
        half = 17;
      X.beginPath();
      X.moveTo(bx - half, 0);
      X.quadraticCurveTo(bx - half * 0.6 + lean * 0.3, -tall * 0.6, bx + lean, -tall);
      X.quadraticCurveTo(bx + half * 0.6 + lean * 0.3, -tall * 0.6, bx + half, 0);
      X.closePath();
      X.fill();
      X.stroke();
    }
  }
  // Lighter streaks down the near blades, and the pale line along the top once it is growing.
  X.strokeStyle = 'rgba(190,240,150,.75)';
  X.lineWidth = 3;
  for (let i = 0; i <= n; i += 2) {
    const bx = (i / n) * it.w;
    X.beginPath();
    X.moveTo(bx, -6);
    X.lineTo(bx + 2, -topAt(bx) * 0.55);
    X.stroke();
  }
  grassGrowth(it, topAt, grown, n);
  if (grown > 0.05) {
    X.globalAlpha = grown * 0.9;
    X.strokeStyle = '#fffdf2';
    X.lineWidth = 5;
    X.setLineDash([18, 14]);
    X.beginPath();
    for (let i = 0; i <= 16; i++) {
      const bx = (i / 16) * it.w;
      i ? X.lineTo(bx, -topAt(bx) - 10) : X.moveTo(bx, -topAt(bx) - 10);
    }
    X.stroke();
  }
  X.restore();
}
