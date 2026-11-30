// ExerciseEngine: uygunluk (ekipman, kitle, ağrı, kısıt, engellenen, boks müfredatı), alternatif çözümleme, doz ve süre hesabı.
import { EXERCISES, EXERCISE_BY_ID } from '../data/exercises.js';
import { COURSE, techUnlocked } from '../data/boxing.js';

export const TRANSITION = 10; // hareketler arası geçiş (sn) — toplam süreye dahildir
export const SIDE_SWITCH = 5;
export const painThreshold = (profileId) => (profileId === 'YHC' ? 3 : 4);

export function missingEquipment(ex, profile) {
  return ex.equipment.filter((e) => {
    if (e === 'bodyweight') return false;
    const q = profile.equipment?.[e];
    if (!q?.has) return true;
    if (e === 'dumbbell' && !(q.weights || []).length) return true;
    return false;
  });
}
export function painMap(checkin) { return (checkin && checkin.pain) || {}; }

// ctx: { pain:{bolge:0-10}, maxIntensity, ignoreTech }
export function check(ex, profile, ctx = {}) {
  const why = [];
  if (!ex.audience.includes(profile.id)) why.push('Bu profil için önerilmiyor');
  const miss = missingEquipment(ex, profile);
  if (miss.length) why.push('Ekipman yok: ' + miss.join(', '));
  const st = profile.exState?.[ex.id];
  if (st?.blocked) why.push('Ağrıyı artırdığı için durduruldu');
  const thr = painThreshold(profile.id);
  for (const [r, v] of Object.entries(ctx.pain || {})) if (v >= thr && (ex.loads[r] || 0) >= 1) why.push(`Ağrı bölgesi: ${r}`);
  for (const r of profile.info?.limitations || []) if ((ex.loads[r] || 0) >= 2) why.push(`Kısıt: ${r}`);
  if (ctx.maxIntensity != null && ex.intensity > ctx.maxIntensity) why.push('Bugün için fazla yoğun');
  if (ex.tech && profile.id === 'YC' && !ctx.ignoreTech) {
    const cur = profile.boxing?.currentLesson || 0, course = profile.boxing?.course || COURSE;
    if (!techUnlocked(course, cur, ex.tech)) why.push('Kursta henüz bu derse gelinmedi');
  }
  return { ok: why.length === 0, why };
}

// Uygun değilse önce kolay varyantlar, sonra ekipman alternatifleri (genişlik öncelikli) denenir.
export function resolve(exId, profile, ctx = {}) {
  const start = EXERCISE_BY_ID[exId]; if (!start) return null;
  const seen = new Set([exId]), queue = [start];
  while (queue.length) {
    const ex = queue.shift();
    if (check(ex, profile, ctx).ok) return { ex, from: ex === start ? null : start };
    for (const n of [...(ex.easier || []), ...(ex.alt || [])]) if (!seen.has(n) && EXERCISE_BY_ID[n]) { seen.add(n); queue.push(EXERCISE_BY_ID[n]); }
  }
  return null;
}

export function weightsOf(profile) { return [...(profile.equipment?.dumbbell?.weights || [])].map(Number).filter((w) => w > 0).sort((a, b) => a - b); }

export function baseDose(ex, profile) {
  const lv = profile.exState?.[ex.id]?.level || {};
  const d = ex.dose;
  const out = { sets: lv.sets ?? d.sets, rest: d.rest, reps: ex.mode === 'reps' ? (lv.reps ?? d.reps) : null, dur: ex.mode === 'time' ? (lv.dur ?? d.dur) : null, weight: null };
  if (ex.weighted) { const ws = weightsOf(profile); out.weight = lv.weight != null && ws.includes(lv.weight) ? lv.weight : ws[0] ?? null; }
  if (ex.equipment.includes('band')) out.band = lv.band ?? (profile.equipment.band?.levels || [])[0] ?? null;
  return out;
}

export function workSeconds(ex, item) {
  const one = ex.mode === 'reps' ? item.reps * (ex.dose.spr || 3) : item.dur;
  return ex.perSide ? one * 2 + SIDE_SWITCH : one;
}
export function itemSeconds(item, ex = EXERCISE_BY_ID[item.exId]) {
  return item.sets * workSeconds(ex, item) + Math.max(0, item.sets - 1) * item.rest + TRANSITION;
}
export function listFor(profile, filter = {}) {
  return EXERCISES.filter((e) => (!filter.cat || e.cat === filter.cat) && (!filter.mine || e.audience.includes(profile.id)));
}
export { EXERCISES, EXERCISE_BY_ID };
