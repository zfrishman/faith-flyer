# Faith Flyer

A kid-friendly Bible story plane game. Pull back the sling, launch a little plane, collect
treasures, dodge gentle hazards and reach the finish to hear a short story. Ten story levels,
ten mini-games and five 3-D bonus flights. It runs in any modern phone or tablet browser,
installs to the home screen and works offline.

## Run it

```
npm install          # once
npm start            # play at http://localhost:4517/
npm run check        # lint + automated play-tests (do this before every deploy)
npm run deploy       # check, then publish to Firebase Hosting
npm run check:live   # exercise the published site, including offline play
npm run balance      # a bot plays every story and reports how hard each one is
```

Always deploy with `npm run deploy`. It names the Firebase project (`faith-flyer-game`)
explicitly; a bare `firebase deploy` can publish to whichever project the CLI last used.

There is no build step: the browser loads the files in `public/` exactly as they are.
The only generated file is `public/sw.js` (the offline worker), which is rebuilt
automatically by `npm test` and before every deploy.

## Where things are

| Folder        | What it holds                                                          |
| ------------- | ---------------------------------------------------------------------- |
| `public/`     | Everything that is published. `index.html` is the page and its styles. |
| `public/src/` | The game code, as ES modules. Start at `main.js`.                      |
| `public/art/` | The pictures the game ships (WebP). Generated from `art-src/masters`.  |
| `art-src/`    | Original art. `masters/` are full-quality sources; never published.    |
| `tools/`      | Small scripts: local server, art converter, offline-worker generator.  |
| `tests/`      | Play-tests that drive the real game in a browser.                      |

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the code is organised and the rules for
changing it.

## Changing art

Put the full-quality PNG or JPG in `art-src/masters/` (same name the game uses, any
sub-folder is kept), then:

```
npm run art          # converts new or changed masters to public/art/*.webp
python -I tools/build-map-thumbs.py   # the Level Map's small stop pictures, public/art/map/*.webp
```
