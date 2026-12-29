#!/usr/bin/env node
// Can each treasure chest be fetched, and how hard is it? For every chest of a story, on every
// level of difficulty and on a tablet and a phone, a simulated pilot tries many simple routes:
// fly in at one height, turn for the chest at some point, and leave at another height. A route
// counts if the chest is collected and no health is lost. The share of routes that work is a
// rough measure of how forgiving the chest is: 0% is impossible, a few per cent is hard, and
// a third or more is easy. Usage: npm run chests [level]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const level = +(process.argv[2] || 1) - 1,
  // CH=2 in the environment flies the second chapter of a story told in chapters.
  chapter = +(process.env.CH || 1) - 1;
const port = process.env.PORT || 4517;
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const b = await chromium.launch();
let bad = 0;
for (const [screen, w, h] of [
  ['tablet', 1180, 820],
  ['phone', 844, 390],
]) {
  for (const diff of ['steady', 'brave']) {
    const c = await b.newContext({ viewport: { width: w, height: h } });
    const p = await c.newPage();
    await p.addInitScript(
      (diff) =>
        localStorage.setItem(
          'ff',
          JSON.stringify({
            open: 9,
            hint: true,
            grabTip: true,
            fuelTip: true,
            holdTip: true,
            muted: true,
            diff,
          }),
        ),
      diff,
    );
    await p.goto(`http://localhost:${port}/?nosw&playtest`);
    await p.waitForFunction(() => window.FF);
    const rows = await p.evaluate(
      ([level, chapter]) => {
        const F = window.FF;
        const start = () => {
          window.startLevel(level, chapter);
          F.launch(-150, 80);
          F.tick(20);
        };
        start();
        const v = F.view(),
          span = v.ground - v.top,
          heights = [0.1, 0.3, 0.5, 0.7, 0.88].map((s) => v.top + span * s);
        const chests = F.items()
          .filter((i) => i.k === 'gem')
          .map((g) => ({ n: g.n, x: g.x, y: g.y }));
        return chests.map((ch) => {
          let tried = 0,
            won = 0,
            first = null;
          for (const yIn of heights)
            for (const turn of [1000, 750, 520, 340, 180])
              for (const leave of [-80, 0, 80, 180])
                for (const yOut of heights) {
                  start();
                  const P = F.p(),
                    gem = F.items().find((i) => i.k === 'gem' && i.n === ch.n);
                  F.jump(ch.x - 1700, yIn);
                  P.inv = 0;
                  P.vy = 0;
                  P.hp = P.hpMax;
                  P.fuel = P.fuelMax;
                  const hp = P.hp;
                  for (let i = 0; i < 600 && P.x < ch.x + 1100 && F.st() === 'fly'; i++) {
                    const want = P.x < ch.x - turn ? yIn : P.x < ch.x + leave && !gem.got ? ch.y : yOut;
                    F.hold(P.y > want + 10);
                    F.tick(1);
                  }
                  tried++;
                  if (gem.got && P.hp === hp) {
                    won++;
                    first ??= `in at ${Math.round(((yIn - v.top) / span) * 100)}% down, turn ${turn} before`;
                  }
                }
          return {
            n: ch.n + 1,
            m: Math.round(ch.x / 8),
            down: Math.round(((ch.y - v.top) / span) * 100),
            share: (won / tried) * 100,
            first,
          };
        });
      },
      [level, chapter],
    );
    for (const r of rows) {
      if (!r.share) bad++;
      console.log(
        `${screen.padEnd(6)} ${diff.padEnd(6)} chest ${r.n} at ${String(r.m).padStart(4)} m, ${String(r.down).padStart(2)}% down the sky: ` +
          `${r.share.toFixed(1).padStart(5)}% of routes work${r.share ? '' : '  <-- IMPOSSIBLE'}${r.first ? `  (e.g. ${r.first})` : ''}`,
      );
    }
    await c.close();
  }
}
await b.close();
srv.kill();
if (bad) {
  console.log(`\n${bad} chest(s) could not be fetched by any route tried.`);
  process.exit(1);
}
