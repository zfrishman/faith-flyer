import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { CHEST_SVG } from './svg.js';
import { itemById, tierLabel } from '../data/items.js';
import { gameUnlocked, itemIcon, unlockProgress } from '../flight/collectibles.js';
import { G } from '../core/save.js';
import { show } from './hud.js';
import { resume } from '../flight/run.js';
import { openMap } from './map.js';

export let colBack = 'map';

export function itemNote(key, id) {
  const it = itemById(id);
  const n = ((G.items && G.items[key]) || {})[id] || 0;
  if (!it || n <= 0) return;
  const star = it.tier === 'super' ? '✨ ' : it.tier === 'rare' || (G.stars && G.stars[id]) ? '⭐ ' : '';
  $('notec').innerHTML =
    `<img alt="" src="${itemIcon(id)}" style="width:120px;height:120px"><h2>${star}${it.name}</h2><p>${it.text}</p><p class="verse">${it.verse}</p><p>Found: <b>${n}</b> · ${tierLabel(it.tier)}</p><button class="g" type="button" onclick="openCol(colBack)">OK</button>`;
  show('note');
}

const starOf = (it) =>
  it.tier === 'super' ? '✨ ' : it.tier === 'rare' || (G.stars && G.stars[it.id]) ? '⭐ ' : '';

// The chest only shows what has been found. Games are started from the Games screen, never
// from here, so a flight cannot be left by accident.
// The story shown in full at the top of the chest: its progress, its game and its treasures.
function storyPanel(L, i, inFlight) {
  const p = unlockProgress(i),
    open = gameUnlocked(i),
    pct = Math.min(100, Math.round((p.have / p.need) * 100));
  const goal = !L.game
    ? ''
    : open
      ? inFlight
        ? `<p class="chgoal ok">✓ ${L.game} is open. Play it from Games after this flight.</p>`
        : `<p class="chgoal ok">✓ ${L.game} is open.</p><button class="g chplay" type="button" onclick="openMinis()">🎯 Go to Games</button>`
      : `<p class="chgoal">Find ${p.need - p.have} more to open <b>${L.game}</b>.</p>`;
  const cards = !L.catalog
    ? ''
    : `<div class="fruits">${L.catalog.items
        .map((it) => {
          const n = ((G.items && G.items[L.key]) || {})[it.id] || 0;
          return n
            ? `<button type="button" class="fruitcard" onclick="itemNote('${L.key}','${it.id}')"><img alt="" src="${itemIcon(it.id)}">${starOf(it)}${it.name}<b>×${n}</b></button>`
            : `<span class="fruitcard lock" aria-label="Not found yet">?</span>`;
        })
        .join('')}</div>`;
  return (
    `<section class="chnow" style="--ink:${L.ink}"><img class="chpic" alt="" src="art/map/${L.key}.webp">` +
    `<div class="chinfo"><h3>${L.n}</h3><p class="chwhat">${L.col}</p>` +
    `<div class="chmeter"><div class="bar"><div style="width:${pct}%"></div></div><b>${Math.min(p.have, p.need)} / ${p.need}</b></div>${goal}</div>${cards}</section>`
  );
}

// One small tile per story; tapping it shows that story at the top.
function storyTile(L, i, sel) {
  const p = unlockProgress(i),
    open = gameUnlocked(i),
    pct = Math.min(100, Math.round((p.have / p.need) * 100));
  return (
    `<button type="button" class="chtile${i === sel ? ' sel' : ''}" onclick="openCol(colBack,${i})">` +
    `<img alt="" loading="lazy" src="art/map/${L.key}.webp"><span class="chtname">${L.n}</span>` +
    `<span class="bar"><span style="width:${pct}%"></span></span>` +
    `<span class="chtstate${open ? ' ok' : ''}">${open ? '✓' : '🔒'} ${L.game || ''}</span></button>`
  );
}

export function openCol(back, pick) {
  const inFlight = back === 'play';
  if (inFlight && (game.st === 'fly' || game.st === 'aim' || game.st === 'bump')) {
    game.pausedFrom = game.st;
    game.st = 'pause';
    game.touch = null;
  }
  colBack = back || 'map';
  game.miniFrom = 'col';
  const last = LEVELS.length - 1;
  const sel = Math.max(0, Math.min(last, pick ?? (inFlight ? game.cur : G.open) ?? 0)) | 0;
  $('colc').innerHTML =
    `<header class="chtop">${CHEST_SVG}<h2>Treasure Chest</h2>` +
    `<button class="chclose${inFlight ? ' g' : ''}" type="button" onclick="closeCol('${colBack}')">${inFlight ? '▶ Keep flying' : '✕ Close'}</button></header>` +
    `<div class="chbody">${storyPanel(LEVELS[sel], sel, inFlight)}` +
    `<h3 class="chall">All stories</h3><div class="chgrid">${LEVELS.map((L, i) => storyTile(L, i, sel)).join('')}</div></div>`;
  show('collect');
}

export function closeCol(back) {
  if (back === 'play') resume();
  else if (back === 'title') {
    game.st = 'menu';
    show('title');
  } else openMap();
}
