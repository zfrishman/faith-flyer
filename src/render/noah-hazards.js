// Noah's Ark's own hazards and weather:
//   the storm cloud    a great dark cloud that is solid itself and throws lightning down
//                      from its belly. Some hang high (fly under the lightning), some sit low
//                      with lightning to the water (fly over the cloud)
//   the flood          a cloudburst the height of the sky that presses the plane down; the
//                      ground ends here and water covers it for the rest of the flight
//   the sea creatures  three sharks and a whale: a fin (or a spout) at the surface that
//                      leaps in an arc as the plane comes near and dives back. Its colour
//                      says how high: be above its leap
//   the water          drawn over the bottom of the world from the flood onward
//   the weather        the sky darkening behind everything, and rain in front
// Painted like Eden's hazards, as stickers (a cream edge, then a dark outline). The sizes
// here are the sizes flight/things.js tests for a touch against.
import { game } from '../core/state.js';
import { X, vOff, worldH } from '../core/view.js';
import { GY } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { seaLevel, seaSpan, surfaceY } from '../flight/floor.js';

const CREAM = '#fffdf2',
  INK = '#1c2238',
  CLOUD = '#55648a',
  CLOUD_LIGHT = '#7f8fb5',
  CLOUD_DARK = '#39445f',
  BOLT = '#ffe14a',
  SEA_INK = '#123f66',
  SEA = ['#1d6aa8', '#2b86c8', '#46a6e2'];

const clamp01 = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => {
  u = clamp01(u);
  return u * u * (3 - 2 * u);
};

// --- The storm cloud ---------------------------------------------------------------------

/** How wide and tall a storm cloud is. Its `y` is its middle. */
export function cloudSize(it) {
  const w = it.w || 320;
  return { w, h: w * 0.46 };
}

/** Where its lightning starts: just inside the cloud's belly. */
export const boltTop = (it) => it.y + cloudSize(it).h * 0.2;

// The cloud's lumps, as shares of its width: x, y, radius.
const LUMPS = [
  [-0.33, 0.06, 0.17],
  [-0.13, -0.1, 0.24],
  [0.13, -0.07, 0.22],
  [0.34, 0.07, 0.16],
  [0, 0.1, 0.2],
];

/**
 * A storm cloud. `mode` is what its lightning is doing: 'bolt' (striking: the lightning is
 * solid), 'warn' (about to: the belly glows and a thin line shows where) or 'calm'.
 */
export function drawStormCloud(it, x, mode) {
  const { w, h } = cloudSize(it),
    t = game.t;
  X.save();
  X.translate(x, it.y);
  // Lightning first, so the cloud sits over where it starts.
  const len = it.boltLen || 0;
  if (len > 0 && mode === 'warn') {
    X.strokeStyle = 'rgba(255,240,150,' + (0.35 + 0.3 * Math.sin(t * 0.7)) + ')';
    X.lineWidth = 10;
    X.setLineDash([26, 22]);
    X.beginPath();
    X.moveTo(0, h * 0.2);
    X.lineTo(0, len);
    X.stroke();
    X.setLineDash([]);
  }
  if (len > 0 && mode === 'bolt') {
    // The zigzag is redrawn every few steps, so it crackles.
    const flick = Math.floor(t / 4),
      steps = Math.max(3, Math.round(len / 78)),
      jag = (i) =>
        i === 0 || i === steps ? 0 : ((((flick + i) * 37) % 7) / 6 - 0.5) * 30 + (i % 2 ? 26 : -26);
    const path = () => {
      X.beginPath();
      X.moveTo(0, h * 0.2);
      for (let i = 1; i <= steps; i++) X.lineTo(jag(i), h * 0.2 + ((len - h * 0.2) * i) / steps);
    };
    X.lineJoin = 'round';
    X.lineCap = 'round';
    for (const [lw, c] of [
      [40, 'rgba(255,246,190,.35)'],
      [26, INK],
      [17, BOLT],
      [6, '#fffbe0'],
    ]) {
      path();
      X.lineWidth = lw;
      X.strokeStyle = c;
      X.stroke();
    }
    // Sparks where it lands.
    for (let i = 0; i < 5; i++) {
      const a = ((flick * 53 + i * 71) % 100) / 100;
      X.fillStyle = i % 2 ? BOLT : '#fff';
      X.beginPath();
      X.arc((a - 0.5) * 110, len - 6 - ((i * 13 + flick * 7) % 26), 7 + (i % 3) * 3, 0, 7);
      X.fill();
    }
  }
  // The cloud: every lump drawn as a cream disc, then all as dark discs, then in colour, so
  // the outline runs round the whole shape.
  const sway = Math.sin(t * 0.05 + it.x * 0.01) * 4;
  X.translate(0, sway);
  for (const [grow, colour] of [
    [13, CREAM],
    [6, INK],
    [0, CLOUD],
  ])
    for (const [lx, ly, lr] of LUMPS) {
      X.fillStyle = colour;
      X.beginPath();
      X.arc(lx * w, ly * w, lr * w + grow, 0, 7);
      X.fill();
    }
  // Light on its shoulders, shadow in its belly (yellow when about to strike).
  X.fillStyle = CLOUD_LIGHT;
  for (const [lx, ly, lr] of LUMPS.slice(1, 3)) {
    X.beginPath();
    X.arc(lx * w - lr * w * 0.18, ly * w - lr * w * 0.22, lr * w * 0.62, 0, 7);
    X.fill();
  }
  const hot = mode === 'bolt' || (mode === 'warn' && Math.sin(t * 0.7) > 0);
  X.fillStyle = hot ? '#f2d24a' : CLOUD_DARK;
  X.beginPath();
  X.ellipse(0, h * 0.2, w * 0.36, h * 0.13, 0, 0, 7);
  X.fill();
  // An angry face, so it reads as something to keep away from.
  for (const side of [-1, 1]) {
    X.fillStyle = '#fff';
    X.strokeStyle = INK;
    X.lineWidth = 4;
    X.beginPath();
    X.ellipse(side * w * 0.1, -h * 0.08, w * 0.05, w * 0.045, 0, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = INK;
    X.beginPath();
    X.arc(side * w * 0.1 - w * 0.012, -h * 0.07, w * 0.02, 0, 7);
    X.fill();
    X.lineWidth = 7;
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(side * w * 0.18, -h * 0.3);
    X.lineTo(side * w * 0.04, -h * 0.17);
    X.stroke();
  }
  X.restore();
}

// --- The water ---------------------------------------------------------------------------

/** The height of the water's surface at world position `wx`, for row of waves `row` (0 back, 2 front). */
function seaTop(wx, row) {
  const calm = surfaceY(wx) + row * 15 * seaLevel(wx);
  return (
    calm + Math.sin(wx * (0.011 + row * 0.003) + game.t * (0.05 + row * 0.02) + row * 2) * (11 - row * 2)
  );
}

/** The water, from the flood onward: three rows of waves down to the bottom of the screen. */
export function drawSea(sw) {
  const span = seaSpan();
  if (!span) return;
  const from = Math.max(-60, span[0] - game.cam),
    to = Math.min(sw + 80, span[1] - game.cam);
  if (from > sw + 60 || to < -60) return;
  const bottom = -vOff() + worldH() + 30;
  X.save();
  X.lineJoin = 'round';
  for (let row = 0; row < 3; row++) {
    const path = (close) => {
      X.beginPath();
      for (let x = from; x <= to; x += 26) X.lineTo(x, seaTop(x + game.cam, row));
      if (close) {
        X.lineTo(to, bottom);
        X.lineTo(from, bottom);
        X.closePath();
      }
    };
    if (!row) {
      path(false);
      X.lineWidth = 16;
      X.strokeStyle = CREAM;
      X.stroke();
    }
    path(true);
    X.fillStyle = SEA[row];
    X.fill();
    path(false);
    X.lineWidth = 5;
    X.strokeStyle = SEA_INK;
    X.stroke();
    // White caps riding the row.
    X.strokeStyle = 'rgba(255,255,255,.85)';
    X.lineWidth = 6;
    X.lineCap = 'round';
    const gap = 230 + row * 60,
      slide = game.cam * (1 + row * 0.12) + game.t * (0.8 + row * 0.5);
    for (let x = -(slide % gap) - gap; x < sw + gap; x += gap) {
      if (x < from + 30 || x > to - 80 || seaLevel(x + game.cam) < 0.9) continue;
      const y = seaTop(x + game.cam, row) + 13;
      X.beginPath();
      X.moveTo(x, y);
      X.quadraticCurveTo(x + 22, y - 9, x + 46, y);
      X.stroke();
    }
  }
  // The sheet of spray where the plane last hit the water.
  const hit = game.P && game.P.splash;
  if (hit) splash(hit.x - game.cam, surfaceY(hit.x), (game.t - hit.t) / 44, 0.9);
  X.restore();
}

// --- The flood ---------------------------------------------------------------------------

/** The cloudburst that begins the flood: a wall of rain `it.w` to each side of `it.x`. */
export function drawFlood(it) {
  const w = it.w,
    t = game.t,
    top = it.top - 300,
    foot = GY + 40;
  X.save();
  X.translate(it.x - game.cam, 0);
  const edge = (side, y) => side * (w * 0.9 + Math.sin(y * 0.018 + t * 0.12 + side) * 12);
  const sheet = () => {
    X.beginPath();
    for (let y = top; y <= foot; y += 40) X.lineTo(edge(-1, y), y);
    for (let y = foot; y >= top; y -= 40) X.lineTo(edge(1, y), y);
    X.closePath();
  };
  X.lineJoin = 'round';
  sheet();
  X.lineWidth = 18;
  X.strokeStyle = CREAM;
  X.stroke();
  X.lineWidth = 6;
  X.strokeStyle = SEA_INK;
  X.stroke();
  const fill = X.createLinearGradient(-w, 0, w, 0);
  fill.addColorStop(0, '#2b86c8');
  fill.addColorStop(0.4, '#57b8f0');
  fill.addColorStop(0.62, '#9bdcff');
  fill.addColorStop(1, '#2f90d2');
  X.fillStyle = fill;
  X.globalAlpha = 0.9;
  X.fill();
  X.globalAlpha = 1;
  // Falling streaks.
  X.save();
  sheet();
  X.clip();
  X.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const sx = -w * 0.8 + (i / 12) * w * 1.6,
      len = 80 + ((i * 53) % 70),
      gap = 140 + ((i * 37) % 90),
      off = (t * (15 + (i % 3) * 4) + i * 97) % (len + gap);
    X.strokeStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(18,63,102,.35)';
    X.lineWidth = i % 2 ? 8 : 12;
    X.beginPath();
    for (let y = top - len - gap + off; y < foot; y += len + gap) {
      X.moveTo(sx, y);
      X.lineTo(sx, y + len);
    }
    X.stroke();
  }
  X.restore();
  // The cloud bank it pours from, across the top of the sky.
  for (const [grow, colour] of [
    [13, CREAM],
    [6, INK],
    [0, CLOUD_DARK],
  ])
    for (let i = -3; i <= 3; i++) {
      X.fillStyle = colour;
      X.beginPath();
      X.arc(i * w * 0.42, it.top - 50 + (i % 2 ? 26 : 0), w * 0.36 + grow, 0, 7);
      X.fill();
    }
  // Foam and spray where it lands.
  for (let i = 0; i < 14; i++) {
    const hop = Math.abs(Math.sin(t * 0.13 + i * 1.7)),
      fx = (i / 13 - 0.5) * w * 2.7,
      r = 24 + ((i * 7) % 18) + hop * 12;
    X.fillStyle = 'rgba(255,255,255,.94)';
    X.strokeStyle = 'rgba(18,63,102,.55)';
    X.lineWidth = 3;
    X.beginPath();
    X.arc(fx, GY - 34 - hop * 70, r, 0, 7);
    X.fill();
    X.stroke();
  }
  X.restore();
}

// --- The sea creatures -------------------------------------------------------------------

/**
 * The creatures that leap from the flood, smallest to greatest. The colour tells the pilot
 * how high one will leap before it does, and the higher it leaps the bigger it is:
 *   size   how big it is drawn and tested (the blue shark is 1)
 *   leap   how high its leap reaches, as a share of the air above the water where it swims
 *   steps  how long the leap lasts;  run: how far it travels, toward the plane, in that time
 */
export const SEA_KINDS = {
  little: { size: 0.72, leap: 0.26, steps: 74, run: 250, top: '#f59a3a', dark: '#c96c1c', belly: '#fff3dc' },
  blue: { size: 1, leap: 0.4, steps: 86, run: 320, top: '#6c88a8', dark: '#4b6482', belly: '#f2f7fb' },
  great: { size: 1.3, leap: 0.54, steps: 96, run: 380, top: '#8f66cf', dark: '#5f3f9c', belly: '#f3ecff' },
  whale: { size: 1.7, leap: 0.66, steps: 116, run: 430, top: '#2f5496', dark: '#1d3767', belly: '#dcecff' },
};
/** Which kind of sea creature `it` is. */
export const seaKind = (it) => SEA_KINDS[it.kind] || SEA_KINDS.blue;

/** Half the thickness of a blue shark's body, and the three circles along it that are tested for a touch. */
const SHARK_R = 50,
  SHARK_SPINE = [-95, 0, 95];

/**
 * Where a sea creature is. Until it leaps it swims at the surface with its fin showing (`u`
 * below 0); in the leap `u` runs from 0 to 1 and its back rises to `it.h` above the ground
 * at the top; then it is gone (`u` above 1).
 */
export function sharkAt(it) {
  const K = seaKind(it),
    surf = surfaceY(it.x0);
  if (!it.go) return { u: -1, x: it.x0 + Math.sin(game.t * 0.03 + it.phase) * 40, y: surf, ang: 0 };
  const u = (game.t - it.go) / K.steps,
    deep = surf + 60 * K.size,
    rise = deep - (GY - it.h) - SHARK_R * K.size,
    x = it.x0 - K.run * u,
    y = deep - rise * Math.sin(Math.PI * clamp01(u)),
    dy = -rise * Math.PI * Math.cos(Math.PI * clamp01(u));
  return { u, x, y, ang: Math.atan2(-dy, K.run) };
}

/** The three circles a leaping sea creature is tested with: middle and radius. */
export function sharkBody(it) {
  const s = sharkAt(it),
    K = seaKind(it);
  if (s.u <= 0 || s.u >= 1) return [];
  return SHARK_SPINE.map((d) => ({
    x: s.x + Math.cos(s.ang) * d * K.size,
    y: s.y + Math.sin(s.ang) * d * K.size,
    r: SHARK_R * K.size,
  }));
}

/** Drops thrown up from the water at screen `x`, height `y`; `age` runs 0 to 1. */
export function splash(x, y, age, size = 1) {
  if (age <= 0 || age >= 1) return;
  X.fillStyle = 'rgba(255,255,255,.95)';
  X.strokeStyle = 'rgba(18,63,102,.5)';
  X.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const dir = (i / 8 - 0.5) * 2,
      px = x + dir * 150 * age * size,
      py = y - (230 - Math.abs(dir) * 90) * Math.sin(Math.PI * age) * size;
    X.beginPath();
    X.arc(px, py, (20 - age * 9 + (i % 3) * 4) * Math.sqrt(size), 0, 7);
    X.fill();
    X.stroke();
  }
}

/** Strokes the path `shape` makes as a sticker: cream edge, fill, dark outline. */
function sticker(shape, fill) {
  shape();
  X.lineWidth = 16;
  X.strokeStyle = CREAM;
  X.stroke();
  shape();
  X.fillStyle = fill;
  X.fill();
  X.lineWidth = 5;
  X.strokeStyle = INK;
  X.stroke();
}

/** What shows before the leap: a shark's fin, in its colour, or a whale's back and spout. */
function drawWaiting(it, K) {
  if (it.kind === 'whale') {
    const back = () => {
      X.beginPath();
      X.moveTo(-150, 22);
      X.quadraticCurveTo(-20, -74, 130, 22);
      X.closePath();
    };
    sticker(back, K.top);
    // The spout: two jets and their drops, pulsing.
    const beat = 0.75 + 0.25 * Math.sin(game.t * 0.16 + it.phase);
    X.lineCap = 'round';
    for (const [w, colour] of [
      [18, CREAM],
      [9, '#bfe6ff'],
    ]) {
      X.strokeStyle = colour;
      X.lineWidth = w;
      for (const side of [-1, 1]) {
        X.beginPath();
        X.moveTo(-40, -34);
        X.quadraticCurveTo(-40 + side * 8, -110 * beat, -40 + side * 46, -128 * beat);
        X.stroke();
      }
    }
    X.fillStyle = '#eaf7ff';
    X.strokeStyle = SEA_INK;
    X.lineWidth = 3;
    for (const side of [-1, 1]) {
      X.beginPath();
      X.arc(-40 + side * 58, -118 * beat, 11, 0, 7);
      X.fill();
      X.stroke();
    }
  } else {
    const fin = () => {
      X.beginPath();
      X.moveTo(-58, 10);
      X.quadraticCurveTo(-10, -70, 30, -112);
      X.quadraticCurveTo(34, -40, 62, 10);
      X.closePath();
    };
    sticker(fin, K.top);
  }
  // A little wake where it cuts the water.
  X.strokeStyle = 'rgba(255,255,255,.9)';
  X.lineWidth = 7;
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(-120, 14);
  X.quadraticCurveTo(0, -6, 150, 14);
  X.stroke();
}

/** A leaping shark, facing left the way it leaps: nose at -170, tail at +170. */
function drawSharkBody(K) {
  const body = () => {
    X.beginPath();
    X.moveTo(-172, 4);
    X.quadraticCurveTo(-80, -62, 40, -44);
    X.quadraticCurveTo(110, -32, 150, -8);
    X.lineTo(206, -66);
    X.quadraticCurveTo(190, -4, 212, 54);
    X.lineTo(150, 12);
    X.quadraticCurveTo(60, 52, -60, 46);
    X.quadraticCurveTo(-130, 40, -172, 4);
    X.closePath();
  };
  const fins = () => {
    X.beginPath();
    X.moveTo(-36, -50);
    X.quadraticCurveTo(0, -112, 44, -128);
    X.quadraticCurveTo(40, -76, 62, -40);
    X.closePath();
    X.moveTo(-30, 40);
    X.quadraticCurveTo(-6, 92, 30, 104);
    X.quadraticCurveTo(22, 66, 34, 40);
    X.closePath();
  };
  sticker(fins, K.dark);
  sticker(body, K.top);
  // Pale belly.
  X.save();
  body();
  X.clip();
  X.fillStyle = K.belly;
  X.beginPath();
  X.ellipse(-20, 56, 190, 34, 0, 0, 7);
  X.fill();
  X.restore();
  // Mouth open, with teeth.
  X.fillStyle = '#a3261d';
  X.strokeStyle = INK;
  X.lineWidth = 4;
  X.beginPath();
  X.moveTo(-160, 8);
  X.quadraticCurveTo(-110, 22, -78, 12);
  X.quadraticCurveTo(-104, 44, -140, 30);
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) {
    const tx = -150 + i * 15;
    X.beginPath();
    X.moveTo(tx, 11 + i * 0.6);
    X.lineTo(tx + 7, 24);
    X.lineTo(tx + 13, 12 + i * 0.6);
    X.fill();
  }
  // Eye and brow, gills.
  X.fillStyle = '#fff';
  X.beginPath();
  X.arc(-108, -14, 13, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = INK;
  X.beginPath();
  X.arc(-112, -13, 6, 0, 7);
  X.fill();
  X.lineWidth = 6;
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(-128, -34);
  X.lineTo(-90, -26);
  X.stroke();
  X.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    X.beginPath();
    X.moveTo(-52 + i * 16, -14);
    X.quadraticCurveTo(-58 + i * 16, 4, -50 + i * 16, 20);
    X.stroke();
  }
}

/** A breaching whale, facing left: a great round body, flukes, a grooved pale belly. */
function drawWhaleBody(K) {
  const body = () => {
    X.beginPath();
    X.moveTo(-180, 8);
    X.quadraticCurveTo(-176, -70, -64, -76);
    X.quadraticCurveTo(70, -76, 150, -12);
    X.lineTo(186, -34);
    X.quadraticCurveTo(214, -82, 236, -70);
    X.quadraticCurveTo(214, -30, 212, -6);
    X.quadraticCurveTo(222, 30, 244, 56);
    X.quadraticCurveTo(214, 64, 186, 24);
    X.lineTo(150, 22);
    X.quadraticCurveTo(40, 74, -90, 66);
    X.quadraticCurveTo(-172, 60, -180, 8);
    X.closePath();
  };
  const flipper = () => {
    X.beginPath();
    X.moveTo(-52, 44);
    X.quadraticCurveTo(-30, 112, 22, 124);
    X.quadraticCurveTo(10, 78, 14, 46);
    X.closePath();
  };
  sticker(body, K.top);
  // Pale belly with grooves.
  X.save();
  body();
  X.clip();
  X.fillStyle = K.belly;
  X.beginPath();
  X.ellipse(-50, 74, 170, 40, 0, 0, 7);
  X.fill();
  X.strokeStyle = 'rgba(29,55,103,.4)';
  X.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    X.beginPath();
    X.moveTo(-170, 44 + i * 7);
    X.quadraticCurveTo(-90, 58 + i * 7, 20, 50 + i * 7);
    X.stroke();
  }
  X.restore();
  sticker(flipper, K.dark);
  // A long mouth line, an eye and a brow.
  X.strokeStyle = INK;
  X.lineCap = 'round';
  X.lineWidth = 5;
  X.beginPath();
  X.moveTo(-176, 22);
  X.quadraticCurveTo(-130, 40, -84, 22);
  X.stroke();
  X.fillStyle = '#fff';
  X.beginPath();
  X.arc(-96, -6, 13, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = INK;
  X.beginPath();
  X.arc(-100, -5, 6, 0, 7);
  X.fill();
  X.lineWidth = 6;
  X.beginPath();
  X.moveTo(-116, -28);
  X.lineTo(-78, -20);
  X.stroke();
}

export function drawShark(it) {
  const s = sharkAt(it),
    K = seaKind(it),
    surf = surfaceY(it.x0);
  X.save();
  X.lineJoin = 'round';
  if (s.u < 0) {
    X.translate(s.x - game.cam, s.y + (it.kind === 'whale' ? -12 : 16));
    X.scale(K.size, K.size);
    drawWaiting(it, K);
    X.restore();
    return;
  }
  splash(it.x0 - game.cam, surf, s.u / 0.45, K.size);
  splash(it.x0 - K.run - game.cam, surf, (s.u - 0.82) / 0.5, K.size);
  if (s.u < 1) {
    X.translate(s.x - game.cam, s.y);
    X.rotate(s.ang);
    X.scale(K.size, K.size);
    if (it.kind === 'whale') drawWhaleBody(K);
    else drawSharkBody(K);
  }
  X.restore();
}

// --- The weather -------------------------------------------------------------------------

/** How dark the storm is at `m` metres along the story being flown: 0 clear, 1 darkest. */
export function stormDark(m) {
  const w = LEVELS[game.cur] && LEVELS[game.cur].weather;
  if (!w) return 0;
  return Math.min(
    smooth((m - w.dark[0]) / (w.dark[1] - w.dark[0])),
    1 - smooth((m - w.clear[0]) / (w.clear[1] - w.clear[0])),
  );
}

/** The darkened sky, drawn over the painting and behind everything else. */
export function drawStormSky(sw, m) {
  const dark = stormDark(m);
  if (dark <= 0.01) return;
  // Now and then the whole sky is lit for a moment.
  const beat = (game.t % 260) / 260,
    lit = dark > 0.6 && beat < 0.035 ? 0.22 : 0;
  X.fillStyle = `rgba(14,22,48,${(0.5 * dark - lit).toFixed(3)})`;
  X.fillRect(-30, -vOff() - 10, sw + 60, worldH() + 40);
  if (lit) {
    X.fillStyle = 'rgba(255,250,220,.14)';
    X.fillRect(-30, -vOff() - 10, sw + 60, worldH() + 40);
  }
}

/** Rain, in front of everything, as heavy as the storm is dark. */
export function drawRain(sw, m) {
  const dark = stormDark(m);
  if (dark <= 0.05) return;
  const wh = worldH(),
    n = Math.round(46 * dark);
  X.save();
  X.strokeStyle = 'rgba(214,230,244,.6)';
  X.lineWidth = 3;
  X.lineCap = 'round';
  X.beginPath();
  for (let i = 0; i < n; i++) {
    const x = (((i * 137 - game.t * 9) % (sw + 80)) + sw + 80) % (sw + 80),
      y = (((i * 89 + game.t * (20 + (i % 4) * 3)) % wh) + wh) % wh;
    X.moveTo(x, y - vOff());
    X.lineTo(x - 18, y - vOff() + 44);
  }
  X.stroke();
  X.restore();
}
