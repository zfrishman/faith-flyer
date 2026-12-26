import { game } from '../core/state.js';
import { $ } from '../core/view.js';
import { LEVELS } from '../data/levels.js';
import { PLANES } from '../data/planes.js';
import { G, ownsPlane, save } from '../core/save.js';
import { show } from '../ui/hud.js';
import { openMinis } from '../minigames/feel.js';
export const WILD3 = [
  {
    id: 'eden',
    title: '3-D Garden of Eden',
    need: 'beth',
    lock: 'Finish Bethlehem to open this garden',
    verse: 'And God saw every thing that he had made, and, behold, it was very good.',
    ref: 'Genesis 1:31',
    win: 'It was very good',
    lose: 'The garden is still ahead',
    tale: 'God made a garden with a river, fruit trees, flowers, and gentle animals. He looked at all of it and saw that it was very good.',
  },
  {
    id: 'noah',
    title: "3-D Noah's Ark",
    need: 'noah',
    lock: "Finish Noah's Ark to open this flight",
    verse: 'I have set my rainbow in the clouds.',
    ref: 'Genesis 9:13',
    win: 'God kept them safe',
    lose: 'The ark is still ahead',
    tale: 'God kept Noah, his family, and the animals safe. Then God put a rainbow in the sky as his promise.',
  },
  {
    id: 'abr',
    title: '3-D Abraham',
    need: 'abr',
    lock: 'Finish Abraham to open this flight',
    verse: 'Count the stars. So shall your family be.',
    ref: 'Genesis 15:5',
    win: 'As many as the stars',
    lose: 'The stars are still ahead',
    tale: 'God promised Abraham a family as many as the stars. Abraham believed God.',
  },
  {
    id: 'joseph',
    title: '3-D Joseph',
    need: 'joseph',
    lock: 'Finish Joseph to open this flight',
    verse: 'You meant to hurt me, but God used it for good.',
    ref: 'Genesis 50:20',
    win: 'God used it for good',
    lose: 'The storehouse is still ahead',
    tale: 'Joseph saved grain and fed many people. God stayed with him and used a hard day for good.',
  },
  {
    id: 'redsea',
    title: '3-D Red Sea',
    need: 'redsea',
    lock: 'Finish Red Sea to open this flight',
    verse: 'The Lord will fight for you. You can be still.',
    ref: 'Exodus 14:14',
    win: 'A dry path through the sea',
    lose: 'The dry path is still ahead',
    tale: 'God opened a dry path through the sea. The people walked through, and God kept them safe.',
  },
];
let wildTheme = 'eden';
function storyDone(key) {
  const i = LEVELS.findIndex((L) => L.key === key);
  return (G.stories || []).includes(key) || ((G.lb || [])[i] || 0) >= 5000 || (i >= 0 && G.open > i);
}
export function wildUnlocked(id) {
  id = id || 'eden';
  if (id === 'eden') return (G.stories || []).includes('beth') || ((G.lb || [])[9] || 0) >= 5000;
  const meta = WILD3.find((x) => x.id === id);
  return !!(meta && storyDone(meta.need));
}
export function wildSave(id) {
  if (id === 'eden') {
    if (!G.wild)
      G.wild = {
        best: 0,
        done: 0,
      };
    return G.wild;
  }
  if (!G.wild3) G.wild3 = {};
  if (!G.wild3[id])
    G.wild3[id] = {
      best: 0,
      done: 0,
    };
  return G.wild3[id];
}
export function gardenUps() {
  const up = (G && G.up) || {};
  return {
    wings: up.wings | 0,
    engine: up.engine | 0,
    fuel: up.fuel | 0,
    launch: up.launch | 0,
  };
}
export function wildChip(k) {
  const h = $('wildhint');
  if (!h) return;
  h.hidden = false;
  const meta = WILD3.find((x) => x.id === wildTheme) || WILD3[0];
  h.textContent =
    k === 'wings'
      ? 'Drag — the plane follows your finger'
      : k === 'bless'
        ? meta.id === 'eden'
          ? 'Gold fruit adds blessings'
          : 'Gold blessings along the way'
        : 'Pull back and let go';
}
function wildPlaneChoices() {
  const owned = Math.max(0, G.owned | 0);
  const picks = [];
  const add = (i) => {
    i = ownsPlane(i | 0) ? i | 0 : owned;
    if (!picks.includes(i)) picks.push(i);
  };
  add(G.fly | 0);
  add(0);
  add(owned);
  for (let i = owned; i >= 0 && picks.length < 3; i--) add(i);
  return picks.slice(0, 3);
}
export function openWildPick(id) {
  if (!wildUnlocked(id)) return;
  wildTheme = id || 'eden';
  loadWild().catch(() => {});
  const meta = WILD3.find((x) => x.id === wildTheme) || WILD3[0];
  const picks = wildPlaneChoices();
  $('notec').innerHTML =
    `<h2>${meta.title}</h2><p>Pick a plane you already unlocked. It looks the same as in the workshop.</p><div class="planepick">${picks
      .map((i) => {
        const p = PLANES[i];
        return `<button type="button" class="${i === (G.wildPlane | 0) ? 'g' : ''}" onclick="chooseWildPlane(${i})"><img alt="" src="${p.src}"><b>${p.name}</b></button>`;
      })
      .join('')}</div><button type="button" onclick="openMinis()">Back</button>`;
  show('note');
}
let wildLoading = null;

/** Fetches the 3-D flight code once. Safe to call early to warm it up. */
function loadWild() {
  if (!wildLoading) {
    wildLoading = import('./wild3d.js').catch((e) => {
      wildLoading = null;
      throw e;
    });
  }
  return wildLoading;
}
export function chooseWildPlane(i) {
  G.wildPlane = ownsPlane(i | 0) ? i | 0 : G.owned | 0;
  save();
  startWild(wildTheme);
}
export function startWild(id) {
  if (id) wildTheme = id;
  if (!wildUnlocked(wildTheme)) return;
  if (!window.Wild) {
    // First 3-D flight of the visit: fetch the 3-D code, then start by itself.
    const title = (WILD3.find((x) => x.id === wildTheme) || WILD3[0]).title;
    $('notec').innerHTML =
      `<h2>${title}</h2><p id="wildwait">Getting the 3-D sky ready…</p><button type="button" onclick="openMinis()">Back</button>`;
    show('note');
    loadWild().then(
      () => {
        if ($('wildwait')) startWild(wildTheme);
      },
      () => {
        if ($('wildwait'))
          $('wildwait').textContent = 'The 3-D sky needs a connection the first time. Try again soon.';
      },
    );
    return;
  }
  game.st = 'wild';
  show(null);
  $('slim').style.display = 'none';
  if ($('mgback')) $('mgback').style.display = 'none';
  const src = (PLANES[G.wildPlane | 0] || PLANES[0]).src;
  Wild.start({
    theme: wildTheme,
    planeSrc: src,
  });
}
/** Leaves a 3-D flight for the Games screen, where it was picked. */
export function leaveWild() {
  if (window.Wild) Wild.stop();
  game.st = 'menu';
  openMinis();
}
export function retryWild() {
  if (window.Wild) {
    show(null);
    game.st = 'wild';
    $('slim').style.display = 'none';
    const src = (PLANES[G.wildPlane | 0] || PLANES[0]).src;
    Wild.start({
      theme: wildTheme,
      planeSrc: src,
    });
  }
}
export function wildFinish(won, meters, blessings, themeId) {
  const id = themeId || wildTheme || 'eden';
  wildTheme = id;
  const meta = WILD3.find((x) => x.id === id) || WILD3[0];
  const bag = wildSave(id);
  bag.best = Math.max(bag.best || 0, meters | 0);
  G.b = (G.b || 0) + (blessings | 0);
  if (won) {
    bag.done = 1;
    const storyKey = id === 'eden' ? 'wild' : 'wild-' + id;
    if (!G.stories.includes(storyKey)) G.stories.push(storyKey);
  }
  save();
  const title = won ? meta.win : meta.lose;
  const tale = won ? `<p>${meta.tale}</p>` : `<p>You glided ${meters} meters. Pull back and try again.</p>`;
  $('storyc').innerHTML =
    `<h2>${title}</h2><p><b>${meta.title}</b></p>${tale}<p>Blessings gathered: <b>${blessings | 0}</b> ✨</p><p class="verse">"${meta.verse}"<br><b>— ${meta.ref}</b></p><button class="g xl" type="button" onclick="leaveWild()">Back to Games</button><button class="xl" type="button" onclick="retryWild()">Fly again</button>`;
  show('story');
}
