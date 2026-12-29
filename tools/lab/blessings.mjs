#!/usr/bin/env node
// Can every blessing in a story be gathered in one flight? A simulated pilot chases the
// blessings in order, always steering for the next one ahead, on a tablet and a phone and on
// both levels of difficulty. It cannot be hurt, so the answer is about the path alone: which
// blessings no route reaches, and how many bumps a child following that path would take.
// Usage: node tools/lab/blessings.mjs [level]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const level = +(process.argv[2] || 1) - 1,
  // CH=2 in the environment flies the second chapter of a story told in chapters.
  chapter = +(process.env.CH || 1) - 1;
const port = process.env.PORT || 4517;
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const b = await chromium.launch();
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
            eco: 2,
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
    const r = await p.evaluate(
      ([level, chapter]) => {
        const F = window.FF;
        let best = null;
        // `lead` is how far ahead of the plane a blessing must be to be worth turning for.
        // `slack` lets it cut a corner: it aims part of the way towards the blessing after next.
        // `bias` aims high or low inside a waterfall or a wind, to lean against the push.
        for (const bias of [0, 50, 100, 150])
          for (const slack of [0, 40, 80, 120])
            for (const lead of [0, 40, 90, 150]) {
              window.startLevel(level, chapter);
              F.launch(-150, 80);
              F.tick(20);
              const P = F.p(),
                v = F.view(),
                bl = F.items()
                  .filter((i) => i.k === 'b')
                  .sort((a, b) => a.x - b.x);
              const push = F.items().filter((i) => i.k === 'wfall' || i.k === 'gust');
              let hits = 0,
                k = 0;
              for (let i = 0; i < 6000 && F.st() === 'fly'; i++) {
                while (k < bl.length && (bl[k].got || bl[k].x < P.x + lead)) k++;
                const t = bl[k];
                const u = t && bl.slice(k + 1).find((i) => !i.got && i.x > t.x + 60);
                const aim = t && u ? t.y + Math.max(-slack, Math.min(slack, u.y - t.y)) : t && t.y;
                const z = bias && push.find((i) => P.x > i.x - 260 && P.x < i.x + 320),
                  lean = z ? (z.k === 'gust' && z.pow < 0 ? bias : -bias) : 0;
                if (t) F.hold(P.y > aim + lean + 6);
                if (P.hp < P.hpMax) {
                  hits++;
                  P.hp = P.hpMax;
                }
                P.fuel = P.fuelMax;
                F.tick(1);
              }
              const missed = bl.filter((i) => !i.got),
                all = bl.reduce((n, i) => n + i.v, 0),
                got = all - missed.reduce((n, i) => n + i.v, 0);
              const run = {
                lead,
                slack,
                bias,
                all,
                got,
                hits,
                st: F.st(),
                missed: missed.map(
                  (i) => `${Math.round(i.x / 8)}m@${Math.round(((i.y - v.top) / (v.ground - v.top)) * 100)}%`,
                ),
              };
              if (!best || run.got > best.got || (run.got === best.got && run.hits < best.hits)) best = run;
            }
        return best;
      },
      [level, chapter],
    );
    console.log(
      `${screen} ${diff}: ${r.got} of ${r.all} (${Math.round((r.got / r.all) * 100)}%), ${r.hits} bumps, ended ${r.st}` +
        (r.missed.length ? `\n   missed: ${r.missed.join(' ')}` : ''),
    );
    await c.close();
  }
}
await b.close();
srv.kill();
