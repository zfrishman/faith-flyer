import { game } from '../core/state.js';
import { SFX } from '../core/audio.js';
import { show } from './hud.js';
import { openMap } from './map.js';

// Every menu has the same two ways out in the same two corners: Home on the left,
// the Level Map on the right. The buttons only carry `data-go`; this is where they lead.
const HOME =
  '<button class="mb" type="button" data-go="home" aria-label="Home"><i>🏠</i><span>Home</span></button>';
const MAP =
  '<button class="mb" type="button" data-go="map" aria-label="Level Map"><i>🗺️</i><span>Map</span></button>';

/** The bar at the top of a menu: Home, whatever the menu puts in the middle, Map. */
export function menuBar(middle) {
  return `<div class="mbar">${HOME}${middle}${MAP}</div>`;
}

export function goHome() {
  SFX.click();
  game.pausedFrom = null;
  game.st = 'menu';
  show('title');
}

export function wireMenuNav() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-go]');
    // The Level Map has its own bar with more places to go, and handles it itself.
    if (!b || b.closest('#map')) return;
    if (b.dataset.go === 'map') openMap();
    else if (b.dataset.go === 'home') goHome();
  });
}
