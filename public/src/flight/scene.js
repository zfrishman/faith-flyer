import { activeScene } from '../core/scenes.js';
import { game } from '../core/state.js';
import { C, H, X, vOff, vScale, worldH, worldW } from '../core/view.js';
import { AREA_M, LEVEL_M, M } from '../data/constants.js';
import { LEVELS, sceneAt } from '../data/levels.js';
import { AREAS } from '../data/collections.js';
import { IMG, ready } from '../core/assets.js';
import { G, save } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { areaIndex, ensureWorld, metersOf } from './world.js';
import { hud, toast } from '../ui/hud.js';
import { moveHazards, pickup, skid, step, stepBump } from './run.js';
import {
  BADK,
  badSpot,
  drawBee,
  drawBurst,
  drawCurl,
  drawDevil,
  drawEdgeWarns,
  drawFall,
  drawFlyer,
  drawGust,
  drawHeat,
  drawPillar,
  drawSnake,
  drawStorm,
  drawThistle,
  drawVine,
} from '../render/hazards.js';
import { GOODK, drawBanner, drawCan, drawCol, drawGoodGlow, drawHeal, heart } from '../render/pickups.js';
import { drawArc, drawFinMark, drawFlag, drawHoldTip, drawSling, drawSpeed } from '../render/launch.js';
import { drawCrash, drawPlane, drawPlaneShadow, drawTrail } from '../render/plane.js';
import { drawDepth, drawForeground } from '../render/backdrop.js';
import { drawCourseGate, startCut, stepCut } from './finish.js';
export function draw() {
  const sw = worldW();
  if (!game.P) return;
  if (game.P.screenShake > 0)
    X.translate((Math.random() - 0.5) * game.P.screenShake, (Math.random() - 0.5) * game.P.screenShake * 0.7);
  const gy = 750;
  drawSpeed();
  drawDepth();
  for (const it of game.things) {
    const x = it.x - game.cam;
    if (x < -500 || x > sw + 600) continue;
    const good = !!(GOODK[it.k] && !it.got),
      bad = !!BADK[it.k];
    if (good || bad) X.save();
    if (good) {
      const by = Math.sin(game.t * 0.11 + (it.x || 0) * 0.02) * 8;
      X.translate(0, by);
      const shiny = !!(it.rare || it.tier === 'rare' || it.tier === 'super');
      const pop = it.tier === 'super' ? 1.95 : shiny ? 1.85 : 1.7;
      if (shiny) {
        X.translate(x, it.y || 0);
        X.rotate(game.t * 0.02);
        X.translate(-x, -(it.y || 0));
      }
      drawGoodGlow(x, it.y || 0, (it.tier === 'super' ? 28 : shiny ? 24 : 20) * pop, shiny);
      X.translate(x, it.y || 0);
      X.scale(pop, pop);
      X.translate(-x, -(it.y || 0));
      game.goldOn = 1;
    }
    if (bad) {
      X.translate(Math.sin(game.t * 0.9 + (it.x || 0)) * 5, Math.sin(game.t * 1.5 + (it.x || 0)) * 2.5);
      if (
        it.k === 'bee' ||
        it.k === 'gust' ||
        it.k === 'thistle' ||
        it.k === 'deb' ||
        it.k === 'fall' ||
        it.k === 'curl' ||
        it.k === 'flag' ||
        it.k === 'burst'
      ) {
        const sp0 = badSpot(it);
        X.translate(sp0.x - game.cam, sp0.y);
        X.scale(1.85, 1.85);
        X.translate(-(sp0.x - game.cam), -sp0.y);
      }
      X.shadowColor = 'rgba(16,24,40,.28)';
      X.shadowBlur = 2 / vScale();
    }
    if (it.k === 'b' && !it.got) heart(x, it.y, 13);
    else if (it.k === 'f' && !it.got) drawCan(x, it.y);
    else if (it.k === 'sn') drawSnake(it);
    else if (it.k === 'storm') drawStorm(it);
    else if (it.k === 'heat') drawHeat(it);
    else if (it.k === 'heal' && !it.got) drawHeal(it);
    else if (it.k === 'col' && !it.got) drawCol(x, it);
    else if (it.k === 'bird' || it.k === 'hawk') drawFlyer(it);
    else if (it.k === 'vine') drawVine(it);
    else if (it.k === 'deb') {
      X.fillStyle = '#6b4423';
      X.fillRect(x - 22, it.y, 44, 16);
      X.fillStyle = '#8a5a2a';
      X.fillRect(x - 18, it.y + 4, 36, 8);
    } else if (it.k === 'gust') drawGust(x, it);
    else if (it.k === 'bee') drawBee(it);
    else if (it.k === 'thistle') drawThistle(it);
    else if (it.k === 'devil') drawDevil(it);
    else if (it.k === 'pillar') drawPillar(it);
    else if (it.k === 'burst') drawBurst(it);
    else if (it.k === 'fall') drawFall(it);
    else if (it.k === 'flag') drawBanner(it);
    else if (it.k === 'curl') drawCurl(it);
    else if (it.k === 'fin') drawFinMark(x);
    else if ((it.k === 'a' || it.k === 't') && !it.got) {
      const im = IMG[it.id];
      if (it.k === 't') heart(x, it.y, 8);
      if (ready(im)) {
        const w = it.k === 'a' ? 76 : 54,
          h = (w * im.height) / Math.max(1, im.width);
        X.drawImage(im, x - w / 2, it.y - h / 2, w, h);
      }
    } else if (it.k === 'up') {
      X.fillStyle = 'rgba(255,255,255,.28)';
      X.beginPath();
      X.ellipse(x, it.y + ((game.t * 3) % 80) - 40, 26, 50, 0, 0, 7);
      X.fill();
    } else if (it.k === 'rain' && !it.got) {
      X.lineWidth = 6;
      ['#e86b6b', '#f0c14a', '#7ec87a', '#6aa4e0'].forEach((col, i) => {
        X.strokeStyle = col;
        X.beginPath();
        X.arc(x, it.y + 30, 28 + i * 7, Math.PI, 0);
        X.stroke();
      });
    } else if (it.k === 'mark') {
      const im = IMG[AREAS[it.area].mark];
      if (ready(im)) {
        const w = it.area === 2 ? 420 : 560,
          h = (w * im.height) / im.width;
        X.drawImage(im, x - w * 0.35, gy - h + 10, w, h);
      }
    }
    if (good && (it.rare || it.tier === 'rare' || it.tier === 'super')) {
      X.fillStyle = '#fff6c0';
      X.font = 'bold 16px Palatino,Georgia,serif';
      X.fillText('★', x + 14, (it.y || 0) - 18);
    }
    if (good || bad) {
      game.hazOn = 0;
      game.goldOn = 0;
      X.restore();
    }
  }
  if (game.runBest > 40) drawFlag(game.runBest * M);
  if (game.P.puffs)
    for (const p of game.P.puffs) {
      X.save();
      X.globalAlpha = Math.max(0, p.a);
      X.fillStyle = p.c || '#f7f1e4';
      X.beginPath();
      X.arc(p.x - game.cam, p.y, p.spark ? 2.2 + (1 - p.a) * 4 : 8 + (0.75 - p.a) * 22, 0, 7);
      X.fill();
      X.restore();
    }
  if (game.st === 'aim') {
    drawSling();
    if (game.aim) drawArc();
  }
  if (game.st === 'cut' || (game.P && game.P.x > (LEVEL_M - 500) * M)) drawCourseGate();
  drawTrail();
  drawPlaneShadow();
  drawPlane();
  drawForeground();
  drawCrash();
  if (game.P.flash > 0) {
    X.fillStyle = 'rgba(255,248,230,' + Math.min(0.4, game.P.flash) + ')';
    X.fillRect(-20, -vOff(), sw + 40, worldH() + 40);
  }
  if (game.P.hitFlash > 0) {
    X.fillStyle = 'rgba(226,48,36,' + Math.min(0.18, game.P.hitFlash * 0.28) + ')';
    X.fillRect(-20, -vOff(), sw + 40, worldH() + 40);
  }
  if (
    game.cur === 1 &&
    (game.st === 'fly' || game.st === 'aim' || game.st === 'cut') &&
    (
      sceneAt(1, metersOf((game.P && game.P.x) || 0)) || {
        i: 0,
      }
    ).i >= 1
  ) {
    X.strokeStyle = 'rgba(210,225,235,.55)';
    X.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const x = (((i * 90 - game.t * 8) % sw) + sw) % sw,
        y = (i * 53) % worldH();
      X.beginPath();
      X.moveTo(x, y - vOff());
      X.lineTo(x - 16, y - vOff() + 22);
      X.stroke();
    }
    X.fillStyle = 'rgba(20,36,58,.16)';
    X.fillRect(-20, -vOff(), sw + 40, worldH());
  }
  if (game.P.wobT > 0.7) {
    X.fillStyle = 'rgba(255,255,255,' + (0.18 + 0.2 * Math.abs(Math.sin(game.t * 1.4))) + ')';
    X.fillRect(-20, -vOff(), sw + 40, worldH());
  }
  if (game.st === 'aim') {
    X.fillStyle = 'rgba(255,251,232,.96)';
    X.strokeStyle = '#e0b040';
    X.lineWidth = 4;
    X.font = 'bold 34px Palatino,Georgia,serif';
    X.textAlign = 'center';
    const msg = 'Pull back and let go!';
    const tw = Math.min(sw - 40, X.measureText(msg).width + 56),
      by = -vOff() + 36;
    X.beginPath();
    X.roundRect ? X.roundRect(sw / 2 - tw / 2, by, tw, 70, 20) : X.rect(sw / 2 - tw / 2, by, tw, 70);
    X.fill();
    X.stroke();
    X.fillStyle = '#5a3b16';
    X.fillText(msg, sw / 2, by + 46);
    X.textAlign = 'left';
  }
  drawHoldTip();
  drawEdgeWarns(sw);
  drawFlightNotes(sw);
}
function drawFlightNotes(sw) {
  const y0 = -vOff() + (H < 500 ? 40 : 72);
  let row = 0;
  const pill = (text) => {
    if (!text) return;
    X.font = 'bold 14px Palatino,Georgia,serif';
    X.textAlign = 'center';
    const tw = Math.min(sw - 24, X.measureText(text).width + 22),
      x = sw / 2 - tw / 2,
      y = y0 + row * 28;
    X.fillStyle = 'rgba(246,237,212,.94)';
    X.strokeStyle = '#e6c98a';
    X.lineWidth = 2;
    X.beginPath();
    if (X.roundRect) X.roundRect(x, y, tw, 22, 11);
    else X.rect(x, y, tw, 22);
    X.fill();
    X.stroke();
    X.fillStyle = '#5a3b16';
    X.fillText(text, sw / 2, y + 16);
    row++;
  };
  if (game.sceneNote.t > 0 && LEVELS[game.cur] && LEVELS[game.cur].scenes && game.sceneNote.i >= 0) {
    X.save();
    X.globalAlpha = Math.min(1, game.sceneNote.t < 0.3 ? game.sceneNote.t / 0.3 : 1);
    pill(LEVELS[game.cur].scenes[game.sceneNote.i].title);
    X.restore();
  }
  if (game.banner) pill(game.banner.title);
  X.textAlign = 'left';
}
export function update(dt) {
  if (dt == null) dt = 1 / 60;
  if (game.st === 'pause') return;
  const scene = activeScene();
  if (scene) {
    scene.update(dt);
    return;
  }
  if (game.st === 'cut') {
    stepCut(dt);
    return;
  }
  const k = dt * 60;
  game.t += k;
  if (game.st === 'fly' || game.st === 'skid' || game.st === 'bump' || game.st === 'aim') {
    ensureWorld(game.P.x + 2000);
    moveHazards();
    if (game.st === 'fly') step(k, dt);
    else if (game.st === 'bump') stepBump(k, dt);
    else if (game.st === 'skid') skid();
    if (game.st === 'fly') {
      for (const it of game.things) pickup(it);
      game.trail.push({
        x: game.P.x,
        y: game.P.y,
      });
      if (game.trail.length > 18) game.trail.shift();
    }
    if (!game.passed && game.runBest > 30 && game.P && game.P.x >= game.runBest * M) {
      game.passed = 1;
      toast('You passed your best!');
      SFX.win();
    }
    if (game.st === 'fly' && metersOf(game.P.x) > LEVEL_M - 700)
      game.banner = {
        title: 'The finish is close!',
        line: LEVELS[game.cur].verse,
      };
    else if (game.st !== 'fly') game.banner = null;
    if (game.st === 'fly' && game.P.x >= (LEVEL_M - 60) * M) startCut();
    const want = Math.max(0, game.P.x - worldW() * 0.26);
    game.cam += (want - game.cam) * Math.min(0.14 * k, 0.5);
    if (game.st === 'fly') {
      fuelTip();
      areaTips();
      noteScene(dt);
    }
  }
}

// --- Telling the page ------------------------------------------------------------------
// The HUD and the canvas's data-* attributes (read by tools and the browser console) are
// brought up to date once per drawn frame, not once per step, and only where something
// they show has changed: touching the page is far dearer than the sums that precede it.

const shown = {}; // what each data-* attribute was last set to
function tell(name, value) {
  if (shown[name] === value) return;
  shown[name] = value;
  C.dataset[name] = value;
}

let hudShown = '';
/** Everything hud() displays, as one string; hud() runs only when this changes. */
function hudKey() {
  const p = game.P;
  if (game.st !== 'aim' && game.st !== 'fly' && game.st !== 'skid' && game.st !== 'bump') return game.st;
  if (!p) return game.st;
  return [
    game.st,
    game.cur,
    metersOf(p.x),
    game.runB,
    Math.round((p.vx || 0) * 27),
    game.boostCd > 0 || p.fuel < 12 ? 1 : 0,
    p.fuelMax ? Math.round((p.fuel / p.fuelMax) * 500) : 0,
    p.hpMax ? Math.round((p.hp / p.hpMax) * 500) : 0,
  ].join();
}

/** Brings the HUD and the canvas's data-* attributes up to date with the game. */
export function publish() {
  if (!C) return;
  if (game.st === 'pause') {
    tell('st', 'pause');
    hud();
    hudShown = '';
    return;
  }
  if (activeScene() || game.st === 'cut') {
    // These screens look after themselves; make sure the flight HUD went away first.
    if (hudShown !== game.st) {
      hudShown = game.st;
      if (game.st === 'cut') hud();
    }
    return;
  }
  const key = hudKey();
  if (key !== hudShown) {
    hudShown = key;
    hud();
  }
  if (!game.P) return;
  let canx = '',
    snx = '',
    sny = '',
    stx = '',
    htx = '',
    hlx = '';
  const sw = worldW();
  for (const it of game.things) {
    const sx = (it.x || 0) - game.cam;
    if (it.k === 'f' && !it.got && sx > -40 && sx < sw + 40 && !canx) canx = String(Math.round(sx));
    if (sx < -120 || sx > sw + 120) continue;
    if (it.k === 'sn' && !snx) {
      snx = String(Math.round(sx));
      sny = String(Math.round(it.y));
    }
    if (it.k === 'storm' && !stx) stx = String(Math.round(sx));
    if (it.k === 'heat' && !htx) htx = String(Math.round(sx));
    if (it.k === 'heal' && !it.got && !hlx) hlx = String(Math.round(sx));
  }
  tell('st', game.st);
  tell('x', String(Math.round(game.P.x)));
  tell('y', String(Math.round(game.P.y)));
  tell('m', String(metersOf(game.P.x)));
  tell('area', LEVELS[game.cur].n);
  tell('lap', String(Math.floor(areaIndex(Math.max(0, game.P.x)) / 3) + 1));
  tell('fuel', String(Math.round(game.P.fuel || 0)));
  tell('fmax', String(Math.round(game.P.fuelMax || 0)));
  tell('hold', game.touch ? '1' : '0');
  tell('vy', String(Math.round((game.P.vy || 0) * 100) / 100));
  tell('air', String(Math.round((game.P.air || 0) * 10) / 10));
  tell('canx', canx);
  tell('hp', String(Math.round(game.P.hp || 0)));
  tell('hpmax', String(Math.round(game.P.hpMax || 0)));
  tell('inv', String(Math.round((game.P.inv || 0) * 10) / 10));
  tell('hits', String(game.P.hits || 0));
  tell('last', game.P.last || '');
  tell('aream', String(AREA_M));
  tell('snx', snx);
  tell('sny', sny);
  tell('stx', stx);
  tell('htx', htx);
  tell('hlx', hlx);
  tell('ww', String(Math.round(worldW())));
}
// Teaching tips stay up long enough for a new reader.
const TIP_MS = 3000;
function noteScene(dt) {
  if (!LEVELS[game.cur] || !LEVELS[game.cur].scenes || !game.P) return;
  const info = sceneAt(game.cur, metersOf(game.P.x));
  const show = info.fade > 0.15 && info.next ? info.i + 1 : info.i;
  if (show !== game.sceneNote.i) {
    game.sceneNote.i = show;
    game.sceneNote.t = 1.5;
  }
  if (game.sceneNote.t > 0) game.sceneNote.t -= dt;
}
function fuelTip() {
  if (G.fuelTip || game.st !== 'fly') return;
  const sw = worldW();
  for (const it of game.things) {
    if (it.k !== 'f' || it.got) continue;
    const sx = it.x - game.cam;
    if (sx > 24 && sx < sw - 8) {
      G.fuelTip = true;
      save();
      toast('Grab fuel to fly farther!', TIP_MS);
      return;
    }
  }
}
function areaTips() {
  if (game.st !== 'fly') return;
  const sw = worldW();
  for (const it of game.things) {
    const sx = (it.x || 0) - game.cam;
    if (sx < 28 || sx > sw - 12) continue;
    if (it.k === 'sn' && !G.tips.snake) {
      G.tips.snake = true;
      save();
      toast('Watch out for the snakes!', TIP_MS);
      return;
    }
    if (it.k === 'storm' && !G.tips.bolt) {
      G.tips.bolt = true;
      save();
      toast('Dodge the lightning!', TIP_MS);
      return;
    }
    if (it.k === 'heat' && !G.tips.heat) {
      G.tips.heat = true;
      save();
      toast('Stay away from the hot desert wind!', TIP_MS);
      return;
    }
    if (it.k === 'heal' && !it.got && !G.tips.heal) {
      G.tips.heal = true;
      save();
      toast('A gift ahead — it fills your health!', TIP_MS);
      return;
    }
  }
}
