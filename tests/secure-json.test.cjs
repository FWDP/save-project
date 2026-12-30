const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load-typescript.cjs');

function fixture() {
  const disk = new Map();
  const keyStore = new Map();
  let rng = 0;
  global.window = {
    localStorage: {
      getItem: k => keyStore.get(k) ?? null,
      setItem: (k, v) => keyStore.set(k, v),
      removeItem: k => keyStore.delete(k),
    },
  };
  const storage = {
    getItem: async key => disk.get(key) ?? null,
    setItem: async (key, value) => { disk.set(key, value); },
  };
  const secure = load('src/lib/secure-json.ts', {
    '@react-native-async-storage/async-storage': storage,
    'react-native': { Platform: { OS: 'web' } },
    // Deterministic but varying bytes so the key is stable while each nonce differs.
    'expo-crypto': { getRandomBytes: n => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = (rng++ * 31 + 7) & 0xff; return a; } },
  });
  return { ...secure, disk, keyStore };
}

const snapshot = { transactions: [{ id: 'local-1', description: 'Lunch at Jollibee', amount: 250.5, merchant: 'Jollibee Ñ' }], budgets: [], categories: [], goals: [] };

test('financial snapshots round-trip through encrypted storage', async () => {
  const f = fixture();
  await f.writeSecureJSON('save-local-finances:v1:alice', snapshot);
  assert.deepEqual(await f.readSecureJSON('save-local-finances:v1:alice'), snapshot);
});

test('data is ciphertext at rest, not plaintext JSON', async () => {
  const f = fixture();
  await f.writeSecureJSON('save-local-finances:v1:alice', snapshot);
  const raw = f.disk.get('save-local-finances:v1:alice');
  assert.ok(raw.startsWith('enc:v1:'), 'stored value must carry the encryption prefix');
  assert.ok(!raw.includes('Jollibee'), 'merchant must not appear in plaintext');
  assert.ok(!raw.includes('Lunch at Jollibee'), 'description must not appear in plaintext');
  assert.ok(f.keyStore.has('save.finances.key'), 'a device key must be generated and stored');
});

test('legacy plaintext snapshots migrate losslessly and are re-encrypted on write', async () => {
  const f = fixture();
  f.disk.set('save-local-finances:v1:alice', JSON.stringify(snapshot));
  assert.deepEqual(await f.readSecureJSON('save-local-finances:v1:alice'), snapshot);
  await f.writeSecureJSON('save-local-finances:v1:alice', snapshot);
  assert.ok(f.disk.get('save-local-finances:v1:alice').startsWith('enc:v1:'));
  assert.deepEqual(await f.readSecureJSON('save-local-finances:v1:alice'), snapshot);
});

test('missing keys read as null and identical plaintext yields distinct ciphertext (unique nonce)', async () => {
  const f = fixture();
  assert.equal(await f.readSecureJSON('absent'), null);
  await f.writeSecureJSON('a', snapshot);
  await f.writeSecureJSON('b', snapshot);
  assert.notEqual(f.disk.get('a'), f.disk.get('b'));
  assert.deepEqual(await f.readSecureJSON('a'), await f.readSecureJSON('b'));
});

test('raw byte encryption round-trips for receipt files and uses a unique nonce', async () => {
  const f = fixture();
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x02, 0x03]);
  const sealed = await f.encryptBytes(jpeg);
  assert.notDeepEqual(sealed, jpeg, 'ciphertext must differ from plaintext');
  assert.deepEqual(await f.decryptBytes(sealed), jpeg, 'decryption must recover the exact bytes');
  const sealed2 = await f.encryptBytes(jpeg);
  assert.notDeepEqual(sealed, sealed2, 'each encryption must use a fresh nonce');
  assert.deepEqual(await f.decryptBytes(sealed2), jpeg);
});
