// Kalıcı veri deposu. İki profil (YC, YHC) tamamen ayrı alt ağaçlarda tutulur.
// Varsayılan depolama localStorage; erişilemezse bellek içi depoya düşer (isPersistent() false döner).
// Profil dışa/içe aktarma, kayıt kimliği + updatedAt ile BİRLEŞTİRİR (üzerine yazmaz) → iki telefon arası aktarım.
import { PROFILE_IDS, PROFILE_DEFAULTS, EQUIPMENT } from '../data/constants.js';

export const SCHEMA = 1;
export const KEY = 'ycspor.v2';
// Test döneminin verileri (v1) kullanıcı isteğiyle tek seferlik silinir
export const LEGACY_KEYS = ['ycspor.v1'];
const APP = 'yc-yhc-spor';
const now = () => new Date().toISOString();

export function freshProfile(id) {
  const d = PROFILE_DEFAULTS[id];
  const equipment = {};
  for (const e of EQUIPMENT) equipment[e.id] = { has: e.id === 'bodyweight', ...(e.weights ? { weights: [] } : {}), ...(e.levels ? { levels: [] } : {}) };
  for (const [k, v] of Object.entries(d.equipment)) equipment[k] = { ...equipment[k], ...structuredClone(v) };
  return {
    id, name: d.name, setupDone: false, pin: null, metaUpdatedAt: '', // boş profil her yedekten 'eski' sayılır
    info: { age: null, height: null, weight: null, sex: null, experience: d.experience, limitations: [...d.limitations], goals: [...d.goals], days: [...d.days], courseDays: [...d.courseDays], dailyMinutes: d.dailyMinutes, sessionsPerDay: 1, sessionMinutes: d.dailyMinutes, weeklySessions: d.weeklySessions, performance: { pushups: null, pullups: null, plankSec: null, notes: '' }, medicalNote: '' },
    equipment,
    boxing: { currentLesson: id === 'YC' ? 13 : 0, consolidate: id === 'YC', course: null },
    sessions: [], checkins: {}, measurements: [], exState: {}, proposals: [], plans: {}, active: null,
  };
}
export function freshData() {
  return { schema: SCHEMA, app: APP, createdAt: now(), settings: { theme: 'auto', sound: true, vibrate: true, voice: true, owner: null, active: null, reminderTime: '19:00', lastBackupAt: null, gh: { repo: '', token: '', lastAt: null, lastError: null, hash: null, expires: null } }, profiles: Object.fromEntries(PROFILE_IDS.map((id) => [id, freshProfile(id)])) };
}

function validate(d) {
  if (!d || typeof d !== 'object' || d.app !== APP) throw new Error('Bu dosya bu uygulamaya ait değil.');
  if (typeof d.schema !== 'number') throw new Error('Şema sürümü eksik.');
  if (d.schema > SCHEMA) throw new Error('Veri daha yeni bir uygulama sürümünden geliyor.');
  if (!d.profiles) throw new Error('Profil verisi eksik.');
  for (const id of PROFILE_IDS) d.profiles[id] = repairProfile(id, d.profiles[id]);
  const fs = freshData().settings;
  d.settings = { ...fs, ...(d.settings || {}) };
  d.settings.gh = { ...fs.gh, ...(d.settings.gh || {}) };
  return d;
}
// Eksik alanları varsayılanla tamamlar; bozuk tipleri düzeltir (boş/hatalı veri senaryoları).
export function repairProfile(id, p) {
  const f = freshProfile(id);
  if (!p || typeof p !== 'object') return f;
  const out = { ...f, ...p, id };
  out.info = { ...f.info, ...(p.info || {}), performance: { ...f.info.performance, ...(p.info?.performance || {}) } };
  out.equipment = { ...f.equipment };
  for (const k of Object.keys(f.equipment)) out.equipment[k] = { ...f.equipment[k], ...(p.equipment?.[k] || {}) };
  out.boxing = { ...f.boxing, ...(p.boxing || {}) };
  for (const k of ['sessions', 'measurements', 'proposals']) out[k] = Array.isArray(p[k]) ? p[k].filter((r) => r && r.id) : [];
  for (const k of ['checkins', 'exState', 'plans']) out[k] = p[k] && typeof p[k] === 'object' && !Array.isArray(p[k]) ? p[k] : {};
  return out;
}

const newer = (a, b) => (b?.updatedAt || '') > (a?.updatedAt || '');
export function mergeProfile(local, inc) {
  const out = structuredClone(local);
  if ((inc.metaUpdatedAt || '') > (local.metaUpdatedAt || '')) {
    for (const k of ['name', 'setupDone', 'info', 'equipment', 'boxing', 'metaUpdatedAt']) out[k] = structuredClone(inc[k]);
  }
  for (const k of ['sessions', 'measurements', 'proposals']) {
    const map = new Map(out[k].map((r) => [r.id, r]));
    for (const r of inc[k] || []) if (!map.has(r.id) || newer(map.get(r.id), r)) map.set(r.id, structuredClone(r));
    out[k] = [...map.values()].sort((a, b) => (a.date || a.createdAt || '').localeCompare(b.date || b.createdAt || ''));
  }
  for (const k of ['checkins', 'exState', 'plans']) {
    for (const [key, v] of Object.entries(inc[k] || {})) if (!out[k][key] || newer(out[k][key], v)) out[k][key] = structuredClone(v);
  }
  return out;
}

export function memoryStorage() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }

export function createStore(storage) {
  let persistent = true, data, listeners = [];
  if (!storage) { try { storage = globalThis.localStorage; storage.setItem('__t', '1'); storage.removeItem('__t'); } catch { storage = memoryStorage(); persistent = false; } }
  try {
    for (const k of LEGACY_KEYS) storage.removeItem(k);
    if (typeof storage.length === 'number' && storage.key) for (let i = storage.length - 1; i >= 0; i--) { const k = storage.key(i); if (k && k.startsWith('ycspor.v1.')) storage.removeItem(k); }
  } catch { /* yok */ }
  const raw = (() => { try { return storage.getItem(KEY); } catch { persistent = false; return null; } })();
  if (!raw) data = freshData();
  else {
    try { data = validate(JSON.parse(raw)); } catch (e) {
      try { storage.setItem(KEY + '.bozuk.' + Date.now(), raw); } catch { /* yok */ }
      data = freshData(); data.recovered = String(e.message || e);
    }
  }
  function save() {
    try { storage.setItem(KEY, JSON.stringify(data)); } catch { persistent = false; }
    listeners.forEach((fn) => { try { fn(data); } catch { /* dinleyici hatası */ } });
  }
  const S = {
    get data() { return data; },
    isPersistent: () => persistent,
    onChange: (fn) => listeners.push(fn),
    profile: (id) => data.profiles[id],
    settings: () => data.settings,
    setSetting(k, v) { data.settings[k] = v; save(); },
    // fn profili yerinde değiştirir. meta:true → profil bilgisi (info/ekipman/boks) değişti.
    update(id, fn, { meta = false } = {}) {
      const p = data.profiles[id]; if (!p) throw new Error('Profil yok: ' + id);
      const r = fn(p); if (meta) p.metaUpdatedAt = now(); save(); return r;
    },
    touch: (rec) => { rec.updatedAt = now(); return rec; },
    exportProfile(id) { const p = structuredClone(data.profiles[id]); p.pin = null; p.active = null; return JSON.stringify({ app: APP, kind: 'profile', schema: SCHEMA, exportedAt: now(), profile: p }, null, 1); },
    exportAll() { const d = structuredClone(data); for (const p of Object.values(d.profiles)) p.pin = null; if (d.settings) d.settings.gh = { repo: d.settings.gh?.repo || '' }; return JSON.stringify({ ...d, kind: 'backup', exportedAt: now() }, null, 1); },
    importText(text) {
      let obj; try { obj = JSON.parse(text); } catch { throw new Error('Dosya okunamadı (geçerli JSON değil).'); }
      if (obj?.app !== APP) throw new Error('Bu dosya bu uygulamaya ait değil.');
      if (obj.schema > SCHEMA) throw new Error('Dosya daha yeni bir sürümden.');
      const incoming = obj.kind === 'profile' ? { [obj.profile?.id]: obj.profile } : validate(obj).profiles;
      const ids = [];
      for (const [id, p] of Object.entries(incoming)) {
        if (!PROFILE_IDS.includes(id)) throw new Error('Bilinmeyen profil: ' + id);
        data.profiles[id] = mergeProfile(data.profiles[id], repairProfile(id, p)); ids.push(id);
      }
      save(); return ids;
    },
    wipeAll() { data = freshData(); try { storage.removeItem(KEY); } catch { /* yok */ } listeners.forEach((fn) => { try { fn(data); } catch { /* */ } }); },
    resetProfile(id) { const pin = data.profiles[id].pin; data.profiles[id] = freshProfile(id); data.profiles[id].pin = pin; save(); },
    async setPin(id, pin) {
      if (!pin) { S.update(id, (p) => { p.pin = null; }); return; }
      const salt = Math.random().toString(36).slice(2, 10);
      const hash = await sha256(salt + ':' + pin);
      S.update(id, (p) => { p.pin = { salt, hash }; });
    },
    async checkPin(id, pin) { const p = data.profiles[id]; if (!p.pin) return true; return (await sha256(p.pin.salt + ':' + pin)) === p.pin.hash; },
  };
  return S;
}
async function sha256(s) {
  const b = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
