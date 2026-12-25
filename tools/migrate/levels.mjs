// One-off: fold the per-level tables scattered around the code into data/levels.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import _generate from '@babel/generator';
import prettier from 'prettier';
const generate = _generate.default;
const grab = (file, name) => {
  const src = readFileSync(file, 'utf8');
  const ast = parse(src, { sourceType: 'module' });
  let found;
  const visit = (n) => { if (!n || typeof n !== 'object' || found) return; if (n.type === 'VariableDeclarator' && n.id.name === name) { found = n.init; return; } for (const k in n) if (k !== 'loc') { const v = n[k]; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); } };
  visit(ast.program);
  return (0, eval)('(' + generate(found).code + ')');
};
const S = 'public/src/';
const LEVELS = grab(S + 'data/levels.js', 'LEVELS');
const packs = grab(S + 'flight/story-levels.js', 'packs');
const GATEIM = grab(S + 'flight/finish.js', 'GATEIM'), GATENAME = grab(S + 'flight/finish.js', 'GATENAME');
const PAN = grab(S + 'render/panorama.js', 'PAN');
const treasure = readFileSync(S + 'render/treasure.js', 'utf8');
const inks = treasure.match(/\[\s*((?:'#[0-9a-f]{6}',?\s*){10})\]\[game\.cur \| 0\]/)[1].match(/#[0-9a-f]{6}/g);
const edenScenes = (0, eval)('(' + readFileSync(S + 'data/levels.js', 'utf8').match(/LEVELS\[0\]\.scenes = (\[[\s\S]*?\n  \]);/)[1] + ')');
const img = readFileSync(S + 'core/assets.js', 'utf8');
const gateFile = (k) => img.match(new RegExp(k + ":\\s*loadArt\\('art/(gate-[a-z]+)\\.webp'\\)"))[1];
const panOk = PAN.every((p) => p.length === 3 && p[0].w === 1024 && p[0].step === 1008 && p[1].w === 1024 && p[1].step === 1008 && p[2].w === 564 && p[2].step === 564);
if (!panOk) throw new Error('panoramas are not uniform');
const out = LEVELS.map((L, i) => {
  const p = i ? packs[i - 1] : null;
  const rec = { key: L.key, n: L.n, bg: L.bg, play: L.play, col: L.col, game: p ? p.game : L.game, verse: L.verse, ref: L.ref };
  if (p) { rec.verseLine = p.verse; rec.verseRef = p.ref; }
  if (L.special) rec.special = L.special;
  rec.tale = L.tale;
  rec.ink = inks[i];
  rec.gate = { art: gateFile(GATEIM[i]), name: GATENAME[i] };
  rec.pan = PAN[i][0].src.match(/pan\/([a-z]+)-0/)[1];
  if (p) { rec.art = p.base; rec.fall = p.fall; rec.scenes = p.titles.map((title, s) => ({ title, haz: p.haz[s] })); rec.treasures = p.names; }
  else { rec.scenes = edenScenes; rec.endSrc = 'art/eden-4.webp'; }
  return rec;
});
const head = `// Every story level, in play order. One record is the whole level: to add a story,
// add a record here, its art under art-src/masters, and (optionally) a mini-game.
//
//   key        short id used in save data and art names
//   n          name shown to the player
//   bg         index of the far background painting (see core/assets.js)
//   col        what the level's collectibles are called
//   game       name of the mini-game this story unlocks ('' for none)
//   verse/ref  the Bible verse shown with the story;  verseLine/verseRef: the kid-friendly retelling
//   tale       two short lines telling the story
//   ink        colour used to tint this level's hazards
//   gate       finish gate: art file (without folder or extension) and label
//   pan        name of the scrolling panorama strips: art/pan/<pan>-0..2.webp
//   art        prefix of the four scene paintings: art/<art>-1..4.webp
//   fall       background used while a scene painting is still loading
//   scenes     the four stretches of the flight: a title and the hazards that appear
//   treasures  the sixteen collectibles, most common first
//
// Eden is the tutorial level and is written out in full (its scenes carry fruit, too).
import { LEVEL_M } from './constants.js';

export const LEVELS = ${JSON.stringify(out)};

const SCENE_M = LEVEL_M / 4;

// Fill in what can be worked out from the record: where each scene starts and ends, and art paths.
for (const L of LEVELS) {
  if (!L.art) continue;
  L.scenes = L.scenes.map((sc, s) => ({
    m0: s * SCENE_M,
    m1: (s + 1) * SCENE_M,
    key: L.art + '-' + (s + 1),
    fall: L.fall,
    title: sc.title,
    haz: sc.haz,
  }));
  L.endSrc = 'art/' + L.art + '-4.webp';
}

/** Index of the last level. */
export const LAST_LEVEL = LEVELS.length - 1;

/** The three panorama strips for a level, left to right. */
export function panOf(level) {
  const name = LEVELS[level].pan;
  return [
    { src: \`art/pan/\${name}-0.webp\`, w: 1024, step: 1008 },
    { src: \`art/pan/\${name}-1.webp\`, w: 1024, step: 1008 },
    { src: \`art/pan/\${name}-2.webp\`, w: 564, step: 564 },
  ];
}
`;
const rest = readFileSync(S + 'data/levels.js', 'utf8');
const sceneAt = rest.slice(rest.indexOf('export function sceneAt'));
writeFileSync(S + 'data/levels.js', await prettier.format(head + '\n' + sceneAt, { parser: 'babel', printWidth: 110, singleQuote: true }));
console.log('levels:', out.length, 'inks:', inks.join(' '));
