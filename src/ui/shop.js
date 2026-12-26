import { $ } from '../core/view.js';
import { PCOST, PLANES, SHOP_LAST, TRACKS, capOf, costOf, planeBase } from '../data/planes.js';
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
  startLevel(game.st === 'done' ? game.cur : G.open);
}

/**
 * Buys the next step of an upgrade. Returns true if it was bought. The Workshop is shown
 * afterwards unless `stay` is set (the Flight Report buys in place).
 */
export function buyUp(k, stay) {
  const lv = G.up[k],
    cap = capOf(k);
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

function planeStat(i) {
  const b = planeBase(fliesLike(i));
  return {
    speed: b.speed.toFixed(1),
    glide: b.glide.toFixed(1),
    fuel: b.fuel,
    hearts: b.hearts,
  };
}

function showReveal(prev, then) {
  const A = PLANES[prev],
    B = PLANES[G.fly],
    a = planeStat(prev),
    b = planeStat(G.fly);
  const bar = (n, x, y, max) =>
    `<p style="margin:.35em 0 .1em;text-align:left">${n} <b>${x}</b> → <b>${y}</b></p><div class="bar"><div style="width:${Math.max(6, Math.min(100, (y / max) * 100))}%"></div></div>`;
  $('notec').innerHTML =
    `<h2>${B.name}</h2><img alt="" src="${B.src}" style="height:92px"><p style="font-size:18px">Was ${A.name}</p>${bar('Top speed', a.speed, b.speed, Math.max(14, +b.speed + 0.4))}${bar('Glide sink', a.glide, b.glide, 10)}${bar('Fuel', a.fuel, b.fuel, Math.max(180, b.fuel))}${bar('Hearts', a.hearts, b.hearts, Math.max(160, b.hearts))}<button class="g" type="button" id="revealok">Nice!</button>`;
  $('revealok').onclick = () => then();
  show('note');
}

// What a child sees of a plane: four bars, not four numbers. Each bar runs from the weakest
// plane with no upgrades to the strongest with every upgrade, so buying anything moves one.
const UP_ICON = { armor: '🛡️', fuel: '⛽', engine: '⚙️', wings: '🪶', magnet: '🧲', launch: '🏹' };
// The same sums as flight/plane-stats.js and step() in flight/run.js; keep them in step.
const WING_STEP = 0.4,
  ENGINE_STEP = 0.7,
  TANK_STEP = 40,
  ARMOR_STEP = 10;

/** How plane `i` flies with the player's upgrades. `sink` is how fast it falls: less is better. */
function flying(i, up) {
  const b = planeBase(fliesLike(i));
  return {
    speed: b.speed + up.engine * ENGINE_STEP,
    sink: Math.max(b.glideFloor || 5.2, b.glide - up.wings * WING_STEP),
    fuel: b.fuel + up.fuel * TANK_STEP,
    hearts: b.hearts + up.armor * ARMOR_STEP,
  };
}

let statRange = null;
function ranges() {
  if (statRange) return statRange;
  const none = { engine: 0, wings: 0, fuel: 0, armor: 0 },
    all = { engine: capOf('engine'), wings: capOf('wings'), fuel: capOf('fuel'), armor: capOf('armor') };
  const every = PLANES.slice(0, SHOP_LAST + 1).flatMap((_, i) => {
    const b = planeBase(i);
    const at = (up) => ({
      speed: b.speed + up.engine * ENGINE_STEP,
      sink: Math.max(b.glideFloor || 5.2, b.glide - up.wings * WING_STEP),
      fuel: b.fuel + up.fuel * TANK_STEP,
      hearts: b.hearts + up.armor * ARMOR_STEP,
    });
    return [at(none), at(all)];
  });
  statRange = {};
  for (const k of ['speed', 'sink', 'fuel', 'hearts']) {
    const v = every.map((f) => f[k]);
    statRange[k] = [Math.min(...v), Math.max(...v)];
  }
  return statRange;
}

function statBars(i) {
  const f = flying(i, G.up),
    r = ranges();
  const row = (ico, name, k, cls, lessIsMore) => {
    let t = (f[k] - r[k][0]) / (r[k][1] - r[k][0] || 1);
    if (lessIsMore) t = 1 - t;
    const pct = Math.round(10 + 90 * Math.max(0, Math.min(1, t)));
    return `<div class="stat" data-stat="${k}"><i>${ico}</i><span>${name}</span><div class="statbar ${cls}" role="img" aria-label="${name} ${pct} out of 100"><div style="width:${pct}%"></div></div></div>`;
  };
  return (
    row('⚡', 'Speed', 'speed', 'sp') +
    row('🪶', 'Glide', 'sink', 'gl', true) +
    row('⛽', 'Fuel', 'fuel', 'fu') +
    row('❤️', 'Hearts', 'hearts', 'he')
  );
}

let planeNote = '';
let tab = 'ups'; // which half of the Workshop is showing: 'ups' (upgrades) or 'planes'

export function pickPlane(i) {
  if (!ownsPlane(i)) {
    const p = PLANES[i],
      L = LEVELS.find((x) => x.key === p.story);
    planeNote =
      i <= SHOP_LAST
        ? 'Get the planes before it first.'
        : L
          ? `Win all 3 stars in ${L.n} to fly the ${p.name}.`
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
    c = maxed ? 0 : costOf(tr.k, lv),
    can = !maxed && G.b >= c,
    soon = !maxed && !can && G.b >= c * 0.6;
  const pips = Array.from({ length: cap }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
  const buy = maxed
    ? '<span class="upgmax">★ All done!</span>'
    : can
      ? `<button class="g" type="button" data-up="${tr.k}" aria-label="Get ${tr.n} for ${c} blessings">Get · ${c} ✨</button>`
      : `<button type="button" disabled aria-label="${tr.n} costs ${c} blessings">${soon ? 'Almost! ' : ''}${c} ✨</button>`;
  return `<div class="upg ${maxed ? 'max' : can ? 'can' : soon ? 'soon' : 'cant'}" data-track="${tr.k}"><div class="upgtop"><i>${UP_ICON[tr.k] || '⭐'}</i><div><b>${tr.n}</b><span>${tr.d}</span></div></div><div class="pipbar" role="img" aria-label="Level ${lv} of ${cap}">${pips}</div>${buy}</div>`;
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
  return `<div class="nextplane ${can ? 'can' : ''}"><div class="nphead"><img src="${np.src}" alt=""><div><small>Next plane</small><b>${np.name}</b></div></div>${buy}</div>`;
}

function renderShop() {
  const p = PLANES[G.fly] || PLANES[0];
  $('sbl').textContent = G.b;
  const verse = p.verse ? `<p class="pv">"${p.verse}" — ${p.ref}</p>` : '';
  $('myplane').innerHTML =
    `<div class="mphead"><img id="shopplane" src="${p.src}" alt="Your plane"><div><small>Your plane</small><b>${p.name}</b></div></div>${statBars(G.fly | 0)}${verse}`;
  $('planebuy').innerHTML = nextPlaneCard();
  $('ups').innerHTML = TRACKS.map(upgradeTile).join('');
  $('history').innerHTML =
    (planeNote ? `<p id="planenote">${planeNote}</p>` : '') + `<div class="planes">${historyHTML()}</div>`;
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
