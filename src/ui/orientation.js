import { game } from '../core/state.js';
import { openFlightMenu } from './flight-menu.js';

// The game is laid out for a screen held sideways. Held upright, the "Turn your tablet
// sideways" card (#turn, shown by a media query in css/menus.css) covers everything.
// This pauses a flight underneath it, so the plane does not fly on unseen.
function pauseIfUpright(upright) {
  if (!upright) return;
  if (game.st === 'wild') {
    if (window.Wild) Wild.pause();
  } else openFlightMenu(); // does nothing unless a flight is under way
}

export function watchOrientation() {
  const q = matchMedia('(orientation: portrait)');
  q.addEventListener('change', (e) => pauseIfUpright(e.matches));
  // A flight can also start while the screen is already upright (a level button tapped
  // just before turning): check again whenever the window changes size.
  addEventListener('resize', () => pauseIfUpright(q.matches));
}
