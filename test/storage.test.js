import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadHiScore, saveHiScore } from '../src/storage.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('high score round-trips through storage', () => {
  const s = fakeStorage();
  assert.equal(loadHiScore(s), 0);
  saveHiScore(s, 421.7);
  assert.equal(loadHiScore(s), 421);
});

test('bad or missing storage falls back to zero', () => {
  assert.equal(loadHiScore(null), 0);
  assert.equal(loadHiScore({ getItem: () => 'banana' }), 0);
  assert.equal(loadHiScore({ getItem: () => { throw new Error('blocked'); } }), 0);
  assert.doesNotThrow(() => saveHiScore({ setItem: () => { throw new Error('full'); } }, 5));
});

test('a best score saved under the old game name still loads', () => {
  const s = fakeStorage();
  s.setItem('mochi-run.hi', '77');
  assert.equal(loadHiScore(s), 77);
  saveHiScore(s, 90);
  assert.equal(loadHiScore(s), 90);
});
