// Leaderboard rules: player names, ranking and the local (this browser) board.

export const NAME_MAX = 12;
export const BOARD_SIZE = 10;

// Letters (any language), digits, spaces, _ and -. Trimmed, spaces collapsed.
export function cleanName(raw) {
  const name = String(raw ?? '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return [...name].slice(0, NAME_MAX).join('').trim();
}

export function isValidName(raw) {
  return cleanName(raw).length >= 1;
}

// A sanitised copy of an entry, or null if it isn't one. Shared data is
// untrusted, so every entry goes through here before it is shown.
export function toEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = cleanName(raw.name);
  const score = Math.floor(Number(raw.score));
  if (!name || !Number.isFinite(score) || score < 0 || score > 1e9) return null;
  const coins = Math.max(0, Math.floor(Number(raw.coins)) || 0);
  const at = typeof raw.at === 'string' ? raw.at : '';
  return { name, score, coins, at, id: typeof raw.id === 'string' ? raw.id : undefined };
}

// Highest score first; ties go to whoever got there first.
export function rankEntries(entries, size = BOARD_SIZE) {
  return entries
    .map(toEntry)
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.at.localeCompare(b.at))
    .slice(0, size);
}

// Keep each name's best run only.
export function addLocalEntry(board, entry) {
  const e = toEntry(entry);
  if (!e) return board;
  const others = board.filter((b) => b.name.toLowerCase() !== e.name.toLowerCase());
  const mine = board.find((b) => b.name.toLowerCase() === e.name.toLowerCase());
  const best = mine && mine.score >= e.score ? mine : e;
  return rankEntries([...others, best], 50);
}

// 1-based rank a score would get on a board, counting ties as below.
export function rankFor(board, score) {
  return board.filter((e) => e.score >= score).length + 1;
}

const BOARD_KEY = 'berry-dash.board';
const NAME_KEY = 'berry-dash.name';

export function loadLocalBoard(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(BOARD_KEY) ?? '[]');
    return Array.isArray(raw) ? rankEntries(raw, 50) : [];
  } catch {
    return [];
  }
}

export function saveLocalBoard(storage, board) {
  try { storage?.setItem(BOARD_KEY, JSON.stringify(board)); } catch { /* not saved */ }
}

export function loadName(storage) {
  try { return cleanName(storage?.getItem(NAME_KEY) ?? ''); } catch { return ''; }
}

export function saveName(storage, name) {
  try { storage?.setItem(NAME_KEY, cleanName(name)); } catch { /* not saved */ }
}
