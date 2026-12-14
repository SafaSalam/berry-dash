import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, start, jump, releaseJump, update, updatePlayer, spawnObstacle,
  updateObstacles, checkCollisions, overlaps, score, nextGap,
  GROUND_Y, PLAYER_H, PLAYER_X, START_LIVES, START_SPEED, MAX_SPEED, JUMP_CUT_VELOCITY,
} from '../src/game.js';

const fixed = (v) => () => v;

function playing(rng = fixed(0.5)) {
  return start(createGame(rng));
}

test('a new game waits on the ground', () => {
  const g = createGame();
  assert.equal(g.mode, 'ready');
  assert.equal(g.player.y, GROUND_Y - PLAYER_H);
  assert.equal(g.lives, START_LIVES);
});

test('update does nothing until the game starts', () => {
  const g = createGame();
  update(g, 0.05);
  assert.equal(g.distance, 0);
});

test('jumping lifts Berry and gravity brings her back down', () => {
  const g = playing();
  jump(g);
  assert.equal(g.player.onGround, false);
  let peak = g.player.y;
  for (let i = 0; i < 200; i++) {
    updatePlayer(g, 1 / 60);
    peak = Math.min(peak, g.player.y);
  }
  assert.ok(GROUND_Y - PLAYER_H - peak > 25, 'jump clears a cactus');
  assert.equal(g.player.onGround, true);
  assert.equal(g.player.y, GROUND_Y - PLAYER_H);
});

test('no double jump in mid-air', () => {
  const g = playing();
  jump(g);
  updatePlayer(g, 0.1);
  const vy = g.player.vy;
  jump(g);
  assert.equal(g.player.vy, vy);
});

test('releasing jump early makes a shorter hop', () => {
  const full = playing();
  const short = playing();
  jump(full); jump(short);
  releaseJump(short);
  assert.equal(short.player.vy, JUMP_CUT_VELOCITY);
  let fullPeak = Infinity, shortPeak = Infinity;
  for (let i = 0; i < 120; i++) {
    updatePlayer(full, 1 / 60); updatePlayer(short, 1 / 60);
    fullPeak = Math.min(fullPeak, full.player.y);
    shortPeak = Math.min(shortPeak, short.player.y);
  }
  assert.ok(shortPeak > fullPeak);
});

test('obstacles scroll left and are removed off screen', () => {
  const g = playing();
  g.nextSpawn = 1e9;
  spawnObstacle(g);
  const x0 = g.obstacles[0].x;
  updateObstacles(g, 0.5);
  assert.equal(g.obstacles[0].x, x0 - g.speed * 0.5);
  updateObstacles(g, 10);
  assert.equal(g.obstacles.length, 0);
});

test('obstacles spawn once enough distance has passed', () => {
  const g = playing();
  g.nextSpawn = 5;
  updateObstacles(g, 1);
  assert.equal(g.obstacles.length, 1);
  assert.ok(g.nextSpawn >= nextGap(fixed(0), g.speed));
});

test('obstacles sit on the ground', () => {
  const g = playing();
  spawnObstacle(g);
  const o = g.obstacles[0];
  assert.equal(o.y + o.h, GROUND_Y);
});

test('overlaps detects touching boxes only', () => {
  assert.ok(overlaps({ x: 0, y: 0, w: 5, h: 5 }, { x: 4, y: 4, w: 5, h: 5 }));
  assert.ok(!overlaps({ x: 0, y: 0, w: 5, h: 5 }, { x: 5, y: 0, w: 5, h: 5 }));
});

function obstacleOnPlayer(g) {
  g.obstacles.push({ type: 'cactus', x: PLAYER_X + 3, y: GROUND_Y - 11, w: 10, h: 11 });
}

test('a hit costs a life and gives brief invincibility', () => {
  const g = playing();
  obstacleOnPlayer(g);
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES - 1);
  assert.ok(g.invuln > 0);
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES - 1, 'no second hit while blinking');
});

test('losing the last life ends the game', () => {
  const g = playing();
  g.lives = 1;
  obstacleOnPlayer(g);
  checkCollisions(g);
  assert.equal(g.mode, 'over');
  assert.ok(g.events.includes('over'));
});

test('jumping over an obstacle avoids the hit', () => {
  const g = playing();
  jump(g);
  for (let i = 0; i < 10; i++) updatePlayer(g, 1 / 60);
  obstacleOnPlayer(g);
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES);
});

test('speed ramps up but is capped, and score follows distance', () => {
  const g = playing();
  g.nextSpawn = 1e9;
  update(g, 1 / 30);
  assert.ok(g.speed > START_SPEED);
  for (let i = 0; i < 5000; i++) { g.obstacles = []; update(g, 1 / 20); }
  assert.equal(g.speed, MAX_SPEED);
  assert.ok(score(g) >= Math.floor(g.distance / 4), 'score at least the distance points');
});

test('start after game over resets the run', () => {
  const g = playing();
  g.mode = 'over'; g.lives = 0; g.distance = 999;
  start(g);
  assert.equal(g.mode, 'playing');
  assert.equal(g.lives, START_LIVES);
  assert.equal(g.distance, 0);
});

test('pausing freezes the run and resuming continues it', async () => {
  const { togglePause, pause } = await import('../src/game.js');
  const g = playing();
  togglePause(g);
  assert.equal(g.mode, 'paused');
  update(g, 0.05);
  assert.equal(g.distance, 0);
  togglePause(g);
  assert.equal(g.mode, 'playing');
  const ready = createGame();
  pause(ready);
  assert.equal(ready.mode, 'ready', 'cannot pause before starting');
});

test('every 100 points raises a milestone event', () => {
  const g = playing();
  g.nextSpawn = 1e9;
  g.points = 99.9;
  update(g, 1 / 30);
  assert.ok(g.events.includes('milestone'));
});

test('view width follows the screen shape within limits', async () => {
  const { viewWidthFor, MIN_VIEW_W, MAX_VIEW_W, VIEW_W } = await import('../src/game.js');
  assert.equal(viewWidthFor(1920, 1080), 178);
  assert.equal(viewWidthFor(390, 844), MIN_VIEW_W, 'tall phone');
  assert.equal(viewWidthFor(5000, 500), MAX_VIEW_W, 'ultra wide');
  assert.equal(viewWidthFor(0, 0), VIEW_W);
});

test('obstacles spawn just past the right edge of the current view', () => {
  const g = playing();
  g.viewW = 300;
  spawnObstacle(g);
  assert.equal(g.obstacles[0].x, 304);
  start(Object.assign(g, { mode: 'over' }));
  assert.equal(g.viewW, 300, 'restart keeps the screen width');
});

test('clearing obstacles in a row raises the multiplier, a hit resets it', async () => {
  const { multiplier, countClears, CLEARS_PER_LEVEL, MAX_MULTIPLIER } = await import('../src/game.js');
  const g = playing();
  for (let i = 0; i < CLEARS_PER_LEVEL; i++) {
    g.obstacles.push({ type: 'cactus', x: -20, y: 69, w: 10, h: 11, cleared: false, hit: false });
  }
  countClears(g);
  assert.equal(multiplier(g), 2);
  assert.ok(g.events.includes('combo'));
  g.streak = 1000;
  assert.equal(multiplier(g), MAX_MULTIPLIER);
  obstacleOnPlayer(g);
  checkCollisions(g);
  assert.equal(multiplier(g), 1);
});

test('an obstacle that hit Berry does not count as cleared', async () => {
  const { countClears } = await import('../src/game.js');
  const g = playing();
  g.obstacles.push({ type: 'cactus', x: -20, y: 69, w: 10, h: 11, cleared: false, hit: true });
  countClears(g);
  assert.equal(g.streak, 0);
});

test('coins add to the count and score, scaled by the multiplier', async () => {
  const { collectCoins, COIN_POINTS, CLEARS_PER_LEVEL } = await import('../src/game.js');
  const g = playing();
  g.streak = CLEARS_PER_LEVEL; // x2
  g.coinItems.push({ x: PLAYER_X + 4, y: GROUND_Y - 10 }, { x: 150, y: 20 });
  collectCoins(g);
  assert.equal(g.coins, 1);
  assert.equal(g.points, COIN_POINTS * 2);
  assert.equal(g.coinItems.length, 1, 'the far coin stays');
  assert.ok(g.events.includes('coin'));
});

test('arc coins sit over the obstacle and scroll with it', async () => {
  const { spawnCoins } = await import('../src/game.js');
  const g = playing(fixed(0.1));
  const o = { x: 200, y: 69, w: 10, h: 11 };
  spawnCoins(g, o);
  assert.equal(g.coinItems.length, 5);
  for (const c of g.coinItems) assert.ok(c.y + 6 <= o.y, 'above the obstacle');
  g.nextSpawn = 1e9;
  const x0 = g.coinItems[0].x;
  updateObstacles(g, 0.5);
  assert.equal(g.coinItems[0].x, x0 - g.speed * 0.5);
});

test('distance points scale with the multiplier', () => {
  const g = playing();
  g.nextSpawn = 1e9;
  g.streak = 3; // x2
  update(g, 1 / 30);
  assert.ok(Math.abs(g.points - (g.distance / 4) * 2) < 1e-9);
});
