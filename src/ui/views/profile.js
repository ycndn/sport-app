// Profil: başlangıç değerlendirmesi (güncellenebilir), ekipman, boks müfredatı, ayarlar, hatırlatma, PIN, yedekleme.
import { esc, toast, saveFile, pickFile, confirmBox, modal } from '../dom.js';
import { REGIONS, GOALS, DAY_NAMES, EQUIPMENT, BAND_LEVELS } from '../../data/constants.js';
import { COURSE } from '../../data/boxing.js';
import { uid } from '../../engine/dates.js';

const chip = (name, v, on, label) => `<button type="button" class="chip ${on ? 'on' : ''}" data-tg="${name}" data-v="${v}">${esc(label)}</button>`;
const num = (v) => (v === '' || v == null || !isFinite(+v) ? null : +v);

export function render(app, main, _params, route) {
  const p = app.p, setup = route === 'kurulum', I = p.info, course = p.boxing.course || COURSE;
  const form = `
  <form id="pf">
  ${setup && !app.store.settings().gh.token ? `<div class="card" style="border-color:var(--accent)"><h2>Otomatik yedek (önerilir)</h2><p class="muted small">GitHub anahtarını (token) bir kez yapıştır; verilerin gizli <code>spor-yedek</code> deponda otomatik yedeklenir. Boş bırakabilirsin.</p>
    <input type="password" id="ghTokSetup" placeholder="github_pat_…" autocomplete="off" value="${esc(app.store.settings().gh.token || '')}">
    <label class="f">Anahtarın geçerlilik tarihi</label><input type="date" id="ghExpSetup" value="${app.store.settings().gh.expires || '2027-11-30'}">
    <details style="margin-top:6px"><summary class="small">Anahtar nasıl alınır?</summary><ol class="small" style="padding-left:18px"><li>github.com/new → ad <code>spor-yedek</code> → <b>Private</b> → oluştur.</li><li>github.com/settings/personal-access-tokens/new → Only select repositories: <code>spor-yedek</code> → Contents: <b>Read and write</b> → oluştur, kopyala.</li></ol></details></div>` : ''}
  <div class="card"><h2>${setup ? 'Başlangıç değerlendirmesi' : 'Kişisel bilgiler'}</h2>${setup ? '<p class="muted small">Planlar bu bilgilere göre oluşur. Her şeyi sonradan değiştirebilirsin.</p>' : ''}
    <div class="grid2"><div><label class="f">Görünen ad</label><input type="text" name="name" value="${esc(p.name)}" maxlength="20"></div><div><label class="f">Yaş</label><input type="number" name="age" min="10" max="100" value="${I.age ?? ''}"></div>
    <div><label class="f">Boy (cm)</label><input type="number" name="height" min="100" max="230" value="${I.height ?? ''}"></div><div><label class="f">Kilo (kg)</label><input type="number" step="0.1" name="weight" min="25" max="300" value="${I.weight ?? ''}"></div></div>
    <label class="f">Deneyim</label><select name="experience">${[['baslangic', 'Başlangıç'], ['orta', 'Orta'], ['ileri', 'İleri']].map(([k, l]) => `<option value="${k}" ${I.experience === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label class="f">Fiziksel kısıtlar / hassas bölgeler</label><div class="chips">${Object.entries(REGIONS).map(([k, l]) => chip('limitations', k, I.limitations.includes(k), l)).join('')}</div>
    <label class="f">Hedefler</label><div class="chips">${Object.entries(GOALS).map(([k, l]) => chip('goals', k, I.goals.includes(k), l)).join('')}</div>
    <label class="f">Antrenman için uygun günler</label><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => chip('days', d, I.days.includes(d), DAY_NAMES[d].slice(0, 3))).join('')}</div>
    ${p.id === 'YC' ? `<label class="f">Boks kursu günleri</label><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => chip('courseDays', d, I.courseDays.includes(d), DAY_NAMES[d].slice(0, 3))).join('')}</div>` : ''}
    <div class="grid2"><div><label class="f">Günde seans sayısı</label><select name="sessionsPerDay">${[1, 2, 3].map((n) => `<option value="${n}" ${(I.sessionsPerDay || 1) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div><label class="f">Seans başına süre (dk)</label><input type="number" name="sessionMinutes" min="5" max="120" value="${I.sessionMinutes || Math.round((I.dailyMinutes || 20) / (I.sessionsPerDay || 1))}"></div><div><label class="f">Haftalık hedef (antrenman)</label><input type="number" name="weeklySessions" min="1" max="7" value="${I.weeklySessions}"></div></div>
    <label class="f">Mevcut performans</label><div class="grid3"><div><input type="number" name="pushups" min="0" max="200" placeholder="Şınav" value="${I.performance.pushups ?? ''}" aria-label="Tek seferde şınav"></div><div><input type="number" name="pullups" min="0" max="100" placeholder="Barfiks" value="${I.performance.pullups ?? ''}" aria-label="Barfiks"></div><div><input type="number" name="plankSec" min="0" max="900" placeholder="Plank sn" value="${I.performance.plankSec ?? ''}" aria-label="Plank süresi"></div></div>
    <label class="f">Sağlık notu (isteğe bağlı, yalnızca bu cihazda)</label><textarea name="medicalNote" maxlength="500">${esc(I.medicalNote)}</textarea></div>

  <div class="card"><h2>Ekipman</h2><p class="muted small">Eksik ekipman için planlayıcı alternatif hareket seçer.</p>
    <ul class="list">${EQUIPMENT.filter((e) => !e.fixed).map((e) => { const q = p.equipment[e.id]; return `<li style="flex-wrap:wrap"><label class="row grow"><input type="checkbox" name="eq_${e.id}" ${q.has ? 'checked' : ''}> ${esc(e.name)}</label>
      ${e.weights ? `<input type="text" name="weights" value="${(q.weights || []).join(', ')}" placeholder="ör. 2, 4, 6" style="max-width:150px" aria-label="Dumbbell ağırlıkları (kg)"><span class="small muted">kg</span>` : ''}
      ${e.levels ? `<div class="chips" style="width:100%">${BAND_LEVELS.map((l) => chip('bands', l, (q.levels || []).includes(l), l)).join('')}</div>` : ''}</li>`; }).join('')}</ul></div>
  <button class="btn big primary">${setup ? 'Kaydet ve başla' : 'Kaydet'}</button>
  </form>`;

  const extra = setup ? '' : `
  ${p.id === 'YC' ? `<div class="card"><h2>Boks kursu</h2><label class="f">Şu anki ders</label><select id="lesson">${course.map((l) => `<option value="${l.n}" ${p.boxing.currentLesson === l.n ? 'selected' : ''}>${l.n}. ${esc(l.title)}</option>`).join('')}</select>
    <label class="row" style="margin-top:10px"><input type="checkbox" id="cons" ${p.boxing.consolidate ? 'checked' : ''}> Önceki dersler tam oturmadı — pekiştirme modu</label>
    <p class="muted small">Ev planı yalnızca bu derse kadar öğrenilen teknikleri kullanır.</p><button class="btn sm" data-a="course">Müfredatı düzenle</button></div>` : ''}
  <div class="card"><h2>Ayarlar</h2><div class="stack">
    <label class="row"><input type="checkbox" data-set="sound" ${app.store.settings().sound ? 'checked' : ''}> Sesli uyarı</label>
    <label class="row"><input type="checkbox" data-set="vibrate" ${app.store.settings().vibrate ? 'checked' : ''}> Titreşim (destekleyen cihazlarda)</label>
    ${p.id === 'YC' ? `<label class="row"><input type="checkbox" data-set="voice" ${app.store.settings().voice ? 'checked' : ''}> Shadow boxing'de kombinasyonları sesli söyle</label>` : ''}
    <div class="row"><span class="grow">Bu telefonun sahibi</span><select id="owner">${Object.keys(app.store.data.profiles).map((id) => `<option ${app.store.settings().owner === id ? 'selected' : ''}>${id}</option>`).join('')}</select></div></div></div>
  <div class="card"><h2>Hatırlatma</h2><p class="muted small">Antrenman günlerin için telefon takvimine tekrarlayan etkinlik ve alarm ekler (internet gerekmez).</p>
    <div class="row"><input type="time" id="rt" value="${app.store.settings().reminderTime}" style="max-width:140px"><button class="btn" data-a="ics">Takvime ekle (.ics)</button></div></div>
  <div class="card"><h2>Gizlilik</h2><p class="muted small">Tüm veriler yalnızca bu cihazda saklanır; sunucuya gönderilmez. PIN, profilin bu cihazda başkası tarafından açılmasını engeller.</p>
    <div class="row wrap"><button class="btn" data-a="pin">${p.pin ? 'PIN değiştir' : 'PIN belirle'}</button>${p.pin ? '<button class="btn danger" data-a="nopin">PIN kaldır</button>' : ''}</div></div>
  <div class="card"><h2>Otomatik GitHub yedeği</h2>
    <p class="muted small">Veriler değiştikçe (en sık 15 dk'da bir) ve her antrenman sonunda <b>gizli</b> GitHub deponuza yedeklenir; eski sürümler Git geçmişinde kalır. Tarayıcı verisi silinirse açılış ekranından geri yüklenir.</p>
    <label class="f">Gizli yedek deposu</label><input type="text" id="ghRepo" value="${esc(app.store.settings().gh.repo || 'ycndn/spor-yedek')}" autocapitalize="off" spellcheck="false">
    <label class="f">Anahtar (fine-grained token)</label><input type="password" id="ghTok" value="${esc(app.store.settings().gh.token || '')}" autocomplete="off" placeholder="github_pat_…">
    <label class="f">Anahtarın geçerlilik tarihi</label><input type="date" id="ghExp" value="${app.store.settings().gh.expires || '2027-11-30'}">
    ${app.store.settings().gh.token && app.tokenDaysLeft() != null ? `<p class="small ${app.tokenDaysLeft() <= 30 ? 'bad' : 'muted'}">Anahtar ${esc(new Date(app.store.settings().gh.expires + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }))} tarihine kadar geçerli (${Math.max(0, app.tokenDaysLeft())} gün kaldı).</p>` : ''}
    <div class="row wrap" style="margin-top:10px"><button class="btn primary" data-a="ghSave">Bağlan ve yedekle</button>${app.store.settings().gh.token ? '<button class="btn" data-a="ghNow">Şimdi yedekle</button><button class="btn" data-a="ghRestore">GitHub\'dan geri yükle</button><button class="btn danger" data-a="ghOff">Bağlantıyı kaldır</button>' : ''}</div>
    <p class="small" style="margin-top:8px">${app.store.settings().gh.lastError ? `<span class="bad">Son deneme başarısız: ${esc(app.store.settings().gh.lastError)}</span>` : app.store.settings().gh.lastAt ? `<span class="ok">Son yedek: ${esc(new Date(app.store.settings().gh.lastAt).toLocaleString('tr-TR'))}</span>` : '<span class="muted">Henüz bağlı değil.</span>'}</p>
    <details style="margin-top:6px"><summary class="small">Nasıl kurulur? (bir kez, 3 dk)</summary><ol class="small" style="padding-left:18px">
      <li>GitHub'da <b>New repository</b> → ad: <code>spor-yedek</code> → <b>Private</b> seç → oluştur.</li>
      <li>Settings → Developer settings → <b>Fine-grained tokens</b> → Generate new token.</li>
      <li>Repository access: <b>Only select repositories</b> → <code>spor-yedek</code>. Permissions → Repository → <b>Contents: Read and write</b>. Süreyi en uzun seç (süre dolunca yenilemen gerekir).</li>
      <li>Oluşan anahtarı kopyala, buraya yapıştır, “Bağlan ve yedekle”ye bas. İkinci telefonda aynı depo ve anahtar kullanılabilir.</li></ol></details></div>
  <div class="card"><h2>Veri ve yedek</h2><p class="small ${app.persisted ? 'ok' : 'muted'}">${app.persisted ? 'Tarayıcı bu uygulamanın verilerini kalıcı olarak saklıyor.' : 'Uygulamayı ana ekrandan kullan; Safari geçmişini temizlemek ana ekran uygulamasının verisine genelde dokunmaz.'}</p>${app.store.settings().lastBackupAt ? `<p class="small muted">Son dosya yedeği: ${esc(new Date(app.store.settings().lastBackupAt).toLocaleDateString('tr-TR'))}</p>` : ''}<p class="muted small">İki telefon arasında aktarım: “Profili dışa aktar” ile dosyayı diğer telefona gönder, orada “İçe aktar” de. Kayıtlar birleştirilir, silinmez.</p>
    <div class="stack"><button class="btn" data-a="exp">${esc(p.name)} profilini dışa aktar</button><button class="btn" data-a="all">Tam yedek (iki profil)</button><button class="btn" data-a="imp">İçe aktar</button><button class="btn danger" data-a="reset">${esc(p.name)} verilerini sıfırla</button><button class="btn danger" data-a="wipe">Bu cihazdaki tüm verileri sil (iki profil)</button></div></div>
  <p class="muted small" style="text-align:center">YC &amp; YHC Spor · sürüm 0.1.0</p>`;
  main.innerHTML = form + extra;

  main.onclick = async (e) => {
    const t = e.target.closest('[data-tg]');
    if (t) { t.classList.toggle('on'); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'exp') { const r = await saveFile(`spor-${p.id}-${app.today()}.json`, app.store.exportProfile(p.id)); if (r !== 'cancel') toast('Dosya hazır'); }
    if (a === 'all') await app.backupFile();
    if (a === 'ghSave' || a === 'ghNow') {
      const cfg = { repo: main.querySelector('#ghRepo').value.trim(), token: main.querySelector('#ghTok').value.trim() };
      try { let r; if (a === 'ghSave') { app.store.setSetting('gh', { ...app.store.settings().gh, repo: cfg.repo }); toast('Bağlanıyor…'); r = await app.ghConnect(cfg.token, main.querySelector('#ghExp').value); } else { toast('Yedekleniyor…'); r = await app.backup(true); } toast(r ? 'Yedeklendi ✓' : 'Yedeklenemedi: ' + (app.store.settings().gh.lastError || 'bağlantı yok'), 4000); }
      catch (err) { toast(err.message, 5000); }
      return app.render();
    }
    if (a === 'ghRestore') return app.ghRestoreDialog();
    if (a === 'ghOff' && (await confirmBox('GitHub yedek bağlantısı bu cihazdan kaldırılsın mı? (GitHub\'daki yedekler silinmez)', 'Kaldır'))) { app.store.setSetting('gh', { repo: '', token: '', lastAt: null, lastError: null, hash: null }); return app.render(); }
    if (a === 'imp') { const txt = await pickFile(); if (!txt) return; try { const ids = app.store.importText(txt); toast('Birleştirildi: ' + ids.join(', ')); app.render(); } catch (err) { toast(err.message, 4000); } }
    if (a === 'reset' && (await confirmBox(`${p.name} profilinin TÜM antrenman, ölçüm ve plan kayıtları silinsin mi? Önce yedek almanı öneririz.`, 'Sıfırla'))) { app.store.resetProfile(p.id); toast('Profil sıfırlandı'); app.go('#/kurulum'); }
    if (a === 'wipe' && (await confirmBox('Bu cihazdaki TÜM profiller, antrenmanlar, ölçümler ve ayarlar silinsin mi? Geri alınamaz.', 'Hepsini sil'))) { app.store.wipeAll(); app.unlocked.clear(); location.hash = '#/'; app.render(); return; }
    if (a === 'pin' || a === 'nopin') {
      if (a === 'nopin') { await app.store.setPin(p.id, null); toast('PIN kaldırıldı'); return app.render(); }
      modal(`<h2>PIN belirle</h2><input class="pin" type="password" inputmode="numeric" maxlength="8" id="pin1" placeholder="4–8 rakam" style="margin:12px auto;display:block"><div class="row"><button class="btn grow" data-act="close">Vazgeç</button><button class="btn primary grow" data-act="ok">Kaydet</button></div>`,
        async (act, _b, sh) => { if (act !== 'ok') return; const v = sh.querySelector('#pin1').value; if (!/^\d{4,8}$/.test(v)) { toast('4–8 rakam gir'); return; } await app.store.setPin(p.id, v); app.unlocked.add(p.id); toast('PIN kaydedildi'); app.render(); return true; });
    }
    if (a === 'ics') { const time = main.querySelector('#rt').value || '19:00'; app.store.setSetting('reminderTime', time); await saveFile(`antrenman-${p.id}.ics`, ics(p, time), 'text/calendar'); }
    if (a === 'course') {
      modal(`<h2>Boks müfredatı</h2><p class="muted small">Her satır bir ders: <code>Başlık | teknik1, teknik2</code>. Teknik kodları: guard, footwork, jab, cross, hook, uppercut, slip, roll, pivot, combo, shadow, body, counter, overhand, block, parry, interval.</p>
        <textarea id="ct" style="min-height:300px;font-size:.85rem">${esc(course.map((l) => `${l.title} | ${l.tech.join(', ')}`).join('\n'))}</textarea>
        <div class="row" style="margin-top:10px"><button class="btn" data-act="def">Varsayılan</button><button class="btn grow" data-act="close">Vazgeç</button><button class="btn primary grow" data-act="ok">Kaydet</button></div>`,
      (act, _b, sh) => {
        if (act === 'def') { app.update((pp) => { pp.boxing.course = null; }, { meta: true }); app.render(); return true; }
        if (act !== 'ok') return;
        const lines = sh.querySelector('#ct').value.split('\n').map((s) => s.trim()).filter(Boolean);
        if (!lines.length) { toast('En az bir ders gerekli'); return; }
        const c = lines.map((s, i) => { const [title, tech = ''] = s.split('|'); return { n: i + 1, title: title.trim(), tech: tech.split(',').map((x) => x.trim()).filter(Boolean) }; });
        app.update((pp) => { pp.boxing.course = c; pp.boxing.currentLesson = Math.min(pp.boxing.currentLesson, c.length); }, { meta: true }); app.render(); return true;
      });
    }
  };
  main.onchange = (e) => {
    if (e.target.id === 'ghExp' && app.store.settings().gh.token) { app.store.setSetting('gh', { ...app.store.settings().gh, expires: e.target.value || null }); toast('Geçerlilik tarihi kaydedildi'); return app.render(); }
    const s = e.target.dataset.set; if (s) { app.store.setSetting(s, e.target.checked); return; }
    if (e.target.id === 'lesson') { app.update((pp) => { pp.boxing.currentLesson = +e.target.value; }, { meta: true }); toast('Ders güncellendi'); }
    if (e.target.id === 'cons') { app.update((pp) => { pp.boxing.consolidate = e.target.checked; }, { meta: true }); toast(e.target.checked ? 'Pekiştirme modu açık' : 'Pekiştirme modu kapalı'); }
    if (e.target.id === 'owner') { app.store.setSetting('owner', e.target.value); toast('Bu telefon: ' + e.target.value); }
  };
  main.querySelector('#pf').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), on = (n) => [...main.querySelectorAll(`[data-tg="${n}"].on`)].map((b) => b.dataset.v);
    const weights = String(f.get('weights') || '').split(/[,;\s]+/).map((x) => +x.replace(',', '.')).filter((x) => x > 0 && x <= 100);
    const days = on('days').map(Number);
    if (!days.length) return toast('En az bir uygun gün seç');
    const w = num(f.get('weight'));
    app.update((pp) => {
      pp.name = String(f.get('name') || pp.id).trim() || pp.id;
      Object.assign(pp.info, { age: num(f.get('age')), height: num(f.get('height')), weight: w, experience: f.get('experience'), limitations: on('limitations'), goals: on('goals'), days, courseDays: pp.id === 'YC' ? on('courseDays').map(Number) : [], sessionMinutes: Math.min(120, Math.max(5, num(f.get('sessionMinutes')) || 20)), weeklySessions: Math.min(7, Math.max(1, num(f.get('weeklySessions')) || 3)), sessionsPerDay: Math.min(3, Math.max(1, num(f.get('sessionsPerDay')) || 1)), medicalNote: String(f.get('medicalNote') || '') });
      pp.info.dailyMinutes = pp.info.sessionMinutes * pp.info.sessionsPerDay;
      Object.assign(pp.info.performance, { pushups: num(f.get('pushups')), pullups: num(f.get('pullups')), plankSec: num(f.get('plankSec')) });
      for (const eq of EQUIPMENT) if (!eq.fixed) pp.equipment[eq.id].has = !!f.get('eq_' + eq.id);
      pp.equipment.dumbbell.weights = [...new Set(weights)].sort((a, b) => a - b);
      pp.equipment.band.levels = on('bands');
      if (w && !pp.measurements.some((m) => !m.deleted)) pp.measurements.push({ id: uid('ms'), date: app.today(), weight: w, source: 'manual', updatedAt: new Date().toISOString() });
      const wasSetup = pp.setupDone; pp.setupDone = true;
      // ilk kurulumda başlangıç performansından gerçekçi başlangıç dozu
      if (!wasSetup) {
        const lv = (id, o) => { pp.exState[id] = { ...(pp.exState[id] || {}), level: { ...(pp.exState[id]?.level || {}), ...o }, updatedAt: new Date().toISOString() }; };
        const pu = pp.info.performance.pushups, pl = pp.info.performance.pullups, pk = pp.info.performance.plankSec;
        if (pu != null) lv('pushup', { reps: Math.max(5, Math.min(25, Math.round(pu * 0.6))) });
        if (pl != null && pl > 0) lv('pullup', { reps: Math.max(1, Math.min(15, Math.round(pl * 0.6))) });
        if (pk != null) lv('plank', { dur: Math.max(15, Math.min(120, Math.round((pk * 0.6) / 5) * 5)) });
      }
      for (const k of Object.keys(pp.plans)) if (k.slice(0, 10) >= app.today() && !pp.plans[k].status && !pp.plans[k].edited) delete pp.plans[k];
    }, { meta: true });
    const tokEl = main.querySelector('#ghTokSetup'), tok = tokEl?.value.trim();
    if (tok) {
      try { await app.ghConnect(tok, main.querySelector('#ghExpSetup')?.value); toast('Kaydedildi · otomatik yedek açık ✓', 3500); }
      catch (err) { toast('Profil kaydedildi; yedek bağlanamadı: ' + err.message, 6000); }
    } else toast('Kaydedildi');
    app.go(setup ? '#/' : '#/profil');
  };
}

function ics(p, time) {
  const [hh, mm] = time.split(':'), by = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const days = (p.info.days || []).map((d) => by[d]).join(',');
  const now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const start = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}T${hh}${mm}00`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//YC YHC Spor//TR', 'BEGIN:VEVENT', `UID:${p.id}-antrenman@yc-yhc-spor`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT' + (p.info.dailyMinutes || 20) + 'M',
    `RRULE:FREQ=WEEKLY;BYDAY=${days}`, `SUMMARY:${p.name} antrenman`, 'DESCRIPTION:YC & YHC Spor uygulamasını aç ve günlük durumunu gir.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Antrenman zamanı', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
