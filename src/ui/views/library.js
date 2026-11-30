// Animasyonlu egzersiz kütüphanesi: liste/filtre ve hareket detayı.
import { esc } from '../dom.js';
import { EXERCISES, EXERCISE_BY_ID, animOf } from '../../data/exercises.js';
import { CATEGORIES, MUSCLES, REGIONS, EQUIPMENT } from '../../data/constants.js';
import { check, missingEquipment, baseDose } from '../../engine/exercises.js';
import { unblockExercise } from '../../engine/progress.js';
import { mountAnimator } from '../animator.js';
import { thumb, doseText } from '../fmt.js';
import { BENEFITS, KNEE, KNEE_INFO, KULUNC } from '../../data/benefits.js';

const EQ = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e.name]));
const LEVEL = ['', 'Başlangıç', 'Orta', 'İleri'];
let filt = { mine: true, cat: '', avail: false, q: '' };

export function render(app, main, params, route) {
  if (route === 'hareket') return detail(app, main, params[0]);
  const p = app.p;
  const cats = [...new Set(EXERCISES.map((e) => e.cat))];
  const draw = () => {
    const list = EXERCISES.filter((e) => (!filt.mine || e.audience.includes(p.id)) && (!filt.cat || e.cat === filt.cat) && (!filt.avail || !missingEquipment(e, p).length) && (!filt.q || e.name.toLocaleLowerCase('tr').includes(filt.q)));
    main.querySelector('#lst').innerHTML = list.length ? list.map((e) => {
      const c = check(e, p, { ignoreTech: true }), miss = missingEquipment(e, p);
      return `<li><a href="#/hareket/${e.id}" style="display:contents;color:inherit;text-decoration:none">${thumb(e)}<div class="grow"><b>${esc(e.name)}</b><div class="muted small">${esc(CATEGORIES[e.cat])} · ${LEVEL[e.level]}${animOf(e) ? '' : ' · yazılı anlatım'}</div>
        ${p.exState[e.id]?.blocked ? '<span class="tag bad">Durduruldu</span>' : miss.length ? `<span class="tag warn">Ekipman yok</span>` : !c.ok && !e.audience.includes(p.id) ? '' : ''}</div></a></li>`;
    }).join('') : '<li class="muted">Sonuç yok.</li>';
  };
  main.innerHTML = `<input type="text" id="q" placeholder="Hareket ara…" value="${esc(filt.q)}" aria-label="Ara">
    <div class="chips" style="margin:10px 0"><button class="chip ${filt.mine ? 'on' : ''}" data-f="mine">${esc(p.name)} için</button><button class="chip ${filt.avail ? 'on' : ''}" data-f="avail">Ekipmanım var</button></div>
    <div class="chips" style="margin-bottom:6px"><button class="chip ${!filt.cat ? 'on' : ''}" data-c="">Tümü</button>${cats.map((c) => `<button class="chip ${filt.cat === c ? 'on' : ''}" data-c="${c}">${CATEGORIES[c]}</button>`).join('')}</div>
    <div class="card"><ul class="list" id="lst"></ul></div>
    <p class="muted small">${EXERCISES.length} hareket · ${EXERCISES.filter((e) => animOf(e)).length} animasyonlu. Animasyonlar ortak iskelet motoruyla, biyomekanik kısıtlara karşı doğrulanmış verilerle çizilir.</p>`;
  draw();
  main.oninput = (e) => { if (e.target.id === 'q') { filt.q = e.target.value.trim().toLocaleLowerCase('tr'); draw(); } };
  main.onclick = (e) => {
    const f = e.target.closest('[data-f]'), c = e.target.closest('[data-c]');
    if (f) { filt[f.dataset.f] = !filt[f.dataset.f]; f.classList.toggle('on'); draw(); }
    if (c) { filt.cat = c.dataset.c; main.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === c)); draw(); }
  };
}

function detail(app, main, id) {
  const ex = EXERCISE_BY_ID[id], p = app.p;
  if (!ex) { main.innerHTML = `<div class="card"><p>Hareket bulunamadı.</p><a class="btn" href="#/hareketler">Kütüphane</a></div>`; return; }
  const a = animOf(ex), d = baseDose(ex, p), miss = missingEquipment(ex, p), st = p.exState[ex.id];
  const alts = [...(ex.easier || []).map((x) => ['Daha kolay', x]), ...(ex.harder || []).map((x) => ['Daha zor', x]), ...(ex.alt || []).map((x) => ['Ekipman alternatifi', x])].filter(([, x]) => EXERCISE_BY_ID[x]);
  const li = (arr) => arr.length ? `<ul style="margin:6px 0 0;padding-left:18px">${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted small">—</p>';
  main.innerHTML = `
    <a class="small" href="#/hareketler">← Hareketler</a>
    <h1 style="margin:6px 0">${esc(ex.name)}</h1>
    <div class="row wrap"><span class="tag acc">${esc(CATEGORIES[ex.cat])}</span><span class="tag">${LEVEL[ex.level]}</span>${ex.equipment.map((q) => `<span class="tag ${miss.includes(q) ? 'warn' : ''}">${esc(EQ[q])}</span>`).join('')}</div>
    ${st?.blocked ? `<div class="note bad" style="margin-top:10px">Bu hareket durduruldu: ${esc(st.blockedReason || '')}. <button class="btn sm" data-a="unblock">Yeniden etkinleştir</button></div>` : ''}
    ${miss.length ? `<div class="note warn small" style="margin-top:10px">Eksik ekipman: ${miss.map((m) => EQ[m]).join(', ')}.${(ex.alt || []).length ? ' Planlayıcı alternatif hareketi kullanır.' : ''}</div>` : ''}
    ${BENEFITS[ex.id] ? `<div class="card" style="border-color:var(--accent)"><h3>Ne kazanırsın?</h3><p>${esc(BENEFITS[ex.id])}</p>${KULUNC.has(ex.id) ? '<span class="tag acc">Kulunç açıcı</span> ' : ''}${KNEE.has(ex.id) ? '<span class="tag acc">Diz / dolaşım</span>' : ''}</div>` : ''}
    <div class="card" id="anim">${a ? '' : `<p class="muted">${esc(ex.animNote || 'Animasyon yok.')}</p>`}</div>
    ${a && ex.anim == null && ex.animRef ? `<p class="muted small">Animasyon: ${esc(EXERCISE_BY_ID[ex.animRef].name)} örneği.</p>` : ''}
    <div class="card"><h3>Çalışan kaslar</h3><div class="chips" style="margin-top:6px">${ex.muscles.map((m) => `<span class="tag">${esc(MUSCLES[m] || m)}</span>`).join('')}</div>
      <p class="small muted" style="margin-top:8px">Animasyonda vurgulu bölgeler ana çalışan kasları, mavi kesikli çizgi hareket yolunu ve yönünü, mavi sayılar eklem açısını gösterir.</p></div>
    <div class="card"><h3>Senin dozun</h3><p class="num">${esc(doseText({ ...d, exId: ex.id }))} · dinlenme ${d.rest} sn</p></div>
    <div class="card"><h3>Başlangıç pozisyonu</h3><p>${esc(ex.setup)}</p><h3 style="margin-top:12px">Uygulama</h3><ol style="margin:6px 0 0;padding-left:20px">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <h3 style="margin-top:12px">Nefes</h3><p>${esc(ex.breath)}</p></div>
    <div class="card"><h3>Yaygın hatalar</h3>${li(ex.mistakes)}<h3 style="margin-top:12px">Güvenlik</h3>${li(ex.safety)}<h3 style="margin-top:12px">Uygun olmadığı durumlar</h3>${li(ex.notFor)}
      ${Object.keys(ex.loads).length ? `<p class="small muted" style="margin-top:8px">Yüklenen bölgeler: ${Object.keys(ex.loads).map((r) => REGIONS[r]).join(', ')}</p>` : ''}</div>
    ${alts.length ? `<div class="card"><h3>Alternatifler</h3><ul class="list">${alts.map(([k, x]) => `<li>${thumb(EXERCISE_BY_ID[x])}<a class="grow" href="#/hareket/${x}" style="color:inherit">${esc(EXERCISE_BY_ID[x].name)}<br><span class="muted small">${k}</span></a></li>`).join('')}</ul></div>` : ''}
    ${KNEE.has(ex.id) ? `<div class="card"><h3>${esc(KNEE_INFO.title)}</h3><ul class="small" style="padding-left:18px">${KNEE_INFO.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="note bad small">${esc(KNEE_INFO.urgent)}</div></div>` : ''}
    ${ex.cat === 'boxing' ? '<p class="note small">Teknik ayrıntıları boks hocanın tarifiyle uyumlu tut; farklılık varsa hocanın dediğini uygula.</p>' : ''}
    ${p.active ? `<a class="btn big primary" href="#/run" style="margin-top:12px">Antrenmana dön</a>` : ''}`;
  let ctl = null;
  if (a) ctl = mountAnimator(main.querySelector('#anim'), a, { title: ex.name });
  main.onclick = (e) => { if (e.target.closest('[data-a="unblock"]')) { app.update((pp) => unblockExercise(pp, ex.id)); app.toast('Hareket yeniden etkin'); app.render(); } };
  return () => ctl?.destroy();
}
