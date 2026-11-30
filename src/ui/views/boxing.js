// YC — Boks Akademisi: ders durumu, teknikler (animasyonlu), kombinasyonlar, ayarlanabilir shadow boxing round zamanlayıcısı,
// kurs günlerine göre haftalık ev planı.
import { esc, beep, vibrate, speak, keepAwake } from '../dom.js';
import { PLAY, PAUSE, bindHold, confirmBox } from '../dom.js';
import { fmtDur, fmtDay, uid } from '../../engine/dates.js';
import { createTimer } from '../../engine/timer.js';
import { weekOutline } from '../../engine/planner.js';
import { check } from '../../engine/exercises.js';
import { EXERCISES } from '../../data/exercises.js';
import { COMBOS, COMBO_WORDS } from '../../data/constants.js';
import { COURSE, unlockedTech } from '../../data/boxing.js';
import { thumb } from '../fmt.js';

const cfg = { rounds: 3, round: 120, rest: 60, every: 8 };

export function comboSequence(combos, round, n) { // deterministik sıra
  if (!combos.length) return [];
  return Array.from({ length: n }, (_, k) => combos[(round * 5 + k * 3) % combos.length]);
}

export function render(app, main) {
  const p = app.p;
  if (p.id !== 'YC') { main.innerHTML = `<div class="card"><p>Boks Akademisi YC profili içindir.</p><a class="btn" href="#/mobilite">Mobilite ve Pilates</a></div>`; return; }
  const course = p.boxing.course || COURSE, cur = p.boxing.currentLesson, lesson = course.find((l) => l.n === cur);
  const tech = unlockedTech(course, cur);
  const combos = COMBOS.filter((c) => c.tech.every((t) => tech.has(t) || !course.some((l) => l.tech.includes(t))));
  const techEx = EXERCISES.filter((e) => e.cat === 'boxing' || e.cat === 'coordination' || e.id === 'shadow');
  const week = weekOutline(p, app.today());
  main.innerHTML = `
    <div class="card hero"><span class="muted small">Kurs ilerlemesi</span><h2 style="margin:4px 0">Ders ${cur}/${course.length}: ${esc(lesson?.title || '')}</h2>
      <div class="bar" style="margin:8px 0"><i style="width:${(cur / course.length) * 100}%"></i></div>
      <p class="muted small">${p.boxing.consolidate ? 'Pekiştirme modu: ev çalışmalarında önceki derslerin temelleri öncelikli.' : 'Ev planı bu derse kadar açılan teknikleri kullanır.'} <a href="#/profil" style="color:#fff">Değiştir</a></p></div>
    <div class="card"><h2>Shadow boxing</h2><p class="muted small">Round ve dinlenme sürelerini ayarla.${app.store.settings().voice ? ' Kombinasyonlar sesli söylenir.' : ''}</p>
      <div class="grid3" style="margin-top:8px">
        <div><label class="f">Round</label><select data-c="rounds">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map((v) => `<option ${v === cfg.rounds ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div><label class="f">Süre</label><select data-c="round">${[60, 90, 120, 150, 180].map((v) => `<option value="${v}" ${v === cfg.round ? 'selected' : ''}>${fmtDur(v)}</option>`).join('')}</select></div>
        <div><label class="f">Dinlenme</label><select data-c="rest">${[30, 45, 60, 90].map((v) => `<option value="${v}" ${v === cfg.rest ? 'selected' : ''}>${v} sn</option>`).join('')}</select></div></div>
      <label class="f">Kombinasyon sıklığı</label><div class="seg">${[[12, 'Sakin'], [8, 'Orta'], [5, 'Hızlı']].map(([v, l]) => `<button data-every="${v}" class="${cfg.every === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <button class="btn big primary" data-a="start" style="margin-top:12px">▶ ${cfg.rounds} round başlat (${fmtDur(cfg.rounds * cfg.round + (cfg.rounds - 1) * cfg.rest)})</button>
      ${app.isCourseDay() ? '<p class="note warn small" style="margin-top:8px">Bugün kurs günü: shadow boxing\'i düşük tempoda tut ya da kursa sakla.</p>' : ''}</div>
    <div class="card"><h2>Teknikler</h2><ul class="list">${techEx.map((e) => { const ok = !e.tech || check(e, p).why.every((w) => !w.startsWith('Kursta')); const firstLesson = course.find((l) => l.tech.includes(e.tech))?.n;
      return `<li style="${ok ? '' : 'opacity:.5'}">${thumb(e)}<a class="grow" href="#/hareket/${e.id}" style="color:inherit;text-decoration:none"><b>${esc(e.name)}</b><div class="muted small">${ok ? (e.anim ? 'Animasyonlu anlatım' : 'Yazılı anlatım') : `Ders ${firstLesson}'de açılır`}</div></a></li>`; }).join('')}</ul></div>
    <div class="card"><h2>Kombinasyonlar</h2><p class="muted small">1 jab · 2 kros · 3 hook · 6 aperkat · S slip · R roll</p><div class="chips" style="margin-top:8px">${combos.map((c) => `<span class="chip" style="display:inline-flex;align-items:center">${c.code}</span>`).join('') || '<span class="muted small">Jab dersinden sonra açılır.</span>'}</div></div>
    <div class="card"><h2>Bu hafta</h2><ul class="list">${week.map((w) => `<li><span class="grow">${esc(fmtDay(w.date))}</span>${w.course ? '<span class="tag acc">Kurs</span><span class="small muted">evde hafif mobilite/core</span>' : w.train ? '<span class="tag">Ev antrenmanı</span>' : '<span class="tag ok">Dinlenme</span>'}</li>`).join('')}</ul>
      <p class="muted small">Kurs günü evde yük hafif tutulur; kurs ertesi ve öncesi gün yoğun kondisyon çıkarılır. Teknik detaylarda hocanın tarifi önceliklidir.</p></div>`;

  main.onchange = (e) => { const c = e.target.dataset.c; if (c) { cfg[c] = +e.target.value; render(app, main); } };
  main.onclick = (e) => {
    const ev = e.target.closest('[data-every]'); if (ev) { cfg.every = +ev.dataset.every; return render(app, main); }
    if (e.target.closest('[data-a="start"]')) startRounds(app, main, combos);
  };
}

function startRounds(app, main, combos) {
  document.body.classList.add('focus'); keepAwake(true);
  const T = createTimer(), active = createTimer(); active.start();
  const S = app.store.settings();
  let round = 0, phase = 'work', paused = false, lastCall = -1, lastBeep = null, call = '', done = [];
  const seq = (r) => comboSequence(combos, r, Math.ceil(cfg.round / cfg.every) + 1);
  const begin = () => { T.start((phase === 'work' ? cfg.round : cfg.rest) * 1000); lastCall = -1; lastBeep = null; if (S.sound) beep(phase === 'work' ? 990 : 520, 400); if (S.vibrate) vibrate(300); draw(); };
  const draw = () => {
    main.innerHTML = `<div class="run"><div class="run-top"><button class="icon-btn" data-a="end" aria-label="Bitir">✕</button><div class="grow"><b>Round ${round + 1}/${cfg.rounds}</b></div><span class="tag ${phase === 'work' ? 'acc' : 'ok'}">${phase === 'work' ? 'ÇALIŞ' : 'DİNLEN'}</span></div>
      <div class="clock ${phase === 'rest' ? 'rest' : ''}" id="clk" style="font-size:5.5rem;margin-top:10vh">${fmtDur(cfg.round)}</div>
      <div style="text-align:center;font-size:2.4rem;font-weight:800;min-height:3rem" id="call">${esc(call)}</div>
      <p class="muted" style="text-align:center">${phase === 'work' ? 'Ayaklar hareketli, eller guard\'da, her kombinasyondan sonra dengeye dön.' : 'Nefesini düzenle, omuzları gevşet.'}</p>
      <div class="run-ctrl" style="margin-top:auto"><button class="btn" data-a="pause">${paused ? PLAY : PAUSE}</button><button class="btn primary" data-a="skip" ${phase === 'work' ? 'data-hold' : ''}>${phase === 'work' ? 'Roundu bitir<small>basılı tut</small>' : 'Dinlenmeyi atla'}</button><button class="btn" data-a="end">Bitir</button></div></div>`;
  };
  const next = () => {
    if (phase === 'work') { done.push({ reps: null, dur: Math.round(T.elapsed() / 1000), done: true }); round++; if (round >= cfg.rounds) return end(); phase = 'rest'; }
    else phase = 'work';
    call = ''; begin();
  };
  const end = () => {
    clearInterval(iv); keepAwake(false); active.pause();
    if (done.length) {
      const t = new Date().toISOString();
      app.update((pp) => pp.sessions.push({ id: uid('ss'), kind: 'boxing', date: app.today(), startedAt: t, endedAt: t, status: done.length >= cfg.rounds ? 'completed' : 'partial', activeSec: Math.round(active.elapsed() / 1000), painBefore: {}, painAfter: null, entries: { shadow: { exId: 'shadow', phase: 'main', target: { sets: cfg.rounds, dur: cfg.round }, sets: done, difficulty: null, painChange: null, skipped: false } }, updatedAt: t }));
      app.toast(`${done.length} round kaydedildi`);
    }
    app.go('#/boks');
  };
  const tick = () => {
    if (paused) return;
    const rem = Math.ceil(T.remaining() / 1000), el = main.querySelector('#clk'); if (el) el.textContent = fmtDur(rem);
    if (phase === 'work') {
      const k = Math.floor(T.elapsed() / 1000 / cfg.every);
      if (k !== lastCall && rem > 3) { lastCall = k; const c = seq(round)[k]; if (c) { call = c.code; const ce = main.querySelector('#call'); if (ce) ce.textContent = call; if (S.voice) speak(c.code.split('-').map((x) => COMBO_WORDS[x]).join(' ')); } }
    }
    if (rem <= 3 && rem > 0 && lastBeep !== rem) { lastBeep = rem; if (S.sound) beep(660, 110); }
    if (T.done()) next();
  };
  main.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'pause') { paused = !paused; paused ? (T.pause(), active.pause()) : (T.resume(), active.resume()); draw(); }
    if (a === 'skip') next();
    if (a === 'end') { const wasPaused = paused; if (!paused) { paused = true; T.pause(); active.pause(); } confirmBox('Shadow boxing bitirilsin mi? Tamamlanan roundlar kaydedilir.', 'Bitir').then((y) => { if (y) end(); else if (!wasPaused) { paused = false; T.resume(); active.resume(); draw(); } }); }
  };
  main.onchange = null;
  bindHold(main, () => app.toast('Yanlışlıkla basmayı önlemek için basılı tut'));
  const iv = setInterval(tick, 200);
  const vis = () => { if (document.visibilityState === 'visible') { keepAwake(true); tick(); } };
  document.addEventListener('visibilitychange', vis);
  begin();
  window.addEventListener('hashchange', () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); keepAwake(false); }, { once: true });
}
