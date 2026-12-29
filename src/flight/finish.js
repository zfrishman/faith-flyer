import { game } from '../core/state.js';
import { $, X, bandY, vOff, worldH, worldW } from '../core/view.js';
import { GY, M } from '../data/constants.js';
import { LAST_LEVEL, LEVELS, chapterOf, chaptersOf, levelM } from '../data/levels.js';
import { IMG, ready } from '../core/assets.js';
import {
  BLESS_SHARE,
  G,
  STAR,
  bestScore,
  recordDistance,
  recordScore,
  recordStars,
  recordWin,
  save,
  starBits,
  unlockChapter,
} from '../core/save.js';
import { PLANES, planePic } from '../data/planes.js';
import { paintIco } from '../render/item-icons.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { distanceBonus, gatePrize } from './run.js';
import { gameUnlocked } from './collectibles.js';
import { flightDiff, pay } from './plane-stats.js';

export function finishX() {
  return (levelM() + 40) * M;
}

export function startCut() {
  if (game.st === 'cut' || game.st === 'win' || game.st === 'done') return;
  game.st = 'cut';
  game.touch = null;
  game.aim = null;
  $('boostbtn').hidden = true; // no controls from here on
  const m = levelM();
  recordDistance(game.cur, game.ch, m);
  if (m > G.best) G.best = m;
  // A finish pays everything a crash at the same spot would (pickups and distance) plus the
  // level's prize, so reaching the gate is never worth less than falling short of it.
  game.winB = game.runB + pay(gatePrize() + distanceBonus(m));
  G.b += game.winB;
  game.runB = 0;
  // The gate of a chapter opens the next chapter; the gate of the last opens the next story.
  const ch = game.ch | 0,
    last = ch >= chaptersOf(game.cur) - 1;
  game.opened = -1;
  game.openedCh = -1;
  if (last) {
    game.opened = game.cur < LAST_LEVEL && (G.open | 0) <= game.cur ? game.cur + 1 : -1;
    if (game.cur < LAST_LEVEL) G.open = Math.max(G.open || 0, Math.min(LAST_LEVEL, game.cur + 1));
    const key = LEVELS[game.cur].key;
    if (!G.stories.includes(key)) G.stories.push(key);
    recordWin(game.cur, flightDiff().medal);
  } else if (unlockChapter(game.cur, ch + 1)) game.openedCh = ch + 1;
  // The three stars: the gate itself, enough of the chapter's blessings, and its three chests (or star).
  const had = starBits(game.cur, flightDiff().id, ch);
  const bits =
    STAR.gate |
    (game.blessAll && game.blessGot >= game.blessAll * BLESS_SHARE ? STAR.bless : 0) |
    (game.star === 1 ? STAR.carry : 0) |
    (game.blessAll && game.blessGot >= game.blessAll ? STAR.full : 0);
  const oldBest = bestScore(game.cur, ch),
    gameWasOpen = gameUnlocked(game.cur);
  game.result = {
    bits,
    had,
    got: game.blessGot,
    all: game.blessAll,
    score: game.winB,
    oldBest,
    newBest: recordScore(game.cur, game.winB, ch) && oldBest > 0,
    planes: recordStars(game.cur, flightDiff().id, bits, ch),
    diff: flightDiff(),
  };
  // In a story whose mini-game opens with stars, say so when this flight opened it.
  game.result.gameOpened = !gameWasOpen && gameUnlocked(game.cur) ? LEVELS[game.cur].game : '';
  save();
  game.P.cut = 0;
  game.P.gateX = finishX();
  game.P.gateY = bandY(0.46);
  game.P.x = game.P.gateX - worldW() * 0.42;
  game.cam = Math.max(0, game.P.gateX - worldW() * 0.5);
  SFX.fanfare();
}

/**
 * The landing that ends every story. From the chequered line on, the child has no control:
 * the plane flies through the gate, glides down, touches the grass, hops once, rolls to a
 * stop and rests a moment; then the story's ending opens. Speeds are world units a second.
 */
const LANDING = {
  cruise: 620, // through the gate
  sink: 300, // gliding down, eased off near the grass (the flare)
  slow: 150, // speed shed each second on the way down
  hop: 230, // upward speed of the one bounce
  pull: 900, // gravity during the bounce
  brake: 420, // speed shed each second on the grass
  rest: 0.7, // seconds standing still before the ending opens
  wheels: 46, // the plane's middle stands this far above the grass
};

function dust(n) {
  const P = game.P;
  if (!P.puffs) P.puffs = [];
  for (let i = 0; i < n; i++)
    P.puffs.push({ x: P.x - 30 - i * 22, y: GY - 8 - (i % 2) * 10, a: 0.65, c: '#efe3c8' });
}

export function stepCut(dt) {
  const P = game.P,
    L = LANDING,
    gx = P.gateX || finishX(),
    gy = bandY(0.46),
    ground = GY - L.wheels;
  P.cut = (P.cut || 0) + dt;
  P.gateY = gy;
  const lean = (to) => (P.ang += (to - P.ang) * Math.min(1, dt * 6));
  if (!P.land) {
    // Through the gate, level.
    P.x += L.cruise * dt;
    P.y += (gy - P.y) * Math.min(1, dt * 4);
    lean(Math.max(-0.35, Math.min(0.3, (gy - P.y) * 0.004)));
    if (P.x > gx + 70) {
      P.land = 'down';
      P.lvx = L.cruise;
    }
  } else if (P.land === 'down') {
    // Gliding down: nose a little low, then lifted as the grass comes up.
    const room = ground - P.y,
      flare = Math.min(1, room / 130 + 0.3);
    P.lvx = Math.max(L.cruise * 0.62, P.lvx - L.slow * dt);
    P.x += P.lvx * dt;
    P.y += L.sink * flare * dt;
    lean(room > 130 ? 0.16 : -0.1);
    if (P.y >= ground) {
      P.y = ground;
      P.land = 'hop';
      P.lvy = -L.hop;
      dust(3);
      SFX.land();
    }
  } else if (P.land === 'hop') {
    P.lvy += L.pull * dt;
    P.x += P.lvx * dt;
    P.y += P.lvy * dt;
    lean(-0.06);
    if (P.y >= ground && P.lvy > 0) {
      P.y = ground;
      P.land = 'roll';
      P.dustIn = 0;
      dust(2);
      SFX.land();
    }
  } else {
    // Rolling to a stop on the grass, then standing a moment.
    P.lvx = Math.max(0, P.lvx - L.brake * dt);
    P.x += P.lvx * dt;
    P.y = ground;
    lean(0);
    P.dustIn = (P.dustIn || 0) - dt;
    if (P.lvx > 60 && P.dustIn <= 0) {
      P.dustIn = 0.09;
      dust(1);
    }
    if (P.lvx === 0) {
      P.rest = (P.rest || 0) + dt;
      if (P.rest > L.rest) openFinishStory();
    }
  }
  // The dust drifts up and thins.
  if (P.puffs) {
    for (const p of P.puffs) {
      p.a -= dt * 1.3;
      p.y -= dt * 22;
    }
    P.puffs = P.puffs.filter((p) => p.a > 0);
  }
  // The camera holds the gate until the plane is through, then goes with the plane.
  const want = Math.max(0, gx - worldW() * 0.5, P.x - worldW() * 0.45);
  game.cam += (want - game.cam) * Math.min(1, dt * 5);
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

const STAR_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.8 9.2l7.1-.9z"/></svg>';

/**
 * The stars a flight to the gate earned: three, each lit or not, with one word under it
 * saying what it is for, then the score and whether it beat the best.
 */
function starsHtml(r) {
  const one = (bit, word) => {
    const now = r.bits & bit,
      kept = !now && r.had & bit;
    return `<span class="fstar ${now ? 'on' : kept ? 'kept' : 'off'}" data-star="${bit}">${STAR_SVG}<small>${word}</small></span>`;
  };
  const n = [1, 2, 4].filter((b) => (r.bits | r.had) & b).length;
  const best = r.newBest
    ? '<b class="newbest">New best!</b>'
    : r.oldBest > r.score
      ? `<small>Best: ${r.oldBest}</small>`
      : '';
  const prizes = r.planes
    .map(
      (i) =>
        `<p class="prize"><img alt="" src="${planePic(PLANES[i])}"><b>You won the ${PLANES[i].name}!</b><small>It is waiting in the Workshop.</small></p>`,
    )
    .join('');
  // Under the stars: the sticker for every blessing, or how many of them this flight found.
  const sticker =
    r.bits & STAR.full
      ? '<p class="fsticker on" data-sticker="on">🏅 <b>Every blessing!</b></p>'
      : r.had & STAR.full
        ? `<p class="fsticker" data-sticker="kept">🏅 Every blessing, won before · ${r.got} of ${r.all} this time</p>`
        : r.all
          ? `<p class="fsticker" data-sticker="off">Blessings found: <b>${r.got}</b> of ${r.all}. Find them all for a sticker!</p>`
          : '';
  return (
    `<div class="fresult"><div class="fstars medal${r.diff.medal}" role="img" aria-label="${n} of 3 stars on ${r.diff.name}">` +
    one(STAR.gate, 'Gate') +
    one(STAR.bless, 'Blessings') +
    one(STAR.carry, LEVELS[game.cur].trio ? 'Treasures' : 'Star') +
    `</div><p class="bigstat">Score: <b>${r.score}</b> ✨ ${best}</p></div>${sticker}${prizes}` +
    (r.gameOpened
      ? `<p class="prize"><b>${r.gameOpened} is open!</b><small>Play it from Games.</small></p>`
      : '')
  );
}

function openFinishStory() {
  game.st = 'win';
  const L = LEVELS[game.cur];
  const ch = game.ch | 0,
    C = chapterOf(game.cur, ch),
    nextC = chapterOf(game.cur, ch + 1);
  const result = game.result
    ? starsHtml(game.result)
    : `<p class="bigstat">Blessings earned: <b>${game.winB}</b> ✨</p>`;
  const again = `<button type="button" onclick="startLevel(${game.cur},${ch})">Fly Again</button>`,
    shop = `<button class="b" type="button" data-ico="tool" onclick="openShop()">Workshop</button>`;
  if (nextC) {
    // A chapter with more of the story to come: the stars, and the way straight on.
    $('storyc').innerHTML =
      `<h2><small>${L.n} · Chapter ${ch + 1} of ${chaptersOf(game.cur)}</small>${C.n}: done!</h2>${result}` +
      `<button class="g xl" type="button" id="nextchapter" onclick="startLevel(${game.cur},${ch + 1})">Chapter ${ch + 2}: ${nextC.n} ▶</button>` +
      `<div class="minirow">${again}${shop}<button type="button" onclick="openBriefing(${game.cur})">Chapters</button></div>`;
    show('story');
    paintIco();
    return;
  }
  const tale = (L.tale || []).map((p) => `<p>${p}</p>`).join('');
  const extra = L.special ? `<p><b>${L.special}</b></p>` : '';
  const end = L.endSrc || '';
  const title = L.chapters
    ? 'Evening in the garden'
    : L.scenes && L.scenes[3]
      ? L.scenes[3].title
      : 'The ending';
  const art = end ? `<img class="storyart" src="${end}" alt="${title}">` : '';
  const after = LEVELS[game.cur + 1];
  // The big button leads to the map. After a first finish the plane flies on to the story it
  // has just opened, and Play is waiting there. (The name of a story not yet seen is not given away.)
  const onward =
    game.opened === game.cur + 1
      ? `<button class="g xl" type="button" onclick="openMap(${game.cur})">On to the next story ▶</button>`
      : `<button class="g xl" type="button" onclick="openMap()">Back to the map</button>`;
  const next = after
    ? `${onward}<div class="minirow">${again}${shop}</div>`
    : `<p class="bigstat"><b>You finished every story!</b></p><button class="g xl" type="button" onclick="openTrophies()">Trophy Case</button><div class="minirow"><button class="b" type="button" onclick="openMap()">🏠 Home</button>${again}</div>`;
  $('storyc').innerHTML =
    `${art}<h2>You finished ${L.n}!</h2>${result}<p><b>${title}</b></p>${extra}${tale}<p class="verse">"${L.verse}"<br><b>— ${L.ref}</b></p>${next}`;
  show('story');
  paintIco();
}
