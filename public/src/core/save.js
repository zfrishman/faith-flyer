import { ARMOR_MAX, PLANES, TANK_MAX } from '../data/planes.js';

// Save data. A broken or unreadable save must never stop the game from starting:
// the bad text is kept under 'ff_corrupt' and the player starts fresh.
function loadSave() {
  let raw = null;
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
    G.open = Math.max(0, Math.min(9, G.open | 0));
    if (!Array.isArray(G.lb) || G.lb.length < 10) {
      const o = Array.isArray(G.lb) ? G.lb : [];
      G.lb = Array.from(
        {
          length: 10,
        },
        (_, i) => o[i] || 0,
      );
      if (!o.length && G.best) G.lb[0] = G.best;
    }
    if (!G.col) G.col = {};
    ['eden', 'noah', 'abr', 'joseph', 'redsea', 'jericho', 'david', 'daniel', 'jonah', 'beth'].forEach(
      (k) => {
        if (G.col[k] == null) G.col[k] = 0;
      },
    );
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
  })();
  // Saving can fail (storage full, private browsing). The game keeps running from memory.

  save();
}

export // Saving can fail (storage full, private browsing). The game keeps running from memory.
const save = () => {
  try {
    localStorage.setItem('ff', JSON.stringify(G));
    return true;
  } catch (e) {
    return false;
  }
};
