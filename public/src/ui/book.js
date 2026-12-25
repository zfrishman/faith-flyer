import { $ } from '../core/view.js';
import { ABR_T, ALL_T, BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { PLANES } from '../data/planes.js';
import { STORIES } from '../data/stories.js';
import { IMG } from '../core/assets.js';
import { G } from '../core/save.js';
import { show } from './hud.js';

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

export function openBook(back) {
  $('bookc').innerHTML =
    `<h2>📖 Animal Book</h2><p>Find the animals, two by two. Most of them travel near Noah.</p><div class="grid g4">${BOOK.map(
      (a) => {
        const got = G.found.a.includes(a.id);
        return `<button type="button" class="slot ${got ? '' : 'lock'}"><img src="art/animal-${a.id}.webp" alt="">${got ? a.name : '?'}</button>`;
      },
    ).join('')}</div><button class="g" type="button" onclick="show('${back || 'title'}')">Done</button>`;
  show('book');
}

export function trophyNote(id) {
  const t = ALL_T.find((x) => x.id === id);
  if (!t) return;
  const src = IMG[id] && IMG[id].src ? IMG[id].src : '';
  $('notec').innerHTML =
    `${src ? `<img class="shopplane" src="${src}" alt="">` : ''}<h2>${t.name}</h2><p>${t.note}</p><button class="g" type="button" onclick="openTrophies()">OK</button>`;
  show('note');
}

function shelf(title, list) {
  return `<h2 style="font-size:26px">${title}</h2><div class="shelf grid g4">${list
    .map((t) => {
      const got = G.found.t.includes(t.id),
        src = IMG[t.id].src;
      return `<button type="button" class="slot ${got ? '' : 'lock'}" ${got ? `onclick="trophyNote('${t.id}')"` : ''}><img src="${src}" alt="">${got ? t.name : '?'}</button>`;
    })
    .join('')}</div>`;
}

export function openTrophies() {
  $('casec').innerHTML =
    `<h2>🏆 Trophy Case</h2>${shelf('Garden of Eden', EDEN_MAIN)}${shelf('More from Eden', EDEN_BONUS)}${shelf("Noah's Ark", NOAH_T)}${shelf("Abraham's Tent", ABR_T)}<button class="g" type="button" onclick="show('title')">Done</button>`;
  show('case');
}

export function openStory(id) {
  const s = STORIES[id];
  if (!s) return;
  $('storyc').innerHTML =
    `<img class="storyart" src="${s.img}" alt="${s.alt}"><h2>📖 ${s.t}</h2>${s.p.map((x) => `<p>${x}</p>`).join('')}<p class="verse">${s.v}<br><b>— ${s.r}</b></p><button class="g" type="button" onclick="show('end')">Back</button><button type="button" onclick="show('title')">🏠</button>`;
  show('story');
}
