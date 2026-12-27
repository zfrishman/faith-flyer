// Timing tests: the game must advance in fixed steps, so that it plays the same on every
// screen and the same as the balance bot, and must not leap forward after a stall.
import { test, expect } from '@playwright/test';

const SAVE = {
  open: 9,
  owned: 6, // a plane of the third tier, which every story accepts
  fly: 0,
  hint: true,
  fuelTip: true,
  grabTip: true,
  muted: true,
  eco: 2,
  lb: Array(10).fill(0),
  tips: { snake: true, bolt: true, heat: true, heal: true },
};

async function openGame(page) {
  await page.addInitScript((s) => {
    localStorage.setItem('ff', JSON.stringify(s));
    // A repeatable Math.random, so nothing in a flight can differ from one load to the next.
    let seed = 1;
    window.seedRandom = (n) => (seed = n);
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }, SAVE);
  await page.goto('/?playtest&nosw');
  await page.waitForFunction(() => window.FF && window.FF.st, null, { polling: 50 });
}

/**
 * Takes the frame loop away from the browser so the test decides when each frame happens.
 * Afterwards `window.frames(hz, seconds)` runs the real loop at that refresh rate, and
 * `window.frameAfter(ms)` runs one frame that arrives `ms` after the last.
 */
async function takeOverFrames(page) {
  await page.evaluate(() => {
    let now = performance.now() + 10_000;
    window.requestAnimationFrame = (cb) => {
      window.nextFrame = cb;
      return 0;
    };
    window.frameAfter = (ms) => {
      now += ms;
      window.nextFrame(now);
    };
    window.frames = (hz, seconds) => {
      const n = Math.round(hz * seconds);
      for (let i = 0; i < n; i++) window.frameAfter(1000 / hz);
    };
  });
  // The frame the browser had already promised runs once more and hands the loop over.
  await page.waitForFunction(() => window.nextFrame, null, { polling: 20 });
}

/** Starts level 1 the same way every time, with a plane that nothing can slow down. */
function startSteadyFlight() {
  const FF = window.FF;
  window.show('title');
  window.startLevel(0);
  FF.setT(0);
  window.seedRandom(1);
  FF.launch(-150, 100);
  FF.hold(true);
  const p = FF.p();
  p.inv = 1e9;
  p.fuel = p.fuelMax = 1e6;
  return p;
}

test('the same flight twice ends in the same place', async ({ page }) => {
  const fly = () =>
    page.evaluate(() => {
      const FF = window.FF;
      window.startLevel(0);
      FF.setT(0);
      window.seedRandom(1);
      FF.launch(-150, 100);
      for (let i = 0; i < 600; i++) {
        if (FF.st() === 'fly') FF.hold(Math.floor(i / 40) % 2 === 0);
        FF.tick(1);
      }
      const p = FF.p();
      return { x: p.x, y: p.y, fuel: p.fuel, st: FF.st() };
    });
  await openGame(page);
  const first = await fly();
  await openGame(page); // a fresh load of the page
  const second = await fly();
  expect(first.x).toBeGreaterThan(2000);
  expect(second).toEqual(first);
});

test('a flight covers the same ground at 30 Hz, 120 Hz and in the balance bot', async ({ page }) => {
  await openGame(page);
  await takeOverFrames(page);
  const SECONDS = 5;
  const atRate = (hz) =>
    page.evaluate(
      ([start, hz, seconds]) => {
        window.frameAfter(1000); // settle the loop's clock; the stall this causes is dropped
        const p = new Function('return (' + start + ')()')();
        const x0 = p.x;
        window.frames(hz, seconds);
        return { dist: p.x - x0, vx: p.vx, st: window.FF.st() };
      },
      [startSteadyFlight.toString(), hz, SECONDS],
    );
  const slow = await atRate(30);
  const fast = await atRate(120);
  const bot = await page.evaluate(
    ([start, steps]) => {
      const p = new Function('return (' + start + ')()')();
      const x0 = p.x;
      window.FF.tick(steps);
      return { dist: p.x - x0, vx: p.vx, st: window.FF.st() };
    },
    [startSteadyFlight.toString(), SECONDS * 60],
  );
  expect(bot.st).toBe('fly');
  expect(slow.st).toBe('fly');
  expect(fast.st).toBe('fly');
  expect(bot.dist).toBeGreaterThan(1000);
  // "Within one step": the distance the plane covers in a single 1/60 s step.
  const oneStep = bot.vx * 1.01;
  expect(Math.abs(slow.dist - fast.dist)).toBeLessThanOrEqual(oneStep);
  expect(Math.abs(slow.dist - bot.dist)).toBeLessThanOrEqual(oneStep);
  expect(Math.abs(fast.dist - bot.dist)).toBeLessThanOrEqual(oneStep);
});

test('after a two-second stall the plane moves on by at most four steps', async ({ page }) => {
  await openGame(page);
  await takeOverFrames(page);
  const r = await page.evaluate((start) => {
    window.frameAfter(1000);
    const p = new Function('return (' + start + ')()')();
    window.frames(60, 1);
    const x0 = p.x,
      v0 = p.vx;
    window.frameAfter(2000);
    const afterStall = p.x - x0;
    // and it must not make the time up afterwards either
    const x1 = p.x;
    window.frameAfter(1000 / 60);
    return { afterStall, next: p.x - x1, vx: Math.max(v0, p.vx), st: window.FF.st() };
  }, startSteadyFlight.toString());
  expect(r.st).toBe('fly');
  expect(r.afterStall).toBeGreaterThan(0);
  expect(r.afterStall).toBeLessThanOrEqual(4 * r.vx * 1.01);
  expect(r.next).toBeLessThanOrEqual(2 * r.vx * 1.01);
});
