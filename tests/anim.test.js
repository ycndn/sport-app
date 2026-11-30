import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID, animOf } from '../src/data/exercises.js';
import { validateAnim, ik2, dist, sample, BONES } from '../src/engine/skeleton.js';
import { frameMarkup, tracePaths } from '../src/ui/animator.js';
import { EQUIPMENT, REGIONS, CATEGORIES } from '../src/data/constants.js';

test('her animasyon biyomekanik doğrulamadan geçer (kemik boyu, IK erişimi, zemin teması)', () => {
  for (const ex of EXERCISES) if (ex.anim) {
    assert.equal(ex.anim.verified, true, ex.id + ' doğrulanmış işaretli değil');
    const r = validateAnim(ex.anim, 120);
    assert.ok(r.ok, `${ex.id}: ${r.errors.join(' | ')}`);
  }
});
test('animasyonlu hareket sayısı ilk hedefi karşılar ve iki kullanıcıya dağılır', () => {
  const anim = EXERCISES.filter((e) => animOf(e));
  assert.ok(anim.length >= 15);
  assert.ok(anim.filter((e) => e.audience.includes('YC')).length >= 10);
  assert.ok(anim.filter((e) => e.audience.includes('YHC')).length >= 10);
});
test('animasyonsuz hareketler gerekçe/yönlendirme taşır (doğrulanmamış animasyon gösterilmez)', () => {
  for (const ex of EXERCISES) if (!ex.anim) assert.ok(ex.animNote || EXERCISE_BY_ID[ex.animRef]?.anim, ex.id);
});
test('egzersiz şeması eksiksiz ve referanslar geçerli', () => {
  const eq = new Set(EQUIPMENT.map((e) => e.id)), ids = new Set();
  for (const e of EXERCISES) {
    assert.ok(!ids.has(e.id), 'tekrarlı id ' + e.id); ids.add(e.id);
    for (const k of ['name', 'cat', 'setup', 'breath']) assert.ok(e[k], `${e.id}.${k}`);
    assert.ok(CATEGORIES[e.cat], e.id + ' kategori');
    for (const k of ['steps', 'mistakes', 'safety', 'muscles', 'phases', 'audience']) assert.ok(Array.isArray(e[k]) && (k === 'safety' || e[k].length), `${e.id}.${k}`);
    e.equipment.forEach((q) => assert.ok(eq.has(q), `${e.id} ekipman ${q}`));
    Object.keys(e.loads).forEach((r) => assert.ok(REGIONS[r], `${e.id} bölge ${r}`));
    [...(e.easier || []), ...(e.harder || []), ...(e.alt || [])].forEach((x) => assert.ok(EXERCISE_BY_ID[x], `${e.id} → ${x}`));
    assert.ok(e.mode === 'reps' ? e.dose.reps && e.dose.spr && e.limits.reps : e.dose.dur && e.limits.dur, e.id + ' doz');
  }
});
test('IK: erişilebilir hedefte uç nokta hedefe oturur, kemik boyları korunur', () => {
  const s = ik2([0, 0], [30, 20], 29, 26, 1);
  assert.ok(dist(s.end, [30, 20]) < 1e-6); assert.ok(Math.abs(dist([0, 0], s.mid) - 29) < 1e-9); assert.ok(s.reach);
  assert.equal(ik2([0, 0], [100, 0], 29, 26).reach, false);
});
test('çizici geçerli SVG üretir (NaN yok), iz yolları oluşur, döngü sürekli', () => {
  for (const ex of EXERCISES) { const a = animOf(ex); if (!a) continue;
    for (const t of [0, 0.33, 0.66, 0.999]) assert.ok(!/NaN|undefined/.test(frameMarkup(a, t, { traces: tracePaths(a) })), ex.id);
    const j0 = sample(a, 0).J, j1 = sample(a, 0.99999).J; // t=1'e yaklaşırken t=0'a döner
    assert.ok(dist(j0.head, j1.head) < 2, ex.id + ' döngü kopuk');
  }
  void BONES;
});
