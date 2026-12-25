import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { paintIco } from '../render/item-icons.js';
import { G } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show } from './hud.js';
import { startLevel } from '../flight/run.js';
import { WILD3, wildSave, wildUnlocked } from '../flight/wild-bridge.js';

export function openMap() {
  game.st = 'menu';
  if (window.Wild) Wild.stop();
  SFX.click();
  const nodes = LEVELS.map((L, i) => {
    const locked = i > G.open;
    const best = G.lb[i] || 0;
    return `<button type="button" class="mapnode ${locked ? 'lock' : i === game.cur ? 'on' : ''}" ${locked ? 'disabled' : `onclick="startLevel(${i})"`}><b>${i + 1}</b><br>${L.n}<br>${locked ? 'Locked' : best ? best + ' m' : 'Ready'}</button>`;
  }).join('');
  const bonus = WILD3.map((meta) => {
    const open = wildUnlocked(meta.id);
    const best = wildSave(meta.id).best || 0;
    return open
      ? `<button type="button" class="mapnode mapbonus" onclick="openWildPick('${meta.id}')"><b>${meta.title}</b><br>${best ? best + ' m' : 'Ready'}</button>`
      : `<button type="button" class="mapnode mapbonus lock" disabled><b>${meta.title}</b><br>Locked<br>${meta.lock}</button>`;
  }).join('');
  $('mapc').innerHTML =
    `<h2>Level Map</h2><p>Fly a story. Reach the finish to open the next one.</p><div class="mapgrid">${nodes}</div><div class="bonusblock"><p>Bonus / 3-D</p><div class="bonusgrid">${bonus}</div></div><div class="rowbtns"><button type="button" data-ico="chest" onclick="openCol('map')">Collection</button><button class="b" type="button" data-ico="tool" onclick="openShop()">Workshop</button><button type="button" onclick="show('title')">Home</button></div>`;
  show('map');
  paintIco();
}

/** The level the big Play button starts: the newest story the player has opened. */
function nextLevel() {
  return Math.max(0, Math.min(LEVELS.length - 1, G.open | 0));
}

export function playNext() {
  startLevel(nextLevel());
}

/** Keeps the Play button's label in step with the player's progress. */
export function syncTitle() {
  const b = $('playnext');
  if (b) b.textContent = '▶ Play: ' + LEVELS[nextLevel()].n;
}
