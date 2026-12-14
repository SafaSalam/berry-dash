import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS, RARITY, pickCard, addCard, albumProgress, loadAlbum, saveAlbum } from '../src/cards.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('every card has a unique id and a known rarity', () => {
  assert.equal(new Set(CARD_IDS).size, CARDS.length);
  for (const c of CARDS) assert.ok(RARITY[c.rarity], c.id);
});

test('low rolls give commons, high rolls give legendaries', () => {
  const common = pickCard(() => 0);
  const legendary = pickCard(() => 0.999);
  assert.equal(CARDS.find((c) => c.id === common).rarity, 'common');
  assert.equal(CARDS.find((c) => c.id === legendary).rarity, 'legendary');
});

test('rarity odds roughly follow the weights', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const counts = { common: 0, rare: 0, legendary: 0 };
  for (let i = 0; i < 20000; i++) {
    const id = pickCard(rng);
    counts[CARDS.find((c) => c.id === id).rarity]++;
  }
  assert.ok(Math.abs(counts.common / 20000 - 0.7) < 0.02);
  assert.ok(Math.abs(counts.legendary / 20000 - 0.05) < 0.01);
});

test('adding a card reports whether it is new and counts duplicates', () => {
  let { album, isNew } = addCard({}, 'bee');
  assert.equal(isNew, true);
  ({ album, isNew } = addCard(album, 'bee'));
  assert.equal(isNew, false);
  assert.equal(album.bee, 2);
  assert.deepEqual(addCard(album, 'nope').album, album, 'unknown ids are ignored');
  assert.deepEqual(albumProgress(album), { owned: 1, total: CARDS.length });
});

test('the album round-trips through storage and ignores junk', () => {
  const s = fakeStorage();
  saveAlbum(s, { bee: 2, golden: 1 });
  assert.deepEqual(loadAlbum(s), { bee: 2, golden: 1 });
  s.setItem('berry-dash.album', '{"bee":"x","hack":5,"coin":-1}');
  assert.deepEqual(loadAlbum(s), {});
  s.setItem('berry-dash.album', 'not json');
  assert.deepEqual(loadAlbum(s), {});
  assert.deepEqual(loadAlbum(null), {});
});

test('grabbing a card in a run records it and raises an event', async () => {
  const { createGame, start, collectCards, spawnCard, updateObstacles, PLAYER_X, GROUND_Y } = await import('../src/game.js');
  const g = start(createGame(() => 0));
  g.cardItems.push({ x: PLAYER_X + 2, y: GROUND_Y - 12 });
  collectCards(g);
  assert.equal(g.runCards.length, 1);
  assert.ok(g.events.some((e) => e === `card:${g.runCards[0]}`));
  spawnCard(g, { x: 200, y: 69, w: 10, h: 11 });
  assert.ok(g.cardItems[0].y + 10 < GROUND_Y - 16, 'needs a hop');
  g.nextSpawn = 1e9;
  updateObstacles(g, 100);
  assert.equal(g.cardItems.length, 0);
});
