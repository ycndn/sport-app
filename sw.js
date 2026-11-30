// Çevrimdışı önbellek: uygulama kabuğu önce önbellekten, ağ varsa arka planda güncellenir.
const VERSION = 'spor-v0.14.0';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/app.js', 'src/version.js', 'src/update.js', 'src/engine/cloud.js', 'src/ui/dom.js', 'src/ui/fmt.js', 'src/ui/animator.js',
  'src/ui/views/home.js', 'src/ui/views/workout.js', 'src/ui/views/run.js', 'src/ui/views/library.js', 'src/ui/views/calendar.js',
  'src/ui/views/progress.js', 'src/ui/views/profile.js', 'src/ui/views/boxing.js', 'src/ui/views/mobility.js', 'src/ui/views/together.js', 'src/ui/views/program.js', 'src/data/benefits.js',
  'src/engine/skeleton.js', 'src/engine/store.js', 'src/engine/planner.js', 'src/engine/exercises.js', 'src/engine/progress.js',
  'src/engine/session.js', 'src/engine/timer.js', 'src/engine/dates.js', 'src/data/exercises.js', 'src/data/constants.js', 'src/data/boxing.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // sürüm bilgisi her zaman ağdan (önbelleğe alınmaz)
  if (url.pathname.endsWith('/version.json')) { e.respondWith(fetch(e.request.url, { cache: 'no-store' })); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    const net = fetch(url.href, { cache: 'no-cache' }).then((r) => { if (r.ok) caches.open(VERSION).then((c) => c.put(e.request, r.clone())); return r; }).catch(() => hit);
    return hit || net;
  }));
});
