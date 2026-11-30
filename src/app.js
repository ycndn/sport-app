// Uygulama kabuğu: durum, yönlendirme, profil seçimi/kilit, ortak eylemler (plan, check-in).
import { createStore } from './engine/store.js';
import { planDay, PLAN_V, partKey } from './engine/planner.js';
import * as Program from './ui/views/program.js';
import { checkUpdate } from './update.js';
import { ghBackup, ghTest, ghList, ghRestore } from './engine/cloud.js';
import { pickFile, saveFile } from './ui/dom.js';
import { dayKey, weekday } from './engine/dates.js';
import { esc, modal, toast, icon, $ } from './ui/dom.js';
import { REGIONS, RED_FLAGS, DURATIONS } from './data/constants.js';
import * as Home from './ui/views/home.js';
import * as Workout from './ui/views/workout.js';
import * as Run from './ui/views/run.js';
import * as Library from './ui/views/library.js';
import * as Calendar from './ui/views/calendar.js';
import * as Progress from './ui/views/progress.js';
import * as Profile from './ui/views/profile.js';
import * as Boxing from './ui/views/boxing.js';
import * as Mobility from './ui/views/mobility.js';
import * as Together from './ui/views/together.js';

const store = createStore();
const unlocked = new Set();
let cleanup = null;

export const app = {
  store, unlocked,
  today: () => dayKey(),
  get pid() { return store.settings().active; },
  get p() { return store.profile(app.pid); },
  update(fn, opts) { return store.update(app.pid, fn, opts); },
  go(h) { if (location.hash === h) render(); else location.hash = h; },
  render: () => render(),
  toast,
  get parts() { return Math.min(3, Math.max(1, app.p.info.sessionsPerDay || 1)); },
  get sessionMinutes() { const I = app.p.info; return I.sessionMinutes || Math.max(5, Math.round((I.dailyMinutes || 20) / app.parts)); },
  plan(date = app.today(), part = 1) {
    const pl = app.p.plans[partKey(date, part)] || null;
    if (pl && (pl.v !== PLAN_V || (pl.parts || 1) !== app.parts) && !pl.edited && !pl.status && date >= app.today() && !app.p.active) return app.ensurePlan(date, { part, force: true });
    return pl;
  },
  savePlan(plan) { app.update((p) => { plan.updatedAt = new Date().toISOString(); p.plans[partKey(plan.date, plan.part || 1)] = plan; }); return plan; },
  // Plan yoksa (veya check-in sonrası düzenlenmemişse) varsayılan süreyle üretir
  ensurePlan(date = app.today(), { minutes, force = false, part = 1 } = {}) {
    const cur = app.p.plans[partKey(date, part)] || null, parts = app.parts;
    if (cur && !force && ((cur.v === PLAN_V && (cur.parts || 1) === parts) || cur.edited || cur.status)) return cur;
    const p = app.p;
    const m = minutes || (cur && (cur.parts || 1) === parts ? cur.minutes : null) || (p.checkins[date]?.minutes || app.sessionMinutes);
    return app.savePlan(planDay(p, { date, minutes: m, checkin: p.checkins[date] || null, part, parts }));
  },
  // Günün tüm seansları (parçaları)
  dayPlans(date = app.today()) { return Array.from({ length: app.parts }, (_, i) => app.plan(date, i + 1) || (date >= app.today() ? app.ensurePlan(date, { part: i + 1 }) : null)).filter(Boolean); },
  isTrainingDay(date = app.today()) { const p = app.p; return (p.info.days || []).includes(weekday(date)); },
  isCourseDay(date = app.today()) { const p = app.p; return p.id === 'YC' && (p.info.courseDays || []).includes(weekday(date)); },
  checkin: openCheckin,
};

// ---- Günlük durum kontrolü ----
function openCheckin({ then } = {}) {
  const p = app.p, d = app.today(), c = p.checkins[d] || {};
  const regions = [...new Set([...(p.info.limitations || []), ...Object.keys(c.pain || {}), 'boyun', 'omuz', 'bel', 'diz'])];
  const minutes = c.minutes || app.sessionMinutes;
  const scale = (name, val, lo, hi, labels) => `<div class="chips" data-scale="${name}">${Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((v) => `<button type="button" class="chip ${v === val ? 'on' : ''}" data-act="sc" data-name="${name}" data-v="${v}">${labels ? labels[v - lo] : v}</button>`).join('')}</div>`;
  const st = { energy: c.energy ?? 3, fatigue: c.fatigue ?? 2, soreness: c.soreness ?? 0, minutes };
  const m = modal(`<h2>Bugün nasılsın?</h2><p class="muted small">Plan bu yanıtlara göre ayarlanır. Teşhis değildir.</p>
    <label class="f">Bugün ${app.parts > 1 ? 'seans başına ' : ''}ayırabileceğin süre (dk)</label>${scaleMinutes(minutes)}
    <label class="f">Enerji</label>${scale('energy', st.energy, 1, 5, ['Çok düşük', 'Düşük', 'Normal', 'İyi', 'Çok iyi'])}
    <label class="f">Yorgunluk</label>${scale('fatigue', st.fatigue, 1, 5, ['Yok', 'Az', 'Orta', 'Yüksek', 'Çok yüksek'])}
    <label class="f">Kas hassasiyeti</label>${scale('soreness', st.soreness, 0, 3, ['Yok', 'Hafif', 'Orta', 'Belirgin'])}
    <label class="f">Ağrı (0 = yok, 10 = en şiddetli)</label>
    <div class="stack">${regions.map((r) => `<div class="row"><span class="grow">${REGIONS[r]}</span><input type="range" min="0" max="10" value="${c.pain?.[r] ?? 0}" data-pain="${r}" style="max-width:55%" aria-label="${REGIONS[r]} ağrısı"><b class="num" style="width:24px;text-align:right" data-pv="${r}">${c.pain?.[r] ?? 0}</b></div>`).join('')}</div>
    <label class="f">Bu belirtilerden biri var mı?</label>
    <div class="stack">${RED_FLAGS.map((f) => `<label class="row small"><input type="checkbox" data-flag="${f.id}" ${c.redFlags?.includes(f.id) ? 'checked' : ''}> ${f.label}</label>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn grow" data-act="close">Vazgeç</button><button class="btn primary grow" data-act="save">Kaydet</button></div>`,
  (act, b, sheet) => {
    if (act === 'sc') { st[b.dataset.name] = +b.dataset.v; sheet.querySelectorAll(`[data-name="${b.dataset.name}"]`).forEach((x) => x.classList.toggle('on', x === b)); return; }
    if (act === 'min') { st.minutes = +b.dataset.v; sheet.querySelectorAll('[data-act="min"]').forEach((x) => x.classList.toggle('on', x === b)); const cu = sheet.querySelector('[data-custom]'); if (cu) cu.value = ''; return; }
    if (act === 'save') {
      const cu = +sheet.querySelector('[data-custom]').value; if (cu >= 3 && cu <= 180) st.minutes = cu;
      const pain = {}; sheet.querySelectorAll('[data-pain]').forEach((i) => { if (+i.value > 0) pain[i.dataset.pain] = +i.value; });
      const redFlags = [...sheet.querySelectorAll('[data-flag]:checked')].map((i) => i.dataset.flag);
      app.update((pp) => { pp.checkins[d] = { energy: st.energy, fatigue: st.fatigue, soreness: st.soreness, pain, redFlags, minutes: st.minutes, updatedAt: new Date().toISOString() }; });
      app.update((pp) => { pp.checkins[d].minutes = st.minutes; });
      let plan; for (let k = 1; k <= app.parts; k++) { const cur = app.p.plans[partKey(d, k)]; const pl = app.ensurePlan(d, { part: k, minutes: st.minutes, force: !cur?.status && (!cur?.edited || cur.minutes !== st.minutes) }); if (k === 1) plan = pl; }
      if (plan.mode === 'stop') toast('Bugün antrenman önerilmiyor — ayrıntı ana sayfada.'); else toast('Plan güncellendi');
      then ? then(plan) : render();
      return true;
    }
  });
  m.el.addEventListener('input', (e) => { const r = e.target.dataset.pain; if (r) m.el.querySelector(`[data-pv="${r}"]`).textContent = e.target.value; });
}
function scaleMinutes(cur) {
  return `<div class="chips">${DURATIONS.map((v) => `<button type="button" class="chip ${v === cur ? 'on' : ''}" data-act="min" data-v="${v}">${v}</button>`).join('')}<input type="number" inputmode="numeric" min="3" max="180" placeholder="Özel" data-custom style="width:90px;min-height:38px" value="${DURATIONS.includes(cur) ? '' : cur}" aria-label="Özel süre (dk)"></div>`;
}

// ---- Kabuk ----
const NAV = [['#/', 'Ana Sayfa', 'home'], ['#/antrenman', 'Antrenman', 'dumbbell'], ['#/hareketler', 'Hareketler', 'run'], ['#/takvim', 'Takvim', 'calendar'], ['#/gelisim', 'Gelişim', 'chart'], ['#/profil', 'Profil', 'user']];
const ROUTES = {
  '': Home, program: Program, antrenman: Workout, run: Run, hareketler: Library, hareket: Library, takvim: Calendar, gelisim: Progress, profil: Profile, kurulum: Profile, boks: Boxing, mobilite: Mobility, birlikte: Together,
};
const TITLES = { '': 'Ana Sayfa', program: 'Program', antrenman: 'Antrenman', hareketler: 'Hareketler', hareket: 'Hareket', takvim: 'Takvim', gelisim: 'Gelişim', profil: 'Profil', kurulum: 'Başlangıç değerlendirmesi', boks: 'Boks Akademisi', mobilite: 'Mobilite ve Pilates', birlikte: 'Birlikte Spor' };

function applyTheme() {
  const s = store.settings(), r = document.documentElement;
  if (s.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = s.theme;
  if (app.pid) r.dataset.profile = app.pid;
  $('meta[name=theme-color]').content = app.pid === 'YHC' ? '#0e9f8e' : '#f0532d';
}

function welcome(main) {
  document.body.classList.add('focus');
  main.innerHTML = `<div class="lock"><h1>YC &amp; YHC Spor</h1><p class="muted">Bu telefon kimin? Her telefon kendi sahibinin profiliyle açılır; diğer profile geçiş her zaman mümkün.</p>
    <div class="grid2" style="width:100%;max-width:360px"><button class="btn big primary" data-who="YC">YC</button><button class="btn big" data-who="YHC" style="background:#0e9f8e;color:#fff;border-color:#0e9f8e">YHC</button></div>
    <div class="card" style="width:100%;max-width:360px;text-align:left"><b>Daha önce kullandın mı?</b><p class="muted small">Veriler silindiyse yedekten geri yükleyebilirsin.</p>
      <div class="stack"><button class="btn" data-rs="gh">GitHub yedeğinden geri yükle</button><button class="btn" data-rs="file">Yedek dosyasından geri yükle</button></div></div>
    <p class="muted small">Sağlık verilerin bu cihazda ve yalnızca senin seçtiğin yedek yerinde saklanır.</p></div>`;
  main.onclick = async (e) => {
    const rs = e.target.closest('[data-rs]')?.dataset.rs;
    if (rs === 'file') { const t = await pickFile(); if (t) restoreFrom(t); return; }
    if (rs === 'gh') return ghRestoreDialog();
    const w = e.target.closest('[data-who]')?.dataset.who; if (!w) return; store.setSetting('owner', w); store.setSetting('active', w); unlocked.add(w); location.hash = store.profile(w).setupDone ? '#/' : '#/kurulum'; render(); };
}
function lockScreen(main, pid) {
  document.body.classList.add('focus');
  main.innerHTML = `<form class="lock" id="pinf"><h2>${esc(store.profile(pid).name)} profili kilitli</h2><input class="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="PIN" autofocus>
    <button class="btn primary">Aç</button>${Object.keys(store.data.profiles).filter((x) => x !== pid).map((x) => `<button type="button" class="btn ghost" data-sw="${x}">${esc(store.profile(x).name)} profiline geç</button>`).join('')}</form>`;
  main.onclick = (e) => { const sw = e.target.closest('[data-sw]')?.dataset.sw; if (sw) { store.setSetting('active', sw); render(); } };
  $('#pinf').onsubmit = async (e) => { e.preventDefault(); if (await store.checkPin(pid, e.target.querySelector('input').value)) { unlocked.add(pid); render(); } else toast('PIN yanlış'); };
}
function switchProfile() {
  const ids = Object.keys(store.data.profiles);
  modal(`<h2>Profil seç</h2><div class="stack" style="margin-top:12px">${ids.map((id) => `<button class="btn big ${id === app.pid ? 'primary' : ''}" data-act="sw" data-id="${id}">${esc(store.profile(id).name)}${store.settings().owner === id ? ' <span class="small">(bu telefon)</span>' : ''}${store.profile(id).pin ? ' 🔒' : ''}</button>`).join('')}</div>`,
    (act, b) => { if (act === 'sw') { store.setSetting('active', b.dataset.id); location.hash = '#/'; render(); return true; } });
}

function render() {
  cleanup?.(); cleanup = null;
  const main = $('#main'), top = $('#top'), nav = $('#nav');
  main.onclick = null; main.oninput = null; main.onchange = null; main.onsubmit = null;
  document.body.classList.remove('focus');
  applyTheme();
  if (!store.settings().owner || !app.pid) return welcome(main);
  const pid = app.pid;
  if (store.profile(pid).pin && !unlocked.has(pid)) return lockScreen(main, pid);
  const [route, ...params] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (!store.profile(pid).setupDone && route !== 'kurulum') { location.replace('#/kurulum'); return render(); }
  const view = ROUTES[route] || Home;
  top.innerHTML = `<div class="title">${esc(TITLES[route] ?? '')}</div><button class="chip-btn" id="swBtn" aria-label="Profil değiştir"><span class="dot"></span>${esc(app.p.name)}</button><button class="icon-btn" id="thBtn" aria-label="Tema değiştir">◐</button>`;
  $('#swBtn').onclick = switchProfile;
  $('#thBtn').onclick = () => { const order = ['auto', 'light', 'dark'], s = store.settings(); store.setSetting('theme', order[(order.indexOf(s.theme) + 1) % 3]); applyTheme(); toast('Tema: ' + { auto: 'sistem', light: 'açık', dark: 'koyu' }[store.settings().theme]); };
  const base = '#/' + (route === 'hareket' ? 'hareketler' : route === 'program' ? 'takvim' : ['boks', 'mobilite', 'birlikte', 'run'].includes(route) ? 'antrenman' : route === 'kurulum' ? 'profil' : route);
  nav.innerHTML = NAV.map(([h, l, i]) => `<a href="${h}" class="${h === base || (h === '#/' && base === '#/') ? 'on' : ''}">${icon(i)}<span>${l}</span></a>`).join('');
  try {
    cleanup = view.render(app, main, params, route) || null;
  } catch (err) {
    console.error(err);
    main.innerHTML = `<div class="card"><h2>Bir hata oluştu</h2><p class="muted small">${esc(err.message)}</p><a class="btn" href="#/">Ana sayfaya dön</a></div>`;
  }
  if (!store.isPersistent()) main.insertAdjacentHTML('afterbegin', `<div class="note warn small">Tarayıcı depolamasına erişilemiyor (gizli pencere olabilir). Veriler kapatınca kaybolur.</div>`);
  if (store.data.recovered) main.insertAdjacentHTML('afterbegin', `<div class="note bad small">Kayıtlı veri okunamadı ve yedeklenip sıfırlandı: ${esc(store.data.recovered)}</div>`);
}

// ---- Yedekleme ----
function restoreFrom(text) {
  try {
    const ids = store.importText(text); let owner = null;
    try { owner = JSON.parse(text).settings?.owner || null; } catch { /* yok */ }
    if (owner && !store.settings().owner) { store.setSetting('owner', owner); store.setSetting('active', owner); }
    toast('Geri yüklendi: ' + ids.join(', ')); location.hash = '#/'; render(); return true;
  } catch (err) { toast(err.message, 4000); return false; }
}
export function ghRestoreDialog() {
  const gh = store.settings().gh;
  modal(`<h2>GitHub yedeğinden geri yükle</h2><label class="f">Gizli yedek deposu</label><input type="text" id="ghr" value="${esc(gh.repo || 'ycndn/spor-yedek')}" autocapitalize="off">
    <label class="f">Anahtar (token)</label><input type="password" id="ght" value="${esc(gh.token || '')}" autocomplete="off">
    <div id="ghl" class="stack" style="margin-top:10px"></div><div class="row" style="margin-top:12px"><button class="btn grow" data-act="close">Vazgeç</button><button class="btn primary grow" data-act="list">Yedekleri bul</button></div>`,
  async (act, b, sh) => {
    const cfg = { repo: sh.querySelector('#ghr').value.trim(), token: sh.querySelector('#ght').value.trim() };
    try {
      if (act === 'list') {
        await ghTest(cfg); const files = await ghList(cfg);
        sh.querySelector('#ghl').innerHTML = files.length ? files.map((f) => `<button class="btn" data-act="pick" data-f="${esc(f)}">${esc(f)}</button>`).join('') : '<p class="muted small">Bu depoda yedek bulunamadı.</p>';
      }
      if (act === 'pick') {
        const text = await ghRestore(cfg, b.dataset.f);
        store.setSetting('gh', { ...store.settings().gh, ...cfg, lastError: null, expires: store.settings().gh.expires || DEFAULT_TOKEN_EXPIRY });
        return restoreFrom(text);
      }
    } catch (err) { toast(err.message, 4500); }
  });
}
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
let bkTimer = null, bkBusy = false;
app.backup = async (force = false) => {
  const s = store.settings(), gh = s.gh;
  if (!gh?.token || !gh.repo || bkBusy || !s.owner) return null;
  if (!navigator.onLine) return null;
  const wait = 15 * 60 * 1000 - (Date.now() - Date.parse(gh.lastAt || 0));
  if (!force && wait > 0) { clearTimeout(bkTimer); bkTimer = setTimeout(() => app.backup(), wait + 1000); return null; }
  const text = store.exportAll(), h = hash(JSON.stringify(store.data.profiles));
  if (!force && h === gh.hash) return null;
  bkBusy = true;
  try { await ghBackup(gh, `yedek-${s.owner}.json`, text); store.setSetting('gh', { ...store.settings().gh, lastAt: new Date().toISOString(), lastError: null, hash: h }); return true; }
  catch (err) { store.setSetting('gh', { ...store.settings().gh, lastError: err.message }); return false; }
  finally { bkBusy = false; }
};
app.ghTest = ghTest; app.ghRestoreDialog = ghRestoreDialog;
export const DEFAULT_TOKEN_EXPIRY = '2027-11-30';
// Anahtarı test eder ve kaydeder; bitiş tarihi GitHub'dan okunamazsa verilen/varsayılan tarih kullanılır
app.ghConnect = async (token, expires) => {
  const cfg = { repo: store.settings().gh.repo || 'ycndn/spor-yedek', token };
  const r = await ghTest(cfg);
  store.setSetting('gh', { ...store.settings().gh, ...cfg, lastError: null, hash: null, expires: r.expires || expires || DEFAULT_TOKEN_EXPIRY });
  return app.backup(true);
};
app.tokenDaysLeft = () => { const e = store.settings().gh?.expires; return e ? Math.ceil((Date.parse(e + 'T23:59:59') - Date.now()) / 86400000) : null; };
app.backupFile = async () => { const r = await saveFile(`spor-yedek-${app.today()}.json`, store.exportAll()); if (r !== 'cancel') store.setSetting('lastBackupAt', new Date().toISOString()); return r; };
let lastProfilesHash = null;
store.onChange(() => {
  if (!store.settings().gh?.token) return;
  const h = hash(JSON.stringify(store.data.profiles)); if (h === lastProfilesHash) return; lastProfilesHash = h;
  clearTimeout(bkTimer); bkTimer = setTimeout(() => app.backup(), 60 * 1000);
});
setTimeout(() => app.backup(), 5000);
window.addEventListener('online', () => app.backup());
// Tarayıcıdan kalıcı depolama iste (otomatik temizlemeye karşı)
app.persisted = null;
navigator.storage?.persist?.().then((v) => { app.persisted = v; }).catch(() => {});

window.addEventListener('hashchange', render);
store.onChange(() => applyTheme());
if (store.settings().owner && !store.profile(store.settings().owner).pin) unlocked.add(store.settings().owner);
render();
// Açılışta sessizce yeni sürüm kontrolü; varsa ana sayfada uyarı gösterilir
checkUpdate().then((u) => { app.update_ = u; if (u.available && (location.hash === '' || location.hash === '#/')) render(); }).catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
