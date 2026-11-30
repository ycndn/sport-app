// AnimationEngine (çizim + oynatıcı): tek ortak SVG iskelet çizici. Hareketler yalnızca veriyle tanımlanır.
import { PLAY, PAUSE } from './dom.js';
import { sample, solve, samplePose, jointAngle, BONES, FLOOR, dir, add } from '../engine/skeleton.js';

const W = 320, H = 240;
const f = (n) => Math.round(n * 10) / 10;
const pt = (p) => `${f(p[0])},${f(p[1])}`;
const line = (a, b, cls) => `<line class="${cls}" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`;
const SEGMENTS = {
  upperArmN: ['shN', 'elN'], foreArmN: ['elN', 'wrN'], upperArmF: ['shF', 'elF'], foreArmF: ['elF', 'wrF'],
  thighN: ['hpN', 'knN'], shinN: ['knN', 'anN'], thighF: ['hpF', 'knF'], shinF: ['knF', 'anF'], neckSeg: ['neck', 'headBase'],
};

function trunkPath(J, spine) {
  const h = J.hip, n = J.neck;
  const d = [n[0] - h[0], n[1] - h[1]], L = Math.hypot(...d) || 1;
  const dorsal = [d[1] / L, -d[0] / L]; // sırt tarafı (baktığı yönün tersine dik)
  const c = [(h[0] + n[0]) / 2 + dorsal[0] * spine * 2, (h[1] + n[1]) / 2 + dorsal[1] * spine * 2];
  return `M${pt(h)} Q${pt(c)} ${pt(n)}`;
}
function limb(J, s, cls) {
  return line(J['sh' + s], J['el' + s], cls) + line(J['el' + s], J['wr' + s], cls) + line(J['wr' + s], J['ha' + s], cls + ' hand') +
    line(J['hp' + s], J['kn' + s], cls) + line(J['kn' + s], J['an' + s], cls) + line(J['an' + s], J['to' + s], cls + ' foot');
}
function equipment(anim, J, meta) {
  let s = '';
  for (const e of anim.equip || []) {
    if (e.type === 'dumbbell') { const p = J[e.at]; s += `<g class="eq"><rect x="${f(p[0] - 7)}" y="${f(p[1] - 4)}" width="14" height="8" rx="2"/><rect x="${f(p[0] - 9)}" y="${f(p[1] - 6)}" width="4" height="12" rx="1.5"/><rect x="${f(p[0] + 5)}" y="${f(p[1] - 6)}" width="4" height="12" rx="1.5"/></g>`; }
    else if (e.type === 'bar') s += `<g class="eq"><line x1="${e.at[0] - 40}" y1="${e.at[1] - 14}" x2="${e.at[0] - 40}" y2="${e.at[1]}"/><line x1="${e.at[0] + 40}" y1="${e.at[1] - 14}" x2="${e.at[0] + 40}" y2="${e.at[1]}"/><circle cx="${e.at[0]}" cy="${e.at[1]}" r="3.2"/></g>`;
    else if (e.type === 'band') s += `<path class="band" d="M${pt(typeof e.from === 'string' ? J[e.from] : e.from)} L${pt(J[e.to])}"/>`;
    else if (e.type === 'anchor') s += `<rect class="eq" x="${e.at[0] - 3}" y="${e.at[1] - 6}" width="6" height="12" rx="1"/>`;
    else if (e.type === 'wallL') s += `<rect class="wall" x="0" y="20" width="${e.x}" height="${FLOOR - 20}"/>`;
    else if (e.type === 'post') s += `<rect class="wall" x="${e.x - 4}" y="20" width="8" height="${FLOOR - 20}"/>`;
    else if (e.type === 'step') s += `<rect class="wall" x="${e.x}" y="${FLOOR - e.h}" width="${e.w}" height="${e.h}" rx="2"/>`;
    else if (e.type === 'roll') s += `<circle class="eq" cx="${e.at[0]}" cy="${e.at[1]}" r="8" style="fill:var(--line)"/>`;
    else if (e.type === 'chair') s += `<g class="eq"><rect x="${e.x}" y="${e.y}" width="46" height="5" rx="2"/><line x1="${e.x + 3}" y1="${e.y}" x2="${e.x + 3}" y2="${FLOOR}"/><line x1="${e.x + 43}" y1="${e.y}" x2="${e.x + 43}" y2="${FLOOR}"/><line x1="${e.x + 2}" y1="${e.y - 58}" x2="${e.x + 2}" y2="${e.y}"/></g>`;
    else if (e.type === 'wall') s += `<rect class="wall" x="${e.x}" y="20" width="${W - e.x}" height="${FLOOR - 20}"/>`;
    else if (e.type === 'headball') {
      const b = meta.props[e.prop]; if (!b) continue;
      const top = add(J.head, dir(meta.headAngle + 60), BONES.head);
      s += `<path class="string" d="M${pt(top)} L${pt(b)}"/><circle class="ball" cx="${f(b[0])}" cy="${f(b[1])}" r="6"/>`;
    }
  }
  return s;
}

// Tek kare SVG içeriği (DOM'suz; testlerde ve önizlemede de kullanılır)
export function frameMarkup(anim, t, opts = {}) {
  const { J, meta } = sample(anim, t);
  const front = anim.view === 'front';
  let s = '';
  if (!anim.noFloor) s += `<line class="floor" x1="0" y1="${FLOOR}" x2="${W}" y2="${FLOOR}"/>`;
  if (opts.trace !== false && opts.traces) for (const [k, d] of Object.entries(opts.traces)) s += `<path class="trace" d="${d}" marker-end="url(#arr)"/>`;
  s += equipment({ equip: (anim.equip || []).filter((e) => ['wall', 'wallL', 'post', 'step', 'bar', 'anchor', 'chair', 'roll'].includes(e.type)) }, J, meta);
  for (const h of anim.highlight || []) {
    if (h === 'trunk') s += `<path class="hl" d="${trunkPath(J, meta.spine)}"/>`;
    else if (h === 'hip') s += `<circle class="hlc" cx="${f(J.hip[0])}" cy="${f(J.hip[1])}" r="9"/>`;
    else if (SEGMENTS[h]) s += line(J[SEGMENTS[h][0]], J[SEGMENTS[h][1]], 'hl');
  }
  s += `<g class="far${front ? ' same' : ''}">${limb(J, 'F', 'bone')}</g>`;
  s += `<path class="bone trunk" d="${trunkPath(J, meta.spine)}"/>`;
  if (front) s += line(J.shN, J.shF, 'bone') + line(J.hpN, J.hpF, 'bone');
  s += line(J.neck, J.headBase, 'bone');
  const hd = J.head, ha = meta.headAngle;
  s += `<circle class="head" cx="${f(hd[0])}" cy="${f(hd[1])}" r="${BONES.head}"/>`;
  if (front) {
    const yw = meta.yaw * 6, e1 = add(add(hd, dir(ha - 90), 4.5 - yw), dir(ha), 1.5), e2 = add(add(hd, dir(ha + 90), 4.5 + yw), dir(ha), 1.5);
    s += `<circle class="eye" cx="${f(e1[0])}" cy="${f(e1[1])}" r="1.4"/><circle class="eye" cx="${f(e2[0])}" cy="${f(e2[1])}" r="1.4"/>`;
    if (Math.abs(meta.yaw) > 0.15) { const n = add(add(hd, dir(ha + 90), meta.yaw * 10), dir(ha + 180), 2); s += `<circle class="eye" cx="${f(n[0])}" cy="${f(n[1])}" r="1.6"/>`; }
  } else {
    const nose = add(hd, dir(ha + 90), BONES.head), eye = add(add(hd, dir(ha + 90), 6), dir(ha), 2.5);
    s += `<circle class="eye" cx="${f(eye[0])}" cy="${f(eye[1])}" r="1.4"/>` + line(add(hd, dir(ha + 90), BONES.head - 3), add(nose, dir(ha + 120), 2), 'nose');
  }
  s += `<g class="near">${limb(J, 'N', 'bone')}</g>`;
  s += equipment({ equip: (anim.equip || []).filter((e) => !['wall', 'wallL', 'post', 'step', 'bar', 'anchor', 'chair', 'roll'].includes(e.type)) }, J, meta);
  for (const k of J ? Object.keys(J) : []) if (/^(el|kn|sh|hp|wr|an)[NF]$|^hip$|^neck$/.test(k) && !(k.endsWith('F') && !front)) s += `<circle class="jt" cx="${f(J[k][0])}" cy="${f(J[k][1])}" r="2.4"/>`;
  if (opts.angles !== false) for (const a of anim.angles || []) {
    const v = Math.round(jointAngle(J, a)), p = J[a === 'hip' ? 'hip' : a];
    s += `<text class="ang" x="${f(p[0] + 7)}" y="${f(p[1] - 6)}">${v}°</text>`;
  }
  return s;
}
export function tracePaths(anim, n = 60) {
  const out = {};
  for (const j of anim.trace || []) {
    let d = '';
    for (let i = 0; i <= n; i++) { const { J } = sample(anim, i / n); d += (i ? 'L' : 'M') + pt(J[j]); }
    out[j] = d;
  }
  return out;
}
export const SVG_DEFS = `<defs><marker id="arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="arrhead"/></marker></defs>`;
export function svgOpen(cls = 'anim-svg') { return `<svg class="${cls}" viewBox="0 0 ${W} ${H}" role="img" xmlns="http://www.w3.org/2000/svg">${SVG_DEFS}`; }

// DOM oynatıcı: oynat/duraklat, baştan, hız, iz/açı göster. Görünmezken kare çizmez.
export function mountAnimator(el, anim, { title = '', compact = false, autoplay = true } = {}) {
  if (!anim) { el.innerHTML = ''; return { destroy() {} }; }
  const traces = tracePaths(anim);
  el.classList.add('animator');
  el.innerHTML = `<div class="anim-stage">${svgOpen()}<g class="fig"></g></svg><span class="anim-badge">${anim.view === 'front' ? 'Ön görünüm' : 'Yan görünüm'}</span></div>` +
    (compact ? '' : `<div class="anim-ctrl"><button type="button" data-a="play" aria-label="Oynat/duraklat">${PAUSE}</button><button type="button" data-a="restart" aria-label="Baştan">↺</button>
    <div class="seg" role="group" aria-label="Hız">${[0.5, 1, 1.5].map((s) => `<button type="button" data-speed="${s}" class="${s === 1 ? 'on' : ''}">${s}×</button>`).join('')}</div>
    <button type="button" data-a="guides" class="on" aria-label="Yardımcı çizgiler">Açı/iz</button></div>`);
  const g = el.querySelector('.fig'), title_ = title;
  let playing = autoplay, speed = 1, guides = true, t = 0, last = performance.now(), raf = 0, visible = true;
  const draw = () => { g.innerHTML = frameMarkup(anim, t, { traces: guides ? traces : null, angles: guides }); };
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (playing && visible) { t = (t + (dt * speed) / anim.dur) % 1; draw(); }
    raf = requestAnimationFrame(loop);
  };
  draw(); raf = requestAnimationFrame(loop);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { visible = es[0].isIntersecting; }) : null;
  io?.observe(el);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'play') { playing = !playing; b.innerHTML = playing ? PAUSE : PLAY; }
    if (b.dataset.a === 'restart') { t = 0; draw(); }
    if (b.dataset.a === 'guides') { guides = !guides; b.classList.toggle('on', guides); draw(); }
    if (b.dataset.speed) { speed = +b.dataset.speed; el.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('on', x === b)); }
  });
  void title_;
  return { destroy() { cancelAnimationFrame(raf); io?.disconnect(); }, setPlaying(p) { playing = p; } };
}
export { solve, samplePose };
