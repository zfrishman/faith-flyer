// Collectibles in play: which have been found, which one appears next, and their icons.
// The lists themselves (what exists) are in data/items.js and data/levels.js.
import { G, bestStars } from '../core/save.js';
import { COL_NEED } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { EDEN_ITEMS, itemById } from '../data/items.js';

export function itemIcon(id) {
  if (!itemIcon.cache) itemIcon.cache = {};
  if (itemIcon.cache[id]) return itemIcon.cache[id];
  const it = itemById(id);
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  if (it && it.draw) it.draw(g, 48, 50, 2.05);
  else {
    g.fillStyle = '#f0c14a';
    g.beginPath();
    g.arc(48, 50, 22, 0, 7);
    g.fill();
    g.strokeStyle = '#8a5a22';
    g.lineWidth = 3;
    g.stroke();
  }
  itemIcon.cache[id] = c.toDataURL();
  return itemIcon.cache[id];
}

export function foundCount(i) {
  const L = LEVELS[i];
  if (!L || !L.catalog) return (G.col && G.col[L.key]) || 0;
  const bag = (G.items && G.items[L.key]) || {};
  return L.catalog.items.filter((it) => bag[it.id] > 0).length;
}

/** How far level `i` is toward opening its mini-game: `have` of `need` treasures. */
export function unlockProgress(i) {
  const L = LEVELS[i];
  // A story with three chests has no collectibles in the sky: its game opens with two stars.
  // Anyone who had already found enough treasures keeps the game they opened.
  if (L && L.trio) {
    const old = L.catalog ? foundCount(i) >= (L.catalog.need || 10) : false;
    return old
      ? { have: 2, need: 2, stars: true }
      : { have: Math.min(2, bestStars(i)), need: 2, stars: true };
  }
  if (L && L.catalog) return { have: foundCount(i), need: L.catalog.need || 10 };
  return { have: (L && G.col[L.key]) || 0, need: COL_NEED };
}

/** True once level `i` has a mini-game and enough treasures have been found to open it. */
export function gameUnlocked(i) {
  const L = LEVELS[i];
  if (!L || !L.game) return false;
  const p = unlockProgress(i);
  return p.have >= p.need;
}

export function pickEden(stage, rnd) {
  const items = EDEN_ITEMS.filter((it) => (it.w[stage] || 0) > 0);
  const ws = items.map((it) => {
    let w = it.w[stage];
    const found = !!(G.items && G.items.eden && G.items.eden[it.id] > 0);
    if (!found && (it.tier === 'common' || it.tier === 'uncommon')) w *= 2.3;
    else if (found && it.tier === 'common') w *= 0.45;
    return w;
  });
  let sum = ws.reduce((a, b) => a + b, 0),
    r = rnd() * sum;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function makeCol(x, y, id) {
  const meta = itemById(id) || {};
  const tier = meta.tier || 'common';
  return {
    x,
    y,
    k: 'col',
    kind: id,
    tier,
    got: 0,
    rare: tier === 'rare' || tier === 'super' ? tier : '',
  };
}
