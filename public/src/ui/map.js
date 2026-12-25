// The Level Map: a winding path of ten picture stops, one per story, in play order.
// Each stop is built from its level record; the layout (two rows on a tablet, one sideways-
// scrolling row on a phone) is all in css/map.css. This file only builds the stops, draws the
// trail through wherever the CSS put them, and brings the stop to play next into view.
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { LEVEL_M } from '../data/constants.js';
import { PLANES } from '../data/planes.js';
import { paintIco } from '../render/item-icons.js';
import { G } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show, toast } from './hud.js';
import { openCol } from './collection.js';
import { openShop } from './shop.js';
import { startLevel } from '../flight/run.js';
import { foundCount } from '../flight/collectibles.js';
import { WILD3, openWildPick, wildSave, wildUnlocked } from '../flight/wild-bridge.js';

const STAR =
  '<svg class="mapstar" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.8 9.2l7.1-.9z"/></svg>';
const LOCK =
  '<svg class="maplock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="3"/></svg>';
const PLAY =
  '<svg class="mapplay" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** True once story `i` has been flown to its finish. */
function storyDone(i) {
  return i < G.open || (G.lb[i] || 0) >= LEVEL_M || (G.stories || []).includes(LEVELS[i].key);
}

/** The level the big Play button starts: the newest story the player has opened. */
function nextLevel() {
  return Math.max(0, Math.min(LEVELS.length - 1, G.open | 0));
}

/** What a finished stop shows as earned: how many of the story's treasures are found. */
function treasureLine(i) {
  const L = LEVELS[i];
  const have = foundCount(i);
  if (!L.catalog) return have ? `${have} treasures` : 'Finished';
  const total = L.catalog.items.length;
  if (!have) return `${total} treasures to find`;
  return have >= total ? `All ${total} treasures!` : `${have} of ${total} treasures`;
}

/** The 3-D bonus flight that belongs to a story, shown under its stop. */
function bonusHtml(L, locked) {
  const meta = WILD3.find((w) => w.id === L.key);
  // A place still to come keeps its bonus flight as a surprise: one lock per stop is enough.
  if (!meta || locked) return '';
  if (wildUnlocked(meta.id)) {
    const flown = wildSave(meta.id).done ? STAR : '';
    return `<button type="button" class="mapbonus" data-wild="${meta.id}" aria-label="${esc(meta.title)}">${flown}3-D flight</button>`;
  }
  // Most bonus flights open with their own story; one (the garden) waits for a later story.
  const need = LEVELS.find((x) => x.key === meta.need);
  const why = need && need !== L ? `<i>Finish ${esc(need.n)}</i>` : '';
  return `<span class="mapbonus lock" title="${esc(meta.lock)}">${LOCK}<span>3-D flight${why}</span></span>`;
}

function stopHtml(L, i, next, cols) {
  const done = storyDone(i);
  const locked = i > G.open;
  const state = locked ? 'lock' : i === next && !done ? 'next' : done ? 'done' : 'open';
  // Two-row layout: the path runs left to right along the top, then back along the bottom.
  const row = Math.floor(i / cols);
  const col = row % 2 ? cols - (i % cols) : (i % cols) + 1;
  let info, label;
  if (locked) {
    info = `<span class="stopinfo">Finish ${esc(LEVELS[i - 1].n)}</span>`;
    label = `${L.n}. Finish ${LEVELS[i - 1].n} to open it.`;
  } else if (state === 'next' || state === 'open') {
    info = `<span class="stopinfo stopgo">${PLAY}Play</span>`;
    label = `Play ${L.n}`;
  } else {
    info = `<span class="stopinfo">${STAR}${treasureLine(i)}</span>`;
    label = `${L.n}. Finished. ${treasureLine(i)}. Play again.`;
  }
  const plane = i === next ? `<img class="stopplane" alt="" src="${PLANES[G.fly | 0].src}">` : '';
  return (
    `<div class="mapstop ${state}" style="--i:${i + 1};--r:${row + 1};--c:${col};--z:${col % 2}">` +
    `<button type="button" class="mapnode" data-level="${i}" ${locked ? 'aria-disabled="true"' : ''} aria-label="${esc(label)}">` +
    `<span class="stoppic" style="--ink:${L.ink}"><img alt="" loading="lazy" decoding="async" src="art/map/${L.key}.webp">` +
    `<b class="stopnum">${i + 1}</b>${done ? `<span class="stopbadge">${STAR}</span>` : ''}${locked ? `<span class="stopbadge">${LOCK}</span>` : ''}${plane}</span>` +
    `<span class="stopname">${esc(L.n)}</span>${info}</button>${bonusHtml(L, locked)}</div>`
  );
}

// ---- the trail ----

/** A smooth line through `pts` (Catmull-Rom), as SVG path data, stopping after point `last`. */
function smoothPath(pts, last) {
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < Math.min(last, pts.length - 1); i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      e = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${(b.x + (c.x - a.x) / 6).toFixed(1)} ${(b.y + (c.y - a.y) / 6).toFixed(1)} ${(c.x - (e.x - b.x) / 6).toFixed(1)} ${(c.y - (e.y - b.y) / 6).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
  }
  return d;
}

/** Draws the trail through the middle of every stop's picture, wherever the layout put it. */
function drawTrail() {
  const way = document.querySelector('#mapc .mapway');
  const svg = way && way.querySelector('.maptrail');
  if (!svg || !way.offsetWidth) return;
  const box = way.getBoundingClientRect();
  const pts = [];
  let reach = 0; // index in `pts` of the newest open stop: the trail is bright up to there
  way.querySelectorAll('.stoppic').forEach((pic, i) => {
    const r = pic.getBoundingClientRect();
    const p = { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    const q = pts[pts.length - 1];
    // Where the path turns back on itself (two stops one above the other), swing out wide.
    if (q && Math.abs(p.x - q.x) < Math.abs(p.y - q.y) * 0.5) {
      const out = p.x > box.width / 2 ? 1 : -1;
      const room = out > 0 ? box.width - p.x : p.x;
      pts.push({ x: p.x + out * Math.max(0, Math.min(room - 14, r.width * 0.62)), y: (p.y + q.y) / 2 });
    }
    pts.push(p);
    if (i <= G.open) reach = pts.length - 1;
  });
  if (pts.length < 2) return;
  svg.setAttribute('width', box.width);
  svg.setAttribute('height', box.height);
  const all = smoothPath(pts, pts.length - 1);
  svg.innerHTML =
    `<path class="trailbed" d="${all}"/><path class="traildots" d="${all}"/>` +
    (reach > 0 ? `<path class="traildone" d="${smoothPath(pts, reach)}"/>` : '');
}

/** Scrolls a sideways map so that stop `i` sits in the middle of the screen. */
function centreOn(i) {
  const track = document.querySelector('#mapc .maptrack');
  const stop = track && track.querySelectorAll('.mapstop')[i];
  if (!stop) return;
  const t = track.getBoundingClientRect(),
    s = stop.getBoundingClientRect();
  track.scrollLeft += s.left + s.width / 2 - (t.left + t.width / 2);
}

function onMapTap(e) {
  const stop = e.target.closest('[data-level]');
  if (stop) {
    const i = +stop.dataset.level;
    if (i <= G.open) return startLevel(i);
    // A place still to come: say what opens it, and give the stop a little shake.
    SFX.click();
    toast(`Finish ${LEVELS[i - 1].n} to open ${LEVELS[i].n}`, 2400);
    stop.classList.remove('nope');
    void stop.offsetWidth;
    stop.classList.add('nope');
    return;
  }
  const wild = e.target.closest('[data-wild]');
  if (wild) return openWildPick(wild.dataset.wild);
  const go = e.target.closest('[data-go]');
  if (!go) return;
  if (go.dataset.go === 'col') openCol('map');
  else if (go.dataset.go === 'shop') openShop();
  else show('title');
}

let wired = false;
/** One listener for the whole map, and a redraw of the trail whenever the screen changes shape. */
function wireMap() {
  if (wired) return;
  wired = true;
  $('mapc').addEventListener('click', onMapTap);
  // A story with no map picture yet shows as a plain coloured stop, not a broken image.
  $('mapc').addEventListener('error', (e) => e.target.tagName === 'IMG' && e.target.remove(), true);
  if (window.ResizeObserver) new ResizeObserver(drawTrail).observe($('mapc'));
  else addEventListener('resize', drawTrail);
}

export function openMap() {
  game.st = 'menu';
  if (window.Wild) Wild.stop();
  SFX.click();
  const next = nextLevel();
  const cols = Math.ceil(LEVELS.length / 2);
  const finished = LEVELS.filter((L, i) => storyDone(i)).length;
  $('mapc').innerHTML =
    `<div class="maptrack"><div class="mapway" style="--cols:${cols};--n:${LEVELS.length}"><svg class="maptrail" aria-hidden="true"></svg>` +
    LEVELS.map((L, i) => stopHtml(L, i, next, cols)).join('') +
    `</div></div><div class="mapbar"><button type="button" class="maphome" data-go="home">Home</button>` +
    `<span class="mapprog">${STAR}<b>${finished}</b> of ${LEVELS.length} stories</span>` +
    `<button type="button" data-ico="chest" data-go="col">Collection</button><button class="b" type="button" data-ico="tool" data-go="shop">Workshop</button></div>`;
  wireMap();
  show('map');
  paintIco();
  centreOn(next);
  drawTrail();
}

export function playNext() {
  startLevel(nextLevel());
}

/** Keeps the Play button's label in step with the player's progress. */
export function syncTitle() {
  const b = $('playnext');
  if (b) b.textContent = '▶ Play: ' + LEVELS[nextLevel()].n;
}
