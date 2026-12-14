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
    nextSpawn: 90, // px of travel until the next obstacle
    events: [], // one-shot events for sound/effects: 'jump' | 'hit' | 'over'
  };
}

export function score(state) {
  return Math.floor(state.distance / 4);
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
  state.obstacles.push({ type, x: state.viewW + 4, y: GROUND_Y - h, w, h });
  return state;
}

export function updateObstacles(state, dt) {
  const move = state.speed * dt;
  for (const o of state.obstacles) o.x -= move;
  state.obstacles = state.obstacles.filter((o) => o.x + o.w > -4);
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
  const hit = state.obstacles.some((o) => overlaps(hb, obstacleHitbox(o)));
  if (!hit) return state;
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

// Advance the whole game by dt seconds.
export function update(state, dt) {
  if (state.mode !== 'playing') return state;
  dt = Math.min(dt, 1 / 20); // avoid tunnelling after a long frame
  state.time += dt;
  state.speed = Math.min(MAX_SPEED, state.speed + SPEED_RAMP * dt);
  const before = score(state);
  state.distance += state.speed * dt;
  if (Math.floor(score(state) / 100) > Math.floor(before / 100)) state.events.push('milestone');
  state.invuln = Math.max(0, state.invuln - dt);
  state.player.hurtTime = Math.max(0, state.player.hurtTime - dt);
  updatePlayer(state, dt);
  updateObstacles(state, dt);
  checkCollisions(state);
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
