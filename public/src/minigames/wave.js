import { defineScene } from '../core/scenes.js';
import { game } from '../core/state.js';
import { $, W, X, vOff, vScale, worldW } from '../core/view.js';
import { G } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { showMiniBack } from '../core/input.js';
import { FEEL, endFeel, juiceWord } from './feel.js';
import { drawLife } from '../render/life.js';
function startWaveCore() {
  show(null);
  showMiniBack();
  $('slim').style.display = 'none';
  game.st = 'wave';
  game.MG = {
    t: 0,
    y: 500,
    vy: 0,
    ang: 0,
    hop: 0,
    sc: 0,
    dist: 0,
    hp: 3,
    inv: 0,
    obs: [],
    over: 0,
    next: 0.4,
    shown: 0,
  };
}
function waveHop() {
  if (game.st === 'wave' && game.MG && !game.MG.over) {
    game.MG.hop = 1;
    game.MG.vy = -7.2;
  }
}
function updateWaveCore(dt) {
  if (!game.MG || game.MG.over) return;
  const k = dt * 60;
  game.t += k;
  game.MG.t += dt;
  if (game.MG.inv > 0) game.MG.inv -= dt;
  const spd = 3.1 + Math.min(3.2, game.MG.t / 18);
  game.MG.dist += spd * k;
  const ax = 230,
    surface = waveH(game.MG.dist + ax);
  if (game.MG.hop) {
    game.MG.vy += 0.34 * k;
    game.MG.y += game.MG.vy * k;
    game.MG.ang = Math.max(-0.6, Math.min(0.6, game.MG.vy * 0.05));
    if (game.MG.y >= surface && game.MG.vy > 0) {
      game.MG.y = surface;
      game.MG.hop = 0;
      game.MG.ang = 0;
    }
  } else {
    game.MG.y = surface;
    const s1 = waveH(game.MG.dist + ax + 28),
      s0 = waveH(game.MG.dist + ax - 28);
    game.MG.ang = Math.atan2(s1 - s0, 56);
  }
  if (game.MG.t > game.MG.next) {
    const kinds = ['log', 'barrel', 'crate', 'lily', 'rock', 'fish', 'wood', 'cloud', 'pair', 'leaf'];
    const bag = game.MG.t < 8 ? ['log', 'pair', 'leaf', 'wood'] : kinds;
    const kind = bag[(Math.random() * bag.length) | 0];
    game.MG.obs.push({
      wx: game.MG.dist + worldW() + 80,
      kind,
      hit: 0,
      wob: Math.random() * 6,
    });
    game.MG.next = game.MG.t + Math.max(0.7, 1.55 - game.MG.t / 50);
  }
  game.MG.obs = game.MG.obs.filter((o) => o.wx - game.MG.dist > -80);
  for (const o of game.MG.obs) {
    if (o.hit) continue;
    const sx = o.wx - game.MG.dist,
      surf = waveH(o.wx),
      oy = o.kind === 'cloud' ? surf : o.kind === 'dove' ? surf - 70 : surf - (o.kind === 'rock' ? 8 : 0);
    if (Math.abs(sx - ax) > 50) continue;
    const gap = game.MG.y - oy;
    if (o.kind === 'pair' || o.kind === 'leaf' || o.kind === 'dove') {
      if ((!game.MG.hop || o.kind === 'dove') && Math.abs(gap) < 52) {
        o.hit = 1;
        game.MG.sc += o.kind === 'dove' ? 30 : o.kind === 'pair' ? 12 : 8;
        SFX.coin();
        if (o.kind === 'dove') {
          game.MG.vy = -8;
          game.MG.hop = 1;
          juiceWord('Amazing!');
        }
        if (!game.MG.pops) game.MG.pops = [];
        game.MG.pops.push({
          x: sx,
          y: oy - 30,
          n: o.kind === 'dove' ? 'Dove!' : o.kind === 'pair' ? '+12' : '+8',
          a: 1.1,
        });
      }
    } else if (game.MG.inv <= 0 && !game.MG.hop && Math.abs(gap) < 48) {
      o.hit = 1;
      game.MG.hp = Math.max(0, game.MG.hp - 1);
      game.MG.inv = 1.15;
      game.MG.hop = 1;
      game.MG.vy = -5.4;
      SFX.bump();
    }
  }
  if (game.MG.pops)
    game.MG.pops.forEach((p) => {
      p.a -= dt;
      p.y -= 18 * dt;
    });
  if (game.MG.pops) game.MG.pops = game.MG.pops.filter((p) => p.a > 0);
  if ((game.MG.t >= 60 || game.MG.hp <= 0) && !game.MG.shown) {
    game.MG.over = 1;
    game.MG.shown = 1;
    const meters = Math.round(game.MG.dist * 0.08);
    if (game.MG.sc > (G.ms.wave || 0)) G.ms.wave = game.MG.sc;
    const stars =
      game.MG.hp <= 0 ? (game.MG.sc > 20 ? 1 : 1) : game.MG.sc >= 90 ? 3 : game.MG.sc >= 36 ? 2 : 1;
    endFeel({
      id: 'wave',
      title: game.MG.hp > 0 ? 'You rode the waves!' : 'A gentle splash. Try again!',
      verse: 'I have set my rainbow in the clouds.',
      ref: 'Genesis 9:13',
      score: game.MG.sc,
      stars,
      line: meters + ' m',
      again: 'startWave()',
    });
  }
}
function drawWaveCore() {
  const sw = worldW(),
    ax = 230;
  const deep = X.createLinearGradient(0, 160, 0, 1100);
  deep.addColorStop(0, '#1a7ea8');
  deep.addColorStop(1, '#083044');
  X.fillStyle = deep;
  X.beginPath();
  X.moveTo(0, waveH(game.MG.dist) + 28);
  for (let x = 0; x <= sw; x += 20) X.lineTo(x, waveH(game.MG.dist + x) + 28);
  X.lineTo(sw, 1200);
  X.lineTo(0, 1200);
  X.fill();
  const mid = X.createLinearGradient(0, 120, 0, 860);
  mid.addColorStop(0, '#b7ecff');
  mid.addColorStop(0.35, '#3ec6e4');
  mid.addColorStop(1, '#14749a');
  X.fillStyle = mid;
  X.beginPath();
  X.moveTo(0, waveH(game.MG.dist));
  for (let x = 0; x <= sw; x += 20) X.lineTo(x, waveH(game.MG.dist + x));
  X.lineTo(sw, 1200);
  X.lineTo(0, 1200);
  X.fill();
  X.strokeStyle = 'rgba(255,255,255,.8)';
  X.lineWidth = 5;
  X.beginPath();
  for (let x = 0; x <= sw; x += 20) {
    const y = waveH(game.MG.dist + x);
    x ? X.lineTo(x, y) : X.moveTo(x, y);
  }
  X.stroke();
  for (let i = 0; i < 16; i++) {
    const fx = ((i * 113 + game.MG.dist * 0.35) % (sw + 60)) - 10,
      fy = waveH(game.MG.dist + fx) + 8;
    X.fillStyle = 'rgba(255,255,255,.72)';
    X.beginPath();
    X.ellipse(fx, fy, 18, 7, 0.2, 0, 7);
    X.fill();
  }
  game.MG.obs.forEach((o) => {
    const x = o.wx - game.MG.dist,
      y = waveH(o.wx);
    if (x < -120 || x > sw + 120) return;
    X.save();
    X.translate(x, y);
    X.scale(1.4, 1.4);
    X.translate(-x, -y);
    if (o.kind === 'log') {
      drawWaveMark(x + 30, y - 8, 28, 1);
      X.fillStyle = '#6b3e1a';
      X.fillRect(x, y - 16, 64, 16);
      X.fillStyle = '#8a5a2a';
      X.beginPath();
      X.arc(x + 64, y - 8, 8, 0, 7);
      X.fill();
    } else if (o.kind === 'rock') {
      drawWaveMark(x, y - 16, 26, 1);
      X.fillStyle = '#7a736c';
      X.beginPath();
      X.moveTo(x - 22, y);
      X.lineTo(x - 8, y - 34);
      X.lineTo(x + 16, y - 26);
      X.lineTo(x + 22, y);
      X.fill();
      X.strokeStyle = '#3a342e';
      X.stroke();
    } else if (o.kind === 'wood') {
      drawWaveMark(x, y - 6, 24, 1);
      X.save();
      X.translate(x, y - 6);
      X.rotate(-0.4);
      X.fillStyle = '#a67c52';
      X.fillRect(-28, -7, 56, 14);
      X.restore();
    } else if (o.kind === 'cloud') {
      drawWaveMark(x, y - 8, 30, 1);
      drawWaveMark(x, y - 150, 36, 1);
      X.fillStyle = '#e8eef6';
      X.beginPath();
      X.arc(x - 16, y - 150, 18, 0, 7);
      X.arc(x + 8, y - 158, 22, 0, 7);
      X.arc(x + 24, y - 146, 16, 0, 7);
      X.fill();
      X.strokeStyle = 'rgba(90,140,190,.7)';
      X.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const rx = x - 18 + i * 14,
          ry = y - 120 + ((game.t * 40 + i * 20) % 70);
        X.beginPath();
        X.moveTo(rx, ry);
        X.lineTo(rx - 4, ry + 14);
        X.stroke();
      }
    } else if (o.kind === 'barrel') {
      drawWaveMark(x, y - 18, 26, 1);
      X.fillStyle = '#a86a32';
      X.beginPath();
      X.ellipse(x, y - 18, 16, 22, 0, 0, 7);
      X.fill();
      X.strokeStyle = '#6b3e1a';
      X.stroke();
      X.strokeStyle = '#e6c98a';
      X.beginPath();
      X.moveTo(x - 16, y - 18);
      X.lineTo(x + 16, y - 18);
      X.stroke();
    } else if (o.kind === 'crate') {
      drawWaveMark(x, y - 16, 24, 1);
      X.fillStyle = '#c49a62';
      X.strokeStyle = '#6b3e1a';
      X.lineWidth = 3;
      X.fillRect(x - 18, y - 34, 36, 28);
      X.strokeRect(x - 18, y - 34, 36, 28);
    } else if (o.kind === 'lily') {
      drawWaveMark(x, y - 6, 22, 1);
      X.fillStyle = '#3aaa4a';
      X.beginPath();
      X.ellipse(x, y - 6, 22, 10, 0, 0, 7);
      X.fill();
      X.fillStyle = '#f0c14a';
      X.beginPath();
      X.arc(x, y - 8, 5, 0, 7);
      X.fill();
    } else if (o.kind === 'fish') {
      drawWaveMark(x, y - 28, 22, 1);
      X.save();
      X.translate(x, y - 28);
      X.rotate(Math.sin(game.t * 0.2) * 0.3);
      X.fillStyle = '#3aa0c8';
      X.beginPath();
      X.ellipse(0, 0, 18, 8, 0, 0, 7);
      X.fill();
      X.beginPath();
      X.moveTo(14, 0);
      X.lineTo(26, -8);
      X.lineTo(26, 8);
      X.fill();
      X.restore();
    } else if (o.kind === 'dove') {
      drawWaveMark(x, y - 70, 20, 0);
      X.fillStyle = '#f7f4ee';
      X.beginPath();
      X.ellipse(x, y - 70, 16, 8, -0.4, 0, 7);
      X.fill();
      X.beginPath();
      X.ellipse(x + 14, y - 74, 10, 5, 0.4, 0, 7);
      X.fill();
      X.fillStyle = '#e6b422';
      X.beginPath();
      X.arc(x + 8, y - 72, 2, 0, 7);
      X.fill();
    } else if (o.kind === 'pair') {
      drawWaveMark(x, y - 16, 18, 0);
      X.fillStyle = '#f0c14a';
      X.beginPath();
      X.arc(x - 10, y - 16, 12, 0, 7);
      X.arc(x + 10, y - 16, 12, 0, 7);
      X.fill();
    } else {
      drawWaveMark(x, y - 14, 16, 0);
      X.fillStyle = '#7dae5a';
      X.beginPath();
      X.ellipse(x, y - 14, 8, 14, 0.4, 0, 7);
      X.fill();
      X.strokeStyle = '#2f6b32';
      X.stroke();
    }
    X.restore();
  });
  const ay = game.MG.y,
    ang = game.MG.ang || 0;
  X.save();
  X.translate(ax, ay);
  X.rotate(ang);
  X.fillStyle = '#6b3e1a';
  X.beginPath();
  X.moveTo(-20, 0);
  X.lineTo(150, 0);
  X.quadraticCurveTo(130, 42, 0, 42);
  X.closePath();
  X.fill();
  X.fillStyle = '#c4843a';
  X.fillRect(28, -36, 78, 36);
  X.fillStyle = '#8a5a2a';
  X.beginPath();
  X.moveTo(18, -36);
  X.lineTo(66, -66);
  X.lineTo(116, -36);
  X.fill();
  X.fillStyle = '#f6edd4';
  X.fillRect(58, -26, 16, 26);
  if (game.MG.inv > 0) {
    X.strokeStyle = 'rgba(255,214,90,.95)';
    X.lineWidth = 5;
    X.strokeRect(-22, -68, 174, 112);
  }
  X.restore();
  if (game.MG.hop) {
    X.fillStyle = 'rgba(255,255,255,.75)';
    X.beginPath();
    X.ellipse(ax, ay + 28, 36, 10, 0, 0, 7);
    X.fill();
    X.fillStyle = 'rgba(180,230,255,.8)';
    for (let i = 0; i < 4; i++) {
      X.beginPath();
      X.arc(ax - 20 + i * 14, ay + 18 - Math.abs(Math.sin(game.t * 0.4 + i)) * 10, 4, 0, 7);
      X.fill();
    }
  }
  (game.MG.pops || []).forEach((p) => {
    X.globalAlpha = Math.max(0, p.a);
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + 22 / vScale() + 'px Palatino,Georgia,serif';
    X.fillText(p.n, p.x, p.y);
    X.globalAlpha = 1;
  });
  const px = 1 / vScale(),
    top = -vOff() + (W < 520 ? 62 : 12) * px;
  const panelW = Math.min(worldW() - 24 * px, 520 * px);
  X.fillStyle = 'rgba(246,237,212,.94)';
  X.fillRect(12 * px, top, panelW, 78 * px);
  X.fillStyle = '#14344c';
  X.font = 'bold ' + 16 * px + 'px Palatino,Georgia,serif';
  const meters = Math.round(game.MG.dist * 0.08);
  X.fillText(
    meters + ' m   Score ' + game.MG.sc + '   ' + Math.max(0, Math.ceil(60 - game.MG.t)) + 's',
    22 * px,
    top + 26 * px,
  );
  X.fillStyle = '#5a3b16';
  X.font = 'bold ' + 14 * px + 'px Palatino,Georgia,serif';
  X.fillText('Lives', 22 * px, top + 52 * px);
  for (let i = 0; i < 3; i++) {
    X.globalAlpha = i < game.MG.hp ? 1 : 0.28;
    X.fillStyle = '#e2556a';
    X.beginPath();
    X.arc((78 + i * 28) * px, top + 48 * px, 10 * px, 0, 7);
    X.fill();
    X.strokeStyle = '#fff';
    X.lineWidth = 2 * px;
    X.stroke();
  }
  X.globalAlpha = 1;
}
function drawWaveMark(x, y, r, bad) {
  X.save();
  if (bad) {
    X.translate(Math.sin(game.t * 2.2 + x) * 4, 0);
    X.strokeStyle = '#f0c14a';
    X.shadowColor = 'rgba(90,50,10,.55)';
    X.shadowBlur = 8;
    X.lineWidth = 8;
    X.beginPath();
    X.arc(x, y, r, 0, 7);
    X.stroke();
  } else {
    const g = X.createRadialGradient(x, y, 4, x, y, r * 1.8);
    g.addColorStop(0, 'rgba(255,220,80,.95)');
    g.addColorStop(1, 'rgba(255,180,20,0)');
    X.fillStyle = g;
    X.beginPath();
    X.arc(x, y, r * 1.8, 0, 7);
    X.fill();
    X.strokeStyle = '#3a2410';
    X.lineWidth = 3;
    X.beginPath();
    X.arc(x, y, r, 0, 7);
    X.stroke();
  }
  X.restore();
}
function waveH(wx) {
  const tm = (game.MG && game.MG.t) || 0,
    ramp = Math.min(1, tm / 22);
  const a = 22 + 20 * ramp,
    b = 42 + 52 * ramp,
    c = 20 + 74 * ramp;
  return (
    460 +
    Math.sin(wx * 0.021 + tm * 1.35) * a +
    Math.sin(wx * 0.008 + tm * 0.62) * b +
    Math.sin(wx * 0.003 + tm * 0.28) * c
  );
}
function updateWave(dt) {
  const s0 = (game.MG && game.MG.sc) || 0;
  updateWaveCore(dt);
  if (!game.MG || game.MG.over) return;
  if (game.MG.sc > s0) juiceWord(game.MG.sc - s0 >= 20 ? 'Amazing!' : 'Great!');
  if (game.MG.hop) {
    const gap = waveH(game.MG.dist + 230) - game.MG.y;
    if (gap > 55) {
      if (!game.MG.airCool || game.MG.airCool <= 0) {
        game.MG.sc += 2;
        game.MG.airCool = 0.45;
        juiceWord('Great!');
      } else game.MG.airCool -= dt;
    }
  }
  if (!game.MG.doveAt) game.MG.doveAt = 7;
  if (game.MG.t > game.MG.doveAt) {
    game.MG.obs.push({
      wx: game.MG.dist + worldW() + 30,
      kind: 'dove',
      hit: 0,
      wob: 0,
    });
    game.MG.doveAt = game.MG.t + (FEEL.hard ? 8 : 12);
  }
  if (FEEL.hard) game.MG.next = Math.min(game.MG.next, game.MG.t + 0.9);
}
export function startWave() {
  startWaveCore();
  FEEL.hintT = 3.4;
  FEEL.how = 'Tap to jump. Grab pairs and the dove.';
  if (game.MG) game.MG.doveAt = 6;
}
function drawWave() {
  drawWaveCore();
  if (!game.MG) return;
  const ax = 230,
    y = game.MG.y || 500,
    tm = game.MG.t || 0;
  X.fillStyle = '#f7f4ee';
  X.beginPath();
  X.arc(ax + 36, y - 16 + Math.sin(tm * 3) * 4, 11, 0, 7);
  X.fill();
  X.beginPath();
  X.arc(ax + 62, y - 12 + Math.sin(tm * 3 + 1) * 4, 8, 0, 7);
  X.fill();
  X.fillStyle = '#5a3b16';
  X.beginPath();
  X.arc(ax + 40, y - 18, 1.6, 0, 7);
  X.arc(ax + 66, y - 14, 1.4, 0, 7);
  X.fill();
  drawLife('sky');
}
defineScene('wave', {
  update: updateWave,
  draw: drawWave,
  tap: waveHop,
});
