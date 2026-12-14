import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeProfiles, cleanProfile, sameProfile, profileStore } from '../src/profile.js';

const P = (coins, owned, skin, album, hi, at) => ({ wallet: { coins, owned, skin }, album, hi, at });

test('merging keeps everything collected on either device', () => {
  const phone = P(50, ['berry', 'sprout'], 'sprout', { bee: 1, coin: 3 }, 900, 10);
  const laptop = P(5, ['berry', 'mint'], 'mint', { coin: 1, golden: 1 }, 1200, 20);
  const m = mergeProfiles(phone, laptop);
  assert.deepEqual(m.wallet.owned.sort(), ['berry', 'mint', 'sprout']);
  assert.deepEqual(m.album, { bee: 1, coin: 3, golden: 1 });
  assert.equal(m.hi, 1200);
});

test('coins and the worn skin come from the newer copy', () => {
  const old = P(500, ['berry'], 'berry', {}, 0, 1);
  const spent = P(100, ['berry', 'twinkle'], 'twinkle', {}, 0, 2);
  assert.deepEqual(mergeProfiles(old, spent).wallet, { coins: 100, owned: ['berry', 'twinkle'], skin: 'twinkle' });
  assert.deepEqual(mergeProfiles(spent, old).wallet, { coins: 100, owned: ['berry', 'twinkle'], skin: 'twinkle' });
});

test('junk is cleaned up', () => {
  assert.deepEqual(cleanProfile({ hi: 'x', album: { bee: -1, nope: 3 }, wallet: 'bad' }),
    { wallet: { coins: 0, owned: ['berry'], skin: 'berry' }, album: {}, hi: 0, at: 0 });
  assert.ok(sameProfile(null, {}));
});

test('progress is stored privately under the player id', async () => {
  const docs = new Map();
  const db = {
    doc: (path) => ({
      async get() { return { exists: docs.has(path), data: () => docs.get(path) }; },
      async set(d) { docs.set(path, d); },
    }),
  };
  assert.equal(profileStore({ kind: 'local' }), null);
  const store = profileStore({ kind: 'shared', db, myId: 'u7' });
  assert.equal(await store.load(), null);
  const p = P(3, ['berry'], 'berry', { bee: 2 }, 40, 5);
  await store.save(p);
  assert.ok(docs.has('data/users/u7/progress'));
  assert.deepEqual(await store.load(), cleanProfile(p));
});
