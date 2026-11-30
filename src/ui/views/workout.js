// Günlük plan görünümü: program ayarı (bir kez seçilir), günün TÜM seansları ve hareketleri, gün gezinme,
// manuel düzenleme (değiştir/çıkar/sırala/set), başlatma, dinlenme olarak işaretleme.
import { esc, modal, confirmBox } from '../dom.js';
import { fmtDay, fmtDur, addDays, weekday } from '../../engine/dates.js';
import { planDay, alternativesFor, replaceItem, removeItem, moveItem, setItemSets, partKey } from '../../engine/planner.js';
import { BENEFITS } from '../../data/benefits.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';
import { DURATIONS, DAY_NAMES } from '../../data/constants.js';
import { doseText, thumb, PHASE, modeTag, fmtMin } from '../fmt.js';

export function openProgramSettings(app, then) {
  const I = app.p.info;
  const st = { parts: app.parts, min: app.sessionMinutes, days: new Set(I.days || []) };
  const draw = (sh) => {
    sh.querySelectorAll('[data-act="parts"]').forEach((b) => b.classList.toggle('on', +b.dataset.v === st.parts));
    sh.querySelectorAll('[data-act="min"]').forEach((b) => b.classList.toggle('on', +b.dataset.v === st.min));
    sh.querySelectorAll('[data-act="day"]').forEach((b) => b.classList.toggle('on', st.days.has(+b.dataset.v)));
    sh.querySelector('#psum').textContent = `Günde ${st.parts} seans × ${st.min} dk = günde ${st.parts * st.min} dk · haftada ${st.days.size} gün`;
  };
  const m = modal(`<h2>Program ayarı</h2><p class="muted small">Bir kez seç; tüm günlerin planı buna göre hazırlanır. İstediğin zaman değiştirebilirsin.</p>
    <label class="f">Günde kaç seans?</label><div class="chips">${[1, 2, 3].map((n) => `<button class="chip" data-act="parts" data-v="${n}">${n} seans</button>`).join('')}</div>
    <label class="f">Seans başına süre (dk)</label><div class="chips">${DURATIONS.map((v) => `<button class="chip" data-act="min" data-v="${v}">${v}</button>`).join('')}</div>
    <label class="f">Hangi günler?</label><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="chip" data-act="day" data-v="${d}">${DAY_NAMES[d].slice(0, 3)}</button>`).join('')}<button class="chip" data-act="all">Her gün</button></div>
    <p class="note small" id="psum" style="margin-top:12px"></p>
    <div class="row" style="margin-top:12px"><button class="btn grow" data-act="close">Vazgeç</button><button class="btn primary grow" data-act="save">Kaydet ve planla</button></div>`,
  (act, b, sh) => {
    if (act === 'parts') st.parts = +b.dataset.v;
    if (act === 'min') st.min = +b.dataset.v;
    if (act === 'day') { const d = +b.dataset.v; st.days.has(d) ? st.days.delete(d) : st.days.add(d); }
    if (act === 'all') st.days = new Set([0, 1, 2, 3, 4, 5, 6]);
    if (act === 'save') {
      if (!st.days.size) { app.toast('En az bir gün seç'); return; }
      app.update((pp) => {
        Object.assign(pp.info, { sessionsPerDay: st.parts, sessionMinutes: st.min, dailyMinutes: st.parts * st.min, days: [...st.days].sort() });
        // bugünden itibaren düzenlenmemiş ve yapılmamış planları yeni ayara göre yeniden oluşturmak için sil
        for (const k of Object.keys(pp.plans)) if (k.slice(0, 10) >= app.today() && !pp.plans[k].edited && !pp.plans[k].status) delete pp.plans[k];
      }, { meta: true });
      app.toast('Program güncellendi'); then?.(); return true;
    }
    draw(sh);
  });
  draw(m.el);
}

export function render(app, main, params) {
  const p = app.p, date = /^\d{4}-\d{2}-\d{2}$/.test(params[0] || '') ? params[0] : app.today();
  const isToday = date === app.today(), past = date < app.today(), parts = app.parts, wd = weekday(date);
  const offDay = !(p.info.days || []).includes(wd) && !(p.id === 'YC' && (p.info.courseDays || []).includes(wd));
  const stored = Array.from({ length: parts }, (_, i) => app.plan(date, i + 1));
  const plans = offDay && !stored.some(Boolean) ? [] : stored.map((pl, i) => pl || (past ? null : app.ensurePlan(date, { part: i + 1 }))).filter(Boolean);
  const ck = p.checkins[date];
  const save = (pl) => { app.savePlan(pl); app.render(); };
  const total = plans.reduce((s, pl) => s + (pl.status === 'skipped' ? 0 : pl.totalSec), 0);

  const itemsHtml = (pl, phase) => pl.items.filter((i) => i.phase === phase).map((it) => {
    const ex = EXERCISE_BY_ID[it.exId];
    return `<li data-uid="${it.uid}" data-part="${pl.part || 1}">${thumb(ex)}<div class="grow"><a href="#/hareket/${ex.id}" style="color:inherit;font-weight:650;text-decoration:none">${esc(ex.name)}</a>
      <div class="muted small">${esc(doseText(it))} · ~${fmtDur(it.estSec)}</div>${BENEFITS[ex.id] && phase === 'main' ? `<div class="small" style="color:var(--accent)">${esc(BENEFITS[ex.id])}</div>` : ''}${it.sub ? `<div class="small" style="color:var(--warn)">${esc(EXERCISE_BY_ID[it.sub]?.name)} yerine</div>` : ''}</div>
      ${past ? '' : `<button class="icon-btn" data-a="menu" aria-label="${esc(ex.name)} seçenekleri">⋯</button>`}</li>`;
  }).join('');
  const partHtml = (pl) => {
    const name = pl.partName ? pl.partName + ' seansı' : 'Antrenman';
    if (pl.mode === 'stop') return `<div class="card" style="border-color:var(--bad)"><h2>Antrenman önerilmiyor</h2><p>${esc(pl.reasons[0])}</p></div>`;
    return `<div class="card" data-part="${pl.part || 1}"><div class="row between"><h2>${esc(name)}</h2><span class="small muted">~${fmtMin(pl.totalSec)} ${modeTag(pl.mode)}${pl.status === 'done' ? ' <span class="tag ok">✓ Yapıldı</span>' : ''}</span></div>
      ${pl.status === 'skipped' ? '<p class="note small" style="margin-top:8px">Dinlenme olarak işaretlendi. Kaçırılan seans sonraki günlere yük eklemez.</p>' : ''}
      ${['warmup', 'main', 'cooldown'].map((ph) => pl.items.some((i) => i.phase === ph) ? `<h3 class="small muted" style="margin:12px 0 0;text-transform:uppercase;letter-spacing:.04em">${PHASE[ph]}</h3><ul class="list">${itemsHtml(pl, ph)}</ul>` : '').join('')}
      ${past ? '' : `<div class="row wrap" style="margin-top:10px">${isToday && pl.status !== 'skipped' && pl.status !== 'done' ? `<button class="btn primary" data-a="start">▶ ${esc(name)} başlat</button>` : ''}
        <button class="btn sm" data-a="regen">Yeniden oluştur</button>${pl.status === 'skipped' ? '<button class="btn sm" data-a="unskip">Geri al</button>' : pl.status !== 'done' ? '<button class="btn sm" data-a="skip">Bu seansı atla</button>' : ''}</div>`}</div>`;
  };

  main.innerHTML = `
  <div class="row between" style="margin-bottom:6px"><a class="btn sm" href="#/antrenman/${addDays(date, -1)}">‹ Önceki gün</a>${isToday ? '<span class="tag acc">Bugün</span>' : '<a class="btn sm" href="#/antrenman">Bugün</a>'}<a class="btn sm primary" href="#/antrenman/${addDays(date, 1)}">Sonraki gün ›</a></div>
  <h1 style="font-size:1.35rem">${esc(fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>
  <p class="muted small">${plans.length ? `${plans.length} seans · toplam ~${fmtMin(total)}${!isToday && !past ? ' · taslak (o gün girdiğin duruma göre güncellenir)' : ''}` : offDay ? 'Dinlenme günü' : ''}</p>
  <div class="card flat"><div class="row between"><div class="small"><b>Program ayarın:</b> günde ${parts} seans × ${app.sessionMinutes} dk · ${(p.info.days || []).length === 7 ? 'her gün' : (p.info.days || []).map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')}</div><button class="btn sm" data-a="settings">Değiştir</button></div>
    ${isToday ? `<div class="row between" style="margin-top:10px"><span class="small muted">${ck ? `Bugünkü durum: enerji ${ck.energy}/5 · yorgunluk ${ck.fatigue}/5${Object.keys(ck.pain || {}).length ? ' · ağrı kaydı var' : ''}` : 'Bugünkü durumunu girersen plan ağrı ve yorgunluğa göre ayarlanır.'}</span><button class="btn sm" data-a="checkin">${ck ? 'Güncelle' : 'Durum gir'}</button></div>` : ''}</div>
  ${!plans.length ? `<div class="card">${offDay ? '<h2>Dinlenme günü</h2><p class="muted">Bu gün programında yok. Kaslar dinlenme günlerinde güçlenir.</p>' : '<p class="muted">Bu gün için kayıt yok.</p>'}${!past ? '<button class="btn" data-a="create">Yine de bu güne plan oluştur</button>' : ''}</div>` : plans.map(partHtml).join('')}
  ${plans[0]?.reasons?.length ? `<details class="card flat"><summary>Neden bu plan?</summary><ul class="small" style="margin:8px 0 0;padding-left:18px">${plans[0].reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></details>` : ''}
  <div class="row between" style="margin-top:8px"><a class="btn sm" href="#/antrenman/${addDays(date, -1)}">‹ Önceki gün</a><a class="btn sm primary" href="#/antrenman/${addDays(date, 1)}">Sonraki gün ›</a></div>
  <div class="grid2" style="margin-top:16px">${p.id === 'YC' ? `<a class="btn" href="#/boks">🥊 Boks Akademisi</a>` : `<a class="btn" href="#/mobilite">🧘 Mobilite &amp; Pilates</a>`}<a class="btn" href="#/birlikte">👥 Birlikte spor</a></div>`;

  const planOf = (el) => { const k = +(el.closest('[data-part]')?.dataset.part || 1); return plans.find((x) => (x.part || 1) === k); };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, uid = b.closest('[data-uid]')?.dataset.uid, plan = planOf(b);
    if (a === 'settings') return openProgramSettings(app, () => app.render());
    if (a === 'checkin') return app.checkin();
    if (a === 'create') { for (let k = 1; k <= parts; k++) app.savePlan(planDay(p, { date, minutes: app.sessionMinutes, checkin: p.checkins[date] || null, part: k, parts })); return app.render(); }
    if (!plan) return;
    if (a === 'start') return app.go('#/run/' + (plan.part || 1));
    if (a === 'regen') {
      if (plan.edited && !(await confirmBox('Elle yaptığın değişiklikler silinip seans yeniden oluşturulsun mu?', 'Yeniden oluştur'))) return;
      return save(planDay(p, { date, minutes: plan.minutes, checkin: p.checkins[date] || null, part: plan.part || 1, parts }));
    }
    if (a === 'skip') { plan.status = 'skipped'; return save(plan); }
    if (a === 'unskip') { delete plan.status; return save(plan); }
    if (a === 'menu') {
      const it = plan.items.find((x) => x.uid === uid), ex = EXERCISE_BY_ID[it.exId];
      const alts = alternativesFor(it, p, { pain: p.checkins[date]?.pain || {} });
      modal(`<h2>${esc(ex.name)}</h2><p class="muted small">${esc(doseText(it))}</p>
        <div class="row" style="margin:10px 0"><span class="grow">Set sayısı</span><div class="stepper"><button data-act="sets" data-d="-1" aria-label="Azalt">−</button><output>${it.sets}</output><button data-act="sets" data-d="1" aria-label="Artır">+</button></div></div>
        <div class="row wrap"><button class="btn sm" data-act="up">↑ Yukarı</button><button class="btn sm" data-act="down">↓ Aşağı</button><button class="btn sm danger" data-act="rm">Çıkar</button><a class="btn sm" href="#/hareket/${ex.id}">Nasıl yapılır?</a></div>
        <h3 style="margin-top:16px">Değiştir</h3>${alts.length ? `<ul class="list">${alts.map((x) => `<li>${thumb(x)}<span class="grow">${esc(x.name)}${BENEFITS[x.id] ? `<br><span class="muted small">${esc(BENEFITS[x.id])}</span>` : ''}</span><button class="btn sm" data-act="rep" data-id="${x.id}">Seç</button></li>`).join('')}</ul>` : '<p class="muted small">Uygun alternatif yok.</p>'}
        <button class="btn" data-act="close" style="width:100%;margin-top:12px">Kapat</button>`,
      (act, bb) => {
        if (act === 'sets') { save(setItemSets(plan, uid, it.sets + +bb.dataset.d)); return true; }
        if (act === 'up' || act === 'down') { save(moveItem(plan, uid, act === 'up' ? -1 : 1)); return true; }
        if (act === 'rm') { save(removeItem(plan, uid)); return true; }
        if (act === 'rep') { save(replaceItem(plan, uid, bb.dataset.id, p)); return true; }
      });
    }
  };
  void partKey;
}
