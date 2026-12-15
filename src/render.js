import { VIEW_W, VIEW_H, GROUND_Y, POWER_KINDS, POWER_TIME, PLAYER_W, PLAYER_H, BEE_EXTRA_SPEED } from './game.js';

// Current logical width, set from the game state each frame.
let W = VIEW_W;
// Backing pixels per logical pixel. Positions snap to 1/K so motion is smooth
// on big screens while every sprite pixel stays a crisp square.
let K = 1;
const snap = (v) => Math.round(v * K) / K;
// The game advances in fixed steps; between steps we draw things moved on by
// the time already elapsed, so motion is even on 90, 120 and 144 Hz screens.
let SH = 0; // world scroll since the last step, in logical px
let LEAD = 0; // seconds since the last step
const bx = (o) => o.x - SH - (o.type === 'bee' || o.type === 'beeLow' ? BEE_EXTRA_SPEED * LEAD : 0);
function playerY(p) {
  if (p.onGround) return p.y;
  return Math.min(GROUND_Y - PLAYER_H, p.y + p.vy * LEAD);
}
import {
  BERRY, BERRY_PALETTE, OBSTACLES, OBSTACLE_PALETTE, BEE, BEE_PALETTE, PLUM,
  CLOUD, CLOUD_PALETTE, COIN, COIN_PALETTE, CARD_ITEM, CARD_ITEM_PALETTE, POWERS, POWER_PALETTE, HEART, HEART_FULL, HEART_EMPTY, SKY_BANDS, SCENE,
  NIGHT_BANDS, NIGHT_SCENE,
} from './sprites.js';
import { wrap, hillTop, PARALLAX, nightness, mixColor, starField } from './scenery.js';
import { shakeOffset } from './fx.js';
import { skinById } from './skins.js';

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
  ctx.drawImage(spriteCanvas(key, rows, palette), snap(x), snap(y));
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

// Colours for the current time of day, rebuilt only when the step changes.
let look = null;
export function lookFor(n) {
  const step = Math.round(n * 8);
  if (look?.step === step) return look;
  const t = step / 8;
  const scene = {};
  for (const k of Object.keys(SCENE)) scene[k] = mixColor(SCENE[k], NIGHT_SCENE[k], t);
  look = { step, night: t, bands: SKY_BANDS.map((c, i) => mixColor(c, NIGHT_BANDS[i], t)), scene };
  return look;
}

// The sky only changes with the time of day, so it is painted once into its
// own small canvas and copied each frame.
let skyCache = null;
function drawSky(ctx, bands) {
  const key = `${bands.join()}|${W}`;
  if (skyCache?.key !== key) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = GROUND_Y;
    const g = c.getContext('2d');
    const band = 13;
    bands.forEach((col, i) => px(g, col, 0, i * band, W, i === bands.length - 1 ? GROUND_Y : band));
    // Checker dither where two bands meet, for a soft retro gradient.
    for (let i = 1; i < bands.length; i++) {
      for (let x = i % 2; x < W; x += 2) px(g, bands[i - 1], x, i * band);
    }
    skyCache = { key, canvas: c };
  }
  ctx.drawImage(skyCache.canvas, 0, 0);
}

function disc(ctx, color, cx, cy, r) {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r + r * 0.6 - y * y));
    px(ctx, color, cx - half, cy + y, half * 2 + 1, 1);
  }
}

// The sun sinks behind the hills at dusk and the moon rises in its place.
function drawSunAndMoon(ctx, lk, time) {
  const n = lk.night;
  const cx = W - 40;
  if (n < 1) {
    const cy = Math.round(30 + n * 60);
    disc(ctx, SCENE.sun, cx, cy, 9);
    disc(ctx, SCENE.sunCore, cx, cy, 6);
  }
  if (n > 0) {
    const my = Math.round(100 - n * 76);
    disc(ctx, NIGHT_SCENE.sun, cx - 16, my, 7);
    disc(ctx, NIGHT_SCENE.sunCore, cx - 17, my - 1, 4);
    // A bite out of it makes a crescent: painted in the sky colour behind it.
    const band = lk.bands[Math.max(0, Math.min(lk.bands.length - 1, Math.floor((my - 3) / 13)))];
    disc(ctx, band, cx - 12, my - 3, 6);
  }
}

let stars = null;
function drawStars(ctx, lk, distance, time) {
  if (lk.night <= 0) return;
  if (!stars || stars.w !== W) stars = { w: W, list: starField(Math.round(W / 6), W, 58) };
  const drift = distance * 0.02;
  for (const s of stars.list) {
    // Stars come out a few at a time as night falls, and twinkle.
    if (s.twinkle / 6 > lk.night * 1.2) continue;
    if (Math.sin(time * 3 + s.twinkle * 7) > 0.85) continue;
    const x = Math.floor(wrap(s.x - drift, W));
    px(ctx, '#fff6dc', x, s.y);
    if (s.big) { px(ctx, '#fff6dc', x - 1, s.y); px(ctx, '#fff6dc', x + 1, s.y); px(ctx, '#fff6dc', x, s.y - 1); px(ctx, '#fff6dc', x, s.y + 1); }
  }
  // Now and then a shooting star streaks across.
  if (lk.night < 1) return;
  const period = 6;
  const k = Math.floor(time / period);
  const t = time - k * period;
  if (t > 0.7) return;
  const sx = wrap(k * 97, Math.max(1, W - 60)) + 50, sy = 6 + wrap(k * 31, 22);
  const hx = sx - t * 110, hy = sy + t * 40;
  for (let i = 0; i < 8; i++) px(ctx, i < 2 ? '#ffffff' : '#ffe6a8', snap(hx + i * 2.2), snap(hy - i * 0.8));
}

const CLOUD_SLOTS = [[22, 18], [96, 10], [128, 40], [180, 26], [250, 14], [320, 36]];
function drawClouds(ctx, distance, night) {
  ctx.globalAlpha = 1 - night * 0.55;
  const span = Math.max(W + 40, 380);
  const scroll = distance * PARALLAX.clouds;
  const img = spriteCanvas('cloud', CLOUD, CLOUD_PALETTE);
  for (const [x, y] of CLOUD_SLOTS) {
    ctx.drawImage(img, snap(wrap(x - scroll, span) - 20), y);
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, distance, scene) {
  for (const [color, base, amp, period, speed] of [
    [scene.hillFar, 72, 14, 14, PARALLAX.hillFar],
    [scene.hillNear, 77, 9, 9, PARALLAX.hillNear],
  ]) {
    // Whole-pixel hill shape, slid by the fractional part for smooth scrolling.
    const exact = distance * speed;
    const scroll = Math.floor(exact);
    const shift = snap(exact - scroll);
    // Neighbouring columns of the same height are drawn as one block.
    let start = 0;
    let top = hillTop(0, scroll, base, amp, period);
    for (let x = 1; x <= W + 1; x++) {
      const t = x <= W ? hillTop(x, scroll, base, amp, period) : NaN;
      if (t === top) continue;
      px(ctx, color, start - shift, top, x - start + 0.01, GROUND_Y - top);
      start = x;
      top = t;
    }
  }
}

function drawGround(ctx, distance, scene) {
  px(ctx, scene.ground, 0, GROUND_Y, W, VIEW_H - GROUND_Y);
  px(ctx, PLUM, 0, GROUND_Y, W, 2);
  const scroll = snap(distance * PARALLAX.ground);
  for (let x = -12; x < W + 12; x += 6) {
    const gx = x - wrap(scroll, 6);
    px(ctx, scene.groundDot, gx + 2, GROUND_Y + 5);
    px(ctx, scene.groundDot, gx + 5, GROUND_Y + 10);
    px(ctx, scene.groundDot, gx, GROUND_Y + 15);
  }
  for (let x = 0; x < W + 46; x += 46) {
    const gx = x - wrap(scroll, 46) + 12;
    px(ctx, scene.grass, gx, GROUND_Y - 1, 2, 1);
    px(ctx, scene.grass, gx + 2, GROUND_Y - 2);
  }
}

export function drawBackground(ctx, state) {
  const d = state.distance + SH;
  const lk = lookFor(nightness(state.distance));
  drawSky(ctx, lk.bands);
  drawStars(ctx, lk, d, state.time);
  drawSunAndMoon(ctx, lk, state.time);
  drawClouds(ctx, d, lk.night);
  drawHills(ctx, d, lk.scene);
  drawGround(ctx, d, lk.scene);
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
    const x = bx(o);
    if (o.type === 'bee' || o.type === 'beeLow') {
      const frame = Math.floor(state.time * 12) % 2 ? 'up' : 'down';
      drawSprite(ctx, `bee.${frame}`, BEE[frame], BEE_PALETTE, x, o.y);
    } else if (o.type === 'cactusPair') {
      drawSprite(ctx, 'cactus', OBSTACLES.cactus, OBSTACLE_PALETTE, x, o.y);
      drawSprite(ctx, 'cactus', OBSTACLES.cactus, OBSTACLE_PALETTE, x + 12, o.y);
    } else if (o.type === 'cactusTrio') {
      for (let i = 0; i < 3; i++) drawSprite(ctx, 'cactus', OBSTACLES.cactus, OBSTACLE_PALETTE, x + i * 12, o.y);
    } else if (o.type === 'jelly') {
      // A little shadow shows where the jelly will land.
      const air = GROUND_Y - o.h - o.y;
      px(ctx, '#e7b98a', snap(x + 2 + air / 8), GROUND_Y - 1, Math.max(2, 6 - air / 4), 1);
      drawSprite(ctx, 'jelly', OBSTACLES.jelly, OBSTACLE_PALETTE, x, o.y);
    } else {
      drawSprite(ctx, o.type, OBSTACLES[o.type], OBSTACLE_PALETTE, x, o.y);
    }
  }
}

// Berry's sprite for a frame in a given skin.
export function berryCanvas(frame, skinId = 'berry') {
  const skin = skinById(skinId);
  return spriteCanvas(`berry.${skin.id}.${frame}`, BERRY[frame], { ...BERRY_PALETTE, ...skin.colors });
}

let skinNow = 'berry';
export function setSkin(id) { skinNow = id; }

export function drawBerry(ctx, state) {
  // Blink while invincible after a hit.
  if (state.invuln > 0 && Math.floor(state.invuln * 10) % 2 === 0) return;
  const frame = berryFrame(state);
  const p = state.player;
  const img = berryCanvas(frame, skinNow);
  // Squash on landing, stretch on take-off, anchored at her feet.
  const s = p.squash ?? 0;
  const w = snap(PLAYER_W * (1 + 0.22 * s)), h = snap(PLAYER_H * (1 - 0.22 * s));
  ctx.drawImage(img, snap(p.x + (PLAYER_W - w) / 2), snap(playerY(p) + PLAYER_H - h), w, h);
}

export function drawCoins(ctx, state) {
  const img = spriteCanvas('coin', COIN, COIN_PALETTE);
  // A gentle 1 px bob so coins feel alive.
  const bob = Math.floor(state.distance / 10) % 2;
  for (const c of state.coinItems) ctx.drawImage(img, snap(c.x - SH), snap(c.y) - bob);
}

export function drawPowerItems(ctx, state) {
  const bob = Math.floor(state.distance / 14) % 2;
  for (const it of state.powerItems) {
    drawSprite(ctx, `power.${it.kind}`, POWERS[it.kind], POWER_PALETTE, it.x - SH, it.y - bob);
  }
}

// A dotted bubble around Berry while the shield is up.
export function drawShield(ctx, state) {
  if (state.power.shield <= 0) return;
  if (state.power.shield < 2 && Math.floor(state.power.shield * 8) % 2 === 0) return;
  const p = state.player;
  const cx = snap(p.x + PLAYER_W / 2), cy = snap(playerY(p) + PLAYER_H / 2);
  const r = 12;
  ctx.fillStyle = '#7fc8f0';
  for (let a = 0; a < 48; a++) {
    if (a % 2) continue;
    const t = (a / 48) * Math.PI * 2;
    ctx.fillRect(snap(cx + Math.cos(t) * r), snap(cy + Math.sin(t) * r), 1, 1);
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
    const x = snap(c.x - SH), y = snap(c.y) - bob;
    ctx.drawImage(img, x, y);
    if (glint) px(ctx, '#ffffff', x + 9, y - 2, 1, 3), px(ctx, '#ffffff', x + 8, y - 1, 3, 1);
  }
}

// Other players, see-through, with their name above.
export function drawGhosts(ctx, state, list) {
  if (!list?.length) return;
  ctx.save();
  ctx.font = '5px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
  for (const g of list) {
    const x = snap(state.player.x + g.dx);
    if (x < -20 || x > W + 4) continue;
    const ground = g.y >= GROUND_Y - PLAYER_H - 0.5;
    const frame = g.duck && ground ? 'duck' : !ground ? 'stand' : Math.floor(state.time * 8) % 2 ? 'runA' : 'runB';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(berryCanvas(frame, g.skin), x, snap(g.y));
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = PLUM;
    ctx.fillText(g.name, x + PLAYER_W / 2, snap(g.y) - 2);
  }
  ctx.restore();
}

function drawParticles(ctx, fx) {
  for (const q of fx.particles) {
    // Fade by thinning out: skip every other frame near the end.
    if (q.life < q.max * 0.3 && Math.floor(q.life * 30) % 2) continue;
    px(ctx, q.color, snap(q.x), snap(q.y), q.size, q.size);
  }
}

// k is the number of backing pixels per logical pixel.
export function render(ctx, state, fx = null, k = 1, ghostList = [], lead = 0) {
  W = state.viewW;
  K = k;
  LEAD = state.mode === 'playing' ? lead : 0;
  SH = state.speed * LEAD;
  ctx.setTransform(K, 0, 0, K, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, VIEW_H);
  const shake = fx ? shakeOffset(fx) : { x: 0, y: 0 };
  ctx.translate(shake.x, shake.y);
  drawBackground(ctx, state);
  drawObstacles(ctx, state);
  drawCoins(ctx, state);
  drawPowerItems(ctx, state);
  drawCardItems(ctx, state);
  drawGhosts(ctx, state, ghostList);
  drawBerry(ctx, state);
  drawShield(ctx, state);
  if (fx) drawParticles(ctx, fx);
  ctx.setTransform(K, 0, 0, K, 0, 0);
  drawLives(ctx, state);
  drawPowerBadges(ctx, state);
}
