// The page before a flight. Tapping a story on the map opens this instead of starting to fly:
// it shows the story's stars on the chosen level of difficulty, a list of what there is to do
// in it with what is already done ticked off, what the Bible story is about and what the
// flight asks of the pilot. Fly! starts the flight.
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { LEVELS } from '../data/levels.js';
import { BLESS_SHARE, STAR, bestScore, chosenDifficulty, starBits } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { paintIco } from '../render/item-icons.js';
import { show } from './hud.js';

const STAR_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.8 9.2l7.1-.9z"/></svg>';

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
 * What there is to do in story `i`: the three stars and the sticker, each as the bit it is
 * kept under, a short name, and one line saying how it is won.
 */
export function goalsOf(i) {
  const L = LEVELS[i],
    share = Math.round(BLESS_SHARE * 10);
  return [
    {
      bit: STAR.gate,
      icon: `<img alt="" src="art/${L.gate.art}.webp">`,
      word: 'Gate',
      name: `Reach the ${L.gate.name}`,
      how: 'Fly all the way to the end.',
    },
    {
      bit: STAR.bless,
      icon: ICON.bless,
      word: 'Blessings',
      name: 'Gather the blessings',
      how: `Collect at least ${share} of every 10 in one flight.`,
    },
    L.trio
      ? {
          bit: STAR.carry,
          icon: ICON.chest,
          word: 'Treasures',
          name: 'Find the three treasure chests',
          how: 'All three in one flight. Each one hides beside a danger.',
        }
      : {
          bit: STAR.carry,
          icon: ICON.star,
          word: 'Star',
          name: 'Carry the star home',
          how: 'Pick up the star and reach the end without a bump.',
        },
    {
      bit: STAR.full,
      icon: ICON.sticker,
      word: 'Sticker',
      name: 'Find every blessing',
      how: 'Finish a flight without missing a single one, for a sticker.',
      sticker: true,
    },
  ];
}

function briefHtml(i) {
  const L = LEVELS[i],
    d = chosenDifficulty(),
    bits = starBits(i),
    goals = goalsOf(i),
    stars = goals.filter((g) => !g.sticker),
    n = stars.filter((g) => bits & g.bit).length,
    left = goals.filter((g) => !(bits & g.bit)).length,
    best = bestScore(i);
  // The stars the story has on the other level of difficulty, if it has any.
  const other = DIFFICULTIES.filter((o) => o.id !== d.id)
    .map((o) => {
      const b = starBits(i, o.id),
        c = stars.filter((g) => b & g.bit).length;
      return c ? `${o.label}: ${c} of 3 stars` : '';
    })
    .filter(Boolean)
    .join(' · ');
  const sum = !bits
    ? 'A new story! Here is what there is to do.'
    : left
      ? `${left} thing${left > 1 ? 's' : ''} still to do on ${d.label}.`
      : `Everything is done on ${d.label}!`;
  // Each thing to do is a sticker slot: a ghost of its picture until it is won, then the
  // picture itself, stuck on a little askew and stamped with a seal.
  const goalHtml = goals
    .map((g) => {
      const done = !!(bits & g.bit);
      return (
        `<li class="${done ? 'done' : 'todo'}" data-goal="${g.bit}"><i class="bslot" aria-hidden="true">${g.icon}${done ? SEAL : ''}</i>` +
        `<span><b>${esc(g.name)}</b><small>${done ? `Won on ${d.label}!` : esc(g.how)}</small></span></li>`
      );
    })
    .join('');
  const parts = L.scenes.map((s) => esc(s.title)).join(' → ');
  return (
    `<div class="mbar" data-brief="${i}"><button class="mb" type="button" id="briefback" data-go="home" aria-label="Home"><i>🏠</i><span>Home</span></button>` +
    `<h2><small>Story ${i + 1}</small> ${esc(L.n)}</h2>` +
    `<button class="mb" type="button" data-ico="tool" onclick="openShop()"><span>Workshop</span></button></div>` +
    `<div class="bcols"><div class="bside"><img class="bart" alt="" src="art/map/${L.key}.webp">` +
    `<div class="fresult"><div class="fstars medal${d.medal}" role="img" aria-label="${n} of 3 stars on ${d.label}">` +
    stars
      .map(
        (g) =>
          `<span class="fstar ${bits & g.bit ? 'on' : 'off'}" data-star="${g.bit}">${STAR_SVG}<small>${g.word}</small></span>`,
      )
      .join('') +
    `</div><p class="bigstat">${best ? `Best: <b>${best}</b> ✨` : 'Not flown yet'}</p></div>` +
    `<button class="g xl" type="button" id="briefgo" onclick="startLevel(${i})">▶ Fly!</button></div>` +
    `<div class="bmain"><p class="bsum" id="briefsum">${sum}${other ? ` <small>(${other})</small>` : ''}</p>` +
    `<ul class="bgoals">${goalHtml}</ul>` +
    `<p class="babout">${esc(L.about || L.tale.join(' '))}</p>` +
    `<p class="bflight"><b>The flight:</b> ${esc(L.flight || parts + '.')}</p>` +
    `<p class="verse">"${esc(L.verseLine || L.verse)}" <b>— ${esc(L.verseRef || L.ref)}</b></p></div></div>`
  );
}

/** Opens the page for story `i`. */
export function openBriefing(i) {
  if (!LEVELS[i]) return;
  game.st = 'menu';
  SFX.click();
  $('briefc').innerHTML = briefHtml(i);
  show('brief');
  $('briefc').scrollTop = 0;
  paintIco();
}
