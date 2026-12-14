// Pure game logic for Berry Dash. No DOM access here, so it can be unit tested.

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
export const MAX_SPEED = 170;
export const SPEED_RAMP = 2.2; // px / s gained every second

export const COIN_SIZE = 6;
export const COIN_POINTS = 10;
export const MAX_MULTIPLIER = 5;
export const CLEARS_PER_LEVEL = 3; // obstacles cleared in a row to raise the multiplier

export const START_LIVES = 3;
export const INVULN_TIME = 1.4; // seconds of blinking after a hit

export function createGame(rng = Math.random) {
  return {
    mode: 'ready', // 'ready' | 'playing' | 'paused' | 'over'
    rng,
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
      hurtTime: 0,
    },
    obstacles: [],
    coinItems: [],
    nextSpawn: 90, // px of travel until the next obstacle
    events: [], // one-shot events for sound/effects: 'jump' | 'hit' | 'over'
  };
}

export function score(state) {
  return Math.floor(state.points);
}

export function multiplier(state) {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(state.streak / CLEARS_PER_LEVEL));
}

export function start(state) {
  if (state.mode === 'ready' || state.mode === 'over') {
    const fresh = createGame(state.rng);
    Object.assign(state, fresh, { mode: 'playing', viewW: state.viewW });
  }
  return state;
}

export function jump(state) {
  if (state.mode !== 'playing') return state;
  const p = state.player;
  if (p.onGround) {
    p.vy = JUMP_VELOCITY;
    p.onGround = false;
    state.events.push('jump');
  }
  return state;
}

export function releaseJump(state) {
  const p = state.player;
  if (!p.onGround && p.vy < JUMP_CUT_VELOCITY) p.vy = JUMP_CUT_VELOCITY;
  return state;
}

export function updatePlayer(state, dt) {
  const p = state.player;
  if (!p.onGround) {
    p.vy += GRAVITY * dt;
    p.y += p.vy * dt;
    const floor = GROUND_Y - PLAYER_H;
    if (p.y >= floor) {
      p.y = floor;
      p.vy = 0;
      p.onGround = true;
    }
  }
  return state;
}

// Obstacle shapes, sized to match their sprites (see sprites.js).
export const OBSTACLE_TYPES = {
  mushroom: { w: 10, h: 8 },
  cactus: { w: 10, h: 11 },
  cactusPair: { w: 22, h: 11 },
};

export function pickObstacleType(rng, speed) {
  const r = rng();
  // Wide pairs only show up once the run has picked up speed.
  if (speed > 100 && r < 0.25) return 'cactusPair';
  return r < 0.55 ? 'mushroom' : 'cactus';
}

export function nextGap(rng, speed) {
  // Faster runs need more room to land and jump again.
  const min = 60 + speed * 0.45;
  return min + rng() * 80;
}

export function spawnObstacle(state) {
  const type = pickObstacleType(state.rng, state.speed);
  const { w, h } = OBSTACLE_TYPES[type];
  const o = { type, x: state.viewW + 4, y: GROUND_Y - h, w, h, cleared: false, hit: false };
  state.obstacles.push(o);
  spawnCoins(state, o);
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
  for (const o of state.obstacles) o.x -= move;
  for (const c of state.coinItems) c.x -= move;
  state.obstacles = state.obstacles.filter((o) => o.x + o.w > -4);
  state.coinItems = state.coinItems.filter((c) => c.x + COIN_SIZE > -4);
  state.nextSpawn -= move;
  if (state.nextSpawn <= 0) {
    spawnObstacle(state);
    state.nextSpawn = nextGap(state.rng, state.speed);
  }
  return state;
}

// Hitboxes are a little smaller than the sprites so near misses feel fair.
export function playerHitbox(p) {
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
    state.points += got * COIN_POINTS * multiplier(state);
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
  dt = Math.min(dt, 1 / 20); // avoid tunnelling after a long frame
  state.time += dt;
  state.speed = Math.min(MAX_SPEED, state.speed + SPEED_RAMP * dt);
  const before = score(state);
  const travelled = state.speed * dt;
  state.distance += travelled;
  state.points += (travelled / 4) * multiplier(state);
  state.invuln = Math.max(0, state.invuln - dt);
  state.player.hurtTime = Math.max(0, state.player.hurtTime - dt);
  updatePlayer(state, dt);
  updateObstacles(state, dt);
  checkCollisions(state);
  collectCoins(state);
  countClears(state);
  if (Math.floor(score(state) / 100) > Math.floor(before / 100)) state.events.push('milestone');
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
