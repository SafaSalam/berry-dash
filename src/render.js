import { VIEW_W, VIEW_H, GROUND_Y } from './game.js';

// Current logical width, set from the game state each frame.
let W = VIEW_W;
import {
  BERRY, BERRY_PALETTE, OBSTACLES, OBSTACLE_PALETTE, PLUM,
  CLOUD, CLOUD_PALETTE, COIN, COIN_PALETTE, HEART, HEART_FULL, HEART_EMPTY, SKY_BANDS, SCENE,
} from './sprites.js';
import { wrap, hillTop, PARALLAX } from './scenery.js';

// Turn a pixel map into a small offscreen canvas once, then blit it every frame.
const cache = new Map();
export function spriteCanvas(key, rows, palette) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const ctx = c.getContext('2d');
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    });
  });
  cache.set(key, c);
  return c;
}

function drawSprite(ctx, key, rows, palette, x, y) {
  ctx.drawImage(spriteCanvas(key, rows, palette), Math.round(x), Math.round(y));
}

export function berryFrame(state) {
  const p = state.player;
  if (p.hurtTime > 0 || state.mode === 'over') return 'hurt';
  if (state.mode !== 'playing' || !p.onGround) return 'stand';
  return Math.floor(state.distance / 6) % 2 === 0 ? 'runA' : 'runB';
}

function px(ctx, color, x, y, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawSky(ctx) {
  const band = 13;
  SKY_BANDS.forEach((c, i) => px(ctx, c, 0, i * band, W, i === SKY_BANDS.length - 1 ? GROUND_Y : band));
  // Checker dither where two bands meet, for a soft retro gradient.
  for (let i = 1; i < SKY_BANDS.length; i++) {
    for (let x = i % 2; x < W; x += 2) px(ctx, SKY_BANDS[i - 1], x, i * band);
  }
}

function drawSun(ctx) {
  const cx = W - 40, cy = 30;
  for (const [r, c] of [[9, SCENE.sun], [6, SCENE.sunCore]]) {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r + r * 0.6 - y * y));
      px(ctx, c, cx - half, cy + y, half * 2 + 1, 1);
    }
  }
}

const CLOUD_SLOTS = [[22, 18], [96, 10], [128, 40], [180, 26], [250, 14], [320, 36]];
function drawClouds(ctx, distance) {
  const span = Math.max(W + 40, 380);
  const scroll = distance * PARALLAX.clouds;
  const img = spriteCanvas('cloud', CLOUD, CLOUD_PALETTE);
  for (const [x, y] of CLOUD_SLOTS) {
    ctx.drawImage(img, Math.round(wrap(x - scroll, span) - 20), y);
  }
}

function drawHills(ctx, distance) {
  for (const [color, base, amp, period, speed] of [
    [SCENE.hillFar, 72, 14, 14, PARALLAX.hillFar],
    [SCENE.hillNear, 77, 9, 9, PARALLAX.hillNear],
  ]) {
    const scroll = Math.floor(distance * speed);
    for (let x = 0; x < W; x++) {
      const top = hillTop(x, scroll, base, amp, period);
      px(ctx, color, x, top, 1, GROUND_Y - top);
    }
  }
}

function drawGround(ctx, distance) {
  px(ctx, SCENE.ground, 0, GROUND_Y, W, VIEW_H - GROUND_Y);
  px(ctx, PLUM, 0, GROUND_Y, W, 2);
  const scroll = Math.floor(distance * PARALLAX.ground);
  for (let x = -12; x < W + 12; x += 6) {
    const gx = x - wrap(scroll, 6);
    px(ctx, SCENE.groundDot, gx + 2, GROUND_Y + 5);
    px(ctx, SCENE.groundDot, gx + 5, GROUND_Y + 10);
    px(ctx, SCENE.groundDot, gx, GROUND_Y + 15);
  }
  for (let x = 0; x < W + 46; x += 46) {
    const gx = x - wrap(scroll, 46) + 12;
    px(ctx, SCENE.grass, gx, GROUND_Y - 1, 2, 1);
    px(ctx, SCENE.grass, gx + 2, GROUND_Y - 2);
  }
}

export function drawBackground(ctx, state) {
  drawSky(ctx);
  drawSun(ctx);
  drawClouds(ctx, state.distance);
  drawHills(ctx, state.distance);
  drawGround(ctx, state.distance);
}

export function drawLives(ctx, state) {
  for (let i = 0; i < 3; i++) {
    const full = i < state.lives;
    const img = spriteCanvas(full ? 'heart' : 'heart-empty', HEART, full ? HEART_FULL : HEART_EMPTY);
    ctx.drawImage(img, 6 + i * 9, 6);
  }
}

export function drawObstacles(ctx, state) {
  for (const o of state.obstacles) {
    if (o.type === 'cactusPair') {
      drawSprite(ctx, 'cactus', OBSTACLES.cactus, OBSTACLE_PALETTE, o.x, o.y);
      drawSprite(ctx, 'cactus', OBSTACLES.cactus, OBSTACLE_PALETTE, o.x + 12, o.y);
    } else {
      drawSprite(ctx, o.type, OBSTACLES[o.type], OBSTACLE_PALETTE, o.x, o.y);
    }
  }
}

export function drawBerry(ctx, state) {
  // Blink while invincible after a hit.
  if (state.invuln > 0 && Math.floor(state.invuln * 10) % 2 === 0) return;
  const frame = berryFrame(state);
  drawSprite(ctx, `berry.${frame}`, BERRY[frame], BERRY_PALETTE, state.player.x, state.player.y);
}

export function drawCoins(ctx, state) {
  const img = spriteCanvas('coin', COIN, COIN_PALETTE);
  // A gentle 1 px bob so coins feel alive.
  const bob = Math.floor(state.distance / 10) % 2;
  for (const c of state.coinItems) ctx.drawImage(img, Math.round(c.x), Math.round(c.y) - bob);
}

export function render(ctx, state) {
  W = state.viewW;
  ctx.clearRect(0, 0, W, VIEW_H);
  drawBackground(ctx, state);
  drawObstacles(ctx, state);
  drawCoins(ctx, state);
  drawBerry(ctx, state);
  drawLives(ctx, state);
}
