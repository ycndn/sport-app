// WorkoutPlanner: deterministik (rastgelelik yok), API gerektirmez. Aynı girdi → aynı plan.
// Isınma + ana bölüm + soğuma + set arası dinlenme + geçişler seçilen toplam süreye dahildir.
import { EXERCISE_BY_ID, resolve, check, baseDose, itemSeconds, painThreshold } from './exercises.js';
import { addDays, weekday, diffDays, uid } from './dates.js';
import { RED_FLAGS } from '../data/constants.js';
import { FUNDAMENTALS } from '../data/boxing.js';

const PRIORITY = {
  YC: {
    boxing: ['one-two', 'jab', 'cross', 'footwork', 'uppercut', 'slip', 'headball', 'roll', 'guard'],
    push: ['pushup', 'knee-pushup', 'wall-pushup'], pull: ['pullup', 'negative-pullup', 'db-row', 'band-row'],
    legs: ['squat', 'glute-bridge'], core: ['plank', 'dead-bug', 'bird-dog'], conditioning: ['shadow'], grip: ['grip'], mobility: ['cat-cow', 'bird-dog'],
  },
  YHC: {
    daily: ['walk-break', 'neck-isometric', 'supine-head-lift'],
    posture: ['face-pull', 'supine-head-lift', 'band-w-pull', 'scap-squeeze', 'prone-y', 'band-pull-apart', 'band-row', 'prone-raise', 'wall-slide', 'chin-tuck'],
    release: ['chair-thoracic-ext', 'levator-stretch', 'doorway-stretch', 'open-book', 'seated-cat-cow', 'neck-rotation', 'upper-trap-stretch', 'pelvic-tilt', 'ball-release', 'neck-flexion-stretch'],
    knee: ['straight-leg-raise', 'quad-sets', 'seated-march', 'heel-slides', 'short-arc-quad', 'ankle-circles', 'seated-knee-ext', 'standing-ham-curl', 'wall-sit', 'ankle-pumps', 'seated-ankle-pumps'],
    pull: ['dead-hang', 'band-row', 'db-row', 'negative-pullup'],
    push: ['band-chest-press', 'wall-pushup', 'knee-pushup', 'lateral-raise'], arms: ['biceps-curl', 'band-triceps', 'hammer-curl', 'band-curl'],
    legs: ['half-squat', 'side-lying-leg-raise', 'glute-bridge', 'clamshell', 'good-morning', 'side-leg-raise', 'step-up', 'hip-extension', 'calf-raise'],
    core: ['dead-bug', 'plank', 'bird-dog', 'pilates-ball-squeeze'],
    balance: ['single-leg', 'calf-raise'], mobility: ['cat-cow', 'neck-tilt'], grip: ['grip'],
  },
};
const GROUPS = {
  YC: ['boxing', 'push', 'pull', 'legs', 'core', 'conditioning', 'grip'],
  YHC: ['daily', 'knee', 'posture', 'legs', 'release', 'arms', 'pull', 'push', 'core', 'balance', 'mobility', 'grip'],
};
const WARMUP = { YC: ['marching', 'cat-cow', 'guard'], YHC: ['marching', 'neck-rotation', 'cat-cow', 'seated-ankle-pumps', 'chin-tuck', 'neck-tilt', 'pelvic-tilt', 'ankle-pumps'] };
const COOLDOWN = { YC: ['child-pose', 'breathing'], YHC: ['upper-trap-stretch', 'legs-up', 'neck-flexion-stretch', 'knee-to-chest', 'levator-stretch', 'child-pose', 'chair-thoracic-ext', 'neck-tilt'] };
// Günde birden çok seans: seans başına odak grupları (kullanıcı Profil/Antrenman'dan 1–3 seçer)
export const PARTS = {
  YHC: { 2: [{ name: 'Sabah', groups: ['daily', 'posture', 'pull', 'legs', 'push', 'arms', 'core'] }, { name: 'Akşam', groups: ['daily', 'release', 'knee', 'posture', 'balance'] }],
    3: [{ name: 'Sabah', groups: ['daily', 'release', 'knee', 'posture', 'mobility'] }, { name: 'Öğle', groups: ['daily', 'posture', 'pull', 'legs', 'push', 'arms', 'core', 'balance'] }, { name: 'Akşam', groups: ['daily', 'release', 'knee', 'posture', 'core'] }] },
  YC: { 2: [{ name: 'Sabah', groups: ['boxing', 'conditioning'] }, { name: 'Akşam', groups: ['push', 'pull', 'legs', 'core', 'grip'] }],
    3: [{ name: 'Sabah', groups: ['boxing'] }, { name: 'Öğle', groups: ['push', 'pull', 'legs', 'grip'] }, { name: 'Akşam', groups: ['core', 'conditioning', 'mobility'] }] },
};
export const partKey = (date, part = 1) => (part > 1 ? `${date}|${part}` : date);
const GROUP_NAMES = { boxing: 'boks tekniği', push: 'itiş', pull: 'çekiş', legs: 'bacak/kalça', core: 'core', conditioning: 'kondisyon', grip: 'kavrama', mobility: 'mobilite', posture: 'duruş', balance: 'denge', arms: 'kol', daily: 'günlük sabit (yürüyüş, boyun)', release: 'kulunç/boyun gevşetme', knee: 'diz ve dolaşım' };

export const PLAN_V = 8; // planlama kuralları değişince artar → düzenlenmemiş kayıtlı planlar yeniden üretilir
export function phaseBudget(totalSec, pid) {
  const warm = Math.min(420, Math.max(45, Math.round(totalSec * 0.15)));
  const cool = Math.min(pid === 'YHC' ? 420 : 300, Math.max(40, Math.round(totalSec * (pid === 'YHC' ? 0.15 : 0.12))));
  return { warm, cool, main: Math.max(0, totalSec - warm - cool) };
}

// Günün durumu: güvenlik, check-in ve boks kursu takvimine göre mod.
export function assessDay(profile, date, checkin) {
  const reasons = [], info = profile.info;
  const flags = (checkin?.redFlags || []).filter((f) => RED_FLAGS.some((r) => r.id === f));
  if (flags.length) return { mode: 'stop', reasons: ['Bildirdiğin belirti(ler) nedeniyle bugün antrenman önerilmiyor. Lütfen bir hekim veya fizyoterapiste danış.'], flags };
  const pain = checkin?.pain || {}, maxPain = Math.max(0, ...Object.values(pain).map(Number));
  let mode = 'normal', maxIntensity = profile.id === 'YHC' ? 2 : 3, factor = 1;
  if (maxPain >= 9) return { mode: 'rest', maxIntensity: 1, factor: 0.5, pain, reasons: [`Ağrı ${maxPain}/10: bugün yalnızca kısa ve nazik gevşeme öneriliyor. Ağrı bu düzeyde sürerse sağlık profesyoneline danış.`] };
  const light = [];
  if (checkin) {
    if (checkin.energy <= 2) light.push('enerji düşük');
    if (checkin.fatigue >= 4) light.push('yorgunluk yüksek');
    if (checkin.soreness >= 2) light.push('kas hassasiyeti var');
    if (maxPain >= (profile.id === 'YHC' ? 7 : painThreshold(profile.id))) light.push(`ağrı ${maxPain}/10`);
  }
  if (light.length) { mode = 'light'; maxIntensity = 1; factor = 0.7; reasons.push('Hafif antrenman: ' + light.join(', ') + '. Hacim azaltıldı, yoğun hareketler çıkarıldı.'); }
  const sore = Object.keys(pain).filter((r) => pain[r] >= painThreshold(profile.id));
  if (sore.length) reasons.push(`Ağrılı bölge korunuyor (${sore.join(', ')}): bu bölgeyi yükleyen hareketler çıkarıldı, diğer bölgeler çalışmaya devam ediyor.`);
  if (profile.id === 'YC') {
    const wd = weekday(date), cd = info.courseDays || [];
    if (cd.includes(wd)) { mode = mode === 'light' ? 'light' : 'course'; maxIntensity = 1; reasons.push('Bugün boks kursu var: evde yalnızca hafif mobilite ve core; asıl yük kursta.'); }
    else if (cd.includes((wd + 6) % 7)) { maxIntensity = Math.min(maxIntensity, 2); reasons.push('Dün kurs vardı: toparlanma için yüksek yoğunluklu kondisyon çıkarıldı.'); }
    else if (cd.includes((wd + 1) % 7)) { maxIntensity = Math.min(maxIntensity, 2); reasons.push('Yarın kurs var: kursa dinç gitmen için orta yoğunluk.'); }
  }
  return { mode, maxIntensity, factor, pain, reasons };
}

function recentFocusLoad(profile, date, days = 7) {
  const load = {};
  for (const s of profile.sessions || []) {
    if (!s.date || diffDays(s.date, date) < 1 || diffDays(s.date, date) > days) continue;
    for (const e of Object.values(s.entries || {})) {
      const ex = EXERCISE_BY_ID[e.exId]; if (!ex) continue;
      const done = (e.sets || []).filter((x) => x.done).length;
      load[ex.focus] = (load[ex.focus] || 0) + done;
    }
  }
  return load;
}
const dayNum = (date) => Math.round(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / 86400000);
// Kaçıncı antrenman günü (çeşitlilik için A/B dönüşümü): uygun günlere göre sayılır, takvimden bağımsız tutarlıdır.
export function trainingIndex(profile, date) {
  const days = [...new Set(profile.info?.days || [])].map((d) => (d + 6) % 7).sort(); // Pzt=0
  const n = dayNum(date), wk = Math.floor((n + 3) / 7), wd = (n + 3) % 7;
  if (!days.length) return wk * 7 + wd;
  return wk * days.length + days.filter((d) => d < wd).length;
}
// A/B: tek sayılı antrenmanlarda öncelik listesi yarısından başlar → hareketler değişir, her biri iki antrenmanda bir tekrar eder (ilerleme korunur)
const rotate = (ids, ab, n = 2) => { if (!ab || ids.length < 2) return ids; const k = Math.ceil(ids.length / n) * ab % ids.length; return [...ids.slice(k), ...ids.slice(0, k)]; };
// Kulunç/esneme ve diz-dolaşım grupları 3 günlük döngüyle değişir (A/B/C); kuvvet grupları A/B (ilerleme için iki antrenmanda bir tekrar)
const ROT3 = new Set(['release', 'knee', 'posture']);

// Alışma dönemi: ilk antrenmanlarda doz düşük başlar, kademeli tam doza çıkar (tamamlanan antrenman sayısına göre)
export function rampFactor(profile) {
  const n = (profile.sessions || []).filter((s) => s.status === 'completed' || s.status === 'partial').length;
  return n < 4 ? { f: 0.75, maxSets: 2, n } : n < 8 ? { f: 0.9, maxSets: 3, n } : { f: 1, maxSets: 9, n };
}
function makeItem(ex, profile, phase, factor, from) {
  const d = baseDose(ex, profile);
  const ramp = rampFactor(profile), lvl = profile.exState?.[ex.id]?.level;
  if (phase === 'main' && ramp.f < 1 && !lvl) {
    if (ex.mode === 'reps' && d.reps) d.reps = Math.max(ex.limits.reps?.[0] || 1, Math.round(d.reps * ramp.f));
    if (ex.mode === 'time' && d.dur) d.dur = Math.max(ex.limits.dur?.[0] || 10, Math.round((d.dur * ramp.f) / 5) * 5);
    d.sets = Math.min(d.sets, ramp.maxSets);
  }
  const it = { uid: uid('it'), exId: ex.id, phase, sets: d.sets, reps: d.reps, dur: d.dur, rest: d.rest, weight: d.weight, band: d.band ?? null, status: 'todo' };
  if (from) it.sub = from.id;
  if (phase !== 'main') { it.sets = 1; it.rest = 0; if (ex.mode === 'reps') it.reps = Math.max(ex.limits.reps[0], Math.min(it.reps, 8)); }
  if (factor < 1 && phase === 'main') {
    if (ex.mode === 'reps') it.reps = Math.max(ex.limits.reps?.[0] || 1, Math.round(it.reps * 0.8));
    else it.dur = Math.max(ex.limits.dur?.[0] || 10, Math.round((it.dur * 0.8) / 5) * 5);
  }
  it.target = it.sets; // hedef set sayısı (doldurma öncesi)
  return it;
}

// Bir bölümü bütçe içinde doldurur. Önce her hareketten 1 set, sonra setler hedefe kadar, sonra süreli hareketler uzatılır.
function fillPhase(cands, budget, phase, { growMax = true } = {}) {
  const items = [];
  let used = 0;
  for (const it of cands) {
    // ana bölümde hareket en az 2 setle girer (set halinde çalışma); sığmıyorsa ve hiç hareket yoksa 1 set
    const one = { ...it, sets: phase === 'main' ? Math.min(2, it.target || 2) : 1 };
    if (phase === 'main' && used + itemSeconds(one) > budget && (!items.length || budget < 300)) one.sets = 1;
    const ex = EXERCISE_BY_ID[it.exId];
    if (ex.mode === 'time' && used + itemSeconds(one) > budget) one.dur = ex.limits.dur?.[0] || one.dur;
    const s = itemSeconds(one);
    if (used + s <= budget) { items.push(one); used += s; }
  }
  const grow = (limitFn) => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const it of items) {
        if (it.sets >= limitFn(it)) continue;
        const before = itemSeconds(it), after = itemSeconds({ ...it, sets: it.sets + 1 });
        if (used - before + after <= budget) { it.sets++; used += after - before; changed = true; }
      }
    }
  };
  if (phase === 'main') { grow((it) => it.target); if (growMax) grow((it) => Math.min(it.target + 1, EXERCISE_BY_ID[it.exId].limits.sets?.[1] || it.target)); }
  // süreli hareketlerin süresini 5 sn adımlarla uzat
  let changed = true;
  while (changed) {
    changed = false;
    for (const it of items) {
      const ex = EXERCISE_BY_ID[it.exId]; if (ex.mode !== 'time') continue;
      const max = ex.limits.dur?.[1] || it.dur;
      if (it.dur + 5 > max) continue;
      const before = itemSeconds(it), after = itemSeconds({ ...it, dur: it.dur + 5 });
      if (used - before + after <= budget) { it.dur += 5; used += after - before; changed = true; }
    }
  }
  return { items, used };
}

export function planDay(profile, { date, minutes, checkin = null, part = 1, parts = 1 } = {}) {
  const day = assessDay(profile, date, checkin);
  const partDef = parts > 1 ? PARTS[profile.id]?.[parts]?.[part - 1] : null;
  const base = { id: uid('pl'), v: PLAN_V, date, profileId: profile.id, minutes, part, parts, partName: partDef?.name || null, createdAt: new Date().toISOString(), edited: false };
  if (day.mode === 'stop') return { ...base, mode: 'stop', items: [], totalSec: 0, reasons: day.reasons };
  const total = Math.round(minutes * 60);
  const ctx = { pain: day.pain, maxIntensity: day.maxIntensity };
  const reasons = [...day.reasons];
  const pid = profile.id;
  const pick = (ids, phase, used) => {
    const out = [];
    for (const id of ids) {
      const r = resolve(id, profile, { ...ctx, maxIntensity: phase === 'main' ? ctx.maxIntensity : 3 });
      if (!r || used.has(r.ex.id) || !r.ex.phases.includes(phase)) continue;
      used.add(r.ex.id); out.push(makeItem(r.ex, profile, phase, day.factor, r.from));
      if (r.from) reasons.push(`${r.from.name} yerine ${r.ex.name}: ${check(r.from, profile, ctx).why[0] || 'uygun değil'}.`);
    }
    return out;
  };
  if (day.mode === 'rest') {
    const used = new Set();
    const items = fillPhase(pick(['cat-cow', 'neck-tilt', 'child-pose'], 'cooldown', used), Math.min(total, 360), 'cooldown').items;
    return finish({ ...base, mode: 'rest', items, reasons });
  }
  const b = phaseBudget(total, pid);
  const used = new Set();
  const tix = trainingIndex(profile, date) + (part - 1), ab = tix % 2, abc = tix % 3;
  // her gün sabit hareketler (yürüyüş molası, boyun güçlendirme) ısınma/soğumaya kaptırılmasın
  if (pid === 'YHC') for (const id of PRIORITY.YHC.daily) used.add(id);
  const warm = fillPhase(pick(rotate(WARMUP[pid], abc, 3), 'warmup', used), b.warm, 'warmup');
  const cool = fillPhase(pick(rotate(COOLDOWN[pid], abc, 3), 'cooldown', used), b.cool, 'cooldown');
  if (pid === 'YHC') for (const id of PRIORITY.YHC.daily) used.delete(id);
  const mainBudget = total - warm.used - cool.used;

  // Kas grubu dengesi: son 7 günde en az çalışılan gruplar öne; eşitlikte güne göre döngüsel sıra.
  const load = recentFocusLoad(profile, date);
  let groups = partDef ? [...partDef.groups] : [...GROUPS[pid]];
  if (day.mode === 'course') groups = ['core', 'mobility', 'legs'];
  const rot = dayNum(date) % groups.length;
  const order = groups.map((g, i) => ({ g, l: load[g] || 0, r: (i - rot + groups.length) % groups.length }))
    .sort((a, b2) => a.l - b2.l || (pid === 'YHC' ? groups.indexOf(a.g) - groups.indexOf(b2.g) : a.r - b2.r)).map((x) => x.g);
  if (order.includes('daily')) { order.splice(order.indexOf('daily'), 1); order.unshift('daily'); }
  if (pid === 'YC' && day.mode !== 'course' && order.includes('boxing')) { order.splice(order.indexOf('boxing'), 1); order.unshift('boxing'); }
  const prio = PRIORITY[pid];
  const boxingIds = () => {
    const bx = profile.boxing || {};
    let ids = [...prio.boxing];
    if (bx.consolidate) ids.sort((a, c) => (FUNDAMENTALS.includes(EXERCISE_BY_ID[c]?.tech) ? 1 : 0) - (FUNDAMENTALS.includes(EXERCISE_BY_ID[a]?.tech) ? 1 : 0));
    return ids;
  };
  const mainCands = [];
  for (const g of order) {
    const ids = g === 'boxing' ? boxingIds() : g === 'daily' ? prio.daily : ROT3.has(g) ? rotate(prio[g] || [], abc, 3) : rotate(prio[g] || [], ab);
    const n = g === 'daily' ? (part > 1 ? (mainBudget >= 300 ? 1 : 0) : mainBudget > 1100 ? 3 : 2) : pid === 'YHC' && g === 'knee' ? (mainBudget > 900 ? 2 : 1) : pid === 'YHC' && g === 'release' ? (mainBudget > 1300 ? 2 : 1) : g === 'boxing' ? (mainBudget > 900 ? 3 : 2) : pid === 'YHC' && g === 'posture' ? (mainBudget > 700 ? 2 : 1) : pid === 'YHC' && (g === 'release' || g === 'knee') ? (mainBudget > 1600 ? 3 : mainBudget > 550 ? 2 : 1) : 1;
    let got = 0;
    for (const id of ids) {
      if (got >= n) break;
      const before = mainCands.length;
      mainCands.push(...pick([id], 'main', used));
      if (mainCands.length > before) got++;
    }
  }
  let main = fillPhase(mainCands, mainBudget, 'main', { growMax: false });
  // Süre artıyorsa: aynı kurallara uyan ek hareketlerle doldur (deterministik sıra: grup sırası, sonra öncelik listesi)
  if (main.used < mainBudget * 0.9) {
    const extra = [];
    for (const g of order) if (g !== 'daily') extra.push(...pick(g === 'boxing' ? boxingIds() : ROT3.has(g) ? rotate(prio[g] || [], abc, 3) : rotate(prio[g] || [], ab), 'main', used));
    if (extra.length) main = fillPhase([...main.items.map((i) => ({ ...i, target: i.sets })), ...extra], mainBudget, 'main', { growMax: false });
  }
  if (main.used < mainBudget * 0.95) main = fillPhase(main.items.map((i) => ({ ...i, target: i.sets })), mainBudget, 'main');
  { const r = rampFactor(profile); if (r.f < 1) reasons.push(`Alışma dönemi (${r.n + 1}. antrenman): dozlar %${Math.round(r.f * 100)} ile başlıyor, ${r.n < 4 ? 'en fazla 2 set; ' : ''}${8 - r.n} antrenman sonra tam doza geçilir.`); }
  reasons.push(`Çeşitlilik: kulunç ve diz hareketleri 3 günlük döngüde (bugün ${'ABC'[abc]}), kuvvet hareketleri iki günde bir değişir.`);
  if (pid === 'YHC') reasons.push(part > 1 ? 'Her seansta yürüyüş molası (diz ödemi için baldır pompası).' : 'Her gün: yürüyüş molası (diz ödemi) + boyun izometrikleri ve derin boyun kasları (boyun ağrısı).');
  if (main.items.length) {
    const gs = [...new Set(main.items.map((i) => EXERCISE_BY_ID[i.exId].focus))].map((g) => GROUP_NAMES[g] || g);
    reasons.push('Ana bölüm: ' + gs.join(', ') + (Object.keys(load).length ? ' — son 7 günde daha az çalışılan gruplar öne alındı.' : '.'));
  }
  if (pid === 'YC' && profile.boxing?.consolidate) reasons.push('Pekiştirme modu: önceki derslerin temel teknikleri öncelikli.');
  if (main.items.length < mainCands.length) reasons.push('Süreye sığmayan hareketler bugün eklenmedi; atlanan bir hareket sonraki güne yüklenmez.');
  const plan = finish({ ...base, mode: day.mode, items: [...warm.items, ...main.items, ...cool.items], reasons });
  if (plan.totalSec < total * 0.85) reasons.push(`${day.mode === 'course' ? 'Kurs gününde ev yükü bilerek sınırlı tutuldu' : 'Bugünkü koşullara uygun hareket sayısı sınırlı'}: plan ${Math.round(plan.totalSec / 60)} dk. Kalan süreyi dinlenmeye ayır.`);
  return plan;
}

export function finish(plan) {
  plan.items.forEach((it) => { it.estSec = itemSeconds(it); delete it.target; });
  plan.totalSec = plan.items.reduce((s, it) => s + it.estSec, 0);
  plan.updatedAt = new Date().toISOString();
  return plan;
}

// ---- Manuel düzenleme (planı kopyalayarak) ----
export function alternativesFor(item, profile, ctx = {}) {
  const ex = EXERCISE_BY_ID[item.exId];
  const ids = new Set([...(ex.easier || []), ...(ex.harder || []), ...(ex.alt || [])]);
  for (const e of Object.values(EXERCISE_BY_ID)) if (e.focus === ex.focus && e.phases.includes(item.phase)) ids.add(e.id);
  ids.delete(ex.id);
  return [...ids].map((id) => EXERCISE_BY_ID[id]).filter((e) => e && check(e, profile, ctx).ok);
}
export function replaceItem(plan, itemUid, exId, profile) {
  const p = structuredClone(plan), i = p.items.findIndex((x) => x.uid === itemUid);
  if (i < 0) return plan;
  const old = p.items[i], ex = EXERCISE_BY_ID[exId];
  const it = makeItem(ex, profile, old.phase, 1);
  it.sets = Math.min(old.sets, ex.limits.sets?.[1] || old.sets); it.uid = old.uid;
  p.items[i] = it; p.edited = true; return finish(p);
}
export function removeItem(plan, itemUid) { const p = structuredClone(plan); p.items = p.items.filter((x) => x.uid !== itemUid); p.edited = true; return finish(p); }
export function moveItem(plan, itemUid, delta) {
  const p = structuredClone(plan), i = p.items.findIndex((x) => x.uid === itemUid), j = i + delta;
  if (i < 0 || j < 0 || j >= p.items.length) return plan;
  [p.items[i], p.items[j]] = [p.items[j], p.items[i]]; p.edited = true; return finish(p);
}
export function setItemSets(plan, itemUid, sets) {
  const p = structuredClone(plan), it = p.items.find((x) => x.uid === itemUid); if (!it) return plan;
  const ex = EXERCISE_BY_ID[it.exId]; it.sets = Math.max(1, Math.min(sets, ex.limits.sets?.[1] || 6)); p.edited = true; return finish(p);
}

// Haftalık plan önizlemesi: uygun günler + kurs günleri (YC). Kaçırılan gün sonraki güne yük eklemez.
export function weekOutline(profile, startDate) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(startDate, i), wd = weekday(d);
    const course = profile.id === 'YC' && (profile.info.courseDays || []).includes(wd);
    const train = (profile.info.days || []).includes(wd);
    out.push({ date: d, course, train, rest: !train && !course });
  }
  return out;
}

// ---- Birlikte spor: ortak süre, senkron aralıklar, kişiye özel hareketler ----
export function planTogether(profiles, { date, minutes, checkins = {}, work = 40, rest = 20 }) {
  const plans = {}, reasons = [];
  for (const p of profiles) plans[p.id] = planDay(p, { date, minutes, checkin: checkins[p.id] || null });
  for (const p of profiles) if (plans[p.id].mode === 'stop' || plans[p.id].mode === 'rest') reasons.push(`${p.name}: ${plans[p.id].reasons[0]}`);
  const total = Math.round(minutes * 60), b = phaseBudget(total);
  const slotLen = work + rest;
  const counts = { warmup: Math.max(1, Math.round(b.warm / slotLen)), cooldown: Math.max(1, Math.round(b.cool / slotLen)) };
  counts.main = Math.max(0, Math.floor(total / slotLen) - counts.warmup - counts.cooldown);
  const seq = (pid, phase) => {
    const pl = plans[pid]; const its = pl.items.filter((i) => i.phase === phase);
    const flat = []; for (const it of its) for (let s = 0; s < (phase === 'main' ? it.sets : 1); s++) flat.push(it);
    return flat;
  };
  const target = (it) => {
    if (!it) return { exId: 'breathing', text: 'Dinlen / nefes' };
    const ex = EXERCISE_BY_ID[it.exId];
    const text = ex.mode === 'reps' ? `${it.reps} tekrar${ex.perSide ? ' (her taraf)' : ''}, kontrollü` : `${Math.min(it.dur, work)} sn${ex.perSide ? ' (yarı süre her taraf)' : ''}`;
    return { exId: it.exId, text, reps: it.reps, dur: it.dur, weight: it.weight };
  };
  const slots = [];
  for (const phase of ['warmup', 'main', 'cooldown']) {
    const lists = Object.fromEntries(profiles.map((p) => [p.id, seq(p.id, phase)]));
    for (let k = 0; k < counts[phase]; k++) {
      const slot = { phase, work, rest: phase === 'cooldown' && k === counts[phase] - 1 ? 0 : rest };
      for (const p of profiles) { const L = lists[p.id]; slot[p.id] = target(L.length ? L[k % L.length] : null); }
      slots.push(slot);
    }
  }
  const totalSec = slots.reduce((s, x) => s + x.work + x.rest, 0);
  reasons.push(`Ortak zamanlayıcı: ${work} sn çalışma / ${rest} sn dinlenme. Herkes kendi hareketini ve zorluğunu yapar; kayıtlar ayrı tutulur.`);
  return { id: uid('tg'), date, minutes, slots, totalSec, reasons, plans };
}

// ---- YHC Mobilite & Pilates rutinleri (5–30 dk, düşük yoğunluk, ağrı geçmişine göre filtre) ----
export const ROUTINE_FOCUS = {
  kulunc: { label: 'Kulunç açma', ids: ['upper-trap-stretch', 'neck-flexion-stretch', 'scap-squeeze', 'face-pull', 'band-w-pull', 'wall-slide', 'chin-tuck', 'cat-cow'] },
  diz: { label: 'Diz ve dolaşım (ödem)', ids: ['ankle-pumps', 'heel-slides', 'straight-leg-raise', 'legs-up', 'glute-bridge', 'calf-raise'] },
  boyun: { label: 'Boyun ve omuz', ids: ['chin-tuck', 'scap-squeeze', 'face-pull', 'band-row', 'neck-tilt', 'lateral-raise'] },
  sirt: { label: 'Sırt ve duruş', ids: ['scap-squeeze', 'band-row', 'face-pull', 'bird-dog', 'cat-cow', 'db-row'] },
  core: { label: 'Pilates ve core', ids: ['dead-bug', 'bird-dog', 'glute-bridge', 'pilates-ball-squeeze', 'plank'] },
  denge: { label: 'Denge ve bacak', ids: ['single-leg', 'half-squat', 'side-leg-raise', 'calf-raise', 'glute-bridge'] },
  tum: { label: 'Tüm vücut (hafif)', ids: ['band-row', 'half-squat', 'wall-pushup', 'biceps-curl', 'glute-bridge', 'dead-bug', 'scap-squeeze', 'calf-raise'] },
};
export function planRoutine(profile, { date, minutes, focus = 'tum', checkin = null }) {
  const day = assessDay(profile, date, checkin);
  const base = { id: uid('pl'), v: PLAN_V, date, profileId: profile.id, minutes, kind: 'routine', focus, createdAt: new Date().toISOString(), edited: false };
  if (day.mode === 'stop') return { ...base, mode: 'stop', items: [], totalSec: 0, reasons: day.reasons };
  // ağrı geçmişi: son 14 günde ağrı artışı bildirilen bölgeleri yükleyen hareketler de çıkarılır
  const pain = { ...(day.pain || {}) };
  for (const s of profile.sessions || []) if (s.date && diffDays(s.date, date) <= 14) for (const e of Object.values(s.entries || {})) if (e.painChange === 'artti') for (const r of Object.keys(EXERCISE_BY_ID[e.exId]?.loads || {})) pain[r] = Math.max(pain[r] || 0, 10);
  const ctx = { pain, maxIntensity: 1 }, used = new Set(), total = Math.round(minutes * 60), reasons = [...day.reasons, `Odak: ${ROUTINE_FOCUS[focus].label}. Tüm hareketler düşük yoğunlukta; ağrı artıran hareketler çıkarıldı.`];
  const pick = (ids, phase) => ids.map((id) => resolve(id, profile, ctx)).filter((r) => r && !used.has(r.ex.id) && r.ex.phases.includes(phase) && used.add(r.ex.id)).map((r) => makeItem(r.ex, profile, phase, day.factor, r.from));
  const warmB = Math.max(40, Math.round(total * 0.15)), coolB = Math.max(40, Math.round(total * 0.15));
  const warm = fillPhase(pick(['marching', 'neck-tilt', 'cat-cow'], 'warmup'), warmB, 'warmup');
  const cool = fillPhase(pick(['upper-trap-stretch', 'child-pose', 'legs-up'], 'cooldown'), coolB, 'cooldown');
  const main = fillPhase(pick(ROUTINE_FOCUS[focus].ids, 'main'), total - warm.used - cool.used, 'main');
  return finish({ ...base, mode: day.mode === 'normal' || day.mode === 'course' ? 'normal' : day.mode, items: [...warm.items, ...main.items, ...cool.items], reasons });
}
