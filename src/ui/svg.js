import { paintIco } from '../render/item-icons.js';

export const CHEST_SVG =
  '<svg class="chestsvg" viewBox="0 0 64 64" aria-hidden="true"><g class="lid"><path d="M10 32 V27 Q10 12 32 12 Q54 12 54 27 V32 Z" fill="#e0a04a" stroke="#6a3c14" stroke-width="2"/><path d="M12 29 H52" stroke="#f2d56a" stroke-width="3"/><path d="M32 14 V29" stroke="#f2d56a" stroke-width="2.5"/></g><path d="M8 32 H56 V54 Q56 58 51 58 H13 Q8 58 8 54 Z" fill="#c4843a" stroke="#6a3c14" stroke-width="2"/><path d="M8 40 H56" stroke="#f2d56a" stroke-width="4"/><circle cx="32" cy="48" r="3.3" fill="#5a3b16"/><circle cx="32" cy="48" r="1.3" fill="#ffe98a"/><path class="spark" d="M50 7 l1.4 3.5 3.5 1.4 -3.5 1.4 -1.4 3.5 -1.4-3.5 -3.5-1.4 3.5-1.4 z" fill="#fff6c0"/></svg>';

export const TOOL_SVG =
  '<svg class="toolsvg" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="38" width="6" height="18" rx="2" fill="#a86a32"/><rect x="3" y="30" width="16" height="9" rx="2" fill="#dfe6ea" stroke="#5a3b16" stroke-width="1.6"/><path d="M44 52 L44 30" stroke="#8a5a2a" stroke-width="5" stroke-linecap="round"/><path d="M36 16 h16 v7 h-5 l-3 7 h-5 l-3-7 h-5 z" fill="#eef3f6" stroke="#5a3b16" stroke-width="1.6"/><path d="M38 16 a8 8 0 0 1 16 0" fill="none" stroke="#dfe6ea" stroke-width="4"/></svg>';

export const GAMES_SVG =
  '<svg class="gamessvg" viewBox="0 0 64 64" aria-hidden="true"><circle cx="29" cy="35" r="24" fill="#fff6e0" stroke="#5a3b16" stroke-width="2"/><circle cx="29" cy="35" r="17" fill="#e2556a"/><circle cx="29" cy="35" r="10.5" fill="#fff6e0"/><circle cx="29" cy="35" r="4.5" fill="#e2556a"/><path d="M29 35 L51 13" stroke="#5a3b16" stroke-width="3.4" stroke-linecap="round"/><path d="M47 9 l10 -3 -3 10 -9 2 z" fill="#f2c53d" stroke="#5a3b16" stroke-width="2" stroke-linejoin="round"/></svg>';

export function paintButtonIcons() {
  paintIco();
}
