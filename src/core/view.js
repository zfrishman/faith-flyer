import { activeScene } from './scenes.js';
import { game } from './state.js';
import { GY } from '../data/constants.js';

export const C = document.getElementById('c'),
  X = C.getContext('2d');

export let W, H, S;

const ZOOM = 0.56;

function rs() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  C.width = W * d;
  C.height = H * d;
  X.setTransform(d, 0, 0, d, 0, 0);
  S = H / 820;
  document.body.classList.toggle('compact', H < 500);
  document.documentElement.style.setProperty('--hs', hudScale().toFixed(3));
}

/**
 * How much bigger than its smallest tablet size the in-flight HUD is drawn. The bars are laid
 * out for a screen 680 px tall and grow with a taller one, so they fill the same share of an
 * iPad Pro as of an iPad mini. A narrow screen holds the growth back, so the row always fits;
 * a phone held sideways has sizes of its own (body.compact) and is not scaled.
 */
export function hudScale() {
  return H < 500 ? 1 : Math.max(1, Math.min(H / 680, W / 900, 1.6));
}

export function watchResize() {
  addEventListener('resize', rs);
  rs();
}

export function vScale() {
  return S * ZOOM;
}

export function worldW() {
  return W / vScale();
}

export function worldH() {
  return H / vScale();
}

export function vOff() {
  if (activeScene() || game.st === 'menu' || game.st === 'win') return Math.max(0, worldH() - 900);
  const botPx = 16 + 22 * vScale();
  return (H - botPx) / vScale() - GY;
}

export function flightTop() {
  const phone = H < 500,
    hudPx = phone ? 4 + 48 + 14 + 10 * vScale() : 8 + (78 + 36) * hudScale() + 20 * vScale();
  return hudPx / vScale() - vOff();
}

export function bandY(p) {
  const top = flightTop();
  return top + (GY - top) * p;
}

export const $ = (id) => document.getElementById(id);
