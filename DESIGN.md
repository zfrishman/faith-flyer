# Faith Flyer: design standard

This is the standard the game is built and judged against. It says what the game is, what
every plane, part and obstacle is for, what we measure, and what the numbers must come out
as. Change the game to meet it, or change this page on purpose; do not let the two drift.
`ARCHITECTURE.md` says how the code is laid out; this page says what it is for.

Who it is for: children of about 6 to 10, on a tablet first and a phone second, some of whom
cannot read well, with or without a grown-up nearby.

## 1. The base game

The plane flies right at a fixed speed. The player controls one thing: up and down (hold to
climb, let go to sink). Every challenge is the same question: **can the plane get to the
right height in time, and what happens when it does not?** Everything else is added on top
of that and must not replace it.

Units used everywhere: metres along the level, percent of the sky's height, seconds, health
bars, and blessings.

## 2. Principles

1. **A thing earns its place only if a child can see it working and a level can ask for
   it.** Armor passes: more bars, survive a bump. Cruise speed fails: nothing rewards
   finishing sooner, so no plane or part changes it.
2. **A mode changes mistakes, never how the plane flies.** Normal and Hard fly the same.
   Hard has more hazards and makes each mistake cost more.
3. **A stronger plane always carries what a lesser one can, and more.** An upgraded entry
   plane never beats a better plane.
4. **The first story is an entry point.** Later stories ask for more; the last four ask for a
   stronger plane and say so on the map before the flight.
5. **A failed flight always pays, and the first one always pays for something.**
6. **The boost is for fun.** No story may need it.
7. **What is drawn is what is hit.** Every plane is one length; hazards are tested against
   the plane's nose, middle and tail at the size it is drawn.
8. **Show it, then say it.** Anything a child must understand is a picture or a count first;
   words are for grown-ups and older children.
9. **Both screens are tested every time.** A change is not done until tablet and phone agree.
10. **Measure before tuning.** Run the scorecard, change one thing, run it again.

## 3. The plane

Every plane cruises at the same speed, starts with the same tank, and is drawn and tested
at the same length. A level takes the same time in any of them (about 56 seconds).

| Trait       | Measured as                        | Changed by                   |
| ----------- | ---------------------------------- | ---------------------------- |
| Health      | bars                               | Armor, the mode              |
| Climb, Dive | % of the sky a second              | the plane's character, Wings |
| Range       | fuel in the tank                   | Tank                         |
| Wind hold   | share of a gust's push it feels    | Wings                        |
| Reach       | how far off a blessing is gathered | Magnet                       |
| Boost       | charges                            | the tier, Engine             |

**Tiers.** Thirteen Workshop planes in four tiers (3, 3, 4, 3). A plane of tier N can use
level N of a part. Each tier adds one thing a child can name:

| Tier | New                                                | Its stories |
| ---- | -------------------------------------------------- | ----------- |
| 1    | steering and armor only (the Glider has no engine) | 1 to 3      |
| 2    | the boost                                          | 4 to 6      |
| 3    | a boost that the wind cannot push                  | 7 to 9      |
| 4    | a boost that knocks small hazards aside            | 10 and Hard |

**Characters.** Within a tier planes differ only in character: an even plane (which opens
the tier), a climber (rises faster, drops slower) and a diver (the reverse). The three are
equally able: climb times dive stays within 3% of the even plane's.

**Parts.** Shared by all planes; never lost; used up to what the plane flown can carry.

| Part   | Levels | Each level gives                                                |
| ------ | ------ | --------------------------------------------------------------- |
| Armor  | 4      | one more health bar (a plane with none has 2; the most is 6)    |
| Tank   | 4      | 40 more fuel                                                    |
| Wings  | 4      | 5% sharper climb and dive, and less push from wind              |
| Magnet | 4      | gathers from farther off                                        |
| Engine | 3      | one more boost (tier 2 and up; the tier itself gives the first) |

**Health.** A small hazard costs 1 bar; a great one (a serpent, lightning) costs 2. With no
armor that means one bump takes half and a serpent ends the flight. Hard takes one bar away.
A healing fruit gives back 1 bar.

**The rainbow** is the one power-up that changes how the plane flies: over a third faster
for 3.8 seconds, burning no fuel, with the air streaking past.

**A bump stuns.** Besides the bars it costs, a hit leaves the plane flying at 60% of its
pace and answering the finger sluggishly for about two seconds, then it is itself again.
Nothing can hurt it until just after it recovers.

## 4. Modes

|                          | Steady (normal)       | Brave (hard)                                    |
| ------------------------ | --------------------- | ----------------------------------------------- |
| How the plane flies      | the same              | the same                                        |
| Hazards                  | as designed           | about two thirds more, and a story's own extras |
| Health bars              | what the plane has    | one fewer                                       |
| Blessings lost to a bump | 2 × the story's worth | 6 × the story's worth                           |
| Wind                     | 1×                    | 1.25×                                           |
| Blessings earned         | 1×                    | 1.5×                                            |
| Stars                    | gold                  | gold rimmed with fire                           |

## 5. Blessings and prices

One ladder. Everything doubles each tier.

| Tier | A part | The plane that opens it | Other planes in it | A blessing is worth | Stories |
| ---- | ------ | ----------------------- | ------------------ | ------------------- | ------- |
| 1    | 100    | free (Glider)           | 100                | 1                   | 1 to 3  |
| 2    | 200    | 800                     | 200                | 2                   | 4 to 6  |
| 3    | 400    | 1,600                   | 400                | 4                   | 7 to 9  |
| 4    | 800    | 3,200                   | 800                | 7                   | 10      |

A flight pays: each blessing gathered, one blessing's worth for every 100 m flown, and
fifteen blessings' worth for reaching the gate. A flight that falls short keeps everything
but the gate's prize. Replays always pay in full.

**Targets.** A good flight in a story pays for about one part of that story's tier (0.7 to
1.3 flights a part). Opening a tier takes about four flights. The first flight that falls
short leaves at least 100: enough for Armor 1.

**Planes stand on shelves.** The Workshop shows one shelf a tier, headed by what the tier adds,
then the story planes. The plane that opens a tier is marked "New powers!"; every Workshop
plane says how it flies (steady, climber, diver), bought or not.

**Prices are shown.** Every plane still to be bought shows its price under its lock; its
picture stays hidden until it is bought. Tapping it says the price and what stands in the way.

**The sticker.** A finished flight that gathers every blessing in the story earns that story's
sticker (🏅), kept with the stars but never counted as one: it wins no plane and opens nothing.
So every blessing must be reachable in one flight: `node tools/lab/blessings.mjs [story]` flies
a pilot that chases them all, and a story is not done until it reports 100% on Normal on a
tablet and a phone. Hard may ask for more skill than the pilot has, but nothing it misses may
be out of reach.

**The HUD keeps its share of the screen.** Bars, buttons and words in the flight HUD grow with
the screen (`hudScale` in `src/core/view.js`): health and fuel are 3.3% to 4.3% of the screen's
height on every tablet from 960 x 600 to 1366 x 1024. `tests/tablet-sizes.spec.mjs` holds this.

## 6. Stories

> Since 29 Dec 2026 a story is told in chapters: see **Chapters** at the end of this file. Where
> that section and this one differ (stars per chapter, what wins a story plane, how serpent
> sizes are set), that section is the rule.

- Stories 1 to 6: any plane. Stories 7 to 9: tier 2. Story 10: tier 3. Tier 4 is never
  asked for.
- Three stars each: reach the gate; gather 60% of the blessings; find the three treasure
  chests in one flight. The first two chests are a small feat, the third is hard, and all
  three are off the line the blessings draw.
- Memory Match and the other games open with three stars in their story.
- Each story ends in a finale built by hand, the length of its last scene: its ideas met
  again one at a time, each with two or three seconds to itself and open sky between.
  Eden's: a waterfall and a wall of grass after it; three sections of wind, each blowing
  one way the height of the sky (down, up, down); three monkeys in a row, the third
  throwing its coconuts into a rising wind that sweeps them up fast; grass in rising
  stairs; then open sky to the gate. A line of blessings shows the way through.
- Wind is drawn as wind, with no arrows: streaks and leaves sliding the way it blows, more
  and faster for a stronger wind. It blows one way per section.
- The gate stands well clear of the last hazard: the story ends on open sky.
- Hazards of one kind come in sizes, set by where they stand in the flow. Eden's serpents:
  short when a waterfall, monkey or grass follows within 200 m (the plane must be on line
  for it) ; long when there is open sky round them (180 m before, 230 m after), which makes
  the big moments; medium otherwise. The first of each kind is never long.
- A hazard never helps. Nothing is placed where it would carry the plane clear of another
  hazard: wind stands well away from serpents, and blows down or up by turn.
- A hazard that grows is seen growing. A tree serpent hangs a head and neck clear of the
  leaves whatever its size; a rearing serpent is low when it comes onto the screen and
  rises as the plane approaches, reaching its height a moment before the plane arrives.
- Every story ends with a landing. From the chequered line on the child has no control:
  the plane flies through the gate, glides down, touches the grass, hops once and rolls to
  a stop (about five seconds), and only then does the story's ending open. It cannot be
  failed.
- Things worth having are always drawn in front of hazards and scenery.
- Each story has its own great hazards, sized to be read at a glance, and set pieces that
  teach one idea each (go under, go over, stay above, go in high, time it).

## 7. What we measure

`npm run score` prints the scorecard for tablet or phone, Normal or Hard. Three standard
pilots (careful, average, late: they differ only in how far ahead they look) fly every story
in a plane of every tier. Each number is the mean of three flights.

**Pressure** is the headline: bars an average pilot loses in the story, divided by the bars
the plane has.

| Pressure   | Meaning                                       |
| ---------- | --------------------------------------------- |
| under 0.3  | too easy to notice                            |
| 0.3 to 0.7 | the target for the plane a story is meant for |
| 0.7 to 1   | hard but fair                                 |
| over 1     | needs better flying or a stronger plane       |

Also on the card: hazards met and bars at risk, share of blessings gathered, lowest fuel,
what the flight paid against the price of a part, and seconds. For the plane: bars, tank,
boosts, climb and dive, and the metres it takes to rise or drop 30% of the sky.

Other tools: `npm run chests` (the share of routes that reach each chest: 2% to 30%, never
0), `npm run feel` (seconds from touch to movement), `npm run balance` (flights a new player
needs), `npm run check` (lint and every test).

**Targets for a story to be called done**

| Measure                                                   | Target                                                          |
| --------------------------------------------------------- | --------------------------------------------------------------- |
| Pressure, average pilot, the plane the story is meant for | 0.3 to 0.7 on Normal                                            |
| Pressure, same plane, late pilot                          | under 1 on Normal                                               |
| Pressure on Hard, same plane                              | higher than Normal, under 1.3                                   |
| Pressure, one tier above                                  | lower than the tier it is meant for                             |
| Each chest                                                | reachable on both screens and both modes; the third the hardest |
| Fuel                                                      | never runs dry for the average pilot                            |
| Pay                                                       | 0.7 to 1.3 flights a part                                       |
| Tablet and phone                                          | Pressure within 0.2 of each other                               |
| Finishable without the boost                              | always                                                          |

The pilots steer more exactly than a child and gather nearly every blessing. Read their
numbers against each other and against these targets; a child's own numbers will be worse.

## 8. Where each story stands

Measured 27 Dec 2026, tablet, Normal, plane the story is meant for.

| Story            | Pressure                                     | State                                                                                                                                             |
| ---------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Garden of Eden | 0.33 tablet, 0.56 phone                      | being finished; the pattern for the rest                                                                                                          |
| 2 Noah's Ark     | 0.00 average pilot, 0.89 late pilot (28 Dec) | laid out by hand (see below): sunshine, cloud row, flood, water with sharks. The water stretch has too little pressure and there is no finale yet |
| 3 to 10          | 0.00 to 0.08                                 | not yet rebuilt: no pressure, so the plane they ask for is not yet earned                                                                         |

Next: finish Eden, then take the stories one at a time, in order, each to the targets above.

### Noah's Ark, as built (28 Dec 2026)

Set by Daniel: a bright sunny start; a longer flight than Eden; the sky darkens about a fifth of
the way in; a row of big storm clouds, some high and some low, to thread; then a waterfall that
floods the level, and water along the bottom for the rest. It is a storm level: the water keeps
rising toward the end. The water is not scenery: touching it has a cost. Sea creatures leap out
and go back in; they are different kinds, told apart by colour, and the bigger the kind the
higher it leaps. No hazard wears the ringed "!" mark.

| Metres         | What is there                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------- |
| 0 to 1,000     | sunshine: lamps, a rainbow, and the blessings strung along one long wave (practice), no hazard    |
| 800 to 1,150   | the sky darkens and rain begins                                                                   |
| 1,050 to 1,620 | five storm clouds in a row: under the lightning of a high one, over the top of a low one, in turn |
| 1,800          | the cloudburst: presses the plane down, never into the water by itself. Go in high                |
| 1,800 to 5,650 | water (64% of the flight): sea creatures and storm clouds in turn                                 |
| 3,300 to 4,850 | the water rises from 100 to 310 units deep (`tide` on the level record)                           |
| 4,560 to 5,130 | the last of the storm, at high water: the whale, a low cloud, a high cloud, a shark               |
| 5,150 to 5,450 | the sky clears                                                                                    |
| 5,650 on       | the water sinks away; dry ground for the landing at the gate (5,940)                              |

- The flight is 6,000 m (`len` on the level record); every other story is 5,000 m.
- A storm cloud is solid, and so is its lightning. Lightning costs two bars; a sea creature costs one.
- **Water.** Every time the plane touches the water it loses one bar, is slowed as by any bump,
  and is thrown high off the surface in a sheet of spray. Pull up at once, or it comes down on
  the water again about a second later and loses another. Being dazed from an earlier bump does
  not protect it. A plane with no fuel or no health goes under and the flight ends. (`WATER` in
  flight/run.js.) The first version held a dazed plane at the surface for 2.5 s, which read as
  "nothing happens": do not go back to that.
- **Sea creatures** (`SEA_KINDS` in render/noah-hazards.js). Each is a fin (the whale: a back
  and a spout) until the plane is near, then leaps once, timed so its top meets the plane.

  | Kind   | Colour | Size | Leap (share of the air above the water) |
  | ------ | ------ | ---- | --------------------------------------- |
  | little | orange | 0.72 | 0.26                                    |
  | blue   | blue   | 1    | 0.40                                    |
  | great  | purple | 1.3  | 0.54                                    |
  | whale  | navy   | 1.7  | 0.66                                    |

- **Reasons to fly low.** Four rows of five blessings skim the waves. Twice a high cloud's long
  lightning leaves only a gap above the water (a row of blessings runs through it) and a shark
  waits just past it: under the lightning, then up over the leap.
- Hard has six clouds in the row and six more sharks, in the same places otherwise.
- Pressure, starter plane, average pilot: 0.22 on Normal, 0.00 to 0.33 on Hard (the late pilot:
  1.11 and 2.17). The lab pilots do not dive for the skimming rows, so a child who does will
  meet more than this.
- Chests (share of test routes that work): Normal 8%, 10%, 5%; Hard 6 to 10%, 5%, 5%. The third
  is just above the water behind the whale.
- Every blessing is reachable on tablet and phone, both modes.

Open: the sunny opening has no creature of its own yet (animals coming two by two?); the average
pilot's pressure on Normal is a little under the 0.3 target.

### The page before a flight (28 Dec 2026)

Tapping a story on the map opens its page (ui/briefing.js) instead of starting the flight. Fly
Again on the finish card still starts at once. Set by Daniel: clear, well-defined sections; the
two levels of difficulty and what is won on each must be obvious; pictures before words, and
words only where they help (never stating the obvious); no generic green ticks.

- A bar: Home, the story's name, Workshop. Left column, never scrolling: the picture, the best
  score, and Fly! wearing the chosen level's name.
- **Your stars**: a table with a row for Normal and a row for Hard, and a column for each thing
  to win (gate, blessings, chests or star, sticker). Each cell is that thing's own picture from
  the flight: a grey ghost in a dashed slot until it is won, then in colour, stuck on askew and
  stamped with a gold seal. The chosen level's row is lit; tapping the other row chooses it.
- **Next**: the first thing not yet won on the chosen level, with a hint worth reading (a
  story's `tips`: for the chests, where to look). When all is won it points to the other level.
- **The mission** (`flight`) and **The story** (`about` and the verse).
- Checked at 915 x 330 (a phone on its side with the browser's bars showing): every section and
  Fly! are on the first view. Below 350 px high the three sections of words stand side by side
  and the story is told by its verse alone.

### Plane art and collisions: the spec (28 Dec 2026)

Agreed with Daniel: plane size affects gameplay, so every plane is redrawn to one spec and the
levels are designed against it. Each plane has two pictures.

**1. The flight picture** (what is flown and what hazards are tested against)

| Rule      | Value                                                                             |
| --------- | --------------------------------------------------------------------------------- |
| View      | true side profile, flat-on, no perspective; nose to the right; flying level       |
| Canvas    | 1200 x 400 px, transparent or plain white background, nothing else in the picture |
| Length    | nose to tail fills the width (a 2% margin each side)                              |
| Height    | everything (wings, tail, wheels) within 25% to 35% of the length                  |
| Wings     | seen edge-on: a thin shape, never spread toward the viewer                        |
| Propeller | the round hub only, no blades: the game draws the spinning propeller              |
| Light     | soft, from the upper left; no cast shadow                                         |
| Style     | hand-painted storybook, clean dark-brown outline, the same on every plane         |

**2. The showcase picture** (Workshop, map, prizes; never flown)

A hero portrait: three-quarter view from the front and a little below, banking into a climb,
1024 x 1024 px, transparent or plain white background. It may be as grand as the plane deserves.

**Collisions, once the flight pictures are in** (not built yet: with the old three-quarter
pictures it would make the tall planes far easier to hit than the Glider)

- The plane is a rounded bar: 80% of the drawn length, 65% of the drawn body height.
- Pickups keep a generous reach, larger than their pictures.
- Size is a trade-off between planes, within about 15% in length from smallest to largest, and
  is shown as a stat in the Workshop. Every level is measured with the smallest and the largest.

**Close calls** (built): passing a thing that hurts within 58 units above or below it, without
being hit, pays one blessing's worth ("Close! +n") once it is behind. Things that only push
(wind, the cloudburst, the waterfall) do not count. `CLOSE` in flight/run.js. This rewards
precise flying; the touch test itself stays a little forgiving.

### The new planes, and the child in the cockpit (28 Dec 2026)

Set by Daniel: the tiers, the Workshop and their principles stay. The bought planes are being
redrawn one at a time as one friendly aeroplane shape with a theme (colours, markings), each to
the spec above; a new plane takes the old one's place in the list, so tiers and prices hold. The
story planes, which are won, are kept. Each has a picture to fly and one to show in menus
(`show` on the plane's record; `planePic()` picks it). A plane belongs with a story where it can:

| Place          | Plane           | Flight picture                           | Why there                                                       |
| -------------- | --------------- | ---------------------------------------- | --------------------------------------------------------------- |
| 1 (the first)  | **Eden Glider** | `plane-eden-glider`, 30% as tall as long | honey wood, a leaf for a tail, a vine: the garden's own         |
| 2 (100 to buy) | **Dove**        | `plane-dove`, 33%                        | Noah's dove: about what a player has earned on reaching the Ark |

A painting is cut from its paper by `tools/cut-plane.py`; the prompts are in art-src/ART-BRIEF.md.

A plane with an open cockpit has a `seat`, and the chosen child is drawn in it, head and
shoulders above the rim. The children are data (data/pilots.js: skin, hair, hair style, scarf)
drawn by render/pilot.js, so they are the same size in every plane and adding one is adding a
line. There are six, deliberately not alike; the choice is made in the Workshop's Planes tab and
saved as `G.pilot`. They are drawn in code for now; painted children can replace them later.

### Chapters (29 Dec 2026)

Set by Daniel: each story is told in **three chapters**, each a flight of its own. Each one is a
little harder than the one before and brings in more; the third is the longest and the hardest
and ends the story. A player must not see the whole journey from the start: the map is uncovered
as they go. Eden is built this way first, and is the pattern for the rest. Noah and stories 3 to
10 are still one flight each until they are rebuilt.

**How it works**

- A story's record lists `chapters` (data/levels.js): each has a name, a length, two of the
  story's four paintings as its scenes, a mission and hints. `game.ch` is the chapter in flight.
- Stars, the sticker and the best score are kept for each chapter (`G.rate["eden.2"]`), three
  stars a chapter, nine a story.
- A chapter's gate opens the next chapter and offers it at once ("Chapter 2: ... ▶"). Only the
  gate of the last chapter finishes the story, shows its ending and opens the next story.
- A story's plane is won when everything in the story is won: in every chapter the three stars
  and the sticker, each on either level of difficulty.

**The map** (redrawn 29 Dec 2026, set by Daniel: the chapters of a story are seen on the map
itself, not behind a story's picture) is one trail that scrolls sideways on every screen. Each
story reached is a piece of land in its own colour with its name on a flag, and on it a stop
for each chapter, in order: a finished one shows its three stars for the chosen level, the
one to fly next glows and says Play, one not yet opened is grey with a lock. After the last
land stands one cloud with a question mark: nothing says what it is or how many more there
are. On a tablet the trail swings up and down as far as there is room.

**The page before a flight** is for one chapter, and the story is what it is about (set by
Daniel, 29 Dec 2026). Bar: back to the map; a mark of which story this is (its picture and
name in its own colour, and "Chapter 1 of 3") with the chapter's name as the title; and the
way to the Workshop, a blue button showing the player's own plane, "Upgrade my plane" and the
blessings there are to spend. Then the chapter's picture, large, beside the story that
chapter tells and its Bible verse (each chapter has its own `about`, `verse` and `ref`). Under
the story: a switch, Steady or Brave, and what is won on the chosen one only (gate,
blessings, chests, sticker; tap the other to see its own), and Fly!, which stands out by its
colour and glow, not its size.

**No words a child does not need.** Menus carry no mission blurbs, hints or tips. Before a
word goes on a menu, ask whether a child needs it to act; if not, it is left out.

**One name for each thing.** The two levels of difficulty are **Steady** and **Brave** on
every page (never Normal and Hard).

**Phones.** On a phone on its side (about 330 px high) the bars at the top and bottom of every
menu are slim: buttons there are 34 to 38 px tall, not 44, so that the thing the menu is for
gets the room. A stop's picture on the map is sized from the room left between the banner and
the doors. Tablets keep the big buttons.

**Desktop computers.** On a big monitor (1400 x 760 or more, with a mouse) the game is not
stretched over the whole screen: it plays in a window in the middle, on black, at most 860 px
high. A button on the map ("Fill the screen" / "Smaller window") switches, and the choice is
kept (`ffwin` in localStorage). The window is an iframe of the game itself (index.html), so
every size rule in the CSS sees the window's size. Tablets and phones are never windowed.

**Rules every chapter keeps** (the design principles for laying out a level)

| Rule                | What it says                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Length              | chapter 1 about 2,800 m (33 s), chapter 2 about 3,200 m (38 s), chapter 3 about 4,200 m (50 s)                                                                      |
| New things          | each chapter brings in one or two new hazards, met alone first, then with what came before                                                                          |
| Opening             | no hazard in the first 300 m, and nothing low to collect while the plane is still on its launch arc                                                                 |
| Spacing             | on Normal, 140 m or more between two hazards, unless they are one idea (a waterfall and its wall, a serpent and its brood)                                          |
| What a plane can do | the starter plane rises 30% of the sky in about 43 m and drops it in about 80 m. No move asked on Normal needs more than that with 50 m to spare                    |
| One way through     | where a hazard leaves one way through, a row of blessings runs along it, and that row is safe: nothing is ever thrown or flown along it                             |
| No clashes          | two rows of blessings never ask for two heights at the same place, and none stands inside a waterfall or a lifting wind: the sticker must be possible in one flight |
| Fruit               | one healing fruit in chapters 1 and 2, two in chapter 3, each before the hardest stretch                                                                            |
| Chests              | three a chapter, each beside one of that chapter's hazards and off the line of blessings; every one checked with `npm run chests` (never 0%)                        |
| Ending              | the last 140 m before the gate are open sky; chapter 3 ends with the story's finale                                                                                 |
| Hard                | the same layout with more hazards and narrower gaps; never a faster plane                                                                                           |

**Eden, as built** (flight/eden-level.js: every hazard is a row in a table, in metres)

| Chapter                    | New                                                     | Also                                       |
| -------------------------- | ------------------------------------------------------- | ------------------------------------------ |
| 1 Morning in the Garden    | growing grass, bees, waterfall, the fruit bird, monkeys |                                            |
| 2 The Serpent in the Trees | tree serpent, rearing serpent, three winds              | bees, grass, waterfall, a monkey           |
| 3 Leaving the Garden       | winged serpents in formations                           | tree and rearing serpents; then the finale |

- **The fruit bird** (a toucan, so it is not taken for the parrots in the painting) flies ahead
  of the plane, slower than it, letting fruit fall. The fruit dropped first has fallen far by
  the time the plane arrives and the last is still high: the way is under the bird.
- **Winged serpents** are small and come in formations that leave one way through: a _curtain_
  (one above another, with one window that rides up and down), a _line_ (a row that ripples), a
  _wheel_ (a turning ring; the second chest is in its middle), and a _brood_ (they wait in a
  tree and fly out as its serpent comes down, leaving a way under its chin). Windows are 300
  units on Normal and 260 on Hard.
- The finale is the one Eden had: waterfall and wall, three winds, three monkeys, the stairs.
- Serpent sizes are now set by hand in the tables, not worked out from the gaps.
- A monkey on a low rock waits before its first throw. Thrown at once, its high lob topped out
  exactly on the line of blessings over it as the plane arrived, so the safe line was always
  hit. (This was true of the old finale too.)

**Measured** (29 Dec 2026, tablet; pressure = bars an average test pilot loses / bars the plane has)

| Chapter | Normal, bare plane | Normal, tier 1 | Hard, bare plane | Hard, tier 1 |
| ------- | ------------------ | -------------- | ---------------- | ------------ |
| 1       | 0.33               | 0.22           | 2.00             | 0.33         |
| 2       | 0.17               | 0.00           | 0.33             | 0.00         |
| 3       | 0.00               | 0.00           | 1.33             | 0.17         |

The test pilots see every moving hazard exactly and react at once, so they fly chapters 2 and 3
almost clean. Those numbers say the chapters are fair (nothing is unavoidable); they do not say
the chapters are easy, and a child will lose more to the serpents' surprises and the moving
windows than these pilots do. How hard chapters 2 and 3 really are is to be judged by play.
Every chest can be fetched (the hardest: about 2% to 8% of simple routes) and every blessing can
be collected in one flight, on both levels, tablet and phone.
