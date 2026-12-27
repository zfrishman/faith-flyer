#!/usr/bin/env node
// Balance lab: a simple bot plays the story levels much faster than real time and reports
// how a new player's first hours might go. Run with `node tools/lab/balance.mjs`.
//
// Two bots bracket real children:
//   drifter  holds to climb when below the middle of the sky and lets go above it; ignores everything
//   chaser   steers for every fuel lamp
//   dodger   a drifter that looks ahead and steers round Eden's large hazards
// The first two ignore hazards; all spend coins on the first upgrade they can afford between flights.
// Usage: node tools/lab/balance.mjs [levels] [drifter|chaser|dodger] [steady|brave|all].
// With no difficulty (or `all`) it plays all three, each from a new save, and ends with a table
// of flights needed per story. A rough guide, not the truth: the bots are weak players who
// never dodge, so read the three columns against each other, not as what a child will need.
// PORT chooses the port of the server it starts (default 4517).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const LEVELS = Number(process.argv[2] || 4),
  SKILL = process.argv[3] || 'drifter',
  WHICH = process.argv[4] || 'all',
  DIFFS = WHICH === 'all' ? ['steady', 'brave'] : [WHICH],
  MAX_TRIES = 40;
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
let page;

/** A new player's save on difficulty `diff`, in a browser of its own. */
async function openGame(diff) {
  const context = await browser.newContext({ viewport: { width: 900, height: 420 } });
  page = await context.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.addInitScript((diff) => {
    if (!localStorage.getItem('ff'))
      localStorage.setItem('ff', JSON.stringify({ muted: true, hint: true, diff }));
  }, diff);
  await page.goto(`http://localhost:${process.env.PORT || 4517}/?playtest&nosw`);
  await page.waitForFunction(() => window.FF);
  const got = await page.evaluate(() => window.getDifficulty());
  if (got !== diff) throw new Error(`asked for difficulty "${diff}", the game chose "${got}"`);
  return context;
}

const flyOnce = (level, aimBand) =>
  page.evaluate(
    ([level, aimBand, skill]) => {
      const FF = window.FF;
      window.startLevel(level);
      if (FF.st() !== 'aim') return { locked: true };
      // Hazards keep time by the game clock, which otherwise carries on from wherever the
      // last flight and the pauses between flights left it. Starting every flight at zero
      // makes two runs of this lab print the same thing.
      FF.setT(0);
      FF.launch(-150, 100);
      let frames = 0,
        climbFrames = 0;
      const hits0 = FF.p().hits || 0;
      while (FF.st() !== 'done' && FF.st() !== 'cut' && FF.st() !== 'win' && frames < 60 * 600) {
        if (FF.st() === 'fly') {
          const p = FF.p(),
            v = FF.view();
          let want = v.top + (v.ground - v.top) * aimBand;
          if (skill === 'chaser') {
            // steer for the next fuel lamp ahead, like a child who has learned the lamps matter
            const lamp = FF.items().find(
              (it) => it.k === 'f' && !it.got && it.x > p.x + 20 && it.x < p.x + 1300,
            );
            if (lamp) want = lamp.y;
          }
          if (skill === 'dodger') {
            // like a child who looks ahead: go under the tree's serpent (once it shows itself), over a rearing serpent, and
            // round a swarm, starting a couple of seconds before reaching it
            const near = FF.items().find(
              (it) =>
                ((it.k === 'tree' && it.go) ||
                  it.k === 'rear' ||
                  it.k === 'rock' ||
                  it.k === 'wfall' ||
                  it.k === 'bee' ||
                  (it.k === 'grass' && it.go)) &&
                it.x + (it.w || 0) > p.x - 150 &&
                it.x < p.x + 1100,
            );
            if (near) {
              const span =
                near.k === 'tree'
                  ? [v.top, near.y0 + near.len]
                  : near.k === 'wfall'
                    ? [v.top + (v.ground - v.top) * 0.3, v.ground] // go in high
                    : near.k === 'rear' || near.k === 'grass' || near.k === 'rock'
                      ? [v.ground - near.h, v.ground]
                      : [near.y0 - near.amp - 120, near.y0 + near.amp + 120];
              const over = span[0] - 110,
                under = span[1] + 110;
              if (want > over && want < under)
                want =
                  under > v.ground - 40
                    ? over
                    : over < v.top + 40
                      ? under
                      : want - over < under - want
                        ? over
                        : under;
            }
          }
          const hold = p.y > want + 12;
          FF.hold(hold);
          if (hold) climbFrames++;
        }
        FF.tick(1);
        frames++;
      }
      const p = FF.p(),
        finished = FF.st() !== 'done';
      const meters = Math.round(p.x / 8);
      // let the finish cutscene or the crash settle so rewards are banked
      for (let i = 0; i < 60 * 12 && FF.st() === 'cut'; i++) FF.tick(1);
      const g = FF.g(),
        res = finished && FF.game.result;
      return {
        // How the flight did against the three stars: blessings gathered as a share of the
        // story's, and which stars a finish earned (1 gate, 2 blessings, 4 star carried).
        share: FF.game.blessAll ? Math.round((100 * FF.game.blessGot) / FF.game.blessAll) : 0,
        stars: res ? res.bits : 0,
        finished,
        meters: Math.min(5000, meters),
        seconds: Math.round(frames / 60),
        climbPct: Math.round((100 * climbFrames) / frames),
        fuel: Math.round(p.fuel),
        hp: Math.round(p.hp),
        hits: (p.hits || 0) - hits0,
        coins: g.b,
        open: g.open,
        up: { ...g.up },
      };
    },
    [level, aimBand, SKILL],
  );

const shop = () =>
  page.evaluate(() => {
    const g = window.FF.g();
    const bought = [];
    for (let guard = 0; guard < 30; guard++) {
      const before = JSON.stringify(g.up) + g.owned;
      for (const k of ['fuel', 'engine', 'wings', 'launch', 'armor', 'magnet']) {
        const lv = g.up[k];
        window.buyUp(k);
        if (g.up[k] > lv) {
          bought.push(k);
          break;
        }
      }
      if (JSON.stringify(g.up) + g.owned === before) break;
    }
    window.show('title');
    return bought;
  });

/** Plays the stories in order on one difficulty; returns the flights each needed (0: never finished). */
async function playThrough(diff) {
  const context = await openGame(diff);
  console.log(`bot: ${SKILL}${WHICH === 'steady' ? '' : '  difficulty: ' + diff}`);
  const played = [];
  let totalSeconds = 0,
    totalTries = 0;
  for (let level = 0; level < LEVELS; level++) {
    const tries = [];
    for (let n = 1; n <= MAX_TRIES; n++) {
      const r = await flyOnce(level, 0.45);
      if (r.locked) {
        console.log(`level ${level + 1}: locked`);
        break;
      }
      const bought = r.finished ? [] : await shop();
      tries.push(r);
      totalSeconds += r.seconds;
      totalTries++;
      console.log(
        `  L${level + 1} try ${String(n).padStart(2)}: ${String(r.meters).padStart(4)} m in ${String(r.seconds).padStart(3)} s  fuel ${String(r.fuel).padStart(3)}  hp ${String(r.hp).padStart(3)}  hits ${r.hits}  coins ${String(r.coins).padStart(4)}  bless ${String(r.share).padStart(3)}%${r.finished ? `  FINISHED stars ${r.stars & 1 ? '*' : '-'}${r.stars & 2 ? '*' : '-'}${r.stars & 4 ? '*' : '-'}` : ''}${bought.length ? '  bought ' + bought.join(',') : ''}`,
      );
      if (r.finished) break;
    }
    const done = tries.some((t) => t.finished);
    console.log(
      `level ${level + 1}: ${done ? 'finished on try ' + tries.length : 'NOT finished in ' + tries.length + ' tries'}; ${Math.round(tries.reduce((a, t) => a + t.seconds, 0) / 60)} min of flying; upgrades ${JSON.stringify(tries[tries.length - 1].up)}`,
    );
    played.push(done ? tries.length : 0);
    if (!done) break;
    await page.evaluate(() => window.show('title'));
  }
  console.log(`total: ${totalTries} flights, ${Math.round(totalSeconds / 60)} minutes of flying`);
  await context.close();
  return played;
}

const table = {};
for (const diff of DIFFS) table[diff] = await playThrough(diff);
if (DIFFS.length > 1) {
  console.log(`\nflights needed per story (${SKILL} bot; - not reached, X not finished in ${MAX_TRIES})`);
  console.log('story   ' + Array.from({ length: LEVELS }, (_, i) => String(i + 1).padStart(3)).join(''));
  for (const diff of DIFFS)
    console.log(
      diff.padEnd(8) +
        Array.from({ length: LEVELS }, (_, i) =>
          String(table[diff][i] === 0 ? 'X' : (table[diff][i] ?? '-')).padStart(3),
        ).join('') +
        `   total ${table[diff].reduce((a, n) => a + (n || MAX_TRIES), 0)}`,
    );
}
await browser.close();
srv.kill();
