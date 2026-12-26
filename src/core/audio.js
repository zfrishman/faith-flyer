import { G } from './save.js';

let AC;

export function ac() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}

export function tone(f, d, type, v, slide, delay) {
  if (G.muted) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + (delay || 0),
    o = a.createOscillator(),
    g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t0 + d);
  g.gain.setValueAtTime(v || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + d + 0.02);
}

export const SFX = {
  launch() {
    tone(720, 0.05, 'triangle', 0.18, 260);
    tone(240, 0.14, 'sine', 0.14, 90, 0.04);
    tone(130, 0.09, 'triangle', 0.06, 70, 0.1);
  },
  twang() {
    tone(680, 0.06, 'triangle', 0.18, 210);
    tone(190, 0.16, 'sine', 0.12, 70, 0.03);
  },
  whoosh() {
    tone(380, 0.12, 'sine', 0.08, 760);
  },
  coin() {
    tone(880, 0.07, 'triangle', 0.12);
    tone(1320, 0.1, 'triangle', 0.08, 0, 0.06);
  },
  fuel() {
    tone(420, 0.08, 'triangle', 0.1);
    tone(640, 0.12, 'sine', 0.08, 0, 0.05);
  },
  // Two soft falling notes for low fuel, three for nearly empty: a nudge, not an alarm.
  lowFuel(level) {
    for (let i = 0; i <= level; i++) tone(520 - i * 70, 0.12, 'triangle', 0.09, 0, i * 0.16);
  },
  pair() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.1, 0, i * 0.07));
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 0, i * 0.1));
  },
  heal() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'sine', 0.08, 0, i * 0.06));
  },
  bump() {
    tone(180, 0.18, 'sine', 0.1, 90);
  },
  tap() {
    tone(360, 0.08, 'sine', 0.04, 250);
  },
  // Getting hit. Pitched high enough to be heard on a tablet's small speaker.
  hit() {
    tone(520, 0.16, 'triangle', 0.16, 150);
    tone(300, 0.07, 'square', 0.05, 120);
  },
  // Landing after an ordinary flight.
  land() {
    tone(440, 0.1, 'sine', 0.08);
    tone(330, 0.16, 'sine', 0.07, 0, 0.09);
  },
  // Landing after a new best distance.
  best() {
    [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, 0, i * 0.09));
    tone(1319, 0.4, 'sine', 0.05, 0, 0.4);
  },
  click() {
    tone(600, 0.04, 'square', 0.05);
  },
  shutter() {
    tone(160, 0.04, 'square', 0.06);
  },
  thunk() {
    tone(210, 0.07, 'sine', 0.08, 90);
    tone(110, 0.12, 'triangle', 0.045, 55, 0.03);
  },
  pop() {
    tone(620, 0.06, 'sine', 0.08);
    tone(880, 0.08, 'triangle', 0.05, 0, 0.04);
  },
  chime() {
    tone(660, 0.11, 'sine', 0.08);
    tone(990, 0.14, 'sine', 0.06, 0, 0.09);
  },
  rare() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'sine', 0.055, 0, i * 0.085));
  },
  fanfare() {
    [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.2, 'triangle', 0.05, 0, i * 0.11));
    tone(1047, 0.45, 'sine', 0.035, 0, 0.78);
  },
};
