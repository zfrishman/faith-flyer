import { game } from './core/state.js';
import { $, watchResize } from './core/view.js';
import { attachEdenScenes } from './data/levels.js';
import { paintButtonIcons } from './ui/svg.js';
import { attachEdenCatalog } from './data/items.js';
import { closeCol, colBack, itemNote, openCol } from './ui/collection.js';
import { loadCoreArt } from './core/assets.js';
import { loadSavedGame } from './core/save.js';
import { SFX } from './core/audio.js';
import { show, wireHudButtons } from './ui/hud.js';
import { resume, startLevel, startRun } from './flight/run.js';
import { buyPlane, buyUp, openShop, pickPlane } from './ui/shop.js';
import { openBook, openStory, openTrophies, trophyNote } from './ui/book.js';
import { closePhoto, takePhoto } from './ui/photo.js';
import { listenForTouch } from './core/input.js';
import { hideGrab } from './render/flight.js';
import {
  chooseWildPlane,
  gardenUps,
  leaveWild,
  openWildPick,
  retryWild,
  startWild,
  wildChip,
  wildFinish,
} from './flight/wild-bridge.js';
import { openMap } from './ui/map.js';
import { FEEL, feelGo, openMinis, playGame } from './minigames/feel.js';
import { flipCard, paintMatchCards, resumeMatchTurn, startMatch } from './minigames/match.js';
import { startPit } from './minigames/pit.js';
import { hideHint, startDevHooks, startGame } from './core/loop.js';
import { buildStoryLevels } from './flight/story-levels.js';
import { startMini } from './minigames/mini.js';
import { loadSlingArt } from './minigames/sling.js';
import { wireFlightMenu } from './ui/flight-menu.js';
import { loadMiniGameArt } from './minigames/paint.js';

// Buttons in the page markup, and the 3-D flight module, reach these by name.
Object.assign(window, {
  $,
  SFX,
  buyPlane,
  buyUp,
  chooseWildPlane,
  closeCol,
  closePhoto,
  feelGo,
  flipCard,
  gardenUps,
  hideGrab,
  hideHint,
  itemNote,
  leaveWild,
  openBook,
  openCol,
  openMap,
  openMinis,
  openShop,
  openStory,
  openTrophies,
  openWildPick,
  pickPlane,
  playGame,
  resume,
  resumeMatchTurn,
  retryWild,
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
  wildFinish,
});
Object.defineProperty(window, 'FEEL', { get: () => FEEL });
Object.defineProperty(window, 'colBack', { get: () => colBack });

// Start-up. The order matters: each step may rely on the ones before it.
watchResize();
attachEdenCatalog();
paintButtonIcons();
attachEdenScenes();
loadCoreArt();
loadSavedGame();
listenForTouch();
wireHudButtons();
paintMatchCards();
startDevHooks();
buildStoryLevels();
loadSlingArt();
wireFlightMenu();
loadMiniGameArt();
startGame();
