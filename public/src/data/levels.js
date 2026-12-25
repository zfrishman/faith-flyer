export const LEVELS = [
  {
    n: 'Garden of Eden',
    key: 'eden',
    bg: 0,
    play: 1,
    col: 'Garden treasures',
    game: 'Memory Match',
    verse: 'God sent them out of the garden.',
    ref: 'Genesis 3:23',
    tale: ['God made a beautiful garden.', 'People left the garden, but God still loved them.'],
  },
  {
    n: "Noah's Ark",
    key: 'noah',
    bg: 1,
    play: 1,
    col: 'Animal pairs',
    game: 'Wave Rider',
    verse: 'I have set my rainbow in the clouds.',
    ref: 'Genesis 9:13',
    tale: ['God kept Noah, his family, and the animals safe.', 'Then God put a rainbow in the sky.'],
  },
  {
    n: 'Abraham',
    key: 'abr',
    bg: 2,
    play: 1,
    col: 'Gold stars',
    game: 'Darts',
    verse: 'Count the stars. So shall your family be.',
    ref: 'Genesis 15:5',
    tale: ['God promised Abraham a family as many as the stars.', 'Abraham believed God.'],
  },
  {
    n: 'Joseph',
    key: 'joseph',
    bg: 3,
    play: 1,
    col: 'Wheat & coats',
    game: 'Pit Climb',
    verse: 'You meant to hurt me, but God used it for good.',
    ref: 'Genesis 50:20',
    tale: [
      'Joseph had a coat of many colors. His brothers were unkind, but God stayed with him.',
      'In Egypt, Joseph saved grain and fed many people, even his own family.',
    ],
  },
  {
    n: 'Red Sea',
    key: 'redsea',
    bg: 4,
    play: 1,
    col: 'Seashells',
    game: '',
    verse: 'The Lord will fight for you. You can be still.',
    ref: 'Exodus 14:14',
    tale: [
      "God's people were stuck at the sea, and the army was close.",
      'God opened a dry path. The people walked through, and God kept them safe.',
    ],
  },
  {
    n: 'Jericho',
    key: 'jericho',
    bg: 5,
    play: 1,
    col: 'Trumpets & notes',
    game: '',
    verse: 'Be strong and brave. I am with you.',
    ref: 'Joshua 1:9',
    tale: [
      'God told Joshua to be strong and brave.',
      'The people walked, the priests blew trumpets, and the walls fell. God kept his promise.',
    ],
  },
  {
    n: 'David & Goliath',
    key: 'david',
    bg: 6,
    play: 1,
    col: 'Stones & sheep',
    game: '',
    verse: "The battle is the Lord's.",
    ref: '1 Samuel 17:47',
    tale: [
      "A giant shouted at God's people. David was young, but he trusted God.",
      'God helped David. The battle belongs to the Lord.',
    ],
  },
  {
    n: 'Daniel',
    key: 'daniel',
    bg: 7,
    play: 1,
    col: 'Crowns & paws',
    game: '',
    verse: "My God sent his angel and shut the lions' mouths.",
    ref: 'Daniel 6:22',
    tale: [
      'Daniel prayed to God every day.',
      "God sent an angel, shut the lions' mouths, and kept Daniel safe.",
    ],
  },
  {
    n: 'Jonah',
    key: 'jonah',
    bg: 8,
    play: 1,
    col: 'Drops & fish',
    game: '',
    verse: 'God, you are kind and merciful.',
    ref: 'Jonah 4:2',
    tale: [
      'Jonah ran away, and a big fish carried him through the sea.',
      'Jonah prayed. God is kind, and God loves to forgive.',
    ],
  },
  {
    n: 'Bethlehem',
    key: 'beth',
    bg: 9,
    play: 1,
    col: 'Stars & lanterns',
    game: '',
    verse: 'Today a Savior was born for you. He is Christ the Lord.',
    ref: 'Luke 2:11',
    special: 'You flew through the whole Old Testament to Jesus!',
    tale: [
      'God kept every promise.',
      'On a quiet night in Bethlehem, Jesus was born. Angels told the shepherds the good news.',
    ],
  },
];

export function attachEdenScenes() {
  LEVELS[0].scenes = [
    {
      m0: 0,
      m1: 1250,
      key: 'e1',
      title: 'Morning in the Garden',
      haz: ['bee'],
      fruit: ['fig', 'grapes'],
    },
    {
      m0: 1250,
      m1: 2500,
      key: 'e2',
      title: 'The Garden Is Full of Life',
      haz: ['vine', 'bee'],
      fruit: ['grapes', 'pom'],
    },
    {
      m0: 2500,
      m1: 3750,
      key: 'e3',
      title: 'The Tree of Life',
      haz: ['leaf', 'vine'],
      fruit: ['orange', 'berry'],
    },
    {
      m0: 3750,
      m1: 5000,
      key: 'e4',
      title: 'Evening in the garden',
      haz: ['sn', 'thistle'],
      fruit: ['fig', 'pom'],
    },
  ];
  LEVELS[0].endSrc = 'art/eden-4.webp';
}

export function sceneAt(level, meters) {
  const list = LEVELS[level] && LEVELS[level].scenes;
  if (!list) return null;
  let i = 0;
  for (; i < list.length; i++) if (meters < list[i].m1) break;
  if (i >= list.length) i = list.length - 1;
  const s = list[i],
    next = list[i + 1];
  let fade = 0;
  if (next && meters > s.m1 - 150) fade = Math.min(1, (meters - (s.m1 - 150)) / 150);
  return {
    i,
    s,
    next,
    fade,
  };
}
