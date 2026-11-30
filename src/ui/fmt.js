// Ortak biçimlendirme ve küçük görsel parçalar
import { EXERCISE_BY_ID, animOf } from '../data/exercises.js';
import { frameMarkup, svgOpen } from './animator.js';
import { esc } from './dom.js';
import { fmtMin } from '../engine/dates.js';
import { CATEGORIES } from '../data/constants.js';

export function doseText(it, ex = EXERCISE_BY_ID[it.exId]) {
  const per = ex.perSide ? ' (her taraf)' : '';
  const core = ex.mode === 'reps' ? `${it.sets} × ${it.reps} tekrar${per}` : `${it.sets} × ${it.dur} sn${per}`;
  const extra = [it.weight != null ? `${it.weight} kg` : null, it.band ? `bant: ${it.band}` : null].filter(Boolean).join(' · ');
  return core + (extra ? ' · ' + extra : '');
}
const thumbCache = new Map();
export function thumb(ex) {
  const a = animOf(ex);
  if (!a) return `<div class="thumb" aria-hidden="true" style="display:grid;place-items:center;font-size:.7rem;color:var(--muted)">${esc(CATEGORIES[ex.cat] || '')}</div>`;
  if (!thumbCache.has(ex.id)) thumbCache.set(ex.id, `<div class="thumb" aria-hidden="true">${svgOpen()}${frameMarkup(a, a.kf[Math.min(1, a.kf.length - 1)].t + 0.001, { angles: false })}</svg></div>`);
  return thumbCache.get(ex.id);
}
export const PHASE = { warmup: 'Isınma', main: 'Ana bölüm', cooldown: 'Soğuma' };
export const MODE_TAG = { normal: ['', ''], light: ['Hafif gün', 'warn'], course: ['Kurs günü', 'acc'], rest: ['Dinlenme', 'ok'], stop: ['Antrenman yok', 'bad'] };
export function modeTag(mode) { const [t, c] = MODE_TAG[mode] || ['', '']; return t ? `<span class="tag ${c}">${t}</span>` : ''; }
export function planSummary(plan) {
  if (!plan) return '';
  const n = plan.items.filter((i) => i.phase === 'main').length;
  return `${plan.items.length} hareket · ana bölüm ${n} · ~${fmtMin(plan.totalSec)}`;
}
export { fmtMin };
