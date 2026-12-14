// Collectible sticker cards. Pure data and rules; the album lives in storage.

export const RARITY = {
  common: { weight: 70, label: 'Common' },
  rare: { weight: 25, label: 'Rare' },
  legendary: { weight: 5, label: 'Legendary' },
};

// art names a sprite in sprites.js (see CARD_ART there).
export const CARDS = [
  { id: 'cloud', name: 'Puffy Cloud', rarity: 'common' },
  { id: 'coin', name: 'Shiny Coin', rarity: 'common' },
  { id: 'heart', name: 'Big Heart', rarity: 'common' },
  { id: 'mushroom', name: 'Candy Mushroom', rarity: 'common' },
  { id: 'cactus', name: 'Blossom Cactus', rarity: 'common' },
  { id: 'bee', name: 'Busy Bee', rarity: 'rare' },
  { id: 'shield', name: 'Bubble Shield', rarity: 'rare' },
  { id: 'magnet', name: 'Coin Magnet', rarity: 'rare' },
  { id: 'feather', name: 'Hop Feather', rarity: 'rare' },
  { id: 'star', name: 'Double Star', rarity: 'rare' },
  { id: 'berry', name: 'Berry', rarity: 'legendary' },
  { id: 'golden', name: 'Golden Berry', rarity: 'legendary' },
];

export const CARD_IDS = CARDS.map((c) => c.id);

export function cardById(id) {
  return CARDS.find((c) => c.id === id) ?? null;
}

// Pick a rarity by weight, then a card of that rarity evenly.
export function pickCard(rng) {
  const total = Object.values(RARITY).reduce((n, r) => n + r.weight, 0);
  let roll = rng() * total;
  let rarity = 'common';
  for (const [name, r] of Object.entries(RARITY)) {
    if (roll < r.weight) { rarity = name; break; }
    roll -= r.weight;
  }
  const pool = CARDS.filter((c) => c.rarity === rarity);
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))].id;
}

// album: { [id]: count }. Returns a new album and whether the card was new.
export function addCard(album, id) {
  if (!cardById(id)) return { album, isNew: false };
  const count = album[id] ?? 0;
  return { album: { ...album, [id]: count + 1 }, isNew: count === 0 };
}

export function albumProgress(album) {
  const owned = CARD_IDS.filter((id) => (album[id] ?? 0) > 0).length;
  return { owned, total: CARD_IDS.length };
}

const KEY = 'berry-dash.album';

export function loadAlbum(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) ?? '{}');
    const album = {};
    for (const id of CARD_IDS) {
      const n = Number(raw?.[id]);
      if (Number.isInteger(n) && n > 0) album[id] = n;
    }
    return album;
  } catch {
    return {};
  }
}

export function saveAlbum(storage, album) {
  try {
    storage?.setItem(KEY, JSON.stringify(album));
  } catch {
    // The album just won't persist.
  }
}
