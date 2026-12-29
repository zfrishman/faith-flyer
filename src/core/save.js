import { LAST_LEVEL, LEVELS, chapterKey, chaptersOf, tierNeeded } from '../data/levels.js';
import { PLANES, SHOP_LAST, TRACKS, capOf, giftPlanes, tierOf } from '../data/planes.js';
import { DIFFICULTIES, difficultyOf } from '../data/difficulty.js';

// Save data. Progress is one piece of text under 'ff' in this browser's storage for this web
// address; nothing is sent anywhere. A broken or unreadable save must never stop the game
// from starting, and must never cost a child their progress:
//   - Two backups are kept ('ff_bak1' the newest, 'ff_bak2' the one before), each a copy of
//     the save as it was when the game was opened, taken at most once a day and before this
//     version of the game has changed anything in it.
//   - If the save is missing or cannot be read, the newest readable backup is used.
//   - Text that cannot be read is kept under 'ff_corrupt', never thrown away.
const BACKUPS = ['ff_bak1', 'ff_bak2'];

function parseSave(raw) {
  if (!raw) return null;
  try {
    const g = JSON.parse(raw);
    if (g && typeof g === 'object' && !Array.isArray(g)) return g;
  } catch (e) {}
  return null;
}

/** True if a save holds anything worth keeping: a story opened, blessings, an upgrade or a flight. */
function hasProgress(g) {
  return !!(
    g &&
    (g.open > 0 ||
      g.b > 0 ||
      g.best > 0 ||
      g.owned > 0 ||
      (g.up && Object.values(g.up).some((n) => n > 0)) ||
      (Array.isArray(g.lb) && g.lb.some((n) => n > 0)))
  );
}

/** Copies a good save into the backups, once a day. A save with nothing in it is never copied. */
function keepBackup(raw, g) {
  if (!hasProgress(g)) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('ff_bak_day') === today) return;
    const last = localStorage.getItem(BACKUPS[0]);
    if (last) localStorage.setItem(BACKUPS[1], last);
    localStorage.setItem(BACKUPS[0], raw);
    localStorage.setItem('ff_bak_day', today);
  } catch (e) {}
}

/** How the save was found when the game opened: 'ok', 'new' (nothing saved) or 'restored' (from a backup). */
export let saveState = 'new';

function loadSave() {
  let raw;
  try {
    raw = localStorage.getItem('ff');
  } catch (e) {
    return {};
  }
  const g = parseSave(raw);
  if (g) {
    saveState = 'ok';
    keepBackup(raw, g);
    return g;
  }
  try {
    if (raw) localStorage.setItem('ff_corrupt', raw);
    for (const key of BACKUPS) {
      const b = parseSave(localStorage.getItem(key));
      if (hasProgress(b)) {
        saveState = 'restored';
        return b;
      }
    }
  } catch (e) {}
  saveState = 'new';
  return {};
}
export let G;
export function loadSavedGame() {
  G = loadSave();
  (function migrate() {
    if (!G.up) G.up = {};
    // The Workshop was rebuilt (tiers of planes, parts with four levels, new prices): a save
    // from before it starts the Workshop again with the Glider and no blessings. Stories
    // opened, stars and everything found are kept.
    if (G.eco !== 2) {
      G.eco = 2;
      G.b = 0;
      G.up = {};
      G.owned = 0;
      G.fly = 0;
      G.plane = 0;
    }
    delete G.up.launch;
    for (const k of TRACKS.map((t) => t.k))
      G.up[k] = Math.max(0, Math.min(capOf(k), Math.round(G.up[k]) || 0));
    if (G.b == null) G.b = 0;
    if (G.best == null) G.best = 0;
    if (G.plane == null) G.plane = 0;
    if (G.muted == null) G.muted = false;
    if (G.hint == null) G.hint = false;
    if (G.fuelTip == null) G.fuelTip = false;
    if (G.holdTip == null) G.holdTip = false;
    if (G.owned == null) G.owned = G.plane | 0;
    G.owned = Math.max(0, Math.min(PLANES.length - 1, G.owned | 0));
    // Story planes were once the last ones in the shop. They are now prizes for stars; a
    // save that had bought some keeps them as gifts.
    if (!Array.isArray(G.gift)) G.gift = [];
    for (let i = SHOP_LAST + 1; i <= G.owned; i++) if (!G.gift.includes(i)) G.gift.push(i);
    G.owned = Math.min(SHOP_LAST, G.owned);
    G.gift = G.gift.filter((i) => i > SHOP_LAST && i < PLANES.length);
    if (G.fly == null) G.fly = G.owned;
    G.fly = G.fly | 0;
    if (!ownsPlane(G.fly)) G.fly = G.owned;
    G.plane = G.fly;
    if (!G.tips) G.tips = {};
    for (const k of ['snake', 'bolt', 'heat', 'heal']) if (G.tips[k] == null) G.tips[k] = false;
    if (!G.found)
      G.found = {
        a: [],
        t: [],
      };
    if (!Array.isArray(G.found.a)) G.found.a = [];
    if (!Array.isArray(G.found.t)) G.found.t = [];
    if (!Array.isArray(G.stories)) G.stories = [];
    if (!Array.isArray(G.milestones)) G.milestones = [];
    if (G.open == null) G.open = 0;
    G.open = Math.max(0, Math.min(LAST_LEVEL, G.open | 0));
    if (!Array.isArray(G.lb) || G.lb.length < LEVELS.length) {
      const o = Array.isArray(G.lb) ? G.lb : [];
      G.lb = Array.from(
        {
          length: LEVELS.length,
        },
        (_, i) => o[i] || 0,
      );
      if (!o.length && G.best) G.lb[0] = G.best;
    }
    if (!G.col) G.col = {};
    LEVELS.map((L) => L.key).forEach((k) => {
      if (G.col[k] == null) G.col[k] = 0;
    });
    if (!G.ms)
      G.ms = {
        match: 0,
        wave: 0,
        darts: 0,
        pit: 0,
      };
    if (G.ms.pit == null) G.ms.pit = 0;
    if (!G.fruit) G.fruit = {};
    ['fig', 'grapes', 'pom', 'orange', 'berry'].forEach((k) => {
      if (G.fruit[k] == null) G.fruit[k] = 0;
    });
    if (!G.items) G.items = {};
    if (!G.items.eden) G.items.eden = {};
    const fmap = {
      fig: 'fig',
      grapes: 'grapes',
      pom: 'pom',
      orange: 'orange',
      berry: 'blue',
    };
    if (G.fruit)
      for (const k in fmap)
        if (G.fruit[k] > 0) G.items.eden[fmap[k]] = (G.items.eden[fmap[k]] || 0) + G.fruit[k];
    if (G.grabTip == null) G.grabTip = false;
    if (!G.stars) G.stars = {};
    if (!G.wild || typeof G.wild !== 'object')
      G.wild = {
        best: 0,
        done: 0,
      };
    if (G.wild.best == null) G.wild.best = 0;
    if (G.wild.done == null) G.wild.done = 0;
    if (!G.wild3 || typeof G.wild3 !== 'object') G.wild3 = {};
    ['noah', 'abr', 'joseph', 'redsea'].forEach((k) => {
      if (!G.wild3[k] || typeof G.wild3[k] !== 'object')
        G.wild3[k] = {
          best: 0,
          done: 0,
        };
      if (G.wild3[k].best == null) G.wild3[k].best = 0;
      if (G.wild3[k].done == null) G.wild3[k].done = 0;
    });
    if (G.wildPlane == null) G.wildPlane = G.fly | 0;
    if (!ownsPlane(G.wildPlane | 0)) G.wildPlane = G.owned | 0;
    G.diff = difficultyOf(G.diff).id;
    // There were once three levels. Gentle is gone: what was won on it counts as Steady.
    if (G.won && typeof G.won === 'object') for (const k in G.won) if (G.won[k] === 1) G.won[k] = 2;
    if (G.rate && typeof G.rate === 'object')
      for (const k in G.rate)
        if (G.rate[k] && G.rate[k].gentle) {
          G.rate[k].steady = (G.rate[k].steady || 0) | G.rate[k].gentle;
          delete G.rate[k].gentle;
        }
    // The hardest level each story has been finished on. A save from before there were
    // levels played what is now Steady, so its finished stories count as Steady.
    if (!G.won || typeof G.won !== 'object' || Array.isArray(G.won)) {
      G.won = {};
      const steady = difficultyOf().medal;
      LEVELS.forEach((L, i) => {
        if (i < G.open || G.stories.includes(L.key)) G.won[L.key] = steady;
      });
    }
    // Stars: for each story and difficulty, which of the three have been earned (see STAR).
    // A save from before there were stars has its finishes: each is the first star.
    if (!G.rate || typeof G.rate !== 'object' || Array.isArray(G.rate)) {
      G.rate = {};
      for (const key in G.won) {
        const d = DIFFICULTIES.find((x) => x.medal === G.won[key]);
        if (d) G.rate[key] = { [d.id]: STAR.gate };
      }
    }
    // The most blessings one flight to the gate has earned, per story.
    if (!G.hi || typeof G.hi !== 'object' || Array.isArray(G.hi)) G.hi = {};
    grantStarPlanes();
  })();
  save();
}

/** True if the player has plane `i`: bought in the Workshop, or won with stars. */
export function ownsPlane(i) {
  return i >= 0 && (i <= Math.min(SHOP_LAST, G.owned | 0) || (G.gift || []).includes(i));
}

/** True if the best plane bought is strong enough for story `i`. */
export const planeFits = (i) => tierOf(G.owned | 0) >= tierNeeded(i);

/** The plane whose numbers plane `i` flies with. A story plane flies like the best plane bought. */
export const fliesLike = (i) => (i > SHOP_LAST ? Math.min(SHOP_LAST, G.owned | 0) : i | 0);

// ---- stars ----

/**
 * The three stars of a story, as bits: reach the gate, gather the blessings, carry the star
 * home. `full` is not a star: it is the sticker for a finished flight that gathered every
 * blessing in the story, kept with the stars and never counted among them.
 */
export const STAR = { gate: 1, bless: 2, carry: 4, full: 8 };
/** The share of a story's blessings that earns the second star. */
export const BLESS_SHARE = 0.6;
/** How many stars, over every story, win the Chariot of Fire. */
export const CHARIOT_STARS = 20;

const countBits = (b) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1);

/** Which stars chapter `ch` of story `levelIndex` has on difficulty `diffId` (the chosen one if not given), as bits. */
export function starBits(levelIndex, diffId = G.diff, ch = 0) {
  if (!LEVELS[levelIndex]) return 0;
  const r = G.rate[chapterKey(levelIndex, ch)];
  return (r && r[diffId]) || 0;
}

/** How many of the three stars chapter `ch` of story `levelIndex` has on difficulty `diffId`. */
export const starCount = (levelIndex, diffId, ch = 0) => countBits(starBits(levelIndex, diffId, ch));

const chapters = (levelIndex) => Array.from({ length: chaptersOf(levelIndex) }, (_, c) => c);

/** The most stars chapter `ch` of story `levelIndex` has on any one difficulty. */
export const chapterStars = (levelIndex, ch = 0) =>
  Math.max(...DIFFICULTIES.map((d) => starCount(levelIndex, d.id, ch)));

/** The stars of story `levelIndex`: each chapter at its best difficulty, added up (three a chapter). */
export const bestStars = (levelIndex) =>
  chapters(levelIndex).reduce((n, c) => n + chapterStars(levelIndex, c), 0);

/** The most stars story `levelIndex` can have. */
export const maxStars = (levelIndex) => chaptersOf(levelIndex) * 3;

/**
 * True once everything in story `levelIndex` is won: in every chapter the three stars and
 * the sticker, each on either level of difficulty. This is what wins the story's plane.
 */
export const storyComplete = (levelIndex) =>
  chapters(levelIndex).every(
    (c) => DIFFICULTIES.reduce((b, d) => b | starBits(levelIndex, d.id, c), 0) === 15,
  );

// ---- chapters ----

/** The last chapter of story `levelIndex` the player may fly (0 for the first). */
export function openChapter(levelIndex) {
  if (levelIndex < (G.open | 0)) return chaptersOf(levelIndex) - 1;
  if (levelIndex > (G.open | 0)) return -1;
  return Math.min(chaptersOf(levelIndex) - 1, (G.chap && G.chap[LEVELS[levelIndex].key]) | 0);
}

/** Opens chapter `ch` of story `levelIndex`. Returns true if it was closed until now. */
export function unlockChapter(levelIndex, ch) {
  const key = LEVELS[levelIndex].key;
  if (!G.chap) G.chap = {};
  if ((G.chap[key] | 0) >= ch) return false;
  G.chap[key] = ch;
  return true;
}

/** True once chapter `ch` of story `levelIndex` has been flown to its gate. */
export const chapterDone = (levelIndex, ch = 0) =>
  DIFFICULTIES.some((d) => starBits(levelIndex, d.id, ch) & STAR.gate);

/** The farthest any flight of chapter `ch` of story `levelIndex` has gone, in metres. */
export const bestDistance = (levelIndex, ch = 0) =>
  ch > 0 ? (G.far && G.far[chapterKey(levelIndex, ch)]) || 0 : G.lb[levelIndex] || 0;

/** Notes how far a flight of chapter `ch` went. Returns true if it is the farthest yet. */
export function recordDistance(levelIndex, ch, m) {
  if (m <= bestDistance(levelIndex, ch)) return false;
  if (ch > 0) {
    if (!G.far) G.far = {};
    G.far[chapterKey(levelIndex, ch)] = m;
  } else G.lb[levelIndex] = m;
  return true;
}

/** Every star the player has: each chapter of each story at its best difficulty. */
export const totalStars = () => LEVELS.reduce((n, _, i) => n + bestStars(i), 0);

/**
 * Adds the stars a flight earned (`bits`) to chapter `ch` of story `levelIndex` on difficulty
 * `diffId`. Stars are never taken away. Returns the planes newly won, as indexes into PLANES.
 */
export function recordStars(levelIndex, diffId, bits, ch = 0) {
  const key = chapterKey(levelIndex, ch);
  if (!G.rate[key]) G.rate[key] = {};
  G.rate[key][diffId] = (G.rate[key][diffId] || 0) | bits;
  return grantStarPlanes();
}

/** Gives every story plane whose stars are in. Returns the ones given just now. */
function grantStarPlanes() {
  const won = [];
  for (const g of giftPlanes()) {
    if (G.gift.includes(g.i)) continue;
    const li = LEVELS.findIndex((L) => L.key === g.story);
    const ok = g.story ? li >= 0 && storyComplete(li) : totalStars() >= CHARIOT_STARS;
    if (ok) {
      G.gift.push(g.i);
      won.push(g.i);
    }
  }
  return won;
}

/** Notes a flight's score for chapter `ch` of story `levelIndex`. Returns true if it is a new best. */
export function recordScore(levelIndex, score, ch = 0) {
  const key = chapterKey(levelIndex, ch);
  if (score <= (G.hi[key] || 0)) return false;
  G.hi[key] = score;
  return true;
}

/** The best score chapter `ch` of story `levelIndex` has been finished with, or 0. */
export const bestScore = (levelIndex, ch = 0) => G.hi[chapterKey(levelIndex, ch)] || 0;
/** Writes the save. Saving can fail (storage full, private browsing); the game then keeps running from memory. */
export const save = () => {
  try {
    localStorage.setItem('ff', JSON.stringify(G));
    return true;
  } catch (e) {
    return false;
  }
};

/** The record (data/difficulty.js) for the level the player has chosen. A flight in progress keeps the one it started on. */
export const chosenDifficulty = () => difficultyOf(G.diff);

/** Chooses a difficulty by id and saves it. Returns the record now chosen; an unknown id changes nothing. */
export function setDifficulty(id) {
  if (DIFFICULTIES.some((d) => d.id === id) && G.diff !== id) {
    G.diff = id;
    save();
  }
  return chosenDifficulty();
}

/** Notes that story `levelIndex` was finished on a level worth `medal`. A better medal is never lowered. */
export function recordWin(levelIndex, medal) {
  const key = LEVELS[levelIndex].key;
  if (medal > (G.won[key] || 0)) G.won[key] = medal;
}

/** The best medal story `levelIndex` has been finished with: 0 none, 2 gold (Steady), 3 blazing gold (Brave). */
export function bestMedal(levelIndex) {
  const L = LEVELS[levelIndex];
  return (L && G.won[L.key]) || 0;
}

// ---- save codes ----
// A save code is the whole save as text a grown-up can keep: "FF1." then a letter for how it
// is packed (z squeezed, j plain), the save itself, and a check so that a code with a piece
// missing is refused instead of half-restored.

const b64 = (bytes) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (text) => {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
/** A short check of a piece of text (FNV-1a), as letters and digits. */
function checkOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
async function pipe(bytes, stream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** The save on this device as a save code. */
export async function makeSaveCode() {
  save();
  const bytes = new TextEncoder().encode(JSON.stringify(G));
  let body;
  try {
    body = 'z' + b64(await pipe(bytes, new CompressionStream('deflate-raw')));
  } catch (e) {
    body = 'j' + b64(bytes); // an older browser: the same save, not squeezed
  }
  return `FF1.${body}.${checkOf(body)}`;
}

/** The save inside a save code, or null if the text is not a whole, unchanged code. */
export async function readSaveCode(text) {
  const m = /^FF1\.([zj])([A-Za-z0-9_-]+)\.([a-z0-9]+)$/.exec(String(text || '').replace(/\s+/g, ''));
  if (!m || checkOf(m[1] + m[2]) !== m[3]) return null;
  try {
    let bytes = unb64(m[2]);
    if (m[1] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    return parseSave(new TextDecoder().decode(bytes));
  } catch (e) {
    return null;
  }
}

/** One line a grown-up can check a save by: stories opened, stars and blessings. */
export function saveSummary(g = G) {
  const stars = g === G ? totalStars() : null;
  const open = Math.min(LEVELS.length, (g.open | 0) + 1);
  return `story ${open} of ${LEVELS.length}${stars == null ? '' : `, ${stars} stars`}, ${g.b | 0} blessings`;
}

/**
 * Puts save `g` in place of the one on this device. What was there is kept under
 * 'ff_before_restore'. The page must be loaded again afterwards so the new save is read in.
 */
export function replaceSave(g) {
  try {
    const was = localStorage.getItem('ff');
    if (was) localStorage.setItem('ff_before_restore', was);
    localStorage.setItem('ff', JSON.stringify(g));
    return true;
  } catch (e) {
    return false;
  }
}
