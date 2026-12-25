import { wireMenuNav } from './menu-nav.js';
import { watchOrientation } from './orientation.js';
import { wireShop } from './shop.js';
import { wireTitle } from './title.js';

/** One start-up step for the menu screens. Needs the saved game to be loaded. */
export function wireMenus() {
  wireMenuNav();
  wireTitle();
  wireShop();
  watchOrientation();
}
