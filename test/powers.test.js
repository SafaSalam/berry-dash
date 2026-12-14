import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, start, jump, update, updatePlayer, checkCollisions, collectPowers, pullCoins, spawnPower,
  updateObstacles, collectCoins, pointsFactor,
  POWER_TIME, POWER_KINDS, PLAYER_X, GROUND_Y, START_LIVES, COIN_POINTS,
} from '../src/game.js';

const fixed = (v) => () => v;
const playing = (rng = fixed(0.5)) => start(createGame(rng));

test('touching a bubble starts that power-up', () => {
  const g = playing();
  g.powerItems.push({ kind: 'magnet', x: PLAYER_X + 2, y: GROUND_Y - 12 });
  collectPowers(g);
  assert.equal(g.power.magnet, POWER_TIME.magnet);
  assert.equal(g.powerItems.length, 0);
  assert.ok(g.events.includes('power:magnet'));
});

test('power-up timers run down and stop at zero', () => {
  const g = playing();
  g.nextSpawn = 1e9;
  g.power.double = 0.03;
  update(g, 1 / 20);
  assert.equal(g.power.double, 0);
});

test('the shield takes a hit instead of a heart and keeps the streak', () => {
  const g = playing();
  g.power.shield = 5;
  g.streak = 4;
  g.obstacles.push({ type: 'cactus', x: PLAYER_X + 3, y: GROUND_Y - 11, w: 10, h: 11 });
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES);
  assert.equal(g.power.shield, 0);
  assert.equal(g.streak, 4);
  assert.ok(g.invuln > 0);
  assert.ok(g.events.includes('shield'));
});

test('the magnet pulls nearby coins but not far ones', () => {
  const g = playing();
  g.power.magnet = 5;
  g.coinItems.push({ x: PLAYER_X + 40, y: GROUND_Y - 20 }, { x: PLAYER_X + 150, y: GROUND_Y - 20 });
  const near0 = g.coinItems[0].x, far0 = g.coinItems[1].x;
  pullCoins(g, 0.1);
  assert.ok(g.coinItems[0].x < near0);
  assert.equal(g.coinItems[1].x, far0);
});

test('no magnet, no pull', () => {
  const g = playing();
  g.coinItems.push({ x: PLAYER_X + 30, y: GROUND_Y - 20 });
  pullCoins(g, 0.1);
  assert.equal(g.coinItems[0].x, PLAYER_X + 30);
});

test('double points doubles coins and distance points', () => {
  const g = playing();
  assert.equal(pointsFactor(g), 1);
  g.power.double = 5;
  assert.equal(pointsFactor(g), 2);
  g.coinItems.push({ x: PLAYER_X + 4, y: GROUND_Y - 10 });
  collectCoins(g);
  assert.equal(g.points, COIN_POINTS * 2);
});

test('the feather allows exactly one extra hop in the air', () => {
  const g = playing();
  jump(g);
  updatePlayer(g, 0.2);
  const vy = g.player.vy;
  jump(g);
  assert.equal(g.player.vy, vy, 'no air hop without a feather');
  g.power.feather = 5;
  jump(g);
  assert.ok(g.player.vy < vy);
  const vy2 = g.player.vy;
  jump(g);
  assert.equal(g.player.vy, vy2, 'only one air hop');
});

test('power bubbles float above the ground and scroll away', () => {
  const g = playing(fixed(0.99));
  g.nextSpawn = 1e9;
  spawnPower(g, { x: 200, y: 69, w: 10, h: 11 });
  const it = g.powerItems[0];
  assert.ok(POWER_KINDS.includes(it.kind));
  assert.ok(it.y < GROUND_Y - 16, 'needs a hop to reach');
  updateObstacles(g, 100);
  assert.equal(g.powerItems.length, 0);
});
