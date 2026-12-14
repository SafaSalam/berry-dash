import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPeer, readPeers, readyRacers, raceToJoin, standings, ghosts, newRaceId, START_WINDOW_MS } from '../src/race.js';
import { GROUND_Y, PLAYER_H } from '../src/game.js';

const peer = (presence, extra = {}) => ({ peer: extra.peer ?? 'p' + Math.random(), isMe: false, sameTab: false, presence, ...extra });

test('presence from others is cleaned before use', () => {
  const p = readPeer(peer({ name: '<b>Zed</b>', skin: 'hacker', y: -999, score: -5, dist: 'far', mode: 'x', raceId: 'bad id!' }));
  assert.equal(p.name, 'bZedb');
  assert.equal(p.skin, 'berry');
  assert.equal(p.y, -40);
  assert.equal(p.score, 0);
  assert.equal(p.distance, 0);
  assert.equal(p.mode, 'ready');
  assert.equal(p.raceId, null);
  assert.equal(readPeer(peer({})).y, GROUND_Y - PLAYER_H);
  assert.equal(readPeer(peer({})).name, 'Player');
});

test('only ready players not mid-run are racers', () => {
  const ps = readPeers([peer({ ready: true }), peer({ ready: true, mode: 'playing' }), peer({ ready: false })]);
  assert.equal(readyRacers(ps).length, 1);
});

test('everyone follows the same race start, and stale ones are ignored', () => {
  const now = 1_000_000;
  const ps = readPeers([
    peer({ race: { id: 'rbbb', seed: 2, at: now + 3000 } }),
    peer({ race: { id: 'raaa', seed: 1, at: now + 3000 } }),
    peer({ race: { id: 'r000', seed: 9, at: now - START_WINDOW_MS - 1 } }),
  ]);
  assert.deepEqual(raceToJoin(ps, now), { id: 'raaa', seed: 1, at: now + 3000 });
  assert.equal(raceToJoin(readPeers([peer({})]), now), null);
});

test('standings rank by score, the living first on a tie', () => {
  const ps = readPeers([
    peer({ name: 'A', raceId: 'r1', score: 100, mode: 'over' }),
    peer({ name: 'B', raceId: 'r1', score: 300, mode: 'playing' }),
    peer({ name: 'C', raceId: 'r1', score: 100, mode: 'playing' }),
    peer({ name: 'D', raceId: 'r2', score: 999, mode: 'playing' }),
  ]);
  assert.deepEqual(standings(ps, 'r1').map((s) => s.name), ['B', 'C', 'A']);
  assert.deepEqual(standings(ps, null), []);
});

test('ghosts: others who are playing, offset by distance in a race', () => {
  const me = { raceId: 'r1', distance: 500 };
  const ps = readPeers([
    peer({ name: 'Ahead', mode: 'playing', raceId: 'r1', dist: 560 }),
    peer({ name: 'Other race', mode: 'playing', raceId: 'r2', dist: 560 }),
    peer({ name: 'Idle', mode: 'over', raceId: 'r1' }),
    peer({ name: 'Me', mode: 'playing', raceId: 'r1' }, { isMe: true, sameTab: true }),
  ]);
  const g = ghosts(ps, me);
  assert.deepEqual(g.map((x) => [x.name, x.dx]), [['Ahead', 60]]);
  const free = ghosts(ps, { raceId: null, distance: 0 });
  assert.equal(free.length, 2);
  assert.ok(free.every((x) => x.dx === 0));
});

test('race ids are short and safe', () => {
  assert.match(newRaceId(() => 0.5), /^r[0-9a-z]{6}$/);
  assert.equal(readPeer(peer({ raceId: newRaceId() })).raceId?.length, 7);
});
