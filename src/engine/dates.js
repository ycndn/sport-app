// Tarih yardımcıları — yerel gün anahtarı 'YYYY-MM-DD', hafta Pazartesi başlar.
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const weekday = (k) => parseDay(k).getDay();
export const weekStart = (k) => addDays(k, -((weekday(k) + 6) % 7));
export const monthStart = (k) => k.slice(0, 8) + '01';
export const diffDays = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
export const fmtDay = (k, opts = { day: 'numeric', month: 'short', weekday: 'short' }) => parseDay(k).toLocaleDateString('tr-TR', opts);
export const fmtDur = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${pad(s)}`; };
export const fmtMin = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60 ? (m % 60) + ' dk' : ''}`.trim() : `${m} dk`; };
let seq = 0;
export const uid = (p = 'r') => `${p}_${Date.now().toString(36)}${(seq++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 6)}`;
