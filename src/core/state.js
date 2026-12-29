// Everything that changes while the game runs and is shared between modules.
// If two modules both need to change a value, it lives here; nothing else is global.
import { difficultyOf } from '../data/difficulty.js';

export const game = {
  // Which screen owns the game right now:
  //   'menu'  title and menus            'aim'   pulling the sling back
  //   'fly'   flying                     'bump'  bouncing off the ground
  //   'cut'   finish-line cutscene       'done'  results after a flight
  //   'pause' flight paused              'win'   story shown after finishing
  //   'wave' | 'dart' | 'pit' | 'mini'   a mini-game (see core/scenes.js)
  //   'wild'  a 3-D bonus flight
  st: 'menu',
  pausedFrom: null, // the state to go back to when a paused flight resumes

  // --- the flight in progress ---
  cur: 0, // index into LEVELS of the level being flown
  ch: 0, // which chapter of that story (0 for the first, or for a story told in one flight)
  diff: difficultyOf(), // the difficulty record this flight was started on (data/difficulty.js)
  P: undefined, // the plane: position, speed, fuel, health
  cam: 0, // how far the camera has scrolled, in world pixels
  things: [], // everything placed in the level: treasures, fuel, hazards
  nextSeg: 0, // next stretch of the level still to be generated
  trail: [], // recent plane positions, for the smoke trail
  t: 0, // animation clock, in 60ths of a second
  banner: null, // short message shown across the top
  sceneNote: { i: -1, t: 0 }, // which scene title is on screen and for how long

  // What the camera and plane were one step ago. Drawing blends from this to the current
  // values so motion stays smooth whatever the screen's refresh rate (see core/loop.js).
  prev: { st: '', P: null, cam: 0, x: 0, y: 0, ang: 0 },

  // --- this flight's tally ---
  runB: 0, // blessings (coins) picked up
  winB: 0, // everything the last finished level paid, shown on the finish card
  runCol: 0, // collectibles picked up
  blessAll: 0, // what every blessing placed in this story is worth together
  blessGot: 0, // what the blessings picked up on this flight were worth (before difficulty pay)
  blessStar: 0, // set once this flight has gathered enough blessings for the second star
  star: 0, // the story's star: 0 not caught, 1 being carried, 2 dropped
  result: null, // what the flight that reached the gate earned (flight/finish.js)
  runBest: 0, // best distance before this flight started
  passed: 0, // set once the finish line has been crossed
  runAreas: [], // names of the areas flown through
  runStories: [], // stories unlocked during this flight

  // --- touch ---
  aim: null, // the sling pull in progress
  touch: null, // where the steering finger is
  pid: null, // id of the mouse or pen pointer being followed
  touchId: null, // id of the finger being followed

  // --- mini-games ---
  MG: null, // the mini-game in progress
  deck: [], // Memory Match: the cards
  flips: [], // Memory Match: the cards currently face up
  opened: -1, // the story the last finish opened for the first time, or -1 (the map flies the plane there)
  miniFrom: 'col', // the screen a mini-game was picked from: 'minis' (the list) or 'col' (the chest)

  // --- drawing flags ---
  hazOn: 0, // while set, shapes are tinted with the level's hazard colour
  goldOn: 0, // while set, shapes are tinted gold (treasures)
};
