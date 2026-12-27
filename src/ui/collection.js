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
import { ABR_T, ALL_T, BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { IMG } from '../core/assets.js';

// Where the Collection was opened from ('play', 'map', 'title' or 'end'), the tab on show and
// the story picked on the Treasures tab. A detail note comes back to exactly these.
export let colBack = 'map';
let colTab = 'treasures',
  colPick = null;

// A detail note's OK button returns to the Collection as it was left.
function noteCard(html) {
  $('notec').innerHTML = `${html}<button class="g" type="button">OK</button>`;
  $('notec').querySelector('button').onclick = () => openCollection(colTab, colBack, colPick);
  show('note');
}

export function itemNote(key, id) {
  const it = itemById(id);
  const n = ((G.items && G.items[key]) || {})[id] || 0;
  if (!it || n <= 0) return;
  const star = it.tier === 'super' ? '✨ ' : it.tier === 'rare' || (G.stars && G.stars[id]) ? '⭐ ' : '';
  noteCard(
    `<img alt="" src="${itemIcon(id)}" style="width:120px;height:120px"><h2>${star}${it.name}</h2><p>${it.text}</p><p class="verse">${it.verse}</p><p>Found: <b>${n}</b> · ${tierLabel(it.tier)}</p>`,
  );
}

export function trophyNote(id) {
  const t = ALL_T.find((x) => x.id === id);
  if (!t) return;
  const src = IMG[id] && IMG[id].src ? IMG[id].src : '';
  noteCard(`${src ? `<img class="shopplane" src="${src}" alt="">` : ''}<h2>${t.name}</h2><p>${t.note}</p>`);
}

const starOf = (it) =>
  it.tier === 'super' ? '✨ ' : it.tier === 'rare' || (G.stars && G.stars[it.id]) ? '⭐ ' : '';

// The Treasures tab only shows what has been found. Games are started from the Games screen, never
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
      : `<p class="chgoal">${p.stars ? `Earn ${p.need - p.have} more ${p.need - p.have === 1 ? 'star' : 'stars'} in this story` : `Find ${p.need - p.have} more`} to open <b>${L.game}</b>.</p>`;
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

function treasuresTab(inFlight) {
  const last = LEVELS.length - 1;
  const sel = Math.max(0, Math.min(last, colPick ?? (inFlight ? game.cur : G.open) ?? 0)) | 0;
  return (
    storyPanel(LEVELS[sel], sel, inFlight) +
    `<h3 class="chall">All stories</h3><div class="chgrid">${LEVELS.map((L, i) => storyTile(L, i, sel)).join('')}</div>`
  );
}

const count = (have, all) => `<p class="chcount"><b>${have} of ${all}</b> found</p>`;
const unfound = '<span class="colcard lock" aria-label="Not found yet">?</span>';

function animalsTab() {
  const got = (a) => G.found.a.includes(a.id);
  return (
    `<div class="chlead">${count(BOOK.filter(got).length, BOOK.length)}<p>Find the animals, two by two. Most of them travel near Noah.</p></div>` +
    `<div class="colgrid big">${BOOK.map((a) =>
      got(a) ? `<span class="colcard"><img alt="" src="art/animal-${a.id}.webp">${a.name}</span>` : unfound,
    ).join('')}</div>`
  );
}

function shelf(title, list) {
  return `<section class="colshelf"><h3 class="chall">${title}</h3><div class="colgrid">${list
    .map((t) =>
      G.found.t.includes(t.id)
        ? `<button type="button" class="colcard" data-trophy="${t.id}"><img alt="" src="${IMG[t.id].src}">${t.name}</button>`
        : unfound,
    )
    .join('')}</div></section>`;
}

function trophiesTab() {
  const have = ALL_T.filter((t) => G.found.t.includes(t.id)).length;
  return (
    `<div class="chlead">${count(have, ALL_T.length)}<p>Tap a trophy to read about it.</p></div>` +
    `<div class="colshelves">${shelf('Garden of Eden', EDEN_MAIN)}${shelf('More from Eden', EDEN_BONUS)}${shelf("Noah's Ark", NOAH_T)}${shelf("Abraham's Tent", ABR_T)}</div>`
  );
}

const TABS = [
  { id: 'treasures', ico: CHEST_SVG, name: 'Treasures', body: treasuresTab },
  { id: 'animals', ico: '<i aria-hidden="true">🦁</i>', name: 'Animals', body: animalsTab },
  { id: 'trophies', ico: '<i aria-hidden="true">🏆</i>', name: 'Trophies', body: trophiesTab },
];

// The one Collection screen. `back` is where closing returns to; `pick` is the story shown on
// the Treasures tab (left out: the story being flown, or the newest one).
export function openCollection(tab, back, pick) {
  const inFlight = back === 'play';
  if (inFlight && (game.st === 'fly' || game.st === 'aim' || game.st === 'bump')) {
    game.pausedFrom = game.st;
    game.st = 'pause';
    game.touch = null;
  }
  colBack = back || 'map';
  const now = TABS.find((t) => t.id === tab) || TABS[0];
  colTab = now.id;
  colPick = pick ?? null;
  game.miniFrom = 'col';
  const c = $('colc');
  c.innerHTML =
    `<header class="chtop"><h2>Collection</h2><div class="chtabs" role="tablist">${TABS.map(
      (t) =>
        `<button type="button" role="tab" class="chtab${t === now ? ' sel' : ''}" aria-selected="${t === now}" data-tab="${t.id}">${t.ico}${t.name}</button>`,
    ).join('')}</div>` +
    `<button class="chclose${inFlight ? ' g' : ''}" type="button" onclick="closeCol('${colBack}')">${inFlight ? '▶ Keep flying' : '✕ Close'}</button></header>` +
    `<div class="chbody" role="tabpanel" data-tab="${now.id}">${now.body(inFlight)}</div>`;
  c.onclick = (e) => {
    const tabBtn = e.target.closest('.chtab'),
      trophy = e.target.closest('[data-trophy]');
    if (tabBtn) openCollection(tabBtn.dataset.tab, colBack, colPick);
    else if (trophy) trophyNote(trophy.dataset.trophy);
  };
  show('collect');
}

// The Treasures tab; the chest button in a flight and on the map opens this.
export function openCol(back, pick) {
  openCollection('treasures', back, pick);
}

export function closeCol(back) {
  if (back === 'play') resume();
  else if (back === 'title') {
    game.st = 'menu';
    show('title');
  } else if (back === 'end') show('end');
  else openMap();
}
