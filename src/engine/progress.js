// ProgressTracker: kademeli ilerleme önerileri (tek parametre), istatistik, rekor, seri, rozet, vücut ölçüm eğilimleri.
import { EXERCISE_BY_ID, weightsOf, baseDose } from './exercises.js';
import { addDays, weekStart, monthStart, diffDays, uid, parseDay, dayKey } from './dates.js';

const DONE = new Set(['completed', 'partial']);
export const doneSessions = (p) => (p.sessions || []).filter((s) => DONE.has(s.status)).sort((a, b) => (a.date + a.startedAt).localeCompare(b.date + b.startedAt));

export function historyOf(profile, exId) {
  const out = [];
  for (const s of doneSessions(profile)) for (const e of Object.values(s.entries || {})) if (e.exId === exId && !e.skipped && e.sets.length && e.phase === 'main') out.push({ ...e, date: s.date });
  return out;
}
const met = (e, ex) => e.sets.length >= (e.target.sets || 1) && e.sets.every((x) => (ex.mode === 'reps' ? (x.reps ?? 0) >= (e.target.reps || 0) : (x.dur ?? 0) >= (e.target.dur || 0)));
const ratio = (e) => (e.target.sets ? Math.min(1, e.sets.length / e.target.sets) : 1) * (e.sets.length && e.target.reps ? Math.min(1, e.sets.reduce((s, x) => s + (x.reps ?? e.target.reps), 0) / (e.sets.length * e.target.reps)) : 1);

export function recentFatigue(profile, date) {
  const cs = Object.entries(profile.checkins || {}).filter(([d]) => diffDays(d, date) >= 0 && diffDays(d, date) < 4).map(([, c]) => c);
  return cs.length >= 2 && cs.reduce((s, c) => s + (c.fatigue || 0), 0) / cs.length >= 4;
}

// Tek hareket için öneri (yoksa null). Aynı anda yalnızca BİR parametre değişir.
export function evaluate(profile, exId, date) {
  const ex = EXERCISE_BY_ID[exId]; if (!ex) return null;
  const hist = historyOf(profile, exId); if (!hist.length) return null;
  const yhc = profile.id === 'YHC', cur = baseDose(ex, profile), last = hist[hist.length - 1];
  const mk = (kind, param, from, to, reason) => ({ id: uid('pr'), exId, kind, param, from, to, reason, status: 'pending', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  if (last.painChange === 'artti') return null; // hareket zaten durduruldu
  const two = hist.slice(-2);
  if (last.difficulty === 5 || (two.length === 2 && two.every((e) => ratio(e) < 0.7))) {
    const ws = weightsOf(profile);
    if (ex.weighted && cur.weight != null && ws.indexOf(cur.weight) > 0) return mk('decrease', 'weight', cur.weight, ws[ws.indexOf(cur.weight) - 1], 'Son antrenman çok zorlayıcıydı: ağırlık bir kademe azaltılsın.');
    if (cur.sets > (ex.limits.sets?.[0] || 1)) return mk('decrease', 'sets', cur.sets, cur.sets - 1, 'Hedefe ulaşılamadı: set sayısı bir azaltılsın.');
    if (ex.mode === 'reps' && cur.reps - 2 >= ex.limits.reps[0]) return mk('decrease', 'reps', cur.reps, cur.reps - 2, 'Hedefe ulaşılamadı: tekrar sayısı azaltılsın.');
    if (ex.mode === 'time' && cur.dur - 5 >= ex.limits.dur[0]) return mk('decrease', 'dur', cur.dur, cur.dur - 5, 'Süre zorladı: 5 sn azaltılsın.');
    return null;
  }
  if (recentFatigue(profile, date)) return null;
  const need = yhc ? 3 : 2;
  const okRun = hist.slice(-need);
  if (okRun.length < need || !okRun.every((e) => met(e, ex) && (e.difficulty ?? 3) <= 3 && e.painChange !== 'artti' && e.target.sets === cur.sets && (ex.mode === 'reps' ? e.target.reps === cur.reps : e.target.dur === cur.dur))) return null;
  const why = `Son ${need} antrenmanda hedef rahat tamamlandı${yhc ? ' ve ağrı artmadı' : ''}.`;
  if (ex.mode === 'reps' && cur.reps < ex.limits.reps[1]) return mk('increase', 'reps', cur.reps, Math.min(ex.limits.reps[1], cur.reps + (yhc ? 1 : 2)), why + ' Tekrar artırılsın.');
  if (ex.mode === 'time' && cur.dur < ex.limits.dur[1]) return mk('increase', 'dur', cur.dur, Math.min(ex.limits.dur[1], cur.dur + (yhc ? 5 : 10)), why + ' Süre artırılsın.');
  if (cur.sets < (ex.limits.sets?.[1] || cur.sets)) return mk('increase', 'sets', cur.sets, cur.sets + 1, why + ' Bir set eklensin.');
  const ws = weightsOf(profile);
  if (ex.weighted && cur.weight != null && ws.indexOf(cur.weight) < ws.length - 1) return mk('increase', 'weight', cur.weight, ws[ws.indexOf(cur.weight) + 1], why + ' Bir üst dumbbell ağırlığına geçilsin (tekrar başlangıca döner).');
  const harder = (ex.harder || []).find((h) => EXERCISE_BY_ID[h]?.audience.includes(profile.id));
  if (harder) return mk('increase', 'variant', ex.id, harder, why + ` Daha zor varyanta (${EXERCISE_BY_ID[harder].name}) geçilsin.`);
  return null;
}

export function generateProposals(profile, date) {
  const pendingFor = new Set((profile.proposals || []).filter((p) => p.status === 'pending').map((p) => p.exId));
  const ids = new Set(); for (const s of doneSessions(profile).slice(-6)) for (const e of Object.values(s.entries || {})) ids.add(e.exId);
  const out = [];
  for (const id of ids) { if (pendingFor.has(id) || profile.exState?.[id]?.blocked) continue; const p = evaluate(profile, id, date); if (p) out.push(p); }
  return out;
}

export function applyProposal(profile, prop, accept) {
  prop.status = accept ? 'accepted' : 'rejected'; prop.updatedAt = new Date().toISOString();
  if (!accept) return;
  const st = (profile.exState[prop.exId] ||= {});
  st.level = { ...(st.level || {}) }; st.updatedAt = prop.updatedAt;
  if (prop.param === 'variant') { st.graduated = prop.to; return; }
  st.level[prop.param] = prop.to;
  if (prop.param === 'weight' && prop.kind === 'increase') { const ex = EXERCISE_BY_ID[prop.exId]; st.level.reps = ex.dose.reps; }
}
export function blockExercise(profile, exId, reason) {
  profile.exState[exId] = { ...(profile.exState[exId] || {}), blocked: true, blockedReason: reason, blockedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}
export function unblockExercise(profile, exId) { const s = profile.exState[exId]; if (s) { s.blocked = false; s.updatedAt = new Date().toISOString(); } }

// ---- İstatistik ----
function summarize(list) {
  let sec = 0, comp = 0, vol = 0, rounds = 0, painD = [], n = 0;
  for (const s of list) {
    n++; sec += s.activeSec || 0;
    let t = 0, d = 0;
    for (const e of Object.values(s.entries || {})) {
      t += e.target.sets || 0; d += Math.min(e.sets.length, e.target.sets || 0);
      for (const x of e.sets) vol += (x.reps || 0) * (x.weight || 1);
      if (e.exId === 'shadow') rounds += e.sets.length;
    }
    comp += t ? d / t : 0;
    const pb = Object.values(s.painBefore || {}), pa = Object.values(s.painAfter || {});
    if (pb.length && pa.length) painD.push(Math.max(...pa) - Math.max(...pb));
  }
  return { sessions: n, minutes: Math.round(sec / 60), completion: n ? comp / n : 0, volume: Math.round(vol), rounds, painDelta: painD.length ? painD.reduce((a, b) => a + b, 0) / painD.length : null };
}
export function periodStats(profile, from, to) { return summarize(doneSessions(profile).filter((s) => s.date >= from && s.date <= to)); }
export function weekStats(profile, date) { const a = weekStart(date); return { ...periodStats(profile, a, addDays(a, 6)), from: a, target: profile.info.weeklySessions || 3 }; }
export function monthStats(profile, date) { const a = monthStart(date), d = parseDay(a); d.setMonth(d.getMonth() + 1); d.setDate(0); return { ...periodStats(profile, a, dayKey(d)), from: a, to: dayKey(d) }; }

// Haftalık hedef serisi: dinlenme günleri seriyi bozmaz; yalnızca haftalık hedef sayılır. Bu hafta henüz bitmediyse geçen haftadan sayılır.
export function weekStreak(profile, date) {
  const target = profile.info.weeklySessions || 3;
  let w = weekStart(date), n = 0;
  if (periodStats(profile, w, addDays(w, 6)).sessions < target) w = addDays(w, -7);
  for (let i = 0; i < 104; i++) { if (periodStats(profile, w, addDays(w, 6)).sessions >= target) { n++; w = addDays(w, -7); } else break; }
  return n;
}

export function personalRecords(profile) {
  const pr = {};
  for (const s of doneSessions(profile)) for (const e of Object.values(s.entries || {})) {
    const ex = EXERCISE_BY_ID[e.exId]; if (!ex || e.phase !== 'main') continue;
    const r = (pr[e.exId] ||= { exId: e.exId, reps: 0, dur: 0, weight: 0, sets: 0, date: null });
    for (const x of e.sets) {
      if ((x.reps || 0) > r.reps) { r.reps = x.reps; r.date = s.date; }
      if ((x.dur || 0) > r.dur) { r.dur = x.dur; r.date = s.date; }
      if ((x.weight || 0) > r.weight) r.weight = x.weight;
    }
    r.sets = Math.max(r.sets, e.sets.length);
  }
  return Object.values(pr).filter((r) => r.reps || r.dur);
}

export function badges(profile, date) {
  const ss = doneSessions(profile), n = ss.length, streak = weekStreak(profile, date);
  const rounds = ss.reduce((a, s) => a + Object.values(s.entries || {}).filter((e) => e.exId === 'shadow').reduce((b, e) => b + e.sets.length, 0), 0);
  const tracked = ss.filter((s) => Object.keys(s.painBefore || {}).length).length;
  const list = [
    ['first', 'İlk adım', 'İlk antrenmanı tamamla', n >= 1], ['s5', '5 antrenman', '5 antrenman tamamla', n >= 5], ['s10', '10 antrenman', '10 antrenman', n >= 10], ['s25', '25 antrenman', '25 antrenman', n >= 25], ['s50', '50 antrenman', '50 antrenman', n >= 50],
    ['w1', 'Haftalık hedef', 'Bir haftalık hedefi tamamla', streak >= 1], ['w4', '4 hafta düzen', '4 hafta üst üste haftalık hedef', streak >= 4],
    ['together', 'Birlikte', 'Birlikte spor modunda bir antrenman', ss.some((s) => s.together)],
    ['measure', 'Takipte', 'İlk vücut ölçümünü gir', (profile.measurements || []).some((m) => !m.deleted)],
  ];
  if (profile.id === 'YC') list.push(['r10', '10 round', '10 shadow boxing roundu', rounds >= 10], ['r50', '50 round', '50 shadow boxing roundu', rounds >= 50]);
  else list.push(['pain7', 'Kendini dinle', '7 antrenmanda ağrı takibi yap', tracked >= 7]);
  return list.map(([id, name, desc, earned]) => ({ id, name, desc, earned }));
}

// ---- Vücut ölçümleri ----
export const MEASURE_FIELDS = { weight: { label: 'Kilo', unit: 'kg' }, fat: { label: 'Yağ oranı', unit: '%' }, muscle: { label: 'Kas oranı', unit: '%' }, waist: { label: 'Bel çevresi', unit: 'cm' } };
export function measurements(profile) { return (profile.measurements || []).filter((m) => !m.deleted).sort((a, b) => a.date.localeCompare(b.date)); }
export function series(profile, field) { return measurements(profile).filter((m) => typeof m[field] === 'number' && isFinite(m[field])).map((m) => ({ date: m.date, v: m[field] })); }
export function trend(profile, field, days, date) {
  const s = series(profile, field).filter((p) => p.date <= date); if (s.length < 2) return null;
  const from = addDays(date, -days), base = [...s].reverse().find((p) => p.date <= from) || s[0];
  const last = s[s.length - 1]; if (base === last) return null;
  return { from: base, to: last, delta: Math.round((last.v - base.v) * 10) / 10 };
}
// Girdi doğrulama (boş/hatalı veri): makul aralık dışını reddeder
export function validateMeasurement(m) {
  const lim = { weight: [25, 300], fat: [2, 70], muscle: [10, 80], waist: [40, 200] }, errs = [];
  if (!m.date || !/^\d{4}-\d{2}-\d{2}$/.test(m.date)) errs.push('Tarih geçersiz');
  let any = false;
  for (const [k, [lo, hi]] of Object.entries(lim)) {
    if (m[k] == null || m[k] === '') { delete m[k]; continue; }
    const v = Number(String(m[k]).replace(',', '.'));
    if (!isFinite(v) || v < lo || v > hi) errs.push(`${MEASURE_FIELDS[k].label} ${lo}–${hi} aralığında olmalı`); else { m[k] = v; any = true; }
  }
  if (!any) errs.push('En az bir değer girin');
  return errs;
}

// Yol haritası tahmini: ilerleme kuralları (YHC 3, YC 2 başarılı antrenmanda bir artış; YHC +1 tekrar/+5 sn, YC +2/+10)
// ve hareketin programdaki haftalık sıklığı ile hedefe kaç haftada ulaşılacağını hesaplar. Tüm setler rahat tamamlanırsa geçerlidir.
export function projectWeeks(profile, exId, param, target, perWeek) {
  const ex = EXERCISE_BY_ID[exId]; if (!ex) return null;
  const cur = baseDose(ex, profile), yhc = profile.id === 'YHC';
  const value = param === 'dur' ? cur.dur : cur.reps;
  if (value == null) return null;
  if (value >= target) return { weeks: 0, from: value, done: true };
  const step = param === 'dur' ? (yhc ? 5 : 10) : (yhc ? 1 : 2), need = yhc ? 3 : 2;
  const sessions = Math.ceil((target - value) / step) * need;
  return { from: value, sessions, weeks: perWeek > 0 ? Math.ceil(sessions / perWeek) : null };
}
