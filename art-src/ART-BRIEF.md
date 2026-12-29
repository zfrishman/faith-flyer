# Art brief: prompts for new Faith Flyer artwork

Two things are needed: one continuous background painting per story (ten in all), and two
pictures of every bought plane. Paste the style block first, then the prompt for the
piece you want.

## What the game needs from each background

- One continuous painting per story, read left to right like a scroll: the story's four
  moments flow into each other through the landscape itself (a path, a river, the weather, the
  time of day). No panels, borders, frames or hard joins.
- Shape: very wide, about 4.8 times as wide as it is tall. Deliver at least 5184 x 1080 pixels
  (PNG or high-quality JPG). Taller is fine as long as the shape is kept.
- Top fifth: calm sky with nothing important in it. The game's progress bar sits there.
- Bottom eighth: plain ground, water or sand. The plane lands there and pickups float above it.
- Middle band: keep it open. The plane, hearts and hazards fly here, so the big figures and
  buildings should sit low and toward the back, at a modest size. Nothing should be so large
  that a toy plane looks tiny beside it.
- No text, letters, numbers, signatures or watermarks anywhere.
- People are gentle, friendly and fully clothed, drawn for children aged 6 to 10. Nothing
  frightening: no blood, no weapons in use, no one hurt.
- Name the finished files `pan-<story>.png` (for example `pan-noah.png`) and put them in
  `art-src/masters/`.

## Style block (paste before every prompt)

> Children's storybook illustration in soft watercolour and gouache on textured paper. Warm,
> gentle light, rounded friendly shapes, fine hand-painted detail, soft edges, a calm and
> joyful mood for children aged 6 to 10. Muted natural colours with a few bright accents.
> No text, no lettering, no borders, no frames, no watermark, no photorealism, no 3-D render.

## Layout block (paste after the style block for backgrounds)

> A single seamless panoramic landscape, extremely wide (aspect ratio about 4.8 to 1), read
> from left to right as one continuous scene with no panels and no dividing lines. The top
> fifth is open sky with nothing but soft cloud. The bottom eighth is plain ground. Figures,
> animals and buildings are small to medium, placed low and in the middle distance, leaving
> the middle of the sky open. The scene changes gradually from left to right:

## The ten backgrounds

**1. Garden of Eden** (`pan-eden`)

> Far left: a misty golden morning in a garden, a waterfall, fruit trees, deer drinking at a
> stream. Moving right: full bright day, parrots and butterflies, a lion resting beside a
> lamb, a peacock, an elephant in the trees. Further right: a great glowing Tree of Life on a
> small hill with a stream curling round it. Far right: warm orange evening, the garden
> opening to an ornate golden gate with a path leading through it.

**2. Noah's Ark** (`pan-noah`)

> Far left: green hills in sunshine, a half-built wooden ark on its frame, pairs of animals
> (sheep, rabbits, giraffes, elephants) walking toward it along a path. Moving right: the sky
> darkens, grey rain clouds gather, the finished ark with its door open. Further right: the
> ark riding high blue-green waves in steady rain. Far right: the rain has stopped, calm
> water, the ark resting on a mountainside under a wide bright rainbow, a dove in the sky.

**3. Abraham** (`pan-abraham`)

> Far left: a dry sunlit land, a small family with donkeys and sheep walking a long dusty
> road. Moving right: striped tents pitched beside palm trees and a well as the sun sets in
> orange and rose. Further right: dusk turning to deep blue, a campfire, the first stars.
> Far right: a clear night sky crowded with countless bright stars above a quiet hill, one
> small figure looking up in wonder.

**4. Joseph** (`pan-joseph`)

> Far left: green pasture, a boy in a bright many-coloured striped coat among sheep.
> Moving right: a rocky hillside with a round stone well or pit, empty, the coat laid on a
> rock. Further right: the land turns to golden Egyptian fields, stone granaries and rows of
> woven baskets heaped with grain, palm trees and a wide river. Far right: a sunlit courtyard
> with columns where a family of brothers embrace in welcome.

**5. Red Sea** (`pan-redsea`)

> Far left: a camp of coloured tents on a sandy shore beside a calm blue sea, families
> gathered. Moving right: the wind rises, clouds sweep in, waves build. Further right: the
> sea stands up in two tall shining walls of water with a dry sandy path between them, fish
> visible inside the water. Far right: families walking out safely onto the far shore in
> warm golden light, the sea calm again behind them.

**6. Jericho** (`pan-jericho`)

> Far left: a great sandstone city with high walls and towers on a plain, a line of people
> walking around it carrying banners. Moving right: priests in robes blowing curved rams'
> horn trumpets, dust rising. Further right: long cracks running up the walls, stones
> beginning to tumble. Far right: the walls fallen into gentle heaps of stone, sunlight
> breaking through the dust, people cheering with raised arms.

**7. David and Goliath** (`pan-david`)

> Far left: a shepherd boy with a small harp watching sheep on a green hillside. Moving
> right: a wide valley with a stream of smooth stones, two camps of tents on opposite hills.
> Further right: a very tall soldier in bronze armour standing far off on the valley floor,
> seen from a distance and not frightening. Far right: the boy standing safe and glad on the
> hill in bright morning light, people cheering behind him, the tall soldier's helmet lying
> on the grass.

**8. Daniel** (`pan-daniel`)

> Far left: a room in a Babylonian palace with a tall open window, a man kneeling in prayer
> in warm light. Moving right: a stone courtyard leading down steps to a heavy round stone
> door. Further right: inside a cave-like den lit by a soft golden glow, several large lions
> sitting calmly like big cats around a peaceful man. Far right: early morning light pouring
> into the den, the lions asleep, the man safe and smiling, a gentle angelic light above.

**9. Jonah** (`pan-jonah`)

> Far left: a busy harbour with a wooden sailing ship leaving under a bright sky. Moving
> right: open sea, dark storm clouds, tall waves, the small ship tossed about. Further right:
> under a calmer sky a huge, friendly, smiling blue whale at the surface with a spout of
> water. Far right: a sunny beach with a man walking toward a distant walled city with
> towers, the people at its gates welcoming him.

**10. Bethlehem** (`pan-bethlehem`)

> Far left: a quiet road through hills at dusk, a man leading a donkey that carries a woman.
> Moving right: night falls, shepherds with sheep on a hillside looking up at one very bright
> star. Further right: the star grows larger and its light falls in a soft beam, three
> travellers on camels crossing the hills. Far right: a small stable in a little town glowing
> with warm light under the star, a manger, gentle animals, visitors kneeling.

## The planes

Every bought plane needs two pictures, to the spec in DESIGN.md ("Plane art and collisions").
Give the tool `art-src/masters/plane-dove.png` as a style reference for both. Each prompt is
the frame below with the plane's own description put in; the Eden Glider's is given as the
model.

**The flight picture** (flown in the game)

> Children's storybook illustration in soft watercolour and gouache on textured paper, with a
> clean dark-brown outline. Warm gentle light from the upper left. [THE PLANE] seen exactly
> from the side, a flat true profile with no perspective, nose pointing right, flying level.
> It has a friendly, rounded, chubby body like a carved toy. One open cockpit near the middle
> with a brown leather rim and a tiny windscreen at its front; the cockpit is empty, with no
> pilot and no seat showing above the rim. The wing is seen edge-on as one thin, short shape
> low on the body. [ITS MARKINGS.] No propeller blades, no wheels, no strings, no wires. The
> whole plane is long and low: about three times as long as it is tall, filling the width of
> the picture. Isolated on a plain flat white background, no cast shadow, no ground, no sky,
> no text, no lettering, no name plate, nothing else in the picture. Wide 3:1 picture.

**The showcase picture** (shown in the Workshop, on the map and as a prize)

> Children's storybook illustration in soft watercolour and gouache on textured paper, with a
> clean dark-brown outline. Warm golden morning light. A hero portrait of the same [THE
> PLANE], seen in three-quarter view from the front and a little below, banking into a gentle
> climb, wings spread wide. [ITS MARKINGS.] An open cockpit with a brown leather rim and a
> tiny windscreen, empty, no pilot. Isolated on a plain flat white background, no ground, no
> sky, no text, nothing else in the picture. Square picture.

**Eden Glider** (the first plane)

- The plane: "a small handmade wooden toy glider" of warm honey-coloured wood with visible
  grain and a few fine plank lines; a smooth rounded nose cap of darker polished wood; no
  propeller, no engine, no exhaust.
- Its markings: wingtips pointed like leaves; a tail fin shaped like a single large upright
  green leaf with a painted centre vein; a carved vine with five or six bold green leaves and
  one small white blossom along the side behind the cockpit. In the showcase picture, leaf
  veins carved into the wings and a few green leaves and golden sparkles drifting behind.

**Checking a picture before it goes in**

- The flight picture is flat-on: if the top of the far wing shows, or both wings are spread,
  it is not a side view.
- The cockpit is empty: the game draws the chosen child.
- Markings are bold: the plane is flown at about a fifth of the screen's width.
- No lettering anywhere (the first glider came with a tiny name plate, painted out by hand).

Then `python tools/cut-plane.py <picture> plane-<name>` (and `show-<name>`) cuts it from its
paper into `art-src/masters/`, and `npm run art` and `npm run build` ship it.

## Getting good results

1. Make the glider and one background first and compare them to the current game side by
   side before making the other nine.
2. Once one background looks right, give it to the tool as a style reference for the rest, so
   all ten look like the same book.
3. Most tools will not make a 4.8-to-1 picture in one go. Make the left third at the widest
   shape offered (16:9 or 21:9), then use the tool's "extend", "outpaint" or "pan right"
   feature twice, pasting the next part of the prompt each time. This also gives the gradual
   left-to-right change the game wants.
4. Check each picture at the size the game shows it: the top fifth must be quiet sky and the
   middle band open. Reject any with text, extra limbs, or figures cut off at the edges.
5. Ask for the highest resolution, or use the tool's upscaler, to reach 1080 pixels tall.
