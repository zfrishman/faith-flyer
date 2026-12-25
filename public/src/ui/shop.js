import { $ } from '../core/view.js';
import { PCOST, PLANES, TANK_MAX, TRACKS, capOf, costOf, planeBase } from '../data/planes.js';
import { G, save } from '../core/save.js';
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
  if ((G.owned | 0) >= PLANES.length - 1) return;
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
  const b = planeBase(i);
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

let planeNote = '';

export function pickPlane(i) {
  if (i > (G.owned | 0)) {
    planeNote = 'Keep upgrading to unlock';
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
  SFX.click();
  renderShop();
}

function renderShop() {
  const p = PLANES[G.fly] || PLANES[0];
  const stt = planeStat(G.fly || 0);
  $('shopplane').src = p.src;
  $('sbl').textContent = G.b;
  const tracks = TRACKS.map((tr) => {
    const lv = G.up[tr.k],
      cap = capOf(tr.k),
      c = lv >= cap ? 0 : costOf(tr.k, lv),
      soon = lv < cap && G.b < c && G.b >= c * 0.6;
    const aw = 64 + lv * 14,
      ah = 74 + lv * 16;
    const meter =
      tr.k === 'fuel'
        ? `<div class="tankbox"><div class="tankcap"></div><div class="tank" style="height:${36 + lv * 8}px"><i style="height:${Math.round(16 + (lv / TANK_MAX) * 80)}%"></i></div></div><span class="pips">Level ${lv} / ${cap}</span>`
        : tr.k === 'armor'
          ? `<svg class="shield" width="${aw}" height="${ah}" viewBox="0 0 100 120" aria-hidden="true"><path d="M50 6 L94 24 L82 78 L50 112 L18 78 L6 24 Z" fill="#e89018" stroke="#8a4e12" stroke-width="6"/><path d="M50 22 L76 34 L68 74 L50 96 L32 74 L24 34 Z" fill="#ffe08a"/></svg><span class="pips">Level ${lv} / ${cap}</span>`
          : `<span class="pips">${'★'.repeat(lv)}${'☆'.repeat(cap - lv)}</span>`;
    return `<div class="${tr.k === 'fuel' ? 'fuelcard' : ''}${tr.k === 'armor' ? ' armorcard' : ''}"><b>${tr.n}</b><br><span style="font-size:18px">${tr.d}</span><br>${meter}<br>${lv >= cap ? '<b>MAX!</b>' : `<button type="button" class="${soon ? 'soon' : ''}" ${G.b >= c ? '' : 'disabled'} onclick="buyUp('${tr.k}')">${c} ✨${soon ? ' · Almost!' : ''}</button>`}</div>`;
  }).join('');
  let planeBtn = '<b>All planes for now!</b>';
  if ((G.owned | 0) < PLANES.length - 1) {
    const np = PLANES[(G.owned | 0) + 1],
      c = PCOST[(G.owned | 0) + 1],
      soon = G.b < c && G.b >= c * 0.6;
    planeBtn = `<img src="${np.src}" alt="" style="height:64px"><br><b>Next: ${np.name}</b><br><span style="font-size:18px">${np.year}</span><br><button type="button" class="${soon ? 'soon' : ''}" ${G.b >= c ? '' : 'disabled'} onclick="buyPlane()">${c} ✨${soon ? ' · Almost!' : ''}</button>`;
  }
  // A plane with a many-coloured wake shows all its colours; the rest show their trail colour.
  const ribbons = (p.wake && p.wake.ribbons) || [];
  const trailCss =
    ribbons.length > 2
      ? `background:linear-gradient(90deg,${ribbons.map((r) => r[0]).join(',')})`
      : `background:${p.trail}`;
  const verseLine = p.verse ? `<br><span class="pv">"${p.verse}" — ${p.ref}</span>` : '';
  const flycard = `<div class="flycard"><img src="${p.src}" alt=""><div><b>${p.name}</b> · Flying<br>Speed ${stt.speed} · Glide sink ${stt.glide}<br>Fuel ${stt.fuel} · Hearts ${stt.hearts}<br><i class="traildot" style="${trailCss}"></i> Trail${verseLine}</div></div>${planeNote ? `<p id="planenote">${planeNote}</p>` : ''}`;
  $('ups').innerHTML = tracks;
  $('history').innerHTML = flycard + `<div class="planes">${historyHTML()}</div>`;
  if (!$('planebuy')) $('ups').insertAdjacentHTML('beforebegin', '<div id="planebuy"></div>');
  $('planebuy').innerHTML = planeBtn;
  show('shop');
}
