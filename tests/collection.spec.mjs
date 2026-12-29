import { test, expect } from '@playwright/test';

// The Collection screen once opened blank because a broken tag in the page swallowed it.
test('the Collection screen opens with its contents and a way back', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('ff', JSON.stringify({ hint: true, muted: true, eco: 2 })),
  );
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF);
  await page.evaluate(() => window.openCol('title'));
  await expect(page.locator('#collect')).toBeVisible();
  expect(await page.locator('#colc button').count()).toBeGreaterThan(5);
});

// Opened mid-flight, the way back must be at the top and always on screen, however long the list.
test('the chest opened in a flight has its close button at the top and returns to the flight', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() =>
    localStorage.setItem(
      'ff',
      JSON.stringify({ hint: true, grabTip: true, fuelTip: true, holdTip: true, muted: true, eco: 2 }),
    ),
  );
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF);
  await page.evaluate(() => {
    window.startLevel(0);
    window.FF.launch(-120, 80);
    window.FF.tick(60);
  });
  // The Collection is in the pause menu now.
  await page.locator('#pause').dispatchEvent('pointerdown');
  await page.locator('#chest').click();
  await expect(page.locator('#colc button', { hasText: /Play|Games/ })).toHaveCount(0);
  const close = page.locator('#colc .chclose');
  await expect(close).toBeVisible();
  const box = await close.boundingBox();
  expect(box.y).toBeLessThan(80);
  expect(box.height).toBeGreaterThanOrEqual(34); // (a phone on its side has a slim bar)
  await page.locator('#colc .chbody').evaluate((n) => (n.scrollTop = n.scrollHeight));
  expect((await close.boundingBox()).y).toBe(box.y);
  await page.locator('#colc .chtile').nth(3).click();
  await expect(page.locator('#colc .chinfo h3')).toHaveText('Joseph');
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#collect')).not.toBeVisible();
  expect(await page.evaluate(() => window.FF.st())).toBe('fly');
});

const FOUND = {
  hint: true,
  grabTip: true,
  fuelTip: true,
  holdTip: true,
  muted: true,
  eco: 2,
  found: { a: ['lion', 'zebra', 'owl'], t: ['fruit', 'dove'] },
};

async function openWith(page, save, size) {
  if (size) await page.setViewportSize(size);
  await page.addInitScript((s) => localStorage.setItem('ff', JSON.stringify(s)), save);
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF);
}

const selected = (page) => page.locator('#colc .chtab[aria-selected="true"]');

// Treasures, Animals and Trophies are one screen with three tabs.
for (const size of [
  { width: 1180, height: 820 },
  { width: 1024, height: 768 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
]) {
  test(`every Collection tab has content and the close button stays at the top at ${size.width}x${size.height}`, async ({
    page,
  }) => {
    await openWith(page, FOUND, size);
    await page.evaluate(() => window.openCol('title'));
    const close = page.locator('#colc .chclose');
    await expect(close).toHaveText('✕ Close');
    const at = await close.boundingBox();
    expect(at.y).toBeLessThan(80);
    expect(at.x + at.width).toBeLessThanOrEqual(size.width);
    await expect(page.locator('#colc h2')).toHaveText('Collection');
    await expect(page.locator('#colc .chtab')).toContainText(['Treasures', 'Animals', 'Trophies']);

    const tabs = {
      Treasures: { cards: '.chtile', count: 10 },
      Animals: { cards: '.colcard', count: 12, found: 3, says: '3 of 12 found' },
      Trophies: { cards: '.colcard', count: 16, found: 2, says: '2 of 16 found' },
    };
    for (const [name, want] of Object.entries(tabs)) {
      await page.locator('#colc .chtab', { hasText: name }).click();
      await expect(selected(page)).toContainText(name);
      await expect(selected(page)).toHaveCount(1);
      await expect(page.locator(`#colc .chbody ${want.cards}`)).toHaveCount(want.count);
      if (want.says) {
        await expect(page.locator('#colc .chcount')).toHaveText(want.says);
        await expect(page.locator('#colc .colcard:not(.lock)')).toHaveCount(want.found);
        await expect(page.locator('#colc .colcard.lock').first()).toHaveText('?');
      }
      // The bar does not move from tab to tab, nor when the content is scrolled.
      expect(await close.boundingBox()).toEqual(at);
      await page.locator('#colc .chbody').evaluate((n) => (n.scrollTop = n.scrollHeight));
      expect(await close.boundingBox()).toEqual(at);
      // Big enough to tap and to read, inside the screen, and the page itself never scrolls.
      const small = await page.evaluate(() => {
        const out = [];
        const card = document.getElementById('colc');
        // On a phone on its side the bar is slim: its tabs and Close are 34 px tall.
        const slim = (n) => innerHeight <= 420 && n.matches('.chtab, .chclose');
        for (const n of card.querySelectorAll('button')) {
          const r = n.getBoundingClientRect();
          if (r.width < 44 || r.height < (slim(n) ? 34 : 44))
            out.push(`${n.className} ${r.width}x${r.height}`);
        }
        for (const n of card.querySelectorAll('*')) {
          const own = [...n.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim());
          if (own && parseFloat(getComputedStyle(n).fontSize) < 13) out.push(`text ${n.className}`);
        }
        const top = card.querySelector('.chtop');
        if (top.scrollWidth > top.clientWidth) out.push('the top bar overflows');
        const box = card.getBoundingClientRect();
        if (box.top < 0 || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight)
          out.push('the card leaves the screen');
        if (document.documentElement.scrollHeight > innerHeight) out.push('the page scrolls');
        return out;
      });
      expect(small).toEqual([]);
    }
  });
}

test('the old ways in land on the right tab and close where they were opened', async ({ page }) => {
  await openWith(page, FOUND);
  await page.evaluate(() => window.openBook('title'));
  await expect(page.locator('#collect')).toBeVisible();
  await expect(selected(page)).toContainText('Animals');
  await expect(page.locator('#colc .colcard', { hasText: 'Lion' })).toBeVisible();
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#map')).toBeVisible();

  await page.evaluate(() => window.openTrophies());
  await expect(selected(page)).toContainText('Trophies');
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#map')).toBeVisible();

  await page.evaluate(() => window.openCol('map'));
  await expect(selected(page)).toContainText('Treasures');
  await page.locator('#colc .chtab', { hasText: 'Animals' }).click();
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#map')).toBeVisible();

  // The Animals button on the Flight Report comes back to the report.
  await page.evaluate(() => {
    window.show('end');
    window.openBook('end');
  });
  await expect(selected(page)).toContainText('Animals');
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#end')).toBeVisible();
});

test('a note about a trophy or a treasure comes back to the same tab and story', async ({ page }) => {
  await openWith(page, FOUND);
  await page.evaluate(() => window.openTrophies());
  await page.locator('#colc button.colcard', { hasText: 'Dove' }).click();
  await expect(page.locator('#notec h2')).toHaveText('Dove');
  await page.locator('#notec button').click();
  await expect(page.locator('#collect')).toBeVisible();
  await expect(selected(page)).toContainText('Trophies');

  // Give the player one treasure of a later story, whatever it is called.
  const story = await page.evaluate(async () => {
    const { LEVELS } = await import('/src/data/levels.js');
    const { G } = await import('/src/core/save.js');
    const i = LEVELS.findLastIndex((L) => L.catalog && L.catalog.items.length);
    const L = LEVELS[i];
    G.items[L.key] = { ...G.items[L.key], [L.catalog.items[0].id]: 2 };
    window.openCol('title', i);
    return { i, n: L.n, item: L.catalog.items[0].name };
  });
  expect(story.i).toBeGreaterThan(0);
  await expect(page.locator('#colc .chinfo h3')).toHaveText(story.n);
  await page.locator('#colc button.fruitcard').first().click();
  await expect(page.locator('#notec h2')).toContainText(story.item);
  await page.locator('#notec button').click();
  await expect(selected(page)).toContainText('Treasures');
  await expect(page.locator('#colc .chinfo h3')).toHaveText(story.n);
});

test('opened in a flight, every tab keeps the flight waiting and Keep flying returns to it', async ({
  page,
}) => {
  await openWith(page, { ...FOUND, open: 1 }, { width: 844, height: 390 });
  await page.evaluate(() => {
    window.startLevel(1);
    window.FF.launch(-120, 80);
    window.FF.tick(60);
  });
  // The Collection is in the pause menu now.
  await page.locator('#pause').dispatchEvent('pointerdown');
  await page.locator('#chest').click();
  await expect(selected(page)).toContainText('Treasures');
  await expect(page.locator('#colc .chinfo h3')).toHaveText("Noah's Ark");
  for (const name of ['Animals', 'Trophies']) {
    await page.locator('#colc .chtab', { hasText: name }).click();
    await expect(selected(page)).toContainText(name);
    await expect(page.locator('#colc .chclose')).toHaveText('▶ Keep flying');
    expect((await page.locator('#colc .chclose').boundingBox()).y).toBeLessThan(80);
    expect(await page.evaluate(() => window.FF.st())).toBe('pause');
  }
  await page.locator('#colc button.colcard', { hasText: 'Dove' }).click();
  await page.locator('#notec button').click();
  await expect(selected(page)).toContainText('Trophies');
  await page.locator('#colc .chclose').click();
  await expect(page.locator('#collect')).not.toBeVisible();
  expect(await page.evaluate(() => window.FF.st())).toBe('fly');
});
