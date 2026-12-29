// The journey map, which is also the home screen: one winding trail that scrolls sideways. Each
// story is a piece of land with its name on a flag, and on it a stop for each of its chapters
// (a story not told in chapters has one stop). A story is only shown once the player has
// reached it; after the last one shown stands a cloud, so the map is uncovered as the journey
// goes on. It sits under a small banner and above three doors (Workshop, Collection, Games).
// The layout is all in css/map.css. This file only builds the stops, draws the
// trail through wherever the CSS put them, brings the stop to play next into view, and flies
// the plane along the trail to a story that has just been opened.
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS, chapterOf, chaptersOf, tierNeeded } from '../data/levels.js';
import { PLANES, tierPlane, planePic } from '../data/planes.js';
import { CHEST_SVG, GAMES_SVG, TOOL_SVG } from './svg.js';
import {
  G,
  bestMedal,
  bestStars,
  chapterDone,
  chosenDifficulty,
  openChapter,
  planeFits,
  starBits,
  totalStars,
} from '../core/save.js';
import { SFX } from '../core/audio.js';
import { show, toast } from './hud.js';
import { openCol } from './collection.js';
import { openShop } from './shop.js';
import { openBriefing } from './briefing.js';
import { openMinis } from '../minigames/feel.js';

const STAR =
  '<svg class="mapstar" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.8 9.2l7.1-.9z"/></svg>';
const LOCK =
  '<svg class="maplock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11.5" rx="3"/></svg>';
const PLAY =
  '<svg class="mapplay" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** True once story `i` has been flown to its finish. */
function storyDone(i) {
  return i < G.open || (G.stories || []).includes(LEVELS[i].key);
}

/** A cloud, for a story not yet reached. */
const CLOUD =
  '<svg class="mapcloud" viewBox="0 0 64 44" aria-hidden="true"><path d="M17 40a13 13 0 0 1-2-25.8A17 17 0 0 1 47.6 11 14.5 14.5 0 0 1 49 40z"/></svg>';

/** The level the big Play button starts: the newest story the player has opened. */
function nextLevel() {
  return Math.max(0, Math.min(LEVELS.length - 1, G.open | 0));
}

/**
 * Every stop on the map so far, in the order they are flown: one for each chapter of each
 * story reached (a story not told in chapters is one stop).
 */
function stopList() {
  const out = [];
  for (let i = 0; i <= nextLevel(); i++) for (let c = 0; c < chaptersOf(i); c++) out.push({ i, c });
  return out;
}

/** Where stop (story `i`, chapter `c`) stands in `stopList()`. */
const stopAt = (i, c) => stopList().findIndex((s) => s.i === i && s.c === c);

/** The stop to fly next: the newest chapter of the newest story. */
function nextStop() {
  const i = nextLevel();
  return Math.max(0, stopAt(i, Math.max(0, openChapter(i))));
}

/** What a finished stop shows as earned: its three stars on the chosen difficulty, and its sticker. */
function starsLine(i, c) {
  const d = chosenDifficulty(),
    bits = starBits(i, d.id, c),
    got = [1, 2, 4].filter((b) => bits & b).length;
  return {
    html:
      `<span class="stopstars medal${d.medal}">` +
      [1, 2, 4].map((b) => `<i class="${bits & b ? 'on' : ''}">${STAR}</i>`).join('') +
      `${bits & 8 ? '<span class="stopsticker" data-sticker="on">🏅</span>' : ''}</span>`,
    text: `${got} of 3 stars on ${d.name}${bits & 8 ? ', every blessing found' : ''}`,
  };
}

/** One stop: chapter `c` of story `i`, the `k`th stop on the map. */
function stopHtml(i, c, k, next) {
  const L = LEVELS[i],
    C = chapterOf(i, c),
    chaps = chaptersOf(i),
    name = C ? C.n : L.n;
  // (a story finished before chapters were kept has every chapter's gate behind it)
  const done = chaps > 1 ? i < (G.open | 0) || chapterDone(i, c) : storyDone(i);
  const shut = c > openChapter(i);
  // A story that is open but asks for a stronger plane than the best one bought.
  const short = !planeFits(i),
    need = PLANES[tierPlane(tierNeeded(i))];
  const state = shut ? 'lock' : short ? 'short' : k === next && !done ? 'next' : done ? 'done' : 'open';
  let info, label;
  if (shut) {
    info = `<span class="stopinfo">${LOCK}</span>`;
    label = `${name}. Finish the chapter before to open it.`;
  } else if (short) {
    info = `<span class="stopinfo stopneed"><img alt="" src="${planePic(need)}">Needs the ${esc(need.name)}</span>`;
    label = `${name}. Needs a stronger plane: the ${need.name}.`;
  } else if (!done) {
    info = `<span class="stopinfo stopgo">${PLAY}Play</span>`;
    label = `Play ${name}`;
  } else {
    const s = starsLine(i, c);
    info = `<span class="stopinfo">${s.html}</span>`;
    label = `${name}. Finished. ${s.text}. Play again.`;
  }
  const plane = k === next ? `<img class="stopplane" alt="" src="${planePic(PLANES[G.fly | 0])}">` : '';
  const pic = (C && C.pic) || L.key;
  return (
    `<div class="mapstop ${state}" style="--z:${k % 2}">` +
    `<button type="button" class="mapnode" data-level="${i}" data-chapter="${c}" ${shut ? 'aria-disabled="true"' : ''} aria-label="${esc(label)}">` +
    `<span class="stoppic" style="--ink:${L.ink}"><img alt="" loading="lazy" decoding="async" src="art/map/${pic}.webp">` +
    `${chaps > 1 ? `<b class="stopnum">${c + 1}</b>` : ''}${done ? `<span class="stopbadge medal${chaps > 1 ? (starBits(i, 'brave', c) & 1 ? 3 : 2) : bestMedal(i) || 2}">${STAR}</span>` : ''}` +
    // The lock a stop wears while the plane is still on its way there (see flyTo).
    `${k === next && !done ? `<span class="stopbadge stopkey">${LOCK}</span>` : ''}${plane}</span>` +
    `${chaps > 1 ? `<span class="stopname">${esc(name)}</span>` : ''}${info}</button></div>`
  );
}

/**
 * A story on the map: its own piece of land, with its name on a flag and a stop for each of
 * its chapters along the trail.
 */
function landHtml(i, from, next) {
  const L = LEVELS[i];
  let stops = '';
  for (let c = 0; c < chaptersOf(i); c++) stops += stopHtml(i, c, from + c, next);
  const have = bestStars(i);
  return (
    `<section class="mapland${i === nextLevel() ? ' here' : ''}" data-story="${i}" style="--ink:${L.ink}">` +
    `<h3 class="landname"><b>${i + 1}</b><span>${esc(L.n)}</span>${have ? `<em>${STAR}${have}</em>` : ''}</h3>` +
    `<div class="landstops">${stops}</div></section>`
  );
}

/** The story still to come: a cloud. What it is stays a surprise. */
function fogHtml(k) {
  return (
    `<section class="mapland fog"><h3 class="landname">&nbsp;</h3><div class="landstops">` +
    `<div class="mapstop fog near" style="--z:${k % 2}">` +
    `<button type="button" class="mapnode" data-level="${nextLevel() + 1}" aria-disabled="true" aria-label="A story still hidden. Finish ${esc(LEVELS[nextLevel()].n)} to find it.">` +
    `<span class="stoppic">${CLOUD}<b class="stopq">?</b></span><span class="stopinfo">? ? ?</span></button></div></div></section>`
  );
}

// ---- the trail ----

/** A smooth line through `pts` (Catmull-Rom), as SVG path data, from point `first` to point `last`. */
function smoothPath(pts, last, first = 0) {
  let d = `M${pts[first].x.toFixed(1)} ${pts[first].y.toFixed(1)}`;
  for (let i = first; i < Math.min(last, pts.length - 1); i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      e = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${(b.x + (c.x - a.x) / 6).toFixed(1)} ${(b.y + (c.y - a.y) / 6).toFixed(1)} ${(c.x - (e.x - b.x) / 6).toFixed(1)} ${(c.y - (e.y - b.y) / 6).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
  }
  return d;
}

/**
 * The points the trail runs through: the middle of every stop's picture, wherever the layout
 * put it. `at[i]` is the index in `pts` of stop `i`. Null while the map is not laid out.
 */
function trailPoints() {
  const way = document.querySelector('#mapc .mapway');
  if (!way || !way.offsetWidth) return null;
  const box = way.getBoundingClientRect();
  const pts = [],
    at = [];
  way.querySelectorAll('.stoppic').forEach((pic) => {
    const r = pic.getBoundingClientRect();
    if (!r.width) return; // (a story not on the map yet)
    const p = { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    const q = pts[pts.length - 1];
    // Where the path turns back on itself (two stops one above the other), swing out wide.
    if (q && Math.abs(p.x - q.x) < Math.abs(p.y - q.y) * 0.5) {
      const out = p.x > box.width / 2 ? 1 : -1;
      const room = out > 0 ? box.width - p.x : p.x;
      pts.push({ x: p.x + out * Math.max(0, Math.min(room - 14, r.width * 0.62)), y: (p.y + q.y) / 2 });
    }
    pts.push(p);
    at.push(pts.length - 1);
  });
  return { way, box, pts, at };
}

/** Draws the trail, bright as far as the newest open stop. */
function drawTrail() {
  const t = trailPoints();
  const svg = t && t.way.querySelector('.maptrail');
  if (!svg || t.pts.length < 2) return;
  const reach = t.at[Math.min(t.at.length - 1, nextStop())] || 0,
    // The trail is drawn as far as the cloud, and no farther.
    seen = t.at[t.at.length - 1] || 0;
  svg.setAttribute('width', t.box.width);
  svg.setAttribute('height', t.box.height);
  const all = smoothPath(t.pts, seen);
  svg.innerHTML =
    `<path class="trailbed" d="${all}"/><path class="traildots" d="${all}"/>` +
    (reach > 0 ? `<path class="traildone" d="${smoothPath(t.pts, reach)}"/>` : '');
}

const TRAVEL_MS = 1100;

/**
 * A story has just been finished: the plane flies along the trail from stop `from` to the stop
 * it now waits at, which stays locked until the plane lands and then pops open. With
 * "reduce motion" switched on the plane is simply there.
 */
function flyTo(from, to) {
  const stops = document.querySelectorAll('#mapc .mapstop');
  const stop = stops[to],
    plane = stop && stop.querySelector('.stopplane');
  const t = trailPoints();
  if (!plane || !plane.animate || !t || !stops[from] || from === to) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Measure the trail between the two stops, and step the plane along it.
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const a = Math.min(t.at[from], t.at[to]),
    b = Math.max(t.at[from], t.at[to]);
  path.setAttribute('d', smoothPath(t.pts, b, a));
  const len = path.getTotalLength(),
    back = t.at[from] > t.at[to],
    end = t.pts[t.at[to]],
    flip = end.x < t.pts[t.at[from]].x - 40 ? ' scaleX(-1)' : '';
  // The plane rests beside its stop, not on the middle of it. In flight its own middle follows
  // the trail, and it eases over to its resting place as it comes in.
  const r = plane.getBoundingClientRect();
  const rest = { x: r.left + r.width / 2 - t.box.left - end.x, y: r.top + r.height / 2 - t.box.top - end.y };
  const frames = [];
  for (let i = 0; i <= 24; i++) {
    const p = path.getPointAtLength(((back ? 24 - i : i) / 24) * len),
      off = 1 - (i / 24) ** 2;
    // Where the trail swings out wide at the turn, keep the whole plane on the map.
    const x = Math.max(r.width / 2, Math.min(t.box.width - r.width / 2, p.x));
    frames.push({
      transform: `translate(${(x - end.x - rest.x * off).toFixed(1)}px,${(p.y - end.y - rest.y * off).toFixed(1)}px)${flip}`,
    });
  }
  stop.classList.add('arriving');
  plane.classList.add('travel');
  const land = () => {
    plane.classList.remove('travel');
    stop.classList.remove('arriving');
    stop.classList.add('arrived');
    if (stop.isConnected && $('map').classList.contains('on')) SFX.pair();
  };
  const fly = plane.animate(frames, {
    duration: TRAVEL_MS,
    delay: 250,
    easing: 'ease-in-out',
    fill: 'backwards',
  });
  fly.onfinish = land;
  fly.oncancel = land;
}

/** Scrolls a sideways map so that stop `i` sits in the middle of the screen. */
function centreOn(i) {
  const track = document.querySelector('#mapc .maptrack');
  const stop = track && track.querySelectorAll('.mapstop')[i];
  if (!stop) return;
  const t = track.getBoundingClientRect(),
    s = stop.getBoundingClientRect();
  track.scrollLeft += s.left + s.width / 2 - (t.left + t.width / 2);
}

function onMapTap(e) {
  const stop = e.target.closest('[data-level]');
  if (stop) {
    const i = +stop.dataset.level,
      c = +stop.dataset.chapter || 0;
    const nope = (words) => {
      SFX.click();
      toast(words, 2600);
      stop.classList.remove('nope');
      void stop.offsetWidth;
      stop.classList.add('nope');
    };
    // A place still to come: say what uncovers it (not what it is), and give the stop a little shake.
    if (i > G.open) return nope(`Finish ${LEVELS[G.open | 0].n} to see what comes next`);
    // Open, but the plane is not strong enough: say which plane is.
    if (!planeFits(i))
      return nope(`${LEVELS[i].n} needs a stronger plane: the ${PLANES[tierPlane(tierNeeded(i))].name}`);
    if (c > openChapter(i)) return nope(`Finish ${chapterOf(i, c - 1).n} first`);
    // A chapter that can be flown: its page comes first (what is done, what is left, what it is about).
    return openBriefing(i, c);
  }
  const room = e.target.closest('[data-room]');
  if (!room) return;
  if (room.dataset.room === 'col') openCol('map');
  else if (room.dataset.room === 'shop') openShop();
  else openMinis();
}

let wired = false;
/** One listener for the whole map, and a redraw of the trail whenever the screen changes shape. */
function wireMap() {
  if (wired) return;
  wired = true;
  $('mapc').addEventListener('click', onMapTap);
  // A story with no map picture yet shows as a plain coloured stop, not a broken image.
  $('mapc').addEventListener('error', (e) => e.target.tagName === 'IMG' && e.target.remove(), true);
  // Changing the difficulty changes which stars the stops show.
  document.addEventListener('ff-difficulty', () => {
    if ($('mapbody').firstChild && $('map').classList.contains('on')) paintMap();
  });
  if (window.ResizeObserver) new ResizeObserver(drawTrail).observe($('mapc'));
  else addEventListener('resize', drawTrail);
}

/** A door to one of the three rooms: a big picture and one word. */
function roomHtml(room, word, cls, pic) {
  return `<button type="button" class="maproom ${cls}" data-room="${room}">${pic}<span>${word}</span></button>`;
}

// The stop the plane is to fly in from the next time the map is drawn (see openMap), or -1.
let cameFrom = -1;

/**
 * Draws the map into the page: the banner's numbers, the ten stops and the three doors.
 * `show('map')` calls this, so the map is fresh every time it comes up.
 */
export function paintMap() {
  const next = nextStop(),
    list = stopList();
  const finished = LEVELS.filter((L, i) => storyDone(i)).length;
  const plane = planePic(PLANES[G.fly | 0] || PLANES[0]);
  if (!$('homeplane').src.endsWith(plane)) $('homeplane').src = plane;
  $('homebless').textContent = G.b | 0;
  // (how many stars there are in all is not said: it would give away how far the journey goes)
  $('homestories').innerHTML = `${STAR}<b>${totalStars()}</b><span> stars</span>`;
  $('homestories').setAttribute('aria-label', `${totalStars()} stars; ${finished} stories finished`);
  let lands = '';
  for (let i = 0; i <= nextLevel(); i++) lands += landHtml(i, stopAt(i, 0), next);
  if (nextLevel() < LEVELS.length - 1) lands += fogHtml(list.length);
  $('mapbody').innerHTML =
    `<div class="maptrack"><div class="mapway"><svg class="maptrail" aria-hidden="true"></svg>${lands}</div></div><div class="mapbar">` +
    roomHtml('shop', 'Workshop', 'b', TOOL_SVG) +
    roomHtml('col', 'Collection', '', CHEST_SVG) +
    roomHtml('games', 'Games', 'v', GAMES_SVG) +
    `</div>`;
  wireMap();
  centreOn(next);
  drawTrail();
  if (cameFrom >= 0 && cameFrom === next - 1) flyTo(cameFrom, next);
  cameFrom = -1;
}

/**
 * Goes home, to the map. Give the story (and chapter) just finished when it has opened the
 * next stop: the plane then flies there from the stop it was at.
 */
export function openMap(story, chapter) {
  game.st = 'menu';
  if (window.Wild) Wild.stop();
  SFX.click();
  cameFrom = Number.isInteger(story)
    ? stopAt(story, chapter == null ? chaptersOf(story) - 1 : chapter | 0)
    : -1;
  show('map');
}
