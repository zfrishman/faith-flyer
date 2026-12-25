import { game } from '../core/state.js';
import { W, X, vOff, vScale, worldH, worldW } from '../core/view.js';
import { IMG, loadArt, ready } from '../core/assets.js';
import { SFX, tone } from '../core/audio.js';
import { FEEL, juiceWord, miniDone } from './feel.js';
import { viewBox, wpt } from './mini.js';
import { drawSprite } from './sling.js';
import { drawAlive, drawLife, drawLion } from '../render/life.js';

export function loadMiniGameArt() {
  IMG.seabg = loadArt('art/mg-sea-bg.webp');
  IMG.family = loadArt('art/mg-family.webp');
  IMG.jwalls = loadArt('art/mg-jericho.webp');
  IMG.jfall = loadArt('art/mg-jericho-fall.webp');
  IMG.den = loadArt('art/mg-den.webp');
  IMG.daniel = loadArt('art/mg-daniel.webp');
  IMG.lion = loadArt('art/mg-lion.webp');
  IMG.under = loadArt('art/mg-under.webp');
  IMG.bigfish = loadArt('art/mg-fish.webp');
  IMG.jelly = loadArt('art/mg-jelly.webp');
  IMG.bethbg = loadArt('art/mg-beth-bg.webp');
  IMG.camels = loadArt('art/mg-camels.webp');
}

export function paintMiniKind(k) {
  return k === 'sea' || k === 'march' || k === 'lions' || k === 'fish' || k === 'star';
}

export function dressPaintMini() {
  if (!game.MG || !paintMiniKind(game.MG.kind)) return;
  game.MG.hearts = 3;
  game.MG.inv = 0;
  game.MG.lane = 1;
  game.MG.goal = 2600;
  game.MG.haz = [];
  game.MG.loot = [];
  if (game.MG.kind === 'sea' || game.MG.kind === 'fish' || game.MG.kind === 'star') {
    const kinds =
      game.MG.kind === 'sea'
        ? ['puddle', 'crab', 'weed']
        : game.MG.kind === 'fish'
          ? ['jelly', 'rock', 'weed', 'anchor', 'school']
          : ['cloud'];
    const gap = game.MG.kind === 'star' ? 170 : 260;
    if (game.MG.kind === 'star') game.MG.goal = 3200;
    for (let d = 420; d < game.MG.goal - 200; d += gap) {
      game.MG.haz.push({
        d,
        lane: ((d / gap) | 0) % 3,
        y: 0.28 + ((d / gap) % 3) * 0.22,
        kind: kinds[((d / gap) | 0) % kinds.length],
        live: 1,
      });
    }
    if (game.MG.kind === 'star')
      for (let d = 560; d < game.MG.goal - 240; d += 340)
        game.MG.haz.push({
          d,
          lane: (1 + ((d / 340) | 0)) % 3,
          y: 0.4,
          kind: 'cloud',
          live: 1,
        });
    for (let d = 320; d < game.MG.goal - 80; d += 210) {
      game.MG.loot.push({
        d,
        lane: (1 + ((d / 210) | 0)) % 3,
        y: 0.34 + (((d / 210) | 0) % 3) * 0.18,
        got: 0,
      });
    }
  }
  if (game.MG.kind === 'march') {
    game.MG.laps = 0;
    game.MG.pulse = 0;
    game.MG.shout = 0;
    game.MG.fall = 0;
    game.MG.need = 7;
  }
  if (game.MG.kind === 'lions') {
    game.MG.lions = [
      {
        x: 0.18,
        y: 0.62,
        calm: 0,
        sleep: 0,
        spd: 0.048,
        dir: 1,
      },
      {
        x: 0.82,
        y: 0.64,
        calm: 0,
        sleep: 0,
        spd: 0.058,
        dir: -1,
      },
      {
        x: 0.2,
        y: 0.82,
        calm: 0,
        sleep: 0,
        spd: 0.066,
        dir: 1,
      },
      {
        x: 0.8,
        y: 0.84,
        calm: 0,
        sleep: 0,
        spd: 0.054,
        dir: -1,
      },
      {
        x: 0.5,
        y: 0.76,
        calm: 0,
        sleep: 0,
        spd: 0.07,
        dir: 1,
      },
    ];
  }
  if (game.MG.loot && game.MG.loot.length)
    game.MG.loot.push({
      d: (game.MG.goal || 2000) * 0.55,
      lane: 1,
      y: 0.45,
      got: 0,
      bonus: 1,
    });
}

function coverArtCore(im) {
  const v = viewBox();
  if (ready(im)) {
    const sc = Math.max(v.w / im.width, v.h / im.height),
      dw = im.width * sc,
      dh = im.height * sc;
    X.drawImage(im, (v.w - dw) / 2, v.top + (v.h - dh) / 2, dw, dh);
  } else {
    X.fillStyle = '#8ec8ea';
    X.fillRect(0, v.top, v.w, v.h);
  }
  return v;
}

export function paintMiniDown(x, y) {
  if (!game.MG || game.MG.over) return;
  const p = wpt(x, y),
    v = viewBox(),
    nx = p.x / v.w,
    ny = (p.y - v.top) / v.h;
  game.MG.rub = 1;
  game.MG.nx = nx;
  game.MG.ny = ny;
  if (game.MG.kind === 'march') {
    if (game.MG.fall > 0) return;
    const onRing = Math.hypot(nx - 0.68, ny - 0.42) < 0.2;
    if (onRing) {
      game.MG.laps = (game.MG.laps || 0) + 1;
      game.MG.blow = 0.7;
      game.MG.score = (game.MG.score || 0) + 10;
      tone(494, 0.16, 'triangle', 0.16, 740);
      tone(740, 0.22, 'sine', 0.09, 0, 0.08);
      if (game.MG.laps >= 7) {
        game.MG.shout = 1;
        game.MG.fall = 0.01;
        SFX.win();
      }
    } else SFX.tap();
    return;
  }
  if (game.MG.kind === 'lions') {
    game.MG.lions.forEach((L) => {
      if (L.sleep) return;
      if (Math.hypot(nx - L.x, ny - L.y) < 0.15) {
        L.calm = Math.min(1, L.calm + 0.16);
        SFX.coin();
        if (L.calm >= 1) {
          L.sleep = 1;
          game.MG.score = (game.MG.score || 0) + 20;
        }
      }
    });
    return;
  }
  if (nx < 0.42) game.MG.lane = Math.max(0, game.MG.lane - 1);
  else if (nx > 0.58) game.MG.lane = Math.min(2, game.MG.lane + 1);
  if (game.MG.kind === 'fish' || game.MG.kind === 'sea') game.MG.y = Math.max(0.22, Math.min(0.82, ny));
  SFX.tap();
}

function paintMiniMoveCore(x, y) {
  if (!game.MG || !game.MG.rub || game.MG.over) return;
  const p = wpt(x, y),
    v = viewBox(),
    nx = p.x / v.w,
    ny = (p.y - v.top) / v.h;
  if (game.MG.kind === 'lions') {
    game.MG.lions.forEach((L) => {
      if (L.sleep) return;
      if (Math.hypot(nx - L.x, ny - L.y) < 0.16) {
        L.calm = Math.min(1, L.calm + 0.012);
        if (L.calm >= 1) L.sleep = 1;
      }
    });
  }
  if (game.MG.kind === 'fish') game.MG.y = Math.max(0.22, Math.min(0.82, ny));
}

function updatePaintMiniCore(dt) {
  if (!game.MG || game.MG.over) return;
  game.t += dt * 60;
  game.MG.t = (game.MG.t || 0) + dt;
  if (game.MG.inv > 0) game.MG.inv -= dt;
  const k = game.MG.kind;
  if (k === 'march') {
    if (!game.MG.shout) {
      game.MG.pulse += dt * (FEEL.hard ? 0.7 : 0.36);
      if (game.MG.pulse > 1.25) game.MG.pulse = 0;
    } else if (game.MG.fall > 0) {
      game.MG.fall += dt;
      if (game.MG.fall > 2.1) {
        game.MG.score = (game.MG.score || 0) + 40;
        miniDone();
      }
    }
    return;
  }
  if (k === 'lions') {
    game.MG.lions.forEach((L) => {
      if (L.sleep) return;
      L.calm = Math.max(0, (L.calm || 0) - dt * 0.045);
      if (!L.dir) L.dir = L.x < 0.5 ? 1 : -1;
      L.x += L.dir * (L.spd || 0.05) * (FEEL.hard ? 1.25 : 1) * dt;
      if (L.x < 0.16 || L.x > 0.84) L.dir *= -1;
      L.x = Math.max(0.14, Math.min(0.86, L.x));
      if (Math.abs(L.x - 0.5) < 0.16 && L.y < 0.7) {
        L.dir = L.x < 0.5 ? -1 : 1;
        L.x += L.dir * 0.08;
        SFX.bump();
      }
    });
    if (game.MG.lions.every((L) => L.sleep)) {
      game.MG.glow = (game.MG.glow || 0) + dt;
      if (game.MG.glow > 0.8) miniDone();
    }
    return;
  }
  game.MG.dist = (game.MG.dist || 0) + (k === 'star' ? (FEEL.hard ? 124 : 92) : FEEL.hard ? 96 : 64) * dt;
  const lane = game.MG.lane | 0;
  game.MG.haz.forEach((h) => {
    if (!h.live || game.MG.inv > 0) return;
    const same = k === 'fish' ? Math.abs(h.y - game.MG.y) < 0.11 : h.lane === lane;
    if (!same || Math.abs(h.d - game.MG.dist) > 34) return;
    h.live = 0;
    game.MG.hearts--;
    game.MG.inv = 0.8;
    game.MG.flash = 0.3;
    SFX.bump();
    if (game.MG.hearts <= 0) {
      game.MG.hearts = 3;
      game.MG.dist = Math.max(0, game.MG.dist - 360);
      game.MG.inv = 1;
    }
  });
  game.MG.loot.forEach((g) => {
    if (g.got) return;
    const same = k === 'fish' ? Math.abs(g.y - game.MG.y) < 0.12 : g.lane === lane;
    if (same && Math.abs(g.d - game.MG.dist) < 32) {
      g.got = 1;
      game.MG.score = (game.MG.score || 0) + (g.bonus ? 28 : 8);
      SFX.coin();
      if (g.bonus) juiceWord('Amazing!');
    }
  });
  if (game.MG.dist >= game.MG.goal) miniDone();
}

function drawPaintMiniCore() {
  const k = game.MG.kind,
    px = 1 / vScale();
  X.save();
  if (k === 'sea') {
    const v = coverArt(IMG.seabg);
    const laneX = [v.w * 0.36, v.w * 0.5, v.w * 0.64];
    const y0 = v.top + v.h * 0.72;
    const sy = (d) => y0 - (d - game.MG.dist) * (v.h / 520);
    game.MG.haz.forEach((h) => {
      if (!h.live) return;
      const y = sy(h.d);
      if (y < v.top - 40 || y > v.bot + 40) return;
      const x = laneX[h.lane];
      X.fillStyle = h.kind === 'puddle' ? '#3aa0c8' : h.kind === 'crab' ? '#e07a3a' : '#2f8a4a';
      X.strokeStyle = '#1a3a28';
      X.lineWidth = Math.max(4, 2.5 * px);
      if (h.kind === 'puddle') {
        X.beginPath();
        X.ellipse(x, y, 28 * px, 12 * px, 0, 0, 7);
        X.fill();
        X.stroke();
      } else if (h.kind === 'crab') {
        X.beginPath();
        X.arc(x, y, 16 * px, 0, 7);
        X.fill();
        X.stroke();
        X.beginPath();
        X.moveTo(x - 16 * px, y);
        X.lineTo(x - 28 * px, y - 10 * px);
        X.moveTo(x + 16 * px, y);
        X.lineTo(x + 28 * px, y - 10 * px);
        X.stroke();
      } else {
        X.beginPath();
        X.moveTo(x, y + 18 * px);
        X.quadraticCurveTo(x + 16 * px, y, x, y - 20 * px);
        X.stroke();
        X.strokeStyle = '#7dcea0';
        X.stroke();
      }
    });
    game.MG.loot.forEach((g) => {
      if (g.got) return;
      const y = sy(g.d);
      if (y < v.top || y > v.bot) return;
      X.fillStyle = '#f0c14a';
      X.strokeStyle = '#8a5a12';
      X.lineWidth = 3;
      X.beginPath();
      X.arc(laneX[g.lane], y, 12 * px, 0, 7);
      X.fill();
      X.stroke();
    });
    drawAlive(IMG.family, null, laneX[game.MG.lane | 0], y0, Math.max(v.h * 0.28, 90 * px), 'mid', {
      walk: 1,
    });
    if (game.MG.dist > game.MG.goal - 500) {
      X.fillStyle = 'rgba(255,170,60,' + (0.15 + ((game.MG.dist - (game.MG.goal - 500)) / 500) * 0.45) + ')';
      X.beginPath();
      X.arc(v.w * 0.5, v.top + v.h * 0.12, v.w * 0.12, 0, 7);
      X.fill();
    }
  } else if (k === 'march') {
    const v = coverArt(IMG.jwalls);
    if ((game.MG.fall || 0) > 0.2) {
      X.fillStyle = 'rgba(210,180,140,' + Math.min(0.35, game.MG.fall * 0.18) + ')';
      X.fillRect(0, v.top, v.w, v.h * 0.5);
    }
    const peopleY = v.top + v.h * 0.78;
    drawAlive(IMG.family, null, v.w * 0.32, peopleY, Math.max(v.h * 0.26, 80 * px), 'mid', {
      walk: !game.MG.shout,
      tilt: game.MG.shout ? -0.08 : 0,
    });
    X.fillStyle = 'rgba(246,237,212,.92)';
    X.fillRect(v.w * 0.35, v.top + 24 * px, v.w * 0.3, 36 * px);
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + 22 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('Lap ' + (game.MG.shout ? 7 : game.MG.laps) + ' / 7', v.w * 0.5, v.top + 48 * px);
    if (!game.MG.shout) {
      const r = 40 * px + game.MG.pulse * 70 * px;
      X.strokeStyle = '#e6b422';
      X.lineWidth = Math.max(6, 3 * px);
      X.beginPath();
      X.arc(v.w * 0.68, v.top + v.h * 0.42, r, 0, 7);
      X.stroke();
      X.fillStyle = '#5a3b16';
      X.fillText('Tap!', v.w * 0.68, v.top + v.h * 0.42);
    } else if (!(game.MG.fall > 0)) {
      X.fillStyle = '#e24b3a';
      X.beginPath();
      X.roundRect
        ? X.roundRect(v.w * 0.38, v.top + v.h * 0.34, v.w * 0.24, v.h * 0.16, 18)
        : X.fillRect(v.w * 0.38, v.top + v.h * 0.34, v.w * 0.24, v.h * 0.16);
      if (!X.roundRect) {
      }
      X.fill();
      X.fillStyle = '#fff';
      X.font = 'bold ' + 32 * px + 'px Palatino,Georgia,serif';
      X.fillText('SHOUT', v.w * 0.5, v.top + v.h * 0.44);
    } else {
      X.fillStyle = 'rgba(210,180,140,' + Math.min(0.45, game.MG.fall * 0.3) + ')';
      X.fillRect(0, v.top, v.w, v.h * 0.55);
    }
    X.textAlign = 'left';
  } else if (k === 'lions') {
    const v = coverArt(IMG.den);
    const gx = v.w * 0.5,
      gy = v.top + v.h * 0.34,
      gr = Math.min(v.w, v.h) * 0.1;
    const lg = X.createRadialGradient(gx, gy, 4, gx, gy, gr);
    lg.addColorStop(0, 'rgba(255,214,110,.5)');
    lg.addColorStop(1, 'rgba(255,214,110,0)');
    X.fillStyle = lg;
    X.beginPath();
    X.arc(gx, gy, gr, 0, 7);
    X.fill();
    drawAlive(IMG.daniel, null, v.w * 0.5, v.top + v.h * 0.4, Math.max(v.h * 0.26, 76 * px), 'mid', {
      walk: 0,
    });
    game.MG.lions.forEach((L) => {
      const x = v.w * L.x,
        y = v.top + v.h * L.y + (L.sleep ? 8 * px : 0);
      const h = Math.max(v.h * (W < 520 ? 0.15 : 0.18), 52 * px);
      drawLion(x, y, h, L);
      X.fillStyle = 'rgba(90,59,22,.85)';
      X.fillRect(x - 32 * px, y + h * 0.46, 64 * px, 10 * px);
      X.fillStyle = '#7eae72';
      X.fillRect(x - 32 * px, y + h * 0.46, 64 * px * L.calm, 10 * px);
      if (L.sleep) {
        X.fillStyle = '#5a3b16';
        X.font = 'bold ' + 16 * px + 'px Palatino,Georgia,serif';
        X.textAlign = 'center';
        X.fillText(
          'Zzz',
          x + Math.sin((game.MG.t || 0) * 2.2) * 4 * px,
          y - h * 0.48 + Math.sin((game.MG.t || 0) * 2.4) * 3 * px,
        );
        X.textAlign = 'left';
      }
    });
    X.fillStyle = '#fff8e4';
    X.font = 'bold ' + 20 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('Tap each lion until it sleeps', v.w / 2, v.top + (W < 520 ? 86 : 36) * px);
    X.textAlign = 'left';
  } else if (k === 'fish') {
    const v = coverArt(IMG.under);
    for (let i = 0; i < 5; i++) {
      X.strokeStyle = 'rgba(255,255,255,' + (0.08 + 0.06 * Math.sin((game.MG.t || 0) + i)) + ')';
      X.lineWidth = 18;
      X.beginPath();
      X.moveTo(v.w * (0.15 + i * 0.16), v.top);
      X.lineTo(v.w * (0.2 + i * 0.16) + Math.sin((game.MG.t || 0) + i) * 20, v.top + v.h);
      X.stroke();
    }
    const y = v.top + v.h * (game.MG.y || 0.5);
    const sy = (d) => y - (d - game.MG.dist) * (v.h / 480);
    game.MG.haz.forEach((h) => {
      if (!h.live) return;
      const yy = sy(h.d);
      if (yy < v.top - 50 || yy > v.bot + 50) return;
      const x = v.w * (0.35 + h.lane * 0.15);
      if (h.y - game.MG.dist > 40 && h.y - game.MG.dist < 160) {
      }
      if (h.kind === 'jelly') drawSprite(IMG.jelly, x, yy, Math.max(70, 36 * px), 'mid');
      else if (h.kind === 'weed') {
        X.strokeStyle = '#2f8a4a';
        X.lineWidth = Math.max(4, 2 * px);
        X.beginPath();
        X.moveTo(x, yy + 20 * px);
        X.quadraticCurveTo(x + 16 * px, yy, x, yy - 24 * px);
        X.stroke();
      } else if (h.kind === 'anchor') {
        X.strokeStyle = '#6a5a48';
        X.lineWidth = Math.max(5, 3 * px);
        X.beginPath();
        X.moveTo(x, yy - 40 * px);
        X.lineTo(x, yy + 10 * px);
        X.moveTo(x - 16 * px, yy + 6 * px);
        X.quadraticCurveTo(x, yy + 28 * px, x + 16 * px, yy + 6 * px);
        X.stroke();
      } else if (h.kind === 'school') {
        X.fillStyle = '#7fd4ee';
        for (let i = 0; i < 4; i++) {
          X.beginPath();
          X.ellipse(x + i * 12 * px, yy + Math.sin((game.MG.t || 0) * 4 + i) * 4, 8 * px, 4 * px, 0, 0, 7);
          X.fill();
        }
      } else {
        X.fillStyle = '#8d8680';
        X.strokeStyle = '#3a342e';
        X.lineWidth = Math.max(4, 2 * px);
        X.beginPath();
        X.ellipse(x, yy, 22 * px, 16 * px, 0, 0, 7);
        X.fill();
        X.stroke();
      }
    });
    game.MG.loot.forEach((g) => {
      if (g.got) return;
      const yy = sy(g.d);
      if (yy < v.top || yy > v.bot) return;
      X.strokeStyle = 'rgba(255,255,255,.9)';
      X.lineWidth = Math.max(3, 2 * px);
      X.beginPath();
      X.arc(v.w * (0.4 + g.lane * 0.1), yy, 10 * px, 0, 7);
      X.stroke();
    });
    const fishH = ready(IMG.bigfish)
      ? Math.min(Math.max(v.h * 0.28, 92 * px), (v.w * 0.62 * IMG.bigfish.height) / IMG.bigfish.width)
      : Math.max(v.h * 0.28, 92 * px);
    drawAlive(IMG.bigfish, null, v.w * 0.42, y, fishH, 'mid', {
      walk: 1,
      tilt: Math.sin(game.MG.t * 2) * 0.06,
    });
    if (game.MG.dist > game.MG.goal - 400) {
      X.fillStyle = 'rgba(244,214,150,' + ((game.MG.dist - (game.MG.goal - 400)) / 400) * 0.55 + ')';
      X.fillRect(v.w * 0.62, v.top, v.w * 0.38, v.h);
    }
  } else if (k === 'star') {
    const v = coverArt(IMG.bethbg);
    const laneX = [v.w * 0.3, v.w * 0.48, v.w * 0.66];
    const y0 = v.top + v.h * 0.72;
    const sy = (d) => y0 - (d - game.MG.dist) * (v.h / 540);
    game.MG.haz.forEach((h) => {
      if (!h.live) return;
      const y = sy(h.d);
      if (y < v.top || y > v.bot) return;
      X.fillStyle = 'rgba(230,236,244,.82)';
      X.strokeStyle = '#6a7c90';
      X.lineWidth = Math.max(3, 2 * px);
      X.beginPath();
      X.arc(laneX[h.lane], y, 22 * px, 0, 7);
      X.arc(laneX[h.lane] + 16 * px, y - 6 * px, 16 * px, 0, 7);
      X.fill();
      X.stroke();
    });
    game.MG.loot.forEach((g) => {
      if (g.got) return;
      const y = sy(g.d);
      if (y < v.top || y > v.bot) return;
      X.fillStyle = '#ffe14a';
      X.beginPath();
      const sx = laneX[g.lane],
        sy0 = y;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        i
          ? X.lineTo(sx + Math.cos(a) * 12 * px, sy0 + Math.sin(a) * 12 * px)
          : X.moveTo(sx + Math.cos(a) * 12 * px, sy0 + Math.sin(a) * 12 * px);
      }
      X.fill();
    });
    const camelH = ready(IMG.camels)
      ? Math.min(Math.max(v.h * 0.26, 84 * px), (v.w * 0.86 * IMG.camels.height) / IMG.camels.width)
      : Math.max(v.h * 0.26, 84 * px);
    drawAlive(
      IMG.camels,
      null,
      laneX[game.MG.lane | 0] + Math.sin((game.MG.t || 0) * 3) * 6 * px,
      y0,
      camelH,
      'mid',
      {
        walk: 1,
      },
    );
    X.fillStyle = '#fff6c0';
    X.beginPath();
    X.arc(v.w * 0.78, v.top + v.h * 0.16, 18 * px, 0, 7);
    X.fill();
  }
  if (game.MG.hearts != null && k !== 'march' && k !== 'lions') {
    const hr = Math.max(12, 10 * px),
      hy = -vOff() + (W < 520 ? 92 : 16) * px;
    for (let i = 0; i < 3; i++) {
      X.fillStyle = i < game.MG.hearts ? '#e2556a' : 'rgba(255,255,255,.35)';
      X.beginPath();
      X.arc(24 * px + i * hr * 2.2, hy, hr, 0, 7);
      X.fill();
      X.strokeStyle = '#fff';
      X.lineWidth = Math.max(2, 1.6 * px);
      X.stroke();
    }
  }
  if (game.MG.flash > 0) {
    game.MG.flash -= 0.05;
    X.fillStyle = 'rgba(255,214,140,' + Math.min(0.16, Math.max(0, game.MG.flash) * 0.4) + ')';
    X.fillRect(0, -vOff(), worldW(), worldH());
  }
  X.restore();
}

export function updatePaintMini(dt) {
  if (!game.MG) return;
  const s0 = game.MG.score || 0,
    h0 = game.MG.hearts;
  if (FEEL.hard && game.MG.kind === 'march') {
  }
  updatePaintMiniCore(dt);
  if (!game.MG || game.MG.over) return;
  if ((game.MG.score || 0) > s0) {
    FEEL.combo = (FEEL.combo || 0) + 1;
    if (game.MG.score - s0 < 20) juiceWord(FEEL.combo >= 3 ? 'Amazing!' : 'Great!');
    if (FEEL.combo >= 3) game.MG.score += 3;
  } else if (h0 != null && game.MG.hearts < h0) {
    FEEL.combo = 0;
    juiceWord('Keep going!');
    if (game.MG.shield) {
      game.MG.hearts = h0;
      game.MG.shield = 0;
      juiceWord('Amazing!');
    }
  }
  if (game.MG.kind === 'pit' || game.MG.shield == null) {
  }
  if (
    (game.MG.score || 0) > 0 &&
    game.MG.score % 24 < 6 &&
    !game.MG.shield &&
    game.MG.kind !== 'march' &&
    game.MG.kind !== 'lions'
  ) {
  }
  if (game.MG.kind === 'lions' && game.MG.lions && game.MG.lions.some((L) => L.sleep) && !game.MG.angel) {
    game.MG.angel = 1;
    juiceWord('Great!');
  }
}

export function drawPaintMini() {
  drawPaintMiniCore();
  if (!game.MG) return;
  const v = viewBox(),
    px = 1 / vScale();
  if (game.MG.kind === 'march' && game.MG.laps > 0) {
    for (let i = 0; i < Math.min(3, game.MG.laps); i++)
      drawSprite(IMG.family, v.w * (0.18 + i * 0.08), v.top + v.h * 0.86, Math.max(70, v.h * 0.12), 'mid');
  }
  if (game.MG.kind === 'fish') {
    X.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 5; i++) {
      X.beginPath();
      X.arc(
        v.w * 0.2 - i * 18 * px,
        v.top + v.h * (game.MG.y || 0.5) + Math.sin(game.MG.t * 5 + i) * 6,
        6 * px,
        0,
        7,
      );
      X.fill();
    }
  }
  if (game.MG.kind === 'lions' && game.MG.angel) {
    X.strokeStyle = 'rgba(255,214,110,.9)';
    X.lineWidth = Math.max(4, 2 * px);
    X.beginPath();
    X.arc(v.w * 0.5, v.top + v.h * 0.48, v.h * 0.16, 0, 7);
    X.stroke();
  }
  if (game.MG.kind === 'star') {
    X.fillStyle = '#ffe14a';
    for (let i = 0; i < 7; i++) {
      X.beginPath();
      X.arc(
        v.w * (0.2 + i * 0.1),
        v.top + v.h * (0.18 + Math.sin((game.MG.t || 0) * 2 + i) * 0.03),
        5 * px,
        0,
        7,
      );
      X.fill();
    }
  }
  if (game.MG.kind === 'sea') {
    X.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 5; i++) {
      X.beginPath();
      X.ellipse(
        v.w * (0.15 + i * 0.16),
        v.top + v.h * (0.72 + Math.sin((game.MG.t || 0) + i) * 0.02),
        18 * px,
        6 * px,
        0,
        0,
        7,
      );
      X.fill();
    }
  }
  if (game.MG.shield) {
    X.strokeStyle = '#f0c14a';
    X.lineWidth = 4;
    X.beginPath();
    X.arc(v.w * 0.5, v.top + v.h * 0.5, 40 * px, 0, 7);
    X.stroke();
  }
  if (game.MG.kind === 'march' && game.MG.fall > 0) {
    for (let i = 0; i < 8; i++)
      FEEL.bits.push({
        x: v.w * 0.5 * vScale(),
        y: (v.top + v.h * 0.4 + vOff()) * vScale(),
        vx: (Math.random() - 0.5) * 200,
        vy: -Math.random() * 80,
        a: 0.8,
        c: '#d7c4a0',
      });
  }
}

export function paintMiniMove(x, y) {
  paintMiniMoveCore(x, y);
  if (!game.MG || !game.MG.rub) return;
  if (game.MG.kind === 'sea' || game.MG.kind === 'star') {
    const nx = wpt(x, y).x / viewBox().w;
    game.MG.lane = nx < 0.4 ? 0 : nx > 0.6 ? 2 : 1;
  }
}

function coverArt(im) {
  const v = coverArtCore(im);
  const k = game.MG && game.MG.kind;
  const mode =
    k === 'sea'
      ? 'sea'
      : k === 'fish'
        ? 'under'
        : k === 'star'
          ? 'night'
          : k === 'lions'
            ? 'den'
            : k === 'march'
              ? 'sky'
              : 'sky';
  if (typeof drawLife === 'function') drawLife(mode);
  return v;
}
