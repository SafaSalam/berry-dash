import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng, randomSeed } from '../src/rng.js';

test('the same seed gives the same numbers', () => {
  const a = seededRng(42), b = seededRng(42), c = seededRng(43);
  const xs = Array.from({ length: 5 }, a);
  assert.deepEqual(xs, Array.from({ length: 5 }, b));
  assert.notDeepEqual(xs, Array.from({ length: 5 }, c));
});

test('numbers stay in [0, 1) and look spread out', () => {
  const r = seededRng(randomSeed());
  let sum = 0;
  for (let i = 0; i < 10000; i++) {
    const x = r();
    assert.ok(x >= 0 && x < 1);
    sum += x;
  }
  assert.ok(Math.abs(sum / 10000 - 0.5) < 0.02);
});
