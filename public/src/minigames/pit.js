import { game } from '../core/state.js';
import { $, W, X, vScale } from '../core/view.js';
import { IMG, ready } from '../core/assets.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { showMiniBack } from '../core/input.js';
import { FEEL, finishPit, juiceWord } from './feel.js';
import { viewBox, wpt } from './mini.js';
import { drawSprite } from './sling.js';
import { drawAlive, drawLife } from '../render/life.js';

function drawClimber(x, y, reach, stand) {
  const s = 1 / vScale();
  X.save();
  X.translate(x, y);
  X.scale(s, s);
  X.fillStyle = 'rgba(40,24,8,.28)';
  X.beginPath();
  X.ellipse(0, 42, 24, 8, 0, 0, 7);
  X.fill();
  const up = stand ? 0 : reach;
  const ay = -8 - up * 36;
  X.strokeStyle = '#c4843a';
  X.lineWidth = 7;
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(-8, 6);
  X.lineTo(-18 + up * 10, ay);
  X.moveTo(8, 6);
  X.lineTo(16 - up * 6, ay + 6);
  X.stroke();
  X.fillStyle = '#f3c7a2';
  X.beginPath();
  X.arc(-18 + up * 10, ay, 6, 0, 7);
  X.arc(16 - up * 6, ay + 6, 6, 0, 7);
  X.fill();
  X.strokeStyle = '#5a3b16';
  X.lineWidth = 3;
  X.save();
  X.beginPath();
  X.moveTo(0, stand ? -8 : 2);
  X.lineTo(28, 36);
  X.lineTo(-28, 36);
  X.closePath();
  X.clip();
  ['#e24b40', '#f0c14a', '#3aaa4a', '#2f7ec4', '#7a4ec4', '#e86b9a'].forEach((c, i) => {
    X.fillStyle = c;
    X.fillRect(-30, -4 + i * 7, 60, 8);
  });
  X.restore();
  X.beginPath();
  X.moveTo(0, stand ? -8 : 2);
  X.lineTo(28, 36);
  X.lineTo(-28, 36);
  X.closePath();
  X.stroke();
  X.fillStyle = '#f3c7a2';
  X.beginPath();
  X.arc(0, -16, 15, 0, 7);
  X.fill();
  X.stroke();
  X.fillStyle = '#3a2414';
  X.beginPath();
  X.arc(0, -22, 14, Math.PI * 1.02, Math.PI * 1.98);
  X.fill();
  X.fillStyle = '#5a3b16';
  X.beginPath();
  X.arc(-5, -16, 2.2, 0, 7);
  X.arc(5, -16, 2.2, 0, 7);
  X.fill();
  X.strokeStyle = '#d4846a';
  X.lineWidth = 2;
  X.beginPath();
  X.arc(0, -11, 6, 0.15, Math.PI - 0.15);
  X.stroke();
  X.restore();
}

function pitFrac() {
  if (!game.MG) return 0;
  const dur = 0.68;
  if (game.MG.anim > 0) {
    const u = 1 - game.MG.anim / dur;
    const e = u * u * (3 - 2 * u);
    return (game.MG.from + (game.MG.step - game.MG.from) * e) / game.MG.steps;
  }
  return game.MG.step / game.MG.steps;
}

function startPitCore() {
  game.st = 'pit';
  show(null);
  showMiniBack();
  $('slim').style.display = 'none';
  $('note').classList.remove('dock');
  const goal = 3000,
    haz = [],
    grain = [];
  const early = ['rock', 'dust', 'pebble'],
    later = ['jug', 'basket', 'bird', 'sand', 'pebble', 'bucket', 'scorp', 'snake', 'rock'];
  for (let y = 480; y < goal - 320; y += 210) {
    const rope = ((y / 210) | 0) % 4;
    const pool = y < 980 ? early : later;
    haz.push({
      y,
      rope,
      kind: pool[((y / 210) | 0) % pool.length],
      live: 1,
    });
  }
  for (let y = 300; y < goal - 120; y += 240)
    grain.push({
      y,
      rope: ((y / 130) | 0) % 4,
      got: 0,
    });
  game.MG = {
    t: 0,
    time: 0,
    climb: 0,
    goal,
    rope: 1,
    x: 0.5,
    tx: 0.5,
    hold: 0,
    hearts: 3,
    inv: 0,
    flash: 0,
    stun: 0,
    haz,
    grain,
    score: 0,
    over: 0,
    shown: 0,
    check: 0,
    hint: 1,
    sx: 0,
    sy: 0,
  };
}

export function pitDown(x, y) {
  if (!game.MG || game.MG.over) return;
  game.MG.hold = 1;
  game.MG.hint = 0;
  const p = wpt(x, y),
    v = viewBox();
  game.MG.tx = Math.max(0.1, Math.min(0.9, p.x / v.w));
}

export function pitMove(x, y) {
  if (!game.MG || !game.MG.hold || game.MG.over) return;
  const p = wpt(x, y),
    v = viewBox();
  game.MG.tx = Math.max(0.1, Math.min(0.9, p.x / v.w));
}

export function pitUp() {
  if (game.MG) game.MG.hold = 0;
}

function pitTap() {
  /* replaced by hold controls */
}

function updatePitCore(dt) {
  if (!game.MG || game.MG.over) return;
  game.t += dt * 60;
  game.MG.t += dt;
  game.MG.time += dt;
  if (game.MG.inv > 0) game.MG.inv -= dt;
  if (game.MG.stun > 0) game.MG.stun -= dt;
  if (game.MG.flash > 0) game.MG.flash -= dt;
  if (game.MG.tx == null) game.MG.tx = 0.5;
  if (game.MG.x == null) game.MG.x = 0.5;
  game.MG.x += (game.MG.tx - game.MG.x) * Math.min(1, dt * 9);
  game.MG.rope = Math.max(0, Math.min(3, Math.round((game.MG.x - 0.2) / 0.2)));
  if (game.MG.stun <= 0) {
    game.MG.climb += (FEEL.hard ? 70 : 56) * dt;
    if (game.MG.climb - game.MG.check >= 750) game.MG.check = game.MG.climb;
  }
  game.MG.haz.forEach((h) => {
    if (!h.live || game.MG.inv > 0) return;
    if (Math.abs(game.MG.x - (0.2 + h.rope * 0.2)) > 0.1) return;
    if (Math.abs(h.y - game.MG.climb) > 46) return;
    h.live = 0;
    game.MG.flash = 0.35;
    if (h.kind === 'fray' || h.kind === 'dust') {
      game.MG.climb = Math.max(game.MG.check, game.MG.climb - 70);
      SFX.bump();
      return;
    }
    game.MG.hearts--;
    game.MG.stun = 0.45;
    game.MG.inv = 0.8;
    game.MG.climb = Math.max(game.MG.check, game.MG.climb - 130);
    SFX.bump();
    if (game.MG.hearts <= 0) {
      game.MG.hearts = 3;
      game.MG.climb = game.MG.check;
      game.MG.inv = 1.2;
    }
  });
  game.MG.grain.forEach((g) => {
    if (g.got || Math.abs(game.MG.x - (0.2 + g.rope * 0.2)) > 0.1) return;
    if (Math.abs(g.y - game.MG.climb) < 36) {
      g.got = 1;
      game.MG.score += 5;
      SFX.coin();
    }
  });
  if (game.MG.climb >= game.MG.goal) finishPit();
}

function drawPitCore() {
  const v = viewBox(),
    px = 1 / vScale();
  X.save();
  if (ready(IMG.pit)) {
    const sc = Math.max(v.w / IMG.pit.width, v.h / IMG.pit.height),
      dw = IMG.pit.width * sc,
      dh = IMG.pit.height * sc;
    const shift = ((game.MG.climb || 0) * 0.35) % dh;
    X.drawImage(IMG.pit, (v.w - dw) / 2, v.top - shift, dw, dh);
    X.drawImage(IMG.pit, (v.w - dw) / 2, v.top - shift + dh, dw, dh);
  } else {
    X.fillStyle = '#6a4428';
    X.fillRect(0, v.top, v.w, v.h);
  }
  const sun = Math.max(0, (game.MG.climb || 0) / game.MG.goal - 0.82) / 0.18;
  X.fillStyle = 'rgba(255,220,140,' + (0.05 + sun * 0.45) + ')';
  X.fillRect(v.w * 0.3, v.top, v.w * 0.4, v.h * (0.25 + sun * 0.2));
  const jy = v.top + v.h * (game.MG.over ? 0.22 : 0.66);
  const scale = v.h / 540;
  const sy = (y) => jy - (y - game.MG.climb) * scale;
  const rx = (i) => v.w * (0.2 + i * 0.2);
  const rope = Math.max(22 * px, 20);
  for (let i = 0; i < 4; i++) {
    const x = rx(i) + Math.sin((game.MG.t || 0) * 1.7 + i) * 5;
    X.strokeStyle = '#8a5a32';
    X.lineWidth = rope;
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(x, v.top);
    X.lineTo(x, v.top + v.h);
    X.stroke();
    X.strokeStyle = '#e7d3a4';
    X.lineWidth = Math.max(6 * px, 5);
    X.beginPath();
    X.moveTo(x - rope * 0.18, v.top);
    X.lineTo(x - rope * 0.18, v.top + v.h);
    X.stroke();
    X.strokeStyle = '#6b3e1a';
    X.lineWidth = Math.max(2.4 * px, 2);
    for (let y = v.top; y < v.top + v.h; y += rope * 1.35) {
      X.beginPath();
      X.moveTo(x - rope * 0.32, y);
      X.lineTo(x + rope * 0.32, y + rope * 0.42);
      X.stroke();
    }
  }
  const rockH = Math.max(54, 32 * px),
    critH = Math.max(70, 42 * px),
    grainH = Math.max(48, 28 * px);
  game.MG.haz.forEach((h) => {
    if (!h.live) return;
    const y = sy(h.y);
    if (y < v.top - 80 || y > v.top + v.h + 80) return;
    const x = rx(h.rope);
    if (h.y - game.MG.climb > 55 && h.y - game.MG.climb < 190) {
      X.fillStyle = '#e6b422';
      X.font = 'bold ' + 26 * px + 'px Palatino,Georgia,serif';
      X.textAlign = 'center';
      X.fillText('!', x, y - Math.max(28, 16 * px));
      X.textAlign = 'left';
    }
    X.save();
    X.shadowColor = '#2a1608';
    X.shadowBlur = Math.max(6, 3 * px);
    if (h.kind === 'rock') drawSprite(IMG.mrock, x, y, rockH, 'mid');
    else if (h.kind === 'scorp') drawSprite(IMG.mscorp, x, y, critH, 'mid');
    else if (h.kind === 'snake') drawSprite(IMG.msnake, x, y, critH, 'mid');
    else if (
      h.kind === 'jug' ||
      h.kind === 'basket' ||
      h.kind === 'bird' ||
      h.kind === 'sand' ||
      h.kind === 'bucket' ||
      h.kind === 'pebble'
    ) {
      const im =
        h.kind === 'jug'
          ? IMG.hazJug
          : h.kind === 'basket'
            ? IMG.hazBasket
            : h.kind === 'bird'
              ? IMG.hazBird
              : h.kind === 'sand'
                ? IMG.hazSand
                : h.kind === 'bucket'
                  ? IMG.hazBucket
                  : IMG.hazPebbles;
      const ww = Math.max(78, 40 * px);
      if (ready(im)) {
        const hh = (ww * im.height) / im.width,
          sway = h.kind === 'bucket' ? Math.sin((game.MG.t || 0) * 3 + h.y) * 16 * px : 0;
        X.save();
        X.translate(x + sway, y);
        X.rotate(h.kind === 'bird' ? Math.sin((game.MG.t || 0) * 5) * 0.25 : 0);
        X.drawImage(im, -ww / 2, -hh / 2, ww, hh);
        X.restore();
      } else {
        X.fillStyle = '#c4843a';
        X.beginPath();
        X.arc(x, y, 18 * px, 0, 7);
        X.fill();
      }
    } else if (h.kind === 'dust') {
      X.fillStyle = 'rgba(210,190,150,.7)';
      X.beginPath();
      X.arc(x, y, Math.max(28, 16 * px), 0, 7);
      X.arc(x + 16 * px, y - 8 * px, Math.max(18, 10 * px), 0, 7);
      X.fill();
    } else {
      X.strokeStyle = '#6b3e1a';
      X.lineWidth = Math.max(10 * px, 10);
      X.setLineDash([8 * px, 7 * px]);
      X.beginPath();
      X.moveTo(x, y - Math.max(30, 18 * px));
      X.lineTo(x, y + Math.max(30, 18 * px));
      X.stroke();
      X.setLineDash([]);
    }
    X.restore();
    X.strokeStyle = 'rgba(42,22,8,.8)';
    X.lineWidth = Math.max(3, 2.2 * px);
    if (h.kind === 'rock' || h.kind === 'scorp' || h.kind === 'snake') {
      const rr = h.kind === 'rock' ? rockH * 0.42 : critH * 0.4;
      X.beginPath();
      X.ellipse(x, y, rr * 0.72, rr * 0.72, 0, 0, 7);
      X.stroke();
    }
  });
  game.MG.grain.forEach((g) => {
    if (g.got) return;
    const y = sy(g.y);
    if (y < v.top - 40 || y > v.top + v.h + 40) return;
    drawSprite(IMG.mgrain, rx(g.rope), y, grainH, 'mid');
  });
  const jh = v.h * 0.34;
  drawAlive(IMG.joseph, null, (game.MG.x || 0.5) * v.w, jy, jh, 'right', {
    walk: 1,
    oof: game.MG.flash > 0,
  });
  if (!ready(IMG.joseph)) {
    X.fillStyle = '#e24b40';
    X.fillRect(rx(game.MG.rope) - 20, jy - 30, 40, 60);
  }
  if (game.MG.flash > 0) {
    X.fillStyle = 'rgba(255,214,140,' + Math.min(0.16, game.MG.flash * 0.35) + ')';
    X.fillRect(0, v.top, v.w, v.h);
  }
  const hr = Math.max(14, 12 * px),
    hy = v.top + hr * 1.6 + (W < 520 ? 78 * px : 0);
  for (let i = 0; i < 3; i++) {
    X.fillStyle = i < game.MG.hearts ? '#e2556a' : 'rgba(255,255,255,.4)';
    X.beginPath();
    X.arc(hr * 1.6 + i * hr * 2.4, hy, hr, 0, 7);
    X.fill();
    X.strokeStyle = '#fff';
    X.lineWidth = Math.max(3, 2 * px);
    X.stroke();
  }
  const bh = v.h * 0.7,
    by = v.top + v.h * 0.15,
    bx = v.w - 28;
  X.fillStyle = 'rgba(246,237,212,.9)';
  X.fillRect(bx, by, 14, bh);
  X.fillStyle = '#e09020';
  const p = Math.min(1, game.MG.climb / game.MG.goal);
  X.fillRect(bx, by + bh * (1 - p), 14, bh * p);
  if (game.MG.hint) {
    X.fillStyle = '#fff8e4';
    X.font = 'bold ' + 28 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('Hold to climb', v.w / 2, v.top + v.h * 0.16);
    X.fillText('Swipe to change ropes', v.w / 2, v.top + v.h * 0.22);
    X.textAlign = 'left';
  }
  X.restore();
}

export function updatePit(dt) {
  if (!game.MG) return;
  const s0 = game.MG.score || 0,
    h0 = game.MG.hearts,
    c0 = game.MG.check || 0;
  updatePitCore(dt);
  if (!game.MG || game.MG.over) return;
  if (game.MG.score > s0) {
    FEEL.combo = (FEEL.combo || 0) + 1;
    juiceWord(FEEL.combo >= 4 ? 'Amazing!' : FEEL.combo >= 2 ? 'Great!' : 'Keep going!');
    if (FEEL.combo >= 4 && !game.MG.shield) {
      game.MG.shield = 1;
      juiceWord('Amazing!');
    }
  }
  if (game.MG.hearts < h0) {
    if (game.MG.shield) {
      game.MG.hearts = h0;
      game.MG.shield = 0;
    } else {
      FEEL.combo = 0;
      juiceWord('Keep going!');
    }
  }
  if ((game.MG.check || 0) > c0) juiceWord('Keep going!');
}

export function startPit() {
  startPitCore();
  if (game.MG) game.MG.hint = 0;
  FEEL.hintT = 3.4;
  FEEL.how = 'Drag side to side. Joseph climbs.';
  if (FEEL.hard && game.MG && game.MG.haz) {
    game.MG.haz.push(
      {
        y: 700,
        rope: 0,
        kind: 'rock',
        live: 1,
      },
      {
        y: 1100,
        rope: 3,
        kind: 'snake',
        live: 1,
      },
      {
        y: 1600,
        rope: 2,
        kind: 'scorp',
        live: 1,
      },
    );
    game.MG.goal = 3400;
  }
}

export function drawPit() {
  drawPitCore();
  drawLife('pit');
  if (!game.MG) return;
  if (game.MG.shield) {
    const v = viewBox();
    X.strokeStyle = '#ffe14a';
    X.lineWidth = 6;
    X.beginPath();
    X.arc(v.w * (0.2 + game.MG.rope * 0.2), v.top + v.h * 0.62, v.h * 0.12, 0, 7);
    X.stroke();
  }
  X.fillStyle = '#e24b3a';
  const v = viewBox(),
    px = 1 / vScale();
  for (let i = 1; i <= 3; i++) {
    const yy = v.top + v.h * (1 - (i * 750) / Math.max(1, game.MG.goal || 3000));
    if (yy < v.top || yy > v.top + v.h) continue;
    X.fillRect(8 * px, yy, 16 * px, 10 * px);
  }
}
