// Program: önümüzdeki 7 gün (yarın ne var?), 4 haftalık görünüm, hedeflenen kazanımlar ve yol haritası tahminleri.
import { esc } from '../dom.js';
import { addDays, weekday, fmtDay, weekStart } from '../../engine/dates.js';
import { planDay } from '../../engine/planner.js';
import { projectWeeks } from '../../engine/progress.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';
import { BENEFITS, ROADMAPS, GAINS, KNEE_INFO } from '../../data/benefits.js';
import { doseText, fmtMin } from '../fmt.js';

let tab = 'hafta';
// Gelecek günlerin taslak planları (kaydedilmez; o gün geldiğinde günlük duruma göre yeniden oluşur)
function preview(app, date) {
  const p = app.p, wd = weekday(date), parts = app.parts;
  const course = p.id === 'YC' && (p.info.courseDays || []).includes(wd), train = (p.info.days || []).includes(wd);
  const stored = Array.from({ length: parts }, (_, i) => p.plans[i ? `${date}|${i + 1}` : date]).filter(Boolean);
  if (date === app.today()) return { course, train, plans: app.dayPlans(date) };
  if (stored.length) return { course, train, plans: stored };
  if (!train && !course) return { course, train, plans: [] };
  const m = Math.max(5, Math.round((p.info.dailyMinutes || 20) / parts));
  return { course, train, draft: true, plans: Array.from({ length: parts }, (_, i) => planDay(p, { date, minutes: m, part: i + 1, parts })) };
}

export function render(app, main) {
  const p = app.p, today = app.today();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d) => ({ d, ...preview(app, d) }));
  // hareketlerin haftalık sıklığı (14 günlük taslaktan)
  const freq = {};
  for (const x of days) for (const pl of x.plans) for (const it of pl.items) if (it.phase === 'main') freq[it.exId] = (freq[it.exId] || 0) + 0.5;
  const head = `<div class="seg" style="margin-bottom:8px"><button data-t="hafta" class="${tab === 'hafta' ? 'on' : ''}">Bu hafta</button><button data-t="ay" class="${tab === 'ay' ? 'on' : ''}">4 hafta ve hedefler</button></div>
    <p class="muted small">Gelecek günler taslaktır; o gün girdiğin duruma (ağrı, yorgunluk, süre) göre güncellenir. Kaçırılan gün sonraki güne yük eklemez.</p>`;
  let body = '';
  if (tab === 'hafta') {
    body = days.slice(0, 7).map((x, i) => {
      const lbl = i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : fmtDay(x.d, { weekday: 'long' });
      const tag = x.course ? '<span class="tag acc">Boks kursu</span>' : x.train ? '<span class="tag">Antrenman</span>' : '<span class="tag ok">Dinlenme</span>';
      const plans = x.plans.filter((pl) => pl.items.length);
      return `<div class="card"><div class="row between"><div><b>${esc(lbl)}</b> <span class="muted small">${esc(fmtDay(x.d, { day: 'numeric', month: 'short' }))}</span></div>${tag}</div>
        ${plans.length ? plans.map((pl) => `<div style="margin-top:8px"><div class="row between small"><b>${pl.partName ? esc(pl.partName) + ' seansı' : 'Antrenman'}</b><span class="muted">~${fmtMin(pl.totalSec)}${x.draft ? ' · taslak' : ''}</span></div>
          <ul class="small" style="margin:4px 0 0;padding-left:18px">${pl.items.filter((it) => it.phase === 'main').map((it) => `<li>${esc(EXERCISE_BY_ID[it.exId].name)} <span class="muted">— ${esc(doseText(it))}</span></li>`).join('')}</ul></div>`).join('')
        : `<p class="muted small" style="margin-top:6px">${x.course ? 'Evde ek yük yok; kursa dinç git.' : 'Dinlenme günü: kaslar bu günlerde güçlenir. İstersen kısa bir mobilite rutini yapabilirsin.'}</p>`}
        ${x.d >= today && (x.train || x.course) ? `<a class="btn sm" href="#/antrenman/${x.d}" style="margin-top:8px">Aç / düzenle</a>` : ''}</div>`;
    }).join('');
  } else {
    const ws = weekStart(today);
    const weeks = [0, 1, 2, 3].map((w) => {
      const ds = Array.from({ length: 7 }, (_, i) => addDays(ws, w * 7 + i));
      const tr = ds.filter((d) => (p.info.days || []).includes(weekday(d))).length, cr = p.id === 'YC' ? ds.filter((d) => (p.info.courseDays || []).includes(weekday(d))).length : 0;
      return `<li><span class="grow">${w === 0 ? 'Bu hafta' : w + '. hafta sonra'} <span class="muted small">(${esc(fmtDay(ds[0], { day: 'numeric', month: 'short' }))})</span></span><span class="small">${tr} antrenman günü · ~${tr * (p.info.dailyMinutes || 20)} dk${cr ? ` · ${cr} kurs` : ''}</span></li>`;
    }).join('');
    const maps = ROADMAPS.filter((r) => r.for.includes(p.id)).map((r) => `<div class="card"><h3>${esc(r.title)}</h3><ol style="margin:8px 0 0;padding-left:20px">${r.steps.map((st) => {
      let est = '';
      if (st.param) {
        const pr = projectWeeks(p, st.exId, st.param, st.target, freq[st.exId] || 0);
        est = !pr ? '' : pr.done ? ' <span class="tag ok">ulaşıldı</span>' : pr.weeks ? ` <span class="tag acc">~${pr.weeks} hafta</span> <span class="muted small">(şu an ${pr.from}${st.param === 'dur' ? ' sn' : ' tekrar'})</span>` : ' <span class="muted small">(şu an programda yok)</span>';
      }
      return `<li style="margin:4px 0">${esc(st.text)}${est}</li>`;
    }).join('')}</ol><p class="muted small" style="margin-top:8px">${esc(r.typical)}</p>${r.caution?.[p.id] ? `<p class="note warn small">${esc(r.caution[p.id])}</p>` : ''}</div>`).join('');
    body = `<div class="card"><h2>Önümüzdeki 4 hafta</h2><ul class="list">${weeks}</ul><p class="muted small">Dozlar, hareketleri rahat tamamladıkça senin onayınla kademeli artar (Gelişim → öneriler).</p></div>
      <div class="card"><h2>Bu programla ne kazanacaksın?</h2><ul class="list">${(GAINS[p.id] || []).map(([t, d]) => `<li style="display:block"><b>${esc(t)}</b><div class="small muted">${esc(d)}</div></li>`).join('')}</ul></div>
      <h2 style="margin-top:16px">Yol haritası</h2><p class="muted small">Tahminler programdaki sıklığa ve ilerleme kurallarına göre hesaplanır; tüm setleri rahat ve ağrısız tamamladığın varsayılır. Kişiye göre değişir, garanti değildir.</p>${maps}
      ${p.id === 'YHC' ? `<div class="card"><h3>${esc(KNEE_INFO.title)}</h3><ul class="small" style="padding-left:18px">${KNEE_INFO.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="note bad small">${esc(KNEE_INFO.urgent)}</div></div>` : ''}`;
  }
  main.innerHTML = `<div class="row" style="gap:8px;margin-bottom:8px"><a class="btn sm" href="#/takvim">Takvim</a><span class="btn sm primary">Program</span></div>` + head + body;
  main.onclick = (e) => { const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; render(app, main); } };
  void BENEFITS;
}
