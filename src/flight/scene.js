import { activeScene } from '../core/scenes.js';
import { game } from '../core/state.js';
import { C, X, vOff, vScale, worldH, worldW, hudScale } from '../core/view.js';
import { AREA_M, LEVEL_M, M } from '../data/constants.js';
import { LEVELS, sceneAt } from '../data/levels.js';
import { G, save } from '../core/save.js';
import { SFX } from '../core/audio.js';
import { FINISH_M, areaIndex, ensureWorld, metersOf } from './world.js';
import { NEAR_M, hud, messageRows, toast, toastShowing } from '../ui/hud.js';
import { fuelAlarm, moveHazards, pickup, skid, step, stepBump } from './run.js';
import { drawDangerMark, drawEdgeWarns } from '../render/hazards.js';
import {
  drawBoostBehind,
  drawBoostFront,
  drawCarriedStar,
  drawFuelCue,
  drawGoodGlow,
  drawMagnetRing,
  drawPlus,
  drawShieldBubble,
  drawChestSlots,
  drawStarPointer,
} from '../render/pickups.js';
import { THINGS, spotOf } from './things.js';
import {
  bottomBanner,
  drawArc,
  drawFlag,
  drawHoldTip,
  drawSling,
  drawSpeed,
  tipShowing,
} from '../render/launch.js';
import { drawCrash, drawPlane, drawPlaneShadow, drawTrail } from '../render/plane.js';
import { drawDepth, drawForeground } from '../render/backdrop.js';
import { drawCourseGate, startCut, stepCut } from './finish.js';
export function draw() {
  const sw = worldW();
  if (!game.P) return;
  // On a phone the world is drawn small, so things to collect are drawn a third larger there.
  const goodScale = Math.max(1, Math.min(1.35, 0.42 / vScale()));
  if (game.P.screenShake > 0)
    X.translate((Math.random() - 0.5) * game.P.screenShake, (Math.random() - 0.5) * game.P.screenShake * 0.7);
  drawSpeed();
  drawDepth();
  // Two passes: hazards and scenery first, then everything worth having, so a gift is never
  // hidden behind a tree or a serpent.
  for (const front of [false, true])
    for (const it of game.things) {
      const x = it.x - game.cam;
      if (x < -500 || x > sw + 600) continue;
      const T = THINGS[it.k];
      if (!!(T && T.good) !== front) continue;
      const good = !!(T && T.good && !it.got),
        bad = !!(T && T.bad);
      let mark = null;
      if (good || bad) X.save();
      if (good) {
        const plain = T.look === 'none';
        // A formation of blessings bobs together, so its shape stays readable.
        const by = plain
          ? Math.sin(game.t * 0.11 + (it.x || 0) * 0.002) * 5
          : Math.sin(game.t * 0.11 + (it.x || 0) * 0.02) * 8;
        X.translate(0, by);
        const shiny = !!(it.rare || it.tier === 'rare' || it.tier === 'super');
        // The lamp and the healing gift are the middle size: clearly bigger than a blessing.
        const own = T.look === 'fuel' || T.look === 'heal';
        const pop = (plain ? 1 : own ? 2.3 : it.tier === 'super' ? 1.95 : shiny ? 1.85 : 1.7) * goodScale;
        if (!plain)
          drawGoodGlow(
            x,
            it.y || 0,
            (it.tier === 'super' ? 28 : shiny ? 24 : 20) * pop,
            shiny ? 'rare' : T.look || 'gold',
          );
        X.translate(x, it.y || 0);
        X.scale(pop, pop);
        X.translate(-x, -(it.y || 0));
        // Treasures are washed gold. Anything with a look of its own (lamp, healing gift,
        // rainbow) keeps its true colours, so its heart is red and its lamp matches the HUD's.
        game.goldOn = T.look ? 0 : 1;
      }
      if (bad) {
        if (!T.still)
          X.translate(Math.sin(game.t * 0.9 + (it.x || 0)) * 5, Math.sin(game.t * 1.5 + (it.x || 0)) * 2.5);
        const sp0 = T.markAt ? T.markAt(it) : spotOf(it);
        if (T.mark !== false) {
          mark = [sp0.x - game.cam, sp0.y, sp0.r * (T.big ? 1.3 : 1)];
          drawDangerMark(...mark);
        }
        if (T.big) {
          X.translate(sp0.x - game.cam, sp0.y);
          X.scale(1.85, 1.85);
          X.translate(-(sp0.x - game.cam), -sp0.y);
        }
      }
      if (T && T.draw) T.draw(it, x);
      if (good && (it.rare || it.tier === 'rare' || it.tier === 'super')) {
        X.font = 'bold 20px Palatino,Georgia,serif';
        X.lineWidth = 4;
        X.strokeStyle = '#4a2a80';
        X.strokeText('★', x + 12, (it.y || 0) - 16);
        X.fillStyle = '#fff6c0';
        X.fillText('★', x + 12, (it.y || 0) - 16);
      }
      if (good || bad) {
        game.hazOn = 0;
        game.goldOn = 0;
        X.restore();
      }
      if (mark) drawDangerMark(...mark, true);
    }
  if (game.runBest > 40) drawFlag(game.runBest * M);
  if (game.P.puffs)
    for (const p of game.P.puffs) {
      X.save();
      if (p.txt) {
        drawPlus(p);
        X.restore();
        continue;
      }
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
  drawBoostBehind(sw);
  drawMagnetRing();
  drawPlane();
  drawBoostFront();
  drawShieldBubble();
  drawCarriedStar();
  drawFuelCue(fuelAlarm());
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
  if (game.st === 'aim') bottomBanner('Pull back and let go!');
  drawHoldTip();
  drawEdgeWarns(sw);
  drawStarPointer(sw);
  drawChestSlots(sw);
  drawFlightNotes(sw);
}
function drawFlightNotes(sw) {
  // Sizes are in screen pixels divided by the zoom, so the text is readable on a phone.
  // The scene title takes the first free row under the HUD: below the first-flight card and
  // below a toast, when either is showing.
  const rows = messageRows(),
    y0 = -vOff() + (rows.top + (tipShowing() ? rows.tip : 0) + (toastShowing() ? rows.toast : 0)) / vScale(),
    px = hudScale() / vScale(); // the title grows with the HUD it sits under
  let row = 0;
  const pill = (text) => {
    if (!text) return;
    X.font = `bold ${16 * px}px Palatino,Georgia,serif`;
    X.textAlign = 'center';
    const tw = Math.min(sw - 24 * px, X.measureText(text).width + 24 * px),
      x = sw / 2 - tw / 2,
      y = y0 + row * 30 * px;
    X.fillStyle = 'rgba(246,237,212,.94)';
    X.strokeStyle = '#e6c98a';
    X.lineWidth = 2 * px;
    X.beginPath();
    if (X.roundRect) X.roundRect(x, y, tw, 26 * px, 13 * px);
    else X.rect(x, y, tw, 26 * px);
    X.fill();
    X.stroke();
    X.fillStyle = '#5a3b16';
    X.fillText(text, sw / 2, y + 19 * px);
    row++;
  };
  if (game.sceneNote.t > 0 && LEVELS[game.cur] && LEVELS[game.cur].scenes && game.sceneNote.i >= 0) {
    X.save();
    X.globalAlpha = Math.min(1, game.sceneNote.t < 0.3 ? game.sceneNote.t / 0.3 : 1);
    pill(LEVELS[game.cur].scenes[game.sceneNote.i].title);
    X.restore();
  }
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
    // The last stretch is announced once, with a sound; the HUD's track says it from then on.
    if (game.st === 'fly' && metersOf(game.P.x) >= FINISH_M - NEAR_M) {
      if (!game.banner) {
        toast('Almost there! 🏁', 2600);
        SFX.win();
      }
      game.banner = {
        title: 'Almost there!',
        line: LEVELS[game.cur].verse,
      };
    } else if (game.st !== 'fly') game.banner = null;
    if (game.st === 'fly' && game.P.x >= FINISH_M * M) startCut();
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
    Math.floor(metersOf(p.x) / 5), // the track moves a pixel about every 10 m
    game.runB,
    game.blessGot,
    game.star,
    game.trio,
    game.runBest,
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
    game.sceneNote.t = 3; // long enough for a child to read
  }
  if (game.sceneNote.t > 0) game.sceneNote.t -= dt;
}
function fuelTip() {
  // One tip at a time: the first-flight card goes first.
  if (G.fuelTip || !G.grabTip || game.st !== 'fly') return;
  const sw = worldW();
  for (const it of game.things) {
    if (it.k !== 'f' || it.got) continue;
    const sx = it.x - game.cam;
    if (sx > 24 && sx < sw - 8) {
      G.fuelTip = true;
      save();
      toast('Grab the lamps for fuel!', TIP_MS);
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
    if (it.k === 'rain' && !it.got && !G.tips.rain) {
      G.tips.rain = true;
      save();
      toast('A rainbow! Fly through it to zoom!', TIP_MS);
      return;
    }
    if (it.k === 'gem' && !it.got && !G.tips.gem) {
      G.tips.gem = true;
      save();
      toast('A treasure chest! Find all three for a star!', TIP_MS);
      return;
    }
    if (it.k === 'star' && !it.got && !G.tips.star) {
      G.tips.star = true;
      save();
      toast('A star! Catch it and carry it to the gate!', TIP_MS);
      return;
    }
    if (it.k === 'shield' && !it.got && !G.tips.shield) {
      G.tips.shield = true;
      save();
      toast('A shield! It saves you from one bump.', TIP_MS);
      return;
    }
    if (it.k === 'mag' && !it.got && !G.tips.mag) {
      G.tips.mag = true;
      save();
      toast('A magnet! It pulls blessings to you.', TIP_MS);
      return;
    }
    if (it.k === 'heal' && !it.got && !G.tips.heal) {
      G.tips.heal = true;
      save();
      toast('A gift ahead — it mends one health bar!', TIP_MS);
      return;
    }
  }
}
