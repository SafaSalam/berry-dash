import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanName, isValidName, toEntry, rankEntries, addLocalEntry, rankFor,
  loadLocalBoard, saveLocalBoard, loadName, saveName, NAME_MAX,
} from '../src/leaderboard.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('names are trimmed, tidied and capped', () => {
  assert.equal(cleanName('  Safa   S  '), 'Safa S');
  assert.equal(cleanName('<b>hi</b>'), 'bhib');
  assert.equal(cleanName('Zoë_99-x'), 'Zoë_99-x');
  assert.equal([...cleanName('a'.repeat(40))].length, NAME_MAX);
  assert.equal(cleanName(null), '');
  assert.ok(!isValidName('   '));
  assert.ok(!isValidName('!!!'));
  assert.ok(isValidName('Bo'));
});

test('bad entries are dropped and good ones cleaned', () => {
  assert.equal(toEntry(null), null);
  assert.equal(toEntry({ name: '', score: 5 }), null);
  assert.equal(toEntry({ name: 'A', score: -1 }), null);
  assert.equal(toEntry({ name: 'A', score: 'lots' }), null);
  assert.equal(toEntry({ name: 'A', score: 1e12 }), null);
  assert.deepEqual(toEntry({ name: ' A ', score: 12.9, coins: 'x', at: 5 }), { name: 'A', score: 12, coins: 0, at: '', id: undefined });
});

test('ranking puts high scores first and earlier runs ahead on ties', () => {
  const board = rankEntries([
    { name: 'C', score: 50, at: '2026-01-03' },
    { name: 'A', score: 90, at: '2026-01-02' },
    { name: 'B', score: 50, at: '2026-01-01' },
    { name: 'junk' },
  ]);
  assert.deepEqual(board.map((e) => e.name), ['A', 'B', 'C']);
  assert.equal(rankEntries(Array.from({ length: 30 }, (_, i) => ({ name: `P${i}`, score: i })), 10).length, 10);
});

test('the local board keeps each name at their best', () => {
  let board = addLocalEntry([], { name: 'Ana', score: 40, at: 'a' });
  board = addLocalEntry(board, { name: 'ana', score: 20, at: 'b' });
  assert.equal(board.length, 1);
  assert.equal(board[0].score, 40);
  board = addLocalEntry(board, { name: 'Ana', score: 70, at: 'c' });
  assert.equal(board[0].score, 70);
  board = addLocalEntry(board, { name: 'Ben', score: 10, at: 'd' });
  assert.deepEqual(board.map((e) => e.name), ['Ana', 'Ben']);
});

test('rank for a score', () => {
  const board = rankEntries([{ name: 'A', score: 90 }, { name: 'B', score: 50 }]);
  assert.equal(rankFor(board, 100), 1);
  assert.equal(rankFor(board, 50), 3);
  assert.equal(rankFor([], 0), 1);
});

test('board and name survive storage, and junk is ignored', () => {
  const s = fakeStorage();
  saveLocalBoard(s, [{ name: 'A', score: 5, coins: 1, at: 'x' }]);
  assert.equal(loadLocalBoard(s)[0].name, 'A');
  s.setItem('berry-dash.board', '{"not":"a list"}');
  assert.deepEqual(loadLocalBoard(s), []);
  s.setItem('berry-dash.board', 'oops');
  assert.deepEqual(loadLocalBoard(s), []);
  saveName(s, '  Berry Fan ');
  assert.equal(loadName(s), 'Berry Fan');
  assert.equal(loadName(null), '');
});
