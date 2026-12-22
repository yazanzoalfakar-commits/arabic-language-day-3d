// مجسّم تخيّلي للمتنبي بعمامة وعباءة من العصر العباسي. الوحدة: سنتيمتر، والوجه نحو ‎+z
import * as THREE from 'three';
import { clamp, lerp, smooth, smin, smax, rng, ellipsoid, sphere, capsule, box, sculpt, hair, addMorphs } from './sculpt.js';

/* ───── الرأس ───── */
const EYE = [3.15, .6, 6.05];
function skull(x, y, z){
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, 3.5, -1, 7.3, 8.6, 9);
  d = smin(d, ellipsoid(ax, y, z, 0, -3.6, 2, 5.7, 7.4, 6.4), 3);
  d = smin(d, sphere(ax, y, z, 4.3, -1.5, 4.7, 1.8), 3);
  d = smin(d, sphere(ax, y, z, 0, -9.4, 6.4, 1.8), 2.4);
  d = smin(d, capsule(ax, y, z, .6, 2.35, 7.7, 4.9, 2.5, 5.7, .75, .7), 1.5);
  d = smax(d, -sphere(ax, y, z, 3.15, .5, 8.9, 1.75), 1.3);
  d = smin(d, capsule(ax, y, z, 0, 1.9, 7.7, 0, -2, 9.9, .62, .85), 1.1);
  d = smin(d, sphere(ax, y, z, 0, -2.35, 10, 1), .7);
  d = smin(d, sphere(ax, y, z, 1.15, -2.75, 8.9, .72), .6);
  d = smax(d, -ellipsoid(ax, y, z, .62, -3.45, 9.5, .36, .4, .6), .25);
  return d;
}
function headSDF(x, y, z){
  const ax = Math.abs(x);
  let d = skull(x, y, z);
  // الجفنان: غلاف حول العين بفتحة لوزية
  d = smin(d, sphere(ax, y, z, ...EYE, 1.46), .45);
  d = smax(d, -ellipsoid(ax, y - (ax - EYE[0]) * .1, z, EYE[0], EYE[1], 7.4, 1.4, .5, 1.5), .12);
  d = smax(d, -sphere(ax, y, z, ...EYE, 1.27), .05);
  // الشفتان والفم
  d = smin(d, capsule(ax, y, z, 0, -5.85, 8.3, 2.2, -6.3, 7.4, .5, .3), .5);
  d = smin(d, capsule(ax, y, z, 0, -7.05, 8.15, 2, -6.65, 7.3, .6, .35), .5);
  d = smax(d, -ellipsoid(ax, y, z, 0, -6.45, 7.4, 2.25, .3, 2.4), .15);
  // الأذن والرقبة
  let e = ellipsoid(ax, y, z, 7.1, -.5, -.6, .75, 2.5, 1.6); e = smax(e, -ellipsoid(ax, y, z, 7.9, -.2, -.2, .5, 1.6, .9), .4);
  d = smin(d, e, .5);
  d = smin(d, capsule(ax, y, z, 0, -7, -1.8, 0, -20, -3, 5, 5.8), 2.4);
  return d;
}
const MOUTH = -6.45;
function jawW(x, y, z){
  const ax = Math.abs(x), edge = lerp(.12, 3.4, smooth(1.8, 5, ax));
  return smooth(0, 1, (MOUTH - y) / edge + (edge > .4 ? .3 : .5)) * smooth(-2, 4, z);
}
const gauss = (a, b) => Math.exp(-(a * a + b * b));
const MORPHS = [
  (x, y, z, o) => { const a = .15 * jawW(x, y, z), Y = y + 1, Z = z + 1, c = Math.cos(a), s = Math.sin(a); o[0] = 0; o[1] = Y * c - Z * s - Y; o[2] = Y * s + Z * c - Z; },
  (x, y, z, o) => { const w = gauss(x / 2.6, (y - MOUTH) / 1.5) * smooth(4, 6.5, z); o[0] = -x * .3 * w; o[1] = 0; o[2] = .6 * w; },
  (x, y, z, o) => { const w = gauss((Math.abs(x) - 2.8) / 2.8, (y - 2.7) / 1.1) * smooth(3, 5, z); o[0] = 0; o[1] = .5 * w; o[2] = 0; },
];
function beardSDF(x, y, z){
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, -11.6, 5.2, 4.3, 5.4, 3.3);
  d = smin(d, capsule(ax, y, z, 6.05, -1.6, 1, 4.6, -8.4, 3.6, .7, 1.7), 2.2);
  d = smin(d, capsule(ax, y, z, 4.6, -8.4, 3.6, 0, -9.4, 7.2, 1.7, 1.3), 1.8);
  d = smin(d, capsule(ax, y, z, 3.1, -6.6, 6.7, 3.2, -8.6, 5.6, .55, .9), .8);
  d = smin(d, capsule(ax, y, z, .35, -4.75, 9, 3.1, -6.3, 7, .52, .5), .5);
  d = smax(d, -ellipsoid(ax, y, z, 0, -6.75, 9, 2.05, .95, 2.6), .35);
  const a = Math.atan2(x, z);
  return d + .1 * Math.sin(a * 46 + Math.sin(y * 1.1) * 1.6) + .06 * Math.sin(a * 97 + y * 1.7);
}
function turbanSDF(x, y, z){
  let d = smin(ellipsoid(x, y, z, 0, 8.4, -1.4, 8, 6.4, 9.2), ellipsoid(x, y, z, 0, 11.4, -1.6, 6.4, 5.6, 7.4), 2);
  for (let i = 0; i < 9; i++){
    const u = i / 8, s = i % 2 ? 1 : -1, tz = s * lerp(.3, .16, u), tx = lerp(-.2, -.08, u);
    const yy = y - lerp(5, 13.2, u) - x * tz - (z + 1.4) * tx, bulge = Math.sin((u * .8 + .28) * Math.PI);
    const a = lerp(5.4, 9, bulge), b = lerp(6.2, 10.1, bulge), zz = z + 1.4;
    const rr = (Math.hypot(x / a, zz / b) - 1) * a, th = Math.atan2(yy, rr), ang = Math.atan2(x, zz);
    d = smin(d, Math.hypot(rr, yy * .92) - 1.35 + .1 * Math.sin(th * 7 + ang * 2 + i) + .05 * Math.sin(th * 15 - ang * 5), .3);
  }
  const lo = 3.5 + (z - 7) * .22;                       // حافة العمامة: أعلى الجبهة ومنخفضة خلف الرأس
  return smax(d, lo - y, .8);
}

/* ───── الجسم ───── */
function trunk(x, y, z, folds){
  const t = clamp(y / 138);
  const rx = y < 100 ? lerp(31, 18.5, smooth(-10, 104, y)) : lerp(18.5, 19.5, smooth(100, 122, y));
  const rz = y < 100 ? lerp(25, 13, smooth(-10, 104, y)) : lerp(13, 13.5, smooth(100, 122, y));
  const a = Math.atan2(x, z), r = Math.hypot(x / rx, z / rz);
  let d = (r - 1) * Math.min(rx, rz) * .92;
  d = smax(d, y - 133, 9);
  d += folds * (1.7 * (1 - t) + .25) * (Math.sin(a * 11 + Math.sin(a * 3 + y * .025) * 1.7) * .7 + Math.sin(a * 23 + y * .03) * .25);
  d = smin(d, capsule(Math.abs(x), y, z, 0, 133, -1, 15.5, 131.5, -1, 7, 6.6), 7);
  d = smin(d, capsule(x, y, z, 0, 132, -1.5, 0, 142.5, -1.8, 7.4, 6.4), 5);
  return d;
}
const robeSDF = (x, y, z) => trunk(x, y, z, 1);
const gap = y => 3.4 + (140 - y) * .062;               // فتحة العباءة من الأمام
const ELBOW = [27, 105, 1];
function mantleSDF(x, y, z){
  const ax = Math.abs(x);
  let d = trunk(x, y, z, 1.25) - 1.5;
  const w = Math.sin(y * .42 + ax * .5 + z * .3) * .45 + Math.sin(y * .23 - z * .4) * .4;
  d = smin(d, capsule(ax, y, z, 18.5, 131, -1, ...ELBOW, 7.6, 8.8) + w, 4);
  d = smax(d, y - 141 + Math.max(0, z) * .35, 1);
  return smax(d, -Math.max(ax - gap(y), -z - 1), .8);
}

/* ───── اليد والكُم ───── */
function makeHand(curl, thumbSide){
  const F = [[-2.75, 8.4, 2.9, .74], [-.95, 9.1, 3.5, .82], [.92, 9.2, 3.3, .82], [2.7, 8.5, 2.9, .8]].map(([x, y, l, r], i) => {
    const pts = [[x, y - 1.6, 0], [x, y, 0]]; let a = 0; const c = curl[i];
    [l, l * .72, l * .6].forEach(s => { a += c; const p = pts[pts.length - 1]; pts.push([p[0] + (x * .035), p[1] + Math.cos(a) * s, p[2] + Math.sin(a) * s]); });
    return { pts, r };
  });
  const T = curl[4] || 0;
  return (x, y, z) => {
    x *= thumbSide;
    let d = box(x, y, z, 0, 4.7, 0, 3.55, 4.6, 1.25, 1.2);
    d = smax(d, -ellipsoid(x, y, z, .2, 5.2, 2.2, 2, 3, 1.3), .8);
    for (const { pts, r } of F) for (let i = 0; i < pts.length - 1; i++)
      d = smin(d, capsule(x, y, z, ...pts[i], ...pts[i + 1], r * (1 - i * .06), r * (.95 - i * .06)), i ? .25 : .7);
    d = smin(d, capsule(x, y, z, 2.2, 1.6, .5, 4.7, 4.6, 1.3 + T, 1.35, 1.05), 1.1);
    d = smin(d, capsule(x, y, z, 4.7, 4.6, 1.3 + T, 5.2 - T * .5, 7.5, 2 + T * 1.8, .98, .75), .35);
    return smin(d, capsule(x, y, z, 0, 1, 0, 0, -14, 0, 2.45, 3.3), 1.8);
  };
}
function makeSleeve(D){                                // D: اتجاه الأسفل في فراغ الذراع
  return (x, y, z) => {
    const u = clamp(y / 23), s = u * u * 4.6, X = x - D.x * s, Z = z - D.z * s, r = Math.hypot(X, Z), a = Math.atan2(X, Z);
    const R = lerp(8.2, 9, u) + .5 * Math.sin(a * 5 + y * .22) * u + .4 * Math.sin(y * .75 + a * 1.4) * (1 - u * .7);
    let d = smin(r - R, 99, 1); d = smax(d, y - 22, .6); d = smax(d, -y - Math.sqrt(Math.max(0, 70 - r * r)), 2);
    return smax(d, -Math.max(r - R + 1.3, 7 - y), .4);
  };
}

/* ───── الأنسجة ───── */
function canvasTex(w, h, draw, rx = 1, ry = 1){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
function weave(g, w, h, a){ const R = rng(5); for (let i = 0; i < w * h / 14; i++){ g.fillStyle = R() > .5 ? `rgba(255,240,210,${a})` : `rgba(0,0,0,${a * 1.6})`; const v = R() > .5; g.fillRect(R() * w, R() * h, v ? 1 : 5, v ? 5 : 1); } }
function star(g, x, y, r){ g.beginPath(); for (let i = 0; i < 16; i++){ const a = i * Math.PI / 8, q = i % 2 ? r * .62 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
const brocade = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5a1420'; g.fillRect(0, 0, w, h); weave(g, w, h, .06);
  g.strokeStyle = g.fillStyle = '#c79a4a';
  for (const [x, y] of [[64, 64], [192, 192]]){ g.lineWidth = 3; star(g, x, y, 38); g.stroke(); star(g, x, y, 16); g.fill(); }
  for (const [x, y] of [[192, 64], [64, 192]]){ g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
}, 9, 1);
const wool = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1b2748'; g.fillRect(0, 0, w, h); weave(g, w, h, .07); }, 8, 1);
const linen = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6d9bd'; g.fillRect(0, 0, w, h); weave(g, w, h, .1); }, 5, 1);
const cyl = k => (x, y, z) => [Math.atan2(x, z) / (Math.PI * 2), y / k];

/* ───── التجميع ───── */
export async function buildMutanabbi(progress = () => {}){
  const step = async p => { progress(p); await new Promise(r => setTimeout(r, 16)); };
  const root = new THREE.Group(); root.scale.setScalar(.01);
  const add = (parent, g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const R = rng(303);
  const M = {
    skin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58 }),
    beard: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }),
    hair: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }),
    linen: new THREE.MeshStandardMaterial({ map: linen(), roughness: .92 }),
    robe: new THREE.MeshStandardMaterial({ map: brocade(), roughness: .72 }),
    mantle: new THREE.MeshStandardMaterial({ map: wool(), roughness: .85, side: THREE.DoubleSide }),
    gold: new THREE.MeshStandardMaterial({ color: '#d8a748', roughness: .42, metalness: .35, emissive: '#5a3a08', emissiveIntensity: .35 }),
    paper: new THREE.MeshStandardMaterial({ color: '#d9c08e', roughness: .9 }),
  };

  // الجسم
  await step(.05);
  const body = new THREE.Group(); root.add(body);
  add(body, sculpt(robeSDF, [-36, -1, -30], [36, 146, 30], 1.15, { uv: cyl(16) }), M.robe);
  await step(.22);
  add(body, sculpt(mantleSDF, [-42, -1, -33], [42, 144, 33], 1.05, { uv: cyl(16) }), M.mantle);
  await step(.42);
  const surfZ = (f, x, y) => { let z = 40; for (let i = 0; i < 90; i++){ const d = f(x, y, z); if (d < .03) break; z -= Math.max(.05, d * .7); } return z; };
  const outer = (x, y, z) => trunk(x, y, z, 1.25) - 1.5;
  for (const s of [-1, 1]){                            // حاشية ذهبية على طرفي العباءة
    const pts = []; for (let y = 136.5; y >= 0; y -= 3){ const x = s * (gap(y) + .5); pts.push(new THREE.Vector3(x, y, surfZ(outer, x, y))); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, .75, 7); add(body, g, M.gold); add(body, new THREE.SphereGeometry(.76, 12, 8), M.gold).position.copy(pts[0]);
  }
  const ring = (y, f, r, tube) => { const pts = []; for (let i = 0; i < 48; i++){ const a = i / 48 * Math.PI * 2; let q = 3; const c = Math.sin(a), k = Math.cos(a); while (q < 40 && f(c * q, y, k * q) < 0) q += .15; pts.push(new THREE.Vector3(c * (q + r), y + (k > 0 ? -k * 1.6 : 0), k * (q + r))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, tube, 8, true); };
  const sash = y => { const pts = []; for (let i = -8; i <= 8; i++){ const x = i * .85; pts.push(new THREE.Vector3(x, y + Math.sin(i * .3) * .3, surfZ(robeSDF, x, y) + .1)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 1.35, 8); };
  add(body, ring(142.5, robeSDF, .1, .8), M.gold);
  for (const y of [98.5, 101, 103.5]) add(body, sash(y), M.linen);

  // الذراعان
  const down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0);
  const arm = (side, dir, twist, curl, extra) => {
    const g = new THREE.Group(); g.position.set(side * ELBOW[0], ELBOW[1], ELBOW[2]);
    g.quaternion.setFromUnitVectors(up, dir.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, twist));
    const D = down.clone().applyQuaternion(g.quaternion.clone().invert());
    add(g, sculpt(makeSleeve(D), [-15, -10, -15], [15, 23, 15], .7, { uv: (x, y, z) => [Math.atan2(x, z) / 6.283, y / 16] }), M.mantle);
    const cuff = []; for (let i = 0; i < 40; i++){ const a = i / 40 * Math.PI * 2, q = 9 + .5 * Math.sin(a * 5 + 21.5 * .22) + .12 * Math.sin(21.5 * .75 + a * 1.4); cuff.push(new THREE.Vector3(Math.sin(a) * q + D.x * 4.2, 21.3, Math.cos(a) * q + D.z * 4.2)); }
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cuff, true), 90, .7, 7, true), M.gold);
    const h = new THREE.Group(); h.position.y = 25; g.add(h);
    add(h, sculpt(makeHand(curl, side), [-7.5, -14, -3.6], [7.5, 20, 9], .28, { color: skinColor }), M.skin);
    if (extra) extra(h); body.add(g); return { g, h, q: g.quaternion.clone() };
  };
  const armR = arm(-1, new THREE.Vector3(.22, .3, .95), -.5, [.22, .16, .13, .1, 0]);
  await step(.52);
  const armL = arm(1, new THREE.Vector3(-.62, .16, .77), 2.5, [.98, .95, .93, .9, .9], h => {
    const s = new THREE.Group(); s.position.set(0, 9.6, 2.75); s.rotation.z = Math.PI / 2; h.add(s);
    add(s, new THREE.CylinderGeometry(1.65, 1.65, 21, 24), M.paper);
    for (const e of [-1, 1]){ const k = add(s, new THREE.CylinderGeometry(.55, .55, 3.2, 14), M.gold); k.position.y = e * 11.8; const c = add(s, new THREE.SphereGeometry(.95, 16, 12), M.gold); c.position.y = e * 13.4; }
  });
  await step(.6);

  // الرأس
  const head = new THREE.Group(); head.position.set(0, 154.5, 2); root.add(head);
  const morph = [];
  const face = add(head, addMorphs(sculpt(headSDF, [-9, -19, -10.5], [9, 7.5, 12], .21, { color: headColor }), MORPHS), M.skin); morph.push(face);
  await step(.78);
  const bg = sculpt(beardSDF, [-8.5, -18.5, -3], [8.5, 1, 11], .24, { color: (c, x, y) => { const g = .5 + .5 * Math.sin(Math.atan2(x, 6) * 60 + y * .8); c.set('#0d0907').lerp(new THREE.Color('#241a14'), g * .6); } });
  const roots = [], P = bg.attributes.position, Nn = bg.attributes.normal, black = new THREE.Color('#110c09'), gray = new THREE.Color('#6d665e');
  for (let i = 0; i < 4200; i++){
    const v = Math.floor(R() * P.count), p = new THREE.Vector3().fromBufferAttribute(P, v), n = new THREE.Vector3().fromBufferAttribute(Nn, v);
    const mus = p.y > -6.6 && p.z > 6.2, side = !mus && p.y > -6;
    if (n.z < -.3 && p.y > -12) continue;
    const d = mus ? new THREE.Vector3(Math.sign(p.x) * .9, -.55, .1) : new THREE.Vector3(p.x * -.02, -1, .16);
    d.addScaledVector(n, mus ? .3 : .42).add(new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(.45));
    roots.push({ p: p.addScaledVector(n, -.12), n, d, len: mus ? .7 + R() * .5 : side ? .5 + R() * .6 : 1.2 + R() * 1.5, w: .035 + R() * .035, tw: R(), c: black.clone().lerp(gray, R() < .1 ? .7 : R() * .12) });
  }
  morph.push(add(head, addMorphs(bg, MORPHS), M.beard));
  for (let i = 0; i < 420; i++){                        // الحاجبان
    const s = i % 2 ? 1 : -1, u = R(), x = lerp(1.15, 5.1, u), y = 2.35 + Math.sin(u * 2.5) * .62 - u * .35 + (R() - .5) * lerp(.75, .3, u);
    const z = surfZ(skull, x, y); if (z < 2) continue;
    roots.push({ p: new THREE.Vector3(s * x, y, z - .05), n: new THREE.Vector3(s * u * .5, .2, .85), d: new THREE.Vector3(s * 1, .35 - u * .55, .1 - u * .4), len: .55 + R() * .35, w: .045, tw: R(), c: black });
  }
  morph.push(add(head, addMorphs(hair(roots, -.8), MORPHS), M.hair)); morph[2].castShadow = false;
  await step(.88);
  add(head, sculpt(turbanSDF, [-12.5, -2.5, -14], [12.5, 16.5, 12], .34, { uv: cyl(6) }), M.linen);
  const teeth = add(head, new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: '#c9b99c', roughness: .4 })); teeth.scale.set(1.7, .32, 1.5); teeth.position.set(0, -5.98, 6.15);
  const eyes = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * EYE[0], EYE[1], EYE[2]); head.add(g);
    const ball = add(g, new THREE.SphereGeometry(1.215, 40, 32).rotateX(Math.PI / 2), eyeMat()); ball.castShadow = false;
    const lid = add(g, new THREE.SphereGeometry(1.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a5836', roughness: .6, side: THREE.DoubleSide }));
    return { ball, lid };
  });
  await step(1);

  /* ───── الحركة ───── */
  const S = { jaw: 0, round: 0, brow: 0, blink: 0, next: 2, g: 0, yaw: 0, pitch: 0 }, q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3();
  function update(t, dt, voice, viewer, calm){          // voice: {open, bright} بين 0 و1
    const k = 1 - Math.exp(-dt * 22), slow = 1 - Math.exp(-dt * 2.2), m = calm ? .25 : 1;
    S.jaw += (voice.open * 1.05 - .12 - S.jaw) * k; S.round += (voice.open * (1 - voice.bright) * .9 - S.round) * k * .7;
    S.g += ((voice.talking ? 1 : 0) - S.g) * slow; S.brow += (voice.talking ? Math.max(0, Math.sin(t * .9) * .6 + voice.open * .5) : 0 - S.brow) * slow * .6; S.brow = clamp(S.brow);
    morph.forEach(o => { o.morphTargetInfluences[0] = S.jaw; o.morphTargetInfluences[1] = S.round; o.morphTargetInfluences[2] = S.brow; });
    // رمش ونظرة نحو الزائر
    if (t > S.next){ S.blink = 1; S.next = t + 2.2 + R() * 3.5; } S.blink = Math.max(0, S.blink - dt * 6);
    const b = Math.sin(S.blink * Math.PI); eyes.forEach(e => { e.lid.rotation.x = lerp(-.16, .5, b); });
    head.parent.worldToLocal(v.copy(viewer)).sub(head.position);
    const ty = clamp(Math.atan2(v.x, v.z), -.7, .7), tp = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -.3, .3);
    S.yaw += (ty * .7 - S.yaw) * slow; S.pitch += (tp * .6 - S.pitch) * slow;
    head.rotation.set(S.pitch + m * (Math.sin(t * 1.7) * .022 * S.g + Math.sin(t * .6) * .012 + voice.open * .03), S.yaw + m * (Math.sin(t * .83) * .05 * S.g + Math.sin(t * .31) * .02), m * Math.sin(t * .57) * .03 * (.4 + S.g));
    eyes.forEach(e => e.ball.rotation.set(tp - S.pitch, ty - S.yaw, 0));
    // تنفّس وإشارة باليد
    body.scale.set(1 + m * Math.sin(t * 1.5) * .003, 1, 1 + m * Math.sin(t * 1.5) * .008); root.rotation.z = m * Math.sin(t * .4) * .004;
    const G = S.g * m;
    eu.set((Math.sin(t * 1.25) * .13 + Math.sin(t * 2.3 + 1) * .06 - .06) * G + (1 - S.g) * .28, (Math.sin(t * .9) * .16) * G, (Math.sin(t * 1.05 + 2) * .09) * G);
    armR.g.quaternion.copy(q.setFromEuler(eu)).multiply(armR.q); armR.h.rotation.set(Math.sin(t * 1.9) * .14 * G, 0, Math.sin(t * 1.4) * .1 * G);
    eu.set(m * Math.sin(t * .7) * .02, 0, 0); armL.g.quaternion.copy(q.setFromEuler(eu)).multiply(armL.q);
  }
  return { root, update };
}

const cA = new THREE.Color('#a56a42'), cLip = new THREE.Color('#8a4032'), cDark = new THREE.Color('#1c0a08'), cShade = new THREE.Color('#7a4a30'), cRed = new THREE.Color('#ad5e40');
function skinColor(c, x, y, z){ c.copy(cA).lerp(cShade, .2 + .2 * Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 1.7 + z)); }
function headColor(c, x, y, z){
  const ax = Math.abs(x), n = Math.sin(x * 3.1 + y * 2.3) * Math.sin(y * 2.9 - z * 1.7) * Math.sin(x * 1.3 + z * 2.2);
  c.copy(cA).lerp(cShade, .12 + n * .12);
  c.lerp(cRed, .5 * gauss((ax - 4) / 2, (y + 2) / 1.8) + .45 * gauss(x / 1.6, (y + 2.6) / 1.2) * smooth(8, 9.5, z));
  c.lerp(cShade, .75 * gauss((ax - 3.1) / 2, (y - .5) / 1.2) * smooth(3, 5, z));
  const lip = gauss(x / 2.2, (y - MOUTH) / .85) * smooth(6.6, 7.4, z); c.lerp(cLip, clamp(lip * 1.2));
  if (Math.abs(y - MOUTH) < 1.1 && ax < 2.6 && z > 3) c.lerp(cDark, smooth(-.15, -.45, skull(x, y, z)));
  if (z > 5 && Math.abs(y - .6) < 1.2){ const e = Math.hypot((ax - EYE[0]) / 1.42, (y - (ax - EYE[0]) * .1 - EYE[1]) / .56); c.lerp(cDark, .85 * smooth(1.32, 1.08, e)); }
}
function eyeMat(){
  const t = canvasTex(256, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#d8cbb8'); s.addColorStop(.4, '#c4ab94'); s.addColorStop(1, '#9a6a58'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    const iris = h * .165; g.fillStyle = '#2f1a0c'; g.fillRect(0, 0, w, iris); const R = rng(9);
    for (let i = 0; i < 260; i++){ g.fillStyle = `rgba(${130 + R() * 60},${75 + R() * 40},30,.35)`; g.fillRect(R() * w, iris * .42, 1.5, iris * (.2 + R() * .32)); }
    g.fillStyle = '#050302'; g.fillRect(0, 0, w, iris * .42); g.fillStyle = 'rgba(15,8,5,.75)'; g.fillRect(0, iris * .92, w, iris * .13);
  });
  return new THREE.MeshStandardMaterial({ map: t, roughness: .12 });
}
