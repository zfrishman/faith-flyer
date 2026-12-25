import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { PLANES } from '../data/planes.js';
import { G } from '../core/save.js';

/** Fills in the title screen's "where am I?" line: the story reached, blessings, and the plane. */
function paintTitle() {
  const story = Math.max(0, Math.min(LEVELS.length - 1, G.open | 0));
  $('tprogtxt').textContent = `Story ${story + 1} of ${LEVELS.length}`;
  $('tdots').innerHTML = LEVELS.map(
    (_, i) => `<i class="${i < story ? 'done' : i === story ? 'now' : ''}"></i>`,
  ).join('');
  $('tbless').textContent = G.b | 0;
  const plane = PLANES[G.fly | 0] || PLANES[0];
  if (!$('titleplane').src.endsWith(plane.src)) $('titleplane').src = plane.src;
}

/** Keeps the title screen up to date: now, and every time it is shown again. */
export function wireTitle() {
  paintTitle();
  new MutationObserver(() => {
    if ($('title').classList.contains('on')) paintTitle();
  }).observe($('title'), { attributes: true, attributeFilter: ['class'] });
}
