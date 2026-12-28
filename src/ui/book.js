import { $ } from '../core/view.js';
import { PCOST, PLANES, SHOP_LAST } from '../data/planes.js';
import { LEVELS } from '../data/levels.js';
import { STORIES } from '../data/stories.js';
import { CHARIOT_STARS, G, ownsPlane, totalStars } from '../core/save.js';
import { show } from './hud.js';
import { openCollection } from './collection.js';

export { trophyNote } from './collection.js';

export function historyHTML() {
  return PLANES.map((p, i) => {
    const own = ownsPlane(i),
      on = i === (G.fly | 0);
    const verse = p.verse ? `<span class="pv">"${p.verse}"<br>${p.ref}</span>` : '';
    if (!own && i > SHOP_LAST) {
      // A story plane is won, not bought: say how.
      const L = LEVELS.find((x) => x.key === p.story);
      const how = L ? `Win 3 stars in ${L.n}` : `Win ${CHARIOT_STARS} stars (you have ${totalStars()})`;
      return `<button type="button" class="era lock prize" onclick="pickPlane(${i})" aria-label="${p.name}. ${how}."><img src="${p.src}" alt=""><b>${p.name}</b><span class="howto">⭐ ${how}</span></button>`;
    }
    if (!own)
      return `<button type="button" class="era lock" onclick="pickPlane(${i})" aria-label="Locked ${p.name}"><span class="q">🔒</span><b>${p.name}</b><span class="cost">${PCOST[i]} ✨</span>${verse}</button>`;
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
