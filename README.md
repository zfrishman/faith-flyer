# Faith Flyer

A kid-friendly Bible story plane game. Pull back the sling, launch a little plane, collect
treasures, dodge gentle hazards and reach the finish to hear a short story. Ten story levels,
ten mini-games and five 3-D bonus flights. It runs in any modern phone or tablet browser,
installs to the home screen and works offline.

## Run it

```
npm install          # once
npm start            # play at http://localhost:4517/
npm run check        # lint + automated play-tests (do this before every push)
npm run check:live   # exercise the published site, including offline play
npm run balance      # a bot plays every story and reports how hard each one is
```

## Publishing

The game is published by GitHub Pages at https://zfrishman.github.io/faith-flyer/, straight
from the top folder of the `main` branch. Whatever is merged or pushed to `main` is live a
minute or two later; there is nothing else to run.

There is no build step: the browser loads `index.html`, `css/`, `src/`, `art/` and `vendor/`
exactly as they are. The only generated file is `sw.js` (the offline worker). It is
committed, and it must match the files beside it, so turn on the hook that rebuilds it at
every commit, once per checkout:

```
git config core.hooksPath tools/hooks
```

`npm run check` rebuilds it too. Before pushing to `main`: run `npm run check`, and commit
`sw.js` if it changed.

## Where things are

| Folder       | What it holds                                                                      |
| ------------ | ---------------------------------------------------------------------------------- |
| `index.html` | The page and its styles. With `css/`, `src/`, `art/` and `vendor/` it is the game. |
| `src/`       | The game code, as ES modules. Start at `main.js`.                                  |
| `art/`       | The pictures the game ships (WebP). Generated from `art-src/masters`.              |
| `art-src/`   | Original art. `masters/` are full-quality sources; the game never loads them.      |
| `tools/`     | Small scripts: local server, art converter, offline-worker generator.              |
| `tests/`     | Play-tests that drive the real game in a browser.                                  |

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the code is organised and the rules for
changing it.

## Changing art

Put the full-quality PNG or JPG in `art-src/masters/` (same name the game uses, any
sub-folder is kept), then:

```
npm run art          # converts new or changed masters to art/*.webp
python -I tools/build-map-thumbs.py   # the Level Map's small stop pictures, art/map/*.webp
```
