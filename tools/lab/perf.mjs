#!/usr/bin/env node
// Measures how long one frame of flight takes, on a slowed-down CPU that stands in for a phone.
// Usage: node tools/lab/perf.mjs [slowdown=4]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const slow = Number(process.argv[2] || 4);
const dur = Number(process.env.DUR_MS || 6000); // how long to fly each level
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
// A visible window uses the real graphics card; headless Chrome draws in software and reads far slower.
const headed = !process.argv.includes('--headless');
const browser = await chromium.launch({
  headless: !headed,
  args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
await page.addInitScript(() =>
  localStorage.setItem('ff', JSON.stringify({ open: 9, muted: true, hint: true, lb: Array(10).fill(5000) })),
);
await page.goto(`http://localhost:${process.env.PORT || 4517}/?nosw&playtest`);
await page.waitForFunction(() => window.FF);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
const gpu = await page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl');
  const e = c && c.getExtension('WEBGL_debug_renderer_info');
  return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown';
});
console.log('graphics:', gpu);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.start');
console.log(`CPU slowed ${slow}x, 844x390 at 2x pixels. Budget per frame at 60 fps: 16.7 ms`);
console.log('level        median   95%    worst   frames>16.7ms  long gaps(>33ms)');
// A player spends a few seconds on the title screen; start-up work finishes in that time.
await page.waitForTimeout(Number(process.env.SETTLE_MS || 4000));
const first = Number(process.env.FIRST || 0); // FIRST=n starts with a different level
for (let n = 0; n < 10; n++) {
  const lv = (n + first) % 10;
  await page.evaluate((i) => window.startLevel(i), lv);
  await page.waitForTimeout(600);
  await page.mouse.move(420, 200);
  await page.mouse.down();
  await page.mouse.move(300, 280, { steps: 5 });
  await page.mouse.up();
  const r = await page.evaluate(
    (dur) =>
      new Promise((done) => {
        const gaps = [];
        let last = 0,
          n = 0;
        const t0 = performance.now();
        function step(t) {
          if (last) gaps.push(t - last);
          last = t;
          n++;
          window.FF.hold(Math.floor(n / 40) % 2 === 0);
          const p = window.FF.p();
          if (p) {
            p.fuel = Math.max(p.fuel, 60);
            p.hp = Math.max(p.hp || 0, 60);
          }
          if (performance.now() - t0 < dur) requestAnimationFrame(step);
          else {
            window.FF.hold(false);
            done({ gaps, st: window.FF.st() });
          }
        }
        requestAnimationFrame(step);
      }),
    dur,
  );
  const g = r.gaps.slice(20).sort((a, b) => a - b);
  const q = (f) => g[Math.min(g.length - 1, Math.floor(g.length * f))].toFixed(1).padStart(6);
  const name = await page.evaluate((i) => window.FF.view().name || 'level ' + (i + 1), lv);
  console.log(
    String(name).padEnd(12),
    q(0.5),
    q(0.95),
    q(1),
    String(g.filter((x) => x > 17.5).length + '/' + g.length).padStart(12),
    String(g.filter((x) => x > 33).length).padStart(10),
    '  ended in:',
    r.st,
  );
  await page.evaluate(() => window.show('title'));
}
const { profile } = await cdp.send('Profiler.stop');
const self = new Map();
const dtTotal = profile.timeDeltas.reduce((a, b) => a + b, 0);
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
profile.samples.forEach((id, i) => {
  const n = byId.get(id),
    f = n.callFrame;
  const k = (f.functionName || '(anonymous)') + ' ' + f.url.split('/').slice(-2).join('/');
  self.set(k, (self.get(k) || 0) + profile.timeDeltas[i]);
});
console.log('where the script time goes (self time, share of the whole run):');
[...self.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 14)
  .forEach(([k, v]) => console.log('  ' + ((v / dtTotal) * 100).toFixed(1).padStart(5) + '%  ' + k));
console.log('frame errors:', await page.evaluate(() => window.FF_ERRORS.length));
await browser.close();
srv.kill();
