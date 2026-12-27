# Faith Flyer architecture

This is the map of the code and the rules that keep it tidy. Read it before making a
change, and update it when the structure changes.

## The shape of the game

- **No framework, no build step.** Plain JavaScript modules, Canvas 2D for the game,
  three.js for the 3-D bonus flights, synthesised sound. Keep it that way: it is why the
  game is small, free to host and easy to debug.
- **One page.** `index.html` holds the markup and CSS. All behaviour is in
  `src/`.
- **Start-up is explicit.** `src/main.js` imports every module and then runs a short,
  ordered list of start-up steps. Nothing else runs at import time except registering a
  scene (see below).

## Folders in `src/`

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
   yet (`ready(im)`), usually by drawing a plain colour. `ready` is true only once the
   picture has been decoded, so never test `im.complete` yourself: drawing an undecoded
   picture stalls the frame. Work a picture needs before it can be drawn (a graded or
   faded copy) belongs in an `onArtReady` watcher, not in the first frame that draws it.
7. **Buttons written as `onclick="name()"`** in HTML strings need `name` listed in the
   `Object.assign(window, ...)` block in `main.js`. Prefer that list stay short.
8. **Everything a frame does goes through `frame()` in `core/loop.js`**, which is wrapped
   so that an error is recorded and the next frame still runs.
9. **Game logic never runs while drawing, and never reads what drawing sees.** See "Time".

## Time

- **The game advances in fixed steps of 1/60 s** (`STEP` in `core/loop.js`), whatever the
  screen's refresh rate. Each frame adds the real time that passed to an accumulator and
  runs `update(STEP)` once per whole step in it; a 120 Hz screen runs a step every other
  frame, a 30 Hz one two per frame. Flights, the finish cut-scene and every mini-game get
  the same step. The balance bot (`FF.tick`) runs the very same steps, so what it measures
  is what a child plays. `tests/timing.spec.mjs` holds this in place.
- **No catching up.** A frame that arrives late runs at most four steps and the rest of the
  lost time is dropped; coming back to the tab starts the clock afresh.
- **The 3-D flights are the exception**: `Wild.frame(dt)` keeps its own time and is given
  the real frame length.
- **Drawing is blended between steps.** Before each step the loop copies `game.cam` and the
  plane's `x`, `y` and `ang` into `game.prev`. To draw, it sets those four to a point between
  the previous and current values, draws, and puts the true values back (also if drawing
  throws). So **only drawing code (`render/`, `draw()` and a scene's `draw`) may run inside
  a draw call, and it must never store what it reads from `game.cam` or `game.P`** or act
  on it (no pick-ups, no saving, no state changes): those values are up to one step old.
  There is no blending across a jump (a new flight, the finish cut, `FF.jump`), in menus or
  in mini-games; other moving things are simply drawn where the last step left them.
- **The page is told once per frame, not once per step.** `publish()` in `flight/scene.js`
  refreshes the HUD and the canvas's `data-*` attributes after the steps, and only writes
  what changed.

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
npm run balance            # a casual bot plays all ten stories on each difficulty; prints
                           # flights needed per level (repeatable: the same code always prints
                           # the same thing)
node tools/lab/balance.mjs 10 chaser          # the same with a skilful bot
node tools/lab/balance.mjs 10 drifter steady  # one difficulty only
```

On Steady the casual bot should finish the first story within about three flights and never need
more than about six for any story. `npm run check:live` exercises the published site,
including offline play.

## Planes, parts and prices

- **Every plane cruises at the same speed, starts with the same tank and is drawn the same
  length** (`PLANE_W` in `render/plane.js`, which is also what hazards are tested against). A
  level is the same distance and time for all of them.
- **Planes come in four tiers** (`tierOf` in `data/planes.js`). Within a tier they differ in
  character only: an even plane, a climber and a diver, each as able as the others.
- **Parts are shared by all planes**, and a plane of tier N can use level N of a part
  (`tierCap`; the flight reads a part's level through `part()` in `flight/plane-stats.js`). So a
  stronger plane always carries what a lesser one can, and more. The parts: Armor (one health
  bar a level, from two), Tank, Wings (sharper climb and dive, steadier in wind), Magnet, and
  Engine (boosts; the Glider has none).
- **One price ladder**: a part of tier N costs 100, 200, 400 or 800; the plane that opens a tier
  costs four times that, the others in it once. What a flight pays follows the same ladder
  (`blessingValue` in `flight/world.js`): about one part of the story's tier for a good flight.
- **Stories 7 to 9 ask for a plane of the second tier and story 10 for the third**
  (`tierNeeded` in `data/levels.js`); the map shows the plane needed.
- **The boost** (`useBoost` in `flight/run.js`) is never needed to finish a story.

## Difficulty

The player picks Steady (the normal game) or Brave (the hard one) on the home screen, at any
time between flights. The two differ in how many mistakes there are to make and what a mistake
costs, never in how the plane flies: speed, climb and fuel are the same on both, so a level is
not a way to get a faster plane. Those come from the Workshop.

- **A level is one record in `data/difficulty.js`**: its name, picture, medal (2 gold stars, 3 gold stars rimmed with fire)
  and what it changes: `hazGap` (more hazards), `barsLess` (health), `hitCost` (blessings lost to a
  bump), `wind`, `blessings` and `extras` (a story's own hard-level hazards). Steady is the game
  as tuned everywhere else.
- **A flight keeps the level it started on.** `startRun` calls `latchDifficulty()`
  (`flight/plane-stats.js`), which copies the chosen record to `game.diff`. Flight code reads it
  only through `flightDiff()` (and `hpSize()`, `hitBars()`, `pay()` beside it); no
  code compares a level's id. To make a level change something new, add a multiplier to all
  three records and read it there.
- **Saved as `G.diff`** (missing means Steady) and **`G.won[levelKey]`**, the best medal each
  story has been finished with, never lowered (`recordWin`, `bestMedal(levelIndex)` in
  `core/save.js`). Stories finished before levels existed count as Steady. Opening the next story
  does not depend on the level.
- **The switch** is `mountDifficultySwitch(el)` in `ui/difficulty.js`, styled in
  `css/difficulty.css`. It draws into `<span id="diffslot">` and may be called on every redraw;
  `main.js` also mounts it once at start-up if the slot is in the page.
- `npm run balance` plays all three and ends with a table of flights per story; `npm run feel`
  prints the speed range of each. The bots never dodge, so they feel `speed` and `fuelUse` far
  more than `hazGap` and `damage`: compare the rows with each other, and play Brave by hand.
  `tests/difficulty.spec.mjs` holds Steady to the base numbers.

## Stars, score and what is in the sky

- **Three stars per story, per difficulty** (`STAR` in `core/save.js`): reach the gate; gather
  `BLESS_SHARE` (60%) of the story's blessings in one flight; catch the story's star and carry
  it to the gate. Saved as bits in `G.rate[levelKey][difficultyId]` and never taken away
  (`recordStars`, `starBits`, `bestStars`, `totalStars`). `G.hi[levelKey]` is the best score:
  the blessings one flight to the gate earned (`recordScore`, `bestScore`).
- **During a flight** `game.blessAll` is what every blessing placed is worth, `game.blessGot`
  what has been gathered, `game.star` 0 not caught, 1 carried, 2 dropped. A bump drops the
  star (three chests, in a story that has them, are kept). `startCut` in `flight/finish.js` works
  out the stars and puts what the flight earned in `game.result` for the finish card.
- **Story planes are prizes.** Planes with a `story` in `data/planes.js` are not sold: three
  stars in that story on any one difficulty win it (the Chariot of Fire takes
  `CHARIOT_STARS` stars in all). `G.owned` is the last Workshop plane bought, `G.gift` the
  story planes won; ask `ownsPlane(i)`. A story plane flies with the numbers of the best
  plane bought (`fliesLike`), so winning one early does not upset the tuning.
- **What a flight places** (`flight/world.js`): blessings in formations, fuel lamps, two
  healing gifts, the power-ups of `powerUpsOf(id)` (rainbow from story 1, shield from 3,
  magnet from 6), the star at `STAR_M`, and `TREASURES_PER_FLIGHT` of the story's treasures,
  a different handful each flight (`thinTreasures`, turned by `G.flights`).
- **Every story has the same shape**: `LEVEL_SHAPE` stretches or squeezes hazard gaps in each
  of the four scenes: calm opening, one hazard taught, challenge stretch, easy run-in.
- `npm run balance` prints, per flight, the share of blessings gathered and the stars earned.

## Saved progress

Progress is one piece of text under `ff` in the browser's storage for this web address, on
this device only; nothing is sent anywhere. `core/save.js` keeps two daily backups
(`ff_bak1`, `ff_bak2`), each taken as the game opens and before this version has changed
anything, and uses the newest one if the save is missing or cannot be read (`saveState` says
which happened). An empty save is never copied over a backup. Text that cannot be read is
kept under `ff_corrupt`. Storage belongs to the web address: a child who played at another
address has a different save, so the address must not change.

## Offline and updates

`tools/build-sw.mjs` writes `sw.js` with a fingerprint of every published file.
A small core is stored at install; everything else is stored the first time it is used and
topped up in the background, so the game ends up fully playable offline. When files change,
only the changed ones are downloaded again, and the new version is switched in only while
the home screen (the map) is showing. Never edit `sw.js` by hand.

## Publishing

GitHub Pages publishes the top folder of `main` at https://zfrishman.github.io/faith-flyer/;
a push or merge to `main` is the release. That is why the game's files (`index.html`, `css/`,
`src/`, `art/`, `vendor/`, `sw.js`) sit at the top of the repository beside the tools and
tests, and why `sw.js` is committed: nothing runs on the way to the site. `.nojekyll` tells
Pages to publish the files as they are. `tools/hooks/pre-commit` rebuilds `sw.js` at every
commit (`git config core.hooksPath tools/hooks`); run `npm run check` before pushing.
The address must not change: a player's progress is kept by the browser under that address.

## Planes

A plane is one record in `data/planes.js`: its picture, how it flies (`stats`), how big it is
drawn (`size`), whether it has a propeller (`prop`), and what it leaves behind (`wake`). No
code names a plane by its number; adding a plane is adding a record and its picture.

## Things in the sky

`flight/things.js` holds one record per kind of object: whether it is good or bad, how it is
drawn, where its danger is, and what touching it does. The drawing loop, the collision loop
and the screen-edge warnings all read those records; none of them names a kind. To add a
hazard: write its drawing in `render/hazards.js`, add its record, and place it in
`flight/world.js`. `tests/things.spec.mjs` checks every record and fails if a level places
a kind that has none.

## The flight HUD

The HUD is one row of HTML along the top (`#slim` in `index.html`), styled in `css/hud.css` and
kept up to date by `ui/hud.js`: Menu, fuel and health, blessings, the progress track, and the
chest, camera and sound buttons. It shows only what a child needs while flying. Its sizes are
CSS variables with one set for tablets and one for phones; no text is under 13 px and no button
under 44 px, and `tests/ux-hud.spec.mjs` holds that at four screen sizes.

- **The progress track** runs from the start to the chequered flag at `FINISH_M`
  (`flight/world.js`). Its notches are the level record's `scenes`; nothing else needs to
  change when a level's scenes do.
- **Messages have rows.** The first-flight card, a toast and the scene title (drawn on the
  canvas) each take the first free row under the HUD, in that order. The row heights are in
  `messageRows()` in `ui/hud.js` and in `css/hud.css`; change both together.
- **Blessings are placed in formations** by `placeBlessings` in `flight/world.js`, after the
  hazards, so that a row can thread the safe gap beside one. Each carries its worth (`v`).
  After changing the layout or `blessingValue`, run `npm run balance`.
- **Each kind of good thing has its own look** (`look` on its record in `flight/things.js`,
  `LOOKS` in `render/pickups.js`): plain gold hearts for blessings, green for fuel, rose for
  healing, violet rays for anything rare.

## Gradients on moving things

Do not build a new kind of gradient for something that appears mid-flight. The first time the
browser sees one it builds a program for the graphics card, which froze flights for 0.2 s
(the first rare treasure on Eden, the first spray burst on Red Sea). Paint the shape once into
a small canvas when the game starts and draw that picture instead: see `glowSprite` in
`render/pickups.js`. `npm run perf 6` (and `DUR_MS=15000 npm run perf 6` for longer flights)
shows any long frames per level.

## Flight feel

How the plane responds lives in one table, `FEEL` in `flight/run.js`: climb speed, how quickly a
press or release takes effect, how much of a plane's glide figure becomes sink, speed gained in a
dive, and how far the picture tilts. `npm run feel` flies a fixed hold-and-release pattern and
prints the resulting speeds, tilt and response times; run it before and after changing a number,
then `npm run balance`, because feel changes difficulty.

## Flight backgrounds

A flight shows one painting per scene (`render/panorama.js`, `drawFlightScenes`). The painting is
drawn slightly larger than the screen and drifts sideways through its scene; over the last 260 m
the next scene's painting dissolves in through a soft glow. The earlier approach, one long strip
of four paintings joined edge to edge, was removed because the joins stayed on screen for a long
time. A single continuous painting per level would be better still; it needs new artwork, and the
strip-scrolling code is in the history (commit before this section was added) if that art arrives.

## Home: the journey map

- **The game opens on the map (`#map`, `ui/map.js`, `css/map.css`); there is no title card.**
  Everything that leaves a screen "for home" lands here: `openMap()`, `goHome()`, and
  `show('title')`, which `show` in `ui/hud.js` still accepts and turns into `show('map')`.
  `show('map')` redraws the map (`paintMap`), so it is always up to date.
- **Three parts.** A banner (`.maphead`, markup in `index.html` so that it is never rebuilt): the
  player's plane, "Faith Flyer", `#diffslot` (an empty 240 px slot where the difficulty switch is
  mounted by its own module), the story count and the blessings. The journey: ten stops built
  from the level records, the plane parked at the newest open story with the one Play button.
  The bar: three doors and nothing else, Workshop, Collection and Games (`data-room`).
- **The map carries story flights only.** Mini-games and the 3-D flights live on the Games screen
  (`openMinis` in `minigames/feel.js`), in two headed sections; every tile shows its story's map
  picture (`art/map/<level key>.webp`) and name. A 3-D flight, its plane picker and its pause
  menu all lead back to Games.
- **After a first finish the plane travels.** `startCut` records the story a finish has just
  opened in `game.opened`; the finish card's big button then calls `openMap(game.cur)`, and
  `flyTo` in `ui/map.js` moves the plane along the trail from the finished stop to the new one
  (about a second, one Web Animation), which stays locked until the plane lands and then pops
  open. With "reduce motion" on, the plane is simply there. "Fly Again" stays on the card.

## Menus

- **Styles for the Workshop, Games, Flight Report and the turn-your-tablet card are in
  `css/menus.css`.** Its base sizes are for a tablet held sideways; a phone held
  sideways is short rather than narrow, so the phone rules sit under `(max-height:520px)`.
- **Every menu has one way out, Home, in its top-left corner; it leads to the map.** Build the
  bar with `menuBar(middle)` from `ui/menu-nav.js`; the button carries `data-go="home"` and one
  listener there handles it. Do not add another "Done"/"Map"/"Back" button at the bottom. On
  Games the bar stays put while the tiles scroll under it.
- **A tappable thing is at least 44 px each way and 8 px from its neighbours; no text under
  13 px.** `tests/ux-menus.spec.mjs` measures this on a phone and a tablet; `npm run ux <folder>`
  screenshots every screen at five sizes (add `new` for a brand-new player's save).
- **Held upright, `#turn` covers everything** (a media query in `menus.css`), and
  `ui/orientation.js` pauses a flight under it. A mini-game in progress is covered but not
  paused: scenes have no pause yet.
- `ui/menus.js` is the one start-up step for all of the above.

## Known debts

- `flight/world.js` still places hazards with long per-level code (`placeLate`); placement
  should become data on the level records.
- Flying and the menus are not scenes yet; `flight/scene.js` still branches on `game.st`.
- Flight code is written in "per 1/60 s frame" units (`k = dt * 60`). With the fixed step
  `k` is always 1, so the easing is exact, but the units are still odd to read.
- `core/loop.js` imports from `flight/`, `render/` and `ui/`, against the folder table.
- `render/menu.js` sets `game.cam` and creates a stand-in plane while drawing.
- Mini-game juice in `drawFeelScreen` still keeps its own clock from `performance.now()`.
- Every hazard is drawn under a canvas shadow (`shadowBlur` in `flight/scene.js`); on a slow
  device this is what drops frames while a water spout or rock fall is warning (level 5).
- The first time a new kind of effect is drawn the graphics driver may pause to build it
  (about 0.2 s once on level 1 in the frame-timing lab). Nothing warms these up yet.
- Many HTML screens are built as strings with inline `onclick`. New screens should attach
  listeners in code instead.
- `minigames/feel.js` wraps each mini-game's functions (`xCore` + `x`). When a mini-game
  is next changed, fold the pair into one function.

## Treasure Chest (the Collection)

`ui/collection.js` and `css/chest.css`. Treasures, Animals and Trophies are three tabs of one screen
(`#collect`), built by `openCollection(tab, back, pick)`. A fixed top bar holds the title, the tabs
and the way out ("Keep flying" when opened in a flight), so it is always on screen; only the tab's
content scrolls, and the card keeps one height so the bar does not move between tabs.

- **Treasures** shows one story in full (progress toward its game and its treasures) and a small
  tile per story that selects it. It never starts a mini-game: games are started only from the
  Games screen.
- **Animals** (`BOOK`) and **Trophies** (the shelves in `data/collections.js`) are grids of cards
  with a count at the top; what has not been found is a "?" card.
- `openCol(back, pick)`, `openBook(back)` and `openTrophies()` are thin wrappers that open one tab.
  `back` (`'play'`, `'map'`, `'title'` or `'end'`) is where `closeCol` returns to. The module
  remembers the tab, `back` and the story picked, so a detail note's OK comes back to the same place.
- The old `#book` and `#case` elements in `index.html` are no longer used.
  The Animal Book and the Trophy Case are the Animals and Trophies tabs here, reached through the
  home screen's Collection door.

## Hazards in three sizes (Garden of Eden first)

A story's hazards come in three sizes so the sky is not all one scale:

- **Signature**: one large, themed thing the child plans a route around. Eden's is the
  serpent's tree (`tree`). The tree is scenery; the serpent hides in its leaves and slides
  down the trunk when the plane is about two seconds away (`near` sets `it.go`), and only
  then is it solid: fly under it. It has `warn: false` (no warning at the screen edge) so
  the first one is a surprise, and `still: true` (no wobble).
- **Mid-size**: Eden's rearing serpent (`rear`), up from the grass: fly over it; and the bee
  swarm (`bee`), six bees round a drifting spot: fly round it.
- **Small**: gusts of leaves, which only push.

The three are painted in `render/eden-hazards.js` like stickers (cream edge, dark outline)
in colours the backdrop does not use, and carry `mark: false` in `flight/things.js` because
they need no danger ring. Each one's touch test covers what is painted. `placeEden` in
`flight/world.js` sets them out: swarms in scene 1, trees in scene 2, rearing serpents in
scene 3, then a tree followed by a serpent in scene 4. The other nine stories still use the
older small hazards with the danger ring.

`node tools/lab/balance.mjs 1 dodger` plays Eden with a bot that looks ahead and steers
round these three (it reacts to a tree only once its serpent has started down); use it to check a layout can be flown clean.
