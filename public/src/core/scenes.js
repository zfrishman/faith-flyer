// A "scene" is a self-contained screen that takes over the canvas while it is active.
// Every mini-game is one. The main loop and the touch code only ever talk to the active
// scene, so adding a mini-game never means editing them.
//
//   defineScene('wave', {
//     update(dt) {},      // advance the game by dt seconds
//     draw() {},          // paint one frame
//     tap() {},           // optional: a tap anywhere (for one-button games)
//     down(x, y) {},      // optional: finger down, move and up (for drag games)
//     move(x, y) {},
//     up() {},
//   });
//
// The scene named by `game.st` is the active one. Flying and the menus are not scenes yet;
// they are still handled directly in core/loop.js and flight/scene.js.
import { game } from './state.js';

const scenes = {};

export function defineScene(name, scene) {
  scenes[name] = scene;
}

/** The scene that currently owns the canvas, or null while flying or in a menu. */
export function activeScene() {
  return scenes[game.st] || null;
}
