// Antrenman takvimi: ay görünümü, gün detayı. Dinlenme ve kaçırılan günler cezalandırılmaz.
import { esc } from '../dom.js';
import { dayKey, parseDay, addDays, weekday, fmtDay, fmtDur, monthStart } from '../../engine/dates.js';
import { DAY_SHORT } from '../../data/constants.js';
import { completion } from '../../engine/session.js';
import { planSummary, modeTag } from '../fmt.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';

let cur = null, sel = null;
export function render(app, main) {
  const p = app.p, today = app.today();
  cur ||= monthStart(today); sel ||= today;
  const first = parseDay(cur), y = first.getFullYear(), m = first.getMonth();
  const days = new Date(y, m + 1, 0).getDate(), lead = (weekday(cur) + 6) % 7;
  const byDay = {}; for (const s of p.sessions) if (s.status !== 'active') (byDay[s.date] ||= []).push(s);
  const cells = [];
  for (let i = -lead; i < Math.ceil((lead + days) / 7) * 7 - lead; i++) {
    const d = addDays(cur, i), wd = weekday(d), ss = byDay[d] || [], pl = p.plans[d];
    const dots = [];
    if (ss.some((s) => s.status === 'completed')) dots.push('d-done'); else if (ss.length) dots.push('d-part');
    if (pl && !ss.length && pl.status !== 'skipped' && d >= today) dots.push('d-plan');
    if (pl?.status === 'skipped') dots.push('d-skip');
    if (p.id === 'YC' && (p.info.courseDays || []).includes(wd)) dots.push('d-course');
    cells.push(`<button class="${d.slice(0, 7) !== cur.slice(0, 7) ? 'out' : ''} ${d === today ? 'today' : ''} ${d === sel ? 'sel' : ''}" data-d="${d}" aria-label="${esc(fmtDay(d))}">${+d.slice(8)}<i>${dots.map((c) => `<b class="${c}"></b>`).join('')}</i></button>`);
  }
  const ss = byDay[sel] || [], pl = p.plans[sel], wd = weekday(sel);
  const isCourse = p.id === 'YC' && (p.info.courseDays || []).includes(wd), isTrain = (p.info.days || []).includes(wd);
  main.innerHTML = `<div class="row" style="gap:8px;margin-bottom:8px"><span class="btn sm primary">Takvim</span><a class="btn sm" href="#/program">Program (hafta / ay)</a></div>
    <div class="row between"><button class="icon-btn" data-a="prev" aria-label="Önceki ay">‹</button><h2>${first.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</h2><button class="icon-btn" data-a="next" aria-label="Sonraki ay">›</button></div>
    <div class="card"><div class="cal">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<div class="h">${DAY_SHORT[i]}</div>`).join('')}${cells.join('')}</div>
      <div class="row wrap small muted" style="margin-top:10px;gap:12px"><span><b class="d-done" style="display:inline-block;width:8px;height:8px;border-radius:50%"></b> tamam</span><span><b class="d-part" style="display:inline-block;width:8px;height:8px;border-radius:50%"></b> kısmi</span><span><b class="d-plan" style="display:inline-block;width:8px;height:8px;border-radius:50%"></b> plan</span>${p.id === 'YC' ? '<span><b class="d-course" style="display:inline-block;width:8px;height:8px;border-radius:50%"></b> boks kursu</span>' : ''}</div></div>
    <div class="card"><h3>${esc(fmtDay(sel, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>
      <div class="row wrap" style="margin:6px 0">${isCourse ? '<span class="tag acc">Boks kursu</span>' : ''}${isTrain ? '<span class="tag">Antrenman günü</span>' : !isCourse ? '<span class="tag ok">Dinlenme günü</span>' : ''}</div>
      ${ss.map((s) => `<div class="note ${s.status === 'completed' ? 'ok' : 'warn'}" style="margin-top:8px"><b>${s.together ? 'Birlikte spor' : s.kind === 'boxing' ? 'Shadow boxing' : 'Antrenman'}</b> · ${s.status === 'completed' ? 'tamamlandı' : 'kısmi'} · ${fmtDur(s.activeSec)} · %${Math.round(completion(s) * 100)}
        <div class="small muted">${Object.values(s.entries).filter((e) => e.sets.length).map((e) => esc(EXERCISE_BY_ID[e.exId]?.name || e.exId) + ' ' + e.sets.length + ' set').join(', ')}</div></div>`).join('')}
      ${pl && !ss.length ? `<p style="margin-top:8px">${pl.status === 'skipped' ? 'Dinlenme olarak işaretlendi.' : sel < today ? '<span class="muted">Bu plan yapılmadı. Sorun değil — sonraki günlere yük eklenmez.</span>' : esc(planSummary(pl))} ${modeTag(pl.mode)}</p>` : ''}
      ${sel >= today ? `<a class="btn" href="#/antrenman/${sel}" style="margin-top:10px">${pl ? 'Planı aç / düzenle' : 'Plan oluştur'}</a>` : ''}</div>`;
  main.onclick = (e) => {
    const d = e.target.closest('[data-d]')?.dataset.d, a = e.target.closest('[data-a]')?.dataset.a;
    if (d) { sel = d; render(app, main); }
    if (a === 'prev' || a === 'next') { const t = parseDay(cur); t.setMonth(t.getMonth() + (a === 'next' ? 1 : -1)); cur = dayKey(t).slice(0, 8) + '01'; render(app, main); }
  };
}
