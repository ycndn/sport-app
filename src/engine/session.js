// Aktif antrenman motoru (UI'dan bağımsız): plan → adım dizisi, set kaydı, atlama, değiştirme, yarıda bırakma.
import { EXERCISE_BY_ID, TRANSITION } from './exercises.js';
import { uid } from './dates.js';

export function buildSteps(plan) {
  const steps = [];
  plan.items.forEach((it, i) => {
    const ex = EXERCISE_BY_ID[it.exId];
    if (i > 0) steps.push({ kind: 'rest', item: i, sec: TRANSITION, transition: true });
    for (let s = 0; s < it.sets; s++) {
      if (ex.mode === 'time' && ex.perSide) {
        steps.push({ kind: 'work', item: i, set: s, side: 'Sağ', sec: it.dur });
        steps.push({ kind: 'rest', item: i, sec: 5, sideSwitch: true });
        steps.push({ kind: 'work', item: i, set: s, side: 'Sol', sec: it.dur, last: true });
      } else steps.push({ kind: 'work', item: i, set: s, sec: ex.mode === 'time' ? it.dur : null, last: true });
      if (s < it.sets - 1 && it.rest) steps.push({ kind: 'rest', item: i, sec: it.rest });
    }
    steps.push({ kind: 'feedback', item: i });
  });
  return steps;
}

export function newSession(plan, { painBefore = {}, checkin = null, together = false } = {}) {
  const entries = {};
  for (const it of plan.items) entries[it.uid] = { exId: it.exId, phase: it.phase, target: { sets: it.sets, reps: it.reps, dur: it.dur, weight: it.weight }, sets: [], difficulty: null, painChange: null, pain: null, skipped: false };
  const t = new Date().toISOString();
  return { id: uid('ss'), date: plan.date, part: plan.part || 1, planId: plan.id, profileId: plan.profileId, mode: plan.mode, startedAt: t, endedAt: null, status: 'active', activeSec: 0, plannedSec: plan.totalSec, painBefore, painAfter: null, checkin, together, entries, updatedAt: t };
}

export function logSet(session, itemUid, { reps = null, weight = null, dur = null } = {}) {
  const e = session.entries[itemUid]; if (!e) return session;
  e.sets.push({ reps, weight, dur, done: true, at: new Date().toISOString() });
  session.updatedAt = new Date().toISOString();
  return session;
}
// Hareket geri bildirimi. painChange: 'azaldi'|'ayni'|'artti'. 'artti' → hareket profilde durdurulur (yeniden önerilmez).
export function feedback(session, itemUid, { difficulty = null, pain = null, painChange = null } = {}) {
  const e = session.entries[itemUid]; if (!e) return { blocked: false };
  Object.assign(e, { difficulty, pain, painChange });
  session.updatedAt = new Date().toISOString();
  return { blocked: painChange === 'artti' };
}
export function nextItemStep(steps, fromIdx) {
  const cur = steps[fromIdx]?.item;
  for (let i = fromIdx + 1; i < steps.length; i++) if (steps[i].item !== cur && !steps[i].transition) return i;
  return steps.length;
}
export function skipItem(session, steps, stepIdx, itemUid) {
  session.entries[itemUid].skipped = true;
  return nextItemStep(steps, stepIdx);
}
export function completion(session) {
  let target = 0, done = 0;
  for (const e of Object.values(session.entries)) { target += e.target.sets || 0; done += Math.min(e.sets.length, e.target.sets || 0); }
  return target ? done / target : 0;
}
export function finishSession(session, { status, activeSec, painAfter = null } = {}) {
  session.status = status || (completion(session) >= 0.999 ? 'completed' : 'partial');
  session.endedAt = new Date().toISOString();
  if (activeSec != null) session.activeSec = Math.round(activeSec);
  session.painAfter = painAfter;
  session.updatedAt = session.endedAt;
  return session;
}
