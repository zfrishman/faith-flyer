import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { itemIcon } from '../flight/collectibles.js';
import { G } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { showMiniBack } from '../core/input.js';
import { FEEL, endFeel, juiceWord } from './feel.js';
function paintIcon(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  draw(g);
  return c.toDataURL();
}
let CARD_BACK;
export function paintMatchCards() {
  CARD_BACK = paintIcon((g) => {
    g.fillStyle = '#f0c14a';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#c4842c';
    g.lineWidth = 10;
    g.strokeRect(10, 10, 108, 108);
    g.fillStyle = '#2f8a3a';
    g.beginPath();
    g.ellipse(64, 72, 30, 16, -0.7, 0, 7);
    g.fill();
    g.strokeStyle = '#1f6b28';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(58, 78);
    g.quadraticCurveTo(64, 40, 78, 36);
    g.stroke();
  });
}
export let mLock = 0,
  mMoves = 0,
  mStart = 0,
  mTimer = 0,
  mDone = 0;
function matchFaces() {
  const cat = LEVELS[0].catalog;
  let pool = cat.items.filter((it) => ((G.items && G.items.eden) || {})[it.id] > 0);
  if (pool.length < 10) pool = cat.items.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const s = pool[i];
    pool[i] = pool[j];
    pool[j] = s;
  }
  return pool.slice(0, 10).map((it) => {
    const src = itemIcon(it.id) || CARD_BACK;
    return {
      n: it.name || 'Garden friend',
      src,
    };
  });
}
function startMatchCore() {
  game.st = 'menu';
  showMiniBack();
  game.deck = [];
  matchFaces().forEach((f) => {
    game.deck.push({
      f,
      on: 0,
      ok: 0,
    });
    game.deck.push({
      f,
      on: 0,
      ok: 0,
    });
  });
  for (let i = game.deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const s = game.deck[i];
    game.deck[i] = game.deck[j];
    game.deck[j] = s;
  }
  game.flips = [];
  mLock = 0;
  mMoves = 0;
  mDone = 0;
  mStart = Date.now();
  clearInterval(mTimer);
  renderMatch();
  show('match');
  SFX.click();
}
let mTwo = 0,
  mTurn = 0,
  mScore = [0, 0],
  mBuilt = 0,
  mPass = 0;
function matchHudText() {
  const sec = Math.floor((Date.now() - mStart) / 1000),
    got = game.deck.filter((c) => c.ok).length / 2;
  return `Pairs: <b>${got} / 10</b> · Time: <b id="mtime">${sec}s</b> · ${FEEL.say || 'Find a pair!'}`;
}
function paintMatchCard(i, just) {
  const c = game.deck[i],
    btn = $('mc' + i);
  if (!btn || !c) return;
  btn.className = 'mcard' + (c.on || c.ok ? ' show' : '') + (c.ok ? ' ok' : '') + (just ? ' just' : '');
  const img = btn.querySelector('img');
  if (img) {
    img.src = c.on || c.ok ? (c.f && c.f.src ? c.f.src : CARD_BACK) : CARD_BACK;
    img.alt = (c.on || c.ok) && c.f ? c.f.n : 'card';
  }
}
function winMatch() {
  clearInterval(mTimer);
  const sec = (Date.now() - mStart) / 1000;
  if (mTwo) {
    const a = mScore[0],
      b = mScore[1];
    const win = a === b ? 'It is a tie!' : a > b ? 'Player 1 wins!' : 'Player 2 wins!';
    mDone = 1;
    $('notec').innerHTML =
      `<h2>${win}</h2><p class="bigstat">Player 1: <b>${a}</b><br>Player 2: <b>${b}</b></p><p class="verse">"God saw all that he had made, and it was very good."<br><b>— Genesis 1:31</b></p><button class="g" type="button" onclick="startMatch()">Play again</button><button type="button" data-leave="1">Back</button>`;
    show('note');
    SFX.win();
    return;
  }
  const stars = sec < 55 && mMoves <= 20 ? 3 : sec < 95 ? 2 : 1;
  mDone = stars;
  endFeel({
    id: 'match',
    title: 'Eden Memory Match',
    verse: 'God saw all that he had made, and it was very good.',
    ref: 'Genesis 1:31',
    score: Math.max(10, 240 - mMoves * 5),
    stars,
    line: Math.round(sec) + ' seconds',
    again: 'startMatch()',
  });
}
function renderMatch() {
  if (!game.deck.length) return;
  if (mPass) {
    $('matchc').innerHTML =
      `<h2>Pass the iPad</h2><p class="turnbanner">Player ${mTurn + 1}, your turn!</p><p>Find a matching pair.</p><button class="g xl" type="button" onclick="resumeMatchTurn()">Ready</button><button type="button" data-leave="1">Back</button>`;
    show('match');
    return;
  }
  if (!mBuilt || !$('mgrid')) {
    $('matchc').innerHTML =
      `<h2>Eden Memory Match</h2>${mTwo ? `<p class="turnbanner" id="mturn">Player ${mTurn + 1}'s turn</p>` : ''}<p class="howto">👆 Flip two cards that match.</p><p class="matchhud" id="mhud">${matchHudText()}</p><div class="mgrid" id="mgrid">${game.deck.map((c, i) => `<button type="button" class="mcard" id="mc${i}" onclick="flipCard(${i})"><img src="${CARD_BACK}" alt="card"></button>`).join('')}</div><button type="button" data-leave="1">Back</button>`;
    mBuilt = 1;
  } else {
    const hud = $('mhud');
    if (hud) hud.innerHTML = matchHudText();
    const turn = $('mturn');
    if (turn) turn.textContent = `Player ${mTurn + 1}'s turn · ${mScore[0]} – ${mScore[1]}`;
  }
  game.deck.forEach((_, i) => paintMatchCard(i));
}
export function resumeMatchTurn() {
  mPass = 0;
  mBuilt = 0;
  renderMatch();
  show('match');
}
export function flipCard(i) {
  if (mLock || mDone || mPass || !game.deck[i] || game.deck[i].on || game.deck[i].ok) return;
  game.deck[i].on = 1;
  game.flips.push(i);
  SFX.tap();
  paintMatchCard(i, 1);
  if (game.flips.length === 2) {
    mMoves++;
    mLock = 1;
    const [a, b] = game.flips;
    if (game.deck[a].f === game.deck[b].f) {
      game.deck[a].ok = game.deck[b].ok = 1;
      game.flips = [];
      mLock = 0;
      if (mTwo) mScore[mTurn]++;
      FEEL.combo = (FEEL.combo || 0) + 1;
      FEEL.say = game.deck[a].f.n + (FEEL.combo > 1 ? ' · Combo ' + FEEL.combo : '');
      SFX.pair();
      juiceWord(FEEL.combo > 2 ? 'Amazing!' : 'Great!');
      paintMatchCard(a);
      paintMatchCard(b);
      renderMatch();
      if (game.deck.every((c) => c.ok)) winMatch();
    } else {
      FEEL.combo = 0;
      FEEL.say = 'Keep going!';
      setTimeout(() => {
        if (!game.deck[a]) return;
        game.deck[a].on = game.deck[b].on = 0;
        game.flips = [];
        mLock = 0;
        if (mTwo) {
          mTurn = 1 - mTurn;
          mPass = 1;
        }
        renderMatch();
      }, 700);
    }
  } else renderMatch();
}
export function startMatch() {
  FEEL.combo = 0;
  FEEL.say = '';
  mTwo = FEEL.two ? 1 : 0;
  mTurn = 0;
  mScore = [0, 0];
  mBuilt = 0;
  mPass = 0;
  startMatchCore();
  clearInterval(mTimer);
  mTimer = setInterval(() => {
    const el = $('mtime');
    if (el) el.textContent = Math.floor((Date.now() - mStart) / 1000) + 's';
  }, 500);
}
