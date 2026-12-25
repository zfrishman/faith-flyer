import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { hud, show } from './hud.js';
import { startLevel } from '../flight/run.js';
import { openMap } from './map.js';

export function openFlightMenu(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  if (game.st !== 'aim' && game.st !== 'fly' && game.st !== 'skid' && game.st !== 'bump') return;
  game.pausedFrom = game.st;
  game.touch = null;
  game.pid = null;
  game.touchId = null;
  game.aim = null;
  game.st = 'pause';
  show('flightmenu');
  hud();
}

function resumeFlight() {
  if (game.pausedFrom) {
    game.st = game.pausedFrom;
    game.pausedFrom = null;
  } else game.st = 'fly';
  show(null);
  hud();
}

function restartLevel() {
  const i = game.cur | 0;
  game.pausedFrom = null;
  startLevel(i);
}

function planesHome() {
  game.pausedFrom = null;
  game.st = 'menu';
  show('title');
  hud();
}

export function syncFlyMenu() {
  const b = $('flymenu');
  if (b) b.style.display = 'none';
}

export function wireFlightMenu() {
  $('fmresume').onclick = (e) => {
    e.stopPropagation();
    resumeFlight();
  };
  $('fmrestart').onclick = (e) => {
    e.stopPropagation();
    restartLevel();
  };
  $('fmmap').onclick = (e) => {
    e.stopPropagation();
    openMap();
  };
  $('fmhome').onclick = (e) => {
    e.stopPropagation();
    planesHome();
  };
}
