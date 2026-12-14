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

test('a run that fails to send stays pending and goes up next time', async () => {
  const { postRun, flushPending, loadPending } = await import('../src/board-backend.js');
  const s = fakeStorage();
  s.removeItem = (k) => s.setItem(k, 'null');
  let fail = true;
  const sent = [];
  const board = { kind: 'shared', async submit(e) { if (fail) throw new Error('offline'); sent.push(e.score); return []; } };
  await assert.rejects(postRun(board, s, { name: 'Ana', score: 50, coins: 0, at: 'a' }));
  await assert.rejects(postRun(board, s, { name: 'Ana', score: 20, coins: 0, at: 'b' }));
  assert.equal(loadPending(s).score, 50, 'the best unsent run is kept');
  fail = false;
  assert.equal(await flushPending(board, s), true);
  assert.deepEqual(sent, [50]);
  assert.equal(loadPending(s), null);
  assert.equal(await flushPending(board, s), false);
});

test('a worse run sent later also carries the better pending one', async () => {
  const { postRun, loadPending } = await import('../src/board-backend.js');
  const s = fakeStorage();
  s.removeItem = (k) => s.setItem(k, 'null');
  s.setItem('berry-dash.pending', JSON.stringify({ name: 'Ana', score: 90, coins: 0, at: 'a' }));
  const sent = [];
  const board = { kind: 'shared', async submit(e) { sent.push(e.score); return []; } };
  const r = await postRun(board, s, { name: 'Ana', score: 10, coins: 0, at: 'b' });
  assert.equal(r.saved, true);
  assert.deepEqual(sent, [10, 90]);
  assert.equal(loadPending(s), null);
});

test('the local board tells watchers about new runs', async () => {
  delete globalThis.claude;
  const board = await createBoard(fakeStorage());
  const seen = [];
  const stop = board.watch((top) => seen.push(top.length));
  await board.submit({ name: 'Ana', score: 30, coins: 2, at: 'a' });
  stop();
  await board.submit({ name: 'Ben', score: 40, coins: 2, at: 'b' });
  assert.deepEqual(seen, [0, 1]);
});
