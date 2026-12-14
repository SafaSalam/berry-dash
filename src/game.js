// Pure game logic for Berry Dash. No DOM access here, so it can be unit tested.
import { pickCard } from './cards.js';
import { seededRng } from './rng.js';

export const VIEW_W = 200;
export const VIEW_H = 100;
// The logical height is fixed; the width follows the screen's shape so wide
// screens see further ahead. Clamped so the game stays fair on any screen.
export const MIN_VIEW_W = 140;
export const MAX_VIEW_W = 360;

export function viewWidthFor(screenW, screenH) {
  if (!(screenW > 0 && screenH > 0)) return VIEW_W;
  const w = Math.round((screenW / screenH) * VIEW_H);
  return Math.min(MAX_VIEW_W, Math.max(MIN_VIEW_W, w));
}
export const GROUND_Y = 80;

export const PLAYER_X = 26;
export const PLAYER_W = 16;
export const PLAYER_H = 16;

export const GRAVITY = 620; // px / s^2
export const JUMP_VELOCITY = -200; // px / s
export const JUMP_CUT_VELOCITY = -80; // velocity cap when the jump key is released early

export const START_SPEED = 70; // px / s
export const MAX_SPEED = 230;
export const SPEED_RAMP = 2.6; // px / s gained every second

// Every LEVEL_DISTANCE px travelled (about 400 points without bonuses) the
// level goes up and new, trickier obstacles join in.
export const LEVEL_DISTANCE = 1600;

export const COIN_SIZE = 6;
export const COIN_POINTS = 10;
export const MAX_MULTIPLIER = 5;
export const CLEARS_PER_LEVEL = 3; // obstacles cleared in a row to raise the multiplier

// Power-ups: how long each lasts once picked up, in seconds.
export const POWER_TIME = { shield: 12, magnet: 8, double: 8, feather: 10 };
export const POWER_KINDS = Object.keys(POWER_TIME);
export const POWER_SIZE = 10;
export const POWER_CHANCE = 0.16; // chance an obstacle brings a power-up after it
export const MAGNET_RANGE = 48;
export const MAGNET_PULL = 160; // px / s

export const CARD_W = 8;
export const CARD_H = 10;
export const CARD_CHANCE = 0.07; // chance an obstacle brings a sticker card after it

export const START_LIVES = 3;
export const INVULN_TIME = 1.4; // seconds of blinking after a hit

// The simulation always advances in steps of this size (see main.js), which
// keeps motion even and makes a seeded run play out the same everywhere.
export const STEP = 1 / 240;

// rng builds the course (obstacles, coins, bubbles); lootRng decides what
// you get when you grab something, so grabbing never changes the course.
export function createGame(rng = Math.random, lootRng = rng) {
  return {
    mode: 'ready', // 'ready' | 'playing' | 'paused' | 'over'
    rng,
    lootRng,
    seed: null,
    viewW: VIEW_W,
    time: 0,
    speed: START_SPEED,
    distance: 0,
    points: 0,
    coins: 0,
    streak: 0, // obstacles cleared in a row without a hit
    lives: START_LIVES,
    invuln: 0,
    player: {
      x: PLAYER_X,
      y: GROUND_Y - PLAYER_H,
      vy: 0,
      onGround: true,
      airJumped: false,
      ducking: false,
      hurtTime: 0,
      squash: 0, // >0 squashed after landing, <0 stretched while taking off
    },
    obstacles: [],
    coinItems: [],
    powerItems: [],
    cardItems: [],
    runCards: [], // card ids found this run
    power: { shield: 0, magnet: 0, double: 0, feather: 0 }, // seconds left
    nextSpawn: 90, // px of travel until the next obstacle
    events: [], // one-shot events for sound/effects: 'jump' | 'hit' | 'over'
  };
}

export function level(state) {
  return 1 + Math.floor(state.distance / LEVEL_DISTANCE);
}

export function score(state) {
  return Math.floor(state.points);
}

export function multiplier(state) {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(state.streak / CLEARS_PER_LEVEL));
}

// Everything that scales points: the streak multiplier and double points.
export function pointsFactor(state) {
  return multiplier(state) * (state.power.double > 0 ? 2 : 1);
}

// Start a run. With a seed the course is fixed (races); without one it is
// whatever the game's random source makes.
export function start(state, seed = null) {
  if (state.mode !== 'ready' && state.mode !== 'over') return state;
  // Remember the game's own random sources, so a normal run after a race
  // goes back to them.
  const base = state.baseRng ?? state.rng;
  const baseLoot = state.baseLoot ?? state.lootRng;
  const rng = seed === null ? base : seededRng(seed);
  const loot = seed === null ? baseLoot : seededRng((seed ^ 0x9e3779b9) >>> 0);
  Object.assign(state, createGame(rng, loot), {
    mode: 'playing', viewW: state.viewW, seed, baseRng: base, baseLoot,
  });
  return state;
}

export function jump(state) {
  if (state.mode !== 'playing') return state;
  const p = state.player;
  if (p.onGround) {
    p.vy = JUMP_VELOCITY;
    p.onGround = false;
    p.airJumped = false;
    p.squash = -1;
    state.events.push('jump');
  } else if (state.power.feather > 0 && !p.airJumped) {
    // The feather gives one extra hop in mid-air.
    p.vy = JUMP_VELOCITY * 0.85;
    p.airJumped = true;
    state.events.push('jump');
  }
  return state;
}

export function releaseJump(state) {
  const p = state.player;
  if (!p.onGround && p.vy < JUMP_CUT_VELOCITY) p.vy = JUMP_CUT_VELOCITY;
  return state;
}

// Holding down crouches on the ground, or drops faster in the air.
export function setDuck(state, on) {
  state.player.ducking = Boolean(on) && state.mode === 'playing';
  return state;
}

export const FAST_FALL = 2.2; // extra gravity while holding down in the air

export function updatePlayer(state, dt) {
  const p = state.player;
  if (!p.onGround) {
    p.vy += GRAVITY * dt * (p.ducking ? 1 + FAST_FALL : 1);
    p.y += p.vy * dt;
    const floor = GROUND_Y - PLAYER_H;
    if (p.y >= floor) {
      p.y = floor;
      // A harder landing squashes more.
      p.squash = Math.min(1, p.vy / 260);
      p.vy = 0;
      p.onGround = true;
      state.events.push('land');
    }
  }
  // Squash and stretch ease back to normal.
  p.squash -= Math.sign(p.squash) * Math.min(Math.abs(p.squash), dt * 7);
  return state;
}

// Obstacle shapes, sized to match their sprites (see sprites.js).
export const OBSTACLE_TYPES = {
  mushroom: { w: 10, h: 8 },
  cactus: { w: 10, h: 11 },
  cactusPair: { w: 22, h: 11 },
  cactusTrio: { w: 34, h: 11 },
  bee: { w: 10, h: 8 },
  beeLow: { w: 10, h: 8 },
  jelly: { w: 10, h: 9 },
};

// Bees fly at head height: duck under them or hop over.
export const BEE_Y = GROUND_Y - 18;
export const BEE_MIN_SPEED = 95;
export const BEE_CHANCE = 0.25;
export const BEE_EXTRA_SPEED = 20;
// Low bees skim the ground from level 2: ducking won't do, you must hop.
export const BEE_LOW_Y = GROUND_Y - 12;
// Jellies bounce from level 3: run under them at the top of a bounce, or hop.
export const JELLY_HOP = 16;
export const JELLY_RATE = 5; // bounces are |sin|, so this is radians per second

export const isBee = (o) => o.type === 'bee' || o.type === 'beeLow';

export function pickObstacleType(rng, speed, lvl = 1) {
  const r = rng();
  if (speed > BEE_MIN_SPEED && rng() < BEE_CHANCE) return lvl >= 2 && r < 0.4 ? 'beeLow' : 'bee';
  if (lvl >= 3 && r < 0.16) return 'jelly';
  if (lvl >= 4 && r < 0.28) return 'cactusTrio';
  // Wide pairs only show up once the run has picked up speed.
  if (speed > 100 && r < (lvl >= 3 ? 0.4 : 0.25)) return 'cactusPair';
  return r < 0.55 ? 'mushroom' : 'cactus';
}

export function nextGap(rng, speed, lvl = 1) {
  // Faster runs need more room to land and jump again; higher levels pack
  // obstacles a little tighter and less predictably.
  const tighter = Math.min(lvl - 1, 6);
  const min = 60 + speed * 0.45 - tighter * 4;
  return min + rng() * Math.max(30, 80 - tighter * 8);
}

export function spawnObstacle(state) {
  const type = pickObstacleType(state.rng, state.speed, level(state));
  const { w, h } = OBSTACLE_TYPES[type];
  const y = type === 'bee' ? BEE_Y : type === 'beeLow' ? BEE_LOW_Y : GROUND_Y - h;
  const o = { type, x: state.viewW + 4, y, w, h, cleared: false, hit: false };
  if (type === 'jelly') o.phase = 0;
  state.obstacles.push(o);
  spawnCoins(state, o);
  if (state.rng() < POWER_CHANCE) spawnPower(state, o);
  if (state.rng() < CARD_CHANCE) spawnCard(state, o);
  return state;
}

// A sticker card floats further along, high up: a hop is needed to grab it.
export function spawnCard(state, o) {
  state.cardItems.push({ x: o.x + o.w + 70, y: GROUND_Y - 36 });
  return state;
}

export function collectCards(state) {
  const p = state.player;
  const box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
  state.cardItems = state.cardItems.filter((c) => {
    if (!overlaps(box, { x: c.x, y: c.y, w: CARD_W, h: CARD_H })) return true;
    const id = pickCard(state.lootRng);
    state.runCards.push(id);
    state.events.push(`card:${id}`);
    return false;
  });
  return state;
}

// A floating bubble after the obstacle, high enough that you hop to grab it.
export function spawnPower(state, o) {
  const kind = POWER_KINDS[Math.floor(state.rng() * POWER_KINDS.length) % POWER_KINDS.length];
  state.powerItems.push({ kind, x: o.x + o.w + 44, y: GROUND_Y - 34 });
  return state;
}

export function collectPowers(state) {
  const p = state.player;
  const box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
  state.powerItems = state.powerItems.filter((it) => {
    if (!overlaps(box, { x: it.x, y: it.y, w: POWER_SIZE, h: POWER_SIZE })) return true;
    state.power[it.kind] = POWER_TIME[it.kind];
    state.events.push('power', `power:${it.kind}`);
    return false;
  });
  return state;
}

// The magnet drags nearby coins toward Berry.
export function pullCoins(state, dt) {
  if (state.power.magnet <= 0) return state;
  const p = state.player;
  const cx = p.x + PLAYER_W / 2, cy = p.y + PLAYER_H / 2;
  for (const c of state.coinItems) {
    const dx = cx - (c.x + COIN_SIZE / 2), dy = cy - (c.y + COIN_SIZE / 2);
    const d = Math.hypot(dx, dy);
    if (d > MAGNET_RANGE || d === 0) continue;
    const step = Math.min(d, MAGNET_PULL * dt);
    c.x += (dx / d) * step;
    c.y += (dy / d) * step;
  }
  return state;
}

// Coins come in two patterns: an arc that follows a jump over the obstacle,
// or a row along the ground after it.
const ARC = [16, 26, 32, 26, 16]; // height of each coin's bottom above the ground
export function spawnCoins(state, o) {
  const r = state.rng();
  const mid = o.x + o.w / 2 - COIN_SIZE / 2;
  if (r < 0.4) {
    ARC.forEach((up, i) => state.coinItems.push({ x: mid + (i - 2) * 9, y: GROUND_Y - up - COIN_SIZE }));
  } else if (r < 0.7) {
    for (let i = 0; i < 4; i++) {
      state.coinItems.push({ x: o.x + o.w + 30 + i * 9, y: GROUND_Y - 4 - COIN_SIZE });
    }
  }
  return state;
}

export function updateObstacles(state, dt) {
  const move = state.speed * dt;
  for (const o of state.obstacles) {
    o.x -= isBee(o) ? move + BEE_EXTRA_SPEED * dt : move;
    if (o.type === 'jelly') {
      o.phase += JELLY_RATE * dt;
      o.y = GROUND_Y - o.h - Math.abs(Math.sin(o.phase)) * JELLY_HOP;
    }
  }
  for (const c of state.coinItems) c.x -= move;
  for (const it of state.powerItems) it.x -= move;
  for (const c of state.cardItems) c.x -= move;
  state.cardItems = state.cardItems.filter((c) => c.x + CARD_W > -4);
  state.powerItems = state.powerItems.filter((it) => it.x + POWER_SIZE > -4);
  state.obstacles = state.obstacles.filter((o) => o.x + o.w > -4);
  state.coinItems = state.coinItems.filter((c) => c.x + COIN_SIZE > -4);
  state.nextSpawn -= move;
  if (state.nextSpawn <= 0) {
    spawnObstacle(state);
    state.nextSpawn = nextGap(state.rng, state.speed, level(state));
  }
  return state;
}

// Hitboxes are a little smaller than the sprites so near misses feel fair.
export function playerHitbox(p) {
  if (p.ducking && p.onGround) return { x: p.x + 2, y: p.y + 8, w: PLAYER_W - 4, h: PLAYER_H - 9 };
  return { x: p.x + 4, y: p.y + 2, w: PLAYER_W - 7, h: PLAYER_H - 3 };
}

export function obstacleHitbox(o) {
  return { x: o.x + 1, y: o.y + 1, w: o.w - 2, h: o.h - 1 };
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function checkCollisions(state) {
  if (state.invuln > 0) return state;
  const hb = playerHitbox(state.player);
  const hit = state.obstacles.find((o) => overlaps(hb, obstacleHitbox(o)));
  if (!hit) return state;
  hit.hit = true;
  if (state.power.shield > 0) {
    // The shield pops instead of Berry losing a heart, and keeps the streak.
    state.power.shield = 0;
    state.invuln = 1;
    state.events.push('shield');
    return state;
  }
  state.streak = 0;
  state.lives -= 1;
  state.player.hurtTime = 0.4;
  if (state.lives <= 0) {
    state.lives = 0;
    state.mode = 'over';
    state.events.push('over');
  } else {
    state.invuln = INVULN_TIME;
    state.events.push('hit');
  }
  return state;
}

// Coins are picked up with the full sprite box, which feels generous.
export function collectCoins(state) {
  const p = state.player;
  const box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
  const before = state.coinItems.length;
  state.coinItems = state.coinItems.filter((c) => !overlaps(box, { x: c.x, y: c.y, w: COIN_SIZE, h: COIN_SIZE }));
  const got = before - state.coinItems.length;
  if (got > 0) {
    state.coins += got;
    state.points += got * COIN_POINTS * pointsFactor(state);
    state.events.push('coin');
  }
  return state;
}

// An obstacle counts as cleared once it is fully behind Berry without a hit.
export function countClears(state) {
  for (const o of state.obstacles) {
    if (o.cleared || o.hit || o.x + o.w >= state.player.x + 4) continue;
    o.cleared = true;
    const before = multiplier(state);
    state.streak += 1;
    if (multiplier(state) > before) state.events.push('combo');
  }
  return state;
}

// Advance the whole game by dt seconds.
export function update(state, dt) {
  if (state.mode !== 'playing') return state;
  dt = Math.min(dt, 1 / 20); // never take a giant step
  state.time += dt;
  state.speed = Math.min(MAX_SPEED, state.speed + SPEED_RAMP * dt);
  const before = score(state);
  const levelBefore = level(state);
  const travelled = state.speed * dt;
  state.distance += travelled;
  state.points += (travelled / 4) * pointsFactor(state);
  for (const k of POWER_KINDS) state.power[k] = Math.max(0, state.power[k] - dt);
  state.invuln = Math.max(0, state.invuln - dt);
  state.player.hurtTime = Math.max(0, state.player.hurtTime - dt);
  updatePlayer(state, dt);
  updateObstacles(state, dt);
  checkCollisions(state);
  pullCoins(state, dt);
  collectCoins(state);
  collectPowers(state);
  collectCards(state);
  countClears(state);
  if (Math.floor(score(state) / 100) > Math.floor(before / 100)) state.events.push('milestone');
  if (state.mode === 'playing' && level(state) > levelBefore) state.events.push('level');
  return state;
}

export function togglePause(state) {
  if (state.mode === 'playing') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'playing';
  return state;
}

export function pause(state) {
  if (state.mode === 'playing') state.mode = 'paused';
  return state;
}
