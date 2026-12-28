// The ending of a flight: past the chequered line the child has no control, and the plane
// lands by itself before the story's ending opens.
import { expect, test } from '@playwright/test';

test('past the line the plane lands by itself: down to the grass, one hop, a roll to a stop', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      'ff',
      JSON.stringify({ muted: true, eco: 2, hint: true, open: 9, owned: 6, fly: 3, up: { engine: 1 } }),
    ),
  );
  await page.goto('/?nosw&playtest');
  await page.waitForFunction(() => window.FF && window.startLevel);
  const r = await page.evaluate(() => {
    const FF = window.FF;
    window.startLevel(0);
    FF.launch(-150, 100);
    FF.items().splice(0, FF.items().length);
    FF.jump(4930 * 8, 300);
    FF.p().inv = 99;
    for (let i = 0; i < 200 && FF.st() === 'fly'; i++) FF.tick(1);
    const P = FF.p(),
      ground = FF.view().ground,
      charges = P.charges,
      seen = [],
      track = [];
    let frames = 0,
      hopTop = 1e9,
      onScreen = true;
    // The child holds the finger down and presses boost all the way: nothing may answer.
    while (FF.st() === 'cut' && frames < 60 * 12) {
      FF.hold(true);
      FF.boost();
      FF.tick(1);
      frames++;
      const phase = P.land || 'gate';
      if (seen[seen.length - 1] !== phase) seen.push(phase);
      track.push([P.x, P.y]);
      if (phase === 'hop') hopTop = Math.min(hopTop, P.y);
      const sx = P.x - FF.view().cam;
      if (sx < 40 || sx > FF.view().w - 40) onScreen = false;
    }
    const last = track[track.length - 1];
    return {
      st: FF.st(),
      seen,
      seconds: frames / 60,
      onScreen,
      charges: [charges, P.charges],
      // how far above the grass the plane's middle rests, and how high the hop went
      rests: Math.round(ground - last[1]),
      hop: Math.round(ground - hopTop),
      still: Math.abs(last[0] - track[track.length - 20][0]) < 1,
      forward: track.every((p, i) => !i || p[0] >= track[i - 1][0]),
    };
  });
  expect(r.st).toBe('win');
  expect(r.seen).toEqual(['gate', 'down', 'hop', 'roll']);
  expect(r.seconds).toBeGreaterThan(3);
  expect(r.seconds).toBeLessThan(7);
  expect(r.onScreen).toBe(true);
  expect(r.charges[1]).toBe(r.charges[0]); // the boost button does nothing
  expect(r.rests).toBe(46);
  await expect(page.locator('#boostbtn')).toBeHidden();
  // a small hop: the plane's middle rises 20 to 40 above where it rests
  expect(r.hop - r.rests).toBeGreaterThan(20);
  expect(r.hop - r.rests).toBeLessThan(40);
  expect(r.still).toBe(true);
  expect(r.forward).toBe(true);
  await expect(page.locator('#storyc')).toContainText('You finished');
  expect([...errors, ...(await page.evaluate(() => window.FF_ERRORS.map((e) => e.msg)))]).toEqual([]);
});
