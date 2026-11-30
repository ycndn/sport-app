// Sürüm kontrolü ve güncelleme: verilere (localStorage) dokunmaz; yalnızca uygulama dosyalarının önbelleğini yeniler.
import { BUILD } from './version.js';
export { BUILD };
export async function latestBuild() {
  const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('Sürüm bilgisi alınamadı');
  return String((await r.json()).build || '');
}
export async function checkUpdate() {
  const latest = await latestBuild();
  return { current: BUILD, latest, available: !!latest && latest !== BUILD && BUILD !== 'dev' };
}
// Önbelleği temizler, service worker'ı günceller ve aynı ekrana (hash korunur) yeniden açılır.
export async function applyUpdate() {
  try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* yok */ }
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch { /* yok */ }
  location.reload();
}
