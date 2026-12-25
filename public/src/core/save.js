import { LAST_LEVEL, LEVELS } from '../data/levels.js';
import { ARMOR_MAX, PLANES, TANK_MAX } from '../data/planes.js';
import { DIFFICULTIES, difficultyOf } from '../data/difficulty.js';

// Save data. A broken or unreadable save must never stop the game from starting:
// the bad text is kept under 'ff_corrupt' and the player starts fresh.
function loadSave() {
  let raw;
  try {
    raw = localStorage.getItem('ff');
  } catch (e) {
    return {};
  }
  if (!raw) return {};
  try {
    const g = JSON.parse(raw);
    if (g && typeof g === 'object' && !Array.isArray(g)) return g;
  } catch (e) {}
  try {
    localStorage.setItem('ff_corrupt', raw);
  } catch (e) {}
  return {};
}
export let G;
export function loadSavedGame() {
  G = loadSave();
  (function migrate() {
    if (!G.up) G.up = {};
    if (G.up.engine == null) {
      const o = G.up;
      G.up = {
        engine: o.prop || 0,
        wings: o.wings || 0,
        fuel: Math.max(o.prop || 0, o.tail || 0),
        magnet: 0,
        launch: o.sling || 0,
      };
    }
    for (const k of ['engine', 'wings', 'fuel', 'magnet', 'launch', 'armor'])
      if (G.up[k] == null) G.up[k] = 0;
    G.up.fuel = Math.max(0, Math.min(TANK_MAX, Math.round(G.up.fuel) || 0));
    G.up.armor = Math.max(0, Math.min(ARMOR_MAX, Math.round(G.up.armor) || 0));
    if (G.b == null) G.b = 0;
    if (G.best == null) G.best = 0;
    if (G.plane == null) G.plane = 0;
    if (G.muted == null) G.muted = false;
    if (G.hint == null) G.hint = false;
    if (G.fuelTip == null) G.fuelTip = false;
    if (G.holdTip == null) G.holdTip = false;
    if (G.owned == null) G.owned = G.plane | 0;
    G.owned = Math.max(0, Math.min(PLANES.length - 1, G.owned | 0));
    if (G.fly == null) G.fly = G.owned;
    G.fly = Math.max(0, Math.min(G.owned, G.fly | 0));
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
    G.wildPlane = Math.max(0, Math.min(G.owned | 0, G.wildPlane | 0));
    G.diff = difficultyOf(G.diff).id;
    // The hardest level each story has been finished on. A save from before there were
    // levels played what is now Steady, so its finished stories count as Steady.
    if (!G.won || typeof G.won !== 'object' || Array.isArray(G.won)) {
      G.won = {};
      const steady = difficultyOf().medal;
      LEVELS.forEach((L, i) => {
        if (i < G.open || G.stories.includes(L.key)) G.won[L.key] = steady;
      });
    }
  })();
  save();
}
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

/** The best medal story `levelIndex` has been finished with: 0 none, 1 bronze (Gentle), 2 silver (Steady), 3 gold (Brave). */
export function bestMedal(levelIndex) {
  const L = LEVELS[levelIndex];
  return (L && G.won[L.key]) || 0;
}
