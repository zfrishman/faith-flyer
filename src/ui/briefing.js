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

/**
 * What there is to do in story `i`: the three stars and the sticker, each as the bit it is
 * kept under, a short name, and one line saying how it is won.
 */
export function goalsOf(i) {
  const L = LEVELS[i],
    share = Math.round(BLESS_SHARE * 10);
  return [
    { bit: STAR.gate, word: 'Gate', name: `Reach the ${L.gate.name}`, how: 'Fly all the way to the end.' },
    {
      bit: STAR.bless,
      word: 'Blessings',
      name: 'Gather the blessings',
      how: `Collect at least ${share} of every 10 in one flight.`,
    },
    L.trio
      ? {
          bit: STAR.carry,
          word: 'Treasures',
          name: 'Find the three treasure chests',
          how: 'All three in one flight. Each one hides beside a danger.',
        }
      : {
          bit: STAR.carry,
          word: 'Star',
          name: 'Carry the star home',
          how: 'Pick up the star and reach the end without a bump.',
        },
    {
      bit: STAR.full,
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
  const goalHtml = goals
    .map((g) => {
      const done = !!(bits & g.bit);
      return (
        `<li class="${done ? 'done' : 'todo'}" data-goal="${g.bit}"><i aria-hidden="true">${done ? '✓' : g.sticker ? '🏅' : '○'}</i>` +
        `<span><b>${esc(g.name)}</b><small>${done ? 'Done!' : esc(g.how)}</small></span></li>`
      );
    })
    .join('');
  const parts = L.scenes.map((s) => esc(s.title)).join(' → ');
  return (
    `<div class="bcols" data-brief="${i}"><div class="bside"><img class="bart" alt="" src="art/map/${L.key}.webp">` +
    `<p class="babout">${esc(L.about || L.tale.join(' '))}</p>` +
    `<p class="verse">"${esc(L.verseLine || L.verse)}"<br><b>— ${esc(L.verseRef || L.ref)}</b></p></div>` +
    `<div class="bmain"><h2><small>Story ${i + 1}</small> ${esc(L.n)}</h2>` +
    `<div class="fresult"><div class="fstars medal${d.medal}" role="img" aria-label="${n} of 3 stars on ${d.label}">` +
    stars
      .map(
        (g) =>
          `<span class="fstar ${bits & g.bit ? 'on' : 'off'}" data-star="${g.bit}">${STAR_SVG}<small>${g.word}</small></span>`,
      )
      .join('') +
    `</div><p class="bigstat">${best ? `Best: <b>${best}</b> ✨` : 'Not flown yet'}</p></div>` +
    `<p class="bsum" id="briefsum">${sum}${other ? ` <small>(${other})</small>` : ''}</p>` +
    `<ul class="bgoals">${goalHtml}</ul>` +
    `<p class="bflight"><b>The flight:</b> ${esc(L.flight || parts + '.')}</p>` +
    `</div></div><div class="bgo"><button class="g xl" type="button" id="briefgo" onclick="startLevel(${i})">▶ Fly!</button>` +
    `<div class="minirow"><button type="button" onclick="openMap()">Back to the map</button>` +
    `<button class="b" type="button" data-ico="tool" onclick="openShop()">Workshop</button></div></div>`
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
