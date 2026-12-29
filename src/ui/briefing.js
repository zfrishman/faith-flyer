// The page before a flight. Tapping a stop on the map (a chapter of a story) opens this
// instead of starting to fly. The story is what it is about; there are no words on it that a
// child does not need.
//   (bar)     back to the map; which story this is (its picture, name and colour) over the
//             chapter's name; the way to the Workshop
//   (left)    the chapter's picture
//   (right)   the story this chapter tells, and its Bible verse
//             the switch, Steady or Brave, and under it what is won on the chosen one: the
//             gate, the blessings, the chests (or the star) and the sticker, each its own
//             picture, in colour with a seal once won and a grey ghost until then
//             Fly!
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { LEVELS, chapterOf, chaptersOf } from '../data/levels.js';
import { PLANES, planePic } from '../data/planes.js';
import {
  BLESS_SHARE,
  G,
  STAR,
  bestScore,
  chosenDifficulty,
  openChapter,
  setDifficulty,
  starBits,
} from '../core/save.js';
import { SFX } from '../core/audio.js';
import { paintIco } from '../render/item-icons.js';
import { show } from './hud.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// The picture each thing to do wears. They are the things themselves as the flight shows
// them: the story's own gate, a blessing, the purple chest (or the star), and the sticker.
const ICON = {
  bless:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3c2.2 11.5 6.6 16.3 19 19-12.4 2.7-16.8 7.5-19 19-2.2-11.5-6.6-16.3-19-19 12.4-2.7 16.8-7.5 19-19z" fill="#ffd23f" stroke="#b9770e" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 13c1.1 5.4 3.3 7.7 9 9-5.7 1.3-7.9 3.6-9 9-1.1-5.4-3.3-7.7-9-9 5.7-1.3 7.9-3.6 9-9z" fill="#fff6c8"/><path d="M38 4l1.3 3.7L43 9l-3.7 1.3L38 14l-1.3-3.7L33 9l3.7-1.3z" fill="#fff" stroke="#b9770e" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  chest:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 22c0-9 6-14 18-14s18 5 18 14v17a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#7d4fd0" stroke="#33205f" stroke-width="2.6" stroke-linejoin="round"/><path d="M6 22h36" stroke="#33205f" stroke-width="2.6"/><path d="M15 9.5V42M33 9.5V42" stroke="#ffcf3f" stroke-width="4"/><path d="M6 24h36" stroke="#ffcf3f" stroke-width="3"/><rect x="19.5" y="19" width="9" height="11" rx="2.5" fill="#ffcf3f" stroke="#33205f" stroke-width="2.2"/><circle cx="24" cy="24" r="1.9" fill="#33205f"/></svg>',
  star: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l6.2 13 14.2 1.8-10.4 9.8 2.6 14L24 35.8 11.4 42.6l2.6-14L3.6 18.8 17.8 17z" fill="#ffd23f" stroke="#b9770e" stroke-width="2.6" stroke-linejoin="round"/></svg>',
  sticker:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 26l-5 18 8-4 5 6 2-14zM33 26l5 18-8-4-5 6-2-14z" fill="#e2334a" stroke="#7d1423" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="19" r="15" fill="#ffd23f" stroke="#b9770e" stroke-width="2.6"/><circle cx="24" cy="19" r="10" fill="#fff3b8" stroke="#b9770e" stroke-width="1.6"/><path d="M24 11.5c1 4.5 3 6.5 7.5 7.5-4.5 1-6.5 3-7.5 7.5-1-4.5-3-6.5-7.5-7.5 4.5-1 6.5-3 7.5-7.5z" fill="#f59a1c"/></svg>',
};
/** The small seal a finished thing is stamped with: gold, with a star (not a tick). */
const SEAL =
  '<svg class="bseal" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.3 2.2 3.1-.6 1.1 3 3 1.1-.6 3.1L23 12l-2.1 1.7.6 3.1-3 1.1-1.1 3-3.1-.6L12 22.5l-2.3-2.2-3.1.6-1.1-3-3-1.1.6-3.1L1 12l2.1-1.7-.6-3.1 3-1.1 1.1-3 3.1.6z" fill="#f59a1c" stroke="#8a4b06" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 6.2l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="#fff"/></svg>';

/**
 * What there is to win in chapter `c` of story `i`: the three stars and the sticker. Each has the bit it is
 * kept under, its picture, one word for the head of its column, and a hint for the player
 * who is going for it next (a story's own `tips` come first).
 */
export function goalsOf(i, c = 0) {
  const L = LEVELS[i],
    tips = (chapterOf(i, c) || L).tips || {},
    share = Math.round(BLESS_SHARE * 10);
  return [
    {
      bit: STAR.gate,
      icon: `<img alt="" src="art/${L.gate.art}.webp">`,
      word: 'Gate',
      name: `Reach the ${L.gate.name}`,
      tip: tips.gate || 'A bump costs a heart. The fruit on the way gives one back.',
    },
    {
      bit: STAR.bless,
      icon: ICON.bless,
      word: 'Blessings',
      name: `Gather ${share} of every 10 blessings`,
      tip: tips.bless || 'The rows of blessings mark a safe line past each danger. Follow them.',
    },
    L.trio
      ? {
          bit: STAR.carry,
          icon: ICON.chest,
          word: 'Chests',
          name: 'Find all 3 chests in one flight',
          tip: tips.chests || 'Each chest hides beside a danger, off the line of blessings.',
        }
      : {
          bit: STAR.carry,
          icon: ICON.star,
          word: 'Star',
          name: 'Carry the star to the end',
          tip: tips.star || 'The star waits past half-way. One bump and it slips away, so a shield helps.',
        },
    {
      bit: STAR.full,
      icon: ICON.sticker,
      word: 'Sticker',
      name: 'Collect every single blessing',
      tip:
        tips.full ||
        'Miss none, the low rows and the high ones too. Fly it a few times to learn where they are.',
      sticker: true,
    },
  ];
}

// The chapter the page is showing, for the story it was last opened on.
let pick = 0;

function briefHtml(i) {
  const L = LEVELS[i],
    d = chosenDifficulty(),
    count = chaptersOf(i),
    c = Math.max(0, Math.min(Math.max(0, openChapter(i)), pick)),
    C = chapterOf(i, c) || {},
    bits = starBits(i, d.id, c),
    goals = goalsOf(i, c),
    best = bestScore(i, c),
    plane = PLANES[G.fly | 0] || PLANES[0];
  // The switch: Steady or Brave. What is won is shown for the chosen one only.
  const modes = DIFFICULTIES.map((o) => {
    const on = o.id === d.id;
    return `<button type="button" class="bmodeb ${o.medalName}${on ? ' on' : ''}" data-mode="${o.id}" aria-pressed="${on}" onclick="briefMode('${o.id}',${i})"><i aria-hidden="true">${o.icon}</i>${o.label}</button>`;
  }).join('');
  const slots = goals
    .map((g) => {
      const won = !!(bits & g.bit);
      return `<span class="bgoal"><i class="bslot ${won ? 'won' : 'ghost'}" data-goal="${g.bit}" role="img" aria-label="${esc(g.name)}: ${won ? 'won' : 'not yet'}">${g.icon}${won ? SEAL : ''}</i><small>${g.word}</small></span>`;
    })
    .join('');
  return (
    `<div class="mbar" data-brief="${i}" data-chapter="${c}" style="--ink:${L.ink}"><button class="mb" type="button" id="briefback" data-go="home" aria-label="Back to the map"><i>🗺️</i><span>Map</span></button>` +
    // Which story this is (its own picture and colour), and the chapter's name as the title.
    `<div class="btitle"><span class="bstory"><img alt="" src="art/map/${L.key}.webp"><b>${count > 1 ? esc(L.n) : `Story ${i + 1}`}</b>${count > 1 ? `<i>Chapter ${c + 1} of ${count}</i>` : ''}</span>` +
    `<h2>${esc(C.n || L.n)}</h2></div>` +
    // The way to the Workshop: the player's own plane, and what there is to spend.
    `<button class="mb shopgo" type="button" id="briefshop" onclick="openShop()" aria-label="Workshop: upgrade my plane. ${G.b | 0} blessings to spend.">` +
    `<img alt="" src="${planePic(plane)}"><span><b>Upgrade my plane</b><small>${G.b | 0} ✨<em> to spend</em></small></span></button></div>` +
    `<div class="bcols" style="--ink:${L.ink}"><img class="bart" alt="" src="art/map/${C.pic || L.key}.webp">` +
    `<div class="bmain">` +
    // The story: what this chapter tells, and its verse.
    `<section class="btale"><p class="babout">${esc(C.about || L.about || L.tale.join(' '))}</p>` +
    `<p class="bverse">"${esc(C.verse || L.verseLine || L.verse)}" <b>${esc(C.ref || L.verseRef || L.ref)}</b></p></section>` +
    `<div class="bplay"><div class="bwon ${d.medalName}"><div class="bmodes" role="group" aria-label="Steady or Brave">${modes}` +
    `${best ? `<span class="bbest">Best <b>${best}</b> ✨</span>` : ''}</div>` +
    `<div class="bslots">${slots}</div></div>` +
    `<button class="g ${d.medalName}" type="button" id="briefgo" data-chapter="${c}" onclick="startLevel(${i},${c})" aria-label="Fly, on ${d.label}">▶ Fly!</button></div>` +
    `</div></div>`
  );
}

function paint(i) {
  $('briefc').innerHTML = briefHtml(i);
  paintIco();
}

/** Opens the page for story `i`, on chapter `ch` (left out: the newest one opened). */
export function openBriefing(i, ch) {
  if (!LEVELS[i]) return;
  game.st = 'menu';
  SFX.click();
  pick = ch == null ? openChapter(i) : ch | 0;
  paint(i);
  show('brief');
}

/** Chooses the level of difficulty `id` with the switch, and redraws the page for story `i`. */
export function briefMode(id, i) {
  if (chosenDifficulty().id === id) return;
  setDifficulty(id);
  SFX.click();
  // (the switch on the map, and the stars its stops show, follow)
  document.dispatchEvent(new Event('ff-difficulty'));
  paint(i);
}
