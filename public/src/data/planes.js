export const PLANES = [
  {
    src: 'art/plane-eden-1.webp',
    name: 'Glider',
    year: '1903',
    trail: '#ffffff',
  },
  {
    src: 'art/plane-eden-2.webp',
    name: 'Wright Flyer',
    year: '1903',
    trail: '#e7c9a0',
  },
  {
    src: 'art/plane-eden-3.webp',
    name: 'Biplane',
    year: '1908',
    trail: '#fff6c2',
  },
  {
    src: 'art/plane-eden-4.webp',
    name: 'Red Biplane',
    year: '1909',
    trail: '#f0c14a',
  },
  {
    src: 'art/noah-1.webp',
    name: 'Monoplane',
    year: '1909',
    trail: '#9fd4ff',
  },
  {
    src: 'art/noah-3.webp',
    name: 'Sky Biplane',
    year: '1910s',
    trail: '#ffe14a',
  },
  {
    src: 'art/noah-4.webp',
    name: 'Gold Biplane',
    year: '1910s',
    trail: '#f7f4ee',
  },
  {
    src: 'art/abr-1.webp',
    name: 'Silver Plane',
    year: '1920s',
    trail: '#d7e8f4',
  },
  {
    src: 'art/abr-2.webp',
    name: 'Red Racer',
    year: '1930s',
    trail: '#e86b9a',
  },
  {
    src: 'art/abr-3.webp',
    name: 'Seaplane',
    year: '1930s',
    trail: '#c7b0ff',
  },
  {
    src: 'art/abr-4.webp',
    name: 'Twin Engine',
    year: '1940s',
    trail: '#ffe98a',
  },
  {
    src: 'art/plane-stealth.webp',
    name: 'Stealth Jet',
    year: 'Today',
    trail: '#7d6cff',
  },
  {
    src: 'art/plane-747.webp',
    name: '747 Jumbo',
    year: 'Today',
    trail: '#ffd24a',
  },
  {
    src: 'art/plane-david.webp',
    name: 'David Jet',
    year: 'Bible',
    trail: '#c8b8a4',
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
  },
  {
    src: 'art/plane-noah.webp',
    name: "Noah's Ark",
    year: 'Bible',
    trail: '#7ec8ea',
    verse: 'I set My rainbow in the cloud.',
    ref: 'Genesis 9:13',
  },
  {
    src: 'art/plane-jonah.webp',
    name: 'Jonah Fish',
    year: 'Bible',
    trail: '#3ec6e4',
    verse: 'You are a gracious and merciful God.',
    ref: 'Jonah 4:2',
  },
  {
    src: 'art/plane-elijah.webp',
    name: 'Chariot of Fire',
    year: 'Bible',
    trail: '#f0a030',
    verse: 'A chariot of fire appeared.',
    ref: '2 Kings 2:11',
  },
  {
    src: 'art/plane-joseph.webp',
    name: 'Coat of Colors',
    year: 'Bible',
    trail: '#e24b40',
    verse: 'God meant it for good.',
    ref: 'Genesis 50:20',
  },
  {
    src: 'art/plane-manger.webp',
    name: 'Manger Glider',
    year: 'Bible',
    trail: '#ffe14a',
    verse: 'For unto you is born this day a Saviour, which is Christ the Lord.',
    ref: 'Luke 2:11',
  },
];

export const PCOST = [
  0, 36, 70, 110, 160, 230, 320, 430, 580, 760, 980, 1100, 1320, 1500, 1800, 2100, 2400, 2700, 3000,
];

const UCOST = [24, 52, 95, 160, 250];

const FUEL_COST = [14, 32, 56, 86, 125, 175, 240, 320];

const ARMOR_COST = [16, 34, 58, 90, 130, 180];

export const TANK_MAX = 8,
  ARMOR_MAX = 6;

export const TRACKS = [
  {
    k: 'armor',
    n: 'Plane Armor',
    d: 'Softer bumps',
  },
  {
    k: 'fuel',
    n: 'Fuel Tank',
    d: 'Hold more fuel',
  },
  {
    k: 'engine',
    n: 'Engine',
    d: 'Fly faster',
  },
  {
    k: 'wings',
    n: 'Wings',
    d: 'Glide longer',
  },
  {
    k: 'magnet',
    n: 'Magnet',
    d: 'Pull blessings in',
  },
  {
    k: 'launch',
    n: 'Launch',
    d: 'Stronger flick',
  },
];

export function capOf(k) {
  return k === 'fuel' ? TANK_MAX : k === 'armor' ? ARMOR_MAX : 5;
}

export function costOf(k, lv) {
  return (k === 'fuel' ? FUEL_COST : k === 'armor' ? ARMOR_COST : UCOST)[lv];
}
