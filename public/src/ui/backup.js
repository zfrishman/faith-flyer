// "Save progress": a screen for a grown-up, opened by adding ?save to the game's address.
// The game saves by itself and has no button for this; the screen is for moving progress to
// another device or keeping a copy outside the browser. It turns the save into a block of text (a save
// code) that can be copied, shared or kept as a file, and puts a save code back. Nothing is
// sent anywhere by the game; the code goes only where the grown-up puts it.
import { $ } from '../core/view.js';
import { SFX } from '../core/audio.js';
import { makeSaveCode, readSaveCode, replaceSave, saveSummary } from '../core/save.js';
import { show } from './hud.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function say(msg, bad) {
  const el = $('bkmsg');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('bad', !!bad);
}

/** Opens the screen with a fresh code for the progress on this device. */
export async function openBackup() {
  SFX.click();
  const code = await makeSaveCode();
  $('notec').innerHTML =
    `<div class="bk"><h2>Save progress</h2>` +
    `<p class="bkwhy">For grown-ups. Progress is kept only on this device. Keep a save code somewhere safe and you can bring everything back, here or on another device.</p>` +
    `<p class="bknow">On this device: <b>${esc(saveSummary())}</b></p>` +
    `<div class="bkrow"><button class="g" type="button" id="bkcopy">Copy save code</button><button type="button" id="bkshare">Send it to myself</button><button type="button" id="bkfile">Save as a file</button></div>` +
    `<label class="bklabel" for="bkcode">To bring progress back, paste a save code here:</label>` +
    `<textarea id="bkcode" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="FF1…"></textarea>` +
    `<div class="bkrow"><button class="b" type="button" id="bkrestore">Restore from this code</button><label class="bkpick">Open a file<input type="file" id="bkopen" accept=".txt,text/plain"></label></div>` +
    `<p id="bkmsg" role="status" aria-live="polite"></p>` +
    `<button type="button" id="bkclose">Done</button></div>`;
  $('bkcopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      say('Copied. Paste it into Notes or a message to yourself.');
    } catch (e) {
      // No clipboard here: show the code so it can be selected and copied by hand.
      $('bkcode').value = code;
      $('bkcode').select();
      say('Select all of the code above and copy it.');
    }
  };
  $('bkshare').onclick = async () => {
    try {
      if (!navigator.share) throw new Error('no share');
      await navigator.share({ title: 'Faith Flyer save code', text: code });
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      $('bkcopy').click();
    }
  };
  $('bkfile').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    a.download = `faith-flyer-save-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    say('Saved as a file.');
  };
  $('bkopen').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) $('bkcode').value = (await f.text()).trim();
  };
  let armed = '';
  $('bkrestore').onclick = async () => {
    const text = $('bkcode').value.trim();
    const g = await readSaveCode(text);
    if (!g) {
      armed = '';
      return say('That is not a whole save code. Check that all of it was pasted.', true);
    }
    // Ask once, saying what will be replaced with what; the second tap does it.
    if (armed !== text) {
      armed = text;
      $('bkrestore').textContent = 'Yes, replace';
      return say(`This code holds: ${saveSummary(g)}. It will replace what is on this device.`);
    }
    replaceSave(g);
    // Load the game again with the restored save, at its plain address.
    const u = new URL(location.href);
    u.searchParams.delete('save');
    location.replace(u.href);
  };
  $('bkclose').onclick = () => show('map');
  show('note');
}
