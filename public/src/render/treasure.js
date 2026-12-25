import { game } from '../core/state.js';
import { X } from '../core/view.js';

const GOLDS = ['#f8e0a8', '#f0c14a', '#e8a04a', '#f6d48a', '#e09040', '#ffe3b0', '#d9924a', '#f3c98a'];

export function hazCol() {
  return (
    [
      '#14b8a6',
      '#3b82f6',
      '#8b5cf6',
      '#3d5a80',
      '#06b6d4',
      '#a855f7',
      '#334155',
      '#2563eb',
      '#0e7490',
      '#7c3aed',
    ][game.cur | 0] || '#3b82f6'
  );
}

function goldWash(v) {
  let h = 0;
  for (let i = 0; i < v.length; i++) h = (h * 33 + v.charCodeAt(i)) >>> 0;
  return GOLDS[h % GOLDS.length];
}

export function hookInk() {
  if (!X || X.__v19) return;
  const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(X), 'fillStyle');
  if (!desc || !desc.set) return;
  Object.defineProperty(X, 'fillStyle', {
    configurable: true,
    get() {
      return desc.get.call(this);
    },
    set(v) {
      if (game.hazOn) v = hazCol();
      else if (game.goldOn && typeof v === 'string') v = goldWash(v);
      desc.set.call(this, v);
    },
  });
  X.__v19 = 1;
}

export function drawTreasure(g, x, y, s, shape) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#8a5a22';
  g.lineWidth = 2;
  const a = '#f6d27a',
    b = '#e39a45',
    c = '#fff1c8';
  if (shape === 'star') {
    g.fillStyle = a;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const th = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 6 : 14;
      i ? g.lineTo(Math.cos(th) * r, Math.sin(th) * r) : g.moveTo(Math.cos(th) * r, Math.sin(th) * r);
    }
    g.closePath();
    g.fill();
    g.stroke();
  } else if (shape === 'drop') {
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(0, -14);
    g.bezierCurveTo(12, -4, 10, 12, 0, 14);
    g.bezierCurveTo(-10, 12, -12, -4, 0, -14);
    g.fill();
    g.stroke();
    g.fillStyle = c;
    g.beginPath();
    g.arc(-3, -2, 3, 0, 7);
    g.fill();
  } else if (shape === 'leaf') {
    g.fillStyle = a;
    g.beginPath();
    g.ellipse(0, 0, 8, 16, 0.6, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-4, 8);
    g.lineTo(4, -8);
    g.stroke();
  } else if (shape === 'shell') {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 4, 12, Math.PI, 0);
    g.fill();
    g.stroke();
    g.fillStyle = b;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(0, 4, 3 + i * 2.2, Math.PI, 0);
      g.stroke();
    }
  } else if (shape === 'wheat') {
    g.strokeStyle = b;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 14);
    g.lineTo(0, -12);
    g.stroke();
    g.fillStyle = a;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.ellipse(i * 3, -2 + Math.abs(i), 3.2, 6, 0.5 * Math.sign(i || 1), 0, 7);
      g.fill();
      g.stroke();
    }
  } else if (shape === 'jar') {
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(-8, -4);
    g.lineTo(-6, 12);
    g.lineTo(6, 12);
    g.lineTo(8, -4);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = b;
    g.fillRect(-9, -8, 18, 5);
    g.strokeRect(-9, -8, 18, 5);
  } else if (shape === 'crown') {
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(-12, 8);
    g.lineTo(-12, -2);
    g.lineTo(-6, 4);
    g.lineTo(0, -10);
    g.lineTo(6, 4);
    g.lineTo(12, -2);
    g.lineTo(12, 8);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = b;
    g.beginPath();
    g.arc(0, -10, 2.2, 0, 7);
    g.fill();
  } else if (shape === 'fish') {
    g.fillStyle = a;
    g.beginPath();
    g.ellipse(-2, 0, 12, 7, 0, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(8, -6);
    g.lineTo(16, 0);
    g.lineTo(8, 6);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#5a3b16';
    g.beginPath();
    g.arc(-6, -1, 1.4, 0, 7);
    g.fill();
  } else if (shape === 'note') {
    g.fillStyle = b;
    g.beginPath();
    g.arc(-3, 6, 5, 0, 7);
    g.fill();
    g.stroke();
    g.fillRect(1, -10, 3, 16);
  } else if (shape === 'stone') {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(0, 2, 12, 8, 0.2, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = a;
    g.beginPath();
    g.ellipse(-3, 0, 4, 3, 0, 0, 7);
    g.fill();
  } else if (shape === 'lamp') {
    g.fillStyle = b;
    g.fillRect(-3, 2, 6, 10);
    g.strokeRect(-3, 2, 6, 10);
    g.fillStyle = a;
    g.beginPath();
    g.arc(0, -2, 7, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff6c8';
    g.beginPath();
    g.arc(0, -2, 3, 0, 7);
    g.fill();
  } else if (shape === 'heart') {
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(0, 8);
    g.bezierCurveTo(-14, 0, -8, -10, 0, -3);
    g.bezierCurveTo(8, -10, 14, 0, 0, 8);
    g.fill();
    g.stroke();
  } else if (shape === 'ring') {
    g.strokeStyle = a;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, 9, 0, 7);
    g.stroke();
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, -9, 3, 0, 7);
    g.fill();
    g.stroke();
  } else if (shape === 'dove') {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(0, 2, 8, 5, 0, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.ellipse(6, -2, 7, 3, -0.4, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(8, 1, 2.2, 0, 7);
    g.fill();
  } else if (shape === 'gift') {
    g.fillStyle = a;
    g.fillRect(-10, -6, 20, 16);
    g.strokeRect(-10, -6, 20, 16);
    g.fillStyle = b;
    g.fillRect(-2, -6, 4, 16);
    g.fillRect(-10, -1, 20, 4);
  } else {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 0, 10, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(-3, -3, 2.4, 0, 7);
    g.fill();
  }
  g.restore();
}

export const SHAPES = [
  'star',
  'drop',
  'leaf',
  'shell',
  'wheat',
  'jar',
  'crown',
  'fish',
  'note',
  'stone',
  'lamp',
  'heart',
  'ring',
  'dove',
  'gift',
  'pearl',
];
