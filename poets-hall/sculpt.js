// أدوات النحت: أشكال رياضية (SDF) تُمزج بنعومة ثم تتحول إلى مجسّم
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';   // رابط كامل كي يعمل داخل Worker أيضًا

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export function rng(seed){ return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function ellipsoid(x, y, z, cx, cy, cz, rx, ry, rz){
  x -= cx; y -= cy; z -= cz;
  const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return b < 1e-6 ? -Math.min(rx, ry, rz) : a * (a - 1) / b;
}
export const sphere = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
// كبسولة بنصفي قطر مختلفين
export function capsule(x, y, z, ax, ay, az, bx, by, bz, r1, r2 = r1){
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r1 + (r2 - r1) * t);
}
export function box(x, y, z, cx, cy, cz, hx, hy, hz, r){
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

// Surface Nets: من دالة المسافة إلى شبكة مثلثات ملساء
export function sculpt(f, min, max, h, { color, uv, keep, skip = 3, ao, aoF = f } = {}){
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n;
  const V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), B = 5;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B){
    const c = (B - 1) / 2, d = f(min[0] + (i0 + c) * h, min[1] + (j0 + c) * h, min[2] + (k0 + c) * h);
    const far = Math.abs(d) > B * h * skip;
    for (let k = k0; k < Math.min(k0 + B, nz); k++) for (let j = j0; j < Math.min(j0 + B, ny); j++) for (let i = i0; i < Math.min(i0 + B, nx); i++)
      V[at(i, j, k)] = far ? d : f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++){
    let m = 0; for (let c = 0; c < 8; c++) if (V[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m++;
    if (m === 0 || m === 8) continue;
    let sx = 0, sy = 0, sz = 0, q = 0;
    for (let a = 0; a < 8; a++) for (let bit = 1; bit < 8; bit <<= 1){
      if (a & bit) continue; const b = a | bit;
      const va = V[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], vb = V[at(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb); q++;
      sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0);
    }
    id[at(i, j, k)] = P.length / 3; P.push(min[0] + (i + sx / q) * h, min[1] + (j + sy / q) * h, min[2] + (k + sz / q) * h);
  }
  const cnt = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(cnt * 3), e = h * .6;
  for (let v = 0; v < cnt; v++){
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; nor[v * 3] = gx / l; nor[v * 3 + 1] = gy / l; nor[v * 3 + 2] = gz / l;
  }
  for (let v = 0; v < cnt; v++){                         // شدّ النقاط إلى السطح الحقيقي فتختفي آثار الشبكة
    const d = clamp(f(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]), -h * .45, h * .45); for (let i = 0; i < 3; i++) pos[v * 3 + i] -= nor[v * 3 + i] * d * .9;
  }
  const I = [], N3 = (a, i) => nor[a * 3 + i];
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (keep && !keep(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2])) return;
    const X = v => pos[v * 3], Y = v => pos[v * 3 + 1], Z = v => pos[v * 3 + 2];
    const ux = X(c) - X(a), uy = Y(c) - Y(a), uz = Z(c) - Z(a), vx = X(d) - X(b), vy = Y(d) - Y(b), vz = Z(d) - Z(b);
    const s = (uy * vz - uz * vy) * (N3(a, 0) + N3(c, 0)) + (uz * vx - ux * vz) * (N3(a, 1) + N3(c, 1)) + (ux * vy - uy * vx) * (N3(a, 2) + N3(c, 2));
    if (s > 0) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++){
    const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)]);
    if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]);
  }
  const out = { position: pos, normal: nor, index: new Uint32Array(I) };
  if (color){ const C = new Float32Array(cnt * 3), c = new THREE.Color();
    for (let v = 0; v < cnt; v++){ color(c, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], nor[v * 3 + 2]); c.toArray(C, v * 3); }
    out.color = C; }
  if (ao){ const C = out.color || new Float32Array(cnt * 3).fill(1);             // ao: [[المسافة، القوة]…]، وكلما قرب جسم آخر من السطح زاد ظله
    for (let v = 0; v < cnt; v++){ let a = 1; const i = v * 3; for (const [r, w] of ao) a -= w * clamp(1 - aoF(pos[i] + nor[i] * r, pos[i + 1] + nor[i + 1] * r, pos[i + 2] + nor[i + 2] * r) / (r * .85)); a = Math.max(.16, a); C[i] *= Math.pow(a, .82); C[i + 1] *= a; C[i + 2] *= Math.pow(a, 1.12); }
    out.color = C; }
  if (uv){ const U = new Float32Array(cnt * 2);
    for (let v = 0; v < cnt; v++){ const r = uv(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); U[v * 2] = r[0]; U[v * 2 + 1] = r[1]; }
    out.uv = U; }
  return out;
}
export function geometry(o){ const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) if (o[k]) g.setAttribute(k, new THREE.BufferAttribute(o[k], n)); g.setIndex(new THREE.BufferAttribute(o.index, 1)); return g; }

// خصلات شعر: كل خصلة شريط رفيع منحنٍ. roots: [{p, d, len, w, c}]
export function hair(roots, bend = -1){
  const S = 4, pos = [], nor = [], col = [], idx = [];
  const p = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), n = new THREE.Vector3();
  for (const r of roots){
    p.copy(r.p); d.copy(r.d).normalize(); const base = pos.length / 3;
    for (let s = 0; s <= S; s++){
      const w = r.w * (1 - s / S * .92);
      side.set(d.y, -d.x, r.tw || 0).cross(d).cross(d); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
      n.copy(r.n); pos.push(p.x - side.x * w, p.y - side.y * w, p.z - side.z * w, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
      for (let q = 0; q < 2; q++){ nor.push(n.x, n.y, n.z); col.push(r.c.r, r.c.g, r.c.b); }
      if (s < S){ const a = base + s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      p.addScaledVector(d, r.len / S); d.y += bend * .16; d.normalize();
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

// يضيف أشكالًا متحركة (فتح الفك، ضمّ الشفتين، رفع الحاجب)
export function addMorphs(g, fns){
  const P = g.attributes.position; g.morphAttributes.position = []; g.morphTargetsRelative = true;
  for (const fn of fns){ const a = new Float32Array(P.count * 3), o = [0, 0, 0];
    for (let i = 0; i < P.count; i++){ fn(P.getX(i), P.getY(i), P.getZ(i), o); a[i * 3] = o[0]; a[i * 3 + 1] = o[1]; a[i * 3 + 2] = o[2]; }
    g.morphAttributes.position.push(new THREE.BufferAttribute(a, 3)); }
  return g;
}

// سطح من شبكة نقاط: f(i, j) تعطي [x, y, z]. للأشرطة المطرزة والأحزمة
export function sheet(nu, nv, f, { closed = false, ru = 1, rv = 1, vs } = {}){
  const P = [], U = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){ P.push(...f(closed && i === nu ? 0 : i, j)); U.push(i / nu * ru, (vs ? vs[j] : j / nv) * rv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (closed){ const N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let j = 0; j <= nv; j++){ const s = j * (nu + 1), e = s + nu; a.fromBufferAttribute(N, s).add(b.fromBufferAttribute(N, e)).normalize(); N.setXYZ(s, a.x, a.y, a.z); N.setXYZ(e, a.x, a.y, a.z); } }
  return g;
}