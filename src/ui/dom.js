// Küçük, bağımlılıksız UI yardımcıları.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let toastT;
export function toast(msg, ms = 2600) {
  let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms);
}

// Alt sayfa (bottom sheet). onClick(action, btn, sheetEl) → true dönerse kapanır.
export function modal(html, onClick) {
  const wrap = document.createElement('div'); wrap.className = 'modal';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { wrap.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', async (e) => {
    if (e.target === wrap) return close();
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'close') return close();
    if (onClick && (await onClick(b.dataset.act, b, wrap.firstChild)) === true) close();
  });
  document.addEventListener('keydown', key);
  document.body.appendChild(wrap);
  wrap.querySelector('input,button,select')?.focus();
  return { close, el: wrap.firstChild };
}
export function confirmBox(text, okLabel = 'Evet') {
  return new Promise((res) => {
    const m = modal(`<p>${esc(text)}</p><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="no">Vazgeç</button><button class="btn primary" data-act="yes">${esc(okLabel)}</button></div>`,
      (a) => { res(a === 'yes'); return true; });
    m.el.parentElement.addEventListener('click', (e) => { if (e.target === m.el.parentElement) res(false); });
  });
}

export async function saveFile(name, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const file = typeof File !== 'undefined' ? new File([blob], name, { type }) : null;
  if (file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 'downloaded';
}
export function pickFile(accept = '.json,application/json') {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => { const f = i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(null); r.readAsText(f); };
    i.click();
  });
}

// Sesli uyarı / titreşim / ses sentezi (tarayıcı yerleşik; harici servis yok)
let actx;
export function beep(freq = 880, ms = 140, vol = 0.18) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = freq; o.type = 'sine'; g.gain.value = vol;
    o.connect(g); g.connect(actx.destination); o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000); o.stop(actx.currentTime + ms / 1000 + 0.02);
  } catch { /* ses yok */ }
}
export const vibrate = (p) => { try { navigator.vibrate?.(p); } catch { /* yok */ } };
export function speak(text) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR'; u.rate = 1.1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* yok */ }
}
let lock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); return true; }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { return false; }
  return !!lock;
}

const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  dumbbell: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',
  run: 'M13 4a2 2 0 1 0 0 .1M7 21l3-6 3 2v4M10 15l1-5 4 3h4M11 10l-4 1-2 4',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};
export const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

// Basit SVG çizgi grafik (tarih ↦ değer)
export function lineChart(points, { unit = '', h = 160 } = {}) {
  if (points.length < 2) return `<p class="muted small">Grafik için en az iki ölçüm gerekli.</p>`;
  const W = 320, H = h, P = { l: 34, r: 8, t: 10, b: 20 };
  const vs = points.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo || 1) * 0.15;
  const y0 = lo - pad, y1 = hi + pad;
  const t0 = Date.parse(points[0].date), t1 = Date.parse(points[points.length - 1].date) || t0 + 1;
  const X = (d) => P.l + ((Date.parse(d) - t0) / (t1 - t0 || 1)) * (W - P.l - P.r);
  const Y = (v) => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const grid = [0, 0.5, 1].map((k) => { const v = y0 + (y1 - y0) * k; return `<line class="gr" x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="2" y="${Y(v) + 4}">${v.toFixed(1)}</text>`; }).join('');
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.date).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
  const dots = points.map((p) => `<circle class="pt" cx="${X(p.date).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3"><title>${p.date}: ${p.v} ${unit}</title></circle>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik">${grid}<path class="ln" d="${d}"/>${dots}<text x="${P.l}" y="${H - 4}">${points[0].date.slice(5)}</text><text x="${W - P.r - 30}" y="${H - 4}">${points[points.length - 1].date.slice(5)}</text></svg></div>`;
}

export const PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
export const PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>';

// Basılı tutarak onay: data-hold taşıyan düğme ~0,6 sn basılı tutulunca tıklanmış sayılır; kısa dokunuş yok sayılır.
export const HOLD_MS = 600;
export function bindHold(root, onShortTap) {
  let t = null, btn = null;
  const cancel = () => { clearTimeout(t); t = null; btn?.classList.remove('holding'); btn = null; };
  root.onpointerdown = (e) => {
    const b = e.target.closest('[data-hold]'); if (!b || b.disabled) return;
    btn = b; b.classList.add('holding');
    t = setTimeout(() => { const x = btn; cancel(); x.dataset.held = '1'; vibrate(30); x.click(); }, HOLD_MS);
  };
  root.onpointerup = root.onpointercancel = root.onpointerleave = () => { if (t) cancel(); };
  if (root._holdClick) root.removeEventListener('click', root._holdClick, true);
  root._holdClick = (e) => {
    const b = e.target.closest('[data-hold]'); if (!b) return;
    if (b.dataset.held) { delete b.dataset.held; return; }
    e.stopImmediatePropagation(); e.preventDefault(); onShortTap?.(b);
  };
  root.addEventListener('click', root._holdClick, true);
}
