import { CARDS, RARITY, albumProgress } from './cards.js';
import { CARD_ART } from './sprites.js';

const SILHOUETTE = '#e7c6d3';

// Draw a card's art onto its own small canvas, scaled up crisply by CSS.
export function cardCanvas(id, owned) {
  const [rows, palette] = CARD_ART[id];
  const w = rows[0].length, h = rows.length;
  const c = document.createElement('canvas');
  c.width = Math.max(w, h) + 4;
  c.height = c.width;
  c.className = 'card-art';
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  const ox = Math.floor((c.width - w) / 2), oy = Math.floor((c.height - h) / 2);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    ctx.fillStyle = owned ? palette[ch] : SILHOUETTE;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  }));
  return c;
}

export function renderAlbum(grid, countEl, album) {
  const { owned, total } = albumProgress(album);
  countEl.textContent = `${owned} / ${total}`;
  grid.replaceChildren(...CARDS.map((card) => {
    const n = album[card.id] ?? 0;
    const li = document.createElement('li');
    li.className = `card ${card.rarity}${n ? '' : ' missing'}`;
    li.append(cardCanvas(card.id, n > 0));
    const name = document.createElement('span');
    name.className = 'card-name';
    name.textContent = n ? card.name : '???';
    const meta = document.createElement('span');
    meta.className = 'card-meta';
    meta.textContent = n > 1 ? `${RARITY[card.rarity].label} · x${n}` : RARITY[card.rarity].label;
    li.append(name, meta);
    return li;
  }));
}
