import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, start, update, jump, collectCards, STEP, PLAYER_X, GROUND_Y } from '../src/game.js';

// Run a game for n fixed steps, optionally hopping every `hopEvery` steps.
function run(seed, steps, hopEvery = 0) {
  const g = start(createGame(), seed);
  g.lives = 1e9; // keep running whatever happens
  for (let i = 0; i < steps; i++) {
    if (hopEvery && i % hopEvery === 0) jump(g);
    update(g, STEP);
    g.events.length = 0;
  }
  return g;
}

const course = (g) => g.obstacles.map((o) => `${o.type}@${o.x.toFixed(3)}`).join(' ');

test('the same seed builds the same course, whatever the player does', () => {
  const a = run(1234, 240 * 20);
  const b = run(1234, 240 * 20, 97);
  assert.ok(a.obstacles.length > 0);
  assert.equal(course(a), course(b));
  assert.equal(a.distance, b.distance);
});

test('a different seed builds a different course', () => {
  assert.notEqual(course(run(1, 240 * 20)), course(run(2, 240 * 20)));
});

test('grabbing a card does not change the course', () => {
  const a = start(createGame(), 77);
  const b = start(createGame(), 77);
  b.cardItems.push({ x: PLAYER_X + 2, y: GROUND_Y - 12 });
  collectCards(b);
  assert.equal(a.rng(), b.rng());
});

test('a normal run after a race uses the game\'s own randomness again', () => {
  let calls = 0;
  const own = () => { calls++; return 0.5; };
  const g = createGame(own);
  start(g, 99);
  g.mode = 'over';
  start(g);
  assert.equal(g.rng, own);
  assert.equal(g.seed, null);
});

test('landing squashes Berry, then she springs back', () => {
  const g = start(createGame(() => 0.5), 5);
  g.nextSpawn = 1e9;
  jump(g);
  assert.ok(g.player.squash < 0, 'stretched on take-off');
  let landed = false;
  for (let i = 0; i < 240 * 2; i++) {
    update(g, STEP);
    if (g.events.includes('land')) landed = true;
    g.events.length = 0;
  }
  assert.ok(landed);
  assert.equal(g.player.squash, 0);
});
