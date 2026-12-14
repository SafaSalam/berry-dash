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
  return {
    kind: 'local',
    async top() { return board.slice(0, BOARD_SIZE); },
    async submit(entry) {
      board = addLocalEntry(board, entry);
      saveLocalBoard(storage, board);
      return board.slice(0, BOARD_SIZE);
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
  return {
    kind: 'shared',
    myId: id,
    async top() {
      const snap = await withTimeout(db.collection('scores').orderBy('score', 'desc').limit(BOARD_SIZE * 3).get());
      return rankEntries(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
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
