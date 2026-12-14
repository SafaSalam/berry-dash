import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, start, jump, setDuck, updatePlayer, checkCollisions, spawnObstacle, updateObstacles,
  pickObstacleType, playerHitbox, BEE_Y, BEE_MIN_SPEED, BEE_EXTRA_SPEED, PLAYER_X, GROUND_Y, START_LIVES,
} from '../src/game.js';

const fixed = (v) => () => v;
const playing = (rng = fixed(0.5)) => start(createGame(rng));
const bee = () => ({ type: 'bee', x: PLAYER_X + 3, y: BEE_Y, w: 10, h: 8, cleared: false, hit: false });

test('a bee hits a standing Berry', () => {
  const g = playing();
  g.obstacles.push(bee());
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES - 1);
});

test('ducking slips under a bee', () => {
  const g = playing();
  setDuck(g, true);
  g.obstacles.push(bee());
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES);
});

test('ducking does not dodge ground obstacles', () => {
  const g = playing();
  setDuck(g, true);
  g.obstacles.push({ type: 'cactus', x: PLAYER_X + 3, y: GROUND_Y - 11, w: 10, h: 11 });
  checkCollisions(g);
  assert.equal(g.lives, START_LIVES - 1);
});

test('the ducking hitbox is lower and shorter', () => {
  const g = playing();
  const stand = playerHitbox(g.player);
  setDuck(g, true);
  const duck = playerHitbox(g.player);
  assert.ok(duck.y > stand.y);
  assert.equal(duck.y + duck.h, stand.y + stand.h, 'feet stay on the ground');
});

test('holding down in the air drops faster', () => {
  const a = playing(), b = playing();
  jump(a); jump(b);
  setDuck(b, true);
  updatePlayer(a, 0.1); updatePlayer(b, 0.1);
  assert.ok(b.player.vy > a.player.vy);
});

test('cannot duck before the run starts', () => {
  const g = createGame();
  setDuck(g, true);
  assert.equal(g.player.ducking, false);
});

test('bees only appear once the run is fast', () => {
  assert.notEqual(pickObstacleType(fixed(0), BEE_MIN_SPEED - 1), 'bee');
  assert.equal(pickObstacleType(fixed(0), BEE_MIN_SPEED + 1), 'bee');
});

test('bees fly at head height and a little faster than the ground', () => {
  const g = playing(fixed(0));
  g.speed = BEE_MIN_SPEED + 10;
  g.nextSpawn = 1e9;
  spawnObstacle(g);
  const o = g.obstacles[0];
  assert.equal(o.type, 'bee');
  assert.equal(o.y, BEE_Y);
  const x0 = o.x;
  updateObstacles(g, 0.5);
  assert.equal(o.x, x0 - (g.speed + BEE_EXTRA_SPEED) * 0.5);
});
