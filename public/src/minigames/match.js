import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { itemIcon } from '../data/items.js';
import { openCol } from '../ui/collection.js';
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
  FACES = [
    {
      n: 'Lion',
      src: paintIcon((g) => {
        g.fillStyle = '#e7a23c';
        g.beginPath();
        g.ellipse(64, 78, 40, 26, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(96, 60, 18, 0, 7);
        g.fill();
        g.fillStyle = '#c47a28';
        g.beginPath();
        g.ellipse(64, 70, 46, 18, 0, 0, 7);
        g.fill();
        g.fillStyle = '#5a3b16';
        g.beginPath();
        g.arc(102, 56, 3, 0, 7);
        g.fill();
        g.fillStyle = '#f7e2b0';
        g.beginPath();
        g.ellipse(108, 66, 8, 5, 0, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Lamb',
      src: paintIcon((g) => {
        g.fillStyle = '#f7f4ee';
        g.beginPath();
        g.ellipse(60, 80, 36, 26, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(98, 62, 16, 0, 7);
        g.fill();
        g.fillStyle = '#5a3b16';
        g.beginPath();
        g.arc(104, 60, 2.5, 0, 7);
        g.fill();
        g.strokeStyle = '#e7d7c4';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(48, 70, 10, 0, 7);
        g.stroke();
      }),
    },
    {
      n: 'Apple tree',
      src: paintIcon((g) => {
        g.fillStyle = '#8a5a2a';
        g.fillRect(58, 70, 12, 40);
        g.fillStyle = '#3aaa4a';
        g.beginPath();
        g.arc(64, 58, 28, 0, 7);
        g.fill();
        g.fillStyle = '#e4453a';
        g.beginPath();
        g.arc(52, 50, 7, 0, 7);
        g.arc(74, 46, 7, 0, 7);
        g.arc(64, 66, 6, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Flower',
      src: paintIcon((g) => {
        g.fillStyle = '#3aaa4a';
        g.fillRect(60, 70, 8, 36);
        ['#e86b9a', '#f0a0c0', '#fff', '#f0a0c0', '#e86b9a'].forEach((c, i) => {
          g.fillStyle = c;
          g.beginPath();
          g.ellipse(64 + Math.cos(i * 1.25) * 18, 58 + Math.sin(i * 1.25) * 16, 12, 8, i, 0, 7);
          g.fill();
        });
        g.fillStyle = '#f0c14a';
        g.beginPath();
        g.arc(64, 58, 8, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Bird',
      src: paintIcon((g) => {
        g.fillStyle = '#4aa0d8';
        g.beginPath();
        g.ellipse(70, 70, 28, 16, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(40, 70);
        g.quadraticCurveTo(20, 50, 18, 78);
        g.quadraticCurveTo(30, 74, 40, 70);
        g.fill();
        g.fillStyle = '#f0c14a';
        g.beginPath();
        g.moveTo(96, 68);
        g.lineTo(112, 74);
        g.lineTo(96, 78);
        g.fill();
        g.fillStyle = '#5a3b16';
        g.beginPath();
        g.arc(84, 66, 2.5, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Butterfly',
      src: paintIcon((g) => {
        g.fillStyle = '#7a4ec4';
        g.beginPath();
        g.ellipse(40, 58, 22, 16, -0.4, 0, 7);
        g.ellipse(88, 58, 22, 16, 0.4, 0, 7);
        g.fill();
        g.fillStyle = '#e86bb0';
        g.beginPath();
        g.ellipse(42, 84, 16, 12, 0, 0, 7);
        g.ellipse(86, 84, 16, 12, 0, 0, 7);
        g.fill();
        g.strokeStyle = '#5a3b16';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(64, 48);
        g.lineTo(64, 96);
        g.stroke();
      }),
    },
    {
      n: 'Fish',
      src: paintIcon((g) => {
        g.fillStyle = '#2f9adf';
        g.beginPath();
        g.ellipse(64, 66, 34, 18, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(30, 66);
        g.lineTo(12, 50);
        g.lineTo(12, 82);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(84, 62, 5, 0, 7);
        g.fill();
        g.fillStyle = '#14344c';
        g.beginPath();
        g.arc(86, 62, 2, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Rabbit',
      src: paintIcon((g) => {
        g.fillStyle = '#f7f4ee';
        g.beginPath();
        g.ellipse(64, 82, 28, 22, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.ellipse(48, 48, 8, 22, 0, 0, 7);
        g.ellipse(80, 48, 8, 22, 0, 0, 7);
        g.fill();
        g.fillStyle = '#e86b9a';
        g.beginPath();
        g.ellipse(48, 50, 4, 12, 0, 0, 7);
        g.ellipse(80, 50, 4, 12, 0, 0, 7);
        g.fill();
        g.fillStyle = '#5a3b16';
        g.beginPath();
        g.arc(56, 78, 2, 0, 7);
        g.arc(72, 78, 2, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Deer',
      src: paintIcon((g) => {
        g.fillStyle = '#c4843a';
        g.beginPath();
        g.ellipse(64, 82, 32, 20, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.ellipse(96, 62, 14, 12, 0, 0, 7);
        g.fill();
        g.strokeStyle = '#8a5a2a';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(90, 52);
        g.lineTo(82, 34);
        g.moveTo(100, 50);
        g.lineTo(112, 32);
        g.stroke();
        g.fillStyle = '#5a3b16';
        g.beginPath();
        g.arc(102, 60, 2, 0, 7);
        g.fill();
      }),
    },
    {
      n: 'Sun',
      src: paintIcon((g) => {
        g.strokeStyle = '#f0c14a';
        g.lineWidth = 4;
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          g.beginPath();
          g.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22);
          g.lineTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
          g.stroke();
        }
        g.fillStyle = '#ffe14a';
        g.beginPath();
        g.arc(64, 64, 20, 0, 7);
        g.fill();
      }),
    },
  ];
}

let FACES;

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

function exitMatch() {
  clearInterval(mTimer);
  game.deck = [];
  openCol('map');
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
