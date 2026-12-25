import { LEVELS } from '../data/levels.js';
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

// --- Art loading -----------------------------------------------------------------------
// Pictures are registered up front but fetched only when something first asks for them:
// `IMG.david` starts the download the first time it is read. Until a picture has arrived
// the drawing code falls back to plain colours, so nothing waits on the network.
//
//   IMG.name = loadArt(path)             register a picture (not fetched yet)
//   IMG.name                             the <img>, fetched on first use
//   wantArt(['a', 'b'])                  start fetching ahead of time
//   dropArt(['a', 'b'])                  free the memory; fetched again if used later

/** Registers a picture. `bake` also prepares the mirrored copy used for scrolling backgrounds. */
export function loadArt(src, bake) {
  return { lazyArt: true, src, bake: !!bake };
}

/** Fetches a picture straight away (for small sprites that are always on screen). */
export function loadArtNow(src, bake) {
  const im = new Image();
  im.decoding = 'async';
  if (bake)
    im.onload = () => {
      im.baked = bakeBg(im);
    };
  im.src = src;
  return im;
}

const registered = {}; // name -> { src, bake } for everything that can be dropped and refetched

export const IMG = new Proxy(
  {},
  {
    get(store, name) {
      const v = store[name];
      if (v && v.lazyArt) {
        registered[name] = v;
        return (store[name] = loadArtNow(v.src, v.bake));
      }
      return v;
    },
  },
);

/** Start fetching pictures before they are needed, to avoid a flash of plain colour. */
export function wantArt(names) {
  for (const n of names) void IMG[n];
}

/** Let go of pictures that are not needed for now. They load again on next use. */
export function dropArt(names) {
  for (const n of names) {
    const d = registered[n];
    if (d) IMG[n] = d;
  }
}

export function loadCoreArt() {
  Object.assign(IMG, {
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
    planes: PLANES.map((p) => (p.src ? loadArtNow(p.src) : null)),
    hazSnake: loadArtNow('art/haz-snake.webp'),
    hazStorm: loadArtNow('art/haz-storm.webp'),
    hazHeat: loadArtNow('art/haz-heat.webp'),
    hazJug: loadArtNow('art/haz-jug.webp'),
    hazBasket: loadArtNow('art/haz-basket.webp'),
    hazBird: loadArtNow('art/haz-bird.webp'),
    hazBucket: loadArtNow('art/haz-bucket.webp'),
    hazSand: loadArtNow('art/haz-sand.webp'),
    hazPebbles: loadArtNow('art/haz-pebbles.webp'),
    hazBee: loadArtNow('art/haz-bee.webp'),
    hazHawk: loadArtNow('art/haz-hawk.webp'),
    hazVine: loadArtNow('art/haz-vine.webp'),
    hazWave: loadArtNow('art/haz-wave.webp'),
    hazRock: loadArtNow('art/haz-rock.webp'),
  });
  for (const L of LEVELS) IMG[L.gate.art] = loadArt('art/' + L.gate.art + '.webp');
  BOOK.forEach((a) => (IMG[a.id] = loadArtNow('art/animal-' + a.id + '.webp')));
  [...EDEN_MAIN, ...EDEN_BONUS, ...NOAH_T].forEach(
    (t) => (IMG[t.id] = loadArtNow('art/trophy-' + t.id + '.webp')),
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

/** Names of the big paintings one level needs: its background, four scenes and finish gate. */
export function levelArt(level) {
  const L = LEVELS[level];
  return [L.fall || L.key, ...L.scenes.map((sc) => sc.key), L.gate.art];
}

const MINI_GAME_BACKDROPS = ['valley', 'seabg', 'jwalls', 'jfall', 'den', 'under', 'bethbg', 'pit'];

/** Called when a flight starts: fetch this level's paintings and free everyone else's. */
export function useLevelArt(level) {
  const keep = new Set(levelArt(level));
  const drop = [...MINI_GAME_BACKDROPS];
  LEVELS.forEach((_, i) => {
    if (i !== level) drop.push(...levelArt(i).filter((n) => !keep.has(n)));
  });
  dropArt(drop);
  wantArt(keep);
}
