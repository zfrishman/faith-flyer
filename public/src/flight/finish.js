import { game } from '../core/state.js';
import { $, X, bandY, vOff, worldH, worldW } from '../core/view.js';
import { LEVEL_M, M } from '../data/constants.js';
import { LAST_LEVEL, LEVELS } from '../data/levels.js';
import { IMG, ready } from '../core/assets.js';
import { G, recordWin, save } from '../core/save.js';
import { paintIco } from '../render/item-icons.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { distanceBonus } from './run.js';
import { flightDiff, pay } from './plane-stats.js';

export function finishX() {
  return (LEVEL_M + 40) * M;
}

export function startCut() {
  if (game.st === 'cut' || game.st === 'win' || game.st === 'done') return;
  game.st = 'cut';
  game.touch = null;
  game.aim = null;
  const m = LEVEL_M;
  if (m > (G.lb[game.cur] || 0)) G.lb[game.cur] = m;
  if (m > G.best) G.best = m;
  // A finish pays everything a crash at the same spot would (pickups and distance) plus the
  // level's prize, so reaching the gate is never worth less than falling short of it.
  game.winB = game.runB + pay(8 + game.cur * 5 + distanceBonus(m));
  G.b += game.winB;
  game.runB = 0;
  game.opened = game.cur < LAST_LEVEL && (G.open | 0) <= game.cur ? game.cur + 1 : -1;
  if (game.cur < LAST_LEVEL) G.open = Math.max(G.open || 0, Math.min(LAST_LEVEL, game.cur + 1));
  const key = LEVELS[game.cur].key;
  if (!G.stories.includes(key)) G.stories.push(key);
  recordWin(game.cur, flightDiff().medal);
  save();
  game.P.cut = 0;
  game.P.gateX = finishX();
  game.P.gateY = bandY(0.46);
  game.P.x = game.P.gateX - worldW() * 0.42;
  game.cam = Math.max(0, game.P.gateX - worldW() * 0.5);
  SFX.fanfare();
}

export function stepCut(dt) {
  game.P.cut = (game.P.cut || 0) + dt;
  const gx = game.P.gateX || finishX();
  const want = Math.max(0, gx - worldW() * 0.5);
  game.cam += (want - game.cam) * Math.min(1, dt * 5);
  game.P.x += (gx + worldW() * 0.42 - game.P.x) * Math.min(1, dt * 0.55);
  const gy = bandY(0.46);
  game.P.gateY = gy;
  game.P.y += (gy - game.P.y) * Math.min(1, dt * 2.6);
  game.P.ang = Math.max(-0.35, Math.min(0.3, (gy - game.P.y) * 0.004));
  if (game.P.cut > 3.6) openFinishStory();
}

function gateHole(im) {
  if (im._hole) return im._hole;
  const s = 64,
    c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0, s, s);
  const d = g.getImageData(0, 0, s, s).data;
  let sx = 0,
    sy = 0,
    n = 0;
  for (let y = 2; y < s - 2; y++)
    for (let x = 2; x < s - 2; x++) {
      if (d[(y * s + x) * 4 + 3] > 40) continue;
      if (Math.hypot(x - s / 2, y - s / 2) > s * 0.42) continue;
      sx += x;
      sy += y;
      n++;
    }
  im._hole =
    n > 8
      ? {
          x: sx / n / s,
          y: sy / n / s,
        }
      : {
          x: 0.5,
          y: 0.55,
        };
  return im._hole;
}

export function drawCourseGate() {
  if (!game.P) return;
  const im = IMG[LEVELS[game.cur].gate.art];
  if (!ready(im)) return;
  const gx = (game.P.gateX || finishX()) - game.cam,
    gy = game.P.gateY || bandY(0.46),
    sw = worldW();
  if (gx < -sw || gx > sw * 1.4) return;
  const passed = game.P.x > (game.P.gateX || 0) + 50;
  const fade = passed ? Math.max(0, 1 - (game.P.x - ((game.P.gateX || 0) + 50)) / 260) : 1;
  if (fade < 0.03) return;
  const hole = gateHole(im);
  const w = Math.min(sw * 0.88, Math.max(480, worldH() * 0.5));
  const h = (w * im.height) / im.width;
  X.save();
  X.globalAlpha = fade;
  X.drawImage(im, gx - hole.x * w, gy - hole.y * h, w, h);
  const ly = gy - hole.y * h - 8;
  if (ly > -vOff() + 8) {
    X.globalAlpha = Math.min(1, fade);
    X.fillStyle = 'rgba(246,237,212,.94)';
    X.fillRect(gx - 120, ly - 28, 240, 32);
    X.fillStyle = '#5a3b16';
    X.font = 'bold 22px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText(LEVELS[game.cur].gate.name, gx, ly - 6);
    X.textAlign = 'left';
  }
  X.restore();
}

function openFinishStory() {
  game.st = 'win';
  const L = LEVELS[game.cur];
  const tale = (L.tale || []).map((p) => `<p>${p}</p>`).join('');
  const extra = L.special ? `<p><b>${L.special}</b></p>` : '';
  const end = L.endSrc || (L.scenes && L.scenes[3] && L.scenes[3].key === 'e4' ? 'art/eden-4.webp' : '');
  const title = L.scenes && L.scenes[3] ? L.scenes[3].title : 'The ending';
  const art = end ? `<img class="storyart" src="${end}" alt="${title}">` : '';
  const after = LEVELS[game.cur + 1];
  const again = `<button type="button" onclick="startLevel(${game.cur})">Fly Again</button>`;
  // The big button leads to the map. After a first finish the plane flies on to the story it
  // has just opened, and Play is waiting there.
  const onward =
    game.opened === game.cur + 1
      ? `<button class="g xl" type="button" onclick="openMap(${game.cur})">Next stop: ${after.n}</button>`
      : `<button class="g xl" type="button" onclick="openMap()">Back to the map</button>`;
  const next = after
    ? `${onward}<div class="minirow">${again}<button class="b" type="button" data-ico="tool" onclick="openShop()">Workshop</button></div>`
    : `<p class="bigstat"><b>You finished every story!</b></p><button class="g xl" type="button" onclick="openTrophies()">Trophy Case</button><div class="minirow"><button class="b" type="button" onclick="openMap()">🏠 Home</button>${again}</div>`;
  $('storyc').innerHTML =
    `${art}<h2>You finished ${L.n}!</h2><p><b>${title}</b></p>${extra}${tale}<p class="verse">"${L.verse}"<br><b>— ${L.ref}</b></p><p class="bigstat">Blessings earned: <b>${game.winB}</b> ✨</p>${next}`;
  show('story');
  paintIco();
}
