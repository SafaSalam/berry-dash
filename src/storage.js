// High score persistence. Takes a Storage-like object so it can be tested,
// and never throws (private browsing can block localStorage).
const KEY = 'berry-dash.hi';
const LEGACY_KEY = 'mochi-run.hi'; // the game's earlier name; keep old best scores

export function loadHiScore(storage) {
  try {
    const raw = storage?.getItem(KEY) ?? storage?.getItem(LEGACY_KEY) ?? '0';
    const n = Number.parseInt(raw, 10);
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
