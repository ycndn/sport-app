// Birlikte spor: tek telefonda bölünmüş ekran, ortak süre ve senkron zamanlayıcı, kişiye özel hareket/zorluk,
// performanslar her profile ayrı kaydedilir. Diğer kişinin kaydı dosya ile kendi telefonuna aktarılır.
import { esc, beep, vibrate, keepAwake, saveFile, modal } from '../dom.js';
import { PLAY, PAUSE, bindHold } from '../dom.js';
import { fmtDur, uid } from '../../engine/dates.js';
import { createTimer } from '../../engine/timer.js';
import { planTogether } from '../../engine/planner.js';
import { EXERCISE_BY_ID, animOf } from '../../data/exercises.js';
import { mountAnimator } from '../animator.js';
import { PHASE } from '../fmt.js';
import { generateProposals } from '../../engine/progress.js';

let mins = 20;
export function render(app, main) {
  const ids = Object.keys(app.store.data.profiles), profs = ids.map((id) => app.store.profile(id)), d = app.today();
  const locked = profs.filter((p) => p.pin && !app.unlocked.has(p.id));
  if (locked.length) {
    main.innerHTML = `<div class="card"><h2>Birlikte spor</h2><p>${esc(locked.map((p) => p.name).join(', '))} profili PIN ile korunuyor. Bu cihazda kayıt yapabilmek için kilidi aç.</p><input class="pin" type="password" inputmode="numeric" id="pin" style="margin:10px auto;display:block"><button class="btn primary" data-a="unlock">Aç</button></div>`;
    main.onclick = async (e) => { if (e.target.closest('[data-a]')) { if (await app.store.checkPin(locked[0].id, main.querySelector('#pin').value)) { app.unlocked.add(locked[0].id); render(app, main); } else app.toast('PIN yanlış'); } };
    return;
  }
  if (profs.some((p) => !p.setupDone)) {
    main.innerHTML = `<div class="card"><h2>Birlikte spor</h2><p>İki profilin de bu cihazda kurulu olması gerekir. ${esc(profs.filter((p) => !p.setupDone).map((p) => p.name).join(', '))} için diğer telefondan profil dosyasını içe aktar (Profil → İçe aktar) ya da değerlendirmeyi burada doldur.</p><a class="btn" href="#/profil">Profil</a></div>`;
    return;
  }
  const checkins = Object.fromEntries(profs.map((p) => [p.id, p.checkins[d] || null]));
  const T = planTogether(profs, { date: d, minutes: mins, checkins });
  main.innerHTML = `<p class="muted">Ortak süre ve senkron zamanlayıcı; herkes kendi seviyesine uygun hareketi yapar. Rekabet yok, kayıtlar ayrı.</p>
    <div class="card"><h3>Ortak süre</h3><div class="chips" style="margin-top:8px">${[10, 15, 20, 30, 45].map((m) => `<button class="chip ${m === mins ? 'on' : ''}" data-m="${m}">${m} dk</button>`).join('')}</div>
      <p class="small muted" style="margin-top:8px">${profs.map((p) => `${esc(p.name)}: ${checkins[p.id] ? 'günlük durum girildi' : 'günlük durum yok (varsayılan plan)'}`).join(' · ')}</p></div>
    ${T.reasons.map((r) => `<div class="note small" style="margin-top:8px">${esc(r)}</div>`).join('')}
    <div class="card"><h3>Akış (${T.slots.length} aralık · ${fmtDur(T.totalSec)})</h3><ul class="list">${T.slots.map((s, i) => `<li><span class="muted small" style="width:22px">${i + 1}</span><div class="grow small">${profs.map((p) => `<div><b>${esc(p.name)}:</b> ${esc(EXERCISE_BY_ID[s[p.id].exId].name)} <span class="muted">· ${esc(s[p.id].text)}</span></div>`).join('')}</div></li>`).join('')}</ul></div>
    <button class="btn big primary" data-a="go">▶ Birlikte başla</button>`;
  main.onclick = (e) => {
    const m = e.target.closest('[data-m]'); if (m) { mins = +m.dataset.m; return render(app, main); }
    if (e.target.closest('[data-a="go"]')) run(app, main, T, profs);
  };
}

function run(app, main, T, profs) {
  document.body.classList.add('focus'); keepAwake(true);
  const S = app.store.settings(), timer = createTimer(), active = createTimer(); active.start();
  const log = Object.fromEntries(profs.map((p) => [p.id, []])); // her aralık: { exId, reps|dur }
  let i = 0, phase = 'work', paused = false, lastBeep = null, anims = [];
  const slot = () => T.slots[i];
  const begin = () => { timer.start((phase === 'work' ? slot().work : slot().rest) * 1000); lastBeep = null; if (S.sound) beep(phase === 'work' ? 990 : 520, 300); if (S.vibrate) vibrate(250); draw(); };
  const draw = () => {
    anims.forEach((a) => a.destroy()); anims = [];
    const s = slot(), nxt = T.slots[i + 1];
    main.innerHTML = `<div class="run"><div class="run-top"><button class="icon-btn" data-a="end" aria-label="Bitir">✕</button><div class="bar"><i style="width:${(i / T.slots.length) * 100}%"></i></div><span class="tag ${phase === 'work' ? 'acc' : 'ok'}">${phase === 'work' ? PHASE[s.phase] : 'Dinlen'}</span></div>
      <div class="clock ${phase === 'rest' ? 'rest' : ''}" id="clk">${fmtDur(phase === 'work' ? s.work : s.rest)}</div>
      <div class="split">${profs.map((p) => { const x = phase === 'work' ? s[p.id] : (nxt || s)[p.id]; const ex = EXERCISE_BY_ID[x.exId];
        return `<div class="half" data-p="${p.id}"><div class="row between"><b>${esc(p.name)}</b><span class="small muted">${phase === 'work' ? '' : 'Sıradaki: '}${esc(ex.name)}</span></div><div class="small">${esc(x.text)}</div><div class="ah" data-ex="${ex.id}"></div>
          ${phase === 'rest' && ex.mode === 'reps' ? '' : ''}${phase === 'rest' && EXERCISE_BY_ID[s[p.id].exId].mode === 'reps' ? `<div class="row between small"><span>Yapılan tekrar</span><div class="stepper"><button data-r="${p.id}" data-d="-1">−</button><output id="r_${p.id}">${log[p.id][i]?.reps ?? s[p.id].reps ?? 0}</output><button data-r="${p.id}" data-d="1">+</button></div></div>` : ''}</div>`; }).join('')}</div>
      <div class="run-ctrl"><button class="btn" data-a="pause">${paused ? PLAY : PAUSE}</button><button class="btn primary" data-a="skip" ${phase === 'work' ? 'data-hold' : ''}>${phase === 'work' ? 'Aralığı bitir<small>basılı tut</small>' : 'Devam'}</button><button class="btn" data-a="end">Bitir</button></div></div>`;
    main.querySelectorAll('.ah').forEach((h) => { const a = animOf(EXERCISE_BY_ID[h.dataset.ex]); if (a) anims.push(mountAnimator(h, a, { compact: true })); });
  };
  const record = () => { const s = slot(); for (const p of profs) { const x = s[p.id], ex = EXERCISE_BY_ID[x.exId]; log[p.id][i] = { exId: x.exId, phase: s.phase, reps: ex.mode === 'reps' ? x.reps ?? null : null, dur: ex.mode === 'time' ? Math.min(x.dur || s.work, s.work) : null, weight: x.weight ?? null }; } };
  const next = () => {
    if (phase === 'work') { record(); if (slot().rest) { phase = 'rest'; return begin(); } }
    i++; phase = 'work'; if (i >= T.slots.length) return end(); begin();
  };
  const end = () => {
    clearInterval(iv); keepAwake(false); active.pause(); anims.forEach((a) => a.destroy());
    const t = new Date().toISOString(), secs = Math.round(active.elapsed() / 1000);
    for (const p of profs) {
      const L = log[p.id].filter(Boolean); if (!L.length) continue;
      const entries = {};
      for (const r of L) { const k = r.exId + '_' + r.phase; (entries[k] ||= { exId: r.exId, phase: r.phase, target: { sets: 0, reps: r.reps, dur: r.dur, weight: r.weight }, sets: [], difficulty: null, painChange: null, skipped: false }); entries[k].target.sets++; entries[k].sets.push({ reps: r.reps, dur: r.dur, weight: r.weight, done: true }); }
      app.store.update(p.id, (pp) => { pp.sessions.push({ id: uid('ss'), date: T.date, startedAt: t, endedAt: t, status: i >= T.slots.length ? 'completed' : 'partial', together: true, activeSec: secs, plannedSec: T.totalSec, painBefore: pp.checkins[T.date]?.pain || {}, painAfter: null, entries, updatedAt: t }); pp.proposals.push(...generateProposals(pp, T.date)); });
    }
    document.body.classList.remove('focus');
    const owner = S.owner, others = profs.filter((p) => p.id !== owner && log[p.id].some(Boolean));
    main.innerHTML = `<div class="card hero"><h1>Birlikte tamamlandı!</h1><p class="muted">${fmtDur(secs)} · kayıtlar her profile ayrı kaydedildi.</p></div>
      ${others.map((p) => `<div class="card"><h3>${esc(p.name)} kaydını kendi telefonuna aktar</h3><p class="muted small">Dosyayı gönder; ${esc(p.name)} kendi telefonunda Profil → İçe aktar ile eklesin. Mevcut kayıtlar silinmez.</p><button class="btn" data-x="${p.id}">Dosyayı paylaş</button></div>`).join('')}
      <a class="btn big primary" href="#/">Ana sayfa</a>`;
    main.onclick = (e) => { const x = e.target.closest('[data-x]')?.dataset.x; if (x) saveFile(`spor-${x}-${T.date}.json`, app.store.exportProfile(x)); };
  };
  const tick = () => {
    if (paused) return;
    const rem = Math.ceil(timer.remaining() / 1000), el = main.querySelector('#clk'); if (el) el.textContent = fmtDur(rem);
    if (rem <= 3 && rem > 0 && lastBeep !== rem) { lastBeep = rem; if (S.sound) beep(660, 110); }
    if (timer.done()) next();
  };
  main.onclick = (e) => {
    const r = e.target.closest('[data-r]');
    if (r) { const o = main.querySelector('#r_' + r.dataset.r); o.textContent = Math.max(0, +o.textContent + +r.dataset.d); log[r.dataset.r][i].reps = +o.textContent; return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'pause') { paused = !paused; paused ? (timer.pause(), active.pause()) : (timer.resume(), active.resume()); draw(); }
    if (a === 'skip') next();
    if (a === 'end') modal(`<h2>Birlikte sporu bitir?</h2><p class="muted small">Şu ana kadar yapılanlar her profile kaydedilir.</p><div class="row" style="margin-top:12px"><button class="btn grow" data-act="close">Devam et</button><button class="btn primary grow" data-act="ok">Bitir</button></div>`, (act) => { if (act === 'ok') { end(); return true; } });
  };
  bindHold(main, () => app.toast('Yanlışlıkla basmayı önlemek için basılı tut'));
  const iv = setInterval(tick, 200);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('hashchange', () => { clearInterval(iv); document.removeEventListener('visibilitychange', tick); keepAwake(false); anims.forEach((a) => a.destroy()); }, { once: true });
  begin();
}
