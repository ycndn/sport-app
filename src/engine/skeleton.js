// AnimationEngine (matematik katmanı): parametrik 2B iskelet, ileri/ters kinematik, keyframe interpolasyonu, doğrulama.
// Açı kuralı (derece, mutlak, dünya): 0 = yukarı, 90 = +x (figürün baktığı yön), 180 = aşağı, -90 = geri.
// SVG koordinatları: y aşağı doğru artar. Zemin y = FLOOR.
export const FLOOR = 224;
export const BONES = { neck: 9, head: 12, trunk: 52, upperArm: 29, foreArm: 26, hand: 8, thigh: 43, shin: 42, foot: 15, shoulderHalf: 17, hipHalf: 10 };
export const LIMBS = ['armN', 'armF', 'legN', 'legF'];
const R = Math.PI / 180;
export const dir = (a) => [Math.sin(a * R), -Math.cos(a * R)];
export const add = (p, v, l) => [p[0] + v[0] * l, p[1] + v[1] * l];
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const angleOf = (f, t) => Math.atan2(t[0] - f[0], -(t[1] - f[1])) / R;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const norm = (a) => ((a % 360) + 540) % 360 - 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerpAngle = (a, b, t) => a + norm(b - a) * t;

// İki kemikli ters kinematik. bend=+1 → orta eklem taban→hedef doğrusunun saat yönü tersine (açısı küçük) tarafında.
export function ik2(base, target, a, b, bend = 1) {
  const d0 = dist(base, target);
  const d = clamp(d0, Math.abs(a - b) + 1e-4, a + b - 1e-4);
  const da = angleOf(base, target);
  const alpha = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) / R;
  const upper = da - bend * alpha;
  const mid = add(base, dir(upper), a);
  const lower = angleOf(mid, add(base, dir(da), d));
  return { upper, lower, mid, end: add(mid, dir(lower), b), reach: d0 <= a + b + 0.6 };
}

const LIMB_DEF = {
  armN: { base: 'shN', j: ['elN', 'wrN', 'haN'], L: ['upperArm', 'foreArm', 'hand'] },
  armF: { base: 'shF', j: ['elF', 'wrF', 'haF'], L: ['upperArm', 'foreArm', 'hand'] },
  legN: { base: 'hpN', j: ['knN', 'anN', 'toN'], L: ['thigh', 'shin', 'foot'] },
  legF: { base: 'hpF', j: ['knF', 'anF', 'toF'], L: ['thigh', 'shin', 'foot'] },
};

// Bir pozu (keyframe) eklem koordinatlarına çevirir.
export function solve(p, view = 'side') {
  const B = BONES, J = {}, meta = { reach: true, unreachable: [] };
  const root = p.root || [0, 0];
  J.hip = root;
  J.neck = add(root, dir(p.trunk), B.trunk);
  const na = p.neck ?? p.trunk;
  J.headBase = add(J.neck, dir(na), B.neck);
  J.head = add(J.headBase, dir(na), B.head);
  meta.headAngle = na + (p.pitch || 0);
  if (view === 'front') {
    const perp = [Math.cos(p.trunk * R), Math.sin(p.trunk * R)];
    const pel = p.pelvis ?? 0, pp = [Math.cos(pel * R), Math.sin(pel * R)];
    J.shN = add(J.neck, perp, -B.shoulderHalf); J.shF = add(J.neck, perp, B.shoulderHalf);
    J.hpN = add(root, pp, -B.hipHalf); J.hpF = add(root, pp, B.hipHalf);
  } else { J.shN = J.shF = J.neck; J.hpN = J.hpF = root; }
  const fk = (name) => {
    const d = LIMB_DEF[name], v = p[name];
    if (!v || !Array.isArray(v)) return;
    let cur = J[d.base];
    for (let i = 0; i < 3; i++) { const a = v[i] ?? v[i - 1]; cur = add(cur, dir(a), B[d.L[i]]); J[d.j[i]] = cur; }
  };
  LIMBS.forEach(fk);
  if (p.anchor) {
    const at = J[p.anchor.joint];
    if (!at) throw new Error('anchor eklemi bulunamadı: ' + p.anchor.joint);
    const dx = p.anchor.at[0] - at[0], dy = p.anchor.at[1] - at[1];
    for (const k in J) J[k] = [J[k][0] + dx, J[k][1] + dy];
  }
  LIMBS.forEach((name) => {
    const d = LIMB_DEF[name], v = p[name];
    if (!v || Array.isArray(v)) return;
    const s = ik2(J[d.base], v.ik, B[d.L[0]], B[d.L[1]], v.bend ?? 1);
    if (!s.reach) { meta.reach = false; meta.unreachable.push(name); }
    J[d.j[0]] = s.mid; J[d.j[1]] = s.end;
    J[d.j[2]] = add(s.end, dir(v.end ?? s.lower), B[d.L[2]]);
  });
  meta.spine = p.spine || 0;
  meta.yaw = p.yaw || 0;
  meta.props = p.props || {};
  return { J, meta };
}

const EASE = {
  linear: (t) => t,
  inOut: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
  out: (t) => 1 - (1 - t) * (1 - t),
  in: (t) => t * t,
};

function lerpVal(a, b, t, key) {
  if (a == null) return b; if (b == null) return a;
  if (typeof a === 'number') return /^(trunk|neck|pitch|pelvis|end)$/.test(key) ? lerpAngle(a, b, t) : lerp(a, b, t);
  if (Array.isArray(a)) {
    if (typeof a[0] === 'number' && /^(arm|leg)/.test(key)) return a.map((x, i) => lerpAngle(x, b[i] ?? x, t));
    return a.map((x, i) => (typeof x === 'number' ? lerp(x, b[i], t) : x));
  }
  if (typeof a === 'object') {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = typeof a[k] === 'string' ? a[k] : lerpVal(a[k], b[k], t, k);
    return o;
  }
  return t < 0.5 ? a : b;
}
export function lerpPose(a, b, t) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 't' && k !== 'ease') o[k] = lerpVal(a[k], b[k], t, k);
  return o;
}

// t ∈ [0,1) döngüsel. Son keyframe'den ilkine sarılır.
export function samplePose(anim, t) {
  const kf = anim.kf;
  t = ((t % 1) + 1) % 1;
  let i = kf.length - 1;
  for (let k = 0; k < kf.length - 1; k++) if (t >= kf[k].t && t < kf[k + 1].t) { i = k; break; }
  const a = kf[i], b = kf[(i + 1) % kf.length];
  const t1 = i + 1 < kf.length ? b.t : 1;
  const span = t1 - a.t || 1;
  const e = (EASE[a.ease || anim.ease || 'inOut'])((t - a.t) / span);
  return lerpPose(a, b, e);
}
export function sample(anim, t) { return solve(samplePose(anim, t), anim.view); }

// Bir eklemin iç açısı (derece, 180 = düz)
export const ANGLE_JOINTS = {
  knN: ['hpN', 'knN', 'anN'], knF: ['hpF', 'knF', 'anF'], elN: ['shN', 'elN', 'wrN'], elF: ['shF', 'elF', 'wrF'],
  hip: ['neck', 'hip', 'knN'], shN: ['hip', 'neck', 'elN'],
};
export function jointAngle(J, key) {
  const [a, b, c] = ANGLE_JOINTS[key].map((k) => J[k]);
  const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
  return Math.acos(clamp(cos, -1, 1)) / R;
}

const SEG = [['hip', 'neck', 'trunk'], ['shN', 'elN', 'upperArm'], ['elN', 'wrN', 'foreArm'], ['shF', 'elF', 'upperArm'], ['elF', 'wrF', 'foreArm'],
  ['hpN', 'knN', 'thigh'], ['knN', 'anN', 'shin'], ['hpF', 'knF', 'thigh'], ['knF', 'anF', 'shin']];

// Animasyon doğrulaması: yapı, kemik boyu sabitliği, IK erişimi, zemin teması, zemine gömülme.
export function validateAnim(anim, steps = 72) {
  const errors = [];
  if (!anim || !Array.isArray(anim.kf) || anim.kf.length < 1) return { ok: false, errors: ['keyframe yok'] };
  if (anim.kf[0].t !== 0) errors.push('ilk keyframe t=0 olmalı');
  for (let i = 1; i < anim.kf.length; i++) if (!(anim.kf[i].t > anim.kf[i - 1].t && anim.kf[i].t < 1)) errors.push('keyframe zamanları sıralı ve <1 olmalı');
  for (const L of LIMBS) {
    const modes = new Set(anim.kf.map((k) => (k[L] == null ? 'none' : Array.isArray(k[L]) ? 'fk' : 'ik')));
    if (modes.size > 1) errors.push(L + ': keyframe\'ler arasında karışık FK/IK');
  }
  for (let s = 0; s < steps && errors.length < 6; s++) {
    const t = s / steps;
    let r;
    try { r = sample(anim, t); } catch (e) { errors.push(e.message); break; }
    const { J, meta } = r;
    if (!meta.reach) errors.push(`t=${t.toFixed(2)} erişilemeyen IK hedefi: ${meta.unreachable.join(',')}`);
    for (const [a, b, bone] of SEG) {
      if (!J[a] || !J[b]) continue;
      const d = dist(J[a], J[b]);
      if (Math.abs(d - BONES[bone]) > 0.6) errors.push(`t=${t.toFixed(2)} ${a}-${b} kemik boyu ${d.toFixed(1)} ≠ ${BONES[bone]}`);
    }
    if (!anim.noFloor) for (const k in J) if (J[k][1] > FLOOR + 1.5) errors.push(`t=${t.toFixed(2)} ${k} zemin altında (${J[k][1].toFixed(1)})`);
    if (!anim.noFloor && J.head[1] + BONES.head > FLOOR + 1.5) errors.push(`t=${t.toFixed(2)} baş zemin altında`);
    for (const c of anim.contacts || []) {
      const p = J[c.joint];
      if (c.y != null && Math.abs(p[1] - c.y) > (c.tol ?? 1.5)) errors.push(`t=${t.toFixed(2)} ${c.joint} temas y=${p[1].toFixed(1)} (beklenen ${c.y})`);
      if (c.x != null && Math.abs(p[0] - c.x) > (c.tol ?? 1.5)) errors.push(`t=${t.toFixed(2)} ${c.joint} temas x=${p[0].toFixed(1)} (beklenen ${c.x})`);
    }
  }
  return { ok: errors.length === 0, errors: [...new Set(errors)] };
}
