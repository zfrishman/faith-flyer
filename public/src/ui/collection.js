import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { COL_NEED } from '../data/constants.js';
import { LEVELS } from '../data/levels.js';
import { CHEST_SVG } from './svg.js';
import { itemById, tierLabel } from '../data/items.js';
import { foundCount, itemIcon } from '../flight/collectibles.js';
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

function catalogRow(L, i) {
  const got = foundCount(i),
    total = L.catalog.items.length,
    need = L.catalog.need || 10,
    ready = got >= need && !!L.game;
  const act = !L.game
    ? ''
    : ready
      ? `<button class="g" type="button" onclick="playGame(${i})">Play ${L.game}</button>`
      : `<p>Find ${need} different treasures to unlock ${L.game}.</p>`;
  const cards = L.catalog.items
    .map((it) => {
      const n = ((G.items && G.items[L.key]) || {})[it.id] || 0;
      const star = n
        ? it.tier === 'super'
          ? '✨ '
          : it.tier === 'rare' || (G.stars && G.stars[it.id])
            ? '⭐ '
            : ''
        : '';
      return `<button type="button" class="fruitcard ${n ? '' : 'lock'}" ${n ? `onclick="itemNote('${L.key}','${it.id}')"` : ''}>${n ? `<img alt="" src="${itemIcon(it.id)}">${star}${it.name}` : '?'}<b>${n || '?'}</b></button>`;
    })
    .join('');
  return `<div class="colrow"><b>${L.n}</b> — ${L.col}<br>Found ${got} of ${total}<div class="bar"><div style="width:${Math.round((got / total) * 100)}%"></div></div>${act}<div class="fruits">${cards}</div></div>`;
}

export function openCol(back) {
  if (back === 'play' && (game.st === 'fly' || game.st === 'aim' || game.st === 'bump')) {
    game.pausedFrom = game.st;
    game.st = 'pause';
    game.touch = null;
  }
  const rows = LEVELS.map((L, i) => {
    if (L.catalog) return catalogRow(L, i);
    const n = G.col[L.key] || 0,
      pct = Math.min(100, Math.round((n / COL_NEED) * 100)),
      ready = n >= COL_NEED && !!L.game;
    const act = ready
      ? `<button class="g" type="button" onclick="playGame(${i})">Play ${L.game}</button>`
      : `<p>Collect ${Math.max(0, COL_NEED - n)} more to unlock ${L.game || 'a game'}.</p>`;
    return `<div class="colrow"><b>${L.n}</b> — ${L.col}<br>${n} / ${COL_NEED}<div class="bar"><div style="width:${pct}%"></div></div>${act}</div>`;
  }).join('');
  colBack = back || 'map';
  game.miniFrom = 'col';
  $('colc').innerHTML =
    `<div class="chesthead">${CHEST_SVG}</div><h2>Treasure Chest</h2><p>Find glowing treasures. Eden's Memory Match opens when you know 10 different ones.</p>${rows}<button class="g" type="button" onclick="closeCol('${back || 'map'}')">Back</button>`;
  show('collect');
}

export function closeCol(back) {
  if (back === 'play') resume();
  else if (back === 'title') {
    game.st = 'menu';
    show('title');
  } else openMap();
}
