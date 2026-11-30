import { createStore, memoryStorage, freshProfile } from '../src/engine/store.js';
export const mkStore = (storage = memoryStorage()) => ({ store: createStore(storage), storage });
export function profile(id, mut) { const p = freshProfile(id); p.setupDone = true; if (mut) mut(p); return p; }
export const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (['uid', 'id', 'createdAt', 'updatedAt'].includes(k) ? undefined : v)));
// Basit oturum üretici: plan → tamamlanmış oturum
export function fakeSession(date, entries, extra = {}) {
  const e = {};
  entries.forEach((x, i) => { e['u' + i] = { exId: x.exId, phase: 'main', target: { sets: x.sets, reps: x.reps ?? null, dur: x.dur ?? null, weight: x.weight ?? null }, sets: Array.from({ length: x.done ?? x.sets }, () => ({ reps: x.got ?? x.reps ?? null, dur: x.gotDur ?? x.dur ?? null, weight: x.weight ?? null, done: true })), difficulty: x.difficulty ?? 3, painChange: x.painChange ?? 'ayni', skipped: false }; });
  return { id: 'ss_' + date + Math.random(), date, startedAt: date + 'T10:00', status: 'completed', activeSec: 1200, painBefore: {}, painAfter: null, entries: e, ...extra };
}
