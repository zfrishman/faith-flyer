import { $, watchResize } from './core/view.js';
import { paintButtonIcons } from './ui/svg.js';
import { attachEdenCatalog } from './data/items.js';
import { closeCol, colBack, itemNote, openCol } from './ui/collection.js';
import { loadCoreArt } from './core/assets.js';
import { loadSavedGame, setDifficulty } from './core/save.js';
import { getDifficulty, mountDifficultySwitch } from './ui/difficulty.js';
import { show, wireHudButtons } from './ui/hud.js';
import { resume, startLevel, startRun } from './flight/run.js';
import { buyPlane, buyUp, openShop, pickPilot, pickPlane, shopFly } from './ui/shop.js';
import { openBook, openStory, openTrophies, trophyNote } from './ui/book.js';
import { closePhoto, takePhoto } from './ui/photo.js';
import { listenForTouch } from './core/input.js';
import { hideGrab } from './render/launch.js';
import {
  chooseWildPlane,
  leaveWild,
  openWildPick,
  retryWild,
  startWild,
  wildChip,
} from './flight/wild-bridge.js';
import { openMap } from './ui/map.js';
import { briefMode, openBriefing } from './ui/briefing.js';
import { FEEL, feelGo, openMinis, playGame } from './minigames/feel.js';
import { flipCard, paintMatchCards, resumeMatchTurn, startMatch } from './minigames/match.js';
import { startPit } from './minigames/pit.js';
import { hideHint, startDevHooks, startGame } from './core/loop.js';
import { buildStoryLevels } from './flight/story-levels.js';
import { startMini } from './minigames/mini.js';
import { loadSlingArt } from './minigames/sling.js';
import { wireFlightMenu } from './ui/flight-menu.js';
import { loadMiniGameArt } from './minigames/paint.js';
import { prepareBackdropArt, prepareDepthArt } from './render/backdrop.js';
import { wireMenus } from './ui/menus.js';

// Buttons in the page markup, and the 3-D flight module, reach these by name.
Object.assign(window, {
  $,
  buyPlane,
  buyUp,
  chooseWildPlane,
  closeCol,
  closePhoto,
  feelGo,
  flipCard,
  getDifficulty,
  hideGrab,
  hideHint,
  itemNote,
  leaveWild,
  openBook,
  openCol,
  openMap,
  openBriefing,
  briefMode,
  openMinis,
  openShop,
  openStory,
  openTrophies,
  openWildPick,
  pickPlane,
  pickPilot,
  playGame,
  resume,
  resumeMatchTurn,
  retryWild,
  setDifficulty: (id) => setDifficulty(id).id,
  shopFly,
  show,
  startLevel,
  startMatch,
  startMini,
  startPit,
  startRun,
  startWild,
  takePhoto,
  trophyNote,
  wildChip,
});
Object.defineProperty(window, 'FEEL', {
  get: () => FEEL,
});
Object.defineProperty(window, 'colBack', {
  get: () => colBack,
});

// Start-up. The order matters: each step may rely on the ones before it.
watchResize();
attachEdenCatalog();
paintButtonIcons();
loadCoreArt();
prepareBackdropArt();
prepareDepthArt();
loadSavedGame();
// Ask the browser to keep this game's saved progress even when the device runs short of
// room. It may say no; nothing depends on the answer.
try {
  navigator.storage?.persist?.().catch(() => {});
} catch (e) {}
// A grown-up who adds ?save to the address gets the Save progress screen (ui/backup.js).
if (new URLSearchParams(location.search).has('save')) import('./ui/backup.js').then((m) => m.openBackup());
listenForTouch();
wireHudButtons();
paintMatchCards();
startDevHooks();
buildStoryLevels();
loadSlingArt();
wireFlightMenu();
wireMenus();
mountDifficultySwitch($('diffslot'));

// A desktop computer with a big monitor (see index.html): a button on the map switches between
// the game in a window on black and the game filling the screen. The choice is kept.
{
  const root = document.documentElement,
    btn = $('winsize');
  if (btn && root.classList.contains('desk')) {
    const framed = root.classList.contains('framed');
    btn.hidden = false;
    btn.innerHTML = framed
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><span>Fill the screen</span>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg><span>Smaller window</span>';
    btn.onclick = () => {
      try {
        localStorage.setItem('ffwin', framed ? 'full' : 'window');
      } catch {
        return;
      }
      (framed ? window.parent : window).location.reload();
    };
  }
}
loadMiniGameArt();
startGame();
