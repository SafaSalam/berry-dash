import { VIEW_W, VIEW_H, GROUND_Y } from './game.js';
import { MOCHI, MOCHI_PALETTE, OBSTACLES, OBSTACLE_PALETTE, PLUM } from './sprites.js';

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

export function mochiFrame(state) {
  const p = state.player;
  if (state.mode !== 'playing' || !p.onGround) return 'stand';
  return Math.floor(state.distance / 6) % 2 === 0 ? 'runA' : 'runB';
}

export function drawBackground(ctx) {
  ctx.fillStyle = '#ffe8ee';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  ctx.fillStyle = '#ffe1b8';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = PLUM;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 2);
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

export function drawMochi(ctx, state) {
  // Blink while invincible after a hit.
  if (state.invuln > 0 && Math.floor(state.invuln * 10) % 2 === 0) return;
  const frame = mochiFrame(state);
  drawSprite(ctx, `mochi.${frame}`, MOCHI[frame], MOCHI_PALETTE, state.player.x, state.player.y);
}

export function render(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(ctx, state);
  drawObstacles(ctx, state);
  drawMochi(ctx, state);
}
