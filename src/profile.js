// A player's progress (wallet, skins, sticker album, best score), saved on the
// hosted link under data/users/<id>/ so it follows them to other devices.
// Only that player can read it.
import { cleanWallet } from './skins.js';
import { CARD_IDS } from './cards.js';

function cleanAlbum(raw) {
  const album = {};
  for (const id of CARD_IDS) {
    const n = Number(raw?.[id]);
    if (Number.isInteger(n) && n > 0) album[id] = n;
  }
  return album;
}

export function cleanProfile(raw) {
  const hi = Number(raw?.hi);
  const at = Number(raw?.at);
  return {
    wallet: cleanWallet(raw?.wallet),
    album: cleanAlbum(raw?.album),
    hi: Number.isFinite(hi) && hi > 0 ? Math.floor(hi) : 0,
    at: Number.isFinite(at) && at > 0 ? at : 0,
  };
}

// Combine two copies of the same player's progress. Things you collect are
// never lost (skins owned, stickers, best score); the spendable coins and
// the skin you wear come from whichever copy changed last.
export function mergeProfiles(a, b) {
  const [x, y] = [cleanProfile(a), cleanProfile(b)];
  const newer = y.at > x.at ? y : x;
  const owned = [...new Set([...x.wallet.owned, ...y.wallet.owned])];
  const album = { ...x.album };
  for (const [id, n] of Object.entries(y.album)) album[id] = Math.max(album[id] ?? 0, n);
  return {
    wallet: cleanWallet({ coins: newer.wallet.coins, owned, skin: newer.wallet.skin }),
    album,
    hi: Math.max(x.hi, y.hi),
    at: Math.max(x.at, y.at),
  };
}

export function sameProfile(a, b) {
  return JSON.stringify(cleanProfile(a)) === JSON.stringify(cleanProfile(b));
}

// The saved copy for a shared board, or null where there is none.
export function profileStore(board) {
  if (board?.kind !== 'shared' || !board.db) return null;
  const doc = board.db.doc(`data/users/${board.myId}/progress`);
  let busy = Promise.resolve();
  return {
    async load() {
      const snap = await doc.get();
      return snap.exists ? cleanProfile(snap.data()) : null;
    },
    // One write at a time, in order.
    save(profile) {
      busy = busy.catch(() => {}).then(() => doc.set(cleanProfile(profile)));
      return busy;
    },
  };
}
