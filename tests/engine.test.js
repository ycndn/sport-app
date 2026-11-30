import test from 'node:test';
import assert from 'node:assert/strict';
import { profile, fakeSession } from './helpers.js';
import { createTimer } from '../src/engine/timer.js';
import { buildSteps, newSession, logSet, feedback, skipItem, completion, finishSession } from '../src/engine/session.js';
import { planDay } from '../src/engine/planner.js';
import { evaluate, generateProposals, applyProposal, weekStreak, personalRecords, validateMeasurement, trend, weekStats, badges, blockExercise } from '../src/engine/progress.js';
import { baseDose } from '../src/engine/exercises.js';
import { EXERCISE_BY_ID } from '../src/data/exercises.js';
import { comboSequence } from '../src/ui/views/boxing.js';

test('timer: duraklatma/devam, sapmasız kalan süre, sekme arka planda iken doğru', () => {
  let now = 0; const t = createTimer(() => now);
  t.start(60000); now = 10000; assert.equal(t.remaining(), 50000);
  t.pause(); now = 40000; assert.equal(t.remaining(), 50000, 'duraklatılmışken akmaz');
  t.resume(); now = 45000; assert.equal(t.remaining(), 45000);
  now = 200000; assert.equal(t.remaining(), 0); assert.ok(t.done(), 'arka planda geçen süre sayılır');
  t.start(10000); t.addTime(15000); assert.equal(t.remaining(), 25000);
});
test('timer kaydı: kısa aradan sonra devam eder, uzun aradan sonra son noktada duraklar', () => {
  let now = 0; const t = createTimer(() => now); t.start(60000); now = 20000; const s = t.serialize();
  now = 30000; const a = createTimer(() => now).restore(s); assert.equal(a.remaining(), 30000);
  now = 3600000; const b = createTimer(() => now).restore(s); assert.equal(b.running(), false); assert.equal(b.remaining(), 40000);
});
test('set/tekrar/dinlenme adımları ve yarıda kalan antrenman', () => {
  const pl = planDay(profile('YC'), { date: '2026-12-04', minutes: 20 });
  const steps = buildSteps(pl);
  const main = pl.items.find((i) => i.phase === 'main' && i.sets > 1);
  const idx = pl.items.indexOf(main);
  assert.equal(steps.filter((s) => s.item === idx && s.kind === 'work' && s.last).length, main.sets);
  assert.equal(steps.filter((s) => s.item === idx && s.kind === 'rest' && !s.transition && !s.sideSwitch).length, main.sets - 1);
  assert.equal(steps.filter((s) => s.kind === 'feedback').length, pl.items.length);
  const ss = newSession(pl, { painBefore: { omuz: 2 } });
  logSet(ss, main.uid, { reps: 10 });
  const after = skipItem(ss, steps, steps.findIndex((s) => s.item === idx), main.uid);
  assert.ok(steps[after].item > idx); assert.ok(ss.entries[main.uid].skipped);
  assert.ok(completion(ss) > 0 && completion(ss) < 1);
  finishSession(ss, { activeSec: 321 });
  assert.equal(ss.status, 'partial'); assert.equal(ss.activeSec, 321); assert.ok(ss.endedAt);
  assert.equal(feedback(ss, main.uid, { painChange: 'artti', pain: 6 }).blocked, true);
});
test('ilerleme: hedef rahat tamamlanınca tek parametre artar (YC 2, YHC 3 antrenman)', () => {
  const p = profile('YC'), d = baseDose(EXERCISE_BY_ID.pushup, p);
  p.sessions.push(fakeSession('2026-11-20', [{ exId: 'pushup', sets: d.sets, reps: d.reps }]));
  assert.equal(evaluate(p, 'pushup', '2026-11-25'), null, 'tek antrenman yetmez');
  p.sessions.push(fakeSession('2026-11-22', [{ exId: 'pushup', sets: d.sets, reps: d.reps }]));
  const pr = evaluate(p, 'pushup', '2026-11-25');
  assert.equal(pr.kind, 'increase'); assert.equal(pr.param, 'reps'); assert.equal(pr.to, d.reps + 2);
  applyProposal(p, pr, true);
  const nd = baseDose(EXERCISE_BY_ID.pushup, p);
  assert.equal(nd.reps, d.reps + 2); assert.equal(nd.sets, d.sets, 'set değişmez');
  assert.equal(evaluate(p, 'pushup', '2026-11-25'), null, 'yeni dozla tekrar kanıt gerekir');
  const y = profile('YHC'), yd = baseDose(EXERCISE_BY_ID['glute-bridge'], y);
  for (const dd of ['2026-11-18', '2026-11-20']) y.sessions.push(fakeSession(dd, [{ exId: 'glute-bridge', sets: yd.sets, reps: yd.reps }]));
  assert.equal(evaluate(y, 'glute-bridge', '2026-11-25'), null);
  y.sessions.push(fakeSession('2026-11-22', [{ exId: 'glute-bridge', sets: yd.sets, reps: yd.reps }]));
  assert.equal(evaluate(y, 'glute-bridge', '2026-11-25').to, yd.reps + 1, 'YHC küçük adım');
});
test('ilerleme: ağırlık artışında tekrar başa döner; çok zor/ağrı/yorgunlukta artış yok', () => {
  const p = profile('YC', (q) => { q.exState['db-row'] = { level: { reps: 15, sets: 4 } }; });
  for (const d of ['2026-11-20', '2026-11-22']) p.sessions.push(fakeSession(d, [{ exId: 'db-row', sets: 4, reps: 15, weight: 5 }]));
  const pr = evaluate(p, 'db-row', '2026-11-25'); assert.equal(pr.param, 'weight'); assert.equal(pr.to, 7.5);
  applyProposal(p, pr, true); assert.equal(baseDose(EXERCISE_BY_ID['db-row'], p).reps, EXERCISE_BY_ID['db-row'].dose.reps);
  const hard = profile('YC'); const d = baseDose(EXERCISE_BY_ID.squat, hard);
  hard.sessions.push(fakeSession('2026-11-22', [{ exId: 'squat', sets: d.sets, reps: d.reps, difficulty: 5 }]));
  assert.equal(evaluate(hard, 'squat', '2026-11-25').kind, 'decrease');
  const tired = profile('YC'); for (const dd of ['2026-11-20', '2026-11-22']) tired.sessions.push(fakeSession(dd, [{ exId: 'squat', sets: d.sets, reps: d.reps }]));
  tired.checkins = { '2026-11-24': { fatigue: 5 }, '2026-11-25': { fatigue: 4 } };
  assert.equal(evaluate(tired, 'squat', '2026-11-25'), null);
  const pain = profile('YC'); pain.sessions.push(fakeSession('2026-11-22', [{ exId: 'squat', sets: d.sets, reps: d.reps, painChange: 'artti' }]));
  assert.equal(evaluate(pain, 'squat', '2026-11-25'), null);
  blockExercise(pain, 'squat', 'test'); assert.ok(pain.exState.squat.blocked);
  assert.equal(generateProposals(pain, '2026-11-25').length, 0);
});
test('istatistik: haftalık seri dinlenme günlerinden etkilenmez, rekorlar ve rozetler', () => {
  const p = profile('YC'); p.info.weeklySessions = 2;
  for (const d of ['2026-11-16', '2026-11-19', '2026-11-23', '2026-11-28']) p.sessions.push(fakeSession(d, [{ exId: 'pushup', sets: 3, reps: 10 }]));
  p.sessions.push(fakeSession('2026-11-30', [{ exId: 'pushup', sets: 1, reps: 14 }]));
  assert.equal(weekStreak(p, '2026-11-30'), 2);
  assert.equal(weekStats(p, '2026-11-30').sessions, 1);
  assert.equal(personalRecords(p).find((r) => r.exId === 'pushup').reps, 14);
  assert.ok(badges(p, '2026-11-30').find((b) => b.id === 's5').earned);
  assert.equal(weekStreak(profile('YHC'), '2026-11-30'), 0);
});
test('ölçüm doğrulama ve eğilim (boş/hatalı veri)', () => {
  assert.ok(validateMeasurement({ date: '2026-11-30' }).length, 'boş reddedilir');
  assert.ok(validateMeasurement({ date: '2026-11-30', weight: '900' }).length);
  const m = { date: '2026-11-30', weight: '72,5', fat: '' }; assert.deepEqual(validateMeasurement(m), []); assert.equal(m.weight, 72.5); assert.ok(!('fat' in m));
  const p = profile('YHC'); p.measurements = [{ id: 1, date: '2026-11-01', weight: 70 }, { id: 2, date: '2026-11-25', weight: 68.5 }, { id: 3, date: '2026-11-28', weight: 99, deleted: true }];
  assert.equal(trend(p, 'weight', 30, '2026-11-30').delta, -1.5);
  assert.equal(trend(p, 'fat', 30, '2026-11-30'), null);
});
test('shadow boxing kombinasyon sırası deterministik', () => {
  const c = [{ code: '1' }, { code: '1-2' }, { code: '1-1-2' }];
  assert.deepEqual(comboSequence(c, 1, 5), comboSequence(c, 1, 5)); assert.equal(comboSequence([], 0, 3).length, 0);
});
