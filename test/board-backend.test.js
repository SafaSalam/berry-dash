import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard } from '../src/board-backend.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

// A tiny stand-in for the hosted page's db and user capabilities.
function fakeHost(myId, { readOnly = false } = {}) {
  const docs = new Map();
  const snap = (id, data) => ({ id, exists: data !== undefined, data: () => data });
  const db = {
    doc(path) {
      return {
        async get() { return snap(path.split('/')[1], docs.get(path)); },
        async set(data) {
          if (readOnly) throw Object.assign(new Error('no'), { code: 'invalid_argument' });
          docs.set(path, data);
        },
      };
    },
    collection() {
      const q = {
        orderBy: () => q,
        limit: () => q,
        async get() {
          return { docs: [...docs.entries()].map(([p, d]) => snap(p.split('/')[1], d)) };
        },
      };
      return q;
    },
  };
  const user = { async id() { return myId; } };
  return { docs, claude: { async use(name) { return name === 'db' ? db : name === 'user' ? user : null; } } };
}

test('without a host the board is kept in this browser', async () => {
  delete globalThis.claude;
  const s = fakeStorage();
  const board = await createBoard(s);
  assert.equal(board.kind, 'local');
  await board.submit({ name: 'Ana', score: 30, coins: 2, at: 'a' });
  const again = await createBoard(s);
  assert.deepEqual((await again.top()).map((e) => e.name), ['Ana']);
});

test('on the hosted page each player keeps one best score', async () => {
  const host = fakeHost('u1');
  globalThis.claude = host.claude;
  const board = await createBoard(fakeStorage());
  assert.equal(board.kind, 'shared');
  await board.submit({ name: 'Ana', score: 30, coins: 1, at: 'a' });
  await board.submit({ name: 'Ana', score: 10, coins: 1, at: 'b' });
  assert.equal(host.docs.get('scores/u1').score, 30, 'a worse run does not overwrite');
  await board.submit({ name: 'Ana B', score: 5, coins: 0, at: 'c' });
  assert.equal(host.docs.get('scores/u1').name, 'Ana B', 'a new name shows at once');
  host.docs.set('scores/u2', { name: 'Ben<script>', score: 99, at: 'x' });
  host.docs.set('scores/u3', { name: '', score: 'hack' });
  const top = await board.top();
  assert.deepEqual(top.map((e) => [e.name, e.score]), [['Benscript', 99], ['Ana B', 30]]);
  assert.equal(top[1].id, 'u1');
  delete globalThis.claude;
});

test('view-only visitors can still read the shared board', async () => {
  const host = fakeHost('u9', { readOnly: true });
  host.docs.set('scores/u2', { name: 'Ben', score: 99, at: 'x' });
  globalThis.claude = host.claude;
  const board = await createBoard(fakeStorage());
  const top = await board.submit({ name: 'Me', score: 5, at: 'a' });
  assert.equal(board.canWrite, false);
  assert.deepEqual(top.map((e) => e.name), ['Ben']);
  delete globalThis.claude;
});
