// YHC — Mobilite ve Pilates: 5–30 dk düşük yoğunluklu rutinler, bölgesel odak, ağrı geçmişine göre filtre.
import { esc, confirmBox } from '../dom.js';
import { planRoutine, ROUTINE_FOCUS } from '../../engine/planner.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';
import { doseText, thumb, planSummary } from '../fmt.js';

let mins = 10, focus = 'kulunc';
export function render(app, main) {
  const p = app.p, d = app.today();
  const plan = planRoutine(p, { date: d, minutes: mins, focus, checkin: p.checkins[d] || null });
  main.innerHTML = `<p class="muted">Zorlamadan, kontrollü hareket. Hafif gerilme normaldir; keskin ya da artan ağrı değildir.</p>
    <div class="card"><h3>Süre</h3><div class="chips" style="margin-top:8px">${[5, 10, 15, 20, 30].map((m) => `<button class="chip ${m === mins ? 'on' : ''}" data-m="${m}">${m} dk</button>`).join('')}</div>
      <h3 style="margin-top:12px">Odak</h3><div class="chips" style="margin-top:8px">${Object.entries(ROUTINE_FOCUS).map(([k, f]) => `<button class="chip ${k === focus ? 'on' : ''}" data-f="${k}">${esc(f.label)}</button>`).join('')}</div></div>
    ${plan.mode === 'stop' ? `<div class="note bad">${esc(plan.reasons[0])}</div>` : `
    <div class="card"><div class="row between"><h3>Rutin</h3><span class="muted small">${esc(planSummary(plan))}</span></div>
      <ul class="list">${plan.items.map((it) => `<li>${thumb(EXERCISE_BY_ID[it.exId])}<a class="grow" href="#/hareket/${it.exId}" style="color:inherit;text-decoration:none"><b>${esc(EXERCISE_BY_ID[it.exId].name)}</b><div class="muted small">${esc(doseText(it))}</div></a></li>`).join('')}</ul>
      <ul class="small muted" style="padding-left:18px">${plan.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
    <button class="btn big primary" data-a="go">▶ Rutini başlat</button>`}
    <div class="note small" style="margin-top:12px">Boyun ve eklem ağrıların için hekim/fizyoterapist değerlendirmesi öneririz. Uyuşma, güç kaybı, baş dönmesi veya yayılan ağrıda dur.</div>`;
  main.onclick = async (e) => {
    const m = e.target.closest('[data-m]'), f = e.target.closest('[data-f]'), a = e.target.closest('[data-a]');
    if (m) { mins = +m.dataset.m; render(app, main); }
    if (f) { focus = f.dataset.f; render(app, main); }
    if (a) {
      if (p.active) return app.toast('Önce yarım kalan antrenmanı bitir');
      const cur = app.plan(d);
      if (cur && cur.status !== 'done' && !(await confirmBox('Bugünkü plan bu rutinle değiştirilsin mi?', 'Değiştir'))) return;
      app.savePlan(plan); app.go('#/run');
    }
  };
}
