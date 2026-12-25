import { game } from '../core/state.js';
import { openMap } from './map.js';

// Every menu has the same way out in the same corner: Home, top left, which leads to the
// journey map. The button only carries `data-go`; this is where it leads.
const HOME =
  '<button class="mb" type="button" data-go="home" aria-label="Home"><i>🏠</i><span>Home</span></button>';

/** The bar at the top of a menu: Home, then whatever the menu puts beside it. */
export function menuBar(middle) {
  return `<div class="mbar">${HOME}${middle}</div>`;
}

export function goHome() {
  game.pausedFrom = null;
  openMap();
}

export function wireMenuNav() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-go]');
    // "map" is the same place as "home": the map is the home screen.
    if (b && (b.dataset.go === 'home' || b.dataset.go === 'map')) goHome();
  });
}
