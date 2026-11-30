// Antrenman planı: süre seçimi, gerekçeler, manuel düzenleme (değiştir/taşı/atla/sırala), başlatma.
import { esc, modal, confirmBox } from '../dom.js';
import { fmtDay, fmtDur, addDays, weekday } from '../../engine/dates.js';
import { planDay, alternativesFor, replaceItem, removeItem, moveItem, setItemSets, partKey } from '../../engine/planner.js';
import { BENEFITS } from '../../data/benefits.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';
import { DURATIONS } from '../../data/constants.js';
import { doseText, thumb, PHASE, modeTag, planSummary } from '../fmt.js';

export function render(app, main, params) {
  const p = app.p, date = /^\d{4}-\d{2}-\d{2}$/.test(params[0] || '') ? params[0] : app.today();
  const isToday = date === app.today(), parts = app.parts, part = Math.min(parts, Math.max(1, +params[1] || 1));
  const offDay = !(p.info.days || []).includes(weekday(date)) && !(p.id === 'YC' && (p.info.courseDays || []).includes(weekday(date)));
  let plan = app.plan(date, part);
  if (!plan && date >= app.today() && !offDay) plan = app.ensurePlan(date, { part });
  const key = partKey(date, part);
  const ck = p.checkins[date];
  const save = (pl) => { app.savePlan(pl); app.render(); };

  const items = (phase) => plan.items.filter((i) => i.phase === phase).map((it) => {
    const ex = EXERCISE_BY_ID[it.exId];
    return `<li data-uid="${it.uid}">${thumb(ex)}<div class="grow"><a href="#/hareket/${ex.id}" style="color:inherit;font-weight:650;text-decoration:none">${esc(ex.name)}</a>
      <div class="muted small">${esc(doseText(it))} · ~${fmtDur(it.estSec)}</div>${BENEFITS[ex.id] && it.phase === 'main' ? `<div class="small" style="color:var(--accent)">${esc(BENEFITS[ex.id])}</div>` : ''}${it.sub ? `<div class="small" style="color:var(--warn)">${esc(EXERCISE_BY_ID[it.sub]?.name)} yerine</div>` : ''}</div>
      <button class="icon-btn" data-a="menu" aria-label="${esc(ex.name)} seçenekleri">⋯</button></li>`;
  }).join('');

  main.innerHTML = `
  <div class="row between" style="margin-bottom:6px"><a class="btn sm" href="#/antrenman/${addDays(date, -1)}" aria-label="Önceki gün">‹ Önceki gün</a>${isToday ? '' : '<a class="btn sm" href="#/antrenman">Bugün</a>'}<a class="btn sm primary" href="#/antrenman/${addDays(date, 1)}" aria-label="Sonraki gün">Sonraki gün ›</a></div>
  <div class="row between"><div><h1 style="font-size:1.3rem">${esc(fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h1>${plan ? `<p class="muted small">${esc(planSummary(plan))}</p>` : ''}</div>${plan ? modeTag(plan.mode) : ''}</div>
  ${plan?.status === 'skipped' ? `<div class="note">Bu gün dinlenme olarak işaretlendi. Kaçırılan antrenman sonraki günlere yük olarak eklenmez.</div>` : ''}
  <div class="card"><div class="row between"><h3>Günde kaç seans?</h3><div class="seg">${[1, 2, 3].map((n) => `<button data-a="parts" data-v="${n}" class="${parts === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    ${parts > 1 ? `<div class="chips" style="margin-top:10px">${Array.from({ length: parts }, (_, i) => { const pl = app.p.plans[partKey(date, i + 1)]; return `<a class="chip ${i + 1 === part ? 'on' : ''}" style="display:inline-flex;align-items:center;text-decoration:none" href="#/antrenman/${date}/${i + 1}">${esc(pl?.partName || (i + 1) + '. seans')}${pl?.status === 'done' ? ' ✓' : ''}</a>`; }).join('')}</div>` : ''}</div>
  <div class="card"><h3>Süre${parts > 1 ? ' (bu seans)' : ''}</h3><p class="muted small">Isınma, dinlenme ve soğuma bu süreye dahildir.</p>
    <div class="chips" style="margin-top:8px">${DURATIONS.map((m) => `<button class="chip ${plan?.minutes === m ? 'on' : ''}" data-a="min" data-v="${m}">${m} dk</button>`).join('')}
    <input type="number" inputmode="numeric" min="3" max="180" placeholder="Özel" id="cmin" style="width:90px;min-height:38px" value="${plan && !DURATIONS.includes(plan.minutes) ? plan.minutes : ''}" aria-label="Özel süre"><button class="chip" data-a="cmin">Uygula</button></div>
    ${isToday ? `<div class="row between" style="margin-top:12px"><span class="small muted">${ck ? `Enerji ${ck.energy}/5 · Yorgunluk ${ck.fatigue}/5${Object.keys(ck.pain || {}).length ? ' · ağrı kaydı var' : ''}` : 'Günlük durum girilmedi'}</span><button class="btn sm" data-a="checkin">${ck ? 'Güncelle' : 'Durum gir'}</button></div>` : ''}</div>
  ${!plan ? `<div class="card">${offDay ? '<h2>Dinlenme günü</h2><p class="muted">Kaslar dinlenme günlerinde güçlenir. İstersen yine de bir plan oluşturabilirsin.</p>' : '<p class="muted">Bu gün için kayıtlı plan yok.</p>'}${date >= app.today() ? '<button class="btn" data-a="create">Plan oluştur</button>' : ''}</div>` : plan.mode === 'stop' ? `<div class="card" style="border-color:var(--bad)"><h2>Antrenman önerilmiyor</h2><p>${esc(plan.reasons[0])}</p></div>` : `
  ${plan.reasons.length ? `<details class="card flat"><summary>Neden bu plan?</summary><ul class="small" style="margin:8px 0 0;padding-left:18px">${plan.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></details>` : ''}
  ${['warmup', 'main', 'cooldown'].map((ph) => plan.items.some((i) => i.phase === ph) ? `<div class="card"><h3>${PHASE[ph]}</h3><ul class="list">${items(ph)}</ul></div>` : '').join('')}
  ${isToday && plan.status !== 'skipped' ? `<button class="btn big primary" data-a="start">▶ Başlat</button>` : ''}
  <div class="row wrap" style="margin-top:12px"><button class="btn sm" data-a="regen">Yeniden oluştur</button><button class="btn sm" data-a="move">Başka güne taşı</button>
    ${plan.status === 'skipped' ? `<button class="btn sm" data-a="unskip">Planı geri al</button>` : `<button class="btn sm" data-a="skip">Bugün dinlen</button>`}</div>`}
  <div class="grid2" style="margin-top:16px">${p.id === 'YC' ? `<a class="btn" href="#/boks">🥊 Boks Akademisi</a>` : `<a class="btn" href="#/mobilite">🧘 Mobilite &amp; Pilates</a>`}<a class="btn" href="#/birlikte">👥 Birlikte spor</a></div>`;

  const regen = async (minutes) => {
    if (plan?.edited && !(await confirmBox('Elle yaptığın değişiklikler silinip plan yeniden oluşturulsun mu?', 'Yeniden oluştur'))) return;
    save(planDay(p, { date, minutes, checkin: p.checkins[date] || null, part, parts }));
  };
  main.onclick = async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, uid = b.closest('[data-uid]')?.dataset.uid;
    if (a === 'min') return regen(+b.dataset.v);
    if (a === 'cmin') { const v = +main.querySelector('#cmin').value; if (v >= 3 && v <= 180) return regen(v); return app.toast('3–180 dk arası bir süre gir'); }
    if (a === 'create') return regen(p.info.dailyMinutes || 20);
    if (a === 'regen') return regen(plan.minutes);
    if (a === 'checkin') return app.checkin();
    if (a === 'start') return app.go('#/run/' + part);
    if (a === 'parts') { const n = +b.dataset.v; app.update((pp) => { pp.info.sessionsPerDay = n; }, { meta: true }); app.toast(n === 1 ? 'Günde tek seans' : `Günde ${n} seans: süre bölündü`); return app.go('#/antrenman/' + date); }
    if (a === 'skip') { plan.status = 'skipped'; return save(plan); }
    if (a === 'unskip') { delete plan.status; return save(plan); }
    if (a === 'move') {
      modal(`<h2>Planı taşı</h2><label class="f">Yeni tarih</label><input type="date" id="mvd" value="${addDays(date, 1)}" min="${app.today()}"><div class="row" style="margin-top:14px"><button class="btn grow" data-act="close">Vazgeç</button><button class="btn primary grow" data-act="ok">Taşı</button></div>`,
        async (act, _b, sh) => {
          if (act !== 'ok') return;
          const to = sh.querySelector('#mvd').value; if (!to || to === date) return true;
          if (p.plans[partKey(to, part)] && !(await confirmBox(`${fmtDay(to)} gününde zaten plan var. Değiştirilsin mi?`))) return true;
          app.update((pp) => { const pl = pp.plans[key]; delete pp.plans[key]; pl.date = to; pl.edited = true; pl.updatedAt = new Date().toISOString(); pp.plans[partKey(to, part)] = pl; });
          app.toast('Plan taşındı'); app.go('#/antrenman/' + to); return true;
        });
    }
    if (a === 'menu') {
      const it = plan.items.find((x) => x.uid === uid), ex = EXERCISE_BY_ID[it.exId];
      const alts = alternativesFor(it, p, { pain: p.checkins[date]?.pain || {} });
      modal(`<h2>${esc(ex.name)}</h2><p class="muted small">${esc(doseText(it))}</p>
        <div class="row" style="margin:10px 0"><span class="grow">Set sayısı</span><div class="stepper"><button data-act="sets" data-d="-1" aria-label="Azalt">−</button><output>${it.sets}</output><button data-act="sets" data-d="1" aria-label="Artır">+</button></div></div>
        <div class="row wrap"><button class="btn sm" data-act="up">↑ Yukarı</button><button class="btn sm" data-act="down">↓ Aşağı</button><button class="btn sm danger" data-act="rm">Çıkar</button></div>
        <h3 style="margin-top:16px">Değiştir</h3>${alts.length ? `<ul class="list">${alts.map((x) => `<li>${thumb(x)}<span class="grow">${esc(x.name)}<br><span class="muted small">${esc(x.equipment.join(', '))}</span></span><button class="btn sm" data-act="rep" data-id="${x.id}">Seç</button></li>`).join('')}</ul>` : '<p class="muted small">Uygun alternatif yok.</p>'}
        <button class="btn" data-act="close" style="width:100%;margin-top:12px">Kapat</button>`,
      (act, bb) => {
        if (act === 'sets') { save(setItemSets(plan, uid, it.sets + +bb.dataset.d)); return true; }
        if (act === 'up' || act === 'down') { save(moveItem(plan, uid, act === 'up' ? -1 : 1)); return true; }
        if (act === 'rm') { save(removeItem(plan, uid)); return true; }
        if (act === 'rep') { save(replaceItem(plan, uid, bb.dataset.id, p)); return true; }
      });
    }
  };
}
