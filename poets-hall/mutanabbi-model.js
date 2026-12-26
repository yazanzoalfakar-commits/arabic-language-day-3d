// مجسّم تخيّلي للمتنبي بعمامة وعباءة من العصر العباسي. الوحدة: سنتيمتر، والوجه نحو ‎+z، ويمينه نحو ‎-x
import * as THREE from '../vendor/three/three.module.min.js';
import { clamp, lerp, smooth, smin, smax, rng, ellipsoid, sphere, capsule, box, sculpt, geometry, hair, addMorphs, sheet } from './sculpt.js?v=20261225-1';

export const gauss = (a, b = 0) => Math.exp(-(a * a + b * b));

/* ═════════════ الرأس ═════════════ */
export const EYE = [3.15, .6, 5.95], MOUTH = -6.45, HEAD = [0, 157, 2.5];
export const eyeRing = (ax, y) => Math.hypot((ax - EYE[0]) / 1.42, (y - (ax - EYE[0]) * .1 - EYE[1]) / .56);   // ١ = حافة الجفن
function skull(x, y, z){
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, 3.5, -1, 7.3, 8.6, 9);
  d = smin(d, ellipsoid(ax, y, z, 0, -3.6, 1.9, 5.8, 7.4, 6.4), 3);
  d = smin(d, capsule(ax, y, z, 4, -1.4, 4.9, 5.7, -.7, 1.8, 1.5, .85), 2.8);      // عظم الخد
  d = smin(d, sphere(ax, y, z, 0, -9.4, 6.3, 1.8), 2.4);
  d = smin(d, capsule(ax, y, z, .7, 2.3, 7.65, 5, 2.35, 5.4, .78, .7), 1.5);       // عظم الحاجب
  d = smax(d, -sphere(ax, y, z, 3.1, .5, 8.95, 1.8), 1.3);
  d = smin(d, capsule(ax, y, z, 0, 1.8, 7.75, 0, -.2, 9.05, .58, .72), 1);          // أنف أقنى
  d = smin(d, capsule(ax, y, z, 0, -.2, 9.05, 0, -2.3, 9.95, .72, .86), .6);
  d = smin(d, capsule(ax, y, z, 0, .6, 7.5, 0, -2.2, 8.5, .75, 1.2), .9);          // جانبا الأنف
  d = smin(d, sphere(ax, y, z, 0, -2.6, 9.95, .92), .6);
  d = smin(d, ellipsoid(ax, y, z, 1.12, -2.85, 8.85, .62, .72, .95), .5);
  d = smax(d, -ellipsoid(ax, y, z, .6, -3.5, 9.3, .34, .42, .6), .22);
  return d;
}
export function earSDF(ax, y, z){
  const u = z + .7, v = y + .9, w = ax - (6.95 - u * .38); if (Math.abs(u) > 4 || Math.abs(v) > 5) return Math.hypot(u, v, w) - 3.4;
  const uu = u + v * .16, e = Math.hypot(uu / 1.4, v / 2.65), rim = (e - 1) * 1.75, inner = (Math.hypot((uu - .2) / .8, (v - .15) / 1.6) - 1) * 1;
  let d = Math.max(Math.abs(w) - .22, rim);
  d = smin(d, Math.hypot(rim, w - .2) - .3 + (v < -1.6 ? .1 : 0), .22);
  d = smin(d, Math.hypot(inner, w - .12) - .22, .25);
  d = smin(d, sphere(uu, v, w, .1, -2.45, .1, .55), .4);
  d = smin(d, sphere(uu, v, w, 1.15, -.35, .22, .38), .3);
  return smax(d, -ellipsoid(uu, v, w, .35, -.35, .35, .55, .8, .5), .25);
}
function headBase(x, y, z){
  let d = skull(x, y, z);
  return smin(d, capsule(Math.abs(x), y, z, 0, -7, -1.8, 0, -20, -4.4, 5.1, 5.7), 2.4);
}
function headSDF(x, y, z){
  const ax = Math.abs(x);
  let d = headBase(x, y, z);
  d = smin(d, earSDF(ax, y, z), .45);
  if (z > 2){
    // الجفنان: غلاف حول العين بفتحة لوزية
    d = smin(d, sphere(ax, y, z, ...EYE, 1.53), .4);
    d = smax(d, -ellipsoid(ax, y - (ax - EYE[0]) * .1, z, EYE[0], EYE[1], 7.4, 1.4, .54, 1.5), .1);
    d = smax(d, -Math.max(sphere(ax, y, z, ...EYE, 1.34), y - EYE[1] - .72), .05);   // الجفن يبقى سميكًا فوق الفتحة
    // الشفتان والفم
    d = smin(d, capsule(ax, y, z, .35, -5.8, 8.25, 2.2, -6.3, 7.4, .46, .28), .45);
    d = smin(d, capsule(ax, y, z, .3, -7.02, 8.12, 2, -6.65, 7.3, .56, .32), .45);
    d = smax(d, -ellipsoid(ax, y, z, 0, -6.45, 7.4, 2.25, .28, 2.4), .15);
    // تفاصيل العمر: ثنية الجفن، ما تحت العين، خط الابتسامة، أطراف العين والجبين
    const e = eyeRing(ax, y), dx = ax - EYE[0];
    d += .1 * gauss((e - 1.75) / .16) * smooth(.4, 1.1, y) * smooth(2.6, 1.6, Math.abs(dx));
    d += .07 * gauss((e - 2.3) / .28) * smooth(.4, -.4, y) * smooth(2.2, 1.2, Math.abs(dx));
    const t = clamp((-2.7 - y) / 3.1), sx = 1.75 + t * 1.55 + Math.sin(t * 3) * .2; d += .13 * gauss((ax - sx) / .3) * smooth(-2.3, -3.2, y) * smooth(-6.6, -5.4, y);
    d += .016 * Math.sin((y - (ax - 5) * .5 * Math.sign(y - .5)) * 6.5) * gauss((ax - 5.5) / .7, (y - .5) / 1.3);
    d += .035 * Math.sin(y * 5.2 + Math.cos(ax * .8) * .8) * smooth(2.9, 3.6, y) * smooth(5.5, 3, ax);
    d += .06 * gauss((ax - .45) / .16, (y - 2.4) / .7);
  }
  return d;
}
function jawW(x, y, z){
  const ax = Math.abs(x), edge = lerp(.12, 3.4, smooth(1.8, 5, ax));
  return smooth(0, 1, (MOUTH - y) / edge + (edge > .4 ? .3 : .5)) * smooth(-1, 4, z);
}
export const MORPHS = [
  (x, y, z, o) => { const a = .15 * jawW(x, y, z), Y = y + 1, Z = z + 1, c = Math.cos(a), s = Math.sin(a); o[0] = 0; o[1] = Y * c - Z * s - Y; o[2] = Y * s + Z * c - Z; },
  (x, y, z, o) => { const w = gauss(x / 2.6, (y - MOUTH) / 1.5) * smooth(4, 6.5, z); o[0] = -x * .28 * w; o[1] = 0; o[2] = .55 * w; },
  (x, y, z, o) => { const w = gauss((Math.abs(x) - 2.8) / 2.8, (y - 2.7) / 1.1) * smooth(3, 5, z); o[0] = 0; o[1] = .42 * w; o[2] = 0; },
];
function beardSDF(x, y, z){
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, -10.7, 5.6, 4, 4.3, 3.2);
  d = smin(d, capsule(ax, y, z, 6.2, -1.6, 1.2, 4.7, -8, 3.4, .45, 1.45), 2);
  d = smin(d, capsule(ax, y, z, 4.7, -8, 3.4, 0, -9.3, 7, 1.45, 1.3), 1.8);
  d = smin(d, capsule(ax, y, z, 3.1, -6.6, 6.55, 3.2, -8.6, 5.4, .45, .9), .8);
  d = smin(d, capsule(ax, y, z, .12, -4.75, 8.8, 3.15, -6.25, 6.9, .5, .44), .45);
  d = smax(d, -ellipsoid(ax, y, z, 0, -6.72, 9, 2.1, .95, 2.6), .35);
  const a = Math.atan2(x, z); d += .05 * Math.sin(a * 46 + Math.sin(y * 1.1) * 1.6);
  // شعر القفا تحت العمامة
  if (z < 1.5 && y < 3 && y > -12){ const n = smax(smax(headBase(x, y, z) - .5 - .06 * Math.sin(a * 38 + y), Math.max(y - 1.5, -7.4 - y + ax * .12), 1), z + 1.7 + (y + 2) * .12, 1.4); d = Math.min(d, n); }
  return d;
}
function turbanSDF(x, y, z){
  const zz = z + 1.4;
  let d = ellipsoid(x, y, z, 0, 8, -1.4, 8, 6.4, 9.2);
  for (let i = 0; i < 9; i++){
    const u = i / 8, s = i % 2 ? 1 : -1, tz = s * lerp(.24, .13, u), tx = lerp(.2, .04, u);
    const yy = y - lerp(3.1, 12.2, u) - x * tz - zz * tx, bulge = Math.sin((u * .78 + .3) * Math.PI);
    const a = lerp(5.2, 8.9, bulge), b = lerp(6, 10, bulge), rr = (Math.hypot(x / a, zz / b) - 1) * a;
    if (Math.abs(rr) > 5 || Math.abs(yy) > 5){ d = smin(d, Math.hypot(rr, yy) - 1.4, .3); continue; }
    const th = Math.atan2(yy, rr), ang = Math.atan2(x, zz), pl = Math.sin(th * 6 + Math.sin(ang * 2 + i * 1.7) * 1.6 + i * 2);
    d = smin(d, Math.hypot(rr, yy * .86) - 1.36 + .11 * pl + .05 * Math.sin(ang * 5 + i * 3), .22);
  }
  return smax(d, 3.45 + (z - 8) * .23 - y, .7);
}

/* ═════════════ الجسم ═════════════ */
const PY = [0, 40, 80, 100, 122, 133, 142], PX = [25.5, 23, 19.2, 17.2, 17.8, 16, 9.5], PZ = [20.5, 18, 14.6, 12.4, 12.8, 11.6, 8.2];
function prof(T, y){                                   // منحنى أملس يمر بالمقاسات
  let i = 0; while (i < PY.length - 2 && y > PY[i + 1]) i++; const h = PY[i + 1] - PY[i], t = clamp((y - PY[i]) / h);
  const s = k => k <= 0 || k >= PY.length - 1 ? 0 : (T[k + 1] - T[k - 1]) / (PY[k + 1] - PY[k - 1]), a = T[i], b = T[i + 1], t2 = t * t, t3 = t2 * t;
  return a * (2 * t3 - 3 * t2 + 1) + s(i) * h * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + s(i + 1) * h * (t3 - t2);
}
export function trunk(x, y, z, ex, fold, seed){
  const rx = prof(PX, y) + ex, rz = prof(PZ, y) + ex, zz = z + Math.max(0, y - 112) * .07, a = Math.atan2(x, zz);
  let d = (Math.hypot(x / rx, zz / rz) - 1) * Math.min(rx, rz) * .92;
  d = smax(d, y - 141, 6);
  // طيات القماش: ناعمة عند الصدر وعميقة عند الذيل
  const A = fold * lerp(.12, 2, Math.pow(smooth(112, 0, y), 1.3)), p = a * 10 + 1.5 * Math.sin(a * 3 + seed) + .55 * Math.sin(y * .035 + a * 2 + seed), s = Math.sin(p);
  d += A * (s * .62 + .3 * Math.sin(p * 2 + 1.1) * .6 + .2 * Math.sin(a * 27 + y * .02));
  d += fold * .22 * Math.sin(y * .33 + Math.cos(a * 2 + seed) * 2.4) * smooth(98, 112, y) * smooth(134, 122, y);
  const ax = Math.abs(x);
  d = smin(d, capsule(ax, y, z, 0, 139.5, -3, 16.5, 135.2, -2.2, 5.9 + ex, 5.4 + ex), 6);
  return smin(d, capsule(x, y, z, 0, 137, -3, 0, 145.5, -3.4, 8 + ex, 6.5 + ex * .5), 4);
}
function robeSDF(x, y, z){
  let d = trunk(x, y, z, 0, 1, .7) + .55 * gauss((y - 100) / 3.2) - .5 * gauss((y - 108) / 4);
  d = smax(d, y - 146.6 + z * .3, .5);                 // ياقة قائمة، أعلى من الخلف
  return smax(d, 4.5 - y, .8);
}
const EX = y => 1.7 + 1.6 * smooth(110, 0, y) - .95 * smooth(131, 139, y), gap = y => 3.3 + (140 - y) * .055;
const mantleBody = (x, y, z) => trunk(x, y, z, EX(y), 1.15, 2.1);

/* ───── الذراعان: الكم كله قطعة واحدة تنثني عند الكوع ───── */
export function makeArm(side, elbow, dir, palm){
  const Y = new THREE.Vector3(...dir).normalize(), Z = new THREE.Vector3(...palm); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z);
  const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const dl = Math.hypot(X.y, Z.y) || 1, Dx = -X.y / dl, Dz = -Z.y / dl;             // اتجاه الأسفل في مقطع الكم
  const E = elbow, SH = [side * 17.6, 134, -2], LEN = 21.5;
  const loc = (x, y, z) => { x -= E[0]; y -= E[1]; z -= E[2]; return [x * X.x + y * X.y + z * X.z, x * Y.x + y * Y.y + z * Y.z, x * Z.x + y * Z.y + z * Z.z]; };
  const drop = l => 1 + .85 * smooth(2, LEN, l);
  const Rf = (l, a) => lerp(6.7, 7.2, clamp(l / LEN)) + .38 * Math.sin(a * 4 + l * .12 + side) * smooth(4, LEN, l) + .3 * Math.sin(l * .75 + Math.cos(a) * 1.9) * smooth(LEN + 3, 6, Math.abs(l));
  const upper = (x, y, z) => {
    const t = clamp((SH[1] - y) / (SH[1] - E[1])), w = Math.sin(y * .5 + (x - E[0]) * .28 * side + z * .22) * .42 * smooth(.35, .95, t) + Math.sin(y * .21 - z * .3) * .3;
    return capsule(x, y, z, ...SH, ...E, 6, 6.7) + w;
  };
  const cross = (lx, lz) => { let q = lx * Dx + lz * Dz; const s = lx * Dz - lz * Dx; return [q, s]; };
  const sleeve = (l, q, s) => { if (q > 0) q /= drop(l); const r = Math.hypot(q, s), R = Rf(l, Math.atan2(s, q)); return [l < 0 ? Math.hypot(r, l) - R : r - R, r, R]; };
  const solid = (x, y, z) => { const [lx, ly, lz] = loc(x, y, z), [q, s] = cross(lx, lz), [d] = sleeve(ly, q, s); return smin(upper(x, y, z), Math.max(d * .85, ly - LEN), 3); };
  const cavity = (x, y, z) => { const [lx, ly, lz] = loc(x, y, z), [q, s] = cross(lx, lz), [, r, R] = sleeve(ly, q, s); return Math.max((r - R + 1.45) * .9, 7 - ly); };
  const at = (l, a, off) => { const R = Rf(l, a) + off; let q = Math.cos(a) * R; const s = Math.sin(a) * R; if (q > 0) q *= drop(l); return [q * Dx + s * Dz, l, q * Dz - s * Dx]; };
  // مقدار تبعية القماش للساعد: صفر عند الكتف وواحد بعد الكوع
  const bend = (x, y, z) => { const [lx, ly, lz] = loc(x, y, z), [q] = cross(lx, lz); return smooth(-6, 7, ly) * smooth(15, 8.5, -q); };
  return { bend, side, E, SH, LEN, quat, loc, upper, solid, cavity, at };
}
const armR = makeArm(-1, [-24.5, 108, 1], [.1, .3, .95], [.62, .75, -.1]);
const armL = makeArm(1, [23.8, 108, 1], [-.36, .16, .92], [-.93, -.05, -.36]);
// العباءة كاملة: الجسم مع العضدين بمزج ناعم، والكم ملاصق بلا التحام
function mantleAll(x, y, z){
  const A = x < 0 ? armR : armL, b = mantleBody(x, y, z); if (Math.abs(x) < 6 && z < 10) return b;
  return Math.min(smin(b, A.upper(x, y, z), 3.5), A.solid(x, y, z));
}
function cutMantle(d, x, y, z){
  d = smax(d, y - 145.6 + z * .62, .6);
  return smax(d, -Math.max(Math.abs(x) - gap(y), -z - 1), .7);
}
const bodyPart = (x, y, z) => smax(cutMantle(mantleAll(x, y, z), x, y, z), 3 - y, .8);

/* ═════════════ اليدان ═════════════ */
// x نحو الإبهام، y نحو الأصابع، z باطن الكف
const FING = [[-2.75, 7.9, 2.5, .68], [-.95, 8.8, 3.25, .76], [.92, 9.1, 3.45, .79], [2.72, 8.7, 3.05, .77]];
export function openHand(curl){
  const f = FING.map(([x, y, l, r], i) => { const pts = [[x * .82, y - 3, -.1], [x, y, -.15]]; let a = -.05; [l, l * .7, l * .58].forEach((s, k) => { a += curl[i] * (k ? 1 : .7); const p = pts[pts.length - 1]; pts.push([p[0] + x * .055 * s / 2, p[1] + Math.cos(a) * s, p[2] + Math.sin(a) * s]); }); return { pts, r }; });
  return { f, th: [[1.7, 1.4, .5], [4.1, 4.2, 1.25], [5.35, 6.9, 1.9], [5.75, 9.1, 2.5]], tn: [.55, .1, -.8] };
}
export const GRIP = { y: 8.3, z: 3.15, R: 3.02 };             // مركز اللفافة في راحة اليد
export function gripHand(){
  const f = FING.map(([x, , l, r], i) => { const pts = [[x * .85, 5.4, -.15]]; let a = .06; const put = () => pts.push([x + (1.2 - i) * .05 * pts.length, GRIP.y + Math.sin(a) * GRIP.R, GRIP.z - Math.cos(a) * GRIP.R]); put(); [l, l * .7, l * .58].forEach(s => { a += 2 * Math.asin(Math.min(.95, s / 2 / GRIP.R)); put(); }); return { pts, r }; });
  return { f, th: [[1.7, 1.4, .6], [3.9, 3.7, 2.7], [3.7, 5.9, 5], [2.2, 7.3, 6.35]], tn: [.1, -.5, .85] };
}
export function handSDF(H, side){
  return (x, y, z) => {
    x *= side;
    let d = box(x, y, z, 0, 4.6, 0, 3.35 + y * .04, 4.7, 1.15, 1.1);
    d = smin(d, ellipsoid(x, y, z, 2.1, 3, .75, 1.5, 2.6, 1.1), .9);                 // ألية الإبهام
    d = smin(d, ellipsoid(x, y, z, -2.3, 3.2, .55, 1.15, 2.8, 1), .8);
    d = smax(d, -ellipsoid(x, y, z, 0, 5.4, 2.1, 1.7, 2.6, 1.25), .8);
    for (const { pts, r } of H.f){
      for (let i = 0; i < 4; i++){
        const a = pts[i], b = pts[i + 1], k = [1, 1, .95, .88, .76];
        d = smin(d, capsule(x, y, z, ...a, ...b, r * k[i] * .97, r * k[i + 1] * .97), i < 2 ? .55 : .4);
      }
      d = smin(d, sphere(x, y, z, pts[1][0], pts[1][1], pts[1][2] - .2, r * .98), .6);
      if (z < 0 && y < 9) d -= .07 * gauss((x - pts[1][0] * clamp(.35 + y * .08)) / .22) * smooth(1.5, 3, y);
    }
    const T = H.th; d = smin(d, capsule(x, y, z, ...T[0], ...T[1], 1.35, 1.02), 1.1); d = smin(d, capsule(x, y, z, ...T[1], ...T[2], .98, .84), .3); d = smin(d, capsule(x, y, z, ...T[2], ...T[3], .86, .66), .22);
    return smin(d, capsule(x * .86, y, z * 1.12, 0, .5, 0, 0, -13, 0, 2.3, 2.9), 1.7);
  };
}
export function handColor(H, side, sk = cSkin, sh = cShade){
  const nails = H.f.map(({ pts, r }) => { const a = pts[3], b = pts[4], l = Math.hypot(b[1] - a[1], b[2] - a[2]), e = [(b[1] - a[1]) / l, (b[2] - a[2]) / l]; return { c: b, ey: e[0], ez: e[1], r }; });
  return (c, x, y, z) => {
    x *= side; const n = Math.sin(x * 2.3 + y * 1.7) * Math.sin(y * 2.1 - z * 1.9); c.copy(sk).lerp(sh, .16 + n * .1);
    if (z > .7 && y < 9) c.lerp(cPalm, .5);
    for (const { pts } of H.f) for (let i = 1; i < 4; i++) c.lerp(cRed, .16 * gauss(Math.hypot(x - pts[i][0], y - pts[i][1], z - pts[i][2]) / 1.05));
    for (const N of nails){ const dx = x - N.c[0], dy = y - N.c[1], dz = z - N.c[2], along = dy * N.ey + dz * N.ez, up = dy * N.ez - dz * N.ey; if (up > .3 && along > -.55 && along < .5 && Math.abs(dx) < .42) c.copy(cNail); }
    const T = H.th[3]; const u = (x - T[0]) * H.tn[0] + (y - T[1]) * H.tn[1] + (z - T[2]) * H.tn[2]; if (u > .42 && Math.hypot(x - T[0], y - T[1], z - T[2]) < .85) c.copy(cNail);
  };
}

/* ═════════════ الخامات ═════════════ */
export function canvasTex(w, h, draw, { rx = 1, ry = 1, data = false } = {}){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (!data) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
export function speckle(g, w, h, a, n = 10){ const R = rng(5); for (let i = 0; i < w * h / n; i++){ g.fillStyle = R() > .5 ? `rgba(255,240,210,${a * R()})` : `rgba(0,0,0,${a * 1.5 * R()})`; const v = R() > .5; g.fillRect(R() * w, R() * h, v ? 1 : 3, v ? 3 : 1); } }
export function star(g, x, y, r){ g.beginPath(); for (let i = 0; i < 16; i++){ const a = i * Math.PI / 8, q = i % 2 ? r * .62 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
export const threads = canvas => (g, w, h) => {                // نسيج: سداة ولُحمة للنتوء
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const s = canvas; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s){ const v = (x / s + y / s) % 2; g.fillStyle = v ? '#b4b4b4' : '#5c5c5c'; g.fillRect(x + .5, y + .5, s - 1, s - 1); } speckle(g, w, h, .25, 8);
};
export const cloth = (col, a) => (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); speckle(g, w, h, a); };
function brocade(g, w, h){
  cloth('#5e1a22', .1)(g, w, h); g.strokeStyle = g.fillStyle = '#b98f4a';
  for (const [x, y] of [[w / 4, h / 4], [w * .75, h * .75]]){ g.lineWidth = w / 90; star(g, x, y, w * .13); g.stroke(); star(g, x, y, w * .055); g.fill(); }
  for (const [x, y] of [[w * .75, h / 4], [w / 4, h * .75]]){ g.beginPath(); g.arc(x, y, w * .02, 0, 7); g.fill(); }
}
function braid(g, w, h){                                 // شريط الطراز المذهّب
  g.fillStyle = '#3b1416'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#cfa04c'; const m = h / 2;
  for (const y of [h * .05, h * .16, h * .84, h * .95]){ g.fillRect(0, y - h * .025, w, h * .05); }
  g.lineWidth = h * .05; for (const s of [-1, 1]){ g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, m + s * Math.sin(x / w * Math.PI * 4) * h * .23); g.stroke(); }
  for (let i = 0; i < 4; i++){ star(g, (i + .5) * w / 4, m, h * .11); g.fill(); } speckle(g, w, h, .22, 6);
}
export function envTex(){                                      // انعكاسات دافئة للعين والذهب
  const t = canvasTex(256, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#4a3418'); l.addColorStop(.5, '#1a1208'); l.addColorStop(1, '#070503'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    for (const [x, y, r, c] of [[86, 34, 20, '#fff0d0'], [40, 44, 12, '#ffcf88'], [190, 40, 16, '#ffb860']]){ const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } });
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
export function pores(g, w, h){ g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); const R = rng(77); for (let i = 0; i < 2600; i++){ const v = 95 + R() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 3, 0, 7); g.fill(); } for (let i = 0; i < 1500; i++){ g.fillStyle = 'rgba(40,40,40,.45)'; g.beginPath(); g.arc(R() * w, R() * h, .7 + R() * .8, 0, 7); g.fill(); } }
// نسيج القماش ومسام الجلد: صورتان واحدتان لكل الشعراء، لا تُرسمان لكل واحد من جديد
let grain = null; export const grainTex = () => grain ||= { weaveT: canvasTex(128, 128, threads(4), { data: true }), poreT: canvasTex(256, 256, pores, { data: true }) };
// نسخة من الخامة للأكمام المتحركة: لو اشتركت مع الثوب الثابت لأُعيد تجهيزها في كل إطار
const limbs = new WeakMap(); export const limb = m => { let c = limbs.get(m); if (!c){ c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; limbs.set(m, c); } return c; };
// تفاصيل دقيقة (نسيج أو مسام) بإسقاط ثلاثي المحاور: بلا فواصل ولا تمطّط. skin: احمرار خفيف عند حدود الظل كالجلد الحقيقي
export function detail(m, tex, scale, depth, tint, skin, extra = ''){       // extra: سطور تلوين إضافية
  m.onBeforeCompile = s => {
    s.uniforms.dT = { value: tex }; s.uniforms.dK = { value: new THREE.Vector3(scale, depth * .01, tint) };          // المقادير متغيرات لا أرقام داخل الكود: فتشترك خامات الشعراء في برنامج واحد بدل برنامج لكل خامة
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP; varying vec3 vDN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDP = position; vDN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dT; uniform vec3 dK; varying vec3 vDP; varying vec3 vDN; float dH;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 w = pow(abs(normalize(vDN)), vec3(4.)); w /= w.x + w.y + w.z; vec3 p = vDP * dK.x; dH = texture2D(dT, p.zy).r * w.x + texture2D(dT, p.xz).r * w.y + texture2D(dT, p.xy).r * w.z; diffuseColor.rgb *= 1. + (dH - .5) * dK.z; ${extra} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec2 g = vec2(dFdx(dH), dFdy(dH)) * dK.y; normal = normalize(abs(det) * normal - sign(det) * (g.x * r1 + g.y * r2)); }`);
    // face: ضوء الخلفية لا يتسرب إلى مقدمة الوجه، فالرأس يحجبه
    const K = 'getSpotLightInfo( spotLight, geometryPosition, directLight );', B = THREE.ShaderChunk.lights_fragment_begin;
    if (skin === 'face' && B.includes(K)) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', B.replace(K, K + ' directLight.color *= mix(1., smoothstep(-.4, .2, directLight.direction.z), smoothstep(1.5, 4.5, vDP.z));'));
    if (skin) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float l = dot(reflectedLight.directDiffuse, vec3(.33)) / max(dot(diffuseColor.rgb, vec3(.33)), .02); reflectedLight.directDiffuse *= mix(vec3(1.35, .88, .74), vec3(1.), smoothstep(0., .55, l)); }`);
  };
  m.customProgramCacheKey = () => ['detail', skin, extra].join(); return m;
}
export const cyl = k => (x, y, z) => [Math.atan2(x, z) / (Math.PI * 2), y / k];
export const cSkin = new THREE.Color('#a8744f'), cShade = new THREE.Color('#7d5038'), cRed = new THREE.Color('#ad6048'), cPalm = new THREE.Color('#bd8a68'), cNail = new THREE.Color('#ba8c70'), cLip = new THREE.Color('#8c4a3e'), cDark = new THREE.Color('#1a0b08'), cHair = new THREE.Color('#1b130e');
function headColor(c, x, y, z){
  const ax = Math.abs(x), n = Math.sin(x * 3.1 + y * 2.3) * Math.sin(y * 2.9 - z * 1.7) * Math.sin(x * 1.3 + z * 2.2), n2 = Math.sin(x * 9 + y * 7) * Math.sin(y * 11 - z * 8);
  c.copy(cSkin).lerp(cShade, .14 + n * .1 + n2 * .04);
  c.lerp(cRed, .5 * gauss((ax - 4) / 1.9, (y + 1.8) / 1.7) + .5 * gauss(x / 1.6, (y + 2.6) / 1.2) * smooth(8, 9.4, z) + .5 * smooth(6.6, 7.4, ax) * gauss((y + .9) / 3));
  if (z > 3) c.lerp(cShade, .55 * gauss((ax - 3) / 2, (y - .3) / 1.3));
  const b = beardSDF(x, y, z); c.lerp(cHair, .8 * smooth(1.1, .05, b));               // ظل منابت اللحية
  c.lerp(cLip, clamp(1.15 * gauss(x / 2.2, (y - MOUTH) / .8) * smooth(6.6, 7.4, z)));
  if (Math.abs(y - MOUTH) < 1.1 && ax < 2.6 && z > 3) c.lerp(cDark, smooth(-.15, -.45, skull(x, y, z)));
  if (z > 5 && Math.abs(y - .6) < 1.2) c.lerp(cDark, .8 * smooth(1.25, 1.03, eyeRing(ax, y)));
}

/* ═════════════ الأجزاء الثقيلة: تُنحت في الخلفية بالتوازي ═════════════ */
const RH = openHand([.27, .22, .16, .1]), LH = gripHand(), cBeard = new THREE.Color('#0d0906'), cBeard2 = new THREE.Color('#1b130d');
const split = (A, x, y, z) => A.solid(x, y, z) - mantleBody(x, y, z);
const armShape = A => sculpt((x, y, z) => { const s = A.solid(x, y, z); return s > 9 ? s : smax(cutMantle(mantleAll(x, y, z), x, y, z), -A.cavity(x, y, z), .3); }, A.side < 0 ? [-39, 78, -13] : [5, 78, -13], A.side < 0 ? [-5, 146, 34] : [39, 146, 34], .72, { skip: 2.2, keep: (x, y, z) => split(A, x, y, z) < 2.5 });
const handShape = (H, side) => sculpt(handSDF(H, side), [-8, -13.5, -3.4], [8, 19, 9], .21, { skip: 2.2, color: handColor(H, side), keep: (x, y) => y > -6 });
export const SHAPES = {
  robe: () => sculpt(robeSDF, [-29, 3, -25], [29, 151, 25], 1.1, { uv: cyl(17) }),
  mantle: () => sculpt(bodyPart, [-33, 1, -27], [33, 150, 27], 1, { keep: (x, y, z) => split(x < 0 ? armR : armL, x, y, z) > -2.5 }),
  armR: () => armShape(armR), armL: () => armShape(armL),
  handR: () => handShape(RH, 1), handL: () => handShape(LH, -1),
  head: () => sculpt(headSDF, [-9.4, -18, -10.6], [9.4, 7, 11.6], .19, { skip: 2.4, color: headColor }),
  beard: () => sculpt(beardSDF, [-9, -16.5, -11.5], [9, 3, 11], .25, { color: (c, x, y, z) => c.copy(cBeard).lerp(cBeard2, .3 + .3 * Math.sin(Math.atan2(x, z) * 60 + y * .8)) }),
  turban: () => sculpt(turbanSDF, [-12.5, -3, -14], [12.5, 15.5, 11.5], .26),
};
const ORDER = ['head', 'turban', 'armR', 'armL', 'mantle', 'beard', 'robe', 'handR', 'handL'];
export function sculptAll(progress, mod = 'mutanabbi', SH = SHAPES, ORD = ORDER, q = 1){       // q: حجم خطوة النحت، والأصغر أدق
  const out = {}, total = ORD.length; let done = 0; const got = (n, o) => { out[n] = geometry(o); progress(++done / total * .9); };
  const here = async () => { for (const n of ORD) if (!out[n]){ got(n, SH[n](q)); await new Promise(r => setTimeout(r, 8)); } return out; };
  const n = Math.min(4, (navigator.hardwareConcurrency || 2) - 1); if (n < 2 || typeof Worker === 'undefined') return here();
  return new Promise(res => {
    const queue = [...ORD], ws = []; let failed = false; const fail = () => { if (failed) return; failed = true; ws.forEach(w => w.terminate()); here().then(res); };
    for (let i = 0; i < n; i++){
      const w = new Worker(new URL('./sculpt-worker.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' }); ws.push(w); w.onerror = fail;
      w.onmessage = ({ data }) => { if (failed) return; if (data.fail) return fail(); if (data.o) got(data.name, data.o); if (done === total){ ws.forEach(q => q.terminate()); return res(out); } const next = queue.shift(); if (next) w.postMessage({ mod, name: next, q }); };
    }
  });
}

/* ═════════════ أدوات تجميع مشتركة بين الشعراء ═════════════ */
export const surfZ = (f, x, y, from = 40) => { let z = from; for (let i = 0; i < 140; i++){ const d = f(x, y, z); if (d < .02) break; z -= Math.max(.03, d * .6); if (z < -5) break; } return z; };
export function creep(f, p, dir, dist, off){                    // يمشي على سطح القماش مسافة معينة ثم يرتفع عنه قليلًا
    const e = .15, g = q => { const n = [f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2]), f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2]), f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e)], l = Math.hypot(...n) || 1; return n.map(v => v / l); };
    let q = [...p], n = g(q); const N = Math.ceil(dist / .35) || 1;
    for (let s = 0; s < N; s++){ const k = dir[0] * n[0] + dir[1] * n[1] + dir[2] * n[2], t = dir.map((v, i) => v - k * n[i]), l = Math.hypot(...t) || 1; q = q.map((v, i) => v + t[i] / l * dist / N); for (let r = 0; r < 2; r++){ n = g(q); const h = f(...q); q = q.map((v, i) => v - n[i] * h); } }
    return q.map((v, i) => v + n[i] * off);
  }
export function ringAt(f, a, y0, tilt, off){ const c = Math.sin(a), k = Math.cos(a); let q = 4; for (let n = 0; n < 200; n++){ if (f(c * q, y0 - k * q * tilt, k * q - 3) > 0) break; q += .1; } return [c * (q + off), y0 - (k * q - 3) * tilt, k * (q + off) - 3]; }
export function rigArm({ add, root, body, mantle, braid, shirt, skin, cuff = 7 }, A, g, hand, extra){
    const root0 = new THREE.Bone(), fore = new THREE.Bone(); fore.position.set(...A.E); body.add(root0, fore);
    const n = g.attributes.position.count, P = g.attributes.position, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
    for (let i = 0; i < n; i++){ const w = A.bend(P.getX(i), P.getY(i), P.getZ(i)); I[i * 4 + 1] = 1; W[i * 4] = 1 - w; W[i * 4 + 1] = w; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    const m = new THREE.SkinnedMesh(g, limb(mantle)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; body.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton([root0, fore]));
    const f = new THREE.Group(); f.quaternion.copy(A.quat); fore.add(f);
    const C = [[17.3, .02], [17.5, .2], [19, .22], [20.6, .22], [21.6, .16], [21.85, -.3], [21.7, -.9], [20.6, -1.15]];
    add(f, sheet(96, 7, (i, j) => A.at(C[j][0], i / 96 * Math.PI * 2, C[j][1]), { closed: true, ru: cuff }), braid);
    // كم القميص الداخلي حول الرسغ
    add(f, sheet(48, 40, (i, j) => { const l = lerp(3, 23.6, Math.min(1, j / 37)), a = i / 48 * Math.PI * 2, q = lerp(4.9, 3.55, smooth(4, 21, l)) + .16 * Math.sin(l * 1.7 + Math.sin(a * 2) * 1.2) * smooth(23, 19, l) - (j > 37 ? (j - 37) * .25 : 0); return [Math.sin(a) * q * 1.08, l - (j > 38 ? (j - 38) * .6 : 0), Math.cos(a) * q * .92]; }, { closed: true, ru: .3, rv: 1.3 }), shirt);
    add(f, sheet(48, 3, (i, j) => { const l = 21.4 + j * .72, a = i / 48 * Math.PI * 2, q = lerp(4.9, 3.55, smooth(4, 21, l)) + .1; return [Math.sin(a) * q * 1.08, l, Math.cos(a) * q * .92]; }, { closed: true, ru: 3 }), braid);
    const h = new THREE.Group(); h.position.y = 25; f.add(h);
    add(h, hand, skin); if (extra) extra(h); return { fore, h, A };
  }
export function makeEyes({ add, R, env, poreT, hairM, lidColor = '#87583f' }, head, cA){       // الأسنان والعينان والجفون والرموش
  const V = (...a) => new THREE.Vector3(...a), std = o => new THREE.MeshStandardMaterial(o);
  const teeth = add(head, new THREE.SphereGeometry(1, 24, 12), std({ color: '#b9a98c', roughness: .35 }), false); teeth.scale.set(1.75, .3, 1.5); teeth.position.set(0, -5.98, 6.1);
  const ballG = new THREE.SphereGeometry(1.21, 48, 36).rotateX(Math.PI / 2), bp = ballG.attributes.position;
  for (let i = 0; i < bp.count; i++){ const r = Math.hypot(bp.getX(i), bp.getY(i)), k = 1 + .045 * smooth(.62, .2, r) * (bp.getZ(i) > 0 ? 1 : 0); bp.setXYZ(i, bp.getX(i) * k, bp.getY(i) * k, bp.getZ(i) * k); } ballG.computeVertexNormals();
  const veilM = new THREE.MeshBasicMaterial({ color: '#140805', transparent: true, depthWrite: false, alphaMap: canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); for (const [k, v] of [[.3, 220], [.4, 150], [.46, 50], [.5, 8], [.57, 20], [.64, 110], [.7, 160]]) l.addColorStop(k, `rgb(${v},${v},${v})`); g.fillStyle = l; g.fillRect(0, 0, w, h); }, { data: true }) });
  const eyes = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * EYE[0], EYE[1], EYE[2]); head.add(g);
    const ball = add(g, ballG, eyeMat(env), false), lid = add(g, new THREE.SphereGeometry(1.29, 40, 16, 0, Math.PI * 2, Math.PI / 2 - .92, .92), detail(std({ color: lidColor, roughness: .55, side: THREE.DoubleSide }), poreT, .2, .02, .12, true));
    ball.receiveShadow = false; const veil = add(g, new THREE.SphereGeometry(1.275, 32, 24), veilM, false); veil.receiveShadow = false; veil.renderOrder = 1;          // ظل الجفن على العين
    const L = []; for (let i = 0; i < 46; i++){ const a = lerp(-.74, .74, i / 45) + (R() - .5) * .04; L.push({ p: V(Math.sin(a) * 1.3, .01, Math.cos(a) * 1.3), n: V(0, 0, 1), d: V(Math.sin(a) * 1.2 + s * .2, -.5, Math.cos(a)), len: .13 + R() * .05, w: .018, tw: 0, c: cA }); }
    return { ball, lid, lash: add(lid, hair(L, .5), hairM, false) };
  });
  return eyes;
}
// حركة الشاعر: الفم والرمش والنظرة والتنفس والإشارة. ph يخالف الإيقاع بين شاعر وآخر
export function animate({ root, body, head, morph, eyes, right, left, R, ph = 0, lidRest = -.17 }){
  const S = { jaw: 0, round: 0, brow: 0, blink: 0, next: 2, g: 0, yaw: 0, pitch: 0 }, eu = new THREE.Euler(), v = new THREE.Vector3();
  return function update(t, dt, voice, viewer, calm){          // voice: {open, bright} بين 0 و1
    t += ph; const k = 1 - Math.exp(-dt * 22), slow = 1 - Math.exp(-dt * 2.2), m = calm ? .25 : 1;
    S.jaw += (voice.open - .1 - S.jaw) * k; S.round += (voice.open * (1 - voice.bright) * .85 - S.round) * k * .7;
    S.g += ((voice.talking ? 1 : 0) - S.g) * slow; S.brow += ((voice.talking ? Math.max(0, Math.sin(t * .9) * .6 + voice.open * .5) : 0) - S.brow) * slow * .6; S.brow = clamp(S.brow);
    morph.forEach(o => { o.morphTargetInfluences[0] = S.jaw; o.morphTargetInfluences[1] = S.round; o.morphTargetInfluences[2] = S.brow; });
    // رمش ونظرة نحو الزائر
    if (t > S.next){ S.blink = 1; S.next = t + 2.2 + R() * 3.5; } S.blink = Math.max(0, S.blink - dt * 6);
    const b = Math.sin(S.blink * Math.PI); eyes.forEach(e => { e.lid.rotation.x = lerp(lidRest, .46, b); e.lash.visible = b > .3; });
    head.parent.worldToLocal(v.copy(viewer)).sub(head.position);
    const ty = clamp(Math.atan2(v.x, v.z), -.6, .6), tp = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -.22, .16);
    S.yaw += (ty * .7 - S.yaw) * slow; S.pitch += (tp * .5 - S.pitch) * slow;
    head.rotation.set(S.pitch + m * (Math.sin(t * 1.7) * .018 * S.g + Math.sin(t * .6) * .01 + voice.open * .015), S.yaw + m * (Math.sin(t * .83) * .05 * S.g + Math.sin(t * .31) * .02), m * Math.sin(t * .57) * .025 * (.4 + S.g));
    eyes.forEach(e => e.ball.rotation.set(tp - S.pitch, ty - S.yaw, 0));
    // تنفّس وإشارة باليد. المدى محسوب كي لا يلمس الكم الجسم
    body.scale.set(1 + m * Math.sin(t * 1.5) * .002, 1, 1 + m * Math.sin(t * 1.5) * .006); root.rotation.z = m * Math.sin(t * .4) * .003;
    const G = S.g * m;
    eu.set((Math.sin(t * 1.25) * .1 + Math.sin(t * 2.3 + 1) * .05 - .06) * G + (1 - S.g) * .16, Math.sin(t * .9) * .1 * G - .02, Math.sin(t * 1.05 + 2) * .05 * G); right.fore.quaternion.setFromEuler(eu);
    right.h.rotation.set(Math.sin(t * 1.9) * .13 * G, Math.sin(t * .8 + 1) * .12 * G, Math.sin(t * 1.4) * .08 * G);
    eu.set(m * Math.sin(t * .7) * .018, m * Math.sin(t * .5) * .012, 0); left.fore.quaternion.setFromEuler(eu);
  }
}

/* ═════════════ المجسّم المحسّن في بلندر ═════════════ */
// ملفات ‎*-body.bin.gz: وصف JSON ثم مصفوفات مضغوطة. وإن تعذّر تحميله نُحت المجسّم بالكود كما كان
const TYPES = { '<u2': Uint16Array, '<u4': Uint32Array, '<i1': Int8Array, '<u1': Uint8Array };
const BAKED = '?v=20261225-1';                              // نسخة ملفات المجسمات وحدها: تُرفع إذا تغيّر ملف منها
export const bakedURL = (name, lite) => new URL(`./${name}-${lite ? 'lite' : 'body'}.bin.gz${BAKED}`, import.meta.url);
export async function loadBaked(name, lite){                 // lite: نسخة أخف للجوال والآيباد والنظارة
  try {
    const r = await fetch(bakedURL(name, lite)); if (!r.ok) return null;
    let buf = await r.arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out = {};
    const raw = ([o, c, t]) => new TYPES[t](buf, 4 + n + o, c);
    const unpack = a => { const q = raw(a), [, , , lo, st] = a, k = lo.length, f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = lo[i % k] + q[i] * st[i % k]; return f; };
    for (const [name, m] of Object.entries(meta)){
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(unpack(m.position), 3)); g.setAttribute('normal', new THREE.BufferAttribute(raw(m.normal), 4, true)); g.setIndex(new THREE.BufferAttribute(raw(m.index), 1));
      if (m.color) g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(raw(m.color), v => (v / 255) ** 2), 3));
      if (m.uv) g.setAttribute('uv', new THREE.BufferAttribute(unpack(m.uv), 2));
      if (m.groups){ g.addGroup(0, m.groups[0], 0); g.addGroup(m.groups[0], m.groups[1], 1); }
      if (m.base) g.userData.base = new THREE.BufferAttribute(unpack(m.base), 3);          // المواضع قبل التعديل: منها تُحسب حركة الفم
      out[name] = g; await new Promise(r => setTimeout(r, 0));          // استراحة كي لا تتجمد القاعة
    }
    return out;
  } catch (e){ console.warn('baked', e); return null; }
}
export function morphFrom(g, base, M = MORPHS){ const p = g.attributes.position; g.setAttribute('position', base); addMorphs(g, M); g.setAttribute('position', p); return g; }
export function shapeLids(eyes, tone = [.185, .078, .038]){                               // جفن مقوّس بحافة كحل
  const g = eyes[0].lid.geometry.clone(), p = g.attributes.position, C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++){
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), Y = y + (z > -.1 ? smooth(.75, 0, y) * (.3 * gauss(x / .8) - .1) : 0), k = 1.29 / Math.hypot(x, Y, z), t = smooth(.1, .34, y);
    p.setXYZ(i, x * k, Y * k, z * k); [.006, .004, .003].forEach((v, q) => C[i * 3 + q] = lerp(v, tone[q], t));
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  for (const e of eyes){ e.lid.geometry = g; e.lid.material.vertexColors = true; e.lid.material.color.set('#fff'); }
}

/* ═════════════ التجميع ═════════════ */
export async function buildMutanabbi(progress = () => {}, { light = false } = {}){
  const B = await loadBaked('mutanabbi', light), G3 = B || await sculptAll(progress), rest = () => new Promise(r => setTimeout(r, 0));   // استراحات كي لا تتجمد القاعة
  const root = new THREE.Group(); root.scale.setScalar(.0097);
  const add = (parent, g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const R = rng(303), env = envTex(), V = (...a) => new THREE.Vector3(...a);
  const std = o => new THREE.MeshStandardMaterial(o), { weaveT, poreT } = grainTex();
  const M = {
    skin: detail(std({ vertexColors: true, roughness: .52, envMap: env, envMapIntensity: .3 }), poreT, .22, .035, .1, true), face: detail(std({ vertexColors: true, roughness: .52, envMap: env, envMapIntensity: .3 }), poreT, .22, .035, .1, 'face'),
    beard: detail(std({ vertexColors: true, roughness: .85 }), poreT, .5, .1, 1.2),
    hair: std({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }),
    linen: detail(std({ color: '#d8caae', roughness: .95 }), weaveT, .28, .03, .3),
    cap: detail(std({ color: '#4c161c', roughness: .9 }), weaveT, .3, .03, .4),
    robe: detail(std({ map: canvasTex(512, 512, brocade, { rx: 9 }), roughness: .74 }), weaveT, .3, .025, .25),
    mantle: detail(std({ color: '#222c47', roughness: .93, side: THREE.DoubleSide }), weaveT, .22, .04, .55),
    braid: std({ map: canvasTex(512, 128, braid), roughness: .5, metalness: .25, envMap: env, envMapIntensity: 1.1, side: THREE.DoubleSide }),
    gold: std({ color: '#c99a45', roughness: .35, metalness: .75, envMap: env, envMapIntensity: 1.8 }),
    paper: std({ map: canvasTex(256, 256, cloth('#cdb283', .16)), roughness: .9 }),
    sash: std({ map: canvasTex(256, 256, (g, w, h) => { cloth('#c9b58a', .12)(g, w, h); g.fillStyle = 'rgba(94,26,34,.75)'; for (const y of [.12, .2, .8, .88]) g.fillRect(0, h * y, w, h * .025); }), roughness: .8, side: THREE.DoubleSide }),
    lining: std({ color: '#3b1619', roughness: .85, side: THREE.DoubleSide }),
    leather: std({ color: '#3a2114', roughness: .5, envMap: env, envMapIntensity: .6 }),
  };

  /* الجسم والعباءة */
  const body = new THREE.Group(); root.add(body);
  add(body, G3.robe, M.robe); add(body, G3.mantle, B ? [M.mantle, M.lining] : M.mantle);
  const mz = (x, y) => surfZ(mantleBody, x, y);
  for (const s of [-1, 1]) add(body, B ? (s < 0 ? B.trimR : B.trimL) : sheet(130, 6, (i, j) => {     // شريط مطرز على حافة العباءة
    const y = lerp(3.2, 139.4, i / 130), x = s * (gap(y) + [.05, .05, .3, 1, 1.7, 2.4, 2.75][j]), z = mz(x, y); return [x, y, z + [-1.5, -.25, .16, .2, .2, .16, -.05][j]];
  }, { ru: 13, vs: [0, 0, .1, .36, .62, .9, 1] }), M.braid);
  await rest();
  add(body, sheet(90, 6, (i, j) => {                     // حاشية ياقة العباءة حول العنق
    const a = lerp(.33, Math.PI * 2 - .33, i / 90); if (j === 0) return ringAt(mantleBody, a, 145.6, .62, -1.1);
    return creep(mantleBody, ringAt(mantleBody, a, 145.2, .62, 0), [Math.sin(a), 0, Math.cos(a)], [0, 0, .25, .95, 1.65, 2.35, 2.7][j], [0, 0, .16, .2, .2, .16, -.05][j]);
  }, { ru: 5, vs: [0, 0, .1, .36, .62, .9, 1] }), M.braid);
  await rest();
  add(body, sheet(72, 4, (i, j) => { const y = [144.4, 145.2, 146, 146.7, 146.5][j], p = ringAt((x, yy, z) => trunk(x, yy, z, 0, 0, 0), i / 72 * Math.PI * 2, y - .15, .3, [.12, .2, .2, .05, -.7][j]); return p; }, { closed: true, ru: 6 }), M.braid);
  // الحزام وطرفه المتدلي
  const rz = (x, y) => surfZ(robeSDF, x, y);
  await rest();
  add(body, sheet(44, 26, (i, j) => { const x = lerp(-8.6, 8.6, i / 44), v = j / 26, y = lerp(95.6, 105, v) + x * .03, b = Math.sin(v * Math.PI); return [x, y, rz(x, y) + .1 + .95 * Math.pow(b, .4) + .16 * Math.sin(v * 24 + x * .35 + Math.sin(x * .5)) * b]; }, { ru: 2 }), M.sash);
  const kz = rz(1.4, 100) + .55; add(body, sheet(30, 20, (i, j) => { const u = i / 30 * 2 - 1, v = j / 20 * 2 - 1, e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 3))) * Math.sqrt(Math.max(0, 1 - v * v * v * v)); return [1.4 + u * 1.75 * (1 - .18 * v * v), 100 + v * 2.5 + u * .4, kz + 1.25 * e + .13 * Math.sin(u * 9 + v * 2.5) * e]; }), M.sash);
  await rest();
  for (const [x0, len, w, sw, baked] of [[.4, 27, 1.9, -.05, B?.tailA], [2.5, 22, 1.7, .05, B?.tailB]]) add(body, baked || sheet(12, 40, (i, j) => { const v = j / 40, u = i / 12 * 2 - 1, y = 99.2 - v * len, x = x0 + v * len * sw + u * w * (.55 + .5 * v); return [x, y, rz(x, y) + .75 + Math.sin(u * 5 + v * 2) * .28 * (1 - v * .3) + (1 - v) * .7]; }, { ru: 1, rv: 3 }), M.sash);
  await rest();
  for (const s of [-1, 1]) add(body, geometry(sculpt((x, y, z) => { let d = ellipsoid(x, y, z, 0, 3, 0, 4.6, 4.2, 9); d = smin(d, capsule(x, y, z, 0, 2, 5, 0, 2.3, 9.4, 2.9, 1.7), 3); return smax(d, .1 - y, .4); }, [-6, -1, -10], [6, 9, 15], .7)), M.leather).position.set(s * 8.2, 0, 13.5);

  /* الذراعان */
  await rest();
  const kit = { add, root, body, mantle: M.mantle, braid: M.braid, shirt: M.robe, skin: M.skin }, right = rigArm(kit, armR, G3.armR, G3.handR), left = rigArm(kit, armL, G3.armL, G3.handL, h => {        // لفافة الشعر في قبضته
    const s = new THREE.Group(); s.position.set(1.5, GRIP.y, GRIP.z); s.rotation.z = Math.PI / 2; h.add(s);
    add(s, sheet(90, 1, (i, j) => { const a = i / 90 * Math.PI * 6, r = 1.92 - i / 90 * .75; return [Math.cos(a) * r, (j - .5) * 25, Math.sin(a) * r]; }, { ru: 3 }), Object.assign(M.paper.clone(), { side: THREE.DoubleSide }));
    add(s, new THREE.CylinderGeometry(.42, .42, 29, 14), M.gold); for (const e of [-1, 1]){ add(s, new THREE.SphereGeometry(.85, 20, 14).scale(1, .8, 1), M.gold).position.y = e * 14.6; add(s, new THREE.CylinderGeometry(1.05, 1.05, .35, 24), M.gold).position.y = e * 13; }
  });

  /* الرأس */
  const head = new THREE.Group(); head.position.set(...HEAD); root.add(head);
  await rest();
  const morph = []; morph.push(add(head, B ? morphFrom(G3.head, G3.head.userData.base) : addMorphs(G3.head, MORPHS), M.face));
  const cA = new THREE.Color('#0f0a07'), cB = new THREE.Color('#35281e'), gray = new THREE.Color('#77706a');
  const bg = G3.beard;
  const roots = [], P = bg.attributes.position, Nn = bg.attributes.normal;
  if (!B) for (let i = 0; i < 10500; i++){
    const v = Math.floor(R() * P.count), p = V().fromBufferAttribute(P, v), n = V().fromBufferAttribute(Nn, v);
    const nape = p.z < 0 && p.y > -9, mus = !nape && p.y > -6.6 && p.z > 6, side = !nape && !mus && p.y > -6;
    if (n.y > .75 || (!nape && n.z < -.35 && p.y > -10)) continue;
    const d = mus ? V(Math.sign(p.x) * .9, -.6, 0) : nape ? V(p.x * .02, -1, -.05) : V(p.x * -.04, -1, .12);
    d.addScaledVector(n, mus ? .22 : nape ? .16 : .3).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(nape ? .25 : .38));
    roots.push({ p: p.addScaledVector(n, -.14), n, d, len: mus ? .6 + R() * .5 : side ? .45 + R() * .5 : nape ? .9 + R() * .8 : .9 + R() * 1.25, w: .022 + R() * .03, tw: R(), c: cA.clone().lerp(cB, R()).lerp(gray, R() < .12 ? .65 : 0) });
  }
  await rest();
  morph.push(add(head, addMorphs(bg, MORPHS), M.beard));
  if (!B) for (let i = 0; i < 620; i++){                        // الحاجبان
    const s = i % 2 ? 1 : -1, u = R(), x = lerp(1.05, 5.15, u), y = 2.3 + Math.sin(u * 2.5) * .6 - u * .4 + (R() - .5) * lerp(.85, .28, u), z = surfZ(skull, x, y); if (z < 2) continue;
    roots.unshift({ p: V(s * x, y, z - .05), n: V(s * u * .5, .2, .85), d: V(s, .55 - u * .85, .12 - u * .45), len: .4 + R() * .4, w: .03, tw: R(), c: cA });
  }
  await rest();
  const strands = add(head, addMorphs(B ? B.strands : hair(roots, -.7), MORPHS), M.hair, false); morph.push(strands);
  const lite = () => strands.geometry.setDrawRange(0, 24 * (B ? 850 + 5200 : 620 + 4600));   // للجوال والنظارة: نصف الشعر، والفرق لا يكاد يُرى
  await rest();
  progress(.95); add(head, G3.turban, M.linen);
  add(head, new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(5.5, 5.9, 6.4).translate(0, 11, -1.5), M.cap);
  await rest();
  const eyes = makeEyes({ add, R, env, poreT, hairM: M.hair }, head, cA); if (B){ shapeLids(eyes); M.hair.roughness = .62; M.hair.color.set('#b8b4b2'); M.linen.side = THREE.DoubleSide; }
  progress(1);

  /* ═════════════ الحركة ═════════════ */
  const update = animate({ root, body, head, morph, eyes, right, left, R, lidRest: B ? -.04 : -.17 });
  return { root, update, lite, parts: { body, head, right, left, mantleBody, robeSDF } };
}
function eyeMat(env){
  const t = canvasTex(512, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#b8ad9e'); s.addColorStop(.32, '#a99a89'); s.addColorStop(.5, '#a87c68'); s.addColorStop(1, '#8a5a4a'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    const R = rng(9), iris = h * .168; g.lineWidth = .8; for (let i = 0; i < 70; i++){ g.strokeStyle = 'rgba(150,50,40,.22)'; g.beginPath(); let x = R() * w, y = h * .5; g.moveTo(x, y); while (y > h * (.22 + R() * .12)){ x += (R() - .5) * 7; y -= 5; g.lineTo(x, y); } g.stroke(); }
    const q = g.createLinearGradient(0, 0, 0, iris * 1.12); q.addColorStop(0, '#2a160a'); q.addColorStop(.42, '#3d2412'); q.addColorStop(.78, '#28170b'); q.addColorStop(.92, '#120a06'); q.addColorStop(1, 'rgba(60,40,30,0)'); g.fillStyle = q; g.fillRect(0, 0, w, iris * 1.12);
    for (let i = 0; i < 420; i++){ g.fillStyle = `rgba(${95 + R() * 55},${66 + R() * 38},${34 + R() * 20},.24)`; g.fillRect(R() * w, iris * .42, 1.2, iris * (.15 + R() * .36)); }
    g.fillStyle = '#040302'; g.fillRect(0, 0, w, iris * .4);
  });
  return new THREE.MeshStandardMaterial({ map: t, roughness: .13, envMap: env, envMapIntensity: .9 });
}
