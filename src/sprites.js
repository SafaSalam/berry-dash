// Pixel maps. Each character is one pixel; '.' is transparent.
// Letters are looked up in a palette when the sprite is drawn.

export const PLUM = '#6b3f5e';

const MOCHI_BODY = [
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

export const MOCHI = {
  stand: [...MOCHI_BODY,
    '....OPPOOPPO....',
    '....OPO..OPO....',
    '....OOO..OOO....'],
  runA: [...MOCHI_BODY,
    '....OPPOOPPO....',
    '....OOO..OPO....',
    '.........OOO....'],
  runB: [...MOCHI_BODY,
    '....OPPOOPPO....',
    '....OPO..OOO....',
    '....OOO.........'],
  // Dizzy eyes for the moment she bumps into something.
  hurt: [...MOCHI_BODY.slice(0, 2),
    '.......OPPPPKWO.',
    '.......OPPPPWKO.',
    ...MOCHI_BODY.slice(4),
    '....OPPOOPPO....',
    '....OPO..OPO....',
    '....OOO..OOO....'],
};

export const MOCHI_PALETTE = {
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
};

export const OBSTACLE_PALETTE = {
  O: PLUM, R: '#ff7aa2', W: '#ffffff', C: '#fff1df', G: '#8fd9b2', L: '#c8f2dc',
};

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
export const SCENE = {
  sun: '#ffc4a8',
  sunCore: '#ffd8bf',
  hillFar: '#c9eedb',
  hillNear: '#a9e3c6',
  ground: '#ffe1b8',
  groundDot: '#f5c48f',
  grass: '#7fcfa6',
};
