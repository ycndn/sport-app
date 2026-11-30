// Aktif antrenman modu: büyük animasyon, geri sayım, set/tekrar, dinlenme, sonraki hareket, ses/titreşim,
// duraklat/devam/atla/değiştir/bitir, set kaydı, hareket bazlı ağrı/zorluk, yarıda kalanı kaydetme, ekranı açık tutma.
import { esc, modal, confirmBox, beep, vibrate, keepAwake } from '../dom.js';
import { PLAY, PAUSE, bindHold } from '../dom.js';
import { fmtDur } from '../../engine/dates.js';
import { createTimer } from '../../engine/timer.js';
import { buildSteps, newSession, logSet, feedback, skipItem, completion, finishSession } from '../../engine/session.js';
import { alternativesFor, replaceItem, partKey } from '../../engine/planner.js';
import { BENEFITS } from '../../data/benefits.js';
import { blockExercise, generateProposals } from '../../engine/progress.js';
import { EXERCISE_BY_ID, animOf } from '../../data/exercises.js';
import { DIFFICULTY, REGIONS, RED_FLAGS } from '../../data/constants.js';
import { mountAnimator } from '../animator.js';
import { doseText, thumb, PHASE } from '../fmt.js';

export function render(app, main, params = []) {
  const p = app.p;
  let A = p.active;
  if (!A) {
    const plan = app.plan(app.today(), +params[0] || 1);
    if (!plan || !plan.items.length || plan.mode === 'stop') { main.innerHTML = `<div class="card"><h2>Başlatılacak plan yok</h2><p class="muted">Önce bugünün planını oluştur.</p><a class="btn primary" href="#/antrenman">Plana git</a></div>`; return; }
    const ck = p.checkins[app.today()];
    A = { plan: structuredClone(plan), session: newSession(plan, { painBefore: ck?.pain || {}, checkin: ck || null }), stepIdx: 0, timer: null, clock: null, activeSec: 0 };
  }
  document.body.classList.add('focus');
  let steps = buildSteps(A.plan);
  const stepTimer = createTimer().restore(A.timer);
  const clock = createTimer().restore(A.clock, { maxGapMs: 0 }); // aktif süre: uygulama kapalıyken saymaz
  if (!A.clock) clock.start();
  let paused = A.timer ? !stepTimer.running() : false, lastBeep = null, anim = null, animFor = null, tick = 0, ended = false;
  const persist = () => { if (ended) return; A.timer = stepTimer.serialize(); A.clock = clock.serialize(); A.activeSec = clock.elapsed() / 1000; app.update((pp) => { pp.active = A; }); };

  const step = () => steps[A.stepIdx];
  const itemOf = (s) => A.plan.items[s.item];
  function enter() {
    const s = step(); lastBeep = null;
    if (!s) return finish();
    if (s.sec) { stepTimer.start(s.sec * 1000); if (paused) stepTimer.pause(); } else stepTimer.start(null);
    persist(); draw();
  }
  function advance() { A.stepIdx++; enter(); }
  // Geri al: son elle yapılan ilerlemeden önceki durum (6 sn boyunca)
  let undo = null;
  const snapshot = () => { undo = { session: structuredClone(A.session), plan: structuredClone(A.plan), stepIdx: A.stepIdx, timer: stepTimer.serialize(), until: Date.now() + 6000 }; };
  function doUndo() {
    if (!undo) return;
    A.session = undo.session; A.plan = undo.plan; A.stepIdx = undo.stepIdx; steps = buildSteps(A.plan);
    stepTimer.restore(undo.timer, { maxGapMs: Infinity }); lastBeep = null; undo = null; anim = null; persist(); draw(); app.toast('Geri alındı');
  }

  function draw() {
    const s = step(); if (!s) return;
    const it = itemOf(s), ex = EXERCISE_BY_ID[it.exId], e = A.session.entries[it.uid];
    const total = steps.length, pct = Math.round((A.stepIdx / total) * 100);
    const nextIt = A.plan.items[s.item + (s.kind === 'feedback' || s.transition ? (s.transition ? 0 : 1) : 1)];
    const showEx = s.transition ? it : it;
    let body = '';
    if (s.kind === 'work') {
      const isTime = !!s.sec;
      body = `<div class="row between"><div><h2>${esc(ex.name)}</h2><p class="muted small">${PHASE[it.phase]} · Set ${s.set + 1}/${it.sets}${s.side ? ' · ' + s.side : ''}${ex.perSide && !isTime ? ' · her taraf' : ''}</p></div><a class="small" href="#/hareket/${ex.id}" data-a="info">Teknik</a></div>${BENEFITS[ex.id] ? `<p class="small" style="margin:0;color:var(--accent)">${esc(BENEFITS[ex.id])}</p>` : ''}
        <div class="anim-host"></div>
        ${isTime ? `<div class="clock" id="clk">${fmtDur(s.sec)}</div>` : `
        <div class="row between"><span>Tekrar <span class="muted small">(hedef ${it.reps})</span></span><div class="stepper"><button data-a="r-" aria-label="Azalt">−</button><output id="reps">${e.sets[s.set]?.reps ?? it.reps}</output><button data-a="r+" aria-label="Artır">+</button></div></div>
        ${it.weight != null ? `<div class="row between"><span>Ağırlık (kg)</span><div class="stepper"><button data-a="w-">−</button><output id="wt">${it.weight}</output><button data-a="w+">+</button></div></div>` : ''}`}
        <div class="run-ctrl"><button class="btn" data-a="pause">${paused ? PLAY : PAUSE}</button>${isTime ? `<button class="btn primary" data-a="done" data-hold>Erken bitir<small>basılı tut</small></button>` : `<button class="btn primary" data-a="done">✓ Set bitti</button>`}<button class="btn" data-a="more">⋯</button></div>`;
    } else if (s.kind === 'rest') {
      body = `<h2>${s.sideSwitch ? 'Taraf değiştir' : s.transition ? 'Hazırlan' : 'Dinlen'}</h2>
        <div class="clock rest" id="clk">${fmtDur(s.sec)}</div>
        ${nextIt || s.transition ? `<div class="next">${thumb(EXERCISE_BY_ID[(s.transition ? it : itemOf(steps[A.stepIdx + 1] || s)).exId])}<div class="grow"><span class="muted small">Sıradaki</span><br><b>${esc(EXERCISE_BY_ID[(s.transition ? it : itemOf(steps[A.stepIdx + 1] || s)).exId].name)}</b><div class="muted small">${esc(doseText(s.transition ? it : itemOf(steps[A.stepIdx + 1] || s)))}</div></div></div>` : ''}
        <div class="anim-host"></div>
        <div class="run-ctrl"><button class="btn" data-a="pause">${paused ? PLAY : PAUSE}</button><button class="btn primary" data-a="done">Atla</button><button class="btn" data-a="plus">+15 sn</button></div>`;
    } else {
      body = `<h2>${esc(ex.name)} nasıldı?</h2><p class="muted small">${e.sets.length}/${it.sets} set kaydedildi</p>
        <label class="f">Zorluk</label><div class="chips">${DIFFICULTY.map((l, i) => `<button class="chip ${e.difficulty === i + 1 ? 'on' : ''}" data-a="dif" data-v="${i + 1}">${l}</button>`).join('')}</div>
        <label class="f">Ağrı bu hareketle</label><div class="chips">${[['azaldi', 'Azaldı'], ['ayni', 'Değişmedi / yok'], ['artti', 'Arttı']].map(([v, l]) => `<button class="chip ${e.painChange === v ? 'on' : ''}" data-a="pc" data-v="${v}">${l}</button>`).join('')}</div>
        <div id="painLv" ${e.painChange === 'artti' ? '' : 'hidden'}><label class="f">Ağrı şiddeti: <b id="plv">${e.pain ?? 3}</b>/10</label><input type="range" min="1" max="10" value="${e.pain ?? 3}" id="pain"><div class="note warn small" style="margin-top:8px">Ağrıyı artıran hareket durdurulacak ve tekrar önerilmeyecek. Kütüphaneden istediğinde yeniden açabilirsin.</div></div>
        ${nextIt ? `<div class="next" style="margin-top:12px">${thumb(EXERCISE_BY_ID[nextIt.exId])}<div class="grow"><span class="muted small">Sıradaki</span><br><b>${esc(EXERCISE_BY_ID[nextIt.exId].name)}</b></div></div>` : ''}
        <button class="btn big primary" data-a="fb" style="margin-top:12px">${nextIt ? 'Devam' : 'Antrenmanı bitir'}</button>`;
    }
    main.innerHTML = `<div class="run"><div class="run-top"><button class="icon-btn" data-a="exit" aria-label="Çık">✕</button><div class="bar"><i style="width:${pct}%"></i></div><span class="small muted num" id="act">${fmtDur(clock.elapsed() / 1000)}</span></div><button class="btn sm primary undo" data-a="undo" ${undo && undo.until > Date.now() ? '' : 'hidden'}>↶ Geri al</button>${body}
      <button class="btn sm ghost danger" data-a="flag">Uyuşma / baş dönmesi / yayılan ağrı var</button></div>`;
    const host = main.querySelector('.anim-host');
    const a = animOf(showEx.exId ? EXERCISE_BY_ID[showEx.exId] : ex);
    if (host) {
      if (anim && animFor === it.uid + s.kind) { host.replaceWith(anim.el); } else {
        anim?.destroy?.();
        if (a) { const el = document.createElement('div'); host.replaceWith(el); anim = { ...mountAnimator(el, a, { compact: s.kind !== 'work' }), el }; animFor = it.uid + s.kind; }
        else { host.innerHTML = `<div class="note small">${esc(ex.animNote || 'Bu hareket için animasyon yok; teknik sayfasındaki adımları izle.')}</div>`; anim = null; }
      }
    }
    update();
  }
  function update() {
    const ub = main.querySelector('[data-a="undo"]'); if (ub) ub.hidden = !(undo && undo.until > Date.now());
    const s = step(); if (!s) return;
    const act = main.querySelector('#act'); if (act) act.textContent = fmtDur(clock.elapsed() / 1000);
    if (!s.sec) return;
    const rem = stepTimer.remaining() / 1000, el = main.querySelector('#clk');
    if (el) el.textContent = fmtDur(Math.ceil(rem));
    const sec = Math.ceil(rem);
    if (sec <= 3 && sec > 0 && lastBeep !== sec && !paused) { lastBeep = sec; if (app.store.settings().sound) beep(660, 120); }
    if (stepTimer.done() && !paused) {
      if (app.store.settings().sound) beep(990, 380); if (app.store.settings().vibrate) vibrate(s.kind === 'work' ? [200, 80, 200] : 300);
      if (s.kind === 'work' && s.last) logSet(A.session, itemOf(s).uid, { dur: s.sec, weight: itemOf(s).weight });
      advance();
    }
  }
  async function finish() {
    clock.pause();
    const regions = [...new Set([...Object.keys(A.session.painBefore || {}), ...(p.info.limitations || [])])];
    const done = (painAfter) => {
      ended = true;
      const s = finishSession(A.session, { activeSec: clock.elapsed() / 1000, painAfter });
      app.update((pp) => { pp.sessions.push(s); pp.active = null; const pl = pp.plans[partKey(s.date, A.plan.part || 1)]; if (pl) pl.status = 'done'; pp.proposals.push(...generateProposals(pp, s.date)); });
      keepAwake(false); summary(s); app.backup?.(true);
    };
    if (!regions.length) return done(null);
    modal(`<h2>Antrenman sonrası ağrı</h2><p class="muted small">Öncesiyle karşılaştırmak için (0–10)</p>${regions.map((r) => `<div class="row"><span class="grow">${REGIONS[r]}</span><input type="range" min="0" max="10" value="${A.session.painBefore?.[r] ?? 0}" data-r="${r}" style="max-width:55%"></div>`).join('')}
      <button class="btn big primary" data-act="ok" style="margin-top:14px">Kaydet</button>`, (act, _b, sh) => {
      if (act !== 'ok') return;
      const pa = {}; sh.querySelectorAll('[data-r]').forEach((i) => { pa[i.dataset.r] = +i.value; }); done(pa); return true;
    });
  }
  function summary(s) {
    const pct = Math.round(completion(s) * 100);
    const pb = Math.max(0, ...Object.values(s.painBefore || {})), pa = s.painAfter ? Math.max(0, ...Object.values(s.painAfter)) : null;
    document.body.classList.remove('focus');
    main.innerHTML = `<div class="card hero"><h1>Tebrikler!</h1><p class="muted">${s.status === 'completed' ? 'Antrenman tamamlandı.' : 'Antrenman kısmen tamamlandı ve kaydedildi.'}</p>
      <div class="grid3" style="margin-top:12px"><div class="stat"><b>${fmtDur(s.activeSec)}</b><span>aktif süre</span></div><div class="stat"><b>%${pct}</b><span>tamamlanma</span></div><div class="stat"><b>${Object.values(s.entries).reduce((a, e) => a + e.sets.length, 0)}</b><span>set</span></div></div></div>
      ${pa != null && pa > pb ? `<div class="note warn">Ağrın antrenman sonrası arttı (${pb} → ${pa}). Bir sonraki plan daha hafif hazırlanacak; ağrı sürerse sağlık profesyoneline danış.</div>` : ''}
      <a class="btn big primary" href="#/">Ana sayfa</a><a class="btn big" href="#/gelisim" style="margin-top:10px">Gelişim</a>`;
  }

  main.onclick = async (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, s = step(), it = s && itemOf(s);
    if (a === 'info') { ev.preventDefault(); persist(); stepTimer.pause(); paused = true; persist(); app.go('#/hareket/' + it.exId); return; }
    if (a === 'r-' || a === 'r+') { const o = main.querySelector('#reps'); o.textContent = Math.max(0, +o.textContent + (a === 'r+' ? 1 : -1)); return; }
    if (a === 'w-' || a === 'w+') { const ws = (p.equipment.dumbbell.weights || []).map(Number).sort((x, y) => x - y); const o = main.querySelector('#wt'); const i = ws.indexOf(+o.textContent); o.textContent = ws[Math.max(0, Math.min(ws.length - 1, i + (a === 'w+' ? 1 : -1)))] ?? o.textContent; return; }
    if (a === 'pause') { paused = !paused; if (paused) { stepTimer.pause(); clock.pause(); } else { stepTimer.resume(); clock.resume(); } persist(); draw(); return; }
    if (a === 'plus') { stepTimer.addTime(15000); persist(); update(); return; }
    if (a === 'undo') return doUndo();
    if (a === 'done') {
      snapshot();
      if (s.kind === 'work') {
        const reps = main.querySelector('#reps'), wt = main.querySelector('#wt');
        if (s.last) logSet(A.session, it.uid, s.sec ? { dur: Math.round(stepTimer.elapsed() / 1000), weight: it.weight } : { reps: +reps.textContent, weight: wt ? +wt.textContent : it.weight });
      }
      advance(); return;
    }
    if (a === 'dif') { A.session.entries[it.uid].difficulty = +b.dataset.v; persist(); draw(); return; }
    if (a === 'pc') { A.session.entries[it.uid].painChange = b.dataset.v; persist(); draw(); return; }
    if (a === 'fb') {
      const e = A.session.entries[it.uid], pain = main.querySelector('#pain');
      const r = feedback(A.session, it.uid, { difficulty: e.difficulty, painChange: e.painChange, pain: e.painChange === 'artti' ? +pain.value : null });
      if (r.blocked) { undo = null; app.update((pp) => blockExercise(pp, it.exId, `Antrenmanda ağrıyı artırdı (${e.pain}/10)`)); app.toast(EXERCISE_BY_ID[it.exId].name + ' durduruldu; yeniden önerilmeyecek'); } else snapshot();
      advance(); return;
    }
    if (a === 'more') {
      const alts = alternativesFor(it, p, { pain: A.session.painBefore });
      modal(`<h2>${esc(EXERCISE_BY_ID[it.exId].name)}</h2><div class="stack" style="margin-top:10px"><button class="btn" data-act="skip">Bu hareketi atla</button>
        ${alts.length ? `<h3>Değiştir</h3><ul class="list">${alts.map((x) => `<li>${thumb(x)}<span class="grow">${esc(x.name)}</span><button class="btn sm" data-act="rep" data-id="${x.id}">Seç</button></li>`).join('')}</ul>` : ''}
        <button class="btn" data-act="close">Kapat</button></div>`, (act, bb) => {
        if (act === 'skip') { confirmBox(EXERCISE_BY_ID[it.exId].name + ' atlansın mı? Bu hareketin kalan setleri yapılmamış sayılır.', 'Atla').then((y) => { if (y) { snapshot(); A.stepIdx = skipItem(A.session, steps, A.stepIdx, it.uid); enter(); } }); return true; }
        if (act === 'rep') {
          const uid = it.uid; A.plan = replaceItem(A.plan, uid, bb.dataset.id, p);
          const ni = A.plan.items.find((x) => x.uid === uid);
          A.session.entries[uid] = { exId: ni.exId, phase: ni.phase, target: { sets: ni.sets, reps: ni.reps, dur: ni.dur, weight: ni.weight }, sets: [], difficulty: null, painChange: null, pain: null, skipped: false };
          steps = buildSteps(A.plan); A.stepIdx = steps.findIndex((x) => x.item === s.item && !x.transition); anim = null; enter(); return true;
        }
      });
      return;
    }
    if (a === 'flag') {
      stepTimer.pause(); clock.pause(); paused = true; persist();
      modal(`<h2>Antrenmanı durdur</h2><p>Bu belirtiler ciddiye alınmalı. Antrenmanı burada bitiriyoruz; bugün tekrar zorlama.</p><div class="note bad small">${RED_FLAGS.map((f) => esc(f.label)).join(' · ')} gibi belirtilerde bir hekim veya fizyoterapiste başvur. Göğüs ağrısı, ani güç kaybı veya şiddetli baş dönmesinde acil yardım (112) ara.</div>
        <button class="btn big primary" data-act="stop" style="margin-top:12px">Durdur ve kaydet</button><button class="btn" data-act="close" style="width:100%;margin-top:8px">Yanlış dokundum</button>`, (act) => {
        if (act !== 'stop') return;
        ended = true; const s2 = finishSession(A.session, { status: 'partial', activeSec: clock.elapsed() / 1000 }); s2.stoppedForSymptoms = true;
        app.update((pp) => { pp.sessions.push(s2); pp.active = null; (pp.checkins[s2.date] ||= {}).redFlags = ['numb']; pp.checkins[s2.date].updatedAt = new Date().toISOString(); });
        keepAwake(false); summary(s2); return true;
      });
      return;
    }
    if (a === 'exit') {
      stepTimer.pause(); clock.pause(); const wasPaused = paused; paused = true; persist(); draw();
      modal(`<h2>Antrenmandan çık</h2><div class="stack" style="margin-top:10px"><button class="btn big" data-act="later">Sonra devam et</button><button class="btn big primary" data-act="save">Şimdi bitir ve kaydet</button><button class="btn danger" data-act="discard">Kaydetmeden sil</button><button class="btn ghost" data-act="close">Devam et</button></div>`, async (act) => {
        if (act === 'later') { keepAwake(false); app.go('#/'); return true; }
        if (act === 'save') { finish(); return true; }
        if (act === 'discard') { if (await confirmBox('Bu antrenmanın kayıtları silinsin mi?', 'Sil')) { ended = true; app.update((pp) => { pp.active = null; }); keepAwake(false); app.go('#/'); } return true; }
        if (act === 'close') { paused = wasPaused; if (!paused) { stepTimer.resume(); clock.resume(); } persist(); draw(); return true; }
      });
    }
  };
  main.oninput = (e) => { if (e.target.id === 'pain') { main.querySelector('#plv').textContent = e.target.value; A.session.entries[itemOf(step()).uid].pain = +e.target.value; } };

  bindHold(main, () => app.toast('Yanlışlıkla basmayı önlemek için basılı tut'));
  const iv = setInterval(() => { update(); if (++tick % 20 === 0) persist(); }, 250);
  const vis = () => { if (document.visibilityState === 'visible') { keepAwake(true); update(); } else persist(); };
  document.addEventListener('visibilitychange', vis);
  keepAwake(true);
  if (A.timer) { persist(); draw(); } else enter();
  return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); anim?.destroy?.(); persist(); keepAwake(false); };
}
