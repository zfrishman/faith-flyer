import { game } from '../core/state.js';
import { X, bandY, flightTop, vOff, worldH, worldW } from '../core/view.js';
import { GY, LEVEL_M, M } from '../data/constants.js';
import { LEVELS, sceneAt } from '../data/levels.js';
import { makeCol } from '../data/items.js';
import { IMG, loadArt, ready } from '../core/assets.js';
import { metersOf } from './world.js';
import { drawBackdrop } from '../render/flight.js';
import { PAN } from '../render/panorama.js';
import { SHAPES, drawTreasure, hookInk } from '../render/treasure.js';

function bootStory() {
  const packs = [
    {
      base: 'sc-noah',
      fall: 'noah',
      game: 'Wave Rider',
      verse: 'God kept Noah safe, and he put a rainbow in the sky.',
      ref: 'Genesis 9:13',
      titles: ['The animals come', 'Rain clouds gather', 'The ark on the waves', 'Rainbow over the ark'],
      haz: [['gust', 'deb'], ['storm', 'gust'], ['storm', 'deb'], ['gust']],
      names: [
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
      base: 'sc-abr',
      fall: 'abraham',
      game: 'Darts',
      verse: 'Count the stars. So shall your family be.',
      ref: 'Genesis 15:5',
      titles: ['The long walk', 'Tents at sunset', 'Stars come out', 'As many as the stars'],
      haz: [['heat'], ['hawk', 'heat'], ['heat', 'gust'], ['hawk']],
      names: [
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
      base: 'sc-joseph',
      fall: 'joseph',
      game: 'Pit Climb',
      verse: 'You meant to hurt me, but God used it for good.',
      ref: 'Genesis 50:20',
      titles: ['A colorful coat', 'The empty pit', 'Baskets of grain', 'Joseph forgives his brothers'],
      haz: [['gust'], ['deb', 'gust'], ['pillar'], ['gust']],
      names: [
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
      base: 'sc-sea',
      fall: 'redsea',
      game: 'Dry Path',
      verse: 'The Lord will fight for you. You can be still.',
      ref: 'Exodus 14:14',
      titles: ['Camp by the sea', 'The wind rises', 'The water stands up', 'Across on dry land'],
      haz: [['burst'], ['curl', 'burst'], ['burst', 'curl'], ['gust']],
      names: [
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
      base: 'sc-jericho',
      fall: 'jericho',
      game: 'March and Shout',
      verse: 'Be strong and brave. I am with you.',
      ref: 'Joshua 1:9',
      titles: ['Marching around', 'Trumpets blow', 'The walls crack', 'The walls have fallen'],
      haz: [['flag'], ['fall', 'flag'], ['fall'], ['bird']],
      names: [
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
      base: 'sc-david',
      fall: 'david',
      game: 'Gentle Sling',
      verse: "The battle is the Lord's.",
      ref: '1 Samuel 17:47',
      titles: ['David and the sheep', 'The wide valley', 'A tall soldier', 'God gives the victory'],
      haz: [['fall'], ['hawk'], ['pillar', 'fall'], ['gust']],
      names: [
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
      base: 'sc-daniel',
      fall: 'daniel',
      game: 'Calm the Lions',
      verse: "My God sent his angel and shut the lions' mouths.",
      ref: 'Daniel 6:22',
      titles: ['Daniel prays', 'The den door', 'Calm lions', 'The lions sleep, Daniel is safe'],
      haz: [['pillar'], ['vine'], ['burst'], ['gust']],
      names: [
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
      base: 'sc-jonah',
      fall: 'jonah',
      game: 'Big Fish',
      verse: 'God, you are kind and merciful.',
      ref: 'Jonah 4:2',
      titles: ['Jonah runs away', 'A big kind fish', 'Swimming to shore', 'Nineveh is forgiven'],
      haz: [['storm'], ['burst'], ['bird', 'burst'], ['gust']],
      names: [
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
      base: 'sc-beth',
      fall: 'beth',
      game: 'Follow the Star',
      verse: 'Today a Savior was born for you. He is Christ the Lord.',
      ref: 'Luke 2:11',
      titles: ['The road to Bethlehem', 'Follow the star', 'The star grows', 'The manger and the star'],
      haz: [['gust'], ['pillar'], ['bird'], ['gust']],
      names: [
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
  packs.forEach((p, i) => {
    const L = LEVELS[i + 1];
    L.game = p.game;
    L.verseLine = p.verse;
    L.verseRef = p.ref;
    L.scenes = p.titles.map((title, s) => ({
      m0: s * 1250,
      m1: s === 3 ? 5000 : (s + 1) * 1250,
      key: p.base + '-' + (s + 1),
      fall: p.fall,
      title,
      haz: p.haz[s],
    }));
    L.endSrc = 'art/' + p.base + '-4.webp';
    L.catalog = {
      need: 0,
      items: p.names.map((name, n) => {
        const shape = SHAPES[n % SHAPES.length];
        const tier = n >= 14 ? 'rare' : n >= 10 ? 'uncommon' : 'common';
        return {
          id: L.key + n,
          name,
          tier,
          w: [1, 1, 1, 1],
          text: name + " is part of God's story.",
          verse: p.verse + ' (' + p.ref + ')',
          draw: (g, x, y, s) => drawTreasure(g, x, y, s, shape),
        };
      }),
    };
    L.scenes.forEach((sc) => {
      IMG[sc.key] = loadArt('art/' + sc.key + '.webp');
    });
  });
}

function sceneKey(sc) {
  if (!sc) return '';
  const im = IMG[sc.key];
  if (im && im.complete && im.naturalWidth > 0) return sc.key;
  return sc.fall || sc.key;
}

export function storyMeters() {
  if (game.st === 'cut') return LEVEL_M - 30;
  return game.P ? metersOf(Math.max(0, game.P.x)) : 0;
}

export function paintStoryScene() {
  const flying =
    game.st === 'fly' ||
    game.st === 'aim' ||
    game.st === 'cut' ||
    game.st === 'bump' ||
    game.st === 'skid' ||
    game.st === 'pause';
  if (!flying || game.cur < 1 || !LEVELS[game.cur] || !LEVELS[game.cur].scenes) return false;
  const info = sceneAt(game.cur, storyMeters());
  if (!info) return false;
  drawBackdrop(game.cur, info.fade ? 1 - info.fade : 1, sceneKey(info.s));
  if (info.next && info.fade > 0.01) drawBackdrop(game.cur, info.fade, sceneKey(info.next));
  return true;
}

export function placeStoryHaz(id) {
  const L = LEVELS[id],
    span = GY - flightTop();
  L.scenes.forEach((sc, si) => {
    const kinds = sc.haz || ['gust'];
    const a = sc.m0 + 150,
      b = Math.min(sc.m1 - 40, LEVEL_M - 760);
    let m = a,
      step = 0;
    while (m < b) {
      const k = kinds[step % kinds.length];
      const x = m * M;
      if (k === 'storm') {
        const y = bandY(0.1);
        game.things.push({
          k: 'storm',
          x,
          y,
          phase: m * 0.01,
          period: 3.2,
          warn: 1,
          bolt: 0.42,
          boltLen: Math.max(90, bandY(0.62) - y),
        });
      } else if (k === 'gust')
        game.things.push({
          k: 'gust',
          x,
          y: bandY(0.38 + (m % 3) * 0.12),
          w: 170,
          pow: m % 2 ? 1 : -1,
          sand: 1,
        });
      else if (k === 'deb')
        game.things.push({
          k: 'deb',
          x,
          y: bandY(0.86),
          y0: bandY(0.86),
        });
      else if (k === 'heat')
        game.things.push({
          k: 'heat',
          x,
          h: span * 0.36,
          phase: m * 0.02,
        });
      else if (k === 'hawk' || k === 'bird') {
        const y = bandY(0.28);
        game.things.push({
          k,
          x0: x,
          x,
          y0: y,
          y,
          phase: m * 0.03,
          amp: span * 0.08,
        });
      } else if (k === 'fall')
        game.things.push({
          k: 'fall',
          x,
          y0: bandY(0.34),
          phase: m * 0.02,
          period: 3.1,
          warn: 1,
          amp: span * 0.1,
        });
      else if (k === 'burst')
        game.things.push({
          k: 'burst',
          kind: 'spray',
          x,
          y: bandY(0.42),
          phase: m * 0.02,
          period: 3.3,
          warn: 1,
          hit: 0.45,
        });
      else if (k === 'curl')
        game.things.push({
          k: 'curl',
          x,
          y: bandY(0.55),
          phase: m * 0.02,
          amp: span * 0.08,
        });
      else if (k === 'flag')
        game.things.push({
          k: 'flag',
          x,
          y: bandY(0.36),
          phase: m * 0.04,
          len: span * 0.22,
        });
      else if (k === 'pillar')
        game.things.push({
          k: 'pillar',
          kind: 'obelisk',
          x,
          h: span * 0.42,
        });
      else if (k === 'vine')
        game.things.push({
          k: 'vine',
          x,
          y0: bandY(0.05),
          phase: m * 0.02,
          len: span * 0.32,
        });
      else
        game.things.push({
          k: 'gust',
          x,
          y: bandY(0.45),
          w: 150,
          pow: 1,
        });
      m += Math.max(280, 540 - si * 30);
      step++;
    }
  });
}

export function placeStoryCols(id) {
  const L = LEVELS[id];
  if (!L || !L.catalog) return;
  let n = 0;
  L.catalog.items.forEach((it, i) => {
    const si = Math.min(3, (i / 4) | 0),
      sc = L.scenes[si];
    let m = sc.m0 + 180 + (i % 4) * 240;
    if (m > sc.m1 - 100) m = sc.m0 + 200 + (i % 3) * 160;
    game.things.push(makeCol(m * M, bandY(0.2 + (n++ % 3) * 0.24), it.id));
  });
  for (let k = 0; k < 4; k++) {
    const it = L.catalog.items[k];
    game.things.push(makeCol((700 + k * 900) * M, bandY(0.62), it.id));
  }
}

export function drawLandmarkFinish() {
  const sc = LEVELS[game.cur] && LEVELS[game.cur].scenes && LEVELS[game.cur].scenes[3];
  const im = sc && IMG[sc.key];
  if (!ready(im)) return false;
  const sw = worldW(),
    top = -vOff(),
    vh = worldH();
  const sca = Math.max(sw / im.width, vh / im.height),
    dw = im.width * sca,
    dh = im.height * sca;
  X.save();
  X.drawImage(im, (sw - dw) / 2, top + (vh - dh) / 2, dw, dh);
  X.fillStyle = 'rgba(246,237,212,.94)';
  const tw = Math.min(sw - 40, 520);
  X.fillRect((sw - tw) / 2, top + vh - 78, tw, 52);
  X.fillStyle = '#5a3b16';
  X.font = 'bold 30px Palatino,Georgia,serif';
  X.textAlign = 'center';
  X.fillText(sc.title, sw / 2, top + vh - 44);
  X.restore();
  X.textAlign = 'left';
  return true;
}

export function drawApproachMark() {
  if (
    PAN[game.cur] ||
    game.cur < 1 ||
    !game.P ||
    game.st === 'cut' ||
    game.st === 'pause' ||
    game.st === 'menu'
  )
    return;
  const m = metersOf(game.P.x);
  if (m < 3300) return;
  const sc = LEVELS[game.cur].scenes && LEVELS[game.cur].scenes[3];
  const im = sc && IMG[sc.key];
  if (!ready(im)) return;
  const u = Math.min(1, (m - 3300) / 1500);
  const w = Math.min(worldW() * 1.05, 520 + u * 980),
    h = (w * im.height) / im.width,
    x = (LEVEL_M - 20) * M;
  X.save();
  X.globalAlpha = 0.2 + 0.8 * u;
  X.drawImage(im, x - game.cam - w * 0.62, GY - h + 6, w, h);
  X.restore();
}

function drawShuriken(x, y, s, rot) {
  X.save();
  X.translate(x, y);
  X.rotate(rot);
  X.fillStyle = '#e4e7ee';
  X.strokeStyle = '#5c6570';
  X.lineWidth = 2;
  X.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      r = i % 2 ? s * 0.32 : s;
    i ? X.lineTo(Math.cos(a) * r, Math.sin(a) * r) : X.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  X.closePath();
  X.fill();
  X.stroke();
  X.fillStyle = '#9aa3b0';
  X.beginPath();
  X.arc(0, 0, s * 0.2, 0, 7);
  X.fill();
  X.strokeStyle = '#6a7380';
  X.stroke();
  X.restore();
}

export function drawNinjaTrail() {
  if (game.trail.length < 2 || game.st !== 'fly') return;
  X.save();
  game.trail.forEach((p, i) => {
    const spin = game.t * 0.45 + i * 0.9,
      back = 16 + (game.trail.length - i) * 14,
      s = 8 + (i / game.trail.length) * 18;
    drawShuriken(p.x - game.cam - back, p.y + Math.sin(spin) * 12, s, spin);
  });
  X.restore();
}

export function buildStoryLevels() {
  bootStory();
  hookInk();
}
