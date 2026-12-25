import { syncTitle } from './map.js';
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVEL_M } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { openCol } from './collection.js';
import { G, save } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { metersOf } from '../flight/world.js';
import { doBoost, pauseGame } from '../flight/run.js';
import { takePhoto } from './photo.js';
import { syncFlyMenu } from './flight-menu.js';

export function show(id) {
  document.querySelectorAll('.ui').forEach((e) => e.classList.remove('on'));
  if (id) {
    const n = $(id);
    if (n) n.classList.add('on');
  }
  if ($('grabtip')) $('grabtip').style.display = 'none';
  // A message from the flight must not sit on top of a screen that has just opened.
  if (id) $('toast').style.opacity = 0;
  fuelHud();
  if (typeof syncFlyMenu === 'function') syncFlyMenu();
  if (id === 'title') syncTitle();
}

let toastT;

/** Shows a short message below the HUD. Teaching tips pass a longer time, in milliseconds. */
// The toast is always in the page and only fades in and out. Adding and removing it over the
// game canvas made the browser rebuild its layers, which stalled a flight for 0.1-0.2 s.
export function toast(msg, ms = 1800) {
  const el = $('toast');
  el.textContent = msg;
  el.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.style.opacity = 0), ms);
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
  const m = metersOf(game.P.x);
  $('dist').textContent = m.toLocaleString('en-US') + ' m';
  $('bless').textContent = game.runB + ' ✨';
  $('info').textContent = LEVELS[game.cur].n;
  const kph = Math.max(0, Math.round((game.P.vx || 0) * 27));
  $('kph').textContent = kph;
  $('speedo').style.setProperty('--spd', Math.max(8, Math.min(230, (kph / 280) * 230)) + 'deg');
  const into = Math.max(0, Math.min(1, m / LEVEL_M));
  $('pplane').style.bottom = into * 100 + '%';
  const b = $('boost');
  if (b) b.classList.toggle('off', game.st !== 'fly' || game.boostCd > 0 || game.P.fuel < 12);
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
  el.classList.toggle('low', frac <= 0.34 && frac > 0.16);
  el.classList.toggle('crit', frac <= 0.16);
  const hf = game.P.hpMax ? Math.max(0, Math.min(1, game.P.hp / game.P.hpMax)) : 1;
  $('hfill').style.width = hf * 100 + '%';
  hh.classList.toggle('low', hf <= 0.45 && hf > 0.22);
  hh.classList.toggle('crit', hf <= 0.22);
}

export function wireHudButtons() {
  $('mute').onclick = (e) => {
    e.stopPropagation();
    G.muted = !G.muted;
    save();
    $('mute').textContent = G.muted ? '🔇' : '🔊';
    SFX.click();
  };
  $('mute').textContent = G.muted ? '🔇' : '🔊';
  $('cam').onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    takePhoto();
  };
  for (const id of ['cam', 'mute', 'pause', 'boost', 'chest']) {
    const n = $(id);
    if (!n) continue;
    n.addEventListener('touchstart', (e) => e.stopPropagation(), {
      passive: false,
    });
    n.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  $('pause').onclick = pauseGame;
  $('boost').onclick = doBoost;
  $('chest').onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const b = $('chest');
    b.classList.add('pop');
    SFX.click();
    setTimeout(() => {
      b.classList.remove('pop');
      openCol(game.st === 'fly' || game.st === 'aim' || game.st === 'bump' ? 'play' : 'map');
    }, 320);
  };
}
