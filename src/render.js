import { VIEW_W, VIEW_H, GROUND_Y, POWER_KINDS, POWER_TIME, PLAYER_W, PLAYER_H } from './game.js';

// Current logical width, set from the game state each frame.
let W = VIEW_W;
import {
  BERRY, BERRY_PALETTE, OBSTACLES, OBSTACLE_PALETTE, BEE, BEE_PALETTE, PLUM,
  CLOUD, CLOUD_PALETTE, COIN, COIN_PALETTE, CARD_ITEM, CARD_ITEM_PALETTE, POWERS, POWER_PALETTE, HEART, HEART_FULL, HEART_EMPTY, SKY_BANDS, SCENE,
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
  if (p.ducking && p.onGround) return 'duck';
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
    if (o.type === 'bee') {
      const frame = Math.floor(state.time * 12) % 2 ? 'up' : 'down';
      drawSprite(ctx, `bee.${frame}`, BEE[frame], BEE_PALETTE, o.x, o.y);
    } else if (o.type === 'cactusPair') {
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

export function drawPowerItems(ctx, state) {
  const bob = Math.floor(state.distance / 14) % 2;
  for (const it of state.powerItems) {
    drawSprite(ctx, `power.${it.kind}`, POWERS[it.kind], POWER_PALETTE, it.x, it.y - bob);
  }
}

// A dotted bubble around Berry while the shield is up.
export function drawShield(ctx, state) {
  if (state.power.shield <= 0) return;
  if (state.power.shield < 2 && Math.floor(state.power.shield * 8) % 2 === 0) return;
  const p = state.player;
  const cx = Math.round(p.x + PLAYER_W / 2), cy = Math.round(p.y + PLAYER_H / 2);
  const r = 12;
  ctx.fillStyle = '#7fc8f0';
  for (let a = 0; a < 48; a++) {
    if (a % 2) continue;
    const t = (a / 48) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1);
  }
}

// Active power-ups under the hearts: the bubble and a bar of time left.
export function drawPowerBadges(ctx, state) {
  let x = 6;
  for (const kind of POWER_KINDS) {
    const left = state.power[kind];
    if (left <= 0) continue;
    const blink = left < 2 && Math.floor(left * 8) % 2 === 0;
    if (!blink) drawSprite(ctx, `power.${kind}`, POWERS[kind], POWER_PALETTE, x, 15);
    const full = 14;
    px(ctx, '#f3a9c2', x + 11, 19, full, 2);
    px(ctx, PLUM, x + 11, 19, Math.ceil(full * (left / POWER_TIME[kind])), 2);
    x += 28;
  }
}

export function drawCardItems(ctx, state) {
  const img = spriteCanvas('card-item', CARD_ITEM, CARD_ITEM_PALETTE);
  const bob = Math.floor(state.distance / 12) % 2;
  const glint = Math.floor(state.time * 6) % 4 === 0;
  for (const c of state.cardItems) {
    const x = Math.round(c.x), y = Math.round(c.y) - bob;
    ctx.drawImage(img, x, y);
    if (glint) px(ctx, '#ffffff', x + 9, y - 2, 1, 3), px(ctx, '#ffffff', x + 8, y - 1, 3, 1);
  }
}

export function render(ctx, state) {
  W = state.viewW;
  ctx.clearRect(0, 0, W, VIEW_H);
  drawBackground(ctx, state);
  drawObstacles(ctx, state);
  drawCoins(ctx, state);
  drawPowerItems(ctx, state);
  drawCardItems(ctx, state);
  drawBerry(ctx, state);
  drawShield(ctx, state);
  drawLives(ctx, state);
  drawPowerBadges(ctx, state);
}
