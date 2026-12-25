import { LEVELS, panOf } from '../data/levels.js';
import { BOOK, EDEN_BONUS, EDEN_MAIN, NOAH_T } from '../data/collections.js';
import { PLANES } from '../data/planes.js';
// --- Art loading -----------------------------------------------------------------------
// Pictures are registered up front but fetched only when something first asks for them:
// `IMG.david` starts the download the first time it is read. Until a picture has arrived
// the drawing code falls back to plain colours, so nothing waits on the network.
//
//   IMG.name = loadArt(path)             register a picture (not fetched yet)
//   IMG.name                             the <img>, fetched on first use
//   wantArt(['a', 'b'])                  start fetching ahead of time
//   dropArt(['a', 'b'])                  free the memory; fetched again if used later

/** Registers a picture. */
export function loadArt(src) {
  return {
    lazyArt: true,
    src,
  };
}

// A picture counts as ready only once the browser has decoded it, so the first frame that
// draws it never stalls on decoding. `im.decoded` is false while that is under way and true
// once done; if decoding is refused (or the browser cannot say) it is cleared and `ready`
// falls back to asking whether the picture has loaded at all.
function trackDecode(im, then) {
  if (!im.decode) return;
  im.decoded = false;
  im.decode().then(
    () => {
      im.decoded = true;
      if (then) then(im);
    },
    () => {
      im.decoded = undefined;
    },
  );
}

/** Fetches a picture straight away (for small sprites that are always on screen).
 *  `then(im)` runs once it has been decoded and is safe to draw. */
function loadArtNow(src, then) {
  const im = new Image();
  im.decoding = 'async';
  im.src = src;
  trackDecode(im, then);
  return im;
}

const artWatchers = [];
/** `fn(name, im)` is called each time a picture asked for through IMG has been decoded,
 *  so drawing code can prepare what it needs before the picture is first drawn. */
export function onArtReady(fn) {
  artWatchers.push(fn);
}

// --- Colour grade -----------------------------------------------------------------------
// Backgrounds are drawn slightly richer than they were painted. Applying a canvas filter to
// a full-screen picture every frame is costly, so the graded copy is made once.
const GRADE = 'saturate(1.08) contrast(1.02)';
let gradeWorks;

/** A copy of the picture with the background colour grade applied. Browsers without canvas
 *  filters (Safari before 18) get the picture itself, as they always drew it ungraded. */
export function graded(im) {
  if (gradeWorks === undefined)
    gradeWorks = typeof document.createElement('canvas').getContext('2d').filter === 'string';
  if (!gradeWorks) return im;
  const c = document.createElement('canvas');
  c.width = im.naturalWidth || im.width;
  c.height = im.naturalHeight || im.height;
  const g = c.getContext('2d');
  g.filter = GRADE;
  g.drawImage(im, 0, 0);
  return c;
}

const registered = {}; // name -> { src } for everything that can be dropped and refetched

export const IMG = new Proxy(
  {},
  {
    get(store, name) {
      const v = store[name];
      if (v && v.lazyArt) {
        registered[name] = v;
        return (store[name] = loadArtNow(v.src, (im) => {
          for (const fn of artWatchers) fn(name, im);
        }));
      }
      return v;
    },
  },
);

/** Start fetching pictures before they are needed, to avoid a flash of plain colour. */
function wantArt(names) {
  for (const n of names) void IMG[n];
}
/** Let go of pictures that are not needed for now. They load again on next use. */
function dropArt(names) {
  for (const n of names) {
    const d = registered[n];
    if (d) IMG[n] = d;
  }
}
export function loadCoreArt() {
  Object.assign(IMG, {
    eden: loadArt('art/bg-eden.webp'),
    e1: loadArt('art/eden-1.webp'),
    e2: loadArt('art/eden-2.webp'),
    e3: loadArt('art/eden-3.webp'),
    e4: loadArt('art/eden-4.webp'),
    noah: loadArt('art/bg-noah.webp'),
    abraham: loadArt('art/bg-abraham.webp'),
    joseph: loadArt('art/bg-joseph.webp'),
    redsea: loadArt('art/bg-redsea.webp'),
    jericho: loadArt('art/bg-jericho.webp'),
    david: loadArt('art/bg-david.webp'),
    daniel: loadArt('art/bg-daniel.webp'),
    jonah: loadArt('art/bg-jonah.webp'),
    beth: loadArt('art/bg-bethlehem.webp'),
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
  trackDecode(im);
  return im;
}
/** True once a picture can be drawn without making the frame wait. */
export function ready(im) {
  if (!im) return false;
  if (im.decoded !== undefined) return im.decoded;
  return !!(im.complete && im.naturalWidth);
}

/** Names of the big paintings one level needs: its background, four scenes and finish gate. */
function levelArt(level) {
  const L = LEVELS[level];
  return [L.fall || L.key, ...L.scenes.map((sc) => sc.key), L.gate.art];
}
const MINI_GAME_BACKDROPS = ['valley', 'seabg', 'jwalls', 'jfall', 'den', 'under', 'bethbg', 'pit'];

/** Fetches a level's panorama strips, the pictures a flight scrolls past. Each strip keeps
 *  its picture (`im`) and, once decoded, the graded copy that is actually drawn (`pic`). */
export function wantPanorama(level) {
  for (const t of panOf(level))
    if (!t.im)
      t.im = loadArtNow(t.src, (im) => {
        if (t.im === im) t.pic = graded(im);
      });
}
function dropPanorama(level) {
  const strips = LEVELS[level].panStrips;
  if (strips) for (const t of strips) t.im = t.pic = null;
}

/** Called when a flight starts: fetch this level's paintings and free everyone else's. */
export function useLevelArt(level) {
  const keep = new Set(levelArt(level));
  const drop = [...MINI_GAME_BACKDROPS];
  LEVELS.forEach((_, i) => {
    if (i !== level) drop.push(...levelArt(i).filter((n) => !keep.has(n)));
  });
  dropArt(drop);
  wantArt(keep);
  LEVELS.forEach((L, i) => {
    if (i !== level) dropPanorama(i);
  });
  if (LEVELS[level].pan) wantPanorama(level);
}
