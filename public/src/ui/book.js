import { $ } from '../core/view.js';
import { PLANES } from '../data/planes.js';
import { STORIES } from '../data/stories.js';
import { G } from '../core/save.js';
import { show } from './hud.js';
import { openCollection } from './collection.js';

export { trophyNote } from './collection.js';

export function historyHTML() {
  return PLANES.map((p, i) => {
    const own = i <= (G.owned | 0),
      on = i === (G.fly | 0);
    const verse = p.verse ? `<span class="pv">"${p.verse}"<br>${p.ref}</span>` : '';
    if (!own)
      return `<button type="button" class="era lock" onclick="pickPlane(${i})" aria-label="Locked ${p.name}"><span class="q">🔒</span><b>${p.name}</b>${verse}</button>`;
    return `<button type="button" class="era${on ? ' on' : ''}" onclick="pickPlane(${i})" aria-label="Fly ${p.name}"><img src="${p.src}" alt="">${on ? '<em>✓ Flying</em>' : ''}<b>${p.name}</b>${verse}</button>`;
  }).join('');
}

// The Animal Book and the Trophy Case are tabs of the Collection (ui/collection.js) now.
export function openBook(back) {
  openCollection('animals', back || 'title');
}

export function openTrophies() {
  openCollection('trophies', 'title');
}

export function openStory(id) {
  const s = STORIES[id];
  if (!s) return;
  $('storyc').innerHTML =
    `<img class="storyart" src="${s.img}" alt="${s.alt}"><h2>📖 ${s.t}</h2>${s.p.map((x) => `<p>${x}</p>`).join('')}<p class="verse">${s.v}<br><b>— ${s.r}</b></p><button class="g" type="button" onclick="show('end')">Back</button><button type="button" onclick="show('title')">🏠</button>`;
  show('story');
}
