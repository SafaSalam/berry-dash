// Where the leaderboard lives. On the hosted Claude link it is shared by
// everyone who opens it (one best-score document per player); anywhere else
// it is kept in this browser.
import { addLocalEntry, loadLocalBoard, saveLocalBoard, rankEntries, toEntry, BOARD_SIZE } from './leaderboard.js';

const TIMEOUT_MS = 10000;

function withTimeout(promise, ms = TIMEOUT_MS) {
  return Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
}

export function localBoard(storage) {
  let board = loadLocalBoard(storage);
  const watchers = new Set();
  return {
    kind: 'local',
    async top() { return board.slice(0, BOARD_SIZE); },
    async submit(entry) {
      board = addLocalEntry(board, entry);
      saveLocalBoard(storage, board);
      for (const w of watchers) w(board.slice(0, BOARD_SIZE));
      return board.slice(0, BOARD_SIZE);
    },
    // Call onTop now and on every change; returns a function that stops.
    watch(onTop) {
      watchers.add(onTop);
      onTop(board.slice(0, BOARD_SIZE));
      return () => watchers.delete(onTop);
    },
  };
}

// Shared board on the hosted page: scores/<viewer id> holds that viewer's best.
async function sharedBoard() {
  const host = globalThis.claude;
  if (!host || typeof host.use !== 'function') return null;
  const [db, user] = await withTimeout(Promise.all([host.use('db'), host.use('user')]));
  if (!db || !user) return null;
  const id = await user.id();
  if (!id) return null;
  const mine = db.doc(`scores/${id}`);
  let canWrite = true;
  const topQuery = () => db.collection('scores').orderBy('score', 'desc').limit(BOARD_SIZE * 3);
  const toTop = (snap) => rankEntries(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
  return {
    kind: 'shared',
    myId: id,
    db,
    async top() {
      return toTop(await withTimeout(topQuery().get()));
    },
    // Live updates: friends' new scores appear without reopening the board.
    watch(onTop, onError) {
      const q = topQuery();
      if (typeof q.onSnapshot !== 'function') {
        this.top().then(onTop, onError);
        return () => {};
      }
      return q.onSnapshot((snap) => onTop(toTop(snap)), (err) => onError?.(err));
    },
    async submit(entry) {
      const e = toEntry(entry);
      if (e && canWrite) {
        try {
          const prev = await withTimeout(mine.get());
          const best = prev.exists ? toEntry(prev.data()) : null;
          // Keep the best score, but let a name change show straight away.
          const keep = best && best.score >= e.score ? { ...best, name: e.name } : e;
          if (!best || keep.score !== best.score || keep.name !== best.name) {
            await withTimeout(mine.set({ name: keep.name, score: keep.score, coins: keep.coins, at: keep.at }));
          }
        } catch (err) {
          // Viewers who can only look at the page can't post scores.
          if (err?.code === 'invalid_argument') canWrite = false;
          else throw err;
        }
      }
      return this.top();
    },
    get canWrite() { return canWrite; },
  };
}

// A run's score is kept as "pending" until the board has it, so a score
// that couldn't be sent (offline, a hiccup) is sent on the next visit.
const PENDING_KEY = 'berry-dash.pending';

export function loadPending(storage) {
  try { return toEntry(JSON.parse(storage?.getItem(PENDING_KEY) ?? 'null')); } catch { return null; }
}

function setPending(storage, entry) {
  try {
    if (entry) storage?.setItem(PENDING_KEY, JSON.stringify(entry));
    else storage?.removeItem?.(PENDING_KEY);
  } catch {
    // Nothing to do: the score just won't be retried.
  }
}

// Send a run. Resolves to { top, saved }: saved is false when this visitor
// may only view the shared board. Rejects if it could not be sent; the run
// then stays pending (the best unsent run is the one kept).
export async function postRun(board, storage, entry) {
  const before = loadPending(storage);
  if (!before || entry.score >= before.score) setPending(storage, entry);
  const top = await board.submit(entry);
  const saved = board.canWrite !== false;
  if (!saved) {
    setPending(storage, null);
    return { top, saved };
  }
  const still = loadPending(storage);
  setPending(storage, null);
  // A better run that failed earlier goes up now too.
  if (still && still.score > entry.score) {
    try { return { top: await board.submit(still), saved }; } catch { setPending(storage, still); }
  }
  return { top, saved };
}

// Send a run left over from last time, if any. Never rejects.
export async function flushPending(board, storage) {
  const p = loadPending(storage);
  if (!p) return false;
  try {
    await postRun(board, storage, p);
    return true;
  } catch {
    return false;
  }
}

// Resolves to the shared board when hosted, else the local one. Never rejects.
export async function createBoard(storage) {
  try {
    const shared = await sharedBoard();
    if (shared) return shared;
  } catch {
    // Fall back to this browser.
  }
  return localBoard(storage);
}
