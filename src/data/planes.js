// Every plane, in the order they are unlocked.
//   story   on a story plane: the key of the story whose three stars win it ('' for the
//           Chariot of Fire, which is won with stars from every story). Story planes are not
//           sold; they fly like the best plane the player has bought.
// How a plane flies is not written on its record: it follows from where it stands in the
// list (its tier and its character: see planeBase below). Every plane is drawn the same
// length, and that length is what hazards are tested against.
//   src     the flight picture: a true side view, drawn to the spec in DESIGN.md
//   show    the showcase picture for the Workshop, the map and prizes (else `src` is shown)
//   seat    where the child sits, on a plane with an open cockpit: x and y of the cockpit's
//           rim as shares of the flight picture, and r, the child's head as a share of its height
//   prop    false for planes with no propeller to spin
//   outline a colour for a thin edge drawn round the picture, for pale planes that would
//           otherwise fade into a bright sky
//   trail   the plane's colour: its plain trail and its dot in the workshop
//   wake    what it leaves behind. One or more of:
//             twin: width, dot      two thin lines in the trail colour (the default, width 2)
//             ribbons: [[colour, width, offset, opacity], ...]
//             puff: colour          one puff behind the plane
//             bubbles: colour       a string of rings
//             sparkles: [colours]   twinkling dots along the trail
//             ninja: true           the Stealth Jet's own trail
export const PLANES = [
  {
    src: 'art/plane-eden-glider.webp',
    show: 'art/show-eden-glider.webp',
    name: 'Eden Glider',
    year: '',
    trail: '#bfe08a',
    prop: false,
    seat: { x: 0.625, y: 0.4, r: 0.222 },
  },
  {
    src: 'art/plane-dove.webp',
    show: 'art/show-dove.webp',
    name: 'Dove',
    year: '',
    trail: '#ffffff',
    outline: '#5a3b16',
    prop: false,
    seat: { x: 0.665, y: 0.43, r: 0.2 },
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
    wake: { twin: 2, dot: true },
  },
  {
    src: 'art/noah-3.webp',
    name: 'Sky Biplane',
    year: '1910s',
    trail: '#ffe14a',
    wake: { twin: 3, dot: true },
  },
  {
    src: 'art/noah-4.webp',
    name: 'Gold Biplane',
    year: '1910s',
    trail: '#f7f4ee',
    wake: { twin: 3, dot: true },
  },
  {
    src: 'art/abr-1.webp',
    name: 'Silver Plane',
    year: '1920s',
    trail: '#d7e8f4',
    wake: { twin: 3, dot: true },
  },
  {
    src: 'art/abr-2.webp',
    name: 'Red Racer',
    year: '1930s',
    trail: '#e86b9a',
    wake: { twin: 3, dot: true },
  },
  {
    src: 'art/abr-3.webp',
    name: 'Seaplane',
    year: '1930s',
    trail: '#c7b0ff',
    wake: { twin: 3, dot: true },
  },
  {
    src: 'art/abr-4.webp',
    name: 'Twin Engine',
    year: '1940s',
    trail: '#ffe98a',
    wake: { twin: 3, dot: true },
  },
  {
    src: 'art/plane-stealth.webp',
    name: 'Stealth Jet',
    year: 'Today',
    trail: '#7d6cff',
    prop: false,
    wake: { ninja: true },
  },
  {
    src: 'art/plane-747.webp',
    name: '747 Jumbo',
    year: 'Today',
    trail: '#ffd24a',
    prop: false,
    wake: {
      ribbons: [
        ['#ff5b6a', 3.4, -8.0, 0.88],
        ['#ff9a3a', 3.4, -4.8, 0.88],
        ['#ffe14a', 3.4, -1.6, 0.88],
        ['#5dce7a', 3.4, 1.6, 0.88],
        ['#4aa3ff', 3.4, 4.8, 0.88],
        ['#b07cff', 3.4, 8.0, 0.88],
      ],
    },
  },
  {
    src: 'art/plane-david.webp',
    name: 'David Jet',
    story: 'david',
    year: 'Bible',
    trail: '#c8b8a4',
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
    prop: false,
    wake: { ribbons: [['#c4a882', 3.2, 0, 0.8]], puff: '#b7b1a6' },
  },
  {
    src: 'art/plane-noah.webp',
    name: "Noah's Ark",
    story: 'noah',
    year: 'Bible',
    trail: '#7ec8ea',
    verse: 'I set My rainbow in the cloud.',
    ref: 'Genesis 9:13',
    prop: false,
    wake: {
      ribbons: [
        ['#8fd0ea', 4, -6, 0.8],
        ['#f7f4ee', 3, 6, 0.85],
      ],
    },
  },
  {
    src: 'art/plane-jonah.webp',
    name: 'Jonah Fish',
    story: 'jonah',
    year: 'Bible',
    trail: '#3ec6e4',
    verse: 'You are a gracious and merciful God.',
    ref: 'Jonah 4:2',
    prop: false,
    wake: { bubbles: '#e8fbff' },
  },
  {
    src: 'art/plane-elijah.webp',
    name: 'Chariot of Fire',
    story: '',
    year: 'Bible',
    trail: '#f0a030',
    verse: 'A chariot of fire appeared.',
    ref: '2 Kings 2:11',
    prop: false,
    wake: {
      ribbons: [
        ['#f6c15a', 5, -4, 0.85],
        ['#f08a20', 3.5, 5, 0.7],
      ],
    },
  },
  {
    src: 'art/plane-joseph.webp',
    name: 'Coat of Colors',
    story: 'joseph',
    year: 'Bible',
    trail: '#e24b40',
    verse: 'God meant it for good.',
    ref: 'Genesis 50:20',
    prop: false,
    wake: {
      ribbons: [
        ['#e24b40', 3.2, -6.0, 0.88],
        ['#f0c14a', 3.2, -2.0, 0.88],
        ['#3aaa4a', 3.2, 2.0, 0.88],
        ['#2f7ec4', 3.2, 6.0, 0.88],
      ],
    },
  },
  {
    src: 'art/plane-manger.webp',
    name: 'Manger Glider',
    story: 'beth',
    year: 'Bible',
    trail: '#ffe14a',
    verse: 'For unto you is born this day a Saviour, which is Christ the Lord.',
    ref: 'Luke 2:11',
    prop: false,
    wake: { ribbons: [['#ffe14a', 2.4, 0, 0.7]], sparkles: ['#ffe14a', '#fff6c0'] },
  },
];

/** The last plane the Workshop sells; the ones after it are story planes, won with stars. */
export const SHOP_LAST = PLANES.findIndex((p) => p.story != null) - 1;

/** The story planes: `i` is the index into PLANES, `story` the level key that wins it. */
export const giftPlanes = () =>
  PLANES.map((p, i) => ({ i, story: p.story, name: p.name })).filter((g) => g.story != null);

/**
 * The Workshop's planes come in four tiers. The first plane of a tier is the big purchase;
 * the others in it cost what one upgrade of that tier costs. Everything doubles each tier.
 */
export const TIERS = 4;
const TIER_START = [0, 3, 6, 10];
/** The tier (1 to 4) of plane number `i`; a story plane has the tier of the best plane bought. */
export function tierOf(i) {
  i = Math.max(0, Math.min(SHOP_LAST, i | 0));
  return TIER_START.filter((a) => i >= a).length;
}
/** The first plane of tier `t`: the one the map shows when a story asks for that tier. */
export const tierPlane = (t) => TIER_START[Math.max(1, Math.min(TIERS, t)) - 1];

/** What an upgrade of tier `t` costs: 100, 200, 400, 800. */
export const tierPrice = (t) => 100 * 2 ** (t - 1);

/** What each Workshop plane costs: four upgrades' worth to open a tier, one for the rest. */
export const PCOST = PLANES.map((p, i) =>
  i === 0 || p.story != null ? 0 : tierPrice(tierOf(i)) * (TIER_START.includes(i) ? 4 : 1),
);

// The parts. Each has one job a child can see:
//   armor   one more health bar a level
//   fuel    a bigger tank
//   wings   climbs and dives more sharply, and holds better against the wind
//   magnet  gathers blessings from farther off
//   engine  one more boost a level (tier 1 has no engine: boosts begin with tier 2)
// A plane of tier N can carry level N of a part, and level N costs what tier N costs.
export const TRACKS = [
  { k: 'armor', n: 'Plane Armor', d: 'One more health bar' },
  { k: 'fuel', n: 'Fuel Tank', d: 'Hold more fuel' },
  { k: 'wings', n: 'Wings', d: 'Sharper turns, steady in wind' },
  { k: 'magnet', n: 'Magnet', d: 'Pull blessings in' },
  { k: 'engine', n: 'Engine', d: 'One more boost' },
];

export const TANK_MAX = 4,
  ARMOR_MAX = 4;

/** The most levels part `k` has. */
export function capOf(k) {
  return k === 'engine' ? TIERS - 1 : TIERS;
}

/** The highest level of part `k` a plane of tier `tier` can carry. */
export function tierCap(k, tier) {
  return Math.min(capOf(k), k === 'engine' ? tier - 1 : tier);
}

/** The tier a plane must be to carry level `lv` (counted from 1) of part `k`. */
export const tierFor = (k, lv) => (k === 'engine' ? lv + 1 : lv);

/** What the step from level `lv` to the next costs. */
export function costOf(k, lv) {
  return tierPrice(tierFor(k, lv + 1));
}

// A plane's character: how it trades climbing for diving. The three are equally able, so
// the choice changes how a level is flown, not whether it can be.
const CHARACTERS = {
  balanced: { climb: 1, dive: 1, word: 'Steady' },
  climber: { climb: 1.18, dive: 0.86, word: 'Climber' },
  diver: { climb: 0.88, dive: 1.15, word: 'Diver' },
};
// By place in the list: every tier opens with a balanced plane.
const CHARACTER_OF = [
  'balanced',
  'climber',
  'diver',
  'balanced',
  'climber',
  'diver',
  'balanced',
  'climber',
  'diver',
  'balanced',
  'balanced',
  'diver',
  'climber',
];

/**
 * How plane number `i` flies before any parts are added. Every plane cruises at the same
 * speed and starts with the same tank: a level is the same length of time and the same
 * distance for all of them. `climb` and `dive` multiply the game's own rise and sink.
 */
export function planeBase(i) {
  i = Math.max(0, Math.min(SHOP_LAST, i | 0));
  const c = CHARACTERS[CHARACTER_OF[i]];
  return { speed: 6.1, glide: 9.8, fuel: 100, tier: tierOf(i), climb: c.climb, dive: c.dive, word: c.word };
}

/** The picture of plane `p` to show in a menu: its showcase picture if it has one. */
export const planePic = (p) => p.show || p.src;
