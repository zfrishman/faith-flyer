import { paintMap } from './map.js';
import { game } from '../core/state.js';
import { $, H, hudScale } from '../core/view.js';
import { LEVELS, finishM, sceneAt } from '../data/levels.js';
import { openCol } from './collection.js';
import { BLESS_SHARE, G, save } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { STAR_M, metersOf } from '../flight/world.js';
import { FUEL_CRIT, FUEL_LOW, pauseGame, useBoost } from '../flight/run.js';
import { boostMax } from '../flight/plane-stats.js';
import { takePhoto } from './photo.js';
import { syncFlyMenu } from './flight-menu.js';
import { maybeGrabTip } from '../render/launch.js';

export function show(id) {
  // The journey map is the home screen. There used to be a separate title card, and callers
  // that still ask for it get the map.
  if (id === 'title') id = 'map';
  document.querySelectorAll('.ui').forEach((e) => e.classList.remove('on'));
  if (id) {
    const n = $(id);
    if (n) n.classList.add('on');
  }
  // The first-flight tip belongs to the flight: it goes when a screen opens and comes back
  // when the flight does.
  if (id) {
    $('grabtip').style.display = 'none';
    document.body.classList.remove('tip-on');
  } else maybeGrabTip();
  // A message from the flight must not sit on top of a screen that has just opened.
  if (id) {
    $('toast').style.opacity = 0;
    toastUntil = 0;
  }
  fuelHud();
  if (typeof syncFlyMenu === 'function') syncFlyMenu();
  if (id === 'map') paintMap();
}

let toastT,
  toastUntil = 0;

/** True while a toast is on screen. Drawing uses it to keep the scene title clear of it. */
export const toastShowing = () => performance.now() < toastUntil;

/**
 * Where messages sit below the HUD, in screen pixels: the top of the first row, and the room
 * a toast and the first-flight tip each take. The same numbers are in css/hud.css.
 */
export function messageRows() {
  return H < 500 ? { top: 56, toast: 36, tip: 62 } : { top: 8 + 72 * hudScale(), toast: 52, tip: 76 };
}

/** The last 500 m before the finish line. */
export const NEAR_M = 500;

/** Shows a short message below the HUD. Teaching tips pass a longer time, in milliseconds. */
// The toast is always in the page and only fades in and out. Adding and removing it over the
// game canvas made the browser rebuild its layers, which stalled a flight for 0.1-0.2 s.
export function toast(msg, ms = 1800) {
  const el = $('toast');
  el.textContent = msg;
  el.style.opacity = 1;
  toastUntil = performance.now() + ms + 200;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.style.opacity = 0), ms);
}

let trackFor = -1; // the level whose scene marks are on the progress track

const shown = {}; // what each part of the HUD was last set to
/** Sets one thing on one HUD element, and touches the page only if it has changed. */
function put(id, what, value) {
  const key = id + '.' + what;
  if (shown[key] === value) return;
  shown[key] = value;
  const el = $(id);
  if (what === 'textContent' || what === 'hidden') el[what] = value;
  else if (what === 'near') el.classList.toggle('near', value);
  else if (what.startsWith('aria-') || what.startsWith('data-')) el.setAttribute(what, value);
  else if (what.startsWith('--')) el.style.setProperty(what, value);
  else el.style[what] = value;
}

export function hud() {
  if (game.st === 'wild') {
    const s = $('slim');
    if (s) s.style.display = 'none';
    return;
  }
  syncFlyMenu();
  const on = game.st === 'aim' || game.st === 'fly' || game.st === 'skid' || game.st === 'bump';
  $('slim').style.display = on ? 'block' : 'none';
  if (!on || !game.P) {
    fuelHud();
    return;
  }
  const m = metersOf(game.P.x),
    L = LEVELS[game.cur];
  put('bless', 'textContent', String(game.runB));
  // Two of the three stars are won in the air: one fills as blessings are gathered, the
  // other lights when the story's star is caught and goes dark if it is dropped.
  const goal = game.blessAll * BLESS_SHARE,
    part = goal ? Math.max(0, Math.min(1, game.blessGot / goal)) : 0;
  put('hsbless', '--p', Math.round(part * 100) + '%');
  put('hsbless', 'data-s', part >= 1 ? 'on' : 'fill');
  const carry = game.star === 1 ? 'on' : game.star === 2 ? 'lost' : 'off';
  put('hscarry', 'data-s', carry);
  // The same star stands on the track where it waits in the story: faint until it is caught,
  // bright while it is carried, and greyed if it was dropped or flown past.
  // Once caught it rides on the plane's own badge, as it rides above the plane in the sky.
  const along = Math.max(0, Math.min(1, m / finishM())) * 100;
  if (game.trioAt) {
    // A story with three chests: the mark stands at the next chest still to find, and greys
    // once one has been flown past, since the star then needs another flight.
    const next = game.trioAt.findIndex((_, i) => !game.trioGot[i]),
      missed = game.trioAt.some((at, i) => !game.trioGot[i] && m > at + 60);
    put(
      'pstar',
      'left',
      (carry === 'on' ? along : (game.trioAt[Math.max(0, next)] / finishM()) * 100).toFixed(1) + '%',
    );
    put('pstar', 'data-s', carry === 'on' ? 'on' : missed ? 'missed' : 'off');
    put('hscarry', 'data-s', carry === 'on' ? 'on' : missed ? 'lost' : 'off');
  } else {
    put('pstar', 'left', (carry === 'on' ? along : (STAR_M / finishM()) * 100).toFixed(1) + '%');
    put('pstar', 'data-s', carry === 'off' && m > STAR_M + 60 ? 'missed' : carry);
  }
  // The progress track: how far along, the four scenes, the best so far, and the finish.
  if (trackFor !== game.cur) {
    trackFor = game.cur;
    $('pticks').innerHTML = (L.scenes || [])
      .slice(1)
      .map((sc) => `<i style="left:${((sc.m0 / finishM()) * 100).toFixed(2)}%"></i>`)
      .join('');
  }
  const into = Math.max(0, Math.min(1, m / finishM())) * 100,
    left = Math.max(0, finishM() - m),
    near = left <= NEAR_M,
    scene = sceneAt(game.cur, m);
  put('pfill', 'width', into.toFixed(1) + '%');
  put('pplane', 'left', into.toFixed(1) + '%');
  const best = game.runBest > 40 && game.runBest < finishM() ? game.runBest : 0;
  put('pbest', 'hidden', !best);
  if (best) put('pbest', 'left', ((best / finishM()) * 100).toFixed(1) + '%');
  put('pscene', 'textContent', near ? 'Almost there!' : scene ? scene.s.title : L.n);
  put('ptogo', 'textContent', (Math.ceil(left / 10) * 10).toLocaleString('en-US') + ' m to go');
  put('prog', 'near', near);
  put('prog', 'aria-valuenow', String(Math.round(into)));
  fuelHud();
}

function fuelHud() {
  const el = $('fuelhud'),
    on = !!(
      game.P &&
      game.P.fuelMax &&
      (game.st === 'aim' || game.st === 'fly' || game.st === 'skid' || game.st === 'bump')
    );
  el.hidden = !on;
  const hh = $('healthhud');
  hh.hidden = !on;
  if (!on) {
    el.classList.remove('low', 'crit');
    hh.classList.remove('low', 'crit');
    return;
  }
  const frac = Math.max(0, Math.min(1, game.P.fuel / game.P.fuelMax));
  $('ffill').style.width = frac * 100 + '%';
  el.classList.toggle('low', frac <= FUEL_LOW && frac > FUEL_CRIT);
  el.classList.toggle('crit', frac <= FUEL_CRIT);
  // Health is a row of bars, one piece each: a bump empties one or two of them.
  const bars = Math.max(1, Math.round(game.P.hpMax || 0)),
    left = Math.max(0, Math.ceil(game.P.hp || 0)),
    key = bars + ':' + left;
  if (hh.dataset.bars !== key) {
    hh.dataset.bars = key;
    hh.innerHTML = Array.from({ length: bars }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('');
    hh.setAttribute('aria-label', `Health: ${left} of ${bars}`);
  }
  hh.classList.toggle('low', left === 2 && bars > 3);
  hh.classList.toggle('crit', left <= 1);
  boostHud();
}

/**
 * The boost button: shown in a flight when the plane has an engine, with one flame for each
 * boost left. It is its own button, so pressing it never counts as a hold to climb.
 */
function boostHud() {
  const b = $('boostbtn'),
    max = game.st === 'fly' ? boostMax() : 0;
  b.hidden = !max;
  if (!max) return;
  const left = Math.max(0, game.P.charges | 0),
    key = max + ':' + left;
  if (b.dataset.n !== key) {
    b.dataset.n = key;
    b.querySelector('span').innerHTML = Array.from(
      { length: max },
      (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`,
    ).join('');
    b.setAttribute('aria-label', `Boost: ${left} left`);
  }
  b.classList.toggle('empty', !left);
  b.classList.toggle('going', game.P.boost > 0);
}

/** Attaches the boost button and its key (B or Shift) once. */
export function wireBoost() {
  $('boostbtn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    useBoost();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'b' || e.key === 'B' || e.key === 'Shift') useBoost();
  });
}

/** The Sound button says in a picture and a word whether sound is on. */
function showSound() {
  $('mute').innerHTML =
    `<i aria-hidden="true">${G.muted ? '🔇' : '🔊'}</i><span>${G.muted ? 'Sound off' : 'Sound on'}</span>`;
}

export function wireHudButtons() {
  $('mute').onclick = (e) => {
    e.stopPropagation();
    G.muted = !G.muted;
    save();
    showSound();
    SFX.click();
  };
  showSound();
  $('cam').onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    takePhoto();
  };
  for (const id of ['cam', 'mute', 'pause', 'chest']) {
    const n = $(id);
    if (!n) continue;
    n.addEventListener('touchstart', (e) => e.stopPropagation(), {
      passive: false,
    });
    n.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  $('pause').onclick = pauseGame;
  $('chest').onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const b = $('chest');
    b.classList.add('pop');
    SFX.click();
    setTimeout(() => {
      b.classList.remove('pop');
      // The button is in the pause menu, so a flight is waiting: closing returns to it.
      openCol(
        game.pausedFrom || game.st === 'fly' || game.st === 'aim' || game.st === 'bump' ? 'play' : 'map',
      );
    }, 320);
  };
}
