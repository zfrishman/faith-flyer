// The journey map, which is also the home screen: a winding path of ten stops, one per story, in
// play order. A story is only shown once the player has reached it: the ones still to come are
// clouds, so the map is uncovered as the journey goes on. It sits under a small banner and above three doors (Workshop, Collection, Games).
// Each stop is built from its level record; the layout (two rows on a tablet, one sideways-
// scrolling row on a phone) is all in css/map.css. This file only builds the stops, draws the
// trail through wherever the CSS put them, brings the stop to play next into view, and flies
// the plane along the trail to a story that has just been opened.
import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS, chaptersOf, tierNeeded } from '../data/levels.js';
import { PLANES, tierPlane, planePic } from '../data/planes.js';
import { CHEST_SVG, GAMES_SVG, TOOL_SVG } from './svg.js';
import {
  G,
  bestMedal,
  bestScore,
  bestStars,
  chapterDone,
  chosenDifficulty,
  maxStars,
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

/**
 * A story told in chapters shows one pip for each: gold once that chapter's gate has been
 * reached, a ring for the one to fly next, pale for those still closed.
 */
function chapterPips(i) {
  const n = chaptersOf(i),
    open = openChapter(i);
  if (n < 2) return '';
  let html = '';
  for (let c = 0; c < n; c++)
    html += `<i class="${chapterDone(i, c) ? 'done' : c === open ? 'now' : ''}"></i>`;
  return `<span class="stopchaps" aria-hidden="true">${html}</span>`;
}

/** The level the big Play button starts: the newest story the player has opened. */
function nextLevel() {
  return Math.max(0, Math.min(LEVELS.length - 1, G.open | 0));
}

/**
 * What a finished stop shows as earned: its three stars on the chosen difficulty, in that
 * difficulty's metal, and the best score.
 */
function starsLine(i) {
  const d = chosenDifficulty(),
    n = chaptersOf(i);
  if (n > 1) {
    // A story in chapters: its pips, and its stars out of three a chapter.
    const have = bestStars(i);
    return {
      html: `${chapterPips(i)}<span class="stopsum">${STAR}<b>${have}</b> of ${maxStars(i)}</span>`,
      text: `${have} of ${maxStars(i)} stars`,
    };
  }
  const bits = starBits(i),
    got = [1, 2, 4].filter((b) => bits & b).length,
    best = bestScore(i);
  return {
    html:
      `<span class="stopstars medal${d.medal}">` +
      [1, 2, 4].map((b) => `<i class="${bits & b ? 'on' : ''}">${STAR}</i>`).join('') +
      `</span>${bits & 8 ? '<span class="stopsticker" data-sticker="on">🏅</span>' : ''}${best ? `<span class="stopbest">Best ${best} ✨</span>` : ''}`,
    text: `${got} of 3 stars on ${d.name}${bits & 8 ? ', every blessing found' : ''}${best ? `, best score ${best}` : ''}`,
  };
}

function stopHtml(L, i, next, cols) {
  const done = storyDone(i);
  const locked = i > G.open;
  // A story that is open but asks for a stronger plane than the best one bought.
  const short = !locked && !planeFits(i),
    need = PLANES[tierPlane(tierNeeded(i))];
  const state = locked ? 'lock' : short ? 'short' : i === next && !done ? 'next' : done ? 'done' : 'open';
  // Two-row layout: the path runs left to right along the top, then back along the bottom.
  const row = Math.floor(i / cols);
  const col = row % 2 ? cols - (i % cols) : (i % cols) + 1;
  let info, label;
  if (locked) {
    // Not reached yet: a cloud. The very next one wears a question mark; what it is stays a surprise.
    const near = i === (G.open | 0) + 1;
    return (
      `<div class="mapstop fog${near ? ' near' : ''}" style="--i:${i + 1};--r:${row + 1};--c:${col};--z:${col % 2}">` +
      `<button type="button" class="mapnode" data-level="${i}" aria-disabled="true" aria-label="A story still hidden. Finish ${esc(LEVELS[G.open | 0].n)} to find it.">` +
      `<span class="stoppic">${CLOUD}${near ? '<b class="stopq">?</b>' : ''}</span>` +
      `<span class="stopname">${near ? '? ? ?' : ''}</span><span class="stopinfo"></span></button></div>`
    );
  } else if (short) {
    info = `<span class="stopinfo stopneed"><img alt="" src="${planePic(need)}">Needs the ${esc(need.name)}</span>`;
    label = `${L.n}. Needs a stronger plane: the ${need.name}.`;
  } else if (state === 'next' || state === 'open') {
    const chaps = chaptersOf(i),
      at = openChapter(i);
    info = `<span class="stopinfo stopgo">${PLAY}Play</span>${chaps > 1 ? `<span class="stopinfo">${chapterPips(i)}</span>` : ''}`;
    label = chaps > 1 ? `Play ${L.n}, chapter ${at + 1} of ${chaps}` : `Play ${L.n}`;
  } else {
    const s = starsLine(i);
    info = `<span class="stopinfo">${s.html}</span>`;
    label = `${L.n}. Finished. ${s.text}. Play again.`;
  }
  const plane = i === next ? `<img class="stopplane" alt="" src="${planePic(PLANES[G.fly | 0])}">` : '';
  return (
    `<div class="mapstop ${state}" style="--i:${i + 1};--r:${row + 1};--c:${col};--z:${col % 2}">` +
    `<button type="button" class="mapnode" data-level="${i}" ${locked ? 'aria-disabled="true"' : ''} aria-label="${esc(label)}">` +
    `<span class="stoppic" style="--ink:${L.ink}"><img alt="" loading="lazy" decoding="async" src="art/map/${L.key}.webp">` +
    `<b class="stopnum">${i + 1}</b>${done ? `<span class="stopbadge medal${bestMedal(i) || 2}">${STAR}</span>` : ''}${locked ? `<span class="stopbadge">${LOCK}</span>` : ''}` +
    // The lock a stop wears while the plane is still on its way there (see flyTo).
    `${i === next && !done ? `<span class="stopbadge stopkey">${LOCK}</span>` : ''}${plane}</span>` +
    `<span class="stopname">${esc(L.n)}</span>${info}</button></div>`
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
  const reach = t.at[Math.min(t.at.length - 1, G.open | 0)] || 0,
    // The trail is drawn as far as the first cloud, and no farther.
    seen = t.at[Math.min(t.at.length - 1, (G.open | 0) + 1)] || 0;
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
    const i = +stop.dataset.level;
    // A story that can be flown: its page comes first (what is done, what is left, what it is about).
    if (i <= G.open && planeFits(i)) return openBriefing(i);
    if (i <= G.open) {
      // Open, but the plane is not strong enough: say which plane is, and offer the Workshop.
      SFX.click();
      toast(`${LEVELS[i].n} needs a stronger plane: the ${PLANES[tierPlane(tierNeeded(i))].name}`, 2600);
      stop.classList.remove('nope');
      void stop.offsetWidth;
      stop.classList.add('nope');
      return;
    }
    // A place still to come: say what uncovers it (not what it is), and give the stop a little shake.
    SFX.click();
    toast(`Finish ${LEVELS[G.open | 0].n} to see what comes next`, 2400);
    stop.classList.remove('nope');
    void stop.offsetWidth;
    stop.classList.add('nope');
    return;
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
  const next = nextLevel();
  const cols = Math.ceil(LEVELS.length / 2);
  const finished = LEVELS.filter((L, i) => storyDone(i)).length;
  const plane = planePic(PLANES[G.fly | 0] || PLANES[0]);
  if (!$('homeplane').src.endsWith(plane)) $('homeplane').src = plane;
  $('homebless').textContent = G.b | 0;
  // (how many stars there are in all is not said: it would give away how far the journey goes)
  $('homestories').innerHTML = `${STAR}<b>${totalStars()}</b><span> stars</span>`;
  $('homestories').setAttribute('aria-label', `${totalStars()} stars; ${finished} stories finished`);
  $('mapbody').innerHTML =
    `<div class="maptrack"><div class="mapway" style="--cols:${cols};--n:${LEVELS.length}"><svg class="maptrail" aria-hidden="true"></svg>` +
    LEVELS.map((L, i) => stopHtml(L, i, next, cols)).join('') +
    `</div></div><div class="mapbar">` +
    roomHtml('shop', 'Workshop', 'b', TOOL_SVG) +
    roomHtml('col', 'Collection', '', CHEST_SVG) +
    roomHtml('games', 'Games', 'v', GAMES_SVG) +
    `</div>`;
  wireMap();
  centreOn(next);
  drawTrail();
  if (cameFrom >= 0 && cameFrom !== next) flyTo(cameFrom, next);
  cameFrom = -1;
}

/**
 * Goes home, to the map. Give `from` (a story's number) when that story has just been finished
 * and has opened the next one: the plane then flies in from that stop.
 */
export function openMap(from) {
  game.st = 'menu';
  if (window.Wild) Wild.stop();
  SFX.click();
  cameFrom = Number.isInteger(from) && from === nextLevel() - 1 ? from : -1;
  show('map');
}
