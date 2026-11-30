// Uçtan uca arayüz testi (Playwright): node tools/smoke.cjs [ekran-görüntüsü-klasörü]
// Kapsam: ilk kurulum, iki profil, tüm sayfalar (konsol hatası yok, 360px'te yatay taşma yok), tam antrenman akışı,
// yarıda bırakılan antrenmanın kaydı, birlikte spor, shadow boxing roundu, ölçüm girişi, tema.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
let fails = 0; const ok = (c, m) => { console.log((c ? 'GEÇTİ ' : 'KALDI ') + m); if (!c) fails++; };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const go = async (h) => { await p.goto(U + h); await p.waitForTimeout(250); };
  const shot = async (n) => SHOTS && p.screenshot({ path: path.join(SHOTS, n + '.png') });
  const overflow = () => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const hold = async (sel) => { const bb = await p.locator(sel).first().boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(750); await p.mouse.up(); await p.waitForTimeout(80); };
  const press = async (sel) => ((await p.locator(sel).first().getAttribute('data-hold')) !== null ? hold(sel) : p.click(sel));
  const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('ycspor.v2')));

  await go('');
  ok(await p.isVisible('[data-who="YC"]'), 'ilk açılış: profil seçimi');
  await p.click('[data-who="YC"]'); await p.waitForTimeout(200);
  ok(p.url().endsWith('#/kurulum'), 'kurulum (başlangıç değerlendirmesi) açılır');
  await p.fill('[name=age]', '28'); await p.fill('[name=weight]', '78'); await p.fill('[name=pushups]', '20');
  await p.click('#pf button.btn.big'); await p.waitForTimeout(300);
  let d = await data();
  ok(d.profiles.YC.setupDone && d.profiles.YC.info.age === 28 && !d.profiles.YHC.setupDone, 'kurulum kaydedildi, YHC etkilenmedi');
  ok(d.profiles.YC.measurements.length === 1 && d.profiles.YC.exState.pushup.level.reps === 12, 'başlangıç kilosu ölçüme, performans başlangıç dozuna yansıdı');
  await shot('01-ana-sayfa');
  for (const r of ['#/program', '#/antrenman', '#/hareketler', '#/hareket/pushup', '#/hareket/hook', '#/takvim', '#/gelisim', '#/profil', '#/boks', '#/birlikte', '#/mobilite']) { await go(r); ok(!(await overflow()), `${r} 360px'te taşma yok`); }
  await go('#/hareket/jab'); await shot('02-hareket');
  await p.click('.anim-ctrl [data-a="play"]'); await p.click('.anim-ctrl [data-speed="0.5"]'); await p.click('.anim-ctrl [data-a="guides"]');
  ok(!(await p.isVisible('.anim-svg .trace')), 'animasyon kontrolleri (duraklat/hız/kılavuz) çalışır');

  await go('#/antrenman'); await p.click('a:has-text("Sonraki gün")'); await p.waitForTimeout(200);
  ok(/#\/antrenman\/\d{4}-\d{2}-\d{2}$/.test(p.url()) && await p.isVisible('a:has-text("Bugün")'), 'sonraki güne geçiş');
  await p.click('a:has-text("Sonraki gün")'); await p.click('a:has-text("‹ Önceki gün")'); await p.click('a:has-text("Bugün")'); await p.waitForTimeout(150);
  ok(p.url().endsWith('#/antrenman'), 'bugüne dönüş');
  await go('#/antrenman'); await p.click('[data-a="settings"]'); await p.click('.modal [data-act="parts"][data-v="3"]'); await p.click('.modal [data-act="min"][data-v="10"]'); await p.click('.modal [data-act="all"]'); await p.click('.modal [data-act="save"]'); await p.waitForTimeout(250);
  await p.click('a:has-text("Sonraki gün")'); await p.waitForTimeout(250);
  ok((await p.locator('h2:has-text("seansı")').count()) === 3 && (await p.locator('.list li').count()) >= 9, 'program ayarı: yarın 3 seans ve hareketleri görünür');
  await go('#/antrenman'); await p.click('[data-a="settings"]'); await p.click('.modal [data-act="parts"][data-v="1"]'); await p.click('.modal [data-act="min"][data-v="30"]'); await p.click('.modal [data-act="save"]'); await p.waitForTimeout(200);
  // Günlük durum → hafif gün
  await go('#/');
  await p.click('[data-a="checkin"]'); await p.click('[data-name="fatigue"][data-v="5"]'); await p.click('.modal [data-act="min"][data-v="5"]'); await p.click('.modal [data-act="save"]'); await p.waitForTimeout(250);
  d = await data(); const today = Object.keys(d.profiles.YC.plans)[0];
  ok(d.profiles.YC.plans[today].mode === 'light' || d.profiles.YC.plans[today].mode === 'course', 'check-in planı uyarladı (' + d.profiles.YC.plans[today].mode + ')');
  ok(d.profiles.YC.plans[today].minutes === 5, 'seçilen süre uygulandı');

  // Tam antrenman akışı (5 dk)
  await go('#/run'); await shot('03-aktif');
  let guard = 0;
  while (guard++ < 200) {
    if (await p.isVisible('text=Tebrikler')) break;
    if (await p.isVisible('.modal [data-act="ok"]')) { await p.click('.modal [data-act="ok"]'); continue; }
    if (await p.isVisible('[data-a="dif"]')) { await p.click('[data-a="dif"][data-v="3"]'); await p.click('[data-a="pc"][data-v="ayni"]'); await p.click('[data-a="fb"]'); continue; }
    await press('[data-a="done"]');
  }
  d = await data(); const s = d.profiles.YC.sessions[0];
  ok(s && s.status === 'completed' && !d.profiles.YC.active, 'tam antrenman tamamlandı ve kaydedildi');
  ok(Object.values(s.entries).every((e) => e.sets.length === e.target.sets), 'tüm setler kaydedildi');
  await shot('04-ozet');

  // Yarıda bırakma ve devam
  await go('#/antrenman'); await p.click('[data-a="regen"]'); await p.waitForTimeout(200);
  await go('#/run');
  const st0 = (await data()).profiles.YC.active?.stepIdx ?? 0;
  if (await p.locator('[data-a="done"][data-hold]').count()) { await p.click('[data-a="done"]'); await p.waitForTimeout(100); ok(((await data()).profiles.YC.active?.stepIdx ?? 0) === st0, 'kısa dokunuş erken bitirmez (basılı tut gerekli)'); }
  await press('[data-a="done"]'); await p.waitForTimeout(150);
  ok(await p.isVisible('[data-a="undo"]'), 'geri al düğmesi görünür');
  await p.click('[data-a="undo"]'); await p.waitForTimeout(150);
  ok(((await data()).profiles.YC.active?.stepIdx ?? 0) === st0, 'geri al önceki adıma döndürür');
  await press('[data-a="done"]'); await p.waitForTimeout(100);
  await p.click('[data-a="exit"]'); await p.click('[data-act="later"]'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(300);
  ok(await p.isVisible('text=Yarım kalan antrenman'), 'yarım kalan antrenman yeniden açılışta görünür');
  await p.click('[data-a="finishActive"]'); await p.click('.modal [data-act="yes"]'); await p.waitForTimeout(200);
  d = await data(); ok(d.profiles.YC.sessions.length === 2 && d.profiles.YC.sessions[1].status === 'partial', 'yarım antrenman kısmi olarak kaydedildi');

  // Ölçüm
  await go('#/gelisim'); await p.fill('#mf [name=weight]', '77.4'); await p.click('#mf button'); await p.waitForTimeout(200);
  d = await data(); ok(d.profiles.YC.measurements.some((m) => m.weight === 77.4), 'ölçüm kaydı');
  await p.fill('#mf [name=weight]', '999'); await p.click('#mf button'); ok(await p.isVisible('#merr:has-text("aralığında")'), 'hatalı ölçüm reddedildi');
  await shot('05-gelisim');

  // Boks roundu
  await go('#/boks'); await shot('06-boks'); await p.click('[data-a="start"]'); await p.waitForTimeout(300);
  await hold('[data-a="skip"]'); await p.waitForTimeout(100); await p.click('.run-ctrl [data-a="end"]'); await p.click('.modal [data-act="yes"]'); await p.waitForTimeout(300);
  d = await data(); ok(d.profiles.YC.sessions.some((x) => x.kind === 'boxing' && x.entries.shadow.sets.length === 1), 'shadow boxing roundu kaydedildi');

  // YHC profili + tema
  await p.click('#swBtn'); await p.click('[data-act="sw"][data-id="YHC"]'); await p.waitForTimeout(250);
  ok(p.url().endsWith('#/kurulum'), 'YHC kurulumu ayrı'); await p.click('#pf button.btn.big'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.documentElement.dataset.profile === 'YHC'), 'YHC teması');
  await go('#/mobilite'); await shot('07-mobilite');
  await p.click('#thBtn'); await p.click('#thBtn'); ok(await p.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'koyu tema'); await go('#/'); await shot('08-yhc-koyu');
  d = await data(); ok(d.profiles.YHC.sessions.length === 0 && d.profiles.YC.sessions.length === 3, 'profil verileri ayrı');

  // Birlikte spor
  await go('#/birlikte'); await shot('09-birlikte'); await p.click('[data-a="go"]'); await p.waitForTimeout(300); await shot('10-birlikte-aktif');
  for (let i = 0; i < 3; i++) { await press('[data-a="skip"]'); await p.waitForTimeout(80); }
  await p.click('.run-ctrl [data-a="end"]'); await p.click('.modal [data-act="ok"]'); await p.waitForTimeout(300);
  d = await data(); ok(d.profiles.YHC.sessions.some((x) => x.together) && d.profiles.YC.sessions.some((x) => x.together), 'birlikte spor iki profile ayrı kaydedildi');
  ok(await p.isVisible('text=kaydını kendi telefonuna aktar'), 'diğer telefona aktarım seçeneği');

  // Veri kaybı → yedek dosyasından geri yükleme
  const backup = await p.evaluate(() => localStorage.getItem('ycspor.v2'));
  const bkPath = path.join(require('os').tmpdir(), 'spor-yedek-test.json');
  fs.writeFileSync(bkPath, JSON.stringify({ ...JSON.parse(backup), kind: 'backup' }));
  await p.evaluate(() => localStorage.clear()); await p.goto(U); await p.waitForTimeout(300);
  ok(await p.isVisible('[data-rs="file"]'), 'veri silinince açılışta geri yükleme seçeneği');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-rs="file"]')]); await fc.setFiles(bkPath); await p.waitForTimeout(500);
  d = await data(); ok(d && d.profiles.YC.sessions.length >= 3 && d.profiles.YHC.sessions.length >= 1 && d.settings.owner, 'yedekten geri yüklendi (iki profil, sahip)');
  ok(errs.length === 0, 'konsol/sayfa hatası yok' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails ? `\n${fails} kontrol başarısız` : '\nTüm arayüz kontrolleri geçti'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
