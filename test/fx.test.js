import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx, fxForEvent, updateFx, shakeOffset } from '../src/fx.js';
import { createGame } from '../src/game.js';

test('events make particles that fade away', () => {
  const fx = createFx();
  const g = createGame();
  fxForEvent(fx, 'land', g);
  fxForEvent(fx, 'coin', g);
  assert.ok(fx.particles.length > 0);
  for (let i = 0; i < 100; i++) updateFx(fx, 1 / 60, 100);
  assert.equal(fx.particles.length, 0);
});

test('a hit shakes the screen briefly', () => {
  const fx = createFx();
  fxForEvent(fx, 'hit', createGame());
  assert.ok(fx.shake > 0);
  updateFx(fx, 1, 0);
  assert.deepEqual(shakeOffset(fx), { x: 0, y: 0 });
});

test('particles are capped', () => {
  const fx = createFx();
  const g = createGame();
  for (let i = 0; i < 100; i++) fxForEvent(fx, 'hit', g);
  assert.ok(fx.particles.length <= 160);
});
