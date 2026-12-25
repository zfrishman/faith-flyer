import { game } from '../core/state.js';
import { W, X } from '../core/view.js';
import { IMG, loadArt, ready } from '../core/assets.js';
import { SFX, tone } from '../core/audio.js';
import { FEEL, juiceWord, slingMiss, slingWin } from './feel.js';
import { viewBox, wpt } from './mini.js';
import { drawAlive, drawLife } from '../render/life.js';

export function loadSlingArt() {
  IMG.valley = loadArt('art/mg-valley.webp');
  IMG.david = loadArt('art/mg-david.webp');
  IMG.goliath = loadArt('art/mg-goliath.webp');
  IMG.joseph = loadArt('art/mg-joseph.webp');
  IMG.mrock = loadArt('art/mg-rock.webp');
  IMG.mscorp = loadArt('art/mg-scorp.webp');
  IMG.msnake = loadArt('art/mg-snake.webp');
  IMG.mgrain = loadArt('art/mg-grain.webp');
}

export function drawSprite(im, x, y, h, anchor) {
  if (!ready(im))
    return {
      w: h,
      h,
    };
  const w = (h * im.width) / im.height;
  const ax = anchor === 'right' ? w : anchor === 'mid' ? w / 2 : 0;
  X.drawImage(im, x - ax, y - h / 2, w, h);
  return {
    w,
    h,
  };
}

function slingLayoutCore() {
  const v = viewBox();
  const anchor = {
    x: v.w * 0.24,
    y: v.top + v.h * 0.52,
  };
  const goliath = {
    x: v.w * 0.74 + Math.sin((game.MG.t || 0) * 1.15) * v.w * 0.03,
    y: v.top + v.h * 0.5,
  };
  const gh = v.h * 0.5;
  return {
    v,
    anchor,
    goliath,
    gh,
    ground: v.top + v.h * 0.86,
  };
}

function slingPullVec() {
  const L = slingLayout();
  if (!game.MG.pull)
    return {
      x: 0,
      y: 0,
      len: 0,
      max: Math.min(L.v.w, L.v.h) * 0.28,
      L,
    };
  const dx = game.MG.pull.x - L.anchor.x,
    dy = game.MG.pull.y - L.anchor.y;
  let len = Math.hypot(dx, dy);
  const max = Math.min(L.v.w, L.v.h) * 0.28;
  if (len > max) {
    const s = max / len;
    return {
      x: dx * s,
      y: dy * s,
      len: max,
      max,
      L,
    };
  }
  return {
    x: dx,
    y: dy,
    len,
    max,
    L,
  };
}

export function slingDown(x, y) {
  if (game.MG.over || game.MG.stone) return;
  const p = wpt(x, y),
    L = slingLayout();
  if (game.MG.stones <= 0) return;
  game.MG.pull = {
    x: p.x,
    y: p.y,
    x0: L.anchor.x,
    y0: L.anchor.y,
  };
}

export function slingMove(x, y) {
  if (!game.MG.pull) return;
  const p = wpt(x, y);
  game.MG.pull.x = p.x;
  game.MG.pull.y = p.y;
}

export function slingUp() {
  if (!game.MG || !game.MG.pull || game.MG.over) {
    if (game.MG) game.MG.pull = null;
    return;
  }
  const pv = slingPullVec();
  game.MG.pull = null;
  if (pv.len < 18 || game.MG.stones <= 0) return;
  const speed = (pv.len / pv.max) * Math.min(pv.L.v.w, pv.L.v.h) * 1.55;
  game.MG.stone = {
    x: pv.L.anchor.x,
    y: pv.L.anchor.y,
    vx: (-pv.x / pv.len) * speed,
    vy: (-pv.y / pv.len) * speed,
    life: 4,
  };
  game.MG.stones--;
  SFX.twang();
}

function updateSlingCore(dt) {
  if (!game.MG || game.MG.over) return;
  game.t += dt * 60;
  game.MG.t = (game.MG.t || 0) + dt;
  if (game.MG.clang > 0) game.MG.clang -= dt;
  if (game.MG.wobble > 0) game.MG.wobble -= dt;
  if (game.MG.sparks)
    game.MG.sparks.forEach((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a -= dt;
    });
  if (game.MG.phase === 'fall') {
    game.MG.fall = Math.min(1, (game.MG.fall || 0) + dt * 0.85);
    if (game.MG.fall >= 1) slingWin();
    return;
  }
  const s = game.MG.stone;
  if (!s) return;
  const L = slingLayout();
  const wind = Math.sin(game.MG.t * 0.7) * L.v.w * 0.08;
  s.vx += wind * dt;
  s.vy += L.v.h * 0.95 * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.life -= dt;
  const gh = L.gh,
    gx = L.goliath.x,
    gy = L.goliath.y;
  const helm = {
      x: gx,
      y: gy - gh * 0.46,
    },
    hr = gh * 0.105;
  const shield = {
      x: gx - gh * 0.28,
      y: gy - gh * 0.02,
    },
    sr = gh * 0.16;
  const hd = Math.hypot(s.x - helm.x, s.y - helm.y);
  if (hd < hr) {
    const perfect = hd < hr * 0.42;
    game.MG.hits = (game.MG.hits || 0) + (perfect ? 3 : 1);
    game.MG.clang = 0.7;
    game.MG.wobble = 0.45;
    game.MG.sparks = [];
    for (let i = 0; i < 10; i++)
      game.MG.sparks.push({
        x: helm.x,
        y: helm.y,
        vx: Math.cos(i) * 180,
        vy: Math.sin(i) * 180,
        a: 1,
      });
    SFX.thunk();
    if (typeof tone === 'function') tone(520, 0.08, 'square', 0.08, 180);
    s.life = 0;
    game.MG.stone = null;
    if (game.MG.hits >= 4) {
      game.MG.phase = 'fall';
      game.MG.fall = 0;
    } else if (game.MG.stones <= 0) setTimeout(() => {}, 0);
    return;
  }
  if (Math.hypot(s.x - shield.x, s.y - shield.y) < sr) {
    s.vx = Math.abs(s.vx) * -0.45;
    s.vy *= -0.25;
    SFX.tap();
    return;
  }
  if (s.y > L.ground) {
    s.y = L.ground;
    s.vy *= -0.32;
    s.vx *= 0.55;
    if (Math.abs(s.vy) < 80) {
      game.MG.stone = null;
    }
  }
  if (s.x < -40 || s.x > L.v.w + 80 || s.life <= 0) game.MG.stone = null;
  if (!game.MG.stone && game.MG.stones <= 0 && game.MG.phase !== 'fall') slingMiss();
}

function drawSlingGameCore() {
  const L = slingLayout(),
    v = L.v;
  X.save();
  if (ready(IMG.valley)) {
    const sc = Math.max(v.w / IMG.valley.width, v.h / IMG.valley.height),
      dw = IMG.valley.width * sc,
      dh = IMG.valley.height * sc;
    X.drawImage(IMG.valley, (v.w - dw) / 2, v.top + (v.h - dh) / 2, dw, dh);
  } else {
    X.fillStyle = '#8ec87a';
    X.fillRect(0, v.top, v.w, v.h);
  }
  const pv = slingPullVec();
  const pouch = game.MG.pull
    ? {
        x: L.anchor.x + pv.x,
        y: L.anchor.y + pv.y,
      }
    : {
        x: L.anchor.x + 18,
        y: L.anchor.y,
      };
  const forkY = Math.min(v.h * 0.16, 120);
  if (game.MG.pull && pv.len > 12) {
    X.setLineDash([8, 10]);
    X.strokeStyle = 'rgba(90,59,22,.85)';
    X.lineWidth = 3;
    let x = L.anchor.x,
      y = L.anchor.y,
      vx = (-pv.x / pv.len) * (pv.len / pv.max) * Math.min(v.w, v.h) * 1.55,
      vy = (-pv.y / pv.len) * (pv.len / pv.max) * Math.min(v.w, v.h) * 1.55;
    X.beginPath();
    X.moveTo(x, y);
    for (let i = 0; i < 16; i++) {
      vy += v.h * 0.95 * 0.06;
      x += vx * 0.06;
      y += vy * 0.06;
      X.lineTo(x, y);
    }
    X.stroke();
    X.setLineDash([]);
  }
  const dh = v.h * 0.42;
  drawAlive(IMG.david, null, L.anchor.x - v.w * 0.06, L.anchor.y + v.h * 0.02, dh, 'mid', {
    walk: 0,
    tilt: game.MG.pull ? -0.12 : 0.02 * Math.sin((game.MG.t || 0) * 2),
  });
  const hand = {
    x: L.anchor.x - v.w * 0.01,
    y: L.anchor.y - forkY * 0.35,
  };
  X.strokeStyle = '#6b3e1a';
  X.lineWidth = Math.max(4, v.h * 0.007);
  X.lineCap = 'round';
  X.beginPath();
  X.moveTo(hand.x, hand.y);
  X.quadraticCurveTo((hand.x + pouch.x) / 2 - 16, Math.min(hand.y, pouch.y) - 18, pouch.x, pouch.y);
  X.moveTo(hand.x, hand.y);
  X.quadraticCurveTo((hand.x + pouch.x) / 2 + 18, (hand.y + pouch.y) / 2 + 10, pouch.x, pouch.y);
  X.stroke();
  X.fillStyle = '#a86a32';
  X.strokeStyle = '#5a3214';
  X.lineWidth = 3;
  X.beginPath();
  X.ellipse(pouch.x, pouch.y, Math.max(16, v.h * 0.028), Math.max(11, v.h * 0.018), 0.3, 0, 7);
  X.fill();
  X.stroke();
  if (game.MG.pull || (!game.MG.stone && ready(IMG.mrock)))
    drawSprite(IMG.mrock, pouch.x, pouch.y, Math.max(22, v.h * 0.035), 'mid');
  const fall = game.MG.phase === 'fall' ? game.MG.fall || 0 : 0;
  X.save();
  X.translate(L.goliath.x, L.goliath.y + (fall ? fall * L.gh * 0.28 : 0));
  X.rotate((fall ? fall * 1.15 : 0) + Math.sin((game.MG.t || 0) * 1.6) * 0.04);
  if (game.MG.wobble > 0) X.rotate(Math.sin(game.MG.wobble * 30) * 0.12);
  drawSprite(IMG.goliath, 0, 0, L.gh, 'mid');
  X.restore();
  if (game.MG.stone) {
    drawSprite(IMG.mrock, game.MG.stone.x, game.MG.stone.y, 26, 'mid');
    if (!ready(IMG.mrock)) {
      X.fillStyle = '#cfc8bc';
      X.beginPath();
      X.arc(game.MG.stone.x, game.MG.stone.y, 10, 0, 7);
      X.fill();
    }
  }
  (game.MG.sparks || []).forEach((s) => {
    X.globalAlpha = Math.max(0, s.a);
    X.fillStyle = '#ffe14a';
    X.beginPath();
    X.arc(s.x, s.y, 6, 0, 7);
    X.fill();
    X.globalAlpha = 1;
  });
  if (game.MG.clang > 0) {
    X.fillStyle = '#5a3b16';
    X.font = 'bold 42px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('CLANG!', L.goliath.x, L.goliath.y - L.gh * 0.62);
  }
  for (let i = 0; i < 5; i++) {
    const im = IMG.mrock;
    const x = 24 + i * 36,
      y = v.top + 28;
    X.globalAlpha = i < game.MG.stones ? 1 : 0.25;
    if (ready(im)) drawSprite(im, x, y, 26, 'mid');
    else {
      X.fillStyle = '#ddd';
      X.beginPath();
      X.arc(x, y, 8, 0, 7);
      X.fill();
    }
    X.globalAlpha = 1;
  }
  X.fillStyle = 'rgba(246,237,212,.92)';
  X.font = 'bold 18px Palatino,Georgia,serif';
  X.textAlign = 'left';
  X.fillText('Pull back, then let go', v.w * 0.28, v.top + (W < 520 ? 78 : 36));
  X.restore();
}

export function updateSling(dt) {
  const h0 = (game.MG && game.MG.hits) || 0;
  if (FEEL.hard && game.MG && game.MG.stone) game.MG.stone.vx += Math.sin((game.MG.t || 0) * 1.4) * 55 * dt;
  updateSlingCore(FEEL.slow > 0 ? dt * 0.4 : dt);
  if (FEEL.slow > 0) FEEL.slow -= dt;
  if (game.MG && (game.MG.hits || 0) > h0) {
    FEEL.slow = 0.45;
    FEEL.shake = 12;
    juiceWord(game.MG.hits - h0 >= 2 ? 'Amazing!' : 'Great!');
    game.MG.score = (game.MG.score || 0) + 15;
  }
}

export function drawSlingGame() {
  drawSlingGameCore();
  drawLife('sky');
  if (FEEL.hard) {
    const v = viewBox();
    X.fillStyle = '#5a3b16';
    X.font = 'bold 22px Palatino,Georgia,serif';
    X.fillText(Math.sin((game.MG.t || 0) * 1.4) > 0 ? 'Wind →' : '← Wind', v.w * 0.4, v.top + 70);
  }
}

function slingLayout() {
  const L = slingLayoutCore();
  const tm = (game.MG && game.MG.t) || 0;
  L.goliath.y += Math.abs(Math.sin(tm * 2.6)) * 14;
  L.goliath.x += Math.sin(tm * 1.35) * 16;
  return L;
}
