import { CHEST_SVG, TOOL_SVG } from '../ui/svg.js';

export function paintIco() {
  document.querySelectorAll('[data-ico="tool"]').forEach((el) => {
    if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', TOOL_SVG);
  });
  document.querySelectorAll('[data-ico="chest"]').forEach((el) => {
    if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', CHEST_SVG);
  });
  // The Collection button in the pause menu: the chest goes in its picture slot, beside the word.
  const slot = document.querySelector('#chest i');
  if (slot && !slot.querySelector('svg')) slot.innerHTML = CHEST_SVG;
}

function ink(g) {
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#4a3018';
  g.lineWidth = 2;
}

export function drawFig(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#7a3058';
  g.beginPath();
  g.ellipse(0, 3, 10, 14, 0, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#d27aaa';
  g.beginPath();
  g.ellipse(-3, -1, 4, 7, -0.35, 0, 7);
  g.fill();
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(1, -14, 6, 3, 0.2, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}

export function drawGrapes(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  [
    [0, -2],
    [-7, 4],
    [7, 4],
    [-3, 11],
    [4, 11],
    [0, 17],
  ].forEach(([dx, dy], i) => {
    g.fillStyle = i % 2 ? '#6a3488' : '#8a50aa';
    g.beginPath();
    g.arc(dx, dy, 5.2, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.beginPath();
    g.arc(dx - 1.4, dy - 1.4, 1.5, 0, 7);
    g.fill();
  });
  g.strokeStyle = '#2f6b32';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -8);
  g.quadraticCurveTo(8, -16, 14, -8);
  g.stroke();
  g.restore();
}

export function drawOrange(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#f08a20';
  g.beginPath();
  g.arc(0, 2, 12, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#ffd090';
  g.beginPath();
  g.ellipse(-4, -2, 4, 6, -0.4, 0, 7);
  g.fill();
  g.strokeStyle = '#c46a10';
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(0, 12);
  g.moveTo(-8, 2);
  g.lineTo(8, 2);
  g.stroke();
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(2, -13, 5, 3, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#2f6b32';
  g.stroke();
  g.restore();
}

export function drawBlue(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  [
    [-7, 2],
    [6, 3],
    [0, 9],
    [-1, -6],
    [6, -5],
  ].forEach(([dx, dy], i) => {
    g.fillStyle = i % 2 ? '#3a6ad4' : '#2a4ea8';
    g.beginPath();
    g.arc(dx, dy, 5.4, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)';
    g.beginPath();
    g.arc(dx - 1.4, dy - 1.5, 1.5, 0, 7);
    g.fill();
  });
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(0, -12, 7, 3, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#2f6b32';
  g.stroke();
  g.restore();
}

export function drawStraw(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#e4453a';
  g.beginPath();
  g.moveTo(0, -8);
  g.bezierCurveTo(14, -8, 14, 10, 0, 16);
  g.bezierCurveTo(-14, 10, -14, -8, 0, -8);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff3b0';
  [
    [-4, -2],
    [3, -1],
    [-1, 5],
    [4, 6],
    [-5, 6],
  ].forEach(([dx, dy]) => {
    g.beginPath();
    g.ellipse(dx, dy, 1.1, 1.6, 0.4, 0, 7);
    g.fill();
  });
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.moveTo(-6, -8);
  g.lineTo(0, -15);
  g.lineTo(6, -8);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

export function drawLeaf(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#5cb85c';
  g.beginPath();
  g.ellipse(0, 0, 8, 16, 0.5, 0, 7);
  g.fill();
  g.stroke();
  g.strokeStyle = '#2f6b32';
  g.beginPath();
  g.moveTo(-4, 8);
  g.lineTo(5, -8);
  g.moveTo(-1, 2);
  g.lineTo(4, 0);
  g.moveTo(0, -2);
  g.lineTo(-4, -4);
  g.stroke();
  g.restore();
}

export function drawPom(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#c43848';
  g.beginPath();
  g.arc(0, 3, 12, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#e86878';
  g.beginPath();
  g.ellipse(-4, -1, 4, 6, -0.3, 0, 7);
  g.fill();
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.moveTo(-5, -8);
  g.lineTo(0, -16);
  g.lineTo(5, -8);
  g.lineTo(0, -6);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

export function drawPear(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#d4d64a';
  g.beginPath();
  g.ellipse(0, 6, 9, 10, 0, 0, 7);
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(0, -6, 6, 7, 0, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#eef0a0';
  g.beginPath();
  g.ellipse(-3, -2, 3, 5, -0.3, 0, 7);
  g.fill();
  g.strokeStyle = '#2f6b32';
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(3, -14, 5, 3, 0.4, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}

export function drawCherries(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.strokeStyle = '#2f6b32';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-5, 2);
  g.quadraticCurveTo(-2, -14, 6, -16);
  g.moveTo(6, 4);
  g.quadraticCurveTo(4, -12, 6, -16);
  g.stroke();
  g.fillStyle = '#d42838';
  g.beginPath();
  g.arc(-6, 6, 7, 0, 7);
  g.fill();
  g.strokeStyle = '#4a3018';
  g.stroke();
  g.beginPath();
  g.arc(7, 7, 7, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#ff98a0';
  g.beginPath();
  g.arc(-8, 4, 2, 0, 7);
  g.arc(5, 5, 2, 0, 7);
  g.fill();
  g.restore();
}

export function drawDates(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.strokeStyle = '#8a5a2a';
  g.beginPath();
  g.moveTo(-8, -8);
  g.lineTo(8, -2);
  g.stroke();
  [
    [-8, 2],
    [0, 6],
    [8, 1],
  ].forEach(([dx, dy], i) => {
    g.fillStyle = i === 1 ? '#a86830' : '#8a4e22';
    g.beginPath();
    g.ellipse(dx, dy, 5, 8, 0.3, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#e0b070';
    g.beginPath();
    g.ellipse(dx - 1, dy - 2, 2, 3, -0.2, 0, 7);
    g.fill();
  });
  g.restore();
}

export function drawPlum(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#7a3a8a';
  g.beginPath();
  g.arc(0, 2, 12, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#b070c0';
  g.beginPath();
  g.ellipse(-4, -2, 4, 6, -0.4, 0, 7);
  g.fill();
  g.strokeStyle = '#4a2060';
  g.beginPath();
  g.moveTo(0, -8);
  g.quadraticCurveTo(2, 2, 0, 12);
  g.stroke();
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(2, -13, 5, 3, 0.3, 0, 7);
  g.fill();
  g.strokeStyle = '#2f6b32';
  g.stroke();
  g.restore();
}

export function drawBlossom(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#f4a0c0';
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    g.beginPath();
    g.ellipse(Math.cos(a) * 7, Math.sin(a) * 7, 5, 8, a, 0, 7);
    g.fill();
    g.stroke();
  }
  g.fillStyle = '#f0c14a';
  g.beginPath();
  g.arc(0, 0, 4, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}

export function drawPeach(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  const grd = g.createRadialGradient(-3, -3, 2, 0, 2, 14);
  grd.addColorStop(0, '#ffe98a');
  grd.addColorStop(1, '#e8a030');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(0, 3, 13, 0, 7);
  g.fill();
  g.stroke();
  g.strokeStyle = '#c4843a';
  g.beginPath();
  g.moveTo(0, -8);
  g.quadraticCurveTo(3, 2, 0, 14);
  g.stroke();
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(3, -13, 6, 3, 0.4, 0, 7);
  g.fill();
  g.strokeStyle = '#2f6b32';
  g.stroke();
  g.restore();
}

export function drawStarfruit(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.fillStyle = '#f0d040';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      r = i % 2 ? 6 : 14;
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#fff3a0';
  g.beginPath();
  g.arc(-2, -2, 3, 0, 7);
  g.fill();
  g.fillStyle = '#3aaa4a';
  g.beginPath();
  g.ellipse(0, -15, 4, 2.4, 0, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}

export function drawFeather(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.rotate(-0.6);
  ink(g);
  g.fillStyle = '#1f8a6a';
  g.beginPath();
  g.ellipse(0, 2, 7, 18, 0, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#2f7ec4';
  g.beginPath();
  g.arc(0, -2, 6.5, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#7ec8ea';
  g.beginPath();
  g.arc(0, -2, 4, 0, 7);
  g.fill();
  g.fillStyle = '#f0c14a';
  g.beginPath();
  g.arc(0, -2, 2.2, 0, 7);
  g.fill();
  g.fillStyle = '#5a3b16';
  g.beginPath();
  g.arc(0, -2, 1, 0, 7);
  g.fill();
  g.strokeStyle = '#2a5a40';
  g.beginPath();
  g.moveTo(0, 18);
  g.lineTo(0, 26);
  g.stroke();
  g.restore();
}

export function drawButterfly(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  const cols = ['#e24b40', '#f0c14a', '#3aaa4a', '#2f7ec4'];
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sy], i) => {
    g.fillStyle = cols[i];
    g.beginPath();
    g.ellipse(sx * 9, sy * 7, 8, 6, sx * sy * 0.4, 0, 7);
    g.fill();
    g.stroke();
  });
  g.strokeStyle = '#5a3b16';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -8);
  g.lineTo(0, 10);
  g.stroke();
  g.beginPath();
  g.moveTo(0, -6);
  g.quadraticCurveTo(-6, -12, -4, -4);
  g.moveTo(0, -6);
  g.quadraticCurveTo(6, -12, 4, -4);
  g.stroke();
  g.restore();
}

export function drawLifeLeaf(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  const grd = g.createRadialGradient(0, 0, 2, 0, 0, 20);
  grd.addColorStop(0, 'rgba(255,240,170,.95)');
  grd.addColorStop(1, 'rgba(255,200,60,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(0, 0, 20, 0, 7);
  g.fill();
  g.fillStyle = '#f0c14a';
  g.beginPath();
  g.moveTo(0, -14);
  g.quadraticCurveTo(14, 0, 0, 16);
  g.quadraticCurveTo(-14, 0, 0, -14);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff6c0';
  g.beginPath();
  g.ellipse(-3, -2, 3, 7, -0.5, 0, 7);
  g.fill();
  g.strokeStyle = '#a88420';
  g.beginPath();
  g.moveTo(0, 14);
  g.lineTo(0, 22);
  g.moveTo(-2, 2);
  g.lineTo(5, 6);
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(-7, -8, 1.5, 0, 7);
  g.arc(8, -3, 1.3, 0, 7);
  g.fill();
  g.restore();
}

export function drawPearl(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  ink(g);
  g.strokeStyle = '#7eb6d8';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(0, 12, 14, 4, 0, 0, 7);
  g.stroke();
  const grd = g.createRadialGradient(-4, -4, 2, 0, 0, 12);
  grd.addColorStop(0, '#fff');
  grd.addColorStop(0.5, '#d7f2ff');
  grd.addColorStop(1, '#6aa4c4');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(0, 0, 11, 0, 7);
  g.fill();
  g.strokeStyle = '#4a7090';
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(-3, -3, 2.4, 0, 7);
  g.fill();
  g.fillStyle = '#ffe98a';
  g.beginPath();
  g.arc(8, -8, 1.6, 0, 7);
  g.fill();
  g.restore();
}
