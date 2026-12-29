// Eden's hazards that fly:
//   the fruit bird      a great bright bird that flies ahead of the plane, slower than it,
//                       letting fruit fall as it goes. The fruit dropped first has fallen far
//                       by the time the plane arrives and the last is still high, so the
//                       fruit hangs in a slope down the sky: fly under the bird
//   the winged serpent  a small serpent with wings. One by itself is easy to pass; they come
//                       in formations (flight/eden-level.js) that leave one way through
// Like the rest of the garden's hazards each is painted as a sticker (a cream edge and a dark
// outline) in colours the backdrop does not use. Where each is, is worked out from the clock
// alone, so the picture and the touch test (flight/things.js) always agree.
import { game } from '../core/state.js';
import { X } from '../core/view.js';
import { GY } from '../data/constants.js';

const CREAM = '#fffdf2',
  INK = '#35100c';

// ---- the fruit bird ----

/**
 * The bird's flight, in world units and steps (60 a second):
 *   wake    how far ahead of the plane it is when it sets off
 *   speed   how fast it flies (the plane does about 11.5, so the plane catches it up)
 *   first, every, drops   when it lets the first fruit go, the steps between, and how many
 *   pull    how hard a fruit is pulled down
 *   leave   after its last fruit it climbs away out of the top of the sky, this fast
 */
export const BIRD = { wake: 1000, speed: 5.2, first: 10, every: 24, drops: 6, pull: 0.15, leave: 7 };
/** A fruit's size, for the touch test; it is drawn a little larger. */
export const FRUIT_R = 30;
/** Half the bird's body, across and down, for the touch test. */
export const BIRD_BODY = { rx: 86, ry: 46 };

const lastDrop = () => BIRD.first + BIRD.every * (BIRD.drops - 1);

/** Where the bird is: it waits where it was put until it wakes (`it.go`), then flies on ahead. */
export function birdAt(it) {
  if (!it.go) return { x: it.x0, y: it.y, gone: false };
  const tau = game.t - it.go,
    up = Math.max(0, tau - lastDrop() - 16);
  return { x: it.x0 + BIRD.speed * tau, y: it.y - up * BIRD.leave, gone: up * BIRD.leave > 420 };
}

/** The fruit in the air (and, for a moment, burst on the grass): where each is now. */
export function birdFruit(it) {
  if (!it.go) return [];
  const out = [],
    tau = game.t - it.go;
  for (let n = 0; n < BIRD.drops; n++) {
    const at = BIRD.first + BIRD.every * n,
      age = tau - at;
    if (age < 0) break;
    const y = it.y + 56 + (BIRD.pull * age * age) / 2,
      x = it.x0 + BIRD.speed * at - 20;
    if (y < GY - 26) out.push({ x, y, n, turn: age * 0.05 });
    else {
      // How long ago it landed: it lies burst on the grass for half a second.
      const fell = Math.sqrt((2 * (GY - 26 - it.y - 56)) / BIRD.pull),
        since = age - fell;
      if (since < 30) out.push({ x, y: GY - 22, n, splat: since / 30 });
    }
  }
  return out;
}

const FRUITS = ['#e2334a', '#ff8a1f', '#8f3fb5'];

function fruit(x, y, n, turn) {
  X.save();
  X.translate(x, y);
  X.rotate(turn);
  for (const [r, c] of [
    [FRUIT_R + 13, CREAM],
    [FRUIT_R + 7, INK],
    [FRUIT_R + 2, FRUITS[n % 3]],
  ]) {
    X.fillStyle = c;
    X.beginPath();
    X.arc(0, 0, r, 0, 7);
    X.fill();
  }
  X.fillStyle = 'rgba(255,255,255,.55)';
  X.beginPath();
  X.ellipse(-10, -12, 9, 6, -0.6, 0, 7);
  X.fill();
  // A stalk and a leaf.
  X.strokeStyle = INK;
  X.lineWidth = 6;
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(0, -FRUIT_R);
  X.lineTo(4, -FRUIT_R - 14);
  X.stroke();
  X.fillStyle = '#3fa34d';
  X.beginPath();
  X.ellipse(16, -FRUIT_R - 10, 14, 7, -0.4, 0, 7);
  X.fill();
  X.lineWidth = 3;
  X.stroke();
  X.restore();
}

function splat(x, y, n, u) {
  X.save();
  X.globalAlpha = 1 - u;
  X.fillStyle = FRUITS[n % 3];
  for (let i = -2; i <= 2; i++) {
    X.beginPath();
    X.arc(x + i * 26 * (0.6 + u), y - Math.abs(2 - Math.abs(i)) * 16 * u, 13 - Math.abs(i) * 2, 0, 7);
    X.fill();
  }
  X.restore();
}

const BIRD_BODY_COLOUR = '#22262e',
  BIRD_BIB = '#fff7e0',
  BIRD_BEAK = '#ff9a1f',
  BIRD_BEAK_TIP = '#e2334a',
  BIRD_WING = '#3b4a8c';

/** Fills the current path as a sticker: a cream edge, a dark outline, then its colour. */
function stuck(path, colour) {
  X.lineJoin = 'round';
  for (const [w, c] of [
    [22, CREAM],
    [10, INK],
  ]) {
    path();
    X.lineWidth = w;
    X.strokeStyle = c;
    X.stroke();
  }
  path();
  X.fillStyle = colour;
  X.fill();
}

/**
 * The bird: a toucan, flying right (the way the plane flies) with its great beak ahead of
 * it. It is black and white with an orange beak, which nothing in the garden's painting is.
 */
export function drawBird(it) {
  const b = birdAt(it);
  for (const f of birdFruit(it)) {
    if (f.splat != null) splat(f.x - game.cam, f.y, f.n, f.splat);
    else fruit(f.x - game.cam, f.y, f.n, f.turn);
  }
  if (b.gone) return;
  const flap = Math.sin(game.t * 0.3 + it.x0),
    x = b.x - game.cam,
    y = b.y + Math.sin(game.t * 0.16) * 6;
  // The fruit it will let go next, held in its claws.
  const tau = it.go ? game.t - it.go : -1,
    done = it.go ? Math.max(0, Math.floor((tau - BIRD.first) / BIRD.every) + 1) : 0;
  if (done < BIRD.drops) fruit(x - 20, y + 62, done, 0);
  X.save();
  X.translate(x, y);
  // Tail.
  stuck(() => {
    X.beginPath();
    X.moveTo(-60, -8);
    X.lineTo(-150, -30);
    X.lineTo(-140, 6);
    X.lineTo(-156, 30);
    X.lineTo(-60, 20);
    X.closePath();
  }, BIRD_BODY_COLOUR);
  // Body.
  stuck(() => {
    X.beginPath();
    X.ellipse(0, 0, 84, 46, 0.06, 0, 7);
  }, BIRD_BODY_COLOUR);
  // White bib and face.
  X.fillStyle = BIRD_BIB;
  X.beginPath();
  X.ellipse(48, 4, 36, 30, -0.3, 0, 7);
  X.fill();
  // The beak: very big, orange, with a red tip.
  stuck(() => {
    X.beginPath();
    X.moveTo(70, -34);
    X.quadraticCurveTo(150, -56, 196, -6);
    X.quadraticCurveTo(140, 8, 76, 6);
    X.closePath();
  }, BIRD_BEAK);
  X.fillStyle = BIRD_BEAK_TIP;
  X.beginPath();
  X.moveTo(160, -34);
  X.quadraticCurveTo(184, -22, 196, -6);
  X.quadraticCurveTo(176, -2, 158, 0);
  X.closePath();
  X.fill();
  X.strokeStyle = INK;
  X.lineWidth = 4;
  X.beginPath();
  X.moveTo(78, -12);
  X.quadraticCurveTo(140, -14, 190, -8);
  X.stroke();
  // The eye, in a ring of blue.
  X.fillStyle = '#39b8ff';
  X.beginPath();
  X.arc(58, -20, 15, 0, 7);
  X.fill();
  X.fillStyle = INK;
  X.beginPath();
  X.arc(60, -20, 8, 0, 7);
  X.fill();
  X.fillStyle = '#fff';
  X.beginPath();
  X.arc(63, -23, 3, 0, 7);
  X.fill();
  // The wing, beating: up, then down.
  X.save();
  X.translate(-8, -10);
  X.rotate(flap * 0.85);
  stuck(() => {
    X.beginPath();
    X.moveTo(34, 0);
    X.quadraticCurveTo(10, -70, -70, -112);
    X.quadraticCurveTo(-64, -78, -84, -62);
    X.quadraticCurveTo(-60, -44, -70, -22);
    X.quadraticCurveTo(-30, -10, -30, 6);
    X.closePath();
  }, BIRD_WING);
  X.restore();
  X.restore();
}

// ---- the winged serpent ----

/** Half a winged serpent's body, across and down, for the touch test. */
export const WING_BODY = { rx: 58, ry: 32 };

const ease = (u) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

/**
 * Where a winged serpent is. It flies a set pattern about its station (`x0`, `y0`): `rx`
 * and `ry` across and down, at `sp` a step, from `ph`. One that belongs to a tree (`nest`)
 * waits unseen in the leaves until the tree's serpent starts down, then flies out to its
 * station; `out` is how far out it has come, 0 to 1.
 */
export function wingAt(it) {
  const a = game.t * (it.sp || 0) + (it.ph || 0),
    x = it.x0 + (it.rx || 0) * Math.cos(a),
    y = it.y0 + (it.ry || 0) * Math.sin(a);
  if (!it.nest) return { x, y, out: 1 };
  if (!it.nest.go) return { x: it.nest.x, y: it.nest.y0 + 150, out: 0 };
  const u = ease((game.t - it.nest.go - 8 - (it.late || 0)) / 46);
  return { x: it.nest.x + (x - it.nest.x) * u, y: it.nest.y0 + 150 + (y - it.nest.y0 - 150) * u, out: u };
}

const WING_GREEN = '#35b356',
  WING_DARK = '#1c7a39',
  WING_BELLY = '#ffe066',
  WING_SKIN = '#ff8a1f';

/** A small winged serpent, looking left towards the plane. */
export function drawWing(it) {
  const p = wingAt(it);
  if (p.out < 0.04) return;
  const x = p.x - game.cam,
    flap = Math.sin(game.t * 0.42 + it.x0 * 0.01 + (it.ph || 0)),
    wig = game.t * 0.2 + (it.ph || 0);
  X.save();
  X.translate(x, p.y);
  X.scale(p.out, p.out);
  X.lineCap = 'round';
  X.lineJoin = 'round';
  // Its body: a wave from the head (left) to the tail (right).
  const body = () => {
    X.beginPath();
    X.moveTo(-34, 0);
    for (let i = 1; i <= 8; i++) X.lineTo(-34 + i * 13, Math.sin(wig + i * 0.8) * (5 + i * 1.3));
  };
  for (const [w, c] of [
    [48, CREAM],
    [35, INK],
    [26, WING_GREEN],
  ]) {
    body();
    X.lineWidth = w;
    X.strokeStyle = c;
    X.stroke();
  }
  body();
  X.lineWidth = 7;
  X.strokeStyle = WING_BELLY;
  X.setLineDash([10, 16]);
  X.stroke();
  X.setLineDash([]);
  // Two wings, like a bat's, beating.
  for (const side of [-1, 1]) {
    X.save();
    X.translate(2, side * 8);
    X.scale(1, side);
    X.rotate(-0.25 + flap * 0.5 * side);
    X.fillStyle = WING_SKIN;
    X.strokeStyle = INK;
    X.lineWidth = 5;
    X.beginPath();
    X.moveTo(0, 0);
    X.quadraticCurveTo(10, -62, 58, -70);
    X.quadraticCurveTo(46, -50, 50, -34);
    X.quadraticCurveTo(34, -40, 30, -22);
    X.quadraticCurveTo(16, -26, 0, 0);
    X.closePath();
    if (side > 0) X.globalAlpha = 0.9;
    X.fill();
    X.stroke();
    X.restore();
  }
  // The head.
  for (const [r, c] of [
    [33, CREAM],
    [27, INK],
    [22, WING_GREEN],
  ]) {
    X.fillStyle = c;
    X.beginPath();
    X.ellipse(-44, -2, r * 1.15, r * 0.9, 0, 0, 7);
    X.fill();
  }
  X.fillStyle = '#fff36b';
  X.strokeStyle = INK;
  X.lineWidth = 3;
  X.beginPath();
  X.ellipse(-52, -8, 9, 8, 0, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = INK;
  X.beginPath();
  X.ellipse(-54, -8, 3, 7, 0, 0, 7);
  X.fill();
  X.strokeStyle = WING_DARK;
  X.lineWidth = 4;
  X.beginPath();
  X.moveTo(-66, -18);
  X.lineTo(-40, -22);
  X.stroke();
  if (Math.sin(game.t * 0.16 + (it.ph || 0)) > 0.3) {
    X.strokeStyle = '#7a0f18';
    X.lineWidth = 4;
    X.beginPath();
    X.moveTo(-68, 4);
    X.lineTo(-86, 6);
    X.lineTo(-94, 0);
    X.moveTo(-86, 6);
    X.lineTo(-94, 13);
    X.stroke();
  }
  X.restore();
}
