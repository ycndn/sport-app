// Animasyon kontrol sayfası: her hareketin anahtar karelerini ve doğrulama sonucunu tek sayfada çizer.
import { EXERCISES } from '../src/data/exercises.js';
import { frameMarkup, svgOpen, tracePaths } from '../src/ui/animator.js';
import { validateAnim } from '../src/engine/skeleton.js';
import { writeFileSync } from 'fs';
const ids = process.argv[2] ? process.argv[2].split(',') : null;
const css = `body{font:12px system-ui;background:#fff;margin:8px}.row{display:flex;gap:4px;align-items:center;margin-bottom:6px}.lab{width:120px}.anim-svg{width:200px;height:150px;border:1px solid #ddd}
.floor{stroke:#999;stroke-width:1.5}.bone{stroke:#1d2733;stroke-width:6;stroke-linecap:round;fill:none}.far .bone{stroke:#9aa5b1}.far.same .bone{stroke:#1d2733}.hand,.foot{stroke-width:4.5}
.head{fill:#1d2733}.eye{fill:#fff}.nose{stroke:#1d2733;stroke-width:3;stroke-linecap:round}.jt{fill:#fff;stroke:#1d2733;stroke-width:1}.hl{stroke:#ff6a3d;stroke-width:12;stroke-linecap:round;opacity:.45;fill:none}.hlc{fill:#ff6a3d;opacity:.45}
.trace{stroke:#0a84ff;stroke-dasharray:3 3;fill:none;stroke-width:1.2}.arrhead{fill:#0a84ff}.ang{font:600 9px monospace;fill:#0a84ff}.eq rect,.eq circle{fill:#444}.eq line{stroke:#666;stroke-width:3}.band{stroke:#1aa260;stroke-width:2.5;fill:none}
.wall{fill:#e6e1d8}.ball{fill:#e2364b}.string{stroke:#888;stroke-width:1}.bad{color:#c00}`;
let html = `<style>${css}</style>`;
for (const ex of EXERCISES) {
  if (!ex.anim || (ids && !ids.includes(ex.id))) continue;
  const v = validateAnim(ex.anim), tr = tracePaths(ex.anim);
  const ts = ex.anim.kf.map((k) => k.t).concat([...(ex.anim.kf.length < 3 ? [0.25, 0.75] : [])]).sort();
  html += `<div class="row"><div class="lab"><b>${ex.id}</b><br>${v.ok ? 'OK' : '<span class=bad>' + v.errors.slice(0, 3).join('<br>') + '</span>'}</div>` +
    ts.map((t) => svgOpen() + frameMarkup(ex.anim, t + 0.0001, { traces: tr }) + '</svg>').join('') + '</div>';
}
writeFileSync(process.argv[3] || 'sheet.html', html);
