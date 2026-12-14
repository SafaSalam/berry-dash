import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SKINS, newWallet, cleanWallet, bankCoins, skinStatus, chooseSkin, loadWallet, saveWallet, skinById,
} from '../src/skins.js';
import { BERRY_PALETTE } from '../src/sprites.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const sprout = skinById('sprout');

test('a new wallet wears Berry and has no coins', () => {
  assert.deepEqual(newWallet(), { coins: 0, owned: ['berry'], skin: 'berry' });
});

test('skins only recolour letters Berry already uses', () => {
  for (const s of SKINS) for (const k of Object.keys(s.colors)) assert.ok(k in BERRY_PALETTE, `${s.id}.${k}`);
});

test('coins from runs are banked', () => {
  assert.equal(bankCoins(newWallet(), 12).coins, 12);
  assert.equal(bankCoins(newWallet(), -5).coins, 0);
});

test('buying costs coins once, then the skin is free to wear', () => {
  let w = bankCoins(newWallet(), sprout.price + 10);
  assert.equal(skinStatus(w, sprout), 'buy');
  w = chooseSkin(w, 'sprout');
  assert.equal(w.coins, 10);
  assert.equal(w.skin, 'sprout');
  w = chooseSkin(w, 'berry');
  w = chooseSkin(w, 'sprout');
  assert.equal(w.coins, 10);
});

test('you cannot buy what you cannot afford', () => {
  const w = bankCoins(newWallet(), sprout.price - 1);
  assert.equal(skinStatus(w, sprout), 'poor');
  assert.equal(chooseSkin(w, 'sprout'), w);
});

test('the golden skin needs the Golden Berry sticker', () => {
  const w = bankCoins(newWallet(), 9999);
  const golden = skinById('golden');
  assert.equal(skinStatus(w, golden, {}), 'locked');
  assert.equal(chooseSkin(w, 'golden', {}), w);
  assert.equal(chooseSkin(w, 'golden', { golden: 1 }).skin, 'golden');
  assert.equal(chooseSkin(w, 'golden', { golden: 1 }).coins, 9999);
});

test('a stored wallet is cleaned up and round-trips', () => {
  const st = memory();
  st.setItem('berry-dash.wallet', JSON.stringify({ coins: '7.9', owned: ['mint', 'nope', 'mint'], skin: 'nope' }));
  assert.deepEqual(loadWallet(st), { coins: 7, owned: ['berry', 'mint'], skin: 'berry' });
  st.setItem('berry-dash.wallet', '{bad');
  assert.deepEqual(loadWallet(st), newWallet());
  const w = chooseSkin(bankCoins(newWallet(), 900), 'mint');
  saveWallet(st, w);
  assert.deepEqual(loadWallet(st), w);
  assert.deepEqual(cleanWallet(null), newWallet());
});
