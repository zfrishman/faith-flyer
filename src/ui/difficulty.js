// The three-way difficulty switch on the home screen. The levels themselves are data
// (data/difficulty.js); this only shows them and saves the choice.
import { chosenDifficulty, setDifficulty } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { DIFFICULTIES } from '../data/difficulty.js';
import { toast } from './hud.js';

/** The id of the level the player has chosen: 'steady' or 'brave'. */
export const getDifficulty = () => chosenDifficulty().id;

/** Marks the chosen button in every switch on the page. */
function syncSwitches() {
  const now = getDifficulty();
  for (const b of document.querySelectorAll('.diffsw [data-diff]')) {
    const on = b.dataset.diff === now;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  }
}

// A level chosen anywhere else (a chapter's page) lights the same button here.
document.addEventListener('ff-difficulty', syncSwitches);

function onPick(e) {
  const b = e.target.closest('[data-diff]');
  if (!b) return;
  const d = setDifficulty(b.dataset.diff);
  SFX.click();
  syncSwitches();
  // The map shows each story's stars for the chosen level.
  document.dispatchEvent(new Event('ff-difficulty'));
  // Say what it means every time, so tapping the lit button answers "what is this?".
  toast(d.about, 2200);
}

/**
 * Draws the switch inside `el` (the home screen's `<span id="diffslot">`). Safe to call again
 * whenever the screen is redrawn, and with nothing at all if the slot is not on the page.
 * The choice takes effect on the next flight; one already started keeps its level.
 */
export function mountDifficultySwitch(el) {
  if (!el) return;
  el.innerHTML =
    `<span class="diffsw" role="radiogroup" aria-label="How hard">` +
    DIFFICULTIES.map(
      (d) =>
        `<button type="button" role="radio" class="diffb ${d.medalName}" data-diff="${d.id}" title="${d.about}"><i aria-hidden="true">${d.icon}</i><span>${d.name}</span></button>`,
    ).join('') +
    `</span>`;
  // One listener on the slot, set as a property so that mounting twice never doubles it.
  el.onclick = onPick;
  syncSwitches();
}
