import { activeScene } from './scenes.js';
import { game } from './state.js';
import { $, X, flightTop, vOff, vScale, worldW } from './view.js';
import { GY } from '../data/constants.js';
import { G, save } from './save.js';
import { ensureWorld } from '../flight/world.js';
import { hpSize } from '../flight/plane-stats.js';
import { hud, show } from '../ui/hud.js';
import { launchFrom, stormMode } from '../flight/run.js';
import { FEELGAMES, drawFeelScreen, feelGo, showFeelPick } from '../minigames/feel.js';
import { draw, update } from '../flight/scene.js';
import { drawMenu } from '../render/menu.js';
import { paintScene } from '../render/panorama.js';
import { openFlightMenu } from '../ui/flight-menu.js';

// Main loop. One frame = frame(dt). An error inside a frame is recorded and the next
// frame still runs, so a single bad draw can never freeze the game for good.
let prev = 0;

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
        for (let i = 0; i < n; i++) update(1 / 60);
      },
      launch(dx, dy) {
        launchFrom({ x0: 0, y0: 0, x: dx, y: dy });
      },
      view() {
        return { top: flightTop(), ground: GY, cam: game.cam, w: worldW(), level: game.cur };
      },
    };
  }
}

function frame(dt) {
  if (game.st === 'wild') {
    if (window.Wild) Wild.frame(dt);
    return;
  }
  update(dt);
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
  let dt = prev ? (n - prev) / 1000 : 1 / 60;
  prev = n;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  try {
    frame(dt);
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
    if (!document.hidden) return;
    if (game.st === 'fly') openFlightMenu();
    else if (game.st === 'wild' && window.Wild) Wild.pause();
  });
  hud();
  show('title');
  requestAnimationFrame(loop);
}
