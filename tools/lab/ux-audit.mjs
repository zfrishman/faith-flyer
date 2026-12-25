#!/usr/bin/env node
// Screenshots every screen at phone and tablet sizes and measures what a finger and an eye
// need: tap-target size, text size, gaps between neighbouring buttons, and scrolling.
// Usage: node tools/lab/ux-audit.mjs <output-folder> [new] [screen,screen,...]
//   new      audit as a brand-new player instead of the mid-game save below
//   screens  only these screens, e.g. title,shop,minis,report
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
const out = process.argv[2];
const port = process.env.PORT || 4517;
const fresh = process.argv.includes('new');
const only = (process.argv.slice(3).find((a) => a !== 'new') || '').split(',').filter(Boolean);
const srv = spawn('node', ['tools/serve.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const SIZES = [
  ['phone-small', 667, 375],
  ['phone', 844, 390],
  ['phone-portrait', 390, 844],
  ['tablet-small', 1024, 768],
  ['tablet', 1180, 820],
];
const found = (key, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [key + i, 1]));
const NEW_SAVE = { hint: true, muted: true };
const SAVE = {
  open: 4,
  b: 180,
  hint: true,
  grabTip: true,
  fuelTip: true,
  holdTip: true,
  muted: true,
  lb: [5000, 5000, 5000, 5000, 1200],
  // Enough treasures to open two mini-games, and part-way to a third.
  items: { noah: found('noah', 10), abr: found('abr', 10), joseph: found('joseph', 4) },
  starz: { wave: 2 },
};
const SCREENS = [
  ['title', () => {}],
  ['map', () => window.openMap()],
  ['shop', () => window.openShop()],
  [
    'shop-planes',
    () => {
      window.openShop();
      document.getElementById('tabplanes').click();
    },
  ],
  ['minis', () => window.openMinis()],
  ['collection', () => window.openCol('map')],
  ['book', () => window.openBook()],
  ['trophies', () => window.openTrophies()],
  ['aim', () => window.startLevel(4)],
  [
    'flight',
    () => {
      window.startLevel(4);
      window.FF.launch(-120, 80);
      window.FF.tick(150);
    },
  ],
  [
    'pause',
    () => {
      window.startLevel(4);
      window.FF.launch(-120, 80);
      window.FF.tick(60);
      document.getElementById('pause').click();
    },
  ],
  [
    'report',
    async () => {
      window.startLevel(4);
      window.FF.launch(-120, 80);
      window.FF.tick(30);
      window.FF.jump(9000, 300);
      window.FF.p().fuel = 0;
      window.FF.tick(900);
    },
  ],
];
const rows = [];
for (const [sizeName, w, h] of SIZES) {
  for (const [name, open] of SCREENS) {
    if (only.length && !only.includes(name)) continue;
    const page = await browser.newPage({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      hasTouch: true,
    });
    await page.addInitScript((s) => localStorage.setItem('ff', JSON.stringify(s)), fresh ? NEW_SAVE : SAVE);
    await page.goto(`http://localhost:${port}/?nosw&playtest`);
    await page.waitForFunction(() => window.FF);
    await page.waitForTimeout(500);
    try {
      await page.evaluate(open);
    } catch (e) {
      rows.push({ sizeName, name, error: String(e).slice(0, 80) });
      await page.close();
      continue;
    }
    await page.waitForTimeout(name === 'report' ? 2500 : 900);
    await page.screenshot({ path: `${out}/${sizeName}-${name}.png` });
    const m = await page.evaluate(() => {
      const vis = (el) => {
        const r = el.getBoundingClientRect(),
          s = getComputedStyle(el);
        return (
          r.width > 0 &&
          r.height > 0 &&
          s.visibility !== 'hidden' &&
          s.display !== 'none' &&
          +s.opacity > 0.05
        );
      };
      const onTop = (el) => {
        const r = el.getBoundingClientRect();
        const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)),
          y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
        const t = document.elementFromPoint(x, y);
        return t && (t === el || el.contains(t) || t.contains(el));
      };
      // Held upright, the "turn your tablet" card covers the screen: nothing under it can be tapped.
      const turn = document.getElementById('turn');
      const covered = !!turn && getComputedStyle(turn).display !== 'none';
      const btns = [...document.querySelectorAll('button, [onclick], a')].filter(
        (b) => vis(b) && !b.disabled && !(covered && !turn.contains(b)),
      );
      const info = btns.map((b) => {
        const r = b.getBoundingClientRect();
        return {
          t: (b.textContent || b.id || b.getAttribute('aria-label') || '')
            .trim()
            .replace(/\s+/g, ' ')
            .slice(0, 22),
          w: Math.round(r.width),
          h: Math.round(r.height),
          x: r.left,
          y: r.top,
          r: r.right,
          b: r.bottom,
          fs: parseFloat(getComputedStyle(b).fontSize),
          off: r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1,
          top: onTop(b),
        };
      });
      let minGap = 99,
        gapPair = '';
      for (let i = 0; i < info.length; i++)
        for (let j = i + 1; j < info.length; j++) {
          const a = info[i],
            c = info[j];
          if (a.off || c.off) continue;
          const dx = Math.max(0, Math.max(a.x, c.x) - Math.min(a.r, c.r)),
            dy = Math.max(0, Math.max(a.y, c.y) - Math.min(a.b, c.b));
          const g = Math.max(dx, dy);
          if (g < minGap && !(dx === 0 && dy === 0)) {
            minGap = g;
            gapPair = a.t + ' | ' + c.t;
          }
        }
      const texts = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        const el = n.parentElement;
        if (!n.textContent.trim() || !vis(el) || el.closest('script,style')) continue;
        let p = el,
          shown = true;
        while (p && p !== document.body) {
          if (!vis(p)) {
            shown = false;
            break;
          }
          p = p.parentElement;
        }
        if (!shown) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        if (covered && !turn.contains(el)) continue;
        texts.push({ fs: parseFloat(getComputedStyle(el).fontSize), t: n.textContent.trim().slice(0, 26) });
      }
      const card = covered ? null : [...document.querySelectorAll('.ui.on .card')].find(vis);
      return {
        covered,
        n: info.length,
        small: info
          .filter((b) => !b.off && Math.min(b.w, b.h) < 44)
          .map((b) => `${b.t || '?'} ${b.w}x${b.h}`),
        off: info.filter((b) => b.off).map((b) => b.t),
        minGap: Math.round(minGap),
        gapPair,
        tiny: [...new Set(texts.filter((t) => t.fs < 13).map((t) => `${t.t} (${t.fs}px)`))].slice(0, 6),
        minText: Math.min(...texts.map((t) => t.fs)),
        // The card itself may scroll, or (Workshop) a panel inside it: report the most.
        scroll: card
          ? Math.max(
              0,
              ...[card, ...card.querySelectorAll('*')]
                .filter((el) => vis(el) && /auto|scroll/.test(getComputedStyle(el).overflowY))
                .map((el) => Math.round(el.scrollHeight - el.clientHeight)),
            )
          : 0,
        cardH: card ? Math.round(card.getBoundingClientRect().height) : 0,
      };
    });
    rows.push({ sizeName, name, ...m });
    await page.close();
  }
}
for (const r of rows) {
  if (r.error) {
    console.log(`${r.sizeName} ${r.name}: ERROR ${r.error}`);
    continue;
  }
  if (r.covered) {
    console.log(
      `\n${r.sizeName} / ${r.name}: covered by the "turn your tablet sideways" card, smallest text ${r.minText}px`,
    );
    continue;
  }
  console.log(
    `\n${r.sizeName} / ${r.name}: ${r.n} tappable, smallest text ${r.minText}px, tightest gap ${r.minGap}px (${r.gapPair}), needs scrolling ${r.scroll}px`,
  );
  if (r.small.length) console.log('   under 44px: ' + r.small.join('; '));
  if (r.off.length) console.log('   off-screen: ' + r.off.join('; '));
  if (r.tiny.length) console.log('   text under 13px: ' + r.tiny.join('; '));
}
await browser.close();
srv.kill();
