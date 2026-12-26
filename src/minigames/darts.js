import { defineScene } from '../core/scenes.js';
import { game } from '../core/state.js';
import { $, W, X, vOff, vScale, worldH, worldW } from '../core/view.js';
import { G } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { showMiniBack } from '../core/input.js';
import { FEEL, endFeel, juiceWord } from './feel.js';
import { wpt } from './mini.js';
function dartBoard(x, y) {
  [
    [110, '#f4f7fb'],
    [78, '#2f7ec4'],
    [48, '#e24b40'],
    [22, '#f0c14a'],
  ].forEach(([r, c]) => {
    X.fillStyle = c;
    X.beginPath();
    X.arc(x, y, r, 0, 7);
    X.fill();
  });
  X.strokeStyle = '#fff';
  X.lineWidth = 3;
  X.beginPath();
  X.arc(x, y, 110, 0, 7);
  X.stroke();
  X.strokeStyle = '#8a5a2a';
  X.lineWidth = 8;
  X.beginPath();
  X.moveTo(x, y + 100);
  X.lineTo(x, y + 210);
  X.stroke();
}
function dartMover(x, y, r) {
  [
    [r, '#f4f7fb'],
    [r * 0.62, '#e24b40'],
    [r * 0.28, '#f0c14a'],
  ].forEach(([rr, c]) => {
    X.fillStyle = c;
    X.beginPath();
    X.arc(x, y, rr, 0, 7);
    X.fill();
  });
  X.strokeStyle = '#5a3b16';
  X.lineWidth = 3;
  X.beginPath();
  X.arc(x, y, r, 0, 7);
  X.stroke();
}
function dartStar(x, y, r, col) {
  X.fillStyle = col;
  X.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      rr = i % 2 ? r * 0.45 : r;
    i
      ? X.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
      : X.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  X.closePath();
  X.fill();
  X.strokeStyle = '#5a3b16';
  X.lineWidth = 3;
  X.stroke();
}
function dartPot(x, y) {
  X.fillStyle = '#c4843a';
  X.strokeStyle = '#6b3e1a';
  X.lineWidth = 3;
  X.beginPath();
  X.moveTo(x - 22, y - 10);
  X.lineTo(x - 16, y + 22);
  X.lineTo(x + 16, y + 22);
  X.lineTo(x + 22, y - 10);
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#e0a060';
  X.fillRect(x - 26, y - 18, 52, 12);
  X.strokeRect(x - 26, y - 18, 52, 12);
}
function dartPegs(x, y) {
  X.fillStyle = '#e6c98a';
  X.strokeStyle = '#6b3e1a';
  X.lineWidth = 3;
  X.fillRect(x - 40, y - 28, 80, 56);
  X.strokeRect(x - 40, y - 28, 80, 56);
  X.fillStyle = '#8a5a2a';
  [-18, 0, 18].forEach((dx) => {
    X.beginPath();
    X.arc(x + dx, y, 7, 0, 7);
    X.fill();
  });
}
function drawStuckDart(x, y, ang, fade) {
  X.save();
  X.globalAlpha = Math.max(0, fade);
  X.translate(x, y);
  X.rotate(ang);
  X.lineJoin = 'round';
  X.strokeStyle = '#1a120c';
  X.lineWidth = 4;
  X.fillStyle = '#6b3a1a';
  X.fillRect(-168, -8, 150, 16);
  X.strokeRect(-168, -8, 150, 16);
  X.fillStyle = '#e23b2f';
  X.beginPath();
  X.moveTo(-168, -8);
  X.lineTo(-214, -36);
  X.lineTo(-150, 0);
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#2f7ec4';
  X.beginPath();
  X.moveTo(-168, 8);
  X.lineTo(-214, 36);
  X.lineTo(-150, 0);
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#ffe14a';
  X.beginPath();
  X.moveTo(-168, -3);
  X.lineTo(-198, 0);
  X.lineTo(-168, 3);
  X.closePath();
  X.fill();
  X.fillStyle = '#e7eef2';
  X.beginPath();
  X.moveTo(-18, -10);
  X.lineTo(26, 0);
  X.lineTo(-18, 10);
  X.closePath();
  X.fill();
  X.stroke();
  X.restore();
}
function startDartsCore() {
  show(null);
  showMiniBack();
  $('slim').style.display = 'none';
  game.st = 'dart';
  const sw = worldW();
  game.MG = {
    t: 0,
    score: 0,
    darts: [],
    stuck: [],
    pops: [],
    over: 0,
    popAt: 3.5,
    targets: [
      {
        k: 'board',
        base: 0.7,
        y0: 250,
        slide: 0,
        bob: 0,
        phase: 0,
        r: 100,
        alive: 1,
      },
      {
        k: 'mover',
        base: 0.46,
        y0: 150,
        slide: 120,
        bob: 0,
        phase: 0.4,
        r: 36,
        pts: 20,
        alive: 1,
      },
      {
        k: 'mover',
        base: 0.58,
        y0: 390,
        slide: 80,
        bob: 22,
        phase: 1.7,
        r: 32,
        pts: 20,
        alive: 1,
      },
      {
        k: 'bonus',
        base: 0.8,
        y0: 90,
        slide: 50,
        bob: 24,
        phase: 0.2,
        r: 28,
        pts: 3,
        alive: 1,
      },
      {
        k: 'bonus',
        base: 0.8,
        y0: 430,
        slide: 50,
        bob: 24,
        phase: 1.4,
        r: 28,
        pts: 3,
        alive: 1,
      },
    ],
  };
  const top = -vOff(),
    band = worldH();
  [
    {
      k: 'pot',
      base: 0.5,
      p: 0.35,
      r: 40,
      pts: 12,
    },
    {
      k: 'pegs',
      base: 0.62,
      p: 0.72,
      r: 44,
      pts: 12,
    },
  ].forEach((ex, n) => {
    game.MG.targets.push({
      k: ex.k,
      base: ex.base,
      y0: top + band * ex.p,
      slide: 0,
      bob: band * 0.16,
      phase: n * 1.7,
      r: ex.r,
      pts: ex.pts,
      alive: 1,
    });
  });
  game.MG.targets.forEach((tg) => {
    tg.x = sw * tg.base;
    tg.y = tg.y0;
  });
}
export function dartThrow(a) {
  if (!game.MG || game.MG.over || !a) return;
  const sw = worldW(),
    top = -vOff(),
    p = wpt(a.x, a.y);
  const board = game.MG.targets.find((tg) => tg.k === 'board') || {
    x: sw * 0.72,
    y: top + worldH() * 0.45,
  };
  const x0 = sw * 0.16,
    y0 = Math.max(top + 30, Math.min(top + worldH() - 30, p.y));
  const frames = 22,
    tx = board.x,
    ty = y0;
  const vx = (tx - x0) / frames,
    vy = (ty - y0) / frames;
  game.MG.darts.push({
    x: x0,
    y: y0,
    vx,
    vy,
    g: 0.02,
    fade: 1,
  });
  game.MG.aim = null;
  SFX.twang();
}
function dartPlace() {
  const sw = worldW();
  game.MG.targets.forEach((tg) => {
    if (!tg.alive && tg.k !== 'board') return;
    if (tg.alive) {
      tg.x =
        sw * (tg.base || 0.6) +
        Math.sin(game.MG.t * (tg.k === 'board' ? 0.35 : 0.9) + tg.phase) * (tg.slide || 0);
      tg.y = tg.y0 + Math.sin(game.MG.t * 1.15 + tg.phase) * (tg.bob || 0);
    }
  });
}
function updateDartCore(dt) {
  if (!game.MG) return;
  game.t += dt * 60;
  if (game.MG.over) return;
  game.MG.t += dt;
  const sw = worldW();
  if (game.MG.t > 12) {
    const b = game.MG.targets[0];
    b.slide = 70;
    b.bob = 16;
  }
  dartPlace();
  if (game.MG.t > game.MG.popAt) {
    const kinds = ['pot', 'starpop', 'pegs'];
    const k = kinds[((game.MG.t / 0.5) | 0) % 3];
    game.MG.targets.push({
      k,
      pop: 1,
      base: 0.52 + Math.random() * 0.3,
      y0: 170 + Math.random() * 200,
      slide: 40,
      bob: 10,
      phase: Math.random() * 5,
      r: k === 'pegs' ? 46 : 34,
      pts: k === 'starpop' ? 35 : k === 'pegs' ? 28 : 22,
      alive: 1,
      life: 4.4,
    });
    game.MG.popAt = game.MG.t + 3.4 + Math.random() * 1.2;
  }
  game.MG.targets.forEach((tg) => {
    if (tg.pop && tg.alive) {
      tg.life -= dt;
      if (tg.life <= 0) tg.alive = 0;
    }
  });
  game.MG.darts.forEach((d) => {
    if (d.miss) {
      d.fade -= dt * 1.1;
      d.x += d.vx;
      d.y += d.vy;
      d.vy += 0.15;
      return;
    }
    d.px = d.x;
    d.py = d.y;
    d.x += d.vx;
    d.y += d.vy;
    d.vy += d.g || 0.2;
    d.vx *= 0.999;
    for (const tg of game.MG.targets) {
      if (!tg.alive) continue;
      const dist = Math.min(
        Math.hypot(d.x - tg.x, d.y - tg.y),
        Math.hypot((d.px || d.x) - tg.x, (d.py || d.y) - tg.y),
      );
      if (dist > (tg.k === 'board' ? 150 : (tg.r || 30) * 1.75)) continue;
      let pts = tg.pts || 0;
      if (tg.k === 'board') pts = dist < 22 ? 50 : dist < 44 ? 30 : dist < 68 ? 15 : 8;
      d.stuck = 1;
      d.tg = tg;
      d.ox = d.x - tg.x;
      d.oy = d.y - tg.y;
      d.ang = Math.atan2(d.vy, Math.max(0.4, d.vx));
      d.tilt = d.oy > 0 ? 0.45 : -0.38;
      d.wob = 1;
      d.fade = 1;
      tg.shake = 1;
      game.MG.stuck.push(d);
      game.MG.score += pts;
      game.MG.pops.push({
        x: d.x,
        y: d.y - 16,
        n: '+' + pts,
        a: 1.15,
      });
      if (tg.k === 'bonus' || pts <= 3) {
        SFX.chime();
        for (let i = 0; i < 6; i++)
          game.MG.pops.push({
            x: d.x,
            y: d.y,
            n: '*',
            a: 0.8,
          });
      } else SFX.thunk();
      d.hit = 1;
      break;
    }
    if (!d.hit && (d.y > 860 || d.x > sw + 40 || d.x < -30)) d.miss = 1;
  });
  game.MG.darts = game.MG.darts.filter((d) => !d.hit && !(d.miss && d.fade <= 0));
  game.MG.targets.forEach((tg) => {
    if (tg.shake) tg.shake = Math.max(0, tg.shake - dt * 2.2);
  });
  game.MG.stuck.forEach((s) => {
    s.wob = Math.max(0, s.wob - dt * 1.6);
    if (!s.tg.alive && s.fx == null) {
      s.fx = s.tg.x + s.ox;
      s.fy = s.tg.y + s.oy;
    }
  });
  game.MG.targets = game.MG.targets.filter(
    (tg) => tg.alive || tg.k === 'board' || tg.k === 'mover' || tg.k === 'bonus',
  );
  game.MG.pops.forEach((p) => {
    p.a -= dt;
    p.y -= 22 * dt;
  });
  game.MG.pops = game.MG.pops.filter((p) => p.a > 0);
  if (game.MG.t >= 60 && !game.MG.over) {
    game.MG.over = 1;
    if (game.MG.score > (G.ms.darts || 0)) G.ms.darts = game.MG.score;
    const stars = game.MG.score >= 160 ? 3 : game.MG.score >= 70 ? 2 : 1;
    endFeel({
      id: 'darts',
      title: 'Nice throws!',
      verse: 'Count the stars. So shall your family be.',
      ref: 'Genesis 15:5',
      score: game.MG.score,
      stars,
      again: 'startDarts()',
    });
  }
}
function drawDart() {
  const sw = worldW();
  dartPlace();
  game.MG.targets.forEach((tg) => {
    if (!tg.alive) return;
    const sh = tg.shake || 0,
      jx = Math.sin(sh * 34) * sh * 18,
      x = tg.x + jx,
      y = tg.y;
    if (tg.k === 'board') dartBoard(x, y);
    else if (tg.k === 'mover') dartMover(x, y, tg.r);
    else if (tg.k === 'bonus' || tg.k === 'starpop')
      dartStar(x, y, tg.r, tg.k === 'bonus' ? '#ffe14a' : '#f0c14a');
    else if (tg.k === 'pot') dartPot(x, y);
    else if (tg.k === 'pegs') dartPegs(x, y);
  });
  game.MG.stuck.forEach((s) => {
    const sh = (s.tg && s.tg.shake) || 0,
      jx = Math.sin(sh * 34) * sh * 18,
      wob = Math.sin((1 - (s.wob || 0)) * 12) * 0.55 * (s.wob || 0);
    const x = s.fx != null ? s.fx : s.tg.x + s.ox + jx,
      y = s.fy != null ? s.fy : s.tg.y + s.oy;
    drawStuckDart(x, y, s.ang + (s.tilt || 0) + wob, 1);
  });
  game.MG.darts.forEach((d) => drawStuckDart(d.x, d.y, Math.atan2(d.vy, d.vx), d.miss ? d.fade : 1));
  game.MG.pops.forEach((p) => {
    X.globalAlpha = Math.max(0, p.a);
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + 26 / vScale() + 'px Palatino,Georgia,serif';
    X.fillText(p.n, p.x, p.y);
    X.globalAlpha = 1;
  });
  const px = 1 / vScale(),
    top = -vOff() + (W < 520 ? 78 : 10) * px;
  X.fillStyle = 'rgba(20,16,40,.55)';
  X.fillRect(16 * px, top, Math.min(sw - 32 * px, 560 * px), 64 * px);
  X.fillStyle = '#fff8e4';
  X.font = 'bold ' + 18 * px + 'px Palatino,Georgia,serif';
  X.fillText(
    'Score ' +
      game.MG.score +
      '    Best ' +
      (G.ms.darts || 0) +
      '    ' +
      Math.max(0, Math.ceil(60 - game.MG.t)) +
      's',
    28 * px,
    top + 26 * px,
  );
  X.font = 15 * px + 'px Palatino,Georgia,serif';
  X.fillText('Drag up or down, then let go', 28 * px, top + 48 * px);
  if (game.aim && game.st === 'dart') {
    const py = wpt(game.aim.x, game.aim.y).y,
      x0 = sw * 0.16,
      tx = (
        game.MG.targets.find((tg) => tg.k === 'board') || {
          x: sw * 0.72,
        }
      ).x;
    X.strokeStyle = 'rgba(255,230,120,.9)';
    X.setLineDash([8, 8]);
    X.lineWidth = 4;
    X.beginPath();
    X.moveTo(x0, py);
    X.lineTo(tx, py);
    X.stroke();
    X.setLineDash([]);
  }
}
function updateDart(dt) {
  const s0 = (game.MG && game.MG.score) || 0;
  updateDartCore(FEEL.slow > 0 ? dt * 0.45 : dt);
  if (FEEL.slow > 0) FEEL.slow -= dt;
  if (!game.MG || game.MG.over) return;
  if (game.MG.score - s0 >= 45) {
    FEEL.slow = 0.4;
    juiceWord('Amazing!');
  } else if (game.MG.score > s0) juiceWord('Great!');
  if (FEEL.hard && !game.MG.sped) {
    game.MG.sped = 1;
    game.MG.targets.forEach((tg) => {
      tg.slide = (tg.slide || 30) * 1.7;
    });
  }
}
export function startDarts() {
  startDartsCore();
  FEEL.hintT = 3.4;
  FEEL.how = 'Pull back and let go toward the board.';
}

// Darts shares the pull-back aiming of the flight launcher, so it has no touch handlers here.
defineScene('dart', {
  update: updateDart,
  draw: drawDart,
});
