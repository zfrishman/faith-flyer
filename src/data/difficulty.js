// How hard the game plays. There are two levels, and they differ in how many mistakes there
// are to make and what a mistake costs, never in how the plane flies: speed, climb and fuel
// are the same on both, so choosing a level is not a way to get a faster plane. Those come
// from the Workshop.
//   id         what is saved (G.diff)
//   name       the word on the switch
//   label      one plain word for a child who does not know the name
//   icon       the small picture on the switch
//   about      one line saying what the level means, shown when it is picked
//   medal      2 or 3: what finishing a story on this level is worth (G.won)
//   medalName  the look of its stars: gold, or `blaze` (gold rimmed with fire); `color` goes with it
//   speed, fuelUse   kept at 1 on both levels (see above)
//   hazGap     metres between hazards (below 1: more of them)
//   bars       health bars the plane starts with (Armor adds to this)
//   bigHit     health bars a great hazard costs (a serpent, lightning); small ones cost one
//   hitCost    blessings a bump knocks loose
//   wind       how hard a gust pushes
//   extras     true if a story adds its hard-level hazards (Eden's extra grass)
//   blessings  blessings earned, from pickups, distance and the finish prize
// After changing a number run `npm run balance` (it plays both) and `npm run chests`.
export const DIFFICULTIES = [
  {
    id: 'steady',
    name: 'Steady',
    label: 'Normal',
    icon: '✈️',
    about: 'Steady: the journey as it was made.',
    medal: 2,
    medalName: 'gold',
    color: '#f5b324',
    speed: 1,
    fuelUse: 1,
    hazGap: 1,
    bars: 5,
    bigHit: 2,
    hitCost: 3,
    wind: 1,
    blessings: 1,
  },
  {
    id: 'brave',
    name: 'Brave',
    label: 'Hard',
    icon: '⚡',
    about: 'Brave: more to dodge, only three hearts, and more blessings!',
    medal: 3,
    medalName: 'blaze',
    color: '#ff7a2e',
    speed: 1,
    fuelUse: 1,
    hazGap: 0.6,
    bars: 3,
    bigHit: 2,
    hitCost: 8,
    wind: 1.25,
    extras: true,
    blessings: 1.5,
  },
];

/** The level every save starts on, and what a missing or unknown id means. */
export const DEFAULT_DIFFICULTY = 'steady';

/** The record for a saved id; Steady for anything unknown. */
export function difficultyOf(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);
}
