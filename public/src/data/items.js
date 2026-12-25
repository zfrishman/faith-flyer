import { game } from '../core/state.js';
import { LEVELS } from './levels.js';
import {
  drawBlossom,
  drawBlue,
  drawButterfly,
  drawCherries,
  drawDates,
  drawFeather,
  drawFig,
  drawGrapes,
  drawLeaf,
  drawLifeLeaf,
  drawOrange,
  drawPeach,
  drawPear,
  drawPearl,
  drawPlum,
  drawPom,
  drawStarfruit,
  drawStraw,
} from '../render/item-icons.js';
import { G } from '../core/save.js';

export const EDEN_ITEMS = [
  {
    id: 'fig',
    name: 'Fig',
    tier: 'common',
    w: [3, 2, 2, 1],
    text: 'God made fig trees that were good for food.',
    verse: 'Genesis 2:9',
    draw: drawFig,
  },
  {
    id: 'grapes',
    name: 'Grapes',
    tier: 'common',
    w: [3, 4, 2, 1],
    text: 'God made plants that give fruit with seeds.',
    verse: 'Genesis 1:11',
    draw: drawGrapes,
  },
  {
    id: 'orange',
    name: 'Orange',
    tier: 'common',
    w: [2, 4, 2, 1],
    text: 'God filled the garden with fruit trees.',
    verse: 'Genesis 2:9',
    draw: drawOrange,
  },
  {
    id: 'blue',
    name: 'Blueberries',
    tier: 'common',
    w: [6, 1, 1, 2],
    text: 'God made every plant that gives seed, and it was good.',
    verse: 'Genesis 1:12',
    draw: drawBlue,
  },
  {
    id: 'straw',
    name: 'Strawberry',
    tier: 'common',
    w: [6, 1, 1, 2],
    text: 'God gave people fruit to eat and enjoy.',
    verse: 'Genesis 1:29',
    draw: drawStraw,
  },
  {
    id: 'leaf',
    name: 'Green Leaf',
    tier: 'common',
    w: [3, 2, 4, 1],
    text: 'God made trees with green leaves to cover the land.',
    verse: 'Genesis 1:11',
    draw: drawLeaf,
  },
  {
    id: 'pom',
    name: 'Pomegranate',
    tier: 'uncommon',
    w: [1, 5, 2, 1],
    text: 'God made fruit trees that were pleasant to see.',
    verse: 'Genesis 2:9',
    draw: drawPom,
  },
  {
    id: 'pear',
    name: 'Pear',
    tier: 'uncommon',
    w: [2, 2, 2, 1],
    text: 'The garden had every tree that is good for food.',
    verse: 'Genesis 2:9',
    draw: drawPear,
  },
  {
    id: 'cherries',
    name: 'Cherries',
    tier: 'uncommon',
    w: [2, 3, 2, 1],
    text: 'God said the plants and trees were good.',
    verse: 'Genesis 1:12',
    draw: drawCherries,
  },
  {
    id: 'dates',
    name: 'Dates',
    tier: 'uncommon',
    w: [0, 5, 2, 1],
    text: 'A river watered the garden so the trees could grow.',
    verse: 'Genesis 2:10',
    draw: drawDates,
  },
  {
    id: 'plum',
    name: 'Plum',
    tier: 'uncommon',
    w: [1, 2, 2, 1],
    text: 'God made food grow up from the ground.',
    verse: 'Genesis 1:29',
    draw: drawPlum,
  },
  {
    id: 'blossom',
    name: 'Blossom',
    tier: 'uncommon',
    w: [6, 2, 2, 1],
    text: 'God made flowers spring up from the land.',
    verse: 'Genesis 1:11',
    draw: drawBlossom,
  },
  {
    id: 'peach',
    name: 'Golden Peach',
    tier: 'rare',
    w: [0.35, 1.2, 1.3, 0.2],
    text: 'God looked at the garden and saw that it was very good.',
    verse: 'Genesis 1:31',
    draw: drawPeach,
  },
  {
    id: 'starfruit',
    name: 'Starfruit',
    tier: 'rare',
    w: [0.25, 1.1, 1.2, 0.15],
    text: 'God made wonderful fruit in the garden.',
    verse: 'Genesis 2:9',
    draw: drawStarfruit,
  },
  {
    id: 'feather',
    name: 'Peacock Feather',
    tier: 'rare',
    w: [0.2, 2.4, 0.7, 0.1],
    text: 'God made every bird, and it was very good.',
    verse: 'Genesis 1:21',
    draw: drawFeather,
  },
  {
    id: 'butterfly',
    name: 'Rainbow Butterfly',
    tier: 'rare',
    w: [0.7, 1.3, 1, 0.2],
    text: 'God made every winged creature, and it was good.',
    verse: 'Genesis 1:21',
    draw: drawButterfly,
  },
  {
    id: 'life',
    name: 'Tree of Life Leaf',
    tier: 'super',
    w: [0, 0, 0.45, 0],
    text: 'The tree of life stood in the middle of the garden.',
    verse: 'Genesis 2:9',
    draw: drawLifeLeaf,
  },
  {
    id: 'pearl',
    name: 'River Pearl',
    tier: 'super',
    w: [0, 0.9, 0.4, 0.08],
    text: 'A river flowed out of Eden and watered the garden.',
    verse: 'Genesis 2:10',
    draw: drawPearl,
  },
];

export function attachEdenCatalog() {
  LEVELS[0].catalog = {
    need: 10,
    items: EDEN_ITEMS,
  };
}

export function itemById(id) {
  const lists = [LEVELS[game.cur], ...LEVELS];
  for (const L of lists) {
    if (L && L.catalog) {
      const it = L.catalog.items.find((x) => x.id === id);
      if (it) return it;
    }
  }
  return null;
}

export function itemIcon(id) {
  if (!itemIcon.cache) itemIcon.cache = {};
  if (itemIcon.cache[id]) return itemIcon.cache[id];
  const it = itemById(id);
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  if (it && it.draw) it.draw(g, 48, 50, 2.05);
  else {
    g.fillStyle = '#f0c14a';
    g.beginPath();
    g.arc(48, 50, 22, 0, 7);
    g.fill();
    g.strokeStyle = '#8a5a22';
    g.lineWidth = 3;
    g.stroke();
  }
  itemIcon.cache[id] = c.toDataURL();
  return itemIcon.cache[id];
}

export function tierLabel(t) {
  return t === 'super' ? 'Super rare' : t === 'rare' ? 'Rare' : t === 'uncommon' ? 'Uncommon' : 'Common';
}

export function foundCount(i) {
  const L = LEVELS[i];
  if (!L || !L.catalog) return (G.col && G.col[L.key]) || 0;
  const bag = (G.items && G.items[L.key]) || {};
  return L.catalog.items.filter((it) => bag[it.id] > 0).length;
}

export function pickEden(stage, rnd) {
  const items = EDEN_ITEMS.filter((it) => (it.w[stage] || 0) > 0);
  const ws = items.map((it) => {
    let w = it.w[stage];
    const found = !!(G.items && G.items.eden && G.items.eden[it.id] > 0);
    if (!found && (it.tier === 'common' || it.tier === 'uncommon')) w *= 2.3;
    else if (found && it.tier === 'common') w *= 0.45;
    return w;
  });
  let sum = ws.reduce((a, b) => a + b, 0),
    r = rnd() * sum;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function makeCol(x, y, id) {
  const meta = itemById(id) || {};
  const tier = meta.tier || 'common';
  return {
    x,
    y,
    k: 'col',
    kind: id,
    tier,
    got: 0,
    rare: tier === 'rare' || tier === 'super' ? tier : '',
  };
}
