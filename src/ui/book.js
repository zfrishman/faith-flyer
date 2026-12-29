import { PILOTS } from '../data/pilots.js';
import { pilotPortrait } from '../render/pilot.js';
import { $ } from '../core/view.js';
import { PCOST, PLANES, SHOP_LAST, TIERS, planeBase, tierOf, tierPlane, planePic } from '../data/planes.js';
import { LEVELS } from '../data/levels.js';
import { STORIES } from '../data/stories.js';
import { CHARIOT_STARS, G, ownsPlane, totalStars } from '../core/save.js';
import { show } from './hud.js';
import { openCollection } from './collection.js';

export { trophyNote } from './collection.js';

// What each tier of planes adds, in words a child can read on its shelf.
const TIER_WORD = [
  '',
  'Steering and armor',
  'Adds the boost',
  'Boost cuts through wind',
  'Boost knocks hazards aside',
];
const KIND_ICON = { Steady: '➡️', Climber: '↗️', Diver: '↘️' };

/**
 * The planes, on shelves: one for each tier, headed by what the tier adds, then the story
 * planes. The plane that opens a tier comes first on its shelf and is marked; every bought
 * plane says how it flies (steady, climber or diver), locked or not.
 */
export function historyHTML() {
  const mine = tierOf(G.owned | 0);
  const tiles = PLANES.map((p, i) => planeTile(p, i));
  let html = '';
  for (let t = 1; t <= TIERS; t++) {
    const from = tierPlane(t),
      to = t < TIERS ? tierPlane(t + 1) : SHOP_LAST + 1;
    html +=
      `<section class="shelf${t <= mine ? ' open' : ''}" data-tier="${t}"><h3><b>Tier ${t}</b><span>${TIER_WORD[t]}</span>` +
      `${t > mine ? `<small>🔒 Opens with the ${PLANES[from].name}</small>` : ''}</h3><div class="planes">${tiles.slice(from, to).join('')}</div></section>`;
  }
  // Who sits in the cockpit: one tap chooses.
  const who = G.pilot | 0,
    pilots =
      `<section class="shelf open pilots" data-tier="pilot"><h3><b>Your pilot</b><span>Who is flying?</span></h3><div class="pilotrow">` +
      PILOTS.map(
        (p, n) =>
          `<button type="button" class="pilotb${n === who ? ' on' : ''}" data-pilot="${n}" aria-pressed="${n === who}" aria-label="Pilot ${n + 1}" onclick="pickPilot(${n})"><img alt="" src="${pilotPortrait(n)}"></button>`,
      ).join('') +
      `</div></section>`;
  return (
    pilots +
    html +
    `<section class="shelf open" data-tier="story"><h3><b>Story planes</b><span>Won with ⭐ stars, not bought</span></h3><div class="planes">${tiles.slice(SHOP_LAST + 1).join('')}</div></section>`
  );
}

function planeTile(p, i) {
  {
    const own = ownsPlane(i),
      on = i === (G.fly | 0),
      shop = i <= SHOP_LAST,
      word = shop ? planeBase(i).word : '',
      kind = shop ? `<span class="kind" data-kind="${word}">${KIND_ICON[word]} ${word}</span>` : '',
      opener = shop && i > 0 && tierPlane(tierOf(i)) === i;
    const verse = p.verse ? `<span class="pv">"${p.verse}"<br>${p.ref}</span>` : '';
    if (!own && i > SHOP_LAST) {
      // A story plane is won, not bought: say how.
      const L = LEVELS.find((x) => x.key === p.story);
      const how = L ? `Win everything in ${L.n}` : `Win ${CHARIOT_STARS} stars (you have ${totalStars()})`;
      return `<button type="button" class="era lock prize" onclick="pickPlane(${i})" aria-label="${p.name}. ${how}."><img src="${planePic(p)}" alt=""><b>${p.name}</b><span class="howto">⭐ ${how}</span></button>`;
    }
    if (!own)
      return `<button type="button" class="era lock${opener ? ' opener' : ''}" onclick="pickPlane(${i})" aria-label="Locked ${p.name}, ${word}, ${PCOST[i]} blessings"><span class="q">🔒</span>${opener ? '<i class="newp">New powers!</i>' : ''}<b>${p.name}</b>${kind}<span class="cost">${PCOST[i]} ✨</span>${verse}</button>`;
    return `<button type="button" class="era${on ? ' on' : ''}" onclick="pickPlane(${i})" aria-label="Fly ${p.name}"><img src="${planePic(p)}" alt="">${on ? '<em>✓ Flying</em>' : ''}<b>${p.name}</b>${kind}${verse}</button>`;
  }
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
