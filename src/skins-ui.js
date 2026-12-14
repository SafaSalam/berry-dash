import { SKINS, skinStatus } from './skins.js';
import { berryCanvas } from './render.js';

const LABEL = { equipped: 'Wearing', equip: 'Wear', locked: 'Find the Golden Berry sticker' };

// Fill the shop: one tile per skin with a preview and a buy or wear button.
export function renderSkins(grid, countEl, wallet, album, onChoose) {
  countEl.textContent = `${wallet.coins} coins`;
  grid.replaceChildren(...SKINS.map((skin) => {
    const status = skinStatus(wallet, skin, album);
    const li = document.createElement('li');
    li.className = `card${status === 'equipped' ? ' worn' : ''}${skin.needsCard ? ' legendary' : ''}`;
    const src = berryCanvas('stand', skin.id);
    const c = document.createElement('canvas');
    c.width = src.width + 4; c.height = src.height + 4;
    c.className = 'card-art';
    c.setAttribute('aria-hidden', 'true');
    c.getContext('2d').drawImage(src, 2, 2);
    const name = document.createElement('span');
    name.className = 'card-name';
    name.textContent = skin.name;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill skin-btn';
    btn.textContent = LABEL[status] ?? `Buy · ${skin.price}`;
    btn.disabled = status === 'equipped' || status === 'locked' || status === 'poor';
    btn.addEventListener('click', () => onChoose(skin.id));
    li.append(c, name, btn);
    return li;
  }));
}
