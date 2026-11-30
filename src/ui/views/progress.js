// Gelişim: ilerleme önerileri (onaylı), haftalık/aylık özet, kilo ve vücut takibi, rekorlar, ağrı eğilimi, rozetler.
import { esc, lineChart, confirmBox } from '../dom.js';
import { fmtDay, uid, addDays } from '../../engine/dates.js';
import { weekStats, monthStats, personalRecords, badges, series, trend, measurements, validateMeasurement, MEASURE_FIELDS, applyProposal, doneSessions, unblockExercise, weekStreak } from '../../engine/progress.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';

const PARAM = { reps: 'Tekrar', sets: 'Set', dur: 'Süre (sn)', weight: 'Ağırlık (kg)', variant: 'Varyant' };
let field = 'weight', period = 'week';

export function render(app, main) {
  const p = app.p, d = app.today();
  const pend = p.proposals.filter((x) => x.status === 'pending');
  const st = period === 'week' ? weekStats(p, d) : monthStats(p, d);
  const prevSt = period === 'week' ? weekStats(p, addDays(d, -7)) : monthStats(p, addDays(st.from, -1));
  const ms = measurements(p), sr = series(p, field), t7 = trend(p, field, 7, d), t30 = trend(p, field, 30, d);
  const prs = personalRecords(p), bd = badges(p, d), blocked = Object.entries(p.exState).filter(([, s]) => s.blocked);
  const ss = doneSessions(p).slice(-12);
  const painPts = ss.filter((s) => Object.keys(s.painBefore || {}).length && s.painAfter).map((s) => ({ date: s.date, before: Math.max(...Object.values(s.painBefore)), after: Math.max(0, ...Object.values(s.painAfter)) }));
  const comfort = ss.flatMap((s) => Object.values(s.entries).map((e) => e.difficulty).filter(Boolean));
  const delta = (a, b, u = '') => { const x = a - b; return x ? `<span class="small ${x > 0 ? 'ok' : 'muted'}">${x > 0 ? '+' : ''}${x}${u}</span>` : ''; };
  const fmtT = (t) => t ? `${t.delta > 0 ? '+' : ''}${t.delta} ${MEASURE_FIELDS[field].unit}` : '—';

  main.innerHTML = `
  ${pend.length ? `<div class="card" style="border-color:var(--accent)"><h2>İlerleme önerileri</h2><p class="muted small">Her öneri tek bir parametreyi değiştirir. Onaylamadıkça planın değişmez.</p>
    <ul class="list">${pend.map((x) => `<li data-id="${x.id}"><div class="grow"><b>${esc(EXERCISE_BY_ID[x.exId]?.name)}</b> <span class="tag ${x.kind === 'increase' ? 'ok' : 'warn'}">${x.kind === 'increase' ? 'Artır' : 'Azalt'}</span>
      <div class="small">${PARAM[x.param]}: ${x.param === 'variant' ? esc(EXERCISE_BY_ID[x.to]?.name) : `${x.from} → <b>${x.to}</b>`}</div><div class="muted small">${esc(x.reason)}</div></div>
      <div class="stack"><button class="btn sm primary" data-a="acc">Onayla</button><button class="btn sm" data-a="rej">Geç</button></div></li>`).join('')}</ul></div>` : ''}
  <div class="card"><div class="row between"><h2>Özet</h2><div class="seg"><button class="${period === 'week' ? 'on' : ''}" data-a="pw">Hafta</button><button class="${period === 'month' ? 'on' : ''}" data-a="pm">Ay</button></div></div>
    <div class="grid2" style="margin-top:10px"><div class="stat"><b>${st.sessions} ${delta(st.sessions, prevSt.sessions)}</b><span>antrenman</span></div><div class="stat"><b>${st.minutes} ${delta(st.minutes, prevSt.minutes)}</b><span>aktif dakika</span></div>
    <div class="stat"><b>%${Math.round(st.completion * 100)}</b><span>ortalama tamamlanma</span></div>
    ${p.id === 'YC' ? `<div class="stat"><b>${st.rounds}</b><span>boks roundu</span></div>` : `<div class="stat"><b>${st.painDelta == null ? '—' : (st.painDelta > 0 ? '+' : '') + st.painDelta.toFixed(1)}</b><span>ort. ağrı değişimi (sonra − önce)</span></div>`}</div>
    <p class="muted small" style="margin-top:8px">Haftalık hedef serisi: ${weekStreak(p, d)} hafta. Dinlenme günleri seriyi bozmaz.${p.id === 'YC' && st.volume ? ` Hacim: ${st.volume} (tekrar × kg)` : ''}</p></div>

  <div class="card"><h2>Vücut ölçümleri</h2>
    <div class="chips" style="margin:10px 0">${Object.entries(MEASURE_FIELDS).map(([k, f]) => `<button class="chip ${field === k ? 'on' : ''}" data-f="${k}">${f.label}</button>`).join('')}</div>
    ${lineChart(sr, { unit: MEASURE_FIELDS[field].unit })}
    <div class="grid2" style="margin-top:8px"><div class="stat"><b>${fmtT(t7)}</b><span>son 7 gün</span></div><div class="stat"><b>${fmtT(t30)}</b><span>son 30 gün</span></div></div>
    ${field === 'fat' || field === 'muscle' ? '<p class="muted small" style="margin-top:8px">Akıllı tartıların vücut kompozisyonu değerleri tahmindir; tıbbi ölçüm yerine geçmez. Eğilimi izlemek için aynı saat ve koşulda ölç.</p>' : ''}
    <form id="mf" class="stack" style="margin-top:12px"><div class="grid2"><div><label class="f">Tarih</label><input type="date" name="date" value="${d}" max="${d}"></div><div><label class="f">Kilo (kg)</label><input type="number" step="0.1" inputmode="decimal" name="weight"></div>
      <div><label class="f">Yağ oranı (%)</label><input type="number" step="0.1" inputmode="decimal" name="fat"></div><div><label class="f">Kas oranı (%)</label><input type="number" step="0.1" inputmode="decimal" name="muscle"></div>
      <div><label class="f">Bel çevresi (cm, isteğe bağlı)</label><input type="number" step="0.5" inputmode="decimal" name="waist"></div></div>
      <p class="muted small">Akıllı tartı değerlerini elle gir (kaynak: tartı uygulaması).</p><button class="btn primary">Ölçümü kaydet</button><p class="small bad" id="merr"></p></form>
    ${ms.length ? `<details style="margin-top:8px"><summary class="small">Tüm ölçümler (${ms.length})</summary><ul class="list">${[...ms].reverse().map((m) => `<li data-mid="${m.id}"><span class="grow small">${esc(fmtDay(m.date))}: ${Object.keys(MEASURE_FIELDS).filter((k) => m[k] != null).map((k) => `${MEASURE_FIELDS[k].label} ${m[k]}${MEASURE_FIELDS[k].unit}`).join(' · ')}</span><button class="btn sm danger" data-a="mdel">Sil</button></li>`).join('')}</ul></details>` : ''}</div>

  ${p.id === 'YHC' ? `<div class="card"><h2>Ağrı ve tolerans</h2>${painPts.length ? `<ul class="list">${painPts.slice(-6).reverse().map((x) => `<li><span class="grow small">${esc(fmtDay(x.date))}</span><span class="num">önce ${x.before} → sonra <b class="${x.after > x.before ? 'bad' : x.after < x.before ? 'ok' : ''}">${x.after}</b></span></li>`).join('')}</ul>` : '<p class="muted small">Antrenman öncesi/sonrası ağrı kaydı girdikçe burada görünür.</p>'}
    ${comfort.length ? `<p class="small">Hareket rahatlığı (son antrenmanlar): ortalama zorluk ${(comfort.reduce((a, b) => a + b, 0) / comfort.length).toFixed(1)}/5</p>` : ''}</div>` : ''}

  <div class="card"><h2>Kişisel rekorlar</h2>${prs.length ? `<ul class="list">${prs.map((r) => `<li><span class="grow">${esc(EXERCISE_BY_ID[r.exId].name)}</span><span class="num"><b>${r.reps ? r.reps + ' tekrar' : r.dur + ' sn'}</b>${r.weight ? ' · ' + r.weight + ' kg' : ''}</span></li>`).join('')}</ul>` : '<p class="muted small">İlk antrenmanlarından sonra oluşur.</p>'}</div>
  <div class="card"><h2>Rozetler</h2><div class="grid3" style="margin-top:10px">${bd.map((b) => `<div class="badge ${b.earned ? 'on' : ''}"><span class="b">${b.earned ? '★' : '☆'}</span><b>${esc(b.name)}</b><span class="muted">${esc(b.desc)}</span></div>`).join('')}</div></div>
  ${blocked.length ? `<div class="card"><h2>Durdurulan hareketler</h2><ul class="list">${blocked.map(([id, s]) => `<li data-ex="${id}"><span class="grow">${esc(EXERCISE_BY_ID[id]?.name)}<br><span class="muted small">${esc(s.blockedReason || '')}</span></span><button class="btn sm" data-a="unb">Yeniden aç</button></li>`).join('')}</ul></div>` : ''}`;

  main.onclick = async (e) => {
    const b = e.target.closest('[data-a],[data-f]'); if (!b) return;
    if (b.dataset.f) { field = b.dataset.f; return render(app, main); }
    const a = b.dataset.a;
    if (a === 'pw' || a === 'pm') { period = a === 'pw' ? 'week' : 'month'; return render(app, main); }
    if (a === 'acc' || a === 'rej') { const id = b.closest('[data-id]').dataset.id; app.update((pp) => applyProposal(pp, pp.proposals.find((x) => x.id === id), a === 'acc')); app.toast(a === 'acc' ? 'Onaylandı — sonraki planlarda geçerli' : 'Öneri geçildi'); return render(app, main); }
    if (a === 'mdel' && (await confirmBox('Ölçüm silinsin mi?', 'Sil'))) { const id = b.closest('[data-mid]').dataset.mid; app.update((pp) => { const m = pp.measurements.find((x) => x.id === id); m.deleted = true; m.updatedAt = new Date().toISOString(); }); return render(app, main); }
    if (a === 'unb') { app.update((pp) => unblockExercise(pp, b.closest('[data-ex]').dataset.ex)); return render(app, main); }
  };
  main.querySelector('#mf').onsubmit = (e) => {
    e.preventDefault();
    const m = Object.fromEntries(new FormData(e.target)); const errs = validateMeasurement(m);
    if (errs.length) { main.querySelector('#merr').textContent = errs.join(' · '); return; }
    app.update((pp) => pp.measurements.push({ id: uid('ms'), ...m, source: 'manual', updatedAt: new Date().toISOString() }));
    app.toast('Ölçüm kaydedildi'); render(app, main);
  };
}
