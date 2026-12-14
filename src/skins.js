// Skins for Berry and the coin wallet that buys them. Pure rules; the wallet
// is saved in storage (and on the hosted link, with the player's profile).

// Each skin recolours Berry's palette letters (see BERRY_PALETTE in sprites.js).
export const SKINS = [
  { id: 'berry', name: 'Berry', price: 0, colors: {} },
  { id: 'sprout', name: 'Sprout', price: 150, colors: { P: '#8fdcae', B: '#e2f7e9', R: '#4fb987' } },
  { id: 'bun', name: 'Bun', price: 300, colors: { P: '#f2c89a', B: '#fff1df', R: '#d99a62' } },
  { id: 'twinkle', name: 'Twinkle', price: 500, colors: { P: '#b9a6ff', B: '#ece6ff', R: '#8d74f0' } },
  { id: 'mint', name: 'Mint', price: 800, colors: { P: '#7fd6d0', B: '#dcf7f4', R: '#3fb3ac' } },
  // Not for sale: found as the Golden Berry sticker.
  { id: 'golden', name: 'Golden', price: 0, needsCard: 'golden', colors: { P: '#ffd36e', B: '#fff6c8', R: '#f0a93c' } },
];

export const SKIN_IDS = SKINS.map((s) => s.id);
export const skinById = (id) => SKINS.find((s) => s.id === id) ?? SKINS[0];

export function newWallet() {
  return { coins: 0, owned: ['berry'], skin: 'berry' };
}

// Clean up whatever was stored, so a bad value can't break the game.
export function cleanWallet(raw) {
  const w = newWallet();
  const coins = Number(raw?.coins);
  if (Number.isFinite(coins) && coins > 0) w.coins = Math.floor(coins);
  if (Array.isArray(raw?.owned)) {
    for (const id of raw.owned) if (SKIN_IDS.includes(id) && !w.owned.includes(id)) w.owned.push(id);
  }
  if (w.owned.includes(raw?.skin)) w.skin = raw.skin;
  return w;
}

export function bankCoins(wallet, n) {
  return { ...wallet, coins: wallet.coins + Math.max(0, Math.floor(n) || 0) };
}

// What a skin's button should offer: 'equipped' | 'equip' | 'buy' | 'poor' | 'locked'.
export function skinStatus(wallet, skin, album = {}) {
  if (wallet.skin === skin.id) return 'equipped';
  if (wallet.owned.includes(skin.id)) return 'equip';
  if (skin.needsCard) return album[skin.needsCard] ? 'equip' : 'locked';
  return wallet.coins >= skin.price ? 'buy' : 'poor';
}

// Buy (if needed) and wear a skin. Returns the same wallet if not allowed.
export function chooseSkin(wallet, id, album = {}) {
  const skin = SKINS.find((s) => s.id === id);
  if (!skin) return wallet;
  const status = skinStatus(wallet, skin, album);
  if (status === 'equipped' || status === 'locked' || status === 'poor') return wallet;
  const owned = wallet.owned.includes(id) ? wallet.owned : [...wallet.owned, id];
  const coins = status === 'buy' ? wallet.coins - skin.price : wallet.coins;
  return { coins, owned, skin: id };
}

const KEY = 'berry-dash.wallet';

export function loadWallet(storage) {
  try {
    return cleanWallet(JSON.parse(storage?.getItem(KEY) ?? 'null'));
  } catch {
    return newWallet();
  }
}

export function saveWallet(storage, wallet) {
  try {
    storage?.setItem(KEY, JSON.stringify(wallet));
  } catch {
    // The wallet just won't persist.
  }
}
