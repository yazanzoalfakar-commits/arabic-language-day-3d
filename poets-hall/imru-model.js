// مجسّم تخيّلي لامرئ القيس: فارس شاب من نجد، بشعر طويل وعمامة لها ذؤابة وعباءة مخططة وسيف في غمده
// الوحدة: سنتيمتر، والوجه نحو ‎+z، ويمينه نحو ‎-x
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';
import { clamp, lerp, smooth, smin, smax, rng, ellipsoid, sphere, capsule, sculpt, geometry, hair, addMorphs, sheet } from './sculpt.js?v=20261222-18';
import { gauss, EYE, MOUTH, eyeRing, MORPHS, trunk, makeArm, openHand, gripHand, GRIP, handSDF, handColor, canvasTex, speckle, threads, cloth, envTex, pores, detail, cyl, sculptAll, surfZ, ringAt, creep, rigArm, makeEyes, animate, loadBaked, morphFrom, shapeLids } from './mutanabbi-model.js?v=20261222-18';

/* ═════════════ الرأس: وجه أصغر سنًا وأنحف ═════════════ */
const HEAD = [0, 157, 2.5];
function skull(x, y, z){
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, 3.5, -1, 7.2, 8.6, 9);
  d = smin(d, ellipsoid(ax, y, z, 0, -3.5, 1.9, 5.45, 7.5, 6.3), 3);
  d = smin(d, capsule(ax, y, z, 4.1, -1.7, 4.9, 5.7, -.8, 1.8, 1.35, .8), 2.6);     // عظم خد أعلى وأوضح
  d = smin(d, sphere(ax, y, z, 0, -9.6, 6.2, 1.65), 2.3);
  d = smin(d, capsule(ax, y, z, .7, 2.35, 7.55, 5, 2.4, 5.35, .7, .62), 1.6);
  d = smax(d, -sphere(ax, y, z, 3.1, .5, 8.95, 1.8), 1.3);
  d = smin(d, capsule(ax, y, z, 0, 1.8, 7.65, 0, -2.2, 9.35, .52, .72), 1);           // أنف مستقيم
  d = smin(d, capsule(ax, y, z, 0, .6, 7.4, 0, -2.2, 8.3, .7, 1.1), .9);
  d = smin(d, sphere(ax, y, z, 0, -2.5, 9.5, .82), .6);
  d = smin(d, ellipsoid(ax, y, z, 1.02, -2.75, 8.55, .55, .66, .88), .5);
  return smax(d, -ellipsoid(ax, y, z, .55, -3.38, 8.95, .3, .4, .55), .2);
}
function headBase(x, y, z){ return smin(skull(x, y, z), capsule(Math.abs(x), y, z, 0, -7, -1.8, 0, -20, -4.2, 4.9, 5.5), 2.4); }
function headSDF(x, y, z){
  const ax = Math.abs(x); let d = headBase(x, y, z);
  if (z > 2){
    d = smin(d, sphere(ax, y, z, ...EYE, 1.53), .4);
    d = smax(d, -ellipsoid(ax, y - (ax - EYE[0]) * .1, z, EYE[0], EYE[1], 7.4, 1.4, .54, 1.5), .1);
    d = smax(d, -Math.max(sphere(ax, y, z, ...EYE, 1.34), y - EYE[1] - .72), .05);   // الجفن يبقى سميكًا فوق الفتحة
    d = smin(d, capsule(ax, y, z, .35, -5.78, 8.2, 2.1, -6.3, 7.35, .47, .28), .45);
    d = smin(d, capsule(ax, y, z, .3, -7.04, 8.1, 1.95, -6.65, 7.25, .6, .33), .45);
    d = smax(d, -ellipsoid(ax, y, z, 0, MOUTH, 7.4, 2.2, .28, 2.4), .15);
    const e = eyeRing(ax, y), dx = ax - EYE[0];
    d += .075 * gauss((e - 1.8) / .17) * smooth(.4, 1.1, y) * smooth(2.6, 1.6, Math.abs(dx));
    const t = clamp((-2.7 - y) / 3.1), sx = 1.75 + t * 1.5; d += .06 * gauss((ax - sx) / .32) * smooth(-2.3, -3.2, y) * smooth(-6.6, -5.4, y);
  }
  return d;
}
function beardSDF(x, y, z){                             // لحية قصيرة مشذّبة
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, -10, 5.9, 3.4, 3, 2.7);
  d = smin(d, capsule(ax, y, z, 6.05, -1, 1.7, 4.55, -7.7, 3.5, .4, 1.05), 1.8);
  d = smin(d, capsule(ax, y, z, 4.55, -7.7, 3.5, 0, -9.4, 6.8, 1.05, 1.05), 1.6);
  d = smin(d, capsule(ax, y, z, 2.95, -6.7, 6.55, 3, -8.6, 5.4, .3, .7), .8);
  d = smin(d, capsule(ax, y, z, .15, -4.72, 8.6, 3, -6.2, 6.85, .4, .34), .4);
  d = smax(d, -ellipsoid(ax, y, z, 0, -6.72, 9, 2.05, .95, 2.6), .35);
  return d + .04 * Math.sin(Math.atan2(x, z) * 46 + Math.sin(y * 1.1) * 1.6);
}
/* ───── شعر طويل حتى الكتفين: خصل متجاورة تُمزج بنعومة ───── */
const LOCKS = [70, 92, 114, 136, 158, 180].map((deg, i) => {
  const a = deg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), o = i % 2;
  return { ph: i * 1.7, a: [6.9 * s, 4, -1 + 7.6 * c], b: [(7.7 + .35 * o) * s, -3.2, -1.3 + (8 + .3 * o) * c], c: [(8 + .4 * o) * s, (i < 3 ? -10.7 : -8.7) + o * .7, -1.7 + 7.7 * c] };
});
function locksSDF(x, y, z){
  const ax = Math.abs(x), S = x < 0 ? .8 : 0; let d = 99;
  for (const L of LOCKS){
    const w = .28 * Math.sin(y * .75 + L.ph + S) * smooth(3, -5, y), X = ax + w, Z = z + w * .6;
    d = smin(d, Math.min(capsule(X, y, Z, ...L.a, ...L.b, 1.25, 1.55), capsule(X, y, Z, ...L.b, ...L.c, 1.55, .85)), .9);
  }
  return d + .09 * Math.sin(Math.atan2(x, z + 1) * 34 + Math.sin(y * .6 + S) * 1.6);
}
function turbanSDF(x, y, z){                            // لفّات أقل وأوسع من عمامة المتنبي
  const zz = z + 1.4, ang = Math.atan2(x, zz);
  let d = ellipsoid(x, y, z, 0, 7.4, -1.4, 8, 6.3, 9.1) + .16 * Math.sin(ang * 5 + y * 1.4) * smooth(9, 12, y) * smooth(.5, 3, Math.hypot(x, zz));
  for (let i = 0; i < 6; i++){
    const u = i / 5, s = i % 2 ? 1 : -1, tz = s * lerp(.3, .22, u), tx = lerp(.22, .08, u);
    const yy = y - lerp(3.3, 10, u) - x * tz - zz * tx, bulge = Math.sin((u * .72 + .32) * Math.PI);
    const a = lerp(5.4, 8.6, bulge), b = lerp(6.2, 9.7, bulge), rr = (Math.hypot(x / a, zz / b) - 1) * a;
    if (Math.abs(rr) > 5 || Math.abs(yy) > 5){ d = smin(d, Math.hypot(rr, yy) - 1.6, .3); continue; }
    const th = Math.atan2(yy, rr), pl = Math.sin(th * 7 + Math.sin(ang * 2 + i * 1.3) * 1.8 + i * 2);
    d = smin(d, Math.hypot(rr, yy * .82) - 1.58 + .13 * pl + .07 * Math.sin(ang * 4 + i * 2.4), .24);
  }
  return smax(d, 3.4 + (z - 8) * .24 - y, .7);
}

/* ═════════════ الثوب والعباءة ═════════════ */
const EX = y => 1.7 + 2 * smooth(110, 0, y) - .95 * smooth(131, 139, y), gap = y => 4.1 + (140 - y) * .05;
function robeSDF(x, y, z){
  const d = trunk(x, y, z, 0, 1.15, 2.6) + .5 * gauss((y - 99.5) / 3) - .45 * gauss((y - 107) / 4);
  return smax(smax(d, y - 143.8 + z * .28, .5), 4.5 - y, .8);
}
const mantleBody = (x, y, z) => trunk(x, y, z, EX(y), 1.4, 4.4);
const armR = makeArm(-1, [-24.5, 108, 1], [-.02, .42, .9], [.55, .8, -.3]);
const armL = makeArm(1, [23.8, 108, 1], [-.36, .16, .92], [-.93, -.05, -.36]);
function mantleAll(x, y, z){ const A = x < 0 ? armR : armL, b = mantleBody(x, y, z); return Math.abs(x) < 6 && z < 10 ? b : Math.min(smin(b, A.upper(x, y, z), 3.5), A.solid(x, y, z)); }
const CUT = 143.6, TILT = .35;
const cutMantle = (d, x, y, z) => smax(smax(d, y - CUT + z * TILT, .6), -Math.max(Math.abs(x) - gap(y), -z - 1), .7);
const split = (A, x, y, z) => A.solid(x, y, z) - mantleBody(x, y, z);
const armShape = (A, q) => sculpt((x, y, z) => { const s = A.solid(x, y, z); return s > 9 ? s : smax(cutMantle(mantleAll(x, y, z), x, y, z), -A.cavity(x, y, z), .3); }, A.side < 0 ? [-39, 78, -13] : [5, 78, -13], A.side < 0 ? [-5, 146, 34] : [39, 146, 34], .62 * q, { skip: 2.4, ao: [[1.4, .3], [4, .32], [9, .28]], keep: (x, y, z) => split(A, x, y, z) < 2.5 });

/* ═════════════ الألوان ═════════════ */
const cSkin = new THREE.Color('#9d6a46'), cShade = new THREE.Color('#70472c'), cRed = new THREE.Color('#a85a40'), cLip = new THREE.Color('#87503f'), cDark = new THREE.Color('#1a0b08'), cRoot = new THREE.Color('#1b130e'), cHair = new THREE.Color('#0d0906'), cHair2 = new THREE.Color('#1d140d');
function headColor(c, x, y, z){
  const ax = Math.abs(x), n = Math.sin(x * 3.1 + y * 2.3) * Math.sin(y * 2.9 - z * 1.7) * Math.sin(x * 1.3 + z * 2.2);
  c.copy(cSkin).lerp(cShade, .12 + n * .1).lerp(cRed, .42 * gauss((ax - 4) / 1.9, (y + 1.8) / 1.7) + .42 * gauss(x / 1.6, (y + 2.6) / 1.2) * smooth(8, 9.2, z));
  if (z > 3) c.lerp(cShade, .5 * gauss((ax - 3) / 2, (y - .3) / 1.3));
  c.lerp(cRoot, .8 * smooth(.9, .05, Math.min(beardSDF(x, y, z), locksSDF(x, y, z))));
  c.lerp(cLip, clamp(.95 * gauss(x / 2.1, (y - MOUTH) / .8) * smooth(6.5, 7.3, z)));
  if (Math.abs(y - MOUTH) < 1.1 && ax < 2.6 && z > 3) c.lerp(cDark, smooth(-.15, -.45, skull(x, y, z)));
  if (z > 5 && Math.abs(y - .6) < 1.2) c.lerp(cDark, .85 * smooth(1.27, 1.03, eyeRing(ax, y)));                 // كحل خفيف
}
const strandColor = (c, x, y, z) => c.copy(cHair).lerp(cHair2, .4 + .4 * Math.sin(Math.atan2(x, z) * 60 + y * .8));

const RH = openHand([.2, .16, .12, .1]), LH = gripHand();
const handShape = (H, side, q) => sculpt(handSDF(H, side), [-8, -13.5, -3.4], [8, 19, 9], .175 * q, { skip: 2.4, ao: [[.35, .22], [.9, .25], [2, .2]], color: handColor(H, side, cSkin, cShade), keep: (x, y) => y > -6 });
export const SHAPES = {
  robe: q => sculpt(robeSDF, [-29, 3, -25], [29, 149, 25], .92 * q, { uv: cyl(17), ao: [[1.4, .3], [4, .32], [9, .28]], aoF: (x, y, z) => Math.min(robeSDF(x, y, z), cutMantle(mantleBody(x, y, z), x, y, z)) }),
  mantle: q => sculpt((x, y, z) => smax(cutMantle(mantleAll(x, y, z), x, y, z), 3 - y, .8), [-34, 1, -28], [34, 150, 28], .84 * q, { ao: [[1.4, .3], [4, .32], [9, .28]], keep: (x, y, z) => split(x < 0 ? armR : armL, x, y, z) > -2.5 }),
  armR: q => armShape(armR, q), armL: q => armShape(armL, q),
  handR: q => handShape(RH, 1, q), handL: q => handShape(LH, -1, q),
  head: q => sculpt(headSDF, [-9, -18, -10.6], [9, 7, 11.2], .155 * q, { skip: 2.6, color: headColor, ao: [[.5, .2], [1.4, .24], [3.2, .22]], aoF: (x, y, z) => Math.min(headSDF(x, y, z), beardSDF(x, y, z) + .5, locksSDF(x, y, z), turbanSDF(x, y, z)) }),
  beard: q => sculpt((x, y, z) => beardSDF(x, y, z) + .16, [-8.5, -15, -1], [8.5, 1.5, 10.5], .2 * q, { color: strandColor, ao: [[.6, .3], [1.6, .3]] }),
  locks: q => sculpt((x, y, z) => locksSDF(x, y, z) + .28, [-11.5, -14.5, -12.5], [11.5, 6.5, 5], .25 * q, { color: strandColor, ao: [[.6, .3], [1.8, .35]], aoF: (x, y, z) => Math.min(locksSDF(x, y, z), turbanSDF(x, y, z), headBase(x, y, z)) }),
  turban: q => sculpt(turbanSDF, [-12.5, -3, -14], [12.5, 15.5, 11.5], .22 * q, { ao: [[.7, .3], [1.8, .32], [3.5, .2]] }),
};
const ORDER = ['head', 'turban', 'locks', 'armR', 'armL', 'mantle', 'beard', 'robe', 'handR', 'handL'];

function trim(g, w, h){                                 // حاشية منسوجة: مثلثات بدوية
  g.fillStyle = '#3a1d12'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99b52'; for (const y of [.05, .16, .84, .95]) g.fillRect(0, h * (y - .025), w, h * .05);
  const n = 8, s = w / n; for (let i = 0; i < n; i++){ g.fillStyle = i % 2 ? '#d8bd86' : '#a4482c'; for (const k of [-1, 1]){ g.beginPath(); g.moveTo(i * s, h / 2); g.lineTo((i + .5) * s, h / 2 + k * h * .27); g.lineTo((i + 1) * s, h / 2); g.fill(); } }
  speckle(g, w, h, .22, 6);
}
// خطوط العباءة تتبع الجسم والكم معًا بلا انقطاع
const STRIPES = `float q = fract(atan(vDP.x, vDP.z) * 4.1380 + dH * .04), calm = smoothstep(5., 15., length(vDP.xz)), s1 = smoothstep(.0, .035, q) - smoothstep(.40, .435, q), s2 = smoothstep(.60, .625, q) - smoothstep(.665, .69, q), s3 = smoothstep(.735, .76, q) - smoothstep(.80, .825, q);
  vec3 cream = vec3(.44, .29, .145), dark = vec3(.068, .034, .017), rust = vec3(.235, .055, .024); diffuseColor.rgb = mix(mix(cream, dark, s1 * mix(.35, 1., calm)), rust, max(s2, s3) * calm) * (1. + (dH - .5) * .6);`;

/* ═════════════ التجميع ═════════════ */
export async function buildImru(progress = () => {}, { light = false } = {}){
  const B = await loadBaked('imru', light), G3 = B || await sculptAll(progress, 'imru', SHAPES, ORDER, light ? 1.2 : 1), rest = () => new Promise(r => setTimeout(r, 0));   // استراحات كي لا تتجمد القاعة
  const root = new THREE.Group(); root.scale.setScalar(.0098);
  const add = (parent, g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const R = rng(517), env = envTex(), V = (...a) => new THREE.Vector3(...a), std = o => new THREE.MeshStandardMaterial(o);
  const weaveT = canvasTex(128, 128, threads(4), { data: true }), poreT = canvasTex(256, 256, pores, { data: true });
  const M = {
    skin: detail(std({ vertexColors: true, roughness: .5, envMap: env, envMapIntensity: .3 }), poreT, .22, .03, .09, true), face: detail(std({ vertexColors: true, roughness: .5, envMap: env, envMapIntensity: .3 }), poreT, .24, .032, .12, 'face'),
    beard: detail(std({ vertexColors: true, roughness: .85 }), poreT, .5, .1, 1.2),
    hair: std({ vertexColors: true, roughness: .45, side: THREE.DoubleSide }),
    shirt: detail(std({ color: '#b59f78', roughness: .88 }), weaveT, .3, .03, .4),
    linen: detail(std({ color: '#d2b684', roughness: .95, vertexColors: true }), weaveT, .46, .026, .3),
    robe: detail(std({ map: canvasTex(256, 256, (g, w, h) => { cloth('#b59f78', .12)(g, w, h); g.fillStyle = 'rgba(122,58,30,.55)'; g.fillRect(w * .47, 0, w * .02, h); g.fillRect(w * .52, 0, w * .02, h); }, { rx: 22 }), roughness: .85, vertexColors: true }), weaveT, .3, .03, .35),
    mantle: detail(std({ color: '#ffffff', roughness: .92, vertexColors: true, side: THREE.DoubleSide }), weaveT, .22, .045, 0, false, STRIPES),
    braid: std({ map: canvasTex(512, 128, trim), roughness: .8, side: THREE.DoubleSide }),
    tail: std({ map: canvasTex(128, 512, (g, w, h) => { cloth('#c3a87a', .14)(g, w, h); g.fillStyle = 'rgba(130,52,28,.85)'; for (const y of [.05, .085, .15]) g.fillRect(0, h * y, w, h * .02); }), roughness: .95, side: THREE.DoubleSide }),
    gold: std({ color: '#b98a3c', roughness: .38, metalness: .75, envMap: env, envMapIntensity: 1.7 }),
    leather: std({ color: '#3a2114', roughness: .5, envMap: env, envMapIntensity: .6, side: THREE.DoubleSide }),
    sheath: detail(std({ color: '#4a2416', roughness: .55, envMap: env, envMapIntensity: .5 }), poreT, .4, .05, .5),
  };

  /* الجسم والعباءة */
  const body = new THREE.Group(); root.add(body); add(body, G3.robe, M.robe); add(body, G3.mantle, M.mantle); await rest();
  const vs = [0, 0, .1, .36, .62, .9, 1], lift = [0, 0, .16, .2, .2, .16, -.05];
  for (const s of [-1, 1]) add(body, B ? (s < 0 ? B.trimR : B.trimL) : sheet(130, 6, (i, j) => { const y = lerp(3.2, 139.2, i / 130), x = s * (gap(y) + [.05, .05, .3, .9, 1.5, 2.1, 2.4][j]); return [x, y, surfZ(mantleBody, x, y) + [-1.5, -.25, .16, .2, .2, .16, -.05][j]]; }, { ru: 13, vs }), M.braid);
  add(body, sheet(90, 6, (i, j) => { const a = lerp(.4, Math.PI * 2 - .4, i / 90); if (j === 0) return ringAt(mantleBody, a, CUT, TILT, -1.1); return creep(mantleBody, ringAt(mantleBody, a, CUT - .4, TILT, 0), [Math.sin(a), 0, Math.cos(a)], [0, 0, .25, .85, 1.45, 2.05, 2.35][j], lift[j]); }, { ru: 5, vs }), M.braid);
  await rest();
  add(body, sheet(72, 4, (i, j) => ringAt((x, y, z) => trunk(x, y, z, 0, 0, 0), i / 72 * Math.PI * 2, [141.5, 142.3, 143.1, 143.7, 143.5][j] - .15, .28, [.14, .22, .22, .05, -.7][j]), { closed: true, ru: 6 }), M.braid);
  const rz = (x, y) => surfZ(robeSDF, x, y);
  add(body, sheet(60, 6, (i, j) => { const y = lerp(116, 140.6, i / 60), x = lerp(-1.15, 1.15, j / 6); return [x, y, rz(x, y) + (j % 6 ? .2 : -.1)]; }, { ru: 3 }), M.braid);          // تطريز الصدر
  // حزام جلد وإبزيم
  add(body, sheet(44, 14, (i, j) => { const x = lerp(-9.4, 9.4, i / 44), v = j / 14, y = lerp(96.4, 102.8, v); return [x, y, rz(x, y) + .1 + .75 * Math.pow(Math.sin(v * Math.PI), .3)]; }), M.leather);
  const kz = rz(0, 99.6) + 1.05; add(body, new THREE.TorusGeometry(2.7, .34, 10, 4).rotateZ(Math.PI / 4), M.gold).position.set(0, 99.6, kz); add(body, new THREE.CapsuleGeometry(.24, 3.4, 4, 10).rotateZ(Math.PI / 2), M.gold).position.set(.2, 99.6, kz + .25);
  add(body, B ? B.strap : sheet(8, 30, (i, j) => { const v = j / 30, u = i / 4 - 1, y = 97.6 - v * 17, x = 3.4 + v * .8 + u * (v > .9 ? 1.35 * Math.sqrt(1 - Math.pow((v - .9) / .1, 2) * .96) : 1.35); return [x, y, rz(x, y) + .5 + (1 - v) * .5 + .18 * (1 - u * u)]; }), M.leather);
  for (const s of [-1, 1]) add(body, geometry(sculpt((x, y, z) => { let d = ellipsoid(x, y, z, 0, 3, 0, 4.6, 4.2, 9); d = smin(d, capsule(x, y, z, 0, 2, 5, 0, 2.3, 9.4, 2.9, 1.7), 3); return smax(d, .1 - y, .4); }, [-6, -1, -10], [6, 9, 15], .7)), M.leather).position.set(s * 8.2, 0, 13.5);
  await rest();

  /* الذراعان، والسيف في غمده بيده اليسرى */
  const kit = { add, root, body, mantle: M.mantle, braid: M.braid, shirt: M.shirt, skin: M.skin }, right = rigArm(kit, armR, G3.armR, G3.handR);
  const left = rigArm(kit, armL, G3.armL, G3.handL, h => {
    const s = new THREE.Group(); s.position.set(1.5, GRIP.y, GRIP.z); s.rotation.z = Math.PI / 2; h.add(s); const at = (g, m, y) => { const o = add(s, g, m); o.position.y = y; return o; }, cylG = (a, b, l, k = 1) => new THREE.CylinderGeometry(a, b, l, 32).scale(k, 1, 1);
    at(cylG(2, 2, 12.6), M.leather, -.4); for (let i = 0; i < 9; i++) at(new THREE.TorusGeometry(2, .17, 8, 32).rotateX(Math.PI / 2), M.sheath, -6 + i * 1.4);      // موضع القبضة ملفوف بالجلد
    at(cylG(2.15, 1.45, 58, .55), M.sheath, -35.4); at(cylG(2.28, 2.2, 3.4, .72), M.gold, -8); at(cylG(1.98, 1.93, 2.2, .62), M.gold, -31); at(cylG(1.62, .7, 6, .62), M.gold, -65.6); at(new THREE.SphereGeometry(.8, 20, 14), M.gold, -69);
    at(new THREE.CapsuleGeometry(.62, 9, 6, 16).rotateX(Math.PI / 2), M.gold, 7); at(cylG(1.7, 2.1, 1.6, .75), M.gold, 6.4);                                                  // الواقية
    at(cylG(1.02, 1.12, 8.6, .85), M.leather, 12); for (let i = 0; i < 7; i++) at(new THREE.TorusGeometry(1.04, .1, 6, 24).rotateX(Math.PI / 2).scale(.85, 1, 1), M.gold, 8.6 + i * 1.15);
    at(new THREE.SphereGeometry(1.65, 24, 16).scale(.8, .85, 1), M.gold, 17.2); at(new THREE.SphereGeometry(.45, 12, 8), M.gold, 18.8);
  });
  await rest();

  /* الرأس */
  const head = new THREE.Group(); head.position.set(...HEAD); root.add(head);
  const morph = [add(head, B ? morphFrom(G3.head, G3.head.userData.base) : addMorphs(G3.head, MORPHS), M.face), add(head, addMorphs(G3.beard, MORPHS), M.beard)]; await rest();
  const cA = new THREE.Color('#0e0906'), cB = new THREE.Color('#4b3422'), pick = () => cA.clone().lerp(cB, R() * R() * 1.15), noise = k => V(R() - .5, R() - .5, R() - .5).multiplyScalar(k);
  const from = (g, n, fn) => { const P = g.attributes.position, N = g.attributes.normal, out = []; for (let i = 0; i < n; i++){ const v = Math.floor(R() * P.count), r = fn(V().fromBufferAttribute(P, v), V().fromBufferAttribute(N, v)); if (r){ r.n = r.n.clone().add(noise(1.1)).normalize(); out.push(r); } } return out; };
  const k = light ? .5 : 1, brows = [];
  if (!B) for (let i = 0; i < 1150; i++){
    const s = i % 2 ? 1 : -1, u = R(), x = lerp(1, 5.1, u), y = 2.3 + Math.sin(u * 2.4) * .62 - u * .35 + (R() - .5) * lerp(.95, .3, u), z = surfZ(skull, x, y); if (z < 2) continue;
    brows.push({ p: V(s * x, y, z - .05), n: V(s * u * .5, .2, .85), d: V(s, .55 - u * .85, .12 - u * .45), len: .38 + R() * .36, w: .023, tw: R(), c: cA });
  }
  const face = B ? [] : from(G3.beard, 9000 * k, (p, n) => {
    if (n.y > .75 || (n.z < -.35 && p.y > -10)) return; const mus = p.y > -6.6 && p.z > 6, side = !mus && p.y > -6, d = mus ? V(Math.sign(p.x) * .9, -.6, 0) : V(p.x * -.04, -1, .14);
    d.addScaledVector(n, mus ? .3 : .44).add(noise(.42)); return { p: p.addScaledVector(n, -.06), n, d, len: mus ? .55 + R() * .45 : side ? .35 + R() * .4 : .6 + R() * .8, w: .018 + R() * .024, tw: R(), c: pick() };
  });
  const strands = add(head, addMorphs(B ? B.strands : hair([...brows, ...face], -.7), MORPHS), M.hair, false); morph.push(strands); await rest();
  const locks = add(head, G3.locks, M.beard);
  const long = add(head, B ? B.long : hair(from(G3.locks, 9500 * k, (p, n) => { if (n.y > .7 || p.y > 4.5) return; const d = V(p.x * .015, -1, -.02).addScaledVector(n, .13).add(noise(.2)); return { p: p.addScaledVector(n, R() * .4), n, d, len: Math.max(.25, Math.min(1.4 + R() * 2.2, p.y + 10.7)), w: .022 + R() * .03, tw: R(), c: pick() }; }), -.35), M.hair, false);
  await rest();
  add(head, G3.turban, M.linen);
  const tail = add(head, sheet(14, 44, (i, j) => {      // ذؤابة العمامة على كتفه الأيسر
    const v = j / 44, u = i / 7 - 1, w = 1.9 + 1.1 * smooth(0, .8, v), y = 6 - v * 17.2 + .25 * u; return [8.6 + 1.9 * smooth(0, .42, v) + .3 * Math.sin(u * 5.5 + v * 3) * smooth(0, .3, v) - .5 * u * u, y, -.6 + u * w + .4 * Math.sin(v * 3)];
  }, { rv: -1 }), M.tail);
  const eyes = makeEyes({ add, R, env, poreT, hairM: M.hair, lidColor: '#7b4f33' }, head, cA); if (B){ shapeLids(eyes, [.15, .066, .034]); M.hair.roughness = .6; M.linen.side = THREE.DoubleSide; } progress(1);

  const lite = () => { if (B){ strands.geometry.setDrawRange(0, 24 * (950 + 4400)); long.geometry.setDrawRange(0, 36 * 4500); return; } strands.geometry.setDrawRange(0, 24 * (brows.length + Math.min(face.length, 4200))); long.geometry.setDrawRange(0, 24 * 4500); };
  const update = animate({ root, body, head, morph, eyes, right, left, R, ph: 37, lidRest: B ? -.03 : -.17 });
  return { root, update, lite, parts: { body, head, right, left, mantleBody, robeSDF, cut: (x, y, z) => Math.max(mantleBody(x, y, z), y - CUT + z * TILT), hang: { locks, tail, strands, long } } };
}
