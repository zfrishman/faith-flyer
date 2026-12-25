import { game } from './state.js';
import { $, C } from './view.js';
import { openCol } from '../ui/collection.js';
import { ac } from './audio.js';
import { launchFrom } from '../flight/run.js';
import { mTimer } from '../minigames/match.js';
import { waveHop } from '../minigames/wave.js';
import { dartThrow } from '../minigames/darts.js';
import { pitDown, pitMove, pitUp } from '../minigames/pit.js';
import { miniDown, miniMove, miniUp } from '../minigames/mini.js';
import { openFlightMenu } from '../ui/flight-menu.js';

function isGameUi(el) {
  return !!(el && el.closest && el.closest('#mgback,[data-leave],button,a,.card,.ui,#hint,#cam,#mute'));
}

function canPlay(el) {
  return !isGameUi(el);
}

let leftLock = 0;

export function showMiniBack() {
  const b = $('mgback');
  if (b) b.style.display = 'block';
}

function leaveMini(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  $('note') && $('note').classList.remove('dock');
  $('slim').style.display = 'none';
  const now = performance.now();
  if (now - leftLock < 450) return;
  leftLock = now;
  clearInterval(mTimer);
  game.deck = [];
  game.flips = [];
  game.MG = null;
  game.aim = null;
  game.touch = null;
  game.pid = null;
  game.touchId = null;
  game.st = 'menu';
  const b = $('mgback');
  if (b) b.style.display = 'none';
  openCol('map');
}

function exitMG() {
  leaveMini();
}

function arm(x, y) {
  ac();
  if (game.st === 'aim' || game.st === 'dart')
    game.aim = {
      x0: x,
      y0: y,
      x,
      y,
      t: performance.now(),
    };
  else if (game.st === 'fly')
    game.touch = {
      x,
      y,
    };
}

function track(x, y) {
  if (game.st === 'mini') miniMove(x, y);
  if (game.st === 'pit') pitMove(x, y);
  if (game.aim) {
    game.aim.x = x;
    game.aim.y = y;
  }
  if (game.touch && game.st === 'fly') {
    game.touch.x = x;
    game.touch.y = y;
  }
}

function releaseFinger() {
  if (game.st === 'pit') {
    pitUp();
    game.aim = null;
    game.touch = null;
    game.pid = null;
    game.touchId = null;
    return;
  }
  if (game.st === 'mini') {
    miniUp();
    game.aim = null;
    game.touch = null;
    game.pid = null;
    game.touchId = null;
    return;
  }
  if (game.aim && game.st === 'dart') dartThrow(game.aim);
  else if (game.aim && game.st === 'aim') launchFrom(game.aim);
  game.aim = null;
  game.touch = null;
  game.pid = null;
  game.touchId = null;
}

export function listenForTouch() {
  addEventListener(
    'touchstart',
    (e) => {
      if (isGameUi(e.target)) return;
      if (game.st === 'wave') {
        e.preventDefault();
        waveHop();
        return;
      }
      if (game.st === 'pit') {
        e.preventDefault();
        const c0 = e.changedTouches[0];
        game.touchId = c0.identifier;
        pitDown(c0.clientX, c0.clientY);
        return;
      }
      if (game.st === 'mini') {
        e.preventDefault();
        const c = e.changedTouches[0];
        game.touchId = c.identifier;
        miniDown(c.clientX, c.clientY);
        return;
      }
      if (game.st !== 'aim' && game.st !== 'fly' && game.st !== 'dart') return;
      if (game.touchId != null) return;
      const tch = e.changedTouches[0];
      game.touchId = tch.identifier;
      arm(tch.clientX, tch.clientY);
      e.preventDefault();
    },
    {
      passive: false,
    },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (game.touchId == null) return;
      for (const tch of e.changedTouches) {
        if (tch.identifier !== game.touchId) continue;
        track(tch.clientX, tch.clientY);
        e.preventDefault();
      }
    },
    {
      passive: false,
    },
  );
  addEventListener(
    'touchend',
    (e) => {
      for (const tch of e.changedTouches) {
        if (tch.identifier !== game.touchId) continue;
        releaseFinger();
      }
    },
    {
      passive: false,
    },
  );
  addEventListener(
    'touchcancel',
    (e) => {
      for (const tch of e.changedTouches) {
        if (tch.identifier !== game.touchId) continue;
        releaseFinger();
      }
    },
    {
      passive: false,
    },
  );
  addEventListener('pointerdown', (e) => {
    if (isGameUi(e.target)) return;
    if (e.pointerType === 'touch') return;
    if (game.st === 'wave') {
      waveHop();
      return;
    }
    if (game.st === 'pit') {
      game.pid = e.pointerId;
      pitDown(e.clientX, e.clientY);
      try {
        C.setPointerCapture(e.pointerId);
      } catch (err) {}
      return;
    }
    if (game.st === 'mini') {
      game.pid = e.pointerId;
      miniDown(e.clientX, e.clientY);
      try {
        C.setPointerCapture(e.pointerId);
      } catch (err) {}
      return;
    }
    if ((game.st !== 'aim' && game.st !== 'fly' && game.st !== 'dart') || game.pid != null) return;
    game.pid = e.pointerId;
    arm(e.clientX, e.clientY);
    try {
      C.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  addEventListener(
    'pointerdown',
    (e) => {
      const n = e.target.closest && e.target.closest('#pause');
      if (!n) return;
      e.preventDefault();
      e.stopPropagation();
      openFlightMenu(e);
    },
    true,
  );
  addEventListener(
    'touchend',
    (e) => {
      const n = e.target.closest && e.target.closest('#pause');
      if (!n) return;
      e.preventDefault();
      e.stopPropagation();
      openFlightMenu(e);
    },
    true,
  );
  addEventListener(
    'pointerdown',
    (e) => {
      const n = e.target.closest && e.target.closest('#mgback,[data-leave]');
      if (!n) return;
      e.preventDefault();
      e.stopPropagation();
      leaveMini(e);
    },
    true,
  );
  addEventListener(
    'click',
    (e) => {
      const n = e.target.closest && e.target.closest('#mgback,[data-leave]');
      if (!n) return;
      leaveMini(e);
    },
    true,
  );
  addEventListener(
    'touchend',
    (e) => {
      const n = e.target.closest && e.target.closest('#mgback,[data-leave]');
      if (!n) return;
      e.preventDefault();
      e.stopPropagation();
      leaveMini(e);
    },
    true,
  );
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.pointerId !== game.pid) return;
    track(e.clientX, e.clientY);
  });
  addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch' || e.pointerId !== game.pid) return;
    releaseFinger();
  });
  addEventListener('pointercancel', (e) => {
    if (e.pointerType === 'touch' || e.pointerId !== game.pid) return;
    releaseFinger();
  });
}
