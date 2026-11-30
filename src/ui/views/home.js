// Kişisel dashboard
import { esc, confirmBox } from '../dom.js';
import { fmtDay, fmtDur } from '../../engine/dates.js';
import { weekStats, monthStats, weekStreak, personalRecords, measurements, generateProposals } from '../../engine/progress.js';
import { completion, finishSession } from '../../engine/session.js';
import { EXERCISE_BY_ID } from '../../data/exercises.js';
import { modeTag, planSummary, fmtMin } from '../fmt.js';
import { COURSE } from '../../data/boxing.js';
import { BUILD, checkUpdate, applyUpdate } from '../../update.js';

export function render(app, main) {
  const p = app.p, d = app.today();
  // ilerleme önerilerini güncel tut (onay bekler)
  const fresh = generateProposals(p, d);
  if (fresh.length) app.update((pp) => pp.proposals.push(...fresh));
  const plan = app.plan(d), ck = p.checkins[d], act = p.active;
  const session = p.sessions.filter((s) => s.date === d && s.status !== 'active').pop();
  const wk = weekStats(p, d), mo = monthStats(p, d), streak = weekStreak(p, d);
  const pending = p.proposals.filter((x) => x.status === 'pending').length;
  const ms = measurements(p), lastM = ms[ms.length - 1];
  const prs = personalRecords(p).slice(0, 4);
  const course = app.isCourseDay(d), trainDay = app.isTrainingDay(d);

  let today;
  const multi = app.parts > 1 ? app.dayPlans(d) : null;
  if (multi && plan?.mode !== 'stop') {
    const next = multi.find((x) => x.status !== 'done');
    today = `<div class="card hero"><span class="muted small">${esc(fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long' }))}${course ? ' · Boks kursu günü' : ''}</span>
      <h1 style="margin:6px 0 8px">Bugün ${multi.length} seans</h1>
      ${multi.map((x) => `<div class="row between" style="padding:8px 0;border-top:1px solid rgb(255 255 255 / .25)"><div><b>${esc(x.partName || x.part + '. seans')}</b><div class="small muted">${esc(planSummary(x))}</div></div>${x.status === 'done' ? '<span class="tag">✓ Tamam</span>' : `<a class="btn sm white" href="#/run/${x.part}">Başlat</a>`}</div>`).join('')}
      ${next ? '' : '<p class="muted">Bugünkü tüm seanslar tamam.</p>'}
      <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm ghost" style="color:#fff;border-color:rgb(255 255 255 / .5)" data-a="checkin">${ck ? 'Durumu güncelle' : 'Günlük durum'}</button><a class="btn sm ghost" style="color:#fff;border-color:rgb(255 255 255 / .5)" href="#/program">Yarın ve bu hafta</a></div></div>`;
  } else if (plan?.mode === 'stop') {
    today = `<div class="card" style="border-color:var(--bad)"><h2>Bugün antrenman önerilmiyor</h2><p>${esc(plan.reasons[0])}</p><button class="btn" data-a="checkin">Durumu güncelle</button></div>`;
  } else if (session) {
    today = `<div class="card hero"><div class="row between"><h2>Bugün tamamlandı</h2><span class="tag">${session.status === 'completed' ? 'Tamam' : 'Kısmi'}</span></div>
      <p class="muted">${fmtDur(session.activeSec)} aktif süre · tamamlanma %${Math.round(completion(session) * 100)}</p>
      <div class="row" style="margin-top:10px"><a class="btn white" href="#/gelisim">Gelişimi gör</a><button class="btn ghost" style="color:#fff;border-color:rgb(255 255 255 / .5)" data-a="again">Yeni plan</button></div></div>`;
  } else {
    const restDay = !plan && !trainDay && !course;
    today = `<div class="card hero"><div class="row between"><span class="muted small">${esc(fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long' }))}</span>${course ? '<span class="tag">Boks kursu günü</span>' : ''}</div>
      <h1 style="margin:6px 0 2px">${restDay ? 'Dinlenme günü' : 'Bugünkü antrenman'}</h1>
      <p class="muted">${restDay ? 'Dinlenmek de antrenmanın parçası. İstersen kısa ve hafif bir seans yapabilirsin.' : plan ? esc(planSummary(plan)) : `Hedef: günde ${app.parts} × ${app.sessionMinutes} dk`}</p>
      ${plan ? `<div class="row" style="margin:6px 0">${modeTag(plan.mode)}</div>` : ''}
      <button class="btn big white" data-a="start" style="margin-top:12px">${restDay ? 'Hafif seans başlat' : '▶ Antrenmanı başlat'}</button>
      <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm ghost" style="color:#fff;border-color:rgb(255 255 255 / .5)" data-a="checkin">${ck ? 'Durumu güncelle' : 'Günlük durum'}</button><a class="btn sm ghost" style="color:#fff;border-color:rgb(255 255 255 / .5)" href="#/antrenman">Planı düzenle</a><a class="btn sm ghost" style="color:#fff;border-color:rgb(255 255 255 / .5)" href="#/program">Yarın / hafta</a></div></div>`;
  }

  main.innerHTML = `
  ${app.update_?.available ? `<div class="card" style="border-color:var(--accent)"><div class="row between"><div><b>Yeni sürüm hazır</b><div class="muted small">Verilerin korunur, kaldığın yerden devam edersin.</div></div><button class="btn sm primary" data-a="upd">Güncelle</button></div></div>` : ''}
  ${(() => { const s = app.store.settings(), gh = s.gh || {}, has = Object.values(app.store.data.profiles).some((x) => x.sessions.length || x.measurements.length);
    const left = app.tokenDaysLeft?.();
    if (gh.token && left != null && left <= 30) return `<div class="card" style="border-color:var(--${left <= 0 ? 'bad' : 'warn'})"><b>${left <= 0 ? 'Yedek anahtarının süresi doldu' : `Yedek anahtarının süresi ${left} gün içinde doluyor`}</b><p class="small muted">Otomatik yedeğin durmaması için GitHub'da anahtarı yenile (Settings → Developer settings → Fine-grained tokens → Regenerate) ve yenisini yapıştır.</p><div class="row"><input type="password" id="ghTokHome" placeholder="yeni github_pat_…" class="grow"><button class="btn primary" data-a="ghConnect">Kaydet</button></div><label class="f">Yeni geçerlilik tarihi</label><input type="date" id="ghExpHome"></div>`;
    if (gh.token && gh.lastError) return `<div class="card" style="border-color:var(--bad)"><b>GitHub yedeği başarısız</b><p class="small muted">${esc(gh.lastError)}</p><a class="btn sm" href="#/profil">Ayarları aç</a></div>`;
    if (!gh.token && !s.ghDismissed) return `<div class="card" style="border-color:var(--accent)"><b>Otomatik yedeği aç</b><p class="small muted">GitHub anahtarını bir kez yapıştır; verilerin gizli <code>spor-yedek</code> deposuna otomatik yedeklenir.</p>
      <div class="row"><input type="password" id="ghTokHome" placeholder="github_pat_…" autocomplete="off" class="grow"><button class="btn primary" data-a="ghConnect">Bağlan</button></div><label class="f">Anahtarın geçerlilik tarihi</label><input type="date" id="ghExpHome" value="2027-11-30">
      <div class="row between" style="margin-top:6px"><details><summary class="small">Anahtar nasıl alınır?</summary><ol class="small" style="padding-left:18px"><li>github.com/new → ad <code>spor-yedek</code> → <b>Private</b> → oluştur.</li><li>github.com/settings/personal-access-tokens/new → Only select repositories: <code>spor-yedek</code> → Contents: <b>Read and write</b> → oluştur, kopyala.</li></ol></details><button class="btn sm ghost" data-a="ghLater">Sonra</button></div></div>`;
    if (gh.token || !has) return '';
    const last = s.lastBackupAt ? Math.floor((Date.now() - Date.parse(s.lastBackupAt)) / 86400000) : null;
    if (last != null && last < 7) return '';
    return `<div class="card" style="border-color:var(--warn)"><b>Verilerini yedekle</b><p class="small muted">${last == null ? 'Henüz yedek yok.' : `Son yedek ${last} gün önce.`} Tarayıcı verisi silinirse tüm kayıtlar gider.</p><div class="row wrap"><button class="btn sm primary" data-a="bkfile">Dosyaya yedekle (iCloud)</button><a class="btn sm" href="#/profil">Otomatik GitHub yedeği kur</a></div></div>`; })()}
  ${act ? `<div class="card" style="border-color:var(--warn)"><h3>Yarım kalan antrenman</h3><p class="muted small">${esc(fmtDay(act.session.date))} · %${Math.round(completion(act.session) * 100)} tamamlandı</p>
    <div class="row"><a class="btn primary grow" href="#/run">Devam et</a><button class="btn grow" data-a="finishActive">Kaydet ve bitir</button></div></div>` : ''}
  ${today}
  <div class="card"><div class="row between"><h2>Bu hafta</h2><span class="muted small">${streak ? `${streak} haftalık seri` : 'Haftalık hedef'}</span></div>
    <div class="grid3" style="margin-top:10px"><div class="stat"><b>${wk.sessions}/${wk.target}</b><span>antrenman</span></div><div class="stat"><b>${wk.minutes}</b><span>dakika</span></div><div class="stat"><b>%${Math.round(wk.completion * 100)}</b><span>tamamlanma</span></div></div>
    <div class="bar" style="margin-top:12px"><i style="width:${Math.min(100, (wk.sessions / wk.target) * 100)}%"></i></div>
    <p class="muted small" style="margin-top:8px">Bu ay: ${mo.sessions} antrenman · ${mo.minutes} dk${p.id === 'YC' && mo.rounds ? ` · ${mo.rounds} round` : ''}</p></div>
  ${pending ? `<a class="card" style="display:block;text-decoration:none;color:inherit;border-color:var(--accent)" href="#/gelisim"><b>${pending} ilerleme önerisi</b> onayını bekliyor →</a>` : ''}
  <div class="grid2">
    ${p.id === 'YC' ? `<a class="card flat" style="text-decoration:none;color:inherit;margin:0" href="#/boks"><h3>🥊 Boks Akademisi</h3><p class="muted small">Ders ${p.boxing.currentLesson}: ${esc((p.boxing.course || COURSE).find((l) => l.n === p.boxing.currentLesson)?.title || '')}</p></a>`
    : `<a class="card flat" style="text-decoration:none;color:inherit;margin:0" href="#/mobilite"><h3>🧘 Mobilite &amp; Pilates</h3><p class="muted small">5–30 dk nazik rutinler</p></a>`}
    <a class="card flat" style="text-decoration:none;color:inherit;margin:0" href="#/birlikte"><h3>👥 Birlikte spor</h3><p class="muted small">Ortak zamanlayıcı, kişiye özel hareket</p></a>
  </div>
  <div class="card"><div class="row between"><h2>Son ölçüm</h2><a class="small" href="#/gelisim">Ekle</a></div>
    ${lastM ? `<div class="grid3" style="margin-top:10px">${lastM.weight != null ? `<div class="stat"><b>${lastM.weight}</b><span>kg</span></div>` : ''}${lastM.fat != null ? `<div class="stat"><b>%${lastM.fat}</b><span>yağ (tahmini)</span></div>` : ''}${lastM.muscle != null ? `<div class="stat"><b>%${lastM.muscle}</b><span>kas (tahmini)</span></div>` : ''}</div><p class="muted small">${esc(fmtDay(lastM.date))}</p>` : '<p class="muted small">Henüz ölçüm yok.</p>'}</div>
  ${prs.length ? `<div class="card"><h2>Kişisel rekorlar</h2><ul class="list" style="margin-top:6px">${prs.map((r) => `<li><span class="grow">${esc(EXERCISE_BY_ID[r.exId].name)}</span><b class="num">${r.reps ? r.reps + ' tekrar' : r.dur + ' sn'}${r.weight ? ' · ' + r.weight + ' kg' : ''}</b></li>`).join('')}</ul></div>` : ''}
  <div class="card flat"><div class="row between"><span class="small muted">Uygulama sürümü: <b class="num">${esc(BUILD)}</b></span><button class="btn sm" data-a="upd">En güncel sürüme geç</button></div></div>
  ${p.id === 'YHC' ? `<div class="note small">Boyun ve eklem ağrıların için bir hekim ya da fizyoterapist değerlendirmesi öneririz. Bu uygulama teşhis koymaz ve iyileşme garantisi vermez. Uyuşma, güç kaybı, baş dönmesi veya kola/bacağa yayılan ağrı olursa antrenmanı bırak ve profesyonel destek al.</div>` : ''}`;

  main.onclick = async (e) => {
    const b = e.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return;
    if (a === 'upd') {
      if (p.active) app.update((pp) => { pp.active.updatedAt = new Date().toISOString(); });
      b.disabled = true; b.textContent = 'Kontrol ediliyor…';
      try {
        const u = await checkUpdate();
        if (!u.available) { b.disabled = false; b.textContent = 'En güncel sürüme geç'; return app.toast(u.current === 'dev' ? 'Geliştirme sürümü: güncelleme yalnızca yayındaki uygulamada çalışır' : 'En güncel sürümdesin (' + u.current + ')'); }
        b.textContent = 'Yeni sürüm yükleniyor…'; app.toast('Yeni sürüm (' + u.latest + ') yükleniyor; verilerin korunuyor'); await applyUpdate();
      } catch { b.disabled = false; b.textContent = 'En güncel sürüme geç'; app.toast('Bağlantı yok: güncelleme kontrol edilemedi'); }
      return;
    }
    if (a === 'bkfile') { await app.backupFile(); return app.render(); }
    if (a === 'ghLater') { app.store.setSetting('ghDismissed', true); return app.render(); }
    if (a === 'ghConnect') {
      const tok = main.querySelector('#ghTokHome').value.trim(); if (!tok) return app.toast('Anahtarı yapıştır');
      b.disabled = true; b.textContent = 'Bağlanıyor…';
      try { const r = await app.ghConnect(tok, main.querySelector('#ghExpHome')?.value); app.toast(r ? 'Otomatik yedek açık ✓ İlk yedek alındı' : 'Bağlandı; ilk yedek sonra denenecek', 4000); }
      catch (err) { app.toast(err.message, 6000); }
      return app.render();
    }
    if (a === 'checkin') app.checkin();
    if (a === 'start') {
      if (!p.checkins[d]) return app.checkin({ then: (pl) => (pl.mode === 'stop' ? app.render() : app.go('#/run')) });
      const pl = app.ensurePlan(d); if (pl.mode === 'stop') return app.render();
      app.go('#/run');
    }
    if (a === 'again') { app.ensurePlan(d, { force: true }); app.go('#/antrenman'); }
    if (a === 'finishActive' && (await confirmBox('Yarım kalan antrenman şu ana kadarki kayıtlarla kaydedilsin mi?', 'Kaydet'))) {
      app.update((pp) => { const s = finishSession(pp.active.session, { status: 'partial', activeSec: pp.active.activeSec || pp.active.session.activeSec }); pp.sessions.push(s); pp.active = null; });
      app.toast('Kısmi antrenman kaydedildi'); app.render();
    }
  };
  void fmtMin;
}
