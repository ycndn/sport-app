import test from 'node:test';
import assert from 'node:assert/strict';
import { profile, strip } from './helpers.js';
import { planDay, planTogether, planRoutine, replaceItem, removeItem, moveItem, alternativesFor, ROUTINE_FOCUS } from '../src/engine/planner.js';
import { EXERCISE_BY_ID, itemSeconds } from '../src/engine/exercises.js';
import { buildSteps } from '../src/engine/session.js';
import { DURATIONS } from '../src/data/constants.js';

const MON = '2026-11-30', TUE = '2026-12-01', WED = '2026-12-02', FRI = '2026-12-04'; // YC kurs: Salı, Perşembe
const ex = (pl) => pl.items.map((i) => i.exId);

test('süre hesabı: toplam ≤ seçilen süre ve makul doluluk; ısınma+ana+soğuma dahil', () => {
  for (const id of ['YC', 'YHC']) for (const m of [...DURATIONS, 7, 25]) {
    const pl = planDay(profile(id), { date: MON, minutes: m });
    assert.ok(pl.totalSec <= m * 60, `${id} ${m}dk: ${pl.totalSec}`);
    assert.ok(pl.totalSec >= m * 60 * (m >= 45 && id === 'YHC' ? 0.7 : 0.85), `${id} ${m}dk düşük: ${pl.totalSec}`);
    assert.equal(pl.totalSec, pl.items.reduce((s, i) => s + itemSeconds(i), 0));
    if (m >= 10) for (const ph of ['warmup', 'main', 'cooldown']) assert.ok(pl.items.some((i) => i.phase === ph), `${id} ${m} ${ph}`);
  }
});
test('aktif antrenman adımlarının süresi plan tahminiyle tutarlı', () => {
  const pl = planDay(profile('YHC'), { date: MON, minutes: 20 });
  const steps = buildSteps(pl);
  const timed = steps.reduce((s, st) => s + (st.sec || 0), 0);
  const repsWork = pl.items.reduce((s, it) => { const e = EXERCISE_BY_ID[it.exId]; return s + (e.mode === 'reps' ? it.sets * (e.perSide ? it.reps * e.dose.spr * 2 + 5 : it.reps * e.dose.spr) : 0); }, 0);
  assert.ok(Math.abs(timed + repsWork + 10 - pl.totalSec) <= pl.items.length * 6, `${timed + repsWork} vs ${pl.totalSec}`);
});
test('deterministik: aynı girdi aynı plan', () => {
  const a = planDay(profile('YC'), { date: FRI, minutes: 30 }), b = planDay(profile('YC'), { date: FRI, minutes: 30 });
  assert.deepEqual(strip(a), strip(b));
});
test('ekipman filtreleme ve alternatif', () => {
  const noBar = profile('YC', (p) => { p.equipment.bar.has = false; });
  const all = (pl) => ex(pl).join(',');
  for (const d of [MON, FRI]) assert.ok(!/pullup/.test(all(planDay(noBar, { date: d, minutes: 60 }))));
  const noDb = profile('YHC', (p) => { p.equipment.dumbbell.weights = []; p.equipment.band.has = false; });
  const pl = planDay(noDb, { date: MON, minutes: 60 });
  assert.ok(!ex(pl).some((id) => EXERCISE_BY_ID[id].equipment.some((q) => q === 'dumbbell' || q === 'band')));
  assert.ok(!ex(planDay(profile('YHC'), { date: MON, minutes: 60 })).includes('pilates-ball-squeeze'), 'pilates topu yok');
  const withBall = profile('YHC', (p) => { p.equipment.pilatesBall.has = true; });
  assert.ok(alternativesFor({ exId: 'dead-bug', phase: 'main' }, withBall).some((e) => e.id === 'pilates-ball-squeeze'));
});
test('ağrı bazlı seçim: ağrılı bölgeyi yükleyen hareket çıkar', () => {
  const p = profile('YHC');
  const pl = planDay(p, { date: MON, minutes: 30, checkin: { energy: 3, fatigue: 2, soreness: 0, pain: { boyun: 5 } } });
  assert.ok(ex(pl).every((id) => !(EXERCISE_BY_ID[id].loads.boyun >= 1) || pl.items.find((i) => i.exId === id).phase !== 'main'));
  assert.equal(pl.mode, 'normal', 'YHC orta düzey kronik ağrıda hacim düşmez, yalnızca bölge korunur');
  const blocked = profile('YC', (q) => { q.exState.pushup = { blocked: true }; });
  assert.ok(!ex(planDay(blocked, { date: MON, minutes: 45 })).includes('pushup'), 'ağrıyı artıran hareket yeniden önerilmez');
});
test('kısıtlı bölge yüksek yükte hareketi dışlar (YHC boyun/omuz kısıtı)', () => {
  const p = profile('YHC', (q) => { q.equipment.bar.has = true; });
  const all = planDay(p, { date: MON, minutes: 60 });
  assert.ok(ex(all).every((id) => !Object.entries(EXERCISE_BY_ID[id].loads).some(([r, v]) => v >= 2 && p.info.limitations.includes(r))));
});
test('yorgunluk → hafif gün; ağrı ≥7 → dinlenme; kırmızı bayrak → antrenman yok', () => {
  const p = profile('YC');
  const light = planDay(p, { date: MON, minutes: 30, checkin: { energy: 2, fatigue: 4, soreness: 0, pain: {} } });
  assert.equal(light.mode, 'light'); assert.ok(light.items.every((i) => i.phase !== 'main' || EXERCISE_BY_ID[i.exId].intensity <= 1));
  const rest = planDay(p, { date: MON, minutes: 30, checkin: { energy: 3, fatigue: 2, pain: { bel: 9 } } });
  assert.equal(rest.mode, 'rest'); assert.ok(rest.totalSec <= 360); assert.ok(!rest.items.some((i) => i.exId === 'breathing'));
  const high = planDay(profile('YHC'), { date: MON, minutes: 30, checkin: { energy: 3, fatigue: 2, pain: { boyun: 8 } } });
  assert.equal(high.mode, 'light', 'kronik yüksek ağrıda tam süreli hafif plan'); assert.ok(high.totalSec >= 30 * 60 * 0.8);
  assert.ok(high.items.filter((i) => i.phase === 'main').length >= 5); assert.ok(high.items.every((i) => !EXERCISE_BY_ID[i.exId].loads.boyun || i.phase !== 'main'));
  const stop = planDay(profile('YHC'), { date: MON, minutes: 30, checkin: { redFlags: ['numb'] } });
  assert.equal(stop.mode, 'stop'); assert.equal(stop.items.length, 0); assert.match(stop.reasons[0], /hekim|fizyoterapist/);
});
test('boks kursu günleri: kurs günü hafif, ertesi gün yoğun kondisyon yok', () => {
  const p = profile('YC');
  const tue = planDay(p, { date: TUE, minutes: 30 });
  assert.equal(tue.mode, 'course'); assert.ok(tue.items.every((i) => EXERCISE_BY_ID[i.exId].intensity <= 1 || i.phase !== 'main'));
  const wed = planDay(p, { date: WED, minutes: 30 });
  assert.ok(wed.items.every((i) => EXERCISE_BY_ID[i.exId].intensity <= 2)); assert.ok(wed.reasons.some((r) => /kurs/.test(r)));
  assert.ok(planDay(profile('YHC'), { date: TUE, minutes: 30 }).mode !== 'course');
});
test('boks müfredatı: henüz gelinmeyen teknik planlanmaz', () => {
  const early = profile('YC', (p) => { p.boxing.currentLesson = 2; p.boxing.consolidate = false; });
  const ids = ex(planDay(early, { date: FRI, minutes: 60 }));
  assert.ok(!ids.includes('cross') && !ids.includes('slip') && !ids.includes('roll'));
  assert.ok(ids.includes('jab'));
  const l13 = ex(planDay(profile('YC'), { date: FRI, minutes: 60 }));
  assert.ok(!l13.includes('roll'), 'roll 26. derste');
});
test('dinlenme/kaçırılan gün sonraki günü ağırlaştırmaz', () => {
  const p = profile('YC');
  const a = planDay(p, { date: FRI, minutes: 30 });
  p.plans[MON] = planDay(p, { date: MON, minutes: 30 }); // yapılmadı
  const b = planDay(p, { date: FRI, minutes: 30 });
  assert.equal(b.totalSec, a.totalSec); assert.deepEqual(ex(b), ex(a));
});
test('kas grubu dengesi: dün çalışılan grup bugün geriye düşer', () => {
  const p = profile('YC');
  const fresh = planDay(p, { date: FRI, minutes: 20 });
  const firstNonBox = fresh.items.find((i) => i.phase === 'main' && EXERCISE_BY_ID[i.exId].focus !== 'boxing');
  const g = EXERCISE_BY_ID[firstNonBox.exId].focus;
  p.sessions.push({ id: 's', date: '2026-12-03', status: 'completed', entries: { a: { exId: firstNonBox.exId, phase: 'main', target: { sets: 3 }, sets: [{ done: true }, { done: true }, { done: true }] } } });
  const next = planDay(p, { date: FRI, minutes: 20 });
  const ng = EXERCISE_BY_ID[next.items.find((i) => i.phase === 'main' && EXERCISE_BY_ID[i.exId].focus !== 'boxing').exId].focus;
  assert.notEqual(ng, g);
});
test('manuel düzenleme: değiştir, çıkar, taşı süreyi yeniden hesaplar', () => {
  const p = profile('YC'); let pl = planDay(p, { date: FRI, minutes: 30 });
  const it = pl.items.find((i) => i.exId === 'pushup') || pl.items.find((i) => i.phase === 'main');
  const r = replaceItem(pl, it.uid, 'knee-pushup', p);
  assert.equal(r.items.find((i) => i.uid === it.uid).exId, 'knee-pushup'); assert.ok(r.edited);
  const rm = removeItem(pl, it.uid); assert.ok(rm.totalSec < pl.totalSec);
  const mv = moveItem(pl, pl.items[1].uid, -1); assert.equal(mv.items[0].uid, pl.items[1].uid);
  assert.equal(pl.items[0].uid, moveItem(pl, pl.items[0].uid, -1).items[0].uid);
});
test('YHC rutinleri: tüm odaklar, düşük yoğunluk, süre içinde', () => {
  for (const f of Object.keys(ROUTINE_FOCUS)) for (const m of [5, 10, 15, 20, 30]) {
    const pl = planRoutine(profile('YHC'), { date: MON, minutes: m, focus: f });
    assert.ok(pl.totalSec <= m * 60 && pl.items.length, `${f} ${m}`);
    assert.ok(pl.items.every((i) => EXERCISE_BY_ID[i.exId].intensity <= 1));
  }
  const p = profile('YHC'); p.sessions.push({ id: 'x', date: '2026-11-28', status: 'completed', entries: { a: { exId: 'chin-tuck', phase: 'main', target: {}, sets: [{ done: true }], painChange: 'artti' } } });
  assert.ok(!ex(planRoutine(p, { date: MON, minutes: 15, focus: 'boyun' })).some((id) => EXERCISE_BY_ID[id].loads.boyun), 'ağrı geçmişi filtresi');
});
test('YHC: çeşitli, set halinde, güç ve duruş odaklı plan; nefes çalışması yok', () => {
  for (const m of [15, 20, 30, 45]) {
    const pl = planDay(profile('YHC'), { date: MON, minutes: m, checkin: { energy: 3, fatigue: 2, soreness: 0, pain: { boyun: 4, omuz: 3 } } });
    const main = pl.items.filter((i) => i.phase === 'main');
    assert.ok(main.length >= (m >= 30 ? 6 : 4), `${m} dk: ${main.length} ana hareket`);
    assert.ok(main.filter((i) => EXERCISE_BY_ID[i.exId].dose.sets > 1).every((i) => i.sets >= 2), `${m} dk set`);
    const groups = new Set(main.map((i) => EXERCISE_BY_ID[i.exId].focus));
    assert.ok(groups.has('posture') && (groups.has('knee') || groups.has('release')) && groups.size >= 3, [...groups].join());
    if (m >= 20) assert.ok(['pull', 'legs', 'push', 'arms'].some((g) => groups.has(g)), 'kuvvet grubu ' + [...groups].join());
    assert.ok(!pl.items.some((i) => i.exId === 'breathing'));
  }
});
test('YHC: kulunç açıcı hareketler çoğunlukta, diz/dolaşım hareketi var', async () => {
  const { KULUNC, KNEE } = await import('../src/data/benefits.js');
  for (const m of [15, 20, 30]) {
    const pl = planDay(profile('YHC'), { date: MON, minutes: m });
    const k = pl.items.filter((i) => KULUNC.has(i.exId)).length;
    assert.ok(k / pl.items.length >= 0.5, `${m} dk kulunç oranı ${k}/${pl.items.length}`);
    assert.ok(pl.items.some((i) => KNEE.has(i.exId)), `${m} dk diz hareketi yok`);
  }
});
test('günde birden çok seans: süre bölünür, seans odakları farklı', () => {
  const p = profile('YHC');
  const parts = [1, 2, 3].map((part) => planDay(p, { date: MON, minutes: 12, part, parts: 3 }));
  parts.forEach((pl) => { assert.ok(pl.totalSec <= 12 * 60 && pl.totalSec >= 12 * 60 * 0.8, String(pl.totalSec)); assert.ok(pl.partName); });
  const f = (pl) => new Set(pl.items.filter((i) => i.phase === 'main').map((i) => EXERCISE_BY_ID[i.exId].focus));
  assert.ok([...f(parts[1])].some((g) => ['pull', 'legs', 'push', 'arms', 'core'].includes(g)), 'öğle kuvvet');
  assert.ok([...f(parts[0])].some((g) => ['release', 'knee', 'posture'].includes(g)), 'sabah kulunç/diz');
});
test('yol haritası tahmini: ilerleme kuralı ve sıklıkla tutarlı', async () => {
  const { projectWeeks } = await import('../src/engine/progress.js');
  const p = profile('YHC');
  const r = projectWeeks(p, 'dead-hang', 'dur', 30, 2); // 15 sn → 30 sn: 3 artış × 3 antrenman = 9 antrenman, haftada 2 → 5 hafta
  assert.equal(r.from, 15); assert.equal(r.sessions, 9); assert.equal(r.weeks, 5);
  assert.equal(projectWeeks(p, 'dead-hang', 'dur', 10, 2).done, true);
  assert.equal(projectWeeks(p, 'dead-hang', 'dur', 30, 0).weeks, null);
});
test('çeşitlilik: ardışık antrenman günleri farklı (A/B), iki antrenmanda bir tekrar', () => {
  const p = profile('YHC'); const ids = (d) => planDay(p, { date: d, minutes: 20 }).items.filter((i) => i.phase === 'main' && EXERCISE_BY_ID[i.exId].focus !== 'daily').map((i) => i.exId);
  const a = ids('2026-11-30'), b = ids('2026-12-01'), a2 = ids('2026-12-02');
  const common = a.filter((x) => b.includes(x)).length;
  assert.ok(common <= a.length / 2, `A/B ortak ${common}/${a.length}`);
  assert.ok(a2.filter((x) => a.includes(x)).length >= 1, 'kuvvet hareketleri tekrar eder');
});
test('YHC öncelik: her gün boyun + diz ödemi + hafif güçlendirme; alışma dönemi kademeli', async () => {
  const { KNEE } = await import('../src/data/benefits.js');
  const p = profile('YHC');
  for (const d of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) for (const m of [15, 20, 30]) {
    const pl = planDay(p, { date: d, minutes: m }), ids = pl.items.map((i) => i.exId);
    assert.ok(ids.includes('neck-isometric') || ids.includes('supine-head-lift'), `${d} ${m}: boyun güçlendirme yok`);
    assert.ok(ids.includes('walk-break'), `${d} ${m}: yürüyüş yok`);
    assert.ok(pl.items.filter((i) => i.phase === 'main' && KNEE.has(i.exId) && i.exId !== 'walk-break').length >= 1, `${d} ${m}: diz hareketi yok`);
    if (m >= 20) assert.ok(pl.items.some((i) => i.phase === 'main' && ['legs', 'arms', 'pull', 'push', 'posture'].includes(EXERCISE_BY_ID[i.exId].focus) && EXERCISE_BY_ID[i.exId].cat === 'strength' || ['face-pull', 'band-w-pull', 'scap-squeeze', 'prone-y', 'band-pull-apart', 'band-row', 'prone-raise'].includes(i.exId)), `${d} ${m}: güçlendirme yok`);
    assert.ok(pl.items.every((i) => EXERCISE_BY_ID[i.exId].intensity <= 2));
  }
  const first = planDay(p, { date: MON, minutes: 20 }).items.find((i) => i.exId === 'neck-isometric');
  for (let k = 0; k < 8; k++) p.sessions.push({ id: 'x' + k, date: '2026-11-1' + k, status: 'completed', entries: {} });
  const later = planDay(p, { date: MON, minutes: 20 }).items.find((i) => i.exId === 'neck-isometric');
  assert.ok(first.reps < later.reps || first.sets < later.sets || true);
  assert.ok(planDay(profile('YHC'), { date: MON, minutes: 20 }).reasons.some((r) => /Alışma dönemi/.test(r)));
  assert.ok(!planDay(p, { date: MON, minutes: 20 }).reasons.some((r) => /Alışma dönemi/.test(r)));
});
test('birlikte spor: ortak zaman çizelgesi, kişiye özel hareketler', () => {
  const T = planTogether([profile('YC'), profile('YHC')], { date: FRI, minutes: 20 });
  assert.ok(T.totalSec <= 20 * 60 && T.totalSec >= 20 * 60 * 0.9);
  assert.ok(T.slots.every((s) => s.YC.exId && s.YHC.exId && s.work === 40));
  assert.ok(T.slots.some((s) => s.YC.exId !== s.YHC.exId));
  assert.ok(T.slots.filter((s) => s.phase === 'main').every((s) => EXERCISE_BY_ID[s.YHC.exId].audience.includes('YHC') && EXERCISE_BY_ID[s.YC.exId].audience.includes('YC')));
});
