import test from 'node:test';
import assert from 'node:assert/strict';
import { mkStore } from './helpers.js';
import { createStore, memoryStorage, KEY } from '../src/engine/store.js';

test('profil verileri birbirinden bağımsız', () => {
  const { store } = mkStore();
  store.update('YC', (p) => { p.measurements.push({ id: 'm1', date: '2026-11-01', weight: 80 }); p.info.age = 30; });
  assert.equal(store.profile('YHC').measurements.length, 0);
  assert.equal(store.profile('YHC').info.age, null);
  assert.notEqual(store.profile('YC').equipment, store.profile('YHC').equipment);
});
test('veri kalıcı: aynı depolamadan yeniden açılınca korunur', () => {
  const st = memoryStorage(); const a = createStore(st);
  a.update('YHC', (p) => { p.checkins['2026-11-30'] = { energy: 4 }; });
  const b = createStore(st);
  assert.equal(b.profile('YHC').checkins['2026-11-30'].energy, 4);
});
test('bozuk veri: yedeklenir, uygulama boş veriyle açılır', () => {
  const st = memoryStorage(); st.setItem(KEY, '{bozuk json');
  const s = createStore(st);
  assert.ok(s.data.recovered); assert.ok(s.profile('YC'));
});
test('eksik/hatalı alanlar onarılır', () => {
  const st = memoryStorage();
  st.setItem(KEY, JSON.stringify({ app: 'yc-yhc-spor', schema: 1, profiles: { YC: { sessions: 'x', info: { age: 22 } }, YHC: null } }));
  const s = createStore(st);
  assert.deepEqual(s.profile('YC').sessions, []); assert.equal(s.profile('YC').info.age, 22); assert.ok(Array.isArray(s.profile('YHC').info.days));
});
test('profil dışa/içe aktarma: kayıtlar birleşir, kaybolmaz; yeni olan kazanır; PIN aktarılmaz', async () => {
  const A = mkStore().store, B = mkStore().store;
  A.update('YHC', (p) => { p.sessions.push({ id: 's1', date: '2026-11-01', status: 'completed', entries: {}, updatedAt: '2026-11-01T10:00' }); }, { meta: true });
  await A.setPin('YHC', '1234');
  B.update('YHC', (p) => { p.sessions.push({ id: 's2', date: '2026-11-02', status: 'completed', entries: {}, updatedAt: '2026-11-02T10:00' }); });
  B.importText(A.exportProfile('YHC'));
  assert.deepEqual(B.profile('YHC').sessions.map((s) => s.id), ['s1', 's2']);
  assert.equal(B.profile('YHC').pin, null);
  // aynı kaydın daha yeni sürümü üzerine gelir
  A.update('YHC', (p) => { p.sessions[0].activeSec = 99; p.sessions[0].updatedAt = '2026-11-05T10:00'; });
  B.importText(A.exportProfile('YHC'));
  assert.equal(B.profile('YHC').sessions.find((s) => s.id === 's1').activeSec, 99);
  assert.equal(B.profile('YC').sessions.length, 0, 'diğer profile dokunulmaz');
  assert.throws(() => B.importText('{"app":"baska"}'), /ait değil/);
  assert.throws(() => B.importText('çöp'), /okunamadı/);
});
test('test dönemi verileri (v1) tek seferlik silinir; tümünü silme', () => {
  const st = memoryStorage(); st.setItem('ycspor.v1', '{"eski":1}');
  const s = createStore(st); assert.equal(st.getItem('ycspor.v1'), null);
  s.update('YC', (p) => { p.info.age = 30; }); s.wipeAll();
  assert.equal(s.profile('YC').info.age, null); assert.equal(createStore(st).profile('YC').info.age, null);
});
test('PIN özetlenmiş saklanır ve doğrulanır', async () => {
  const { store } = mkStore(); await store.setPin('YC', '4321');
  assert.ok(!JSON.stringify(store.data).includes('4321'));
  assert.equal(await store.checkPin('YC', '4321'), true); assert.equal(await store.checkPin('YC', '0000'), false);
  assert.ok(!store.exportAll().includes(store.profile('YC').pin.hash));
});
