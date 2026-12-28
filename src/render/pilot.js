// The child in the cockpit: head and shoulders, seen from the side and facing the way the
// plane flies, in a flying cap with goggles and a scarf streaming behind. Drawn from a
// pilot's few facts (data/pilots.js), so every child is the same size in every plane.
import { PILOTS } from '../data/pilots.js';

const INK = '#4a2e16',
  CAP = '#8a5a2b',
  CAP_DARK = '#6b431d',
  CREAM = '#fffdf2';

/** The hair that shows behind and below the cap. The head is a circle of radius 1 at (0, 0). */
function hair(g, style, colour) {
  g.fillStyle = colour;
  g.beginPath();
  if (style === 'puff') {
    g.arc(-1.08, -0.42, 0.62, 0, 7);
  } else if (style === 'braid') {
    g.moveTo(-0.7, 0.1);
    g.quadraticCurveTo(-1.5, 0.3, -1.75, 1.25);
    g.quadraticCurveTo(-1.5, 1.45, -1.3, 1.2);
    g.quadraticCurveTo(-1.15, 0.6, -0.5, 0.55);
    g.closePath();
  } else if (style === 'long') {
    g.moveTo(-0.6, -0.2);
    g.quadraticCurveTo(-1.5, 0, -2.1, 0.75);
    g.quadraticCurveTo(-1.5, 0.95, -0.9, 0.9);
    g.quadraticCurveTo(-0.5, 0.7, -0.35, 0.4);
    g.closePath();
  } else if (style === 'curls') {
    for (const [x, y, r] of [
      [-0.95, 0.05, 0.34],
      [-1.05, 0.5, 0.32],
      [-0.75, 0.8, 0.3],
    ]) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 7);
    }
  } else {
    g.moveTo(-0.95, 0);
    g.quadraticCurveTo(-1.05, 0.6, -0.55, 0.8);
    g.lineTo(-0.4, 0.2);
    g.closePath();
  }
  g.fill();
  g.stroke();
}

/**
 * Draws pilot `p` on context `g` with the middle of the head at (x, y) and a head of
 * radius `r`. With `edge`, a cream rim goes round the head first, like the plane's own.
 */
export function drawPilot(g, p, x, y, r, edge) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (edge) {
    g.fillStyle = CREAM;
    g.beginPath();
    g.arc(0, -0.05, 1.3, 0, 7);
    g.fill();
  }
  g.strokeStyle = INK;
  g.lineWidth = 0.13;
  // The scarf's tail, streaming behind.
  g.fillStyle = p.scarf;
  g.beginPath();
  g.moveTo(-0.3, 0.85);
  g.quadraticCurveTo(-1.3, 0.7, -2.3, 1.15);
  g.quadraticCurveTo(-1.6, 1.25, -1.9, 1.6);
  g.quadraticCurveTo(-1, 1.3, -0.2, 1.3);
  g.closePath();
  g.fill();
  g.stroke();
  // Shoulders, in a flying jacket.
  g.fillStyle = '#b98248';
  g.beginPath();
  g.moveTo(-1.05, 2.4);
  g.quadraticCurveTo(-1.1, 1.05, 0, 1.0);
  g.quadraticCurveTo(1.0, 1.05, 1.15, 2.4);
  g.closePath();
  g.fill();
  g.stroke();
  hair(g, p.style, p.hair);
  // The head.
  g.fillStyle = p.skin;
  g.beginPath();
  g.arc(0, 0, 1, 0, 7);
  g.fill();
  g.stroke();
  // The scarf round the neck.
  g.fillStyle = p.scarf;
  g.beginPath();
  g.ellipse(0.05, 1.02, 0.78, 0.27, 0.05, 0, 7);
  g.fill();
  g.stroke();
  // The flying cap: over the top and the back of the head, with a flap over the ear.
  g.fillStyle = CAP;
  g.beginPath();
  g.arc(0, 0, 1.04, Math.PI * 0.98, Math.PI * 1.8);
  g.quadraticCurveTo(0.3, -0.52, -0.12, -0.42);
  g.quadraticCurveTo(-0.08, 0.2, -0.4, 0.42);
  g.quadraticCurveTo(-0.8, 0.4, -1.04, 0.06);
  g.closePath();
  g.fill();
  g.stroke();
  // Goggles, pushed up on the cap.
  g.fillStyle = CAP_DARK;
  g.beginPath();
  g.ellipse(0.3, -0.8, 0.34, 0.23, -0.3, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#bfe6ff';
  g.beginPath();
  g.ellipse(0.3, -0.8, 0.2, 0.12, -0.3, 0, 7);
  g.fill();
  // The face: an eye, a rosy cheek and a smile.
  g.fillStyle = INK;
  g.beginPath();
  g.arc(0.5, -0.08, 0.11, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(226,80,80,.35)';
  g.beginPath();
  g.arc(0.38, 0.3, 0.2, 0, 7);
  g.fill();
  g.lineWidth = 0.11;
  g.beginPath();
  g.arc(0.55, 0.28, 0.26, 0.25, 1.7);
  g.stroke();
  g.restore();
}

const portraits = new Map();

/** A small picture of pilot number `n`, as a data URL, for a button. Made once and kept. */
export function pilotPortrait(n) {
  if (portraits.has(n)) return portraits.get(n);
  const c = document.createElement('canvas');
  c.width = c.height = 120;
  drawPilot(c.getContext('2d'), PILOTS[n] || PILOTS[0], 64, 56, 38, false);
  const url = c.toDataURL();
  portraits.set(n, url);
  return url;
}
