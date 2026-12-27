import { activeScene } from '../core/scenes.js';
import { game } from '../core/state.js';
import { $, C, H, W, X } from '../core/view.js';
import { gameUnlocked, unlockProgress } from '../flight/collectibles.js';
import { G, save } from '../core/save.js';
import { SFX, tone } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { startMatch } from './match.js';
import { startWave } from './wave.js';
import { startDarts } from './darts.js';
import { startPit } from './pit.js';
import { MINI, startMini } from './mini.js';
import { LEVELS } from '../data/levels.js';
import { menuBar } from '../ui/menu-nav.js';
import { WILD3, openWildPick, wildSave, wildUnlocked } from '../flight/wild-bridge.js';

export let FEEL = {
  hard: 0,
  hintT: 0,
  how: '',
  bits: [],
  words: [],
  shake: 0,
  slow: 0,
  combo: 0,
  say: '',
  last: 0,
  pop: 0,
};

export const FEELGAMES = [
  {
    i: 0,
    id: 'match',
    title: 'Memory Match',
    goal: 'Find every pair.',
    how: 'Tap two cards that match.',
    start: () => startMatch(),
  },
  {
    i: 1,
    id: 'wave',
    title: 'Wave Rider',
    goal: 'Ride for a minute. Jump the logs.',
    how: 'Tap to jump. Grab the pairs and the dove.',
    start: () => startWave(),
  },
  {
    i: 2,
    id: 'darts',
    title: 'Darts',
    goal: 'Hit the targets for one minute.',
    how: 'Pull back and let go.',
    start: () => startDarts(),
  },
  {
    i: 3,
    id: 'pit',
    title: 'Pit Climb',
    goal: 'Climb into the sunlight.',
    how: 'Drag side to side. Joseph climbs.',
    start: () => startPit(),
  },
  {
    i: 4,
    id: 'sea',
    title: 'Dry Path',
    goal: 'Walk the family through the sea.',
    how: 'Swipe or tap to change lanes. Dodge the crabs.',
    start: () => startMini('sea'),
  },
  {
    i: 5,
    id: 'march',
    title: 'March and Shout',
    goal: 'March 7 laps, then shout.',
    how: 'Tap when the ring turns gold.',
    start: () => startMini('march'),
  },
  {
    i: 6,
    id: 'sling',
    title: 'Gentle Sling',
    goal: 'Hit the helmet 4 times.',
    how: 'Pull the sling back, then let go.',
    start: () => startMini('sling'),
  },
  {
    i: 7,
    id: 'lions',
    title: 'Calm the Lions',
    goal: 'Help every lion fall asleep.',
    how: 'Tap or rub each lion.',
    start: () => startMini('lions'),
  },
  {
    i: 8,
    id: 'fish',
    title: 'Big Fish',
    goal: 'Steer the fish to the shore.',
    how: 'Drag up and down. Dodge the jellyfish.',
    start: () => startMini('fish'),
  },
  {
    i: 9,
    id: 'star',
    title: 'Follow the Star',
    goal: 'Lead the camels to the stable.',
    how: 'Swipe to change paths. Collect stars.',
    start: () => startMini('star'),
  },
];

export function juiceWord(word) {
  const w = word || 'Great!';
  FEEL.words.push({
    x: innerWidth * 0.5,
    y: innerHeight * 0.28,
    t: 1.15,
    s: w,
  });
  FEEL.shake = 3;
  FEEL.pop = 0.2;
  for (let i = 0; i < 10; i++)
    FEEL.bits.push({
      x: innerWidth * 0.5,
      y: innerHeight * 0.34,
      vx: (Math.random() - 0.5) * 220,
      vy: -40 - Math.random() * 160,
      a: 1,
      c: ['#ffe14a', '#fff', '#7eae72', '#e7a23c'][i % 4],
    });
  if (!G.muted) tone(720 + Math.random() * 180, 0.08, 'triangle', 0.09, 1100);
}

export function endFeel(o) {
  if (FEEL.two && (o.id === 'wave' || o.id === 'lions' || o.id === 'star')) {
    if (!FEEL.p2turn) {
      FEEL.p1score = o.score || 0;
      FEEL.p2turn = 1;
      $('notec').innerHTML =
        `<h2>Pass the iPad</h2><p class="turnbanner">Player 2, your turn!</p><p>Player 1 scored <b>${FEEL.p1score}</b>.</p><button class="g xl" type="button" onclick="feelGo(FEEL.hard,1)">Ready</button><button type="button" data-leave="1">Back</button>`;
      show('note');
      return;
    }
    const a = FEEL.p1score || 0,
      b = o.score || 0;
    const win = a === b ? 'It is a tie!' : a > b ? 'Player 1 wins!' : 'Player 2 wins!';
    FEEL.two = 0;
    FEEL.p2turn = 0;
    $('notec').innerHTML =
      `<h2>${win}</h2><p class="bigstat">Player 1: <b>${a}</b><br>Player 2: <b>${b}</b></p><p class="verse">"${o.verse}"<br><b>— ${o.ref}</b></p><button class="g" type="button" onclick="${o.again || 'openMinis()'}">Play again</button><button type="button" data-leave="1">Back</button>`;
    show('note');
    SFX.win();
    return;
  }
  const stars = Math.max(0, Math.min(3, o.stars | 0));
  if (!G.starz) G.starz = {};
  if (stars > (G.starz[o.id] || 0)) G.starz[o.id] = stars;
  const bonus = 4 + stars * 3 + Math.floor((o.score || 0) / 25);
  G.b = (G.b || 0) + bonus;
  save();
  SFX.win();
  if (!G.muted) [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, 0, i * 0.08));
  const starHtml = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  const conf = Array.from(
    {
      length: 16,
    },
    (_, i) =>
      `<i style="left:${(i * 37) % 100}%;background:${['#e24b3a', '#f0c14a', '#7eae72', '#6aa4c4', '#fff6c0'][i % 5]};animation-delay:${(i % 5) * 0.1}s"></i>`,
  ).join('');
  const again = o.again ? `<button class="g" type="button" onclick="${o.again}">Play again</button>` : '';
  $('note').classList.toggle('dock', !!o.dock);
  $('notec').innerHTML =
    `<div class="confetti">${conf}</div><h2>${o.title}</h2><p class="starsbig">${starHtml}</p><p>${o.line || ''}</p><p class="verse">"${o.verse}"<br><b>— ${o.ref}</b></p><p>+${bonus} blessings</p>${again}<button type="button" data-leave="1">Back</button>`;
  show('note');
}

export function showFeelPick(info) {
  FEEL.how = info.how;
  FEEL.pending = info.start;
  FEEL.startFn = info.start;
  FEEL.two = 0;
  FEEL.p2turn = 0;
  FEEL.p1score = null;
  const two = info.id === 'match' || info.id === 'wave' || info.id === 'lions' || info.id === 'star';
  $('notec').innerHTML =
    `<h2>${info.title}</h2><p class="goal">${info.goal}</p><p class="howto">👆 ${info.how}</p><div class="rowbtns"><button class="g" type="button" onclick="feelGo(0)">Easy</button><button type="button" onclick="feelGo(1)">Hard</button></div>${two ? `<div class="rowbtns"><button class="b" type="button" onclick="feelGo(0,1)">2 Players</button></div>` : ''}<button type="button" data-leave="1">Back</button>`;
  show('note');
}

export function feelGo(hard, two) {
  FEEL.hard = hard ? 1 : 0;
  if (two) FEEL.two = 1;
  FEEL.hintT = 3.6;
  FEEL.combo = 0;
  FEEL.say = '';
  const go = FEEL.pending || FEEL.startFn;
  if (FEEL.pending) FEEL.startFn = FEEL.pending;
  FEEL.pending = null;
  show(null);
  if (go) go();
}

export function drawFeelScreen() {
  const now = performance.now();
  const dt = Math.min(0.05, FEEL.last ? (now - FEEL.last) / 1000 : 0.016);
  FEEL.last = now;
  if (FEEL.hintT > 0) FEEL.hintT -= dt;
  if (FEEL.shake > 0) FEEL.shake = Math.max(0, FEEL.shake - dt * 28);
  const playing = !!activeScene();
  if (C)
    C.style.transform =
      playing && FEEL.shake
        ? `translate(${(Math.random() - 0.5) * FEEL.shake}px,${(Math.random() - 0.5) * FEEL.shake}px)`
        : '';
  if (!playing) return;
  FEEL.bits.forEach((b) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 180 * dt;
    b.a -= dt;
  });
  FEEL.bits = FEEL.bits.filter((b) => b.a > 0);
  FEEL.words.forEach((w) => {
    w.y -= 30 * dt;
    w.t -= dt;
  });
  FEEL.words = FEEL.words.filter((w) => w.t > 0);
  X.save();
  FEEL.bits.forEach((b) => {
    X.globalAlpha = Math.max(0, b.a);
    X.fillStyle = b.c;
    X.beginPath();
    X.arc(b.x, b.y, 6, 0, 7);
    X.fill();
  });
  X.globalAlpha = 1;
  FEEL.words.forEach((w) => {
    X.fillStyle = '#5a3b16';
    X.font = 'bold 32px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText(w.s, w.x, w.y);
  });
  if (FEEL.hintT > 0 && FEEL.how) {
    const bw = Math.min(W - 20, 440),
      bh = W < 520 ? 46 : 56,
      y = H - bh - 14;
    X.fillStyle = 'rgba(255,248,228,.94)';
    X.fillRect((W - bw) / 2, y, bw, bh);
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + (W < 520 ? 16 : 20) + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('👆 ' + FEEL.how, W / 2, y + bh * 0.62);
  }
  X.textAlign = 'left';
  X.restore();
}

export function playGame(i) {
  if (!gameUnlocked(i)) return;
  const info = FEELGAMES[i];
  if (!info) return;
  SFX.click();
  showFeelPick(info);
}

const LOCK = '<span aria-hidden="true">🔒</span>';

/** The top of every tile: the picture of the story it belongs to, the tile's name, the story's name. */
function tileHead(L, name) {
  return (
    `<img class="mgpic" alt="" loading="lazy" decoding="async" src="art/map/${L.key}.webp">` +
    `<b class="mgname">${name}</b><span class="mgstory">${L.n}</span>`
  );
}

/** One mini-game: a big Play tile once it is open, or a lock that shows how close it is. */
function miniTile(g) {
  const L = LEVELS[g.i];
  if (gameUnlocked(g.i)) {
    const n = G.starz[g.id] || 0;
    return `<button type="button" class="mgtile" data-game="${g.i}">${tileHead(L, g.title)}<span class="mgfoot"><span class="mgstars" aria-label="${n} of 3 stars">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span><span class="mgplay">▶ Play</span></span></button>`;
  }
  const p = unlockProgress(g.i),
    have = Math.min(p.have, p.need);
  return `<div class="mgtile lock" data-game="${g.i}">${tileHead(L, g.title)}<div class="mgfoot"><span class="mgneed">${LOCK} <b>${have} / ${p.need}</b> ${p.stars ? 'stars' : 'treasures'}</span><div class="bar slimbar"><div style="width:${Math.round((have / p.need) * 100)}%"></div></div></div></div>`;
}

/** One 3-D flight: a Fly tile once its story is finished, or a lock that says what opens it. */
function wildTile(meta) {
  const L = LEVELS.find((x) => x.key === meta.id);
  if (wildUnlocked(meta.id)) {
    const flown = wildSave(meta.id).done;
    return `<button type="button" class="mgtile w3" data-wild="${meta.id}" aria-label="${meta.title}">${tileHead(L, '3-D flight')}<span class="mgfoot"><span class="mgstars" aria-label="${flown ? 'Flown' : 'Not flown yet'}">${flown ? '★' : '☆'}</span><span class="mgplay">▶ Fly</span></span></button>`;
  }
  return `<div class="mgtile w3 lock" data-wild="${meta.id}">${tileHead(L, '3-D flight')}<div class="mgfoot"><span class="mgneed">${LOCK} ${meta.lock}</span></div></div>`;
}

/**
 * The Games screen: the mini-games and the 3-D flights, each tile under the picture of its
 * story. The way out is in the bar at the top, which stays put while the tiles scroll.
 */
export function openMinis() {
  SFX.click();
  game.st = 'menu';
  game.miniFrom = 'minis';
  if (!G.starz) G.starz = {};
  // Games that can be played come first; the locked ones follow in story order.
  const open = FEELGAMES.filter((g) => gameUnlocked(g.i)),
    locked = FEELGAMES.filter((g) => !gameUnlocked(g.i));
  const tip = open.length
    ? 'Find 10 treasures in a story to open its game.'
    : 'No games yet! Find 10 treasures in a story to open its game.';
  $('note').classList.remove('dock');
  $('notec').innerHTML =
    `<div class="mglist">${menuBar('<h2>Games</h2>')}<div class="mgscroll">` +
    `<h3 class="mghead">Mini-games <small>${tip}</small></h3><div class="mgtiles" id="mgminis">${[...open, ...locked].map(miniTile).join('')}</div>` +
    `<h3 class="mghead">3-D flights <small>Finish a story to open its flight.</small></h3><div class="mgtiles" id="mgwild">${WILD3.map(wildTile).join('')}</div>` +
    `</div></div>`;
  $('notec').onclick = (e) => {
    const t = e.target.closest('button.mgtile');
    if (!t || !$('notec').contains(t)) return;
    if (t.dataset.wild) openWildPick(t.dataset.wild);
    else playGame(+t.dataset.game);
  };
  // A story with no picture yet shows a plain tile, not a broken image.
  $('notec')
    .querySelectorAll('.mgpic')
    .forEach((im) => (im.onerror = () => im.remove()));
  show('note');
}

export function miniDone() {
  if (!game.MG || game.MG.shown) return;
  game.MG.over = 1;
  game.MG.shown = 1;
  const meta = MINI[game.MG.kind] || MINI.sea;
  const score = game.MG.score || 0;
  const hearts = game.MG.hearts == null ? 3 : game.MG.hearts;
  let stars = 1;
  if (score >= 24 || hearts >= 2) stars = 2;
  if (score >= 55 && hearts >= 2) stars = 3;
  if (game.MG.kind === 'march') stars = game.MG.laps >= 7 ? 3 : 2;
  if (game.MG.kind === 'lions') stars = (game.MG.t || 0) < 55 ? 3 : (game.MG.t || 0) < 90 ? 2 : 1;
  endFeel({
    id: game.MG.kind,
    title: meta.title,
    verse: meta.verse,
    ref: meta.ref,
    score,
    stars,
    again: "startMini('" + game.MG.kind + "')",
  });
}

export function finishPit() {
  if (!game.MG || game.MG.shown) return;
  game.MG.over = 1;
  game.MG.shown = 1;
  game.MG.hold = 0;
  const score = game.MG.score || 0;
  const hearts = game.MG.hearts == null ? 3 : game.MG.hearts;
  const stars = hearts >= 3 && game.MG.time < 70 ? 3 : hearts >= 2 ? 2 : 1;
  if (!G.ms) G.ms = {};
  if (!G.ms.pit || game.MG.time < G.ms.pit) G.ms.pit = Math.round(game.MG.time * 10) / 10;
  $('note').classList.add('dock');
  endFeel({
    id: 'pit',
    title: 'You made it!',
    verse: 'You meant to hurt me, but God used it for good.',
    ref: 'Genesis 50:20',
    score,
    stars,
    line: Math.round(game.MG.time) + 's',
    again: 'startPit()',
    dock: 1,
  });
}

export function slingWin() {
  if (!game.MG || game.MG.shown) return;
  game.MG.over = 1;
  game.MG.shown = 1;
  const left = game.MG.stones || 0;
  const stars = left >= 3 ? 3 : left >= 1 ? 2 : 2;
  endFeel({
    id: 'sling',
    title: "The battle is the Lord's",
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
    score: (game.MG.hits || 3) * 20 + left * 5,
    stars,
    line: 'Goliath sits down, dizzy.',
    again: "startMini('sling')",
  });
}

export function slingMiss() {
  if (!game.MG || game.MG.shown) return;
  game.MG.over = 1;
  game.MG.shown = 1;
  endFeel({
    id: 'sling',
    title: 'Keep going!',
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
    score: (game.MG.hits || 0) * 10,
    stars: (game.MG.hits || 0) > 0 ? 1 : 0,
    line: 'Pull back and try a higher arc.',
    again: "startMini('sling')",
  });
}
