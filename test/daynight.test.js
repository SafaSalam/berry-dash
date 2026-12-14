import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nightness, mixColor, starField, DAY_CYCLE } from '../src/scenery.js';

test('runs start in daylight and reach full night later on', () => {
  assert.equal(nightness(0), 0);
  assert.equal(nightness(DAY_CYCLE * 0.7), 1);
  assert.equal(nightness(DAY_CYCLE), 0);
});

test('dusk and dawn ease in between', () => {
  const dusk = nightness(DAY_CYCLE * 0.5);
  const dawn = nightness(DAY_CYCLE * 0.94);
  assert.ok(dusk > 0 && dusk < 1);
  assert.ok(dawn > 0 && dawn < 1);
  for (let d = 0; d < DAY_CYCLE; d += 40) {
    const n = nightness(d);
    assert.ok(n >= 0 && n <= 1);
  }
});

test('colours blend in eighth steps', () => {
  assert.equal(mixColor('#000000', '#ffffff', 0), '#000000');
  assert.equal(mixColor('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mixColor('#000000', '#808080', 0.5), '#404040');
  assert.equal(mixColor('#000000', '#808080', 0.51), mixColor('#000000', '#808080', 0.5));
});

test('the star field is the same every time and inside the box', () => {
  const a = starField(30, 300, 60);
  assert.deepEqual(a, starField(30, 300, 60));
  for (const s of a) assert.ok(s.x >= 0 && s.x < 300 && s.y >= 0 && s.y < 60);
});
