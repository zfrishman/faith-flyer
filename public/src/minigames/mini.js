import { game } from '../core/state.js';
import { $, X, vOff, vScale, worldH, worldW } from '../core/view.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { showMiniBack } from '../core/input.js';
import { FEEL, FEELGAMES, miniDone } from './feel.js';
import { drawSlingGame, slingDown, slingMove, slingUp, updateSling } from './sling.js';
import {
  drawPaintMini,
  dressPaintMini,
  paintMiniDown,
  paintMiniKind,
  paintMiniMove,
  updatePaintMini,
} from './paint.js';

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
  const v = viewBox();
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

export function miniDown(x, y) {
  if (!game.MG || game.MG.over) return;
  if (game.MG.kind === 'sling') {
    slingDown(x, y);
    return;
  }
  if (paintMiniKind(game.MG.kind)) {
    paintMiniDown(x, y);
    return;
  }
  const p = wpt(x, y),
    v = viewBox();
  game.MG.px = p.x;
  game.MG.py = p.y;
  game.MG.down = 1;
  const nx = (p.x - v.left) / v.w,
    ny = (p.y - v.top) / v.h;
  if (game.MG.kind === 'sea' || game.MG.kind === 'fish') {
    game.MG.y = Math.max(0.18, Math.min(0.82, ny));
    if (nx < 0.45) game.MG.x = Math.max(0.2, game.MG.x - 0.08);
    else game.MG.x = Math.min(0.8, game.MG.x + 0.08);
  } else if (game.MG.kind === 'march') {
    if (game.MG.shout) {
      game.MG.fall = 0.01;
      SFX.win();
      return;
    }
    if (game.MG.pulse > 0.55) {
      game.MG.beat++;
      game.MG.pulse = 0;
      game.MG.score += 10;
      SFX.tap();
      if (game.MG.beat >= 7) game.MG.shout = 1;
    }
  } else if (game.MG.kind === 'lions') {
    game.MG.lions.forEach((L) => {
      if (!L.c && Math.abs(nx - L.p) < 0.12 && Math.abs(ny - 0.55) < 0.2) {
        L.c = 1;
        game.MG.score += 15;
        SFX.coin();
      }
    });
  } else if (game.MG.kind === 'star') {
    const i = game.MG.next | 0;
    const s = game.MG.stars[i];
    if (s && Math.hypot(nx - s.x, ny - s.y) < 0.16) {
      s.on = 2;
      game.MG.next++;
      game.MG.score += 12;
      SFX.chime();
      if (game.MG.stars[game.MG.next]) game.MG.stars[game.MG.next].on = 1;
    }
  } else if (game.MG.kind === 'sling') {
    const shield = nx > 0.62 && ny > 0.3 && ny < 0.72;
    if (shield && game.MG.stones > 0) {
      game.MG.stones--;
      game.MG.hits++;
      game.MG.score += 25;
      game.MG.shots.push({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        life: 1,
        hit: 1,
      });
      SFX.thunk();
      return;
    }
    game.MG.drag = {
      x: p.x,
      y: p.y,
      x0: p.x,
      y0: p.y,
    };
  }
}

export function miniMove(x, y) {
  if (game.MG && game.MG.kind === 'sling') {
    slingMove(x, y);
    return;
  }
  if (game.MG && paintMiniKind(game.MG.kind)) {
    paintMiniMove(x, y);
    return;
  }
  if (!game.MG || !game.MG.drag) return;
  const p = wpt(x, y);
  game.MG.drag.x = p.x;
  game.MG.drag.y = p.y;
}

export function miniUp() {
  if (game.MG && paintMiniKind(game.MG.kind)) {
    game.MG.rub = 0;
    return;
  }
  if (game.MG && game.MG.kind === 'sling') {
    slingUp();
    return;
  }
  if (!game.MG || !game.MG.drag) return;
  const d = game.MG.drag;
  game.MG.drag = null;
  if (game.MG.kind !== 'sling' || game.MG.stones <= 0) return;
  const dx = d.x0 - d.x,
    dy = d.y0 - d.y;
  if (Math.hypot(dx, dy) < 18) return;
  game.MG.stones--;
  const sp = Math.min(18, Math.hypot(dx, dy) * 0.08);
  game.MG.shots.push({
    x: d.x0,
    y: d.y0,
    vx: dx * 0.12,
    vy: dy * 0.12,
    life: 1.4,
    hit: 0,
  });
  SFX.twang();
}

export function updateMini(dt) {
  if (!game.MG || game.MG.over) return;
  if (game.MG.kind === 'sling') {
    updateSling(dt);
    return;
  }
  if (paintMiniKind(game.MG.kind)) {
    updatePaintMini(dt);
    return;
  }
  game.t += dt * 60;
  game.MG.t += dt;
  const k = game.MG.kind;
  if (k === 'sea') {
    game.MG.dist += 150 * dt;
    game.MG.drops.forEach((d) => {
      if (d.got) return;
      if (Math.abs(d.d - game.MG.dist) < 28 && Math.abs(d.y - game.MG.y) < 0.12) {
        d.got = 1;
        game.MG.score += 8;
        game.MG.got++;
        SFX.coin();
      }
    });
    if (game.MG.dist > 1500 || game.MG.t > 26) miniDone();
  } else if (k === 'march') {
    if (!game.MG.shout) {
      game.MG.pulse += dt * 0.9;
      if (game.MG.pulse > 1.35) game.MG.pulse = 0;
    } else if (game.MG.fall > 0) {
      game.MG.fall += dt;
      if (game.MG.fall > 2.2) {
        game.MG.score += 40;
        miniDone();
      }
    }
  } else if (k === 'lions') {
    if (game.MG.lions.every((L) => L.c)) {
      game.MG.glow = (game.MG.glow || 0) + dt;
      if (game.MG.glow > 1.1) miniDone();
    }
  } else if (k === 'fish') {
    game.MG.dist += 140 * dt;
    game.MG.bubbles.forEach((b) => {
      if (b.got) return;
      if (Math.abs(b.d - game.MG.dist) < 26 && Math.abs(b.y - game.MG.y) < 0.1) {
        b.got = 1;
        game.MG.score += 7;
        SFX.pop();
      }
    });
    if (game.MG.dist > 1500 || game.MG.t > 26) miniDone();
  } else if (k === 'star') {
    if (game.MG.next >= game.MG.stars.length) {
      game.MG.deliver = (game.MG.deliver || 0) + dt;
      if (game.MG.deliver > 1.3) {
        game.MG.score += 20;
        miniDone();
      }
    }
  } else if (k === 'sling') {
    game.MG.shots.forEach((s) => {
      if (s.hit) {
        s.life -= dt;
        return;
      }
      s.x += s.vx;
      s.y += s.vy;
      s.life -= dt;
      const v = viewBox();
      const nx = s.x / v.w,
        ny = (s.y - v.top) / v.h;
      if (nx > 0.62 && ny > 0.28 && ny < 0.74) {
        s.hit = 1;
        s.life = 0.8;
        game.MG.hits++;
        game.MG.score += 30;
        SFX.thunk();
      }
    });
    game.MG.shots = game.MG.shots.filter((s) => s.life > 0);
    if (game.MG.stones <= 0 && !game.MG.shots.some((s) => !s.hit) && game.MG.t > 1.2) miniDone();
    if (game.MG.t > 28) miniDone();
  }
}

export function drawMini() {
  if (game.MG && game.MG.kind === 'sling') {
    drawSlingGame();
    return;
  }
  if (game.MG && paintMiniKind(game.MG.kind)) {
    drawPaintMini();
    return;
  }
  const v = viewBox(),
    px = 1 / vScale();
  X.save();
  const k = game.MG.kind;
  const round = (x, y, r, fill, stroke) => {
    X.fillStyle = fill;
    X.beginPath();
    X.arc(x, y, r, 0, 7);
    X.fill();
    if (stroke) {
      X.strokeStyle = stroke;
      X.lineWidth = 3;
      X.stroke();
    }
  };
  const person = (x, y, robe) => {
    X.fillStyle = robe;
    X.beginPath();
    X.moveTo(x, y - 28);
    X.lineTo(x + 16, y + 18);
    X.lineTo(x - 16, y + 18);
    X.closePath();
    X.fill();
    X.strokeStyle = '#5a3b16';
    X.stroke();
    X.fillStyle = '#f3c7a2';
    X.beginPath();
    X.arc(x, y - 36, 11, 0, 7);
    X.fill();
    X.stroke();
  };
  if (k === 'sea') {
    const g = X.createLinearGradient(0, v.top, 0, v.bot);
    g.addColorStop(0, '#f6e2a4');
    g.addColorStop(0.45, '#f0c14a');
    g.addColorStop(1, '#e0a050');
    X.fillStyle = g;
    X.fillRect(0, v.top, v.w, v.h);
    for (let side = -1; side <= 1; side += 2) {
      const wg = X.createLinearGradient(0, v.top, 0, v.bot);
      wg.addColorStop(0, side < 0 ? '#127a92' : '#2f6fe0');
      wg.addColorStop(1, side < 0 ? '#0b4f62' : '#1d4ed8');
      X.fillStyle = wg;
      X.beginPath();
      X.moveTo(side < 0 ? 0 : v.w, v.top);
      for (let i = 0; i <= 16; i++) {
        const y = v.top + (v.h * i) / 16,
          wave = Math.sin(game.MG.t * 1.6 + i * 0.7) * 34 + Math.sin(i * 1.3) * 12;
        X.lineTo(v.w * 0.5 + side * (v.w * 0.2 + wave), y);
      }
      X.lineTo(side < 0 ? 0 : v.w, v.bot);
      X.fill();
      X.strokeStyle = 'rgba(255,255,255,.75)';
      X.lineWidth = 5;
      X.beginPath();
      for (let i = 0; i <= 16; i++) {
        const y = v.top + (v.h * i) / 16,
          wave = Math.sin(game.MG.t * 1.6 + i * 0.7) * 34;
        const x = v.w * 0.5 + side * (v.w * 0.2 + wave);
        i ? X.lineTo(x, y) : X.moveTo(x, y);
      }
      X.stroke();
    }
    game.MG.drops.forEach((d) => {
      if (d.got) return;
      const x = v.w * 0.5,
        y = v.top + v.h * 0.72 - ((d.d - game.MG.dist) / 900) * v.h;
      if (y < v.top || y > v.bot) return;
      round(x, y, 14, '#ffe08a', '#a86a20');
    });
    const pxr = v.w * game.MG.x,
      pyr = v.top + v.h * game.MG.y;
    person(pxr, pyr, '#f4e2b0');
    for (let i = 1; i <= 4; i++)
      person(pxr + (i % 2 ? 18 : -18), pyr + i * 28, ['#e07a4a', '#7eb0d4', '#f0c14a', '#c4843a'][i - 1]);
  } else if (k === 'march') {
    const sky = X.createLinearGradient(0, v.top, 0, v.bot);
    sky.addColorStop(0, '#8ec8f0');
    sky.addColorStop(1, '#e7d3a4');
    X.fillStyle = sky;
    X.fillRect(0, v.top, v.w, v.h);
    const tumble = Math.min(1, game.MG.fall || 0);
    X.save();
    X.translate(v.w * 0.08, v.top + 70);
    X.rotate(tumble * 0.7);
    X.fillStyle = '#d7c4a0';
    X.fillRect(0, 0, v.w * 0.22, v.h * 0.7);
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 3; c++) {
        X.strokeStyle = '#a88860';
        X.strokeRect(8 + c * v.w * 0.06, 12 + r * v.h * 0.1, v.w * 0.05, v.h * 0.08);
      }
    X.restore();
    X.save();
    X.translate(v.w * 0.78, v.top + 90);
    X.rotate(-tumble * 0.8);
    X.fillStyle = '#c4a574';
    X.fillRect(0, 0, v.w * 0.18, v.h * 0.62);
    X.restore();
    const pulse = game.MG.shout ? 1 : 0.55 + 0.45 * Math.max(0, Math.sin((game.MG.pulse || 0) * Math.PI));
    X.fillStyle = '#7c3aed';
    X.globalAlpha = 0.25 + pulse * 0.35;
    X.beginPath();
    X.arc(v.w / 2, v.top + v.h * 0.5, 80 + pulse * 50, 0, 7);
    X.fill();
    X.globalAlpha = 1;
    X.fillStyle = '#f0c14a';
    X.beginPath();
    X.arc(v.w / 2, v.top + v.h * 0.5, 36, 0, 7);
    X.fill();
    X.strokeStyle = '#8a5a22';
    X.lineWidth = 4;
    X.stroke();
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + 30 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText(
      game.MG.shout ? 'TAP TO SHOUT' : 'March ' + Math.min(7, (game.MG.beat | 0) + 1) + ' of 7',
      v.w / 2,
      v.top + v.h * 0.5 + 10,
    );
  } else if (k === 'sling') {
    const g = X.createLinearGradient(0, v.top, 0, v.bot);
    g.addColorStop(0, '#8ec8f0');
    g.addColorStop(0.55, '#b7e38a');
    g.addColorStop(1, '#7dae5a');
    X.fillStyle = g;
    X.fillRect(0, v.top, v.w, v.h);
    X.fillStyle = '#d7b07a';
    X.beginPath();
    X.ellipse(v.w * 0.78, v.top + v.h * 0.55, v.w * 0.12, v.h * 0.08, 0, 0, 7);
    X.fill();
    X.fillStyle = '#c4a574';
    X.strokeStyle = '#6b4a22';
    X.lineWidth = 8;
    X.beginPath();
    X.arc(v.w * 0.78, v.top + v.h * 0.46, Math.min(v.w, v.h) * 0.11, 0, 7);
    X.fill();
    X.stroke();
    X.fillStyle = '#e6c07a';
    X.beginPath();
    X.arc(v.w * 0.78, v.top + v.h * 0.46, Math.min(v.w, v.h) * 0.04, 0, 7);
    X.fill();
    X.fillStyle = '#9aa3ad';
    X.strokeStyle = '#5c6570';
    X.lineWidth = 4;
    X.beginPath();
    X.arc(v.w * 0.78, v.top + v.h * 0.28, Math.min(v.w, v.h) * 0.05, 0, 7);
    X.fill();
    X.stroke();
    X.strokeStyle = '#8a5a32';
    X.lineWidth = 8;
    X.beginPath();
    X.moveTo(v.w * 0.16, v.top + v.h * 0.62);
    X.lineTo(v.w * 0.16, v.top + v.h * 0.82);
    X.stroke();
    if (game.MG.drag) {
      X.strokeStyle = '#5a3b16';
      X.lineWidth = 4;
      X.beginPath();
      X.moveTo(v.w * 0.16, v.top + v.h * 0.7);
      X.lineTo(game.MG.drag.x, game.MG.drag.y);
      X.stroke();
      round(game.MG.drag.x, game.MG.drag.y, 8, '#d7d0c4', '#5a3b16');
    }
    game.MG.shots.forEach((s) => round(s.x, s.y, 11, '#e7e0d2', '#5a3b16'));
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + 18 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'left';
    X.fillText('Pull the stone. Let go toward the shield.', 24, v.top + 40);
  } else if (k === 'lions') {
    X.fillStyle = '#c4a574';
    X.fillRect(0, v.top, v.w, v.h);
    X.fillStyle = '#a88860';
    X.fillRect(v.w * 0.15, v.top + v.h * 0.15, v.w * 0.7, v.h * 0.7);
    game.MG.lions.forEach((L) => {
      const x = v.w * L.p,
        y = v.top + v.h * 0.58;
      X.fillStyle = L.c ? '#f0c14a' : '#e09a3a';
      X.beginPath();
      X.ellipse(x, y, 70, 42, 0, 0, 7);
      X.fill();
      X.strokeStyle = '#6b3e1a';
      X.lineWidth = 3;
      X.stroke();
      X.beginPath();
      X.arc(x - 22, y - 34, 18, 0, 7);
      X.arc(x + 22, y - 34, 18, 0, 7);
      X.arc(x, y - 30, 22, 0, 7);
      X.fill();
      X.stroke();
      X.fillStyle = '#5a3b16';
      X.beginPath();
      if (L.c) {
        X.moveTo(x - 16, y - 8);
        X.lineTo(x - 6, y - 2);
        X.moveTo(x + 16, y - 8);
        X.lineTo(x + 6, y - 2);
      } else {
        X.arc(x - 12, y - 6, 3.5, 0, 7);
        X.arc(x + 12, y - 6, 3.5, 0, 7);
      }
      X.fill();
      X.stroke();
    });
    if (game.MG.glow) {
      X.fillStyle = 'rgba(255,236,170,' + Math.min(0.6, game.MG.glow) + ')';
      X.beginPath();
      X.moveTo(v.w * 0.5, v.top);
      X.lineTo(v.w * 0.62, v.bot);
      X.lineTo(v.w * 0.38, v.bot);
      X.fill();
    }
    X.fillStyle = '#5a3b16';
    X.font = 'bold ' + 22 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('Tap each lion so it can rest', v.w / 2, v.top + 48);
  } else if (k === 'fish') {
    const g = X.createLinearGradient(0, v.top, 0, v.bot);
    g.addColorStop(0, '#b7e4f6');
    g.addColorStop(0.4, '#3aa0c8');
    g.addColorStop(1, '#0e5f86');
    X.fillStyle = g;
    X.fillRect(0, v.top, v.w, v.h);
    X.fillStyle = '#e6c98a';
    X.fillRect(v.w * 0.72, v.top + v.h * 0.7, v.w * 0.3, v.h * 0.35);
    game.MG.bubbles.forEach((b) => {
      if (b.got) return;
      const y = v.top + v.h * b.y,
        x = v.w * 0.75 - ((b.d - game.MG.dist) / 800) * v.w;
      if (x < -30 || x > v.w + 30) return;
      X.strokeStyle = 'rgba(255,255,255,.9)';
      X.lineWidth = 3;
      X.beginPath();
      X.arc(x, y, 12, 0, 7);
      X.stroke();
    });
    const fx = v.w * 0.3,
      fy = v.top + v.h * game.MG.y;
    X.fillStyle = '#e7eef2';
    X.strokeStyle = '#5a6a74';
    X.lineWidth = 3;
    X.beginPath();
    X.ellipse(fx, fy, 86, 38, 0, 0, 7);
    X.fill();
    X.stroke();
    X.beginPath();
    X.moveTo(fx - 70, fy);
    X.lineTo(fx - 120, fy - 30);
    X.lineTo(fx - 120, fy + 30);
    X.closePath();
    X.fill();
    X.stroke();
    X.fillStyle = '#5a3b16';
    X.beginPath();
    X.arc(fx + 40, fy - 8, 5, 0, 7);
    X.fill();
    X.strokeStyle = '#d4846a';
    X.beginPath();
    X.arc(fx + 54, fy + 6, 10, 0.2, 2.4);
    X.stroke();
  } else if (k === 'star') {
    const g = X.createLinearGradient(0, v.top, 0, v.bot);
    g.addColorStop(0, '#1a2048');
    g.addColorStop(1, '#c47a4a');
    X.fillStyle = g;
    X.fillRect(0, v.top, v.w, v.h);
    for (let i = 0; i < 28; i++) {
      X.fillStyle = 'rgba(255,255,255,.8)';
      X.fillRect((i * 97) % v.w, v.top + ((i * 53) % (v.h * 0.6)), 3, 3);
    }
    game.MG.stars.forEach((s) => {
      const x = v.w * s.x,
        y = v.top + v.h * s.y,
        on = s.on === 2 ? '#f0c14a' : s.on ? '#fff6c0' : '#8b93b0';
      X.fillStyle = on;
      X.beginPath();
      for (let n = 0; n < 10; n++) {
        const a = (n * Math.PI) / 5 - Math.PI / 2,
          r = n % 2 ? 8 : 24;
        n
          ? X.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
          : X.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      X.closePath();
      X.fill();
      X.strokeStyle = '#fff3c0';
      X.stroke();
    });
    X.fillStyle = '#8a5a32';
    X.fillRect(v.w * 0.7, v.top + v.h * 0.64, 110, 54);
    X.fillStyle = '#c4843a';
    X.beginPath();
    X.moveTo(v.w * 0.68, v.top + v.h * 0.64);
    X.lineTo(v.w * 0.755, v.top + v.h * 0.5);
    X.lineTo(v.w * 0.86, v.top + v.h * 0.64);
    X.fill();
    X.fillStyle = '#ffe08a';
    X.beginPath();
    X.arc(v.w * 0.75, v.top + v.h * 0.72, 10, 0, 7);
    X.fill();
    X.fillStyle = '#fff6c0';
    X.font = 'bold ' + 18 * px + 'px Palatino,Georgia,serif';
    X.textAlign = 'center';
    X.fillText('Tap the bright star, then the next', v.w / 2, v.top + 36);
    if ((game.MG.deliver || 0) > 0) {
      X.fillStyle = '#ffe14a';
      X.beginPath();
      X.arc(v.w * 0.76, v.top + 50, 16 + game.MG.deliver * 14, 0, 7);
      X.fill();
    }
  }
  X.fillStyle = 'rgba(246,237,212,.94)';
  X.fillRect(16, v.top + 12, 200, 36);
  X.fillStyle = '#5a3b16';
  X.font = 'bold ' + 16 * px + 'px Palatino,Georgia,serif';
  X.textAlign = 'left';
  X.fillText('Score ' + (game.MG.score || 0), 28, v.top + 36);
  X.restore();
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
