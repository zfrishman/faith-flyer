import { defineScene } from '../core/scenes.js';
import { game } from '../core/state.js';
import { $, vOff, vScale, worldH, worldW } from '../core/view.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { showMiniBack } from '../core/input.js';
import { FEEL, FEELGAMES } from './feel.js';
import { drawSlingGame, slingDown, slingMove, slingUp, updateSling } from './sling.js';
import { drawPaintMini, dressPaintMini, paintMiniDown, paintMiniMove, updatePaintMini } from './paint.js';
export const MINI = {
  sea: {
    title: 'Through the sea',
    verse: 'The Lord will fight for you. You can be still.',
    ref: 'Exodus 14:14',
  },
  march: {
    title: 'The walls fall',
    verse: 'Be strong and brave. I am with you.',
    ref: 'Joshua 1:9',
  },
  sling: {
    title: "The battle is the Lord's",
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
  },
  lions: {
    title: 'The lions are calm',
    verse: "My God sent his angel and shut the lions' mouths.",
    ref: 'Daniel 6:22',
  },
  fish: {
    title: 'A kind, big fish',
    verse: 'God, you are kind and merciful.',
    ref: 'Jonah 4:2',
  },
  star: {
    title: 'The star and the stable',
    verse: 'Today a Savior was born for you. He is Christ the Lord.',
    ref: 'Luke 2:11',
  },
};
export function viewBox() {
  const top = -vOff();
  return {
    top,
    left: 0,
    w: worldW(),
    h: worldH(),
    bot: top + worldH(),
  };
}
export function wpt(x, y) {
  return {
    x: x / vScale(),
    y: y / vScale() - vOff(),
  };
}
function startMiniCore(kind) {
  game.st = 'mini';
  show(null);
  showMiniBack();
  $('slim').style.display = 'none';
  $('note').classList.remove('dock');
  game.st = 'mini';
  game.MG = {
    kind,
    t: 0,
    score: 0,
    over: 0,
    shown: 0,
    x: 0.5,
    y: 0.5,
    dist: 0,
    got: 0,
    beat: 0,
    pulse: 0,
    shout: 0,
    fall: 0,
    drag: null,
    shots: [],
    stones: 5,
    hits: 0,
    next: 0,
    lions: [
      {
        p: 0.25,
        c: 0,
      },
      {
        p: 0.5,
        c: 0,
      },
      {
        p: 0.75,
        c: 0,
      },
    ],
    drops: [],
    bubbles: [],
    stars: [],
  };
  if (kind === 'sea') {
    for (let i = 0; i < 14; i++)
      game.MG.drops.push({
        d: 180 + i * 110,
        y: 0.35 + (i % 3) * 0.18,
        got: 0,
      });
  }
  if (kind === 'fish') {
    for (let i = 0; i < 16; i++)
      game.MG.bubbles.push({
        d: 160 + i * 90,
        y: 0.25 + ((i * 3) % 5) * 0.12,
        got: 0,
      });
  }
  if (kind === 'star') {
    for (let i = 0; i < 6; i++)
      game.MG.stars.push({
        x: 0.22 + i * 0.1,
        y: 0.3 + (i % 2) * 0.28,
        on: i === 0,
      });
  }
  dressPaintMini();
  SFX.click();
}
function miniDown(x, y) {
  if (!game.MG || game.MG.over) return;
  if (game.MG.kind === 'sling') slingDown(x, y);
  else paintMiniDown(x, y);
}
function miniMove(x, y) {
  if (!game.MG) return;
  if (game.MG.kind === 'sling') slingMove(x, y);
  else paintMiniMove(x, y);
}
function miniUp() {
  if (!game.MG) return;
  if (game.MG.kind === 'sling') slingUp();
  else game.MG.rub = 0;
}
function updateMini(dt) {
  if (!game.MG || game.MG.over) return;
  if (game.MG.kind === 'sling') updateSling(dt);
  else updatePaintMini(dt);
}
function drawMini() {
  if (!game.MG) return;
  if (game.MG.kind === 'sling') drawSlingGame();
  else drawPaintMini();
}
export function startMini(k) {
  startMiniCore(k);
  FEEL.hintT = 3.2;
  const g = FEELGAMES.find((x) => x.id === k);
  if (g) FEEL.how = g.how;
  if (FEEL.hard && game.MG && game.MG.haz) {
    game.MG.haz.push(
      {
        d: 900,
        lane: 0,
        y: 0.3,
        kind: game.MG.kind === 'fish' ? 'jelly' : 'crab',
        live: 1,
      },
      {
        d: 1500,
        lane: 2,
        y: 0.7,
        kind: 'rock',
        live: 1,
      },
    );
  }
}

// 'mini' covers the sling game and the five picture games; see the functions above.
defineScene('mini', {
  update: updateMini,
  draw: drawMini,
  down: miniDown,
  move: miniMove,
  up: miniUp,
});
