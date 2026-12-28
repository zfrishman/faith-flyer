// The page before a flight. Tapping a story on the map opens this instead of starting to fly.
// It is in clear sections:
//   Your stars    a table with one row for each level of difficulty and one column for each
//                 thing to win (the gate, the blessings, the chests or the star, the sticker).
//                 A won one is its picture in colour with a seal; an unwon one is a grey ghost.
//                 Tapping a row chooses that level, and Fly! flies it.
//   Next          the one thing to go for now, with a hint that is worth reading
//   The mission   what the flight asks of the pilot
//   The story     what the Bible story is about, and its verse
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { LEVELS } from '../data/levels.js';
import { BLESS_SHARE, STAR, bestScore, chosenDifficulty, setDifficulty, starBits } from '../core/save.js';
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
 * What there is to win in story `i`: the three stars and the sticker. Each has the bit it is
 * kept under, its picture, one word for the head of its column, and a hint for the player
 * who is going for it next (a story's own `tips` come first).
 */
export function goalsOf(i) {
  const L = LEVELS[i],
    tips = L.tips || {},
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

function briefHtml(i) {
  const L = LEVELS[i],
    d = chosenDifficulty(),
    bits = starBits(i),
    goals = goalsOf(i),
    best = bestScore(i);
  const slot = (g, won) =>
    `<i class="bslot ${won ? 'won' : 'ghost'}" data-goal="${g.bit}" role="img" aria-label="${esc(g.name)}: ${won ? 'won' : 'not yet'}">${g.icon}${won ? SEAL : ''}</i>`;
  // One row for each level of difficulty; the chosen one is lit, and tapping the other chooses it.
  const rows = DIFFICULTIES.map((o) => {
    const b = starBits(i, o.id),
      on = o.id === d.id,
      n = goals.filter((g) => !g.sticker && b & g.bit).length;
    return (
      `<button type="button" class="brow ${o.medalName}${on ? ' on' : ''}" data-mode="${o.id}" aria-pressed="${on}" onclick="briefMode('${o.id}',${i})">` +
      `<span class="bmode"><i aria-hidden="true">${o.icon}</i><b>${o.label}</b><small>${on ? 'Flying this' : 'Tap to fly this'} · ${n}/3 ★</small></span>` +
      goals.map((g) => slot(g, !!(b & g.bit))).join('') +
      `</button>`
    );
  }).join('');
  // The one thing to go for now on the chosen level, or what is left when it is all won.
  const next = goals.find((g) => !(bits & g.bit)),
    other = DIFFICULTIES.find((o) => o.id !== d.id),
    otherLeft = other && goals.some((g) => !(starBits(i, other.id) & g.bit));
  const nextHtml = next
    ? `<b>${esc(next.name)}.</b> ${esc(next.tip)}`
    : otherLeft
      ? `<b>All won on ${d.label}!</b> Now try ${other.label}: ${esc(other.about.replace(/^[^:]*:\s*/, ''))}`
      : `<b>Everything is won!</b> Fly it again to beat your best score.`;
  const parts = L.scenes.map((s) => esc(s.title)).join(' → ');
  return (
    `<div class="mbar" data-brief="${i}"><button class="mb" type="button" id="briefback" data-go="home" aria-label="Home"><i>🏠</i><span>Home</span></button>` +
    `<h2><small>Story ${i + 1}</small> ${esc(L.n)}</h2>` +
    `<button class="mb" type="button" data-ico="tool" onclick="openShop()"><span>Workshop</span></button></div>` +
    `<div class="bcols"><div class="bside"><img class="bart" alt="" src="art/map/${L.key}.webp">` +
    `<p class="bbest">${best ? `Best score <b>${best}</b> ✨` : 'Not flown yet'}</p>` +
    `<button class="g xl ${d.medalName}" type="button" id="briefgo" onclick="startLevel(${i})"><span>▶ Fly!</span><small>${d.icon} ${d.label}</small></button></div>` +
    `<div class="bmain">` +
    `<section class="bsec bprog"><h3>Your stars</h3><div class="bgrid"><div class="bhead"><span></span>` +
    goals.map((g) => `<span>${g.word}</span>`).join('') +
    `</div>${rows}</div></section>` +
    `<div class="bpair"><div class="bstack">` +
    `<section class="bsec bnext"><h3>Next</h3><p id="briefnext">${nextHtml}</p></section>` +
    `<section class="bsec bmission"><h3>The mission</h3><p class="bflight">${esc(L.flight || parts + '.')}</p></section></div>` +
    `<section class="bsec bstory"><h3>The story</h3><p class="babout">${esc(L.about || L.tale.join(' '))}</p>` +
    `<p class="bverse">"${esc(L.verseLine || L.verse)}" <b>${esc(L.verseRef || L.ref)}</b></p></section>` +
    `</div></div></div>`
  );
}

function paint(i) {
  $('briefc').innerHTML = briefHtml(i);
  paintIco();
}

/** Opens the page for story `i`. */
export function openBriefing(i) {
  if (!LEVELS[i]) return;
  game.st = 'menu';
  SFX.click();
  paint(i);
  show('brief');
}

/** Chooses the level of difficulty `id` from a row of the table, and redraws the page for story `i`. */
export function briefMode(id, i) {
  if (chosenDifficulty().id === id) return;
  setDifficulty(id);
  SFX.click();
  paint(i);
}
