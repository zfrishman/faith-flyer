import { game } from '../core/state.js';
import { $, C } from '../core/view.js';
import { SFX } from '../core/audio.js';
import { show } from './hud.js';

let photoBack = 'title';

export function closePhoto() {
  if (photoBack) show(photoBack);
  else if (game.st === 'fly' || game.st === 'aim' || game.st === 'skid' || game.st === 'done') show(null);
  else show('title');
}

export async function takePhoto() {
  SFX.shutter();
  const flash = $('flash');
  flash.classList.remove('go');
  void flash.offsetWidth;
  flash.classList.add('go');
  const cap = Math.max(48, Math.round(C.width * 0.07));
  const out = document.createElement('canvas');
  out.width = C.width;
  out.height = C.height + cap;
  const o = out.getContext('2d');
  o.drawImage(C, 0, 0);
  o.fillStyle = '#f6edd4';
  o.fillRect(0, C.height, out.width, cap);
  o.fillStyle = '#5a3b16';
  o.font = `bold ${Math.round(cap * 0.45)}px Palatino,Georgia,serif`;
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  o.fillText('Faith Flyer', out.width / 2, C.height + cap / 2);
  const blob = await new Promise((r) => out.toBlob(r, 'image/png'));
  const file = new File([blob], 'faith-flyer.png', {
    type: 'image/png',
  });
  if (
    navigator.canShare &&
    navigator.canShare({
      files: [file],
    })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: 'Faith Flyer',
      });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const open = [...document.querySelectorAll('.ui.on')].map((e) => e.id).find((id) => id && id !== 'photo');
  photoBack = open || '';
  $('photoimg').src = URL.createObjectURL(blob);
  show('photo');
}
