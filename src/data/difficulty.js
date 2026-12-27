// How hard the game plays. One record per level of difficulty; every number is a plain
// multiplier on what the game does today, so Steady (all ones) is exactly the game as tuned
// in data/levels.js, data/planes.js and FEEL in flight/run.js.
//   id         what is saved (G.diff)
//   name       the word on the switch
//   label      one plain word for a child who does not know the name
//   icon       the small picture on the switch
//   about      one line saying what the level means, shown when it is picked
//   medal      1, 2 or 3: what finishing a story on this level is worth (G.won)
//   medalName  the medal's metal; `color` is its colour, for the map's stars
//   speed      forward speed of the plane
//   hazGap     metres between hazards (above 1: fewer of them)
//   bigHit     health bars a great hazard costs (a serpent, lightning); small ones cost one
//   fuelUse    fuel burned per second
//   wind       how hard a gust pushes
//   blessings  blessings earned, from pickups, distance and the finish prize
//   keepStar   true if a bump does not shake loose the star being carried to the gate
// After changing a number run `npm run balance` (it plays all three) and `npm run feel`.
export const DIFFICULTIES = [
  {
    id: 'gentle',
    name: 'Gentle',
    label: 'Easy',
    icon: '🪶',
    about: 'Gentle: a slower plane, softer bumps and lighter winds.',
    medal: 1,
    medalName: 'bronze',
    color: '#cd7f32',
    speed: 0.85,
    hazGap: 1.5,
    bigHit: 1,
    fuelUse: 0.6,
    wind: 0.7,
    blessings: 1,
    keepStar: true,
  },
  {
    id: 'steady',
    name: 'Steady',
    label: 'Normal',
    icon: '✈️',
    about: 'Steady: the journey as it was made.',
    medal: 2,
    medalName: 'silver',
    color: '#b9c2cc',
    speed: 1,
    hazGap: 1,
    bigHit: 2,
    fuelUse: 1,
    wind: 1,
    blessings: 1,
  },
  {
    id: 'brave',
    name: 'Brave',
    label: 'Tricky',
    icon: '⚡',
    about: 'Brave: faster, stronger winds, and more blessings!',
    medal: 3,
    medalName: 'gold',
    color: '#f2b705',
    speed: 1.18,
    hazGap: 0.65,
    bigHit: 2,
    fuelUse: 1.3,
    wind: 1.25,
    blessings: 1.5,
  },
];

/** The level every save starts on, and what a missing or unknown id means. */
export const DEFAULT_DIFFICULTY = 'steady';

/** The record for a saved id; Steady for anything unknown. */
export function difficultyOf(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES.find((d) => d.id === DEFAULT_DIFFICULTY);
}
