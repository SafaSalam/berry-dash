import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BERRY, BERRY_PALETTE, OBSTACLES, OBSTACLE_PALETTE, CLOUD, CLOUD_PALETTE, COIN, COIN_PALETTE, HEART, HEART_FULL, HEART_EMPTY,
} from '../src/sprites.js';
import { OBSTACLE_TYPES, PLAYER_W, PLAYER_H } from '../src/game.js';

function check(name, rows, palette) {
  const w = rows[0].length;
  rows.forEach((r, i) => assert.equal(r.length, w, `${name} row ${i} width`));
  for (const ch of rows.join('')) {
    if (ch !== '.') assert.ok(ch in palette, `${name} uses unknown colour key ${ch}`);
  }
}

test('Berry frames are 16x16 and use her palette', () => {
  for (const [frame, rows] of Object.entries(BERRY)) {
    check(`berry.${frame}`, rows, BERRY_PALETTE);
    assert.equal(rows.length, PLAYER_H);
    assert.equal(rows[0].length, PLAYER_W);
  }
});

test('obstacle sprites match their game sizes', () => {
  for (const [type, rows] of Object.entries(OBSTACLES)) {
    if (!OBSTACLE_TYPES[type]) continue;
    check(type, rows, OBSTACLE_PALETTE);
    assert.equal(rows.length, OBSTACLE_TYPES[type].h);
    assert.equal(rows[0].length, OBSTACLE_TYPES[type].w);
  }
});

test('scenery sprites are rectangular and fully coloured', () => {
  check('cloud', CLOUD, CLOUD_PALETTE);
  check('heart', HEART, HEART_FULL);
  check('heart-empty', HEART, HEART_EMPTY);
});

test('coin sprite matches the coin size', async () => {
  const { COIN_SIZE } = await import('../src/game.js');
  check('coin', COIN, COIN_PALETTE);
  assert.equal(COIN.length, COIN_SIZE);
  assert.equal(COIN[0].length, COIN_SIZE);
});

test('power-up bubbles match the bubble size and have labels', async () => {
  const { POWERS, POWER_PALETTE, POWER_LABEL } = await import('../src/sprites.js');
  const { POWER_KINDS, POWER_SIZE } = await import('../src/game.js');
  for (const kind of POWER_KINDS) {
    check(kind, POWERS[kind], POWER_PALETTE);
    assert.equal(POWERS[kind].length, POWER_SIZE);
    assert.equal(POWERS[kind][0].length, POWER_SIZE);
    assert.ok(POWER_LABEL[kind]);
  }
});

test('bee frames match the bee hitbox size', async () => {
  const { BEE, BEE_PALETTE } = await import('../src/sprites.js');
  for (const [frame, rows] of Object.entries(BEE)) {
    check(`bee.${frame}`, rows, BEE_PALETTE);
    assert.equal(rows.length, OBSTACLE_TYPES.bee.h);
    assert.equal(rows[0].length, OBSTACLE_TYPES.bee.w);
  }
});

test('every sticker card has art', async () => {
  const { CARD_ART, CARD_ITEM, CARD_ITEM_PALETTE } = await import('../src/sprites.js');
  const { CARD_IDS } = await import('../src/cards.js');
  const { CARD_W, CARD_H } = await import('../src/game.js');
  for (const id of CARD_IDS) {
    assert.ok(CARD_ART[id], id);
    check(`card.${id}`, CARD_ART[id][0], CARD_ART[id][1]);
  }
  check('card-item', CARD_ITEM, CARD_ITEM_PALETTE);
  assert.equal(CARD_ITEM.length, CARD_H);
  assert.equal(CARD_ITEM[0].length, CARD_W);
});
