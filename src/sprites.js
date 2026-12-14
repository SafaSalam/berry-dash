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
