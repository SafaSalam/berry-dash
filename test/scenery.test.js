import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wrap, hillTop, PARALLAX } from '../src/scenery.js';

test('wrap keeps values inside the range, negatives too', () => {
  assert.equal(wrap(5, 4), 1);
  assert.equal(wrap(-1, 4), 3);
  assert.equal(wrap(8, 4), 0);
});

test('hill tops stay between base - amp and base, on even rows', () => {
  for (let x = 0; x < 400; x++) {
    const top = hillTop(x, 123, 72, 14, 14);
    assert.ok(top <= 72 && top >= 72 - 14 - 2, `top ${top}`);
    assert.equal(top % 2, 0);
  }
});

test('farther layers scroll slower', () => {
  assert.ok(PARALLAX.clouds < PARALLAX.hillFar);
  assert.ok(PARALLAX.hillFar < PARALLAX.hillNear);
  assert.ok(PARALLAX.hillNear < PARALLAX.ground);
});
