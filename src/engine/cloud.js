// GitHub yedeği: kullanıcının GİZLİ deposuna (ör. ycndn/spor-yedek) tek dosya olarak yazar; Git geçmişi eski sürümleri saklar.
// Anahtar (fine-grained token) yalnızca bu cihazda tutulur, yedek dosyalarına girmez. Herkese açık depoya yazmayı reddeder.
const API = 'https://api.github.com';
const enc = (s) => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(x); };

function headers(token, raw) { return { Authorization: `Bearer ${token}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }; }
async function fail(r, what) {
  const m = { 401: 'Anahtar geçersiz veya süresi dolmuş', 403: 'Anahtarın bu depoya yazma izni yok (Contents: Read and write gerekli)', 404: 'Depo bulunamadı ya da anahtar bu depoya erişemiyor' }[r.status];
  throw new Error(`${what}: ${m || 'GitHub hatası ' + r.status}`);
}
export const validRepo = (repo) => /^[\w.-]+\/[\w.-]+$/.test(repo || '');

// Bağlantı testi: depo erişilebilir, GİZLİ ve yazılabilir olmalı
export async function ghTest({ repo, token }) {
  if (!validRepo(repo)) throw new Error('Depo adı "kullanıcı/depo" biçiminde olmalı');
  if (!token) throw new Error('Anahtar (token) gerekli');
  const r = await fetch(`${API}/repos/${repo}`, { headers: headers(token), cache: 'no-store' });
  if (!r.ok) await fail(r, 'Bağlantı');
  const j = await r.json();
  if (!j.private) throw new Error('Bu depo herkese açık. Sağlık verileri için GİZLİ (private) bir depo kullan.');
  if (j.permissions && !j.permissions.push) throw new Error('Anahtarın bu depoya yazma izni yok');
  // GitHub, fine-grained anahtarların bitiş tarihini başlıkta bildirir (tarayıcı izin verirse okunur)
  const exp = r.headers?.get?.('github-authentication-token-expiration');
  const d = exp ? new Date(exp.replace(' UTC', 'Z').replace(' ', 'T')) : null;
  return { name: j.full_name, private: true, expires: d && !isNaN(d) ? d.toISOString().slice(0, 10) : null };
}

export async function ghBackup({ repo, token }, path, text) {
  const url = `${API}/repos/${repo}/contents/${encodeURIComponent(path)}`;
  const g = await fetch(url, { headers: headers(token), cache: 'no-store' });
  let sha;
  if (g.ok) sha = (await g.json()).sha; else if (g.status !== 404) await fail(g, 'Yedek');
  const r = await fetch(url, { method: 'PUT', headers: { ...headers(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ message: `Spor yedeği ${new Date().toISOString().slice(0, 16)}`, content: enc(text), ...(sha ? { sha } : {}) }) });
  if (!r.ok) await fail(r, 'Yedek');
  return true;
}

export async function ghList({ repo, token }) {
  const r = await fetch(`${API}/repos/${repo}/contents/`, { headers: headers(token), cache: 'no-store' });
  if (r.status === 404) return [];
  if (!r.ok) await fail(r, 'Liste');
  return (await r.json()).filter((f) => f.type === 'file' && /^yedek-.*\.json$/.test(f.name)).map((f) => f.name);
}
export async function ghRestore({ repo, token }, path) {
  const r = await fetch(`${API}/repos/${repo}/contents/${encodeURIComponent(path)}`, { headers: headers(token, true), cache: 'no-store' });
  if (!r.ok) await fail(r, 'Geri yükleme');
  return await r.text();
}
