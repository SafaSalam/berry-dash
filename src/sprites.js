// Pixel maps. Each character is one pixel; '.' is transparent.
// Letters are looked up in a palette when the sprite is drawn.

export const PLUM = '#6b3f5e';

const BERRY_BODY = [
  '........OOOOOO..',
  '.......OPPPPPPO.',
  '.......OPPPPWKO.',
  '.......OPPPPKKO.',
  '.......OPPRPPPPO',
  '.......OPPPPOOOO',
  'O......OPPPPO...',
  'OO....OOPPPPOO..',
  'OPO..OPPBBPPPO..',
  '.OPOOPPPBBBPOPO.',
  '.OPPPPPPBBBPO...',
  '..OPPPPPBBPPO...',
  '...OPPPPPPPO....',
];

export const BERRY = {
  stand: [...BERRY_BODY,
    '....OPPOOPPO....',
    '....OPO..OPO....',
    '....OOO..OOO....'],
  runA: [...BERRY_BODY,
    '....OPPOOPPO....',
    '....OOO..OPO....',
    '.........OOO....'],
  runB: [...BERRY_BODY,
    '....OPPOOPPO....',
    '....OPO..OOO....',
    '....OOO.........'],
  // Crouched low to slip under bees.
  duck: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.........OOOOOO.',
    'O.......OPPPPWKO',
    'OO.....OPPPPPKKO',
    'OPOOOOOPPPRPPPPO',
    '.OPPPPPPBBBPOOOO',
    '..OPPPPPBBBPO...',
    '...OPPPPPPPPO...',
    '....OPPOOPPO....',
    '....OPO..OPO....',
    '....OOO..OOO....',
  ],
  // Dizzy eyes for the moment she bumps into something.
  hurt: [...BERRY_BODY.slice(0, 2),
    '.......OPPPPKWO.',
    '.......OPPPPWKO.',
    ...BERRY_BODY.slice(4),
    '....OPPOOPPO....',
    '....OPO..OPO....',
    '....OOO..OOO....'],
};

export const BERRY_PALETTE = {
  O: PLUM, P: '#ff9fbf', B: '#ffe3ec', W: '#ffffff', K: PLUM, R: '#ff6f9a',
};

export const OBSTACLES = {
  mushroom: [
    '...OOOO...',
    '.OORRWROO.',
    'ORRWRRRRRO',
    'ORRRRRWWRO',
    'OOOOOOOOOO',
    '..OCCCCO..',
    '..OCCCCO..',
    '..OOOOOO..',
  ],
  cactus: [
    '....RR....',
    '...OGGO...',
    '...OGLO.O.',
    '.O.OGGOOGO',
    'OGOOGLOGGO',
    'OGGOGGOGO.',
    '.OGGGLGGO.',
    '..OOGGOO..',
    '...OGLO...',
    '...OGGO...',
    '...OGGO...',
  ],
  jelly: [
    '...OOOO...',
    '..OHHJJO..',
    '.OHJJJJJO.',
    'OJJOJJOJJO',
    'OJJJJJJJJO',
    'OJRJJJJRJO',
    'OJJJJJJJJO',
    '.OJOJJOJO.',
    '..O.OO.O..',
  ],
};

export const OBSTACLE_PALETTE = {
  O: PLUM, R: '#ff7aa2', W: '#ffffff', C: '#fff1df', G: '#8fd9b2', L: '#c8f2dc', J: '#b9a6ff', H: '#e9e1ff',
};

// Two wing frames; the bee faces left, toward Berry.
export const BEE = {
  up: [
    '..OOO.OOO.',
    '.OWWWOWWWO',
    '..OOOOOOO.',
    '.OYYKYKYYO',
    'OKYYKYKYYO',
    '.OYYKYKYYO',
    '..OOOOOOO.',
    '........O.',
  ],
  down: [
    '..........',
    '.OWWWOWWWO',
    '..OOOOOOO.',
    '.OYYKYKYYO',
    'OKYYKYKYYO',
    '.OYYKYKYYO',
    '..OOOOOOO.',
    '........O.',
  ],
};
export const BEE_PALETTE = { O: PLUM, Y: '#ffd36e', K: PLUM, W: '#d7f0ff' };

export const CLOUD = [
  '.....OOOO.......',
  '...OOWWWWOO.....',
  '..OWWWWWWWWOOO..',
  '.OWWWWWWWWWWWWO.',
  'OWWWWWWWWWWWWWWO',
  '.OOOOOOOOOOOOOO.',
];
export const CLOUD_PALETTE = { O: '#f3a9c2', W: '#ffffff' };

export const HEART = [
  '.RR.RR.',
  'RWRRRRR',
  'RRRRRRR',
  '.RRRRR.',
  '..RRR..',
  '...R...',
];
export const HEART_FULL = { R: '#ff6f9a', W: '#ffffff' };
export const HEART_EMPTY = { R: '#f3a9c2', W: '#ffd6e4' };

// Strawberry Milk scene colours, top of the sky to the ground.
export const SKY_BANDS = ['#ffd6e4', '#ffdfe9', '#ffe8ee', '#ffeff1', '#fff4ef'];
// The same scene after dark: deep plum sky, cool hills, moonlit sand.
export const NIGHT_BANDS = ['#2a2149', '#34285a', '#43306a', '#563a7a', '#6c4688'];
export const NIGHT_SCENE = {
  sun: '#fff0c4',
  sunCore: '#fff8e2',
  hillFar: '#5d6a9c',
  hillNear: '#4c5a8c',
  ground: '#cdb0c4',
  groundDot: '#a58aa4',
  grass: '#5f9f92',
};
export const SCENE = {
  sun: '#ffc4a8',
  sunCore: '#ffd8bf',
  hillFar: '#c9eedb',
  hillNear: '#a9e3c6',
  ground: '#ffe1b8',
  groundDot: '#f5c48f',
  grass: '#7fcfa6',
};

export const COIN = [
  '.OOOO.',
  'OYWYYO',
  'OWYYDO',
  'OYYYDO',
  'OYYDDO',
  '.OOOO.',
];
export const COIN_PALETTE = { O: '#b0703a', Y: '#ffd36e', W: '#fff6c8', D: '#f0a93c' };

// Power-up bubbles: a white ring with an icon inside.
export const POWERS = {
  shield: [
    '..BBBBBB..',
    '.B......B.',
    'B..SSSS..B',
    'B.SSWSSS.B',
    'B.SWSSSS.B',
    'B.SSSSSS.B',
    'B..SSSS..B',
    'B...SS...B',
    '.B......B.',
    '..BBBBBB..',
  ],
  magnet: [
    '..BBBBBB..',
    '.B......B.',
    'B.WW..WW.B',
    'B.MM..MM.B',
    'B.MM..MM.B',
    'B.MM..MM.B',
    'B.MMMMMM.B',
    'B..MMMM..B',
    '.B......B.',
    '..BBBBBB..',
  ],
  double: [
    '..BBBBBB..',
    '.B..YY..B.',
    'B...YY...B',
    'BYYYYYYYYB',
    'B.YYYYYY.B',
    'B..YYYY..B',
    'B.YY..YY.B',
    'BYY....YYB',
    '.B......B.',
    '..BBBBBB..',
  ],
  feather: [
    '..BBBBBB..',
    '.B....FFB.',
    'B....FFF.B',
    'B...FFWF.B',
    'B..FFWF..B',
    'B.FFWF...B',
    'B.FWF....B',
    'B.W......B',
    '.BW.....B.',
    '..BBBBBB..',
  ],
};
export const POWER_PALETTE = {
  B: '#e58bb0', S: '#7fc8f0', W: '#ffffff', M: '#ff6f9a', Y: '#ffc93c', F: '#c9b8ff',
};
// Short names for the HUD badges.
export const POWER_LABEL = { shield: 'Shield', magnet: 'Magnet', double: 'x2 points', feather: 'Double hop' };

// The card you grab in a run: a little sticker with a sparkle.
export const CARD_ITEM = [
  '.OOOOOO.',
  'OWWWWWWO',
  'OWPPPPWO',
  'OWPYYPWO',
  'OWPYYPWO',
  'OWPPPPWO',
  'OWWWWWWO',
  'OWPPPPWO',
  'OWWWWWWO',
  '.OOOOOO.',
];
export const CARD_ITEM_PALETTE = { O: PLUM, W: '#ffffff', P: '#ffb3cc', Y: '#ffd36e' };

const GOLDEN_PALETTE = { ...BERRY_PALETTE, P: '#ffd36e', B: '#fff6c8', R: '#f0a93c' };
// Art for each sticker card: [pixel map, palette].
export const CARD_ART = {
  cloud: [CLOUD, CLOUD_PALETTE],
  coin: [COIN, COIN_PALETTE],
  heart: [HEART, HEART_FULL],
  mushroom: [OBSTACLES.mushroom, OBSTACLE_PALETTE],
  cactus: [OBSTACLES.cactus, OBSTACLE_PALETTE],
  bee: [BEE.up, BEE_PALETTE],
  shield: [POWERS.shield, POWER_PALETTE],
  magnet: [POWERS.magnet, POWER_PALETTE],
  feather: [POWERS.feather, POWER_PALETTE],
  star: [POWERS.double, POWER_PALETTE],
  berry: [BERRY.stand, BERRY_PALETTE],
  golden: [BERRY.stand, GOLDEN_PALETTE],
};
