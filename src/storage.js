// High score persistence. Takes a Storage-like object so it can be tested,
// and never throws (private browsing can block localStorage).
const KEY = 'mochi-run.hi';

export function loadHiScore(storage) {
  try {
    const n = Number.parseInt(storage?.getItem(KEY) ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveHiScore(storage, value) {
  try {
    storage?.setItem(KEY, String(Math.floor(value)));
  } catch {
    // Ignore: the score just won't persist.
  }
}
