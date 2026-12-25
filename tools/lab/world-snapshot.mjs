#!/usr/bin/env node
// Prints a fingerprint of everything each level places in the sky. Run it before and after
// changing flight/world.js: identical output means the levels are unchanged.
// Usage: node tools/lab/world-snapshot.mjs [--full]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
const port = process.env.PORT || 4517;
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addInitScript(() =>
  localStorage.setItem('ff', JSON.stringify({ open: 9, muted: true, hint: true, grabTip: true })),
);
await page.goto(`http://localhost:${port}/?nosw&playtest`);
await page.waitForFunction(() => window.FF);
for (let lv = 0; lv < 10; lv++) {
  const things = await page.evaluate((lv) => {
    window.startLevel(lv);
    window.FF.setT(0);
    const all = new Map();
    const round = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
    // FF.jump takes world units; a level is a few thousand metres at 8 units a metre.
    for (let m = 0; m < 6000; m += 30) {
      window.FF.jump(m * 8, 300);
      window.FF.tick(1);
      for (const it of window.FF.items()) {
        const x0 = round(it.x0 ?? it.x);
        const key = it.k + '@' + x0 + '/' + round(it.y0 ?? it.y ?? 0) + '/' + (it.kind || it.id || '');
        if (!all.has(key)) {
          const o = {};
          for (const k of Object.keys(it).sort())
            if (!['x', 'y', 'got', 'ang', 'seen', 'hitT', 'done'].includes(k) && typeof it[k] !== 'object')
              o[k] = round(it[k]);
          all.set(key, JSON.stringify(o));
        }
      }
    }
    window.show('title');
    return [...all.entries()].sort().map(([k, v]) => k + ' ' + v);
  }, lv);
  const kinds = {};
  for (const t of things) kinds[t.split('@')[0]] = (kinds[t.split('@')[0]] || 0) + 1;
  console.log(
    `level ${lv + 1}: ${things.length} things ${createHash('sha256').update(things.join('\n')).digest('hex').slice(0, 12)}  ` +
      Object.entries(kinds)
        .map(([k, n]) => k + ':' + n)
        .join(' '),
  );
  if (process.argv.includes('--full')) console.log(things.join('\n'));
}
await browser.close();
srv.kill();
