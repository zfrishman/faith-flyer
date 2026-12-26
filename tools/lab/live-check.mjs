#!/usr/bin/env node
// Checks the published site the way a player meets it: first visit, a flight, a 3-D flight,
// then again with no connection. Usage: node tools/lab/live-check.mjs [url]
import { chromium } from '@playwright/test';
const url = process.argv[2] || 'https://zfrishman.github.io/faith-flyer/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 900, height: 420 } });
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push('page error: ' + e.message));
page.on('response', (r) => {
  if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`);
});
let bytes = 0;
page.on('response', async (r) => {
  try {
    bytes += (await r.body()).length;
  } catch {
    // a redirect or an aborted request has no body to count
  }
});
await page.addInitScript(() => {
  if (!localStorage.getItem('ff'))
    localStorage.setItem(
      'ff',
      JSON.stringify({ open: 9, muted: true, hint: true, stories: ['beth'], lb: Array(10).fill(5000) }),
    );
});
await page.goto(url + '?playtest', { timeout: 120_000 }); // a slow connection is not a failure
await page.waitForFunction(() => window.FF);
await page.waitForTimeout(2500);
console.log(`first visit: ${(bytes / 1e6).toFixed(2)} MB before the offline top-up`);
await page.evaluate(() => window.startLevel(4));
await page.mouse.move(420, 200);
await page.mouse.down();
await page.mouse.move(300, 280, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(2500);
console.log(
  'flight state:',
  await page.evaluate(() => window.FF.st()),
  'x:',
  Math.round(await page.evaluate(() => window.FF.p().x)),
);
await page.evaluate(() => {
  window.show('title');
  window.startWild('eden');
});
await page.waitForFunction(() => window.FF.st() === 'wild', null, { timeout: 120000 });
console.log('3-D flight started');
const stored = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.ready;
  reg.active.postMessage('fill');
  const want = (await (await fetch('sw.js')).text()).match(/"[^"]+":"[0-9a-f]{12}"/g).length;
  for (let i = 0; i < 600; i++) {
    const have = (await (await caches.open('faithflyer-files')).keys()).length;
    if (have >= want) return have + '/' + want;
    await new Promise((r) => setTimeout(r, 250));
  }
  return 'incomplete';
});
console.log('stored for offline:', stored);
await ctx.setOffline(true);
await page.reload();
await page.waitForFunction(() => window.FF, null, { timeout: 20000 });
await page.evaluate(() => window.startLevel(7));
await page.waitForTimeout(1500);
console.log(
  'offline state:',
  await page.evaluate(() => window.FF.st()),
  'frame errors:',
  await page.evaluate(() => window.FF_ERRORS.length),
);
console.log(problems.length ? 'PROBLEMS:\n  ' + problems.join('\n  ') : 'no problems');
await browser.close();
