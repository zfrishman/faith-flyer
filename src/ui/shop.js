import { PILOTS } from '../data/pilots.js';
import { $ } from '../core/view.js';
import {
  PCOST,
  PLANES,
  SHOP_LAST,
  TRACKS,
  capOf,
  costOf,
  planeBase,
  tierCap,
  tierFor,
  tierOf,
  tierPlane,
  planePic,
} from '../data/planes.js';
import { LEVELS } from '../data/levels.js';
import { CHARIOT_STARS, G, fliesLike, ownsPlane, save } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show } from './hud.js';
import { historyHTML } from './book.js';
import { game } from '../core/state.js';
import { startLevel } from '../flight/run.js';

/**
 * The Workshop's Fly! button. After a flight it flies the same story again; from the title,
 * the map or a finished story it flies the newest story the player has opened.
 */
export function shopFly() {
  if (game.st === 'done') startLevel(game.cur, game.ch);
  else startLevel(G.open);
}

/**
 * Buys the next step of an upgrade. Returns true if it was bought. The Workshop is shown
 * afterwards unless `stay` is set (the Flight Report buys in place).
 */
/** The highest level of part `k` the best plane bought can carry. */
const ownCap = (k) => tierCap(k, tierOf(G.owned | 0));

export function buyUp(k, stay) {
  const lv = G.up[k],
    cap = ownCap(k);
  if (lv >= cap) return false;
  const c = costOf(k, lv);
  if (G.b < c) return false;
  G.b -= c;
  G.up[k]++;
  save();
  SFX.pair();
  if (!stay) openShop();
  return true;
}

/** Buys the next plane and shows it off; `then` says where "Nice!" leads (the Workshop if not given). */
export function buyPlane(then) {
  if ((G.owned | 0) >= SHOP_LAST) return;
  const c = PCOST[(G.owned | 0) + 1];
  if (G.b < c) return;
  const prev = G.owned | 0;
  G.b -= c;
  G.owned = prev + 1;
  G.fly = G.owned;
  G.plane = G.fly;
  save();
  SFX.win();
  showReveal(prev, typeof then === 'function' ? then : openShop);
}

// What a child sees of a plane: five rows of pieces to count, each with its number (2/6).
// Each row is one thing the plane can do, counted the way the flight counts it
// (flight/plane-stats.js): Health is exactly the bars the flight will show.
const UP_ICON = { armor: '🛡️', fuel: '⛽', engine: '🔥', wings: '🪶', magnet: '🧲' };

/** How plane `i` flies with the parts it can carry: health bars, climb, dive, fuel, boosts. */
function flyingAs(i) {
  const b = planeBase(fliesLike(i)),
    lv = (k) => Math.min(G.up[k] || 0, tierCap(k, b.tier));
  return {
    name: b.word,
    tier: b.tier,
    hearts: 2 + lv('armor'),
    climb: Math.round(b.climb * (1 + lv('wings') * 0.05) * 5),
    dive: Math.round(b.dive * (1 + lv('wings') * 0.05) * 5),
    fuel: 1 + lv('fuel'),
    boost: b.tier >= 2 ? 1 + lv('engine') : 0,
  };
}

const STAT_ROWS = [
  ['❤️', 'Health', 'hearts', 6, 'he'],
  ['⬆️', 'Climb', 'climb', 7, 'sp'],
  ['⬇️', 'Dive', 'dive', 7, 'gl'],
  ['⛽', 'Fuel', 'fuel', 5, 'fu'],
  ['🔥', 'Boost', 'boost', 4, 'bo'],
];

function statBars(i) {
  const f = flyingAs(i);
  // Each row is counted, not estimated: one piece for each step, and the number beside it.
  return STAT_ROWS.map(([ico, name, k, max, cls]) => {
    const n = Math.min(max, f[k]),
      pips = Array.from({ length: max }, (_, p) => `<i class="${p < n ? 'on' : ''}"></i>`).join('');
    return `<div class="stat" data-stat="${k}" data-n="${n}"><i>${ico}</i><span>${name}</span><div class="statpips ${cls}" role="img" aria-label="${name}: ${n} of ${max}">${pips}</div><b class="statnum">${n}/${max}</b></div>`;
  }).join('');
}

function showReveal(prev, then) {
  const A = PLANES[prev],
    B = PLANES[G.fly],
    a = flyingAs(prev),
    b = flyingAs(G.fly);
  const news =
    b.tier > a.tier
      ? `<p class="tiernew"><b>A stronger plane!</b> It can carry better parts${a.tier === 1 ? ', and it has an engine: press 🔥 to boost' : ''}.</p>`
      : `<p class="tiernew">A <b>${b.name}</b>: ${b.name === 'Climber' ? 'quick to rise, slow to drop' : b.name === 'Diver' ? 'quick to drop, slow to rise' : 'even up and down'}.</p>`;
  $('notec').innerHTML =
    `<h2>${B.name}</h2><img alt="" src="${B.src}" style="height:92px"><p style="font-size:18px">Was ${A.name}</p>${news}<div class="revealstats">${statBars(G.fly | 0)}</div><button class="g" type="button" id="revealok">Nice!</button>`;
  $('revealok').onclick = () => then();
  show('note');
}

let planeNote = '';
let tab = 'ups'; // which half of the Workshop is showing: 'ups' (upgrades) or 'planes'

/** Chooses who sits in the cockpit (data/pilots.js) and saves it. */
export function pickPilot(n) {
  if (!PILOTS[n] || (G.pilot | 0) === n) return;
  G.pilot = n;
  save();
  SFX.tap();
  renderShop();
}

export function pickPlane(i) {
  if (!ownsPlane(i)) {
    const p = PLANES[i],
      L = LEVELS.find((x) => x.key === p.story);
    planeNote =
      i <= SHOP_LAST
        ? i === (G.owned | 0) + 1
          ? `The ${p.name} costs ${PCOST[i]} ✨. You have ${G.b} ✨.`
          : `The ${p.name} costs ${PCOST[i]} ✨. Get the planes before it first.`
        : L
          ? `Win every star and sticker in ${L.n} to fly the ${p.name}.`
          : `Win ${CHARIOT_STARS} stars to fly the ${p.name}.`;
    SFX.tap();
    renderShop();
    return;
  }
  planeNote = '';
  G.fly = i;
  G.plane = i;
  save();
  SFX.click();
  renderShop();
}

export function openShop() {
  planeNote = '';
  tab = 'ups';
  SFX.click();
  renderShop();
}

/** One upgrade: what it is, how far along it is, and a button that says plainly if it can be bought. */
function upgradeTile(tr) {
  const lv = G.up[tr.k],
    cap = capOf(tr.k),
    maxed = lv >= cap,
    // The next level may be more than the best plane bought can carry: then the tile shows
    // the plane that can, instead of a price.
    locked = !maxed && lv >= ownCap(tr.k),
    c = maxed ? 0 : costOf(tr.k, lv),
    can = !maxed && !locked && G.b >= c,
    soon = !maxed && !locked && !can && G.b >= c * 0.6;
  const pips = Array.from(
    { length: cap },
    (_, i) => `<i class="${i < lv ? 'on' : i >= ownCap(tr.k) ? 'shut' : ''}"></i>`,
  ).join('');
  const opener = PLANES[tierPlane(tierFor(tr.k, lv + 1))];
  const buy = maxed
    ? '<span class="upgmax">★ All done!</span>'
    : locked
      ? `<span class="upglock" role="img" aria-label="Needs the ${opener.name}"><img alt="" src="${planePic(opener)}"><small>Needs the ${opener.name}</small></span>`
      : can
        ? `<button class="g" type="button" data-up="${tr.k}" aria-label="Get ${tr.n} for ${c} blessings">Get · ${c} ✨</button>`
        : `<button type="button" disabled aria-label="${tr.n} costs ${c} blessings">${soon ? 'Almost! ' : ''}${c} ✨</button>`;
  return `<div class="upg ${maxed ? 'max' : locked ? 'locked' : can ? 'can' : soon ? 'soon' : 'cant'}" data-track="${tr.k}"><div class="upgtop"><i>${UP_ICON[tr.k] || '⭐'}</i><div><b>${tr.n}</b><span>${tr.d}</span></div></div><div class="pipbar" role="img" aria-label="Level ${lv} of ${cap}">${pips}</div>${buy}</div>`;
}

/** The next plane in line: the Workshop's big prize, always in view. */
function nextPlaneCard() {
  const n = (G.owned | 0) + 1;
  if (n > SHOP_LAST)
    return '<div class="nextplane"><b>You have every Workshop plane!</b><small>Story planes are won with ⭐ stars.</small></div>';
  const np = PLANES[n],
    c = PCOST[n],
    can = G.b >= c,
    pct = Math.min(100, Math.round((G.b / c) * 100));
  const buy = can
    ? `<button class="g" type="button" id="planebuybtn" aria-label="Get the ${np.name} for ${c} blessings">Get · ${c} ✨</button>`
    : `<div class="bar slimbar"><div style="width:${pct}%"></div></div><span class="need">${G.b} / ${c} ✨</span>`;
  return `<div class="nextplane ${can ? 'can' : ''}"><div class="nphead"><img src="${planePic(np)}" alt=""><div><small>Next plane</small><b>${np.name}</b></div></div>${buy}</div>`;
}

function renderShop() {
  const p = PLANES[G.fly] || PLANES[0];
  $('sbl').textContent = G.b;
  const verse = p.verse ? `<p class="pv">"${p.verse}" — ${p.ref}</p>` : '';
  $('myplane').innerHTML =
    `<div class="mphead"><img id="shopplane" src="${planePic(p)}" alt="Your plane"><div><small>Your plane</small><b>${p.name}</b></div></div>${statBars(G.fly | 0)}${verse}`;
  $('planebuy').innerHTML = nextPlaneCard();
  $('ups').innerHTML = TRACKS.map(upgradeTile).join('');
  $('history').innerHTML =
    (planeNote ? `<p id="planenote">${planeNote}</p>` : '') + `<div class="shelves">${historyHTML()}</div>`;
  $('shop').classList.toggle('showplanes', tab === 'planes');
  $('tabups').classList.toggle('on', tab === 'ups');
  $('tabplanes').classList.toggle('on', tab === 'planes');
  show('shop');
}

/** Attaches the Workshop's buttons once; the tiles are redrawn often, so the clicks are caught on the screen. */
export function wireShop() {
  $('shop').addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.up) buyUp(b.dataset.up);
    else if (b.id === 'planebuybtn') buyPlane();
    else if (b.dataset.tab) {
      tab = b.dataset.tab;
      planeNote = '';
      SFX.click();
      renderShop();
    }
  });
}
