// The page before a flight. Tapping a story on the map opens this instead of starting to fly.
// It is in clear sections:
//   (left)        the story's picture, the switch for the level of difficulty (Normal, Hard),
//                 the best score and Fly!
//   Your stars    what is won on the chosen level: a table with one
//                 row for each chapter of the story and one column for each thing to win
//                 (the gate, the blessings, the chests or the star, the sticker). A won one
//                 is its picture in colour with a seal; an unwon one is a grey ghost. A
//                 chapter not yet opened wears a lock. Tapping a row chooses that chapter,
//                 and Fly! flies it.
//   Next          the one thing to go for now in the chosen chapter, with a hint worth reading
//   The mission   what that chapter asks of the pilot
//   The story     what the Bible story is about, and its verse
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { LEVELS, chapterOf, chaptersOf } from '../data/levels.js';
import {
  BLESS_SHARE,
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

const LOCK =
  '<svg class="block" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="#8a6a36" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="3" fill="#cdbb92" stroke="#8a6a36" stroke-width="1.6"/></svg>';

// The chapter the page is showing, for the story it was last opened on.
let pick = 0;

function briefHtml(i) {
  const L = LEVELS[i],
    d = chosenDifficulty(),
    count = chaptersOf(i),
    open = openChapter(i),
    c = Math.max(0, Math.min(open, pick)),
    C = chapterOf(i, c),
    bits = starBits(i, d.id, c),
    goals = goalsOf(i, c),
    best = bestScore(i, c);
  const slot = (g, won) =>
    `<i class="bslot ${won ? 'won' : 'ghost'}" data-goal="${g.bit}" role="img" aria-label="${esc(g.name)}: ${won ? 'won' : 'not yet'}">${g.icon}${won ? SEAL : ''}</i>`;
  // The switch: the two levels of difficulty, the chosen one lit.
  const modes = DIFFICULTIES.map((o) => {
    const on = o.id === d.id;
    return `<button type="button" class="bmodeb ${o.medalName}${on ? ' on' : ''}" data-mode="${o.id}" aria-pressed="${on}" onclick="briefMode('${o.id}',${i})"><i aria-hidden="true">${o.icon}</i>${o.label}</button>`;
  }).join('');
  // One row for each chapter, showing what is won on the chosen level; tapping one chooses it.
  let rows = '';
  for (let k = 0; k < count; k++) {
    const K = chapterOf(i, k),
      b = starBits(i, d.id, k),
      on = k === c,
      shut = k > open,
      n = goals.filter((g) => !g.sticker && b & g.bit).length,
      name = K ? K.n : L.n;
    rows +=
      `<button type="button" class="brow ${d.medalName}${on ? ' on' : ''}${shut ? ' shut' : ''}" data-chapter="${k}" aria-pressed="${on}" ${shut ? 'aria-disabled="true"' : ''} ` +
      `aria-label="${count > 1 ? `Chapter ${k + 1}: ` : ''}${esc(name)}${shut ? '. Finish the chapter before to open it.' : `. ${n} of 3 stars on ${d.label}.`}" onclick="briefChapter(${k},${i})">` +
      `<span class="bmode"><i aria-hidden="true">${shut ? LOCK : count > 1 ? k + 1 : d.icon}</i><b>${esc(name)}</b><small>${shut ? 'Finish chapter ' + k + ' first' : `${n}/3 ★${on ? ' · flying this' : ''}`}</small></span>` +
      goalsOf(i, k)
        .map((g) => slot(g, !shut && !!(b & g.bit)))
        .join('') +
      `</button>`;
  }
  // The one thing to go for now in the chosen chapter, or what is left when it is all won.
  const next = goals.find((g) => !(bits & g.bit)),
    other = DIFFICULTIES.find((o) => o.id !== d.id),
    otherLeft = other && goals.some((g) => !(starBits(i, other.id, c) & g.bit));
  const nextHtml = next
    ? `<b>${esc(next.name)}.</b> ${esc(next.tip)}`
    : otherLeft
      ? `<b>All won on ${d.label}!</b> Now try ${other.label}: ${esc(other.about.replace(/^[^:]*:\s*/, ''))}`
      : `<b>Everything is won here!</b> Fly it again to beat your best score.`;
  const parts = L.scenes.map((s) => esc(s.title)).join(' → ');
  return (
    `<div class="mbar" data-brief="${i}"><button class="mb" type="button" id="briefback" data-go="home" aria-label="Home"><i>🏠</i><span>Home</span></button>` +
    `<h2><small>Story ${i + 1}</small> ${esc(L.n)}</h2>` +
    `<button class="mb" type="button" data-ico="tool" onclick="openShop()"><span>Workshop</span></button></div>` +
    `<div class="bcols"><div class="bside"><img class="bart" alt="" src="art/map/${L.key}.webp">` +
    `<div class="bmodes" role="group" aria-label="Level of difficulty">${modes}</div>` +
    `<p class="bbest">${best ? `Best score <b>${best}</b> ✨` : 'Not flown yet'}</p>` +
    `<button class="g xl ${d.medalName}" type="button" id="briefgo" data-chapter="${c}" onclick="startLevel(${i},${c})"><span>▶ Fly!</span><small>${count > 1 ? `Chapter ${c + 1} · ` : ''}${d.icon} ${d.label}</small></button></div>` +
    `<div class="bmain">` +
    `<section class="bsec bprog${count > 1 ? ' chapters' : ''}"><h3>Your stars</h3>` +
    `<div class="bgrid"><div class="bhead"><span class="bwhich ${d.medalName}">${d.icon} on ${d.label}</span>` +
    goals.map((g) => `<span>${g.word}</span>`).join('') +
    `</div>${rows}</div></section>` +
    `<div class="bpair"><div class="bstack">` +
    `<section class="bsec bnext"><h3>Next</h3><p id="briefnext">${nextHtml}</p></section>` +
    `<section class="bsec bmission"><h3>The mission</h3><p class="bflight">${esc((C && C.flight) || L.flight || parts + '.')}</p></section></div>` +
    `<section class="bsec bstory"><h3>The story</h3><p class="babout">${esc(L.about || L.tale.join(' '))}</p>` +
    `<p class="bverse">"${esc(L.verseLine || L.verse)}" <b>${esc(L.verseRef || L.ref)}</b></p></section>` +
    `</div></div></div>`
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
  paint(i);
}

/** Chooses chapter `c` of story `i` from its row. A chapter still shut only says what opens it. */
export function briefChapter(c, i) {
  SFX.click();
  if (c > openChapter(i) || c === pick) return;
  pick = c;
  paint(i);
}
