export const AREAS = [
  {
    id: 'eden',
    name: 'Garden of Eden',
    next: "Noah's Ark",
    line: 'God made a good world, and he stays close.',
    bg: 'eden',
    mark: 'tree',
    sky: '#d7eefb',
  },
  {
    id: 'noah',
    name: "Noah's Ark",
    next: "Abraham's Tent",
    line: 'God kept Noah safe through the storm.',
    bg: 'noah',
    mark: 'ark',
    sky: '#d5e6f0',
  },
  {
    id: 'abraham',
    name: "Abraham's Tent",
    next: 'Garden of Eden',
    line: 'God promised a family as many as the stars.',
    bg: 'abraham',
    mark: 'tent',
    sky: '#3a4e86',
  },
];

export const BOOK = [
  {
    id: 'lion',
    name: 'Lion',
    pair: '2 lions',
  },
  {
    id: 'zebra',
    name: 'Zebra',
    pair: '2 zebras',
  },
  {
    id: 'elephant',
    name: 'Elephant',
    pair: '2 elephants',
  },
  {
    id: 'giraffe',
    name: 'Giraffe',
    pair: '2 giraffes',
  },
  {
    id: 'sheep',
    name: 'Sheep',
    pair: '2 sheep',
  },
  {
    id: 'bear',
    name: 'Bear',
    pair: '2 bears',
  },
  {
    id: 'camel',
    name: 'Camel',
    pair: '2 camels',
  },
  {
    id: 'kangaroo',
    name: 'Kangaroo',
    pair: '2 kangaroos',
  },
  {
    id: 'penguin',
    name: 'Penguin',
    pair: '2 penguins',
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    pair: '2 rabbits',
  },
  {
    id: 'owl',
    name: 'Owl',
    pair: '2 owls',
  },
  {
    id: 'turtle',
    name: 'Turtle',
    pair: '2 turtles',
  },
];

export const EDEN_MAIN = [
  {
    id: 'fruit',
    name: 'Garden fruit',
    note: 'God put fruit trees in the garden for people to enjoy. (Genesis 2:9)',
  },
  {
    id: 'lily',
    name: 'White lily',
    note: 'God fills the world with flowers more lovely than any king. (Matthew 6:28-29)',
  },
  {
    id: 'leaf',
    name: 'Tree of Life leaf',
    note: 'God put the tree of life in the middle of the garden. (Genesis 2:9)',
    rare: 1,
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    note: 'God made every winged creature, and it was very good. (Genesis 1:21)',
  },
];

export const EDEN_BONUS = [
  {
    id: 'feather',
    name: 'Peacock feather',
    note: 'God made beautiful birds, and he saw that they were good. (Genesis 1:20-21)',
  },
  {
    id: 'stone',
    name: 'River stone',
    note: 'A river watered the garden and flowed out from Eden. (Genesis 2:10)',
  },
  {
    id: 'nest',
    name: "Bird's nest",
    note: 'God made the birds of the sky and blessed them. (Genesis 1:22)',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    note: 'God made the plants and trees, and saw that they were good. (Genesis 1:12)',
  },
];

export const NOAH_T = [
  {
    id: 'olive',
    name: 'Olive branch',
    note: 'The dove brought Noah an olive leaf. The land was dry! (Genesis 8:11)',
  },
  {
    id: 'dove',
    name: 'Dove',
    note: 'Noah sent a dove to see if the water had gone down. (Genesis 8:8)',
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    note: 'God set a rainbow in the sky. It is his promise to care for the earth. (Genesis 9:13)',
  },
  {
    id: 'hammer',
    name: 'Hammer and plank',
    note: 'Noah obeyed God and built the ark of gopher wood. (Genesis 6:14, 22)',
  },
];

export const ABR_T = [
  {
    id: 'star',
    name: 'Promise star',
    note: 'God told Abraham to count the stars. His family would be just as many. (Genesis 15:5)',
  },
  {
    id: 'tent',
    name: "Abraham's tent",
    note: 'Abraham left home and lived in tents, trusting God to show the way. (Genesis 12:8)',
  },
  {
    id: 'lamb',
    name: 'Little lamb',
    note: "Abraham cared for his flocks while he waited on God's promise. (Genesis 13:2)",
  },
  {
    id: 'staff',
    name: 'Walking staff',
    note: 'Abraham walked where God sent him, one step at a time. (Genesis 12:1, 4)',
  },
];

export const ALL_T = [...EDEN_MAIN, ...EDEN_BONUS, ...NOAH_T, ...ABR_T];
