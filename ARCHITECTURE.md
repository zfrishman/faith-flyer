# Faith Flyer architecture

This is the map of the code and the rules that keep it tidy. Read it before making a
change, and update it when the structure changes.

## The shape of the game

- **No framework, no build step.** Plain JavaScript modules, Canvas 2D for the game,
  three.js for the 3-D bonus flights, synthesised sound. Keep it that way: it is why the
  game is small, free to host and easy to debug.
- **One page.** `public/index.html` holds the markup and CSS. All behaviour is in
  `public/src/`.
- **Start-up is explicit.** `src/main.js` imports every module and then runs a short,
  ordered list of start-up steps. Nothing else runs at import time except registering a
  scene (see below).

## Folders in `public/src/`

| Folder       | Purpose                                                                                                                                                                                | May import from                                                 |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `data/`      | Facts about the game: levels, planes, items, stories, constants. No state, no DOM.                                                                                                     | `data/`; `render/` only to name an item's icon-drawing function |
| `core/`      | The engine: canvas and sizing (`view`), shared state (`state`), saving (`save`), art loading (`assets`), sound (`audio`), touch (`input`), the frame loop (`loop`), scenes (`scenes`). | `data/`, `core/`                                                |
| `flight/`    | The main game: building the level, flying, hazards, finishing, the 3-D bonus flights.                                                                                                  | anything                                                        |
| `minigames/` | One file per mini-game, plus `feel.js` (the shared picker, scoring and juice).                                                                                                         | anything                                                        |
| `render/`    | Drawing only: backgrounds, the plane, hazards, icons.                                                                                                                                  | `data/`, `core/`, `render/`                                     |
| `ui/`        | The HTML screens: HUD, shop, map, books, menus.                                                                                                                                        | anything                                                        |

## Rules

1. **Shared, changing values live in `core/state.js`** (`game.st`, `game.P`, ...). A module
   may keep its own private `let` variables, but another module must never need to write
   them. If it does, move the value to `game`.
2. **The player's saved progress is `G` in `core/save.js`.** Change it, then call `save()`.
   Every new field needs a default in `loadSavedGame()` so old saves keep working.
3. **A level is one record in `data/levels.js`.** Adding a story means adding a record and
   its art; no other file should need the new level's name or number. Never write
   `game.cur === 3` or a literal level count: put the fact on the record.
4. **A mini-game is a scene.** It registers with `defineScene(name, { update, draw, ... })`
   from `core/scenes.js`, sets `game.st` to that name when it starts, and is listed in
   `FEELGAMES` in `minigames/feel.js`. The loop and the touch code must not learn its name.
5. **Never define a function twice or reassign one to patch it.** Change the function.
   The linter rejects redefinitions.
6. **Art is asked for by name through `IMG`** (`core/assets.js`). Register with `loadArt`;
   it is fetched on first use. Drawing code must cope with a picture that has not arrived
   yet (`ready(im)`), usually by drawing a plain colour.
7. **Buttons written as `onclick="name()"`** in HTML strings need `name` listed in the
   `Object.assign(window, ...)` block in `main.js`. Prefer that list stay short.
8. **Everything a frame does goes through `frame()` in `core/loop.js`**, which is wrapped
   so that an error is recorded and the next frame still runs.

## Before you call a change done

```
npm run check
```

This runs the linter and the play-tests in `tests/`. The play-tests open the real game in
a browser and start every level, every mini-game (easy and hard) and every 3-D flight, fly
to a finish line, run out of fuel, use the shop and the pause menu, and replay the game
offline. They fail on any error, any missing file and any frame that throws. When you add a
feature, add a test that reaches it.

`?playtest` in the address exposes `window.FF` (used by the tests) for poking at the game
from the browser console: `FF.st()`, `FF.p()`, `FF.jump(x, y)`, `FF.play(i, hard)`.

## Tuning difficulty

Difficulty is data, not code: fuel lamp spacing and spread sit on each level record (with a
gentle ramp filled in at the bottom of `data/levels.js`), plane numbers on each plane record,
prices in `data/planes.js`. After changing any of them, run the balance lab:

```
npm run balance            # a casual bot plays all ten stories; prints flights needed per level
node tools/lab/balance.mjs 10 chaser   # the same with a skilful bot
```

The casual bot should finish the first story within about three flights and never need
more than about six for any story. `npm run check:live` exercises the published site,
including offline play.

## Offline and updates

`tools/build-sw.mjs` writes `public/sw.js` with a fingerprint of every published file.
A small core is stored at install; everything else is stored the first time it is used and
topped up in the background, so the game ends up fully playable offline. When files change,
only the changed ones are downloaded again, and the new version is switched in only while
the title screen is showing. Never edit `sw.js` by hand.

## Known debts

- Plane-specific drawing in `render/plane.js` still switches on the plane's number
  (`flyN === 12`); it should move onto the plane records like the flight numbers did.
- `render/hazards.js` and `flight/world.js` are large. Each hazard's placement, behaviour
  and drawing live in three files; they should become one record per hazard.
- Flying and the menus are not scenes yet; `flight/scene.js` still branches on `game.st`.
- Many HTML screens are built as strings with inline `onclick`. New screens should attach
  listeners in code instead.
- `minigames/feel.js` wraps each mini-game's functions (`xCore` + `x`). When a mini-game
  is next changed, fold the pair into one function.
