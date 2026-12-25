import { BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { PLANES } from '../data/planes.js';

function bakeBg(img) {
  const w = img.width,
    h = img.height,
    full = document.createElement('canvas');
  full.width = w * 2;
  full.height = h;
  const g = full.getContext('2d');
  g.drawImage(img, 0, 0);
  g.save();
  g.translate(w * 2, 0);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0);
  g.restore();
  const gy = Math.round(h * 0.34),
    gh = h - gy,
    ground = document.createElement('canvas');
  ground.width = w * 2;
  ground.height = gh;
  const gg = ground.getContext('2d');
  gg.drawImage(full, 0, gy, w * 2, gh, 0, 0, w * 2, gh);
  gg.globalCompositeOperation = 'destination-in';
  const fade = gg.createLinearGradient(0, 0, 0, gh);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.22, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  gg.fillStyle = fade;
  gg.fillRect(0, 0, ground.width, gh);
  return {
    full,
    ground,
  };
}

export function loadArt(src, bake) {
  const im = new Image();
  if (bake)
    im.onload = () => {
      im.baked = bakeBg(im);
    };
  im.src = src;
  return im;
}

export let IMG;

export function loadCoreArt() {
  IMG = {
    eden: loadArt('art/bg-eden.webp', 1),
    e1: loadArt('art/eden-1.webp', 1),
    e2: loadArt('art/eden-2.webp', 1),
    e3: loadArt('art/eden-3.webp', 1),
    e4: loadArt('art/eden-4.webp', 1),
    noah: loadArt('art/bg-noah.webp', 1),
    abraham: loadArt('art/bg-abraham.webp', 1),
    joseph: loadArt('art/bg-joseph.webp', 1),
    redsea: loadArt('art/bg-redsea.webp', 1),
    jericho: loadArt('art/bg-jericho.webp', 1),
    david: loadArt('art/bg-david.webp', 1),
    daniel: loadArt('art/bg-daniel.webp', 1),
    jonah: loadArt('art/bg-jonah.webp', 1),
    beth: loadArt('art/bg-bethlehem.webp', 1),
    pit: loadArt('art/bg-pit.webp'),
    tree: loadArt('art/end-tree.webp'),
    ark: loadArt('art/end-ark.webp'),
    tent: loadArt('art/end-abraham.webp'),
    planes: PLANES.map((p) => (p.src ? loadArt(p.src) : null)),
    hazSnake: loadArt('art/haz-snake.webp'),
    hazStorm: loadArt('art/haz-storm.webp'),
    hazHeat: loadArt('art/haz-heat.webp'),
    hazJug: loadArt('art/haz-jug.webp'),
    hazBasket: loadArt('art/haz-basket.webp'),
    hazBird: loadArt('art/haz-bird.webp'),
    hazBucket: loadArt('art/haz-bucket.webp'),
    hazSand: loadArt('art/haz-sand.webp'),
    hazPebbles: loadArt('art/haz-pebbles.webp'),
    hazBee: loadArt('art/haz-bee.webp'),
    hazHawk: loadArt('art/haz-hawk.webp'),
    hazVine: loadArt('art/haz-vine.webp'),
    hazWave: loadArt('art/haz-wave.webp'),
    hazRock: loadArt('art/haz-rock.webp'),
    gateEden: loadArt('art/gate-eden.webp'),
    gateNoah: loadArt('art/gate-noah.webp'),
    gateAbraham: loadArt('art/gate-abraham.webp'),
    gateJoseph: loadArt('art/gate-joseph.webp'),
    gateSea: loadArt('art/gate-sea.webp'),
    gateJericho: loadArt('art/gate-jericho.webp'),
    gateDavid: loadArt('art/gate-david.webp'),
    gateDaniel: loadArt('art/gate-daniel.webp'),
    gateJonah: loadArt('art/gate-jonah.webp'),
    gateBeth: loadArt('art/gate-beth.webp'),
  };
  BOOK.forEach((a) => (IMG[a.id] = loadArt('art/animal-' + a.id + '.webp')));
  [...EDEN_MAIN, ...EDEN_BONUS, ...NOAH_T].forEach(
    (t) => (IMG[t.id] = loadArt('art/trophy-' + t.id + '.webp')),
  );
  IMG.star = icon((g) => {
    g.translate(64, 64);
    g.fillStyle = '#f0c14a';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 22 : 52;
      i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  });
  IMG.tent = icon((g) => {
    g.fillStyle = '#f3e2b0';
    g.beginPath();
    g.moveTo(64, 18);
    g.lineTo(112, 100);
    g.lineTo(16, 100);
    g.closePath();
    g.fill();
    g.fillStyle = '#e7b84a';
    g.fillRect(58, 48, 12, 52);
    g.strokeStyle = '#8a5a2a';
    g.lineWidth = 4;
    g.stroke();
  });
  IMG.lamb = icon((g) => {
    g.fillStyle = '#f7f4ee';
    g.beginPath();
    g.ellipse(58, 78, 36, 26, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(96, 62, 16, 0, 7);
    g.fill();
    g.fillStyle = '#5a3b16';
    g.beginPath();
    g.arc(102, 60, 2.5, 0, 7);
    g.fill();
  });
  IMG.staff = icon((g) => {
    g.strokeStyle = '#8a5a2a';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(48, 110);
    g.quadraticCurveTo(40, 40, 78, 28);
    g.stroke();
  });
}

function icon(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  draw(c.getContext('2d'));
  const im = new Image();
  im.src = c.toDataURL();
  return im;
}

export function ready(im) {
  return !!(im && im.complete && im.naturalWidth);
}
// Save data. A broken or unreadable save must never stop the game from starting:
// the bad text is kept under 'ff_corrupt' and the player starts fresh.
