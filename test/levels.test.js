import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, start, update, level, pickObstacleType, nextGap, spawnObstacle, updateObstacles,
  playerHitbox, obstacleHitbox, overlaps, setDuck,
  LEVEL_DISTANCE, BEE_LOW_Y, BEE_MIN_SPEED, GROUND_Y, JELLY_HOP, STEP,
} from '../src/game.js';

const fixed = (v) => () => v;
const playing = (rng = fixed(0.5)) => start(createGame(rng));

test('the level goes up every LEVEL_DISTANCE and says so once', () => {
  const g = playing();
  assert.equal(level(g), 1);
  g.distance = LEVEL_DISTANCE - 0.1;
  g.nextSpawn = 1e9;
  update(g, STEP);
  assert.equal(level(g), 2);
  assert.equal(g.events.filter((e) => e === 'level').length, 1);
  g.events.length = 0;
  update(g, STEP);
  assert.ok(!g.events.includes('level'));
});

test('new obstacles only join at their level', () => {
  const fast = BEE_MIN_SPEED + 50;
  // r = 0.1 and a bee roll of 0.1: a low bee from level 2 only.
  assert.equal(pickObstacleType(fixed(0.1), fast, 1), 'bee');
  assert.equal(pickObstacleType(fixed(0.1), fast, 2), 'beeLow');
  // No bee roll (0.3 > BEE_CHANCE): jellies from level 3, trios from 4.
  assert.notEqual(pickObstacleType(fixed(0.3), 50, 2), 'jelly');
  const seq = (...v) => { let i = 0; return () => v[i++]; };
  assert.equal(pickObstacleType(seq(0.1, 0.9), fast, 3), 'jelly');
  assert.equal(pickObstacleType(seq(0.2, 0.9), fast, 3), 'cactusPair');
  assert.equal(pickObstacleType(seq(0.2, 0.9), fast, 4), 'cactusTrio');
});

test('gaps get tighter with level but never below a fair minimum', () => {
  for (const speed of [70, 150, 230]) {
    assert.ok(nextGap(fixed(1), speed, 5) < nextGap(fixed(1), speed, 1));
    assert.ok(nextGap(fixed(0), speed, 99) >= 60 + speed * 0.45 - 24);
  }
});

test('low bees can not be ducked under', () => {
  const g = playing();
  setDuck(g, true);
  const o = { type: 'beeLow', x: g.player.x + 3, y: BEE_LOW_Y, w: 10, h: 8 };
  assert.ok(overlaps(playerHitbox(g.player), obstacleHitbox(o)));
});

test('jellies bounce between the ground and JELLY_HOP above it', () => {
  const g = playing(fixed(0.1));
  g.distance = LEVEL_DISTANCE * 2;
  g.speed = 80;
  spawnObstacle(g);
  const o = g.obstacles.find((x) => x.type === 'jelly');
  assert.ok(o, 'a jelly spawned');
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 400; i++) {
    updateObstacles(g, 1 / 240);
    lo = Math.min(lo, o.y); hi = Math.max(hi, o.y);
  }
  assert.ok(hi <= GROUND_Y - o.h + 1e-9);
  assert.ok(GROUND_Y - o.h - lo > JELLY_HOP * 0.9);
});
