import test from 'node:test';
import assert from 'node:assert/strict';
import { ghTest, ghBackup, ghRestore, ghList } from '../src/engine/cloud.js';
import { mkStore } from './helpers.js';

function fakeGitHub({ isPrivate = true } = {}) {
  const files = new Map(); let commits = 0;
  globalThis.fetch = async (url, opt = {}) => {
    const u = new URL(url), auth = opt.headers?.Authorization;
    const res = (status, body, raw) => ({ ok: status < 300, status, json: async () => body, text: async () => raw ?? JSON.stringify(body) });
    if (auth !== 'Bearer good') return res(401, {});
    if (u.pathname === '/repos/me/yedek') return res(200, { full_name: 'me/yedek', private: isPrivate, permissions: { push: true } });
    if (u.pathname === '/repos/me/yedek/contents/') return res(200, [...files.keys()].map((name) => ({ name, type: 'file' })));
    const m = u.pathname.match(/^\/repos\/me\/yedek\/contents\/(.+)$/); if (!m) return res(404, {});
    const name = decodeURIComponent(m[1]);
    if ((opt.method || 'GET') === 'GET') { const f = files.get(name); if (!f) return res(404, {}); return res(200, { sha: f.sha }, f.text); }
    const body = JSON.parse(opt.body), cur = files.get(name);
    if (cur && body.sha !== cur.sha) return res(409, {});
    const bin = atob(body.content), text = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    files.set(name, { sha: 'sha' + ++commits, text }); return res(201, {});
  };
  return { files, commits: () => commits };
}

test('GitHub yedeği: gizli depo zorunlu, anahtar hatası anlaşılır', async () => {
  fakeGitHub({ isPrivate: false });
  await assert.rejects(ghTest({ repo: 'me/yedek', token: 'good' }), /herkese açık/);
  fakeGitHub();
  await assert.rejects(ghTest({ repo: 'me/yedek', token: 'kotu' }), /Anahtar geçersiz/);
  await assert.rejects(ghTest({ repo: 'gecersiz', token: 'good' }), /biçiminde/);
  assert.equal((await ghTest({ repo: 'me/yedek', token: 'good' })).private, true);
});
test('GitHub yedeği: yedekle (Türkçe karakter), üzerine yaz (sha), listele ve geri yükle; anahtar yedeğe girmez', async () => {
  const gh = fakeGitHub(), cfg = { repo: 'me/yedek', token: 'good' };
  const { store } = mkStore();
  store.setSetting('gh', { repo: 'me/yedek', token: 'good' });
  store.update('YHC', (p) => { p.measurements.push({ id: 'm1', date: '2026-11-30', weight: 70, not: 'şişlik ğüç' }); });
  await ghBackup(cfg, 'yedek-YHC.json', store.exportAll());
  store.update('YHC', (p) => { p.info.age = 50; }, { meta: true });
  await ghBackup(cfg, 'yedek-YHC.json', store.exportAll());
  assert.equal(gh.commits(), 2);
  assert.deepEqual(await ghList(cfg), ['yedek-YHC.json']);
  const text = await ghRestore(cfg, 'yedek-YHC.json');
  assert.ok(!text.includes('good'), 'anahtar yedekte yok');
  const fresh = mkStore().store; fresh.importText(text);
  assert.equal(fresh.profile('YHC').measurements[0].not, 'şişlik ğüç'); assert.equal(fresh.profile('YHC').info.age, 50);
});
test('anahtar bitiş tarihi GitHub başlığından okunur', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, headers: { get: (h) => (h === 'github-authentication-token-expiration' ? '2027-11-30 12:00:00 UTC' : null) }, json: async () => ({ full_name: 'me/y', private: true, permissions: { push: true } }) });
  assert.equal((await ghTest({ repo: 'me/y', token: 't' })).expires, '2027-11-30');
});
