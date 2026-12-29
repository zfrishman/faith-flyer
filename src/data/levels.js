// Every story level, in play order. One record is the whole level: to add a story,
// add a record here, its art under art-src/masters, and (optionally) a mini-game.
//
//   key        short id used in save data and art names
//   n          name shown to the player
//   bg         index of the far background painting (see core/assets.js)
//   col        what the level's collectibles are called
//   game       name of the mini-game this story unlocks ('' for none)
//   verse/ref  the Bible verse shown with the story;  verseLine/verseRef: the kid-friendly retelling
//   tale       two short lines telling the story
//   about      what the Bible story is about and what it teaches, for the page before a flight
//   flight     what the flight asks of the pilot, for the same page (else its scenes are listed)
//   tips       hints for the same page, by what is being gone for: gate, bless, chests, star, full
//   ink        colour used to tint this level's hazards
//   sky        three colours, top to bottom, painted behind the panorama
//   gate       finish gate: art file (without folder or extension) and label
//   art        prefix of the four scene paintings: art/<art>-1..4.webp
//   fall       background used while a scene painting is still loading
//   scenes     the four stretches of the flight: a title and the hazards that appear
//   treasures  the sixteen collectibles, most common first
//   len        how long the flight is, in metres, if not the usual LEVEL_M
//   water      [from, to] metres along: the stretch where water lies over the ground
//   tide       [from, to, up] the water rises `up` units higher between those metres
//   weather    a storm: [from, to] metres over which the sky darkens, and over which it clears
//   trio       true if the third star is for finding the story's three treasure chests in one
//              flight (and the story scatters no other collectibles)
//   chapters   a story told in several flights, in order: each has a name (n), a length in
//              metres (len), its own scenes (as above, by key, with where each starts and
//              ends), what the flight asks (flight) and its hints (tips). The third is the
//              longest and the hardest. A story without chapters is one flight.
//   fuelSpread, fuelGap, hazGap   optional difficulty overrides; see the bottom of this file
//
// Eden is the tutorial level and is written out in full (its scenes carry fruit, too).
import { LEVEL_M } from './constants.js';
import { game } from '../core/state.js';

export const LEVELS = [
  {
    key: 'eden',
    tips: {
      gate: 'Fly over the tall grass and wait for a serpent to pull back before you pass its tree.',
      chests:
        'Look low after the hill of grass, under a tree serpent, and low behind the last rearing serpent.',
    },
    about:
      'God made a garden full of good things. The first people did not listen and had to leave it, but God never stopped loving them.',
    flight:
      'Fly through the garden past bees, tall grass and the serpent in the trees, then ride the winds to the garden gate.',
    n: 'Garden of Eden',
    trio: true,
    bg: 0,
    play: 1,
    col: 'Garden treasures',
    game: 'Memory Match',
    verse: 'God sent them out of the garden.',
    ref: 'Genesis 3:23',
    tale: ['God made a beautiful garden.', 'People left the garden, but God still loved them.'],
    ink: '#14b8a6',
    sky: ['#1f78c4', '#49b0ea', '#7ec86a'],
    gate: { art: 'gate-eden', name: 'Garden gate' },
    // All four paintings, so that every one is made ready; each chapter flies through two.
    scenes: [
      { m0: 0, m1: 1250, key: 'e1', title: 'Morning in the Garden', haz: [] },
      { m0: 1250, m1: 2500, key: 'e2', title: 'The Garden Is Full of Life', haz: [] },
      { m0: 2500, m1: 3750, key: 'e3', title: 'The Tree of Life', haz: [] },
      { m0: 3750, m1: 5000, key: 'e4', title: 'Evening in the garden', haz: [] },
    ],
    // What each chapter holds is laid out by hand in flight/eden-level.js.
    chapters: [
      {
        n: 'Morning in the Garden',
        pic: 'eden-1', // (art/map/)
        about:
          'God made a garden and filled it with good things: rivers, trees heavy with fruit, and animals of every kind.',
        verse: 'God saw all that he had made, and it was very good.',
        ref: 'Genesis 1:31',
        len: 2800,
        scenes: [
          { m0: 0, m1: 1400, key: 'e1', title: 'Morning in the Garden', haz: [] },
          { m0: 1400, m1: 2800, key: 'e2', title: 'The Garden Is Full of Life', haz: [] },
        ],
        flight:
          'Climb over the tall grass, fly round the bees, go into the waterfall high, and watch what the bird and the monkeys let fall.',
        tips: {
          gate: 'Grass grows as you come near: be high before you reach it. Under the bird, stay low.',
          chests:
            'Look low after the hill of grass, low behind the first waterfall, and low behind the first monkey.',
        },
      },
      {
        n: 'The Serpent in the Trees',
        pic: 'eden-2', // (art/map/)
        about:
          'A serpent hid among the trees and whispered that God could not be trusted. The first people listened to it.',
        verse: 'The serpent was more crafty than any of the wild animals.',
        ref: 'Genesis 3:1',
        len: 3200,
        scenes: [
          { m0: 0, m1: 1600, key: 'e2', title: 'The Serpent in the Trees', haz: [] },
          { m0: 1600, m1: 3200, key: 'e3', title: 'The Tree of Life', haz: [] },
        ],
        flight:
          'A serpent hides in the trees and another rises from the grass. Fly under the first and over the second, then hold a line through the winds.',
        tips: {
          gate: 'Under the serpent in the tree, over the one in the grass. In the wind, steer against it early.',
          chests:
            'Look under the chin of a tree serpent, low behind a rearing serpent, and high in the first wind.',
        },
      },
      {
        n: 'Leaving the Garden',
        pic: 'eden-3', // (art/map/)
        about:
          'The first people had to leave the garden. But God made clothes for them, and he never stopped loving them.',
        verse: 'God sent them out of the garden.',
        ref: 'Genesis 3:23',
        len: 4200,
        scenes: [
          { m0: 0, m1: 2100, key: 'e3', title: 'The Serpents Take Wing', haz: [] },
          { m0: 2100, m1: 4200, key: 'e4', title: 'Evening in the garden', haz: [] },
        ],
        flight:
          'Little serpents take wing and fly in patterns. Find the one safe way through each, then brave the waterfall, the winds and the monkeys to the garden gate.',
        tips: {
          gate: 'Every pattern of flying serpents leaves one gap. Look for it early and line up before you get there.',
          chests:
            'Look low behind the curtain with the low window, inside the wheel of serpents, and low in the wind that lifts.',
        },
      },
    ],
    endSrc: 'art/eden-4.webp',
  },
  {
    key: 'noah',
    tips: {
      gate: 'Under the lightning of a high cloud, over the top of a low one. Past the flood, keep off the water.',
      chests:
        'Look low behind the first low cloud, under the flashing cloud, and by the waves behind the whale.',
      full: 'Four rows skim the waves. Dive for each one, then climb before the next fin.',
    },
    about:
      'Noah listened to God and built an ark. God kept his family and the animals safe through the flood, and gave the rainbow as his promise.',
    flight:
      'Thread the storm clouds, ride out the cloudburst, then keep off the rising water. The bigger the fin, the higher the leap.',
    n: "Noah's Ark",
    trio: true,
    // A little longer than the other stories: a sunny start, a storm, then a long flight over the flood.
    len: 6000,
    water: [1800, 5650],
    // The flood keeps rising: by the end the water stands three times as high.
    tide: [3300, 4850, 210],
    weather: { dark: [800, 1150], clear: [5150, 5450] },
    bg: 1,
    play: 1,
    col: 'Animal pairs',
    game: 'Wave Rider',
    verse: 'I have set my rainbow in the clouds.',
    ref: 'Genesis 9:13',
    verseLine: 'God kept Noah safe, and he put a rainbow in the sky.',
    verseRef: 'Genesis 9:13',
    tale: ['God kept Noah, his family, and the animals safe.', 'Then God put a rainbow in the sky.'],
    ink: '#3b82f6',
    sky: ['#1568b0', '#2f8ec8', '#0e8f98'],
    gate: { art: 'gate-noah', name: 'Rainbow' },
    art: 'sc-noah',
    fall: 'noah',
    scenes: [
      { title: 'The animals come', m0: 0, m1: 1000, haz: [] },
      { title: 'Rain clouds gather', m0: 1000, m1: 1800, haz: ['storm'] },
      { title: 'The ark on the waves', m0: 1800, m1: 5300, haz: ['storm', 'shark'] },
      { title: 'Rainbow over the ark', m0: 5300, m1: 6000, haz: [] },
    ],
    treasures: [
      'Olive leaf',
      'White dove',
      'Rainbow ribbon',
      'Rain drop',
      'Two sheep',
      'Wooden peg',
      'Little lamb',
      'Elephant',
      'Giraffe',
      'Zebra stripe',
      'Sleepy bear',
      'Bunny',
      'Turtle',
      'Owl',
      'Two fish',
      'Hammer',
    ],
  },
  {
    key: 'abr',
    about:
      'God asked Abraham to leave his home and trust him. God promised him a family as many as the stars, and Abraham believed.',
    n: 'Abraham',
    bg: 2,
    play: 1,
    col: 'Gold stars',
    game: 'Darts',
    verse: 'Count the stars. So shall your family be.',
    ref: 'Genesis 15:5',
    verseLine: 'Count the stars. So shall your family be.',
    verseRef: 'Genesis 15:5',
    tale: ['God promised Abraham a family as many as the stars.', 'Abraham believed God.'],
    ink: '#8b5cf6',
    sky: ['#1a2748', '#6a4e86', '#d4894a'],
    gate: { art: 'gate-abraham', name: 'Star ring' },
    art: 'sc-abr',
    fall: 'abraham',
    scenes: [
      { title: 'The long walk', haz: ['heat'] },
      { title: 'Tents at sunset', haz: ['hawk', 'heat'] },
      { title: 'Stars come out', haz: ['heat', 'gust'] },
      { title: 'As many as the stars', haz: ['hawk'] },
    ],
    treasures: [
      'Promise star',
      'Tent light',
      'Camel bell',
      'Wool tuft',
      'Walking staff',
      'Warm sand',
      'Night jar',
      'Well water',
      'Little bread',
      'Fig cake',
      'Moon',
      'Camp glow',
      'Soft rope',
      'Blanket',
      'Footstep',
      'Family heart',
    ],
  },
  {
    key: 'joseph',
    about:
      "Joseph's brothers were unkind and sent him far away. God stayed with Joseph, and in the end Joseph forgave them and fed them.",
    n: 'Joseph',
    bg: 3,
    play: 1,
    col: 'Wheat & coats',
    game: 'Pit Climb',
    verse: 'You meant to hurt me, but God used it for good.',
    ref: 'Genesis 50:20',
    verseLine: 'You meant to hurt me, but God used it for good.',
    verseRef: 'Genesis 50:20',
    tale: [
      'Joseph had a coat of many colors. His brothers were unkind, but God stayed with him.',
      'In Egypt, Joseph saved grain and fed many people, even his own family.',
    ],
    ink: '#3d5a80',
    sky: ['#49b0ea', '#f0c14a', '#e0a060'],
    gate: { art: 'gate-joseph', name: 'Wheat arch' },
    art: 'sc-joseph',
    fall: 'joseph',
    scenes: [
      { title: 'A colorful coat', haz: ['gust'] },
      { title: 'The empty pit', haz: ['deb', 'gust'] },
      { title: 'Baskets of grain', haz: ['pillar'] },
      { title: 'Joseph forgives his brothers', haz: ['gust'] },
    ],
    treasures: [
      'Color thread',
      'Wheat stalk',
      'Grain jar',
      'Palace brick',
      'Palm fan',
      'Sun disc',
      'Coat button',
      'Dream star',
      'Basket',
      'Gold ring',
      'Cup',
      'Barley',
      'Sweet fig',
      'Lotus',
      'Storehouse key',
      'Thankful heart',
    ],
  },
  {
    key: 'redsea',
    about:
      "God's people were trapped between the sea and an army. God made a dry path through the water and led them to safety.",
    n: 'Red Sea',
    bg: 4,
    play: 1,
    col: 'Seashells',
    game: 'Dry Path',
    verse: 'The Lord will fight for you. You can be still.',
    ref: 'Exodus 14:14',
    verseLine: 'The Lord will fight for you. You can be still.',
    verseRef: 'Exodus 14:14',
    tale: [
      "God's people were stuck at the sea, and the army was close.",
      'God opened a dry path. The people walked through, and God kept them safe.',
    ],
    ink: '#06b6d4',
    sky: ['#2f7ec4', '#7ec8ea', '#d7b07a'],
    gate: { art: 'gate-sea', name: 'Dry path' },
    art: 'sc-sea',
    fall: 'redsea',
    scenes: [
      { title: 'Camp by the sea', haz: ['burst'] },
      { title: 'The wind rises', haz: ['curl', 'burst'] },
      { title: 'The water stands up', haz: ['burst', 'curl'] },
      { title: 'Across on dry land', haz: ['gust'] },
    ],
    treasures: [
      'Seashell',
      'Dry sand',
      'Blue drop',
      'Walking staff',
      'Sandal',
      'Soft cloud',
      'Song note',
      'Water jar',
      'Reed',
      'Smooth pebble',
      'Sunrise',
      'Path stone',
      'Cloak pin',
      'Little drum',
      'Olive',
      'Safe heart',
    ],
  },
  {
    key: 'jericho',
    about:
      "The walls of Jericho were too strong for anyone. God's people trusted him, marched and blew their trumpets, and the walls fell.",
    // Banners and falling stones sit right on the usual flight line here, so keep them further
    // apart than the ramp would: a player who never dodges was failing four flights in a row.
    hazGap: 400,
    n: 'Jericho',
    bg: 5,
    play: 1,
    col: 'Trumpets & notes',
    game: 'March and Shout',
    verse: 'Be strong and brave. I am with you.',
    ref: 'Joshua 1:9',
    verseLine: 'Be strong and brave. I am with you.',
    verseRef: 'Joshua 1:9',
    tale: [
      'God told Joshua to be strong and brave.',
      'The people walked, the priests blew trumpets, and the walls fell. God kept his promise.',
    ],
    ink: '#a855f7',
    sky: ['#3aa0e8', '#cfe8f6', '#7dae5a'],
    gate: { art: 'gate-jericho', name: 'Fallen walls' },
    art: 'sc-jericho',
    fall: 'jericho',
    scenes: [
      { title: 'Marching around', haz: ['flag'] },
      { title: 'Trumpets blow', haz: ['fall', 'flag'] },
      { title: 'The walls crack', haz: ['fall'] },
      { title: 'The walls have fallen', haz: ['bird'] },
    ],
    treasures: [
      'Trumpet',
      'Stone block',
      'March step',
      'Ram horn',
      'Soft dust',
      'Wall flower',
      'Rope',
      'Banner',
      'Clay jar',
      'Sandal',
      'Sun',
      'Little brick',
      'Song',
      'Palm leaf',
      'Olive',
      'Brave heart',
    ],
  },
  {
    key: 'david',
    about:
      'Everyone was afraid of the giant Goliath. David was young and small, but he trusted God, and God gave the victory.',
    n: 'David & Goliath',
    bg: 6,
    play: 1,
    col: 'Stones & sheep',
    game: 'Gentle Sling',
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
    verseLine: "The battle is the Lord's.",
    verseRef: '1 Samuel 17:47',
    tale: [
      "A giant shouted at God's people. David was young, but he trusted God.",
      'God helped David. The battle belongs to the Lord.',
    ],
    ink: '#334155',
    sky: ['#49b0ea', '#d7ee9a', '#5a9a4a'],
    gate: { art: 'gate-david', name: 'Victory arch' },
    art: 'sc-david',
    fall: 'david',
    scenes: [
      { title: 'David and the sheep', haz: ['fall'] },
      { title: 'The wide valley', haz: ['hawk'] },
      { title: 'A tall soldier', haz: ['pillar', 'fall'] },
      { title: 'God gives the victory', haz: ['gust'] },
    ],
    treasures: [
      'Smooth stone',
      'Wool tuft',
      'Sling cord',
      'Shepherd staff',
      'Brook water',
      'Green grass',
      'Little lamb',
      'Brook stone',
      'Bread',
      'Cheese',
      'Evening star',
      'Hill flower',
      'Belt',
      'Sandal',
      'Song',
      'Brave heart',
    ],
  },
  {
    key: 'daniel',
    about:
      'Daniel kept praying to God even when it was against the law. God kept him safe all night among the lions.',
    n: 'Daniel',
    bg: 7,
    play: 1,
    col: 'Crowns & paws',
    game: 'Calm the Lions',
    verse: "My God sent his angel and shut the lions' mouths.",
    ref: 'Daniel 6:22',
    verseLine: "My God sent his angel and shut the lions' mouths.",
    verseRef: 'Daniel 6:22',
    tale: [
      'Daniel prayed to God every day.',
      "God sent an angel, shut the lions' mouths, and kept Daniel safe.",
    ],
    ink: '#2563eb',
    sky: ['#3a2a58', '#e09050', '#6a4030'],
    gate: { art: 'gate-daniel', name: 'Angel light' },
    art: 'sc-daniel',
    fall: 'daniel',
    scenes: [
      { title: 'Daniel prays', haz: ['pillar'] },
      { title: 'The den door', haz: ['vine'] },
      { title: 'Calm lions', haz: ['burst'] },
      { title: 'The lions sleep, Daniel is safe', haz: ['gust'] },
    ],
    treasures: [
      'Prayer light',
      'Soft paw',
      'Open window',
      'Loaf of bread',
      'Water jar',
      'Night star',
      'Little scroll',
      'Fig',
      'Kind crown',
      'Garden flower',
      'Smooth stone',
      'Lamp',
      'Olive',
      'Morning sun',
      'Kind heart',
      'Angel light',
    ],
  },
  {
    key: 'jonah',
    about:
      'Jonah ran away from what God asked. God rescued him with a great fish, and forgave a whole city that said sorry.',
    n: 'Jonah',
    bg: 8,
    play: 1,
    col: 'Drops & fish',
    game: 'Big Fish',
    verse: 'God, you are kind and merciful.',
    ref: 'Jonah 4:2',
    verseLine: 'God, you are kind and merciful.',
    verseRef: 'Jonah 4:2',
    tale: [
      'Jonah ran away, and a big fish carried him through the sea.',
      'Jonah prayed. God is kind, and God loves to forgive.',
    ],
    ink: '#0e7490',
    sky: ['#1a4a78', '#3aa0c8', '#146090'],
    gate: { art: 'gate-jonah', name: 'The shore' },
    art: 'sc-jonah',
    fall: 'jonah',
    scenes: [
      { title: 'Jonah runs away', haz: ['storm'] },
      { title: 'A big kind fish', haz: ['burst'] },
      { title: 'Swimming to shore', haz: ['bird', 'burst'] },
      { title: 'Nineveh is forgiven', haz: ['gust'] },
    ],
    treasures: [
      'Bubble',
      'Fish scale',
      'Wave drop',
      'Ship peg',
      'Seaweed',
      'Star fish',
      'Shell',
      'Shore sand',
      'Town brick',
      'Olive',
      'Prayer',
      'Cloud puff',
      'Moon',
      'Pearl',
      'Kind heart',
      'Shore flower',
    ],
  },
  {
    key: 'beth',
    about:
      'God had promised to send a Savior. On a quiet night in Bethlehem the promise came true: Jesus was born.',
    n: 'Bethlehem',
    bg: 9,
    play: 1,
    col: 'Stars & lanterns',
    game: 'Follow the Star',
    verse: 'Today a Savior was born for you. He is Christ the Lord.',
    ref: 'Luke 2:11',
    verseLine: 'Today a Savior was born for you. He is Christ the Lord.',
    verseRef: 'Luke 2:11',
    special: 'You flew through the whole Old Testament to Jesus!',
    tale: [
      'God kept every promise.',
      'On a quiet night in Bethlehem, Jesus was born. Angels told the shepherds the good news.',
    ],
    ink: '#7c3aed',
    sky: ['#0c1838', '#1c3058', '#243018'],
    gate: { art: 'gate-beth', name: 'Bethlehem star' },
    art: 'sc-beth',
    fall: 'beth',
    scenes: [
      { title: 'The road to Bethlehem', haz: ['gust'] },
      { title: 'Follow the star', haz: ['pillar'] },
      { title: 'The star grows', haz: ['bird'] },
      { title: 'The manger and the star', haz: ['gust'] },
    ],
    treasures: [
      'Night star',
      'Lantern',
      'Soft wool',
      'Manger straw',
      'Little gift',
      'Song note',
      'Shepherd staff',
      'Little lamb',
      'Moon',
      'Bread',
      'Water',
      'Olive',
      'Gold light',
      'Sweet jar',
      'Spice jar',
      'Joy heart',
    ],
  },
];

// Fill in what can be worked out from the record: where each scene starts and ends, and art paths.
for (const L of LEVELS) {
  if (!L.art) continue;
  const each = (L.len || LEVEL_M) / 4;
  L.scenes = L.scenes.map((sc, s) => ({
    // (a record may say where its scenes change; otherwise they are four equal stretches)
    m0: sc.m0 ?? s * each,
    m1: sc.m1 ?? (s + 1) * each,
    key: L.art + '-' + (s + 1),
    fall: L.fall,
    title: sc.title,
    haz: sc.haz,
  }));
  L.endSrc = 'art/' + L.art + '-4.webp';
}

// Difficulty rises gently from the first story to the last. A level record may set any of
// these itself; otherwise it gets the value for its place in the list.
//   fuelSpread  how far the fuel lamps sit above and below the middle of the sky (0 to 0.5).
//               Small: a plane flying level picks them up. Large: the player must weave.
//   fuelGap     metres between lamps, [in the first 1600 m, after that]
//   hazGap      metres between hazards in the first scene; each later scene is 20 m tighter.
//               At cruising speed 45 m is about one second, so 440 is a hazard every ten
//               seconds and 280 one every six.
LEVELS.forEach((L, i) => {
  const ramp = LEVELS.length > 1 ? i / (LEVELS.length - 1) : 0;
  // Stays easy for the first few stories, then widens faster.
  if (L.fuelSpread == null) L.fuelSpread = +(0.13 + 0.14 * Math.pow(ramp, 1.6)).toFixed(3);
  if (!L.fuelGap) L.fuelGap = [Math.round(190 + 30 * ramp), Math.round(300 + 80 * ramp)];
  if (!L.hazGap) L.hazGap = Math.round(370 - 150 * ramp);
});

/** How many chapters story `i` has: one, unless its record lists `chapters`. */
export const chaptersOf = (i) => (LEVELS[i] && LEVELS[i].chapters ? LEVELS[i].chapters.length : 1);
/** The record of chapter `c` of story `i`, or null in a story told in one flight. */
export const chapterOf = (i, c) => (LEVELS[i] && LEVELS[i].chapters && LEVELS[i].chapters[c | 0]) || null;
/** The name chapter `c` of story `i` is saved under: the story's key, then ".2", ".3" for later chapters. */
export const chapterKey = (i, c) => LEVELS[i].key + (c > 0 ? '.' + ((c | 0) + 1) : '');
/** How long chapter `c` of story `i` is, in metres. */
export const lengthOf = (i, c = 0) => (chapterOf(i, c) || {}).len || (LEVELS[i] && LEVELS[i].len) || LEVEL_M;
/**
 * Makes chapter `c` of story `i` the one being flown. The story's record takes on the
 * chapter's scenes, mission and hints, so that everything that reads a level's record
 * (backdrops, scene titles, the progress bar) reads the chapter's.
 */
export function useChapter(i, c) {
  game.cur = i;
  game.ch = Math.max(0, Math.min(chaptersOf(i) - 1, c | 0));
  const C = chapterOf(i, game.ch);
  if (C) Object.assign(LEVELS[i], { scenes: C.scenes, flight: C.flight, tips: C.tips });
}
/** How long the chapter being flown is, and where its flight ends: the finish line, a little before the gate. */
export const levelM = () => lengthOf(game.cur, game.ch),
  finishM = () => levelM() - 60;

/** Index of the last level. */
export const LAST_LEVEL = LEVELS.length - 1;

export function sceneAt(level, meters) {
  const list = LEVELS[level] && LEVELS[level].scenes;
  if (!list) return null;
  let i = 0;
  for (; i < list.length; i++) if (meters < list[i].m1) break;
  if (i >= list.length) i = list.length - 1;
  const s = list[i],
    next = list[i + 1];
  let fade = 0;
  if (next && meters > s.m1 - 150) fade = Math.min(1, (meters - (s.m1 - 150)) / 150);
  return {
    i,
    s,
    next,
    fade,
  };
}

/**
 * The tier of plane (data/planes.js) a story asks for: any plane for the first six, a plane
 * of the second tier for stories seven to nine, and one of the third for the last. The top
 * tier is never asked for; it is for the hard level and the stars.
 */
export const tierNeeded = (i) => (i >= 9 ? 3 : i >= 6 ? 2 : 1);
