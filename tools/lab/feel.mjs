#!/usr/bin/env node
// Records how the plane moves: one second holding, one second released, repeated.
// Prints speed, climb, sink and tilt so the feel can be tuned by numbers. Usage: npm run feel [level]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const level = +(process.argv[2] || 2) - 1;
const port = process.env.PORT || 4517;
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const b = await chromium.launch();
// The same pattern on each difficulty (data/difficulty.js): only the forward speed should differ.
for (const diff of ['gentle', 'steady', 'brave']) {
  const c = await b.newContext({ viewport: { width: 1180, height: 820 } });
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
  await p.evaluate((l) => window.startLevel(l), level);
  await p.waitForTimeout(1000);
  const rows = await p.evaluate(() => {
    const F = window.FF;
    F.launch(-120, 80);
    const out = [];
    for (let i = 0; i < 60 * 12; i++) {
      const hold = Math.floor(i / 60) % 2 === 0;
      F.hold(hold);
      F.tick(1);
      const P = F.p();
      P.fuel = Math.max(P.fuel, 50);
      out.push({ i, hold, vx: P.vx, vy: P.vy, ang: (P.ang * 180) / Math.PI, y: P.y });
    }
    return out;
  });
  const late = rows.filter((r) => r.i > 120);
  const f = (n) => n.toFixed(1);
  const timeTo = (hold, frac) => {
    // frames after a press/release until 'frac' of the final vertical speed is reached
    const start = rows.findIndex((r, i) => i > 120 && r.hold === hold && rows[i - 1].hold !== hold);
    // The strongest speed in the window, not the last: the soft ceiling slows a long climb.
    const win = rows.slice(start, start + 60).map((r) => r.vy);
    const end = hold ? Math.min(...win) : Math.max(...win),
      from = rows[start - 1].vy;
    const k = rows
      .slice(start, start + 60)
      .findIndex((r) => Math.abs(r.vy - from) >= Math.abs(end - from) * frac);
    return (k / 60).toFixed(2);
  };
  console.log(`-- ${diff} --`);
  console.log(
    `forward speed ${f(Math.min(...late.map((r) => r.vx)))} to ${f(Math.max(...late.map((r) => r.vx)))}`,
  );
  console.log(
    `fastest climb ${f(-Math.min(...late.map((r) => r.vy)))}, fastest sink ${f(Math.max(...late.map((r) => r.vy)))}`,
  );
  console.log(
    `tilt ${f(Math.min(...late.map((r) => r.ang)))} to ${f(Math.max(...late.map((r) => r.ang)))} degrees`,
  );
  console.log(
    `height swing per hold/release cycle ${f(Math.max(...late.map((r) => r.y)) - Math.min(...late.map((r) => r.y)))} units`,
  );
  console.log(
    `time to reach 80% of a climb after pressing ${timeTo(true, 0.8)} s; of a descent after letting go ${timeTo(false, 0.8)} s`,
  );
  await c.close();
}
await b.close();
srv.kill();
