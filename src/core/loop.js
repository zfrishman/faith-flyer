import { activeScene } from './scenes.js';
import { game } from './state.js';
import { $, X, flightTop, vOff, vScale, worldW } from './view.js';
import { GY } from '../data/constants.js';
import { levelM } from '../data/levels.js';
import { G, save } from './save.js';
import { dangerSpan, ensureWorld } from '../flight/world.js';
import { hpSize } from '../flight/plane-stats.js';
import { hud, show } from '../ui/hud.js';
import { hurt, launchFrom, stormMode, useBoost } from '../flight/run.js';
import { PLANES } from '../data/planes.js';
import { FEELGAMES, drawFeelScreen, feelGo, showFeelPick } from '../minigames/feel.js';
import { draw, publish, update } from '../flight/scene.js';
import { drawMenu } from '../render/menu.js';
import { paintScene } from '../render/panorama.js';
import { openFlightMenu } from '../ui/flight-menu.js';

// Main loop. One frame = frame(elapsed). An error inside a frame is recorded and the next
// frame still runs, so a single bad draw can never freeze the game for good.
//
// Time: the game always advances in whole steps of 1/60 s, however often the screen
// refreshes, so it plays the same on a 30, 60 or 120 Hz screen (and the same as the balance
// bot, which also steps by 1/60). Time not yet used up waits in `acc`. Because a frame is
// usually drawn part-way between two steps, the camera and plane are drawn blended between
// their last two positions; the blended values exist only while drawing.
export const STEP = 1 / 60;
const MAX_STEPS = 4; // after a stall, do at most this many steps and forget the rest
const FLIGHT = { aim: 1, fly: 1, skid: 1, bump: 1, cut: 1 };
let prev = 0; // time of the last frame, in ms
let acc = 0; // seconds waiting to be simulated; always less than one step when drawing

/** Remembers where the camera and plane are, just before a step moves them. */
function snapshot() {
  const s = game.prev,
    p = game.P;
  s.st = game.st;
  s.P = p || null;
  s.cam = game.cam;
  if (p) {
    s.x = p.x;
    s.y = p.y;
    s.ang = p.ang;
  }
}

/** One whole step of the game. */
function stepOnce() {
  snapshot();
  update(STEP);
}

/** Draws with the camera and plane blended `a` of the way from the last step to this one,
 *  then puts the true values back. Nothing but drawing ever sees the blended values. */
function drawBlended(a) {
  const s = game.prev,
    p = game.P;
  // No blending across a jump: a new flight, the finish cut, a mini-game, a menu.
  const blend =
    p &&
    s.P === p &&
    s.st === game.st &&
    FLIGHT[game.st] &&
    Math.abs(game.cam - s.cam) < 120 &&
    Math.abs(p.x - s.x) < 120;
  if (!blend) {
    drawFrame();
    return;
  }
  const cam = game.cam,
    x = p.x,
    y = p.y,
    ang = p.ang;
  game.cam = s.cam + (cam - s.cam) * a;
  p.x = s.x + (x - s.x) * a;
  p.y = s.y + (y - s.y) * a;
  p.ang = s.ang + (ang - s.ang) * a;
  try {
    drawFrame();
  } finally {
    game.cam = cam;
    p.x = x;
    p.y = y;
    p.ang = ang;
  }
}

const FRAME_ERRORS = [];

export function startDevHooks() {
  window.FF_ERRORS = FRAME_ERRORS;
  if ((isIOS && !G.hint) || location.search.includes('hint'))
    setTimeout(() => ($('hint').style.display = 'block'), 1600);
  if (location.search.includes('playtest')) {
    window.FF = {
      p() {
        return game.P;
      },
      items() {
        return game.things;
      },
      g() {
        return G;
      },
      /** The shared state of the flight in progress (core/state.js). */
      game,
      /** Bumps the plane as hazard `kind` would. */
      hurt(kind) {
        hurt(kind);
      },
      planes() {
        return PLANES;
      },
      jump(x, y) {
        if (!game.P) return;
        game.P.x = x;
        if (y != null) game.P.y = y;
        game.cam = Math.max(0, x - worldW() * 0.35);
        ensureWorld(x + 1200);
      },
      armor(n) {
        G.up.armor = n;
        if (game.P) {
          const m = hpSize();
          game.P.hpMax = m;
          game.P.hp = m;
        }
      },
      mode(it) {
        return it && it.k === 'storm' ? stormMode(it) : '';
      },
      /** The heights hazard `it` can reach, as [top, bottom]. */
      span(it) {
        return dangerSpan(it);
      },
      /** Presses the boost button. */
      boost() {
        return useBoost();
      },
      setT(n) {
        game.t = n;
      },
      setCam(n) {
        game.cam = n;
      },
      mg() {
        return game.MG;
      },
      st() {
        return game.st;
      },
      /** The difficulty record the flight in progress was started on. */
      diff() {
        return game.diff;
      },
      games() {
        return FEELGAMES.map((g) => g.id);
      },
      play(i, hard) {
        showFeelPick(FEELGAMES[i]);
        feelGo(hard ? 1 : 0);
      },
      // For balance testing: run the game faster than real time, with a simulated finger.
      hold(on) {
        game.touch = on ? { x: 0, y: 0 } : null;
      },
      tick(n) {
        for (let i = 0; i < n; i++) stepOnce();
        publish();
      },
      launch(dx, dy) {
        launchFrom({ x0: 0, y0: 0, x: dx, y: dy });
      },
      view() {
        return {
          top: flightTop(),
          ground: GY,
          cam: game.cam,
          w: worldW(),
          level: game.cur,
          len: levelM(),
          off: vOff(),
          scale: vScale(),
        };
      },
    };
  }
}

function frame(elapsed) {
  // The 3-D flights keep their own time and take the frame's real length.
  if (game.st === 'wild') {
    acc = 0;
    if (window.Wild) Wild.frame(Math.min(elapsed, 0.05));
    return;
  }
  const stalled = elapsed > MAX_STEPS * STEP;
  acc += stalled ? MAX_STEPS * STEP : elapsed;
  while (acc >= STEP) {
    acc -= STEP;
    stepOnce();
    if (game.st === 'wild') {
      acc = 0;
      return;
    }
  }
  if (stalled) acc = 0; // no catching up after a stall
  publish();
  drawBlended(acc / STEP);
}

function drawFrame() {
  paintScene();
  X.save();
  X.scale(vScale(), vScale());
  X.translate(0, vOff());
  const scene = activeScene();
  if (scene) scene.draw();
  else if (game.st === 'menu' || game.st === 'win') drawMenu();
  else draw();
  X.restore();
  drawFeelScreen();
}

function frameFailed(e) {
  if (FRAME_ERRORS.length < 20) {
    FRAME_ERRORS.push({
      st: game.st,
      msg: String((e && e.stack) || e),
    });
    console.error('Faith Flyer frame error in state "' + game.st + '":', e);
  }
  for (let i = 0; i < 64; i++) X.restore();
  X.globalAlpha = 1;
  X.globalCompositeOperation = 'source-over';
  game.hazOn = 0;
  game.goldOn = 0;
}

function loop(now) {
  const n = now || performance.now();
  let elapsed = prev ? (n - prev) / 1000 : STEP;
  prev = n;
  if (!(elapsed > 0)) elapsed = 0;
  try {
    frame(elapsed);
  } catch (e) {
    frameFailed(e);
  }
  requestAnimationFrame(loop);
}

export function hideHint() {
  $('hint').style.display = 'none';
  G.hint = true;
  save();
}

const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function startGame() {
  // When the player switches away mid-flight, pause, so they do not come back to a crash.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      // Back in view: start timing afresh instead of counting the time spent away.
      prev = 0;
      acc = 0;
      return;
    }
    if (game.st === 'fly') openFlightMenu();
    else if (game.st === 'wild' && window.Wild) Wild.pause();
  });
  hud();
  show('map');
  requestAnimationFrame(loop);
}
