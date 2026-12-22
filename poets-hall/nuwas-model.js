// مجسّم تخيّلي لأبي نواس: وجه بشوش وخصلتان تتمايلان، بقلنسوة عباسية وقباء زمردي مطرّز، وبيده نرجسة وكتاب
// الوحدة: سنتيمتر، والوجه نحو ‎+z، ويمينه نحو ‎-x
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';
import { clamp, lerp, smooth, smin, smax, rng, ellipsoid, sphere, capsule, sculpt, geometry, hair, addMorphs, sheet } from './sculpt.js?v=20261222-12';
import { gauss, EYE, MOUTH, eyeRing, MORPHS, earSDF, trunk, makeArm, openHand, handSDF, handColor, canvasTex, speckle, threads, cloth, envTex, pores, detail, cyl, sculptAll, surfZ, ringAt, creep, rigArm, makeEyes, animate } from './mutanabbi-model.js?v=20261222-12';

/* ═════════════ الرأس: وجه ممتلئ مبتسم ═════════════ */
const HEAD = [0, 157, 2.5], smile = ax => .5 * smooth(.9, 2.9, ax);   // ارتفاع زاويتي الفم
function skull(x, y, z){
  const ax = Math.abs(x);
  let d = ellipsoid(ax, y, z, 0, 3.5, -1, 7.3, 8.5, 9);
  d = smin(d, ellipsoid(ax, y, z, 0, -3.4, 1.9, 5.85, 7.2, 6.3), 3);
  d = smin(d, sphere(ax, y, z, 3.75, -2, 5.15, 1.95), 2.4);                          // وجنتان مرفوعتان بالابتسامة
  d = smin(d, sphere(ax, y, z, 0, -9.2, 6.2, 1.75), 2.4);
  d = smin(d, capsule(ax, y, z, .7, 2.45, 7.5, 5, 2.55, 5.3, .66, .58), 1.6);
  d = smax(d, -sphere(ax, y, z, 3.1, .5, 8.95, 1.8), 1.3);
  d = smin(d, capsule(ax, y, z, 0, 1.7, 7.6, 0, -2, 9.2, .5, .74), 1);
  d = smin(d, capsule(ax, y, z, 0, .6, 7.4, 0, -2.1, 8.3, .7, 1.12), .9);
  d = smin(d, sphere(ax, y, z, 0, -2.4, 9.35, .92), .6);
  d = smin(d, ellipsoid(ax, y, z, 1.1, -2.65, 8.45, .6, .68, .9), .5);
  return smax(d, -ellipsoid(ax, y, z, .58, -3.3, 8.85, .31, .4, .55), .2);
}
function headBase(x, y, z){ return smin(skull(x, y, z), capsule(Math.abs(x), y, z, 0, -7, -1.8, 0, -20, -4.2, 5, 5.6), 2.4); }
function headSDF(x, y, z){
  const ax = Math.abs(x); let d = smin(headBase(x, y, z), earSDF(ax, y, z), .45);
  if (z > 2){
    d = smin(d, sphere(ax, y, z, ...EYE, 1.53), .4);
    d = smax(d, -ellipsoid(ax, y - (ax - EYE[0]) * .1, z, EYE[0], EYE[1], 7.4, 1.4, .54, 1.5), .1);
    d = smax(d, -Math.max(sphere(ax, y, z, ...EYE, 1.34), y - EYE[1] - .72), .05);
    const Y = y - smile(ax);
    d = smin(d, capsule(ax, Y, z, .25, -5.84, 8.12, 2.3, -6.3, 7.2, .42, .26), .5);
    d = smin(d, capsule(ax, Y, z, 0, -7.06, 8.02, 2.1, -6.66, 7.12, .56, .32), .5);
    d = smax(d, -ellipsoid(ax, Y, z, 0, MOUTH, 7.3, 2.4, .25, 2.4), .15);
    d = smax(d, -sphere(ax, Y, z, 2.75, MOUTH + .1, 7.35, .22), .35);                    // غمازة زاوية الفم
    const e = eyeRing(ax, y), dx = ax - EYE[0];
    d += .075 * gauss((e - 1.8) / .17) * smooth(.4, 1.1, y) * smooth(2.6, 1.6, Math.abs(dx));
    d += .06 * gauss((e - 2.1) / .22) * smooth(.4, -.4, y) * smooth(2.2, 1.2, Math.abs(dx));                       // انتفاخ الابتسامة تحت العين
    const t = clamp((-2.6 - y) / 3.1), sx = 1.8 + t * 1.75 + Math.sin(t * 3) * .25; d += .13 * gauss((ax - sx) / .32) * smooth(-2.2, -3.1, y) * smooth(-6.4, -5.2, y);
    d += .018 * Math.sin((y - (ax - 5) * .5 * Math.sign(y - .5)) * 6.5) * gauss((ax - 5.5) / .7, (y - .5) / 1.2);
  }
  return d;
}
const MORPHS2 = MORPHS.map((f, i) => i < 2 ? (x, y, z, o) => f(x, y - smile(Math.abs(x)), z, o) : f);
const nape = (x, y, z) => { const ax = Math.abs(x); return smax(smax(headBase(x, y, z) - .55 - .06 * Math.sin(Math.atan2(x, z) * 38 + y), Math.max(y - 1.5, -8.6 - y + ax * .12), 1), z + 1.9 + (y + 2) * .1, 1.4); };
function beardSDF(x, y, z){                             // لحية خفيفة مهذّبة
  const ax = Math.abs(x), Y = y - smile(ax) * smooth(-9, -6.5, y);
  let d = ellipsoid(ax, y, z, 0, -9.7, 6, 2.5, 2.5, 2.2);
  d = smin(d, capsule(ax, y, z, 6.35, -1.4, 1.5, 4.8, -7.5, 3.5, .22, .75), 1.6);
  d = smin(d, capsule(ax, y, z, 4.8, -7.5, 3.5, 0, -9.2, 6.9, .75, .8), 1.4);
  d = smin(d, capsule(ax, Y, z, 2.9, -6.5, 6.7, 2.7, -8.6, 5.7, .22, .5), .7);
  d = smin(d, capsule(ax, Y, z, .1, -4.72, 8.72, 3.15, -6.1, 6.95, .52, .4), .4);
  d = smax(d, -ellipsoid(ax, Y, z, 0, -6.76, 9, 2.25, .98, 2.6), .3);
  return d + .035 * Math.sin(Math.atan2(x, z) * 46 + Math.sin(y * 1.1) * 1.6);
}
/* ───── الذؤابة: خصلة ملفوفة، محورها عند الصدغ كي تتمايل ───── */
const CURL = [7.35, 1.2, 1.9], curlAxis = y => [.2 + .75 * smooth(0, -9, y) + .22 * Math.sin(y * .7), .35 * smooth(0, -8, y) + .22 * Math.cos(y * .7)];
function curlSDF(x, y, z){
  const [ax, az] = curlAxis(y), X = x - ax, Z = z - az, t = clamp((2.5 - y) / 14.6), r = lerp(1.12, .42, Math.pow(t, 1.6));
  return smax((Math.hypot(X, Z) - r - .2 * Math.sin(2 * Math.atan2(Z, X) + y * 1.8) * (1 - t * .5)) * .72, Math.max(-12.1 - y, y - 3), .7);
}
/* ───── قلنسوة مدببة قليلًا حولها عمامة صغيرة ───── */
function capSDF(x, y, z){
  const Z = z + 1.3 + Math.max(0, y - 6) * .1, r = Math.hypot(x, Z * .92), R = lerp(6.9, 4.9, smooth(5, 17, y)), a = Math.atan2(x, Z);
  return smax(r - R - .09 * Math.abs(Math.sin(a * 8)), y - 17.1 + r * r * .035, 2.6) * .9;
}
function turbanSDF(x, y, z){
  const zz = z + 1.4, ang = Math.atan2(x, zz); let d = ellipsoid(x, y, z, 0, 4.8, -1.4, 7.6, 4, 8.6);
  for (let i = 0; i < 4; i++){
    const u = i / 3, s = i % 2 ? 1 : -1, tz = s * lerp(.24, .17, u), tx = lerp(.2, .1, u), yy = y - lerp(3.3, 7.3, u) - x * tz - zz * tx;
    const a = lerp(8.1, 7.1, u * u), b = lerp(9.2, 8, u * u), rr = (Math.hypot(x / a, zz / b) - 1) * a;
    if (Math.abs(rr) > 5 || Math.abs(yy) > 5){ d = smin(d, Math.hypot(rr, yy) - 1.5, .3); continue; }
    const pl = Math.sin(Math.atan2(yy, rr) * 7 + Math.sin(ang * 2 + i * 1.9) * 1.7 + i * 2);
    d = smin(d, Math.hypot(rr, yy * .8) - 1.5 + .12 * pl + .07 * Math.sin(ang * 5 + i * 2.1), .22);
  }
  return smax(smax(d, 3.4 + (z - 8) * .24 - y, .7), y - 9.4, .8);
}

/* ═════════════ القباء: مغلق من الأمام بفتحة صدر ═════════════ */
const EX = y => 1.7 + 1.7 * smooth(110, 0, y) - .95 * smooth(131, 139, y), HEM = 13.5, CUT = 143.6, TILT = .35, vee = y => (y - 118.5) * .27;
function robeSDF(x, y, z){ return smax(smax(trunk(x, y, z, 0, 1.1, 5.3) + .4 * gauss((y - 99.5) / 3.4), y - 143.8 + z * .28, .5), 4.5 - y, .8); }
const mantleBody = (x, y, z) => trunk(x, y, z, EX(y), 1.35, 1.2) + .75 * gauss((y - 99.5) / 3.4) - .4 * gauss((y - 107.5) / 4);
const armR = makeArm(-1, [-24.5, 108, 1], [.05, .46, .88], [.9, .22, -.12]);
const armL = makeArm(1, [23.8, 108, 1], [-.36, -.06, .93], [-.05, .97, .04]);
function mantleAll(x, y, z){ const A = x < 0 ? armR : armL, b = mantleBody(x, y, z); return Math.abs(x) < 6 && z < 10 ? b : Math.min(smin(b, A.upper(x, y, z), 3.5), A.solid(x, y, z)); }
const cutMantle = (d, x, y, z) => smax(smax(d, y - CUT + z * TILT, .6), -Math.max(Math.abs(x) - vee(y), -z - 1), .5);
const split = (A, x, y, z) => A.solid(x, y, z) - mantleBody(x, y, z), AO = [[1.4, .3], [4, .32], [9, .28]];
const armShape = (A, q) => sculpt((x, y, z) => { const s = A.solid(x, y, z); return s > 9 ? s : smax(cutMantle(mantleAll(x, y, z), x, y, z), -A.cavity(x, y, z), .3); }, A.side < 0 ? [-39, 78, -13] : [5, 74, -13], A.side < 0 ? [-5, 146, 34] : [39, 146, 34], .62 * q, { skip: 2.4, ao: AO, keep: (x, y, z) => split(A, x, y, z) < 2.5 });

/* ═════════════ اليدان: واحدة تمسك ساق النرجسة، والأخرى تحمل الكتاب ═════════════ */
const RH = { ...openHand([.34, .44, .56, .85]), th: [[1.7, 1.4, .5], [4.2, 4.3, 1.6], [4.85, 7.1, 3.3], [4, 9.45, 4.75]], tn: [.6, .35, -.7] }, PINCH = [3.45, 10.02, 4.95];
const LH = { ...openHand([.1, .08, .08, .1]), th: [[1.7, 1.4, .3], [4.6, 3.9, .4], [6.95, 5.6, 1.6], [6.7, 7.3, 3.6]], tn: [.9, .1, .1] };

/* ═════════════ الألوان ═════════════ */
const col = c => new THREE.Color(c), cSkin = col('#b07c58'), cShade = col('#80553a'), cRed = col('#b8664e'), cLip = col('#99594a'), cDark = col('#1a0b08'), cRoot = col('#1f1510'), cHair = col('#0f0a07'), cHair2 = col('#241810');
function headColor(c, x, y, z){
  const ax = Math.abs(x), n = Math.sin(x * 3.1 + y * 2.3) * Math.sin(y * 2.9 - z * 1.7) * Math.sin(x * 1.3 + z * 2.2);
  c.copy(cSkin).lerp(cShade, .12 + n * .1).lerp(cRed, .5 * gauss((ax - 3.9) / 1.9, (y + 1.9) / 1.6) + .42 * gauss(x / 1.6, (y + 2.5) / 1.2) * smooth(8, 9.2, z) + .45 * smooth(6.6, 7.4, ax) * gauss((y + .9) / 3));
  if (z > 3) c.lerp(cShade, .45 * gauss((ax - 3) / 2, (y - .3) / 1.3));
  c.lerp(cRoot, .72 * smooth(.75, .05, Math.min(beardSDF(x, y, z), nape(x, y, z))));
  const Y = y - smile(ax); c.lerp(cLip, clamp(.95 * gauss(x / 2.4, (Y - MOUTH) / .78) * smooth(6.4, 7.2, z)));
  if (Math.abs(Y - MOUTH) < 1.1 && ax < 2.8 && z > 3) c.lerp(cDark, smooth(-.15, -.45, skull(x, y, z)));
  if (z > 5 && Math.abs(y - .6) < 1.2) c.lerp(cDark, .82 * smooth(1.26, 1.03, eyeRing(ax, y)));
}
const strandColor = (c, x, y, z) => c.copy(cHair).lerp(cHair2, .4 + .4 * Math.sin(Math.atan2(x, z) * 60 + y * .8));
const handShape = (H, side, q) => sculpt(handSDF(H, side), [-9, -13.5, -3.4], [9, 19, 9], .175 * q, { skip: 2.4, ao: [[.35, .22], [.9, .25], [2, .2]], color: handColor(H, side, cSkin, cShade), keep: (x, y) => y > -6 });

export const SHAPES = {
  robe: q => sculpt(robeSDF, [-29, 3, -25], [29, 149, 25], .95 * q, { uv: cyl(17), ao: AO, aoF: (x, y, z) => Math.min(robeSDF(x, y, z), smax(cutMantle(mantleBody(x, y, z), x, y, z), HEM - y, .5)), keep: (x, y) => y < 40 || y > 108 }),
  mantle: q => sculpt((x, y, z) => smax(cutMantle(mantleAll(x, y, z), x, y, z), HEM - y, .8), [-34, HEM - 2, -28], [34, 150, 28], .8 * q, { ao: AO, keep: (x, y, z) => split(x < 0 ? armR : armL, x, y, z) > -2.5 }),
  armR: q => armShape(armR, q), armL: q => armShape(armL, q),
  handR: q => handShape(RH, 1, q), handL: q => handShape(LH, -1, q),
  head: q => sculpt(headSDF, [-9.4, -18, -10.6], [9.4, 7, 11.2], .155 * q, { skip: 2.6, color: headColor, ao: [[.5, .2], [1.4, .24], [3.2, .22]], aoF: (x, y, z) => Math.min(headSDF(x, y, z), beardSDF(x, y, z) + .5, nape(x, y, z), turbanSDF(x, y, z)) }),
  beard: q => sculpt((x, y, z) => Math.min(beardSDF(x, y, z) + .15, nape(x, y, z) + .12), [-9, -13.5, -11.5], [9, 3, 10.5], .2 * q, { color: strandColor, ao: [[.6, .3], [1.6, .3]] }),
  curl: q => sculpt((x, y, z) => curlSDF(x, y, z) + .1, [-2, -13, -2], [3.2, 4, 2.6], .13 * q, { color: strandColor, ao: [[.3, .35], [.8, .3]] }),
  turban: q => sculpt(turbanSDF, [-12, -3, -13.5], [12, 11.5, 11], .22 * q, { ao: [[.7, .3], [1.8, .32], [3.5, .2]], aoF: (x, y, z) => Math.min(turbanSDF(x, y, z), capSDF(x, y, z)) }),
  cap: q => sculpt(capSDF, [-8.5, 4.5, -11.5], [8.5, 18.5, 8.5], .24 * q, { ao: [[.8, .3], [2, .3]], aoF: (x, y, z) => Math.min(turbanSDF(x, y, z), capSDF(x, y, z)) }),
};
const ORDER = ['head', 'turban', 'armR', 'armL', 'mantle', 'beard', 'robe', 'cap', 'handR', 'handL', 'curl'];

/* ═════════════ الخامات ═════════════ */
function vine(g, w, h){                                 // طراز عباسي: غصن مذهّب على أخضر داكن
  g.fillStyle = '#0c2f24'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#cfa450'; for (const y of [.05, .15, .85, .95]) g.fillRect(0, h * (y - .022), w, h * .044);
  const m = h / 2, A = h * .17, Y = x => m + A * Math.sin(x / w * Math.PI * 6); g.lineWidth = h * .045; g.beginPath(); for (let x = 0; x <= w; x += 2) g.lineTo(x, Y(x)); g.stroke();
  for (let i = 0; i < 12; i++){ const x = (i + .5) * w / 12, s = i % 2 ? 1 : -1, y = Y(x); g.save(); g.translate(x, y - s * h * .02); g.rotate(s * .7); g.beginPath(); g.ellipse(0, s * h * .1, h * .045, h * .11, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 6; i++){ g.beginPath(); g.arc((i + .25) * w / 6 + w / 24, m - (i % 2 ? -1 : 1) * h * .2, h * .035, 0, 7); g.fill(); } speckle(g, w, h, .2, 6);
}
// نقش القباء: نجوم ذهبية متبادلة، وشريط طراز على العضدين
const BROCADE = `vec3 base = vec3(.012, .125, .078), au = vec3(.52, .34, .11); float an = atan(vDP.x, vDP.z), side = 1. - smoothstep(.42, .7, abs(vDN.y)), low = smoothstep(133., 126., vDP.y);
  vec2 g = vec2(an * 3.8197, vDP.y / 5.4); g.x += mod(floor(g.y), 2.) * .5; vec2 f = fract(g) - .5; f.x *= clamp(length(vDP.xz) * 6.2832 / 24. / 5.4, .55, 1.3); float r = length(f), th = atan(f.y, f.x), st = r * (1. + .2 * cos(8. * th));
  float m = (smoothstep(.215, .2, st) - smoothstep(.17, .155, st)) + smoothstep(.085, .07, r * (1. + .3 * cos(4. * th))); diffuseColor.rgb = mix(base, au, clamp(m, 0., 1.) * side * low * .85);
  float tz = step(16.8, abs(vDP.x)) * step(vDP.z, 8.5) * smoothstep(116., 116.3, vDP.y) * smoothstep(121.6, 121.3, vDP.y); float k = fract((vDP.y - 116.) / 5.6), ed = step(k, .14) + step(.86, k), z8 = step(.56, sin((vDP.z + abs(vDP.x)) * 3.4 + sin(vDP.y * 3.2) * 1.3) * .5 + .5) * step(.24, k) * step(k, .76);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.01, .05, .035), au * 1.05, clamp(ed + z8, 0., 1.)), tz); diffuseColor.rgb *= 1. + (dH - .5) * .5;`;
const CAP = `float an = atan(vDP.x, vDP.z + 1.3) * 1.27324, l = abs(fract(an + .5) - .5); float gd = smoothstep(.075, .05, l) + smoothstep(.16, .15, abs(l - .28)) * 0.; diffuseColor.rgb = mix(vec3(.009, .042, .03), vec3(.5, .33, .11), clamp(gd, 0., 1.)) * (1. + (dH - .5) * .6);`;
function cover(g, w, h){                                // جلد الكتاب: إطار مذهّب وشمسة في الوسط
  cloth('#5a1d1a', .16)(g, w, h); g.strokeStyle = g.fillStyle = '#cfa450'; g.lineWidth = w * .012; g.strokeRect(w * .06, h * .045, w * .88, h * .91); g.lineWidth = w * .005; g.strokeRect(w * .09, h * .067, w * .82, h * .866);
  const cx = w / 2, cy = h / 2; g.lineWidth = w * .01; g.beginPath(); for (let i = 0; i <= 64; i++){ const a = i / 64 * Math.PI * 2, r = 1 + .09 * Math.cos(a * 16); g.lineTo(cx + Math.cos(a) * w * .24 * r, cy + Math.sin(a) * h * .23 * r); } g.stroke();
  for (const k of [.17, .1]){ g.beginPath(); for (let i = 0; i < 16; i++){ const a = i * Math.PI / 8, r = i % 2 ? k * .62 : k; g.lineTo(cx + Math.cos(a) * w * r, cy + Math.sin(a) * w * r); } g.closePath(); k > .12 ? g.stroke() : g.fill(); }
  for (const [x, y, a] of [[.09, .067, 0], [.91, .067, 1], [.91, .933, 2], [.09, .933, 3]]){ g.save(); g.translate(x * w, y * h); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .17, 0); g.quadraticCurveTo(w * .05, w * .05, 0, w * .17); g.fill(); g.restore(); }
}

/* ═════════════ التجميع ═════════════ */
export async function buildNuwas(progress = () => {}, { light = false } = {}){
  const G3 = await sculptAll(progress, 'nuwas', SHAPES, ORDER, light ? 1.2 : 1), rest = () => new Promise(r => setTimeout(r, 0));
  const root = new THREE.Group(); root.scale.setScalar(.0097);
  const add = (parent, g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const R = rng(811), env = envTex(), V = (...a) => new THREE.Vector3(...a), std = o => new THREE.MeshStandardMaterial(o), DS = THREE.DoubleSide;
  const weaveT = canvasTex(128, 128, threads(4), { data: true }), poreT = canvasTex(256, 256, pores, { data: true });
  const skin = k => detail(std({ vertexColors: true, roughness: .5, envMap: env, envMapIntensity: .3 }), poreT, .24, .03, .1, k);
  const M = {
    skin: skin(true), face: skin('face'), beard: detail(std({ vertexColors: true, roughness: .85 }), poreT, .5, .1, 1.2), hair: std({ vertexColors: true, roughness: .42, side: DS }),
    shirt: detail(std({ color: '#c9b88f', roughness: .88 }), weaveT, .3, .03, .35), linen: detail(std({ color: '#dccfb2', roughness: .95, vertexColors: true }), weaveT, .46, .026, .3),
    robe: detail(std({ map: canvasTex(256, 256, (g, w, h) => { cloth('#cdbd95', .1)(g, w, h); g.fillStyle = 'rgba(150,112,48,.5)'; for (const x of [.2, .25, .7, .75]) g.fillRect(w * x, 0, w * .014, h); }, { rx: 18 }), roughness: .85, vertexColors: true }), weaveT, .3, .03, .3),
    mantle: detail(std({ color: '#ffffff', roughness: .72, vertexColors: true, side: DS }), weaveT, .26, .035, 0, false, BROCADE),
    cap: detail(std({ color: '#ffffff', roughness: .8, vertexColors: true }), weaveT, .4, .03, 0, false, CAP),
    braid: std({ map: canvasTex(768, 128, vine), roughness: .5, metalness: .25, envMap: env, envMapIntensity: 1.1, side: DS }),
    sash: std({ map: canvasTex(256, 256, (g, w, h) => { cloth('#c08a34', .12)(g, w, h); g.fillStyle = 'rgba(92,34,20,.7)'; for (const y of [.1, .17, .83, .9]) g.fillRect(0, h * y, w, h * .03); }), roughness: .62, side: DS }),
    gold: std({ color: '#c99a45', roughness: .35, metalness: .75, envMap: env, envMapIntensity: 1.8 }), leather: std({ color: '#3f2415', roughness: .5, envMap: env, envMapIntensity: .6 }),
    petal: std({ color: '#f4ecd6', roughness: .6, side: DS, emissive: '#3a3020', emissiveIntensity: .35 }), cup: std({ color: '#e59a1c', roughness: .55, side: DS, emissive: '#5a2c00', emissiveIntensity: .4 }), stem: std({ color: '#4f7a35', roughness: .6, side: DS }),
  };

  /* الجسم والقباء */
  const body = new THREE.Group(); root.add(body); add(body, G3.robe, M.robe); add(body, G3.mantle, M.mantle); await rest();
  const vs = [0, 0, .1, .36, .62, .9, 1], lift = [0, 0, .16, .2, .2, .16, -.05], mz = (x, y) => surfZ(mantleBody, x, y);
  const polar = (a, y, off) => { const s = Math.sin(a), c = Math.cos(a); let lo = 4, hi = 34; while (hi - lo > .01){ const m = (lo + hi) / 2; mantleBody(s * m, y, c * m - 3) < 0 ? lo = m : hi = m; } return [s * (lo + off), y, c * (lo + off) - 3]; };
  for (const s of [-1, 1]) add(body, sheet(50, 6, (i, j) => { const y = lerp(118.2, 140.9, i / 50), x = s * (Math.max(0, vee(y)) + [.02, .02, .25, .85, 1.5, 2.1, 2.35][j]); return [x, y, mz(x, y) + [-1.3, -.2, .16, .2, .2, .16, -.05][j]]; }, { ru: 1.9, vs }), M.braid);     // فتحة الصدر
  add(body, sheet(110, 6, (i, j) => { const y = lerp(HEM + .3, 119.4, i / 110), x = [-1.5, -1.45, -1.1, 0, 1.1, 1.45, 1.5][j]; return [x, y, mz(x, y) + [-.2, .1, .22, .26, .22, .1, -.2][j]]; }, { ru: 6 }), M.braid);
  add(body, sheet(140, 5, (i, j) => polar(i / 140 * Math.PI * 2, HEM + [.1, .25, 1, 2.4, 3.3, 3.45][j], [-.6, .12, .2, .2, .14, -.1][j]), { closed: true, ru: 8 }), M.braid);
  add(body, sheet(90, 6, (i, j) => { const a = lerp(.6, Math.PI * 2 - .6, i / 90); if (j === 0) return ringAt(mantleBody, a, CUT, TILT, -1.1); return creep(mantleBody, ringAt(mantleBody, a, CUT - .4, TILT, 0), [Math.sin(a), 0, Math.cos(a)], [0, 0, .25, .85, 1.45, 2.05, 2.35][j], lift[j]); }, { ru: 4, vs }), M.braid);
  await rest();
  add(body, sheet(72, 4, (i, j) => ringAt((x, y, z) => trunk(x, y, z, 0, 0, 0), i / 72 * Math.PI * 2, [141.5, 142.3, 143.1, 143.7, 143.5][j] - .15, .28, [.14, .22, .22, .05, -.7][j]), { closed: true, ru: 6 }), M.braid);
  // حزام حرير معقود حول الخصر
  add(body, sheet(150, 24, (i, j) => { const a = i / 150 * Math.PI * 2, v = j / 24, b = Math.sin(v * Math.PI); return polar(a, lerp(95.4, 103.8, v) + .25 * Math.sin(a * 2), .1 + .95 * Math.pow(b, .4) + .15 * Math.sin(v * 24 + a * 7 + Math.sin(a * 3) * 2) * b); }, { closed: true, ru: 10 }), M.sash);
  const kx = 3.2, kz = mz(kx, 99.6) + .7; add(body, sheet(30, 20, (i, j) => { const u = i / 15 - 1, v = j / 10 - 1, e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 3))) * Math.sqrt(Math.max(0, 1 - v ** 4)); return [kx + u * 1.9 * (1 - .18 * v * v), 99.6 + v * 2.6 + u * .4, kz + 1.35 * e + .14 * Math.sin(u * 9 + v * 2.5) * e]; }), M.sash);
  for (const [x0, len, w, sw] of [[2.5, 30, 2, -.03], [4.5, 24, 1.8, .06]]) add(body, sheet(12, 40, (i, j) => { const v = j / 40, u = i / 6 - 1, y = 98.8 - v * len, x = x0 + v * len * sw + u * w * (.55 + .5 * v); return [x, y, mz(x, y) + .8 + Math.sin(u * 5 + v * 2) * .28 * (1 - v * .3) + (1 - v) * .7]; }, { rv: 3 }), M.sash);
  for (const s of [-1, 1]) add(body, geometry(sculpt((x, y, z) => { let d = ellipsoid(x, y, z, 0, 3, 0, 4.6, 4.2, 9); d = smin(d, capsule(x, y, z, 0, 2, 5, 0, 2.6, 10, 2.9, 1.5), 3); return smax(d, .1 - y, .4); }, [-6, -1, -10], [6, 9, 15], .7)), M.leather).position.set(s * 8.2, 0, 13.5);
  await rest();

  /* الذراعان */
  const kit = { add, root, body, mantle: M.mantle, braid: M.braid, shirt: M.shirt, skin: M.skin, cuff: 3 };
  const right = rigArm(kit, armR, G3.armR, G3.handR, h => {       // نرجسة بين الإبهام والسبابة
    const s = new THREE.Group(); s.position.set(...PINCH); s.quaternion.copy(armR.quat).invert(); h.add(s);
    const C = new THREE.CatmullRomCurve3([V(-.5, -9, -.6), V(-.1, -4, -.1), V(0, 0, 0), V(.3, 6, .1), V(.5, 11.5, .3), V(.45, 13.6, 1), V(.35, 13.9, 1.9)]); add(s, new THREE.TubeGeometry(C, 60, .2, 10), M.stem);
    for (const [b, t, lean] of [[-7, 9, -.26], [-8, 6.5, .3]]) add(s, sheet(4, 24, (i, j) => { const v = j / 24, u = i / 2 - 1, w = .48 * Math.sqrt(Math.sin(Math.PI * Math.min(.98, v * .93 + .05))); return [lean * (v * v * 13) + u * w, lerp(b, t, v) - v * v * 1.2, -.3 + .16 * u * u + v * v * 1.6]; }), M.stem);
    const bloom = (p, k, rx, ry) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(rx, ry, 0); g.scale.setScalar(k); s.add(g);
      for (let n = 0; n < 6; n++){ const o = add(g, sheet(10, 14, (i, j) => { const v = j / 14, u = i / 5 - 1, w = 1.28 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(.995, v * .97 + .02), .72)), .75); return [u * w, .35 + v * 3.3, .45 * v - .75 * v * v + .22 * u * u * w + .06 * Math.sin(v * 9 + u * 4)]; }), M.petal); o.rotation.z = n * Math.PI / 3; o.position.z = n % 2 ? .12 : 0; }
      add(g, sheet(48, 10, (i, j) => { const a = i / 48 * Math.PI * 2, v = j / 10, r = lerp(.42, 1.05, Math.pow(v, .7)) + .1 * v ** 4 * Math.sin(a * 12); return [Math.cos(a) * r, Math.sin(a) * r, v * 1.35]; }, { closed: true }), M.cup); add(g, new THREE.SphereGeometry(.42, 14, 10), M.cup).position.z = .1;
      for (let n = 0; n < 5; n++){ const a = n * 1.257, o = add(g, new THREE.CapsuleGeometry(.07, .7, 3, 6).rotateX(Math.PI / 2), M.cup, false); o.position.set(Math.cos(a) * .24, Math.sin(a) * .24, .75); }
      add(g, new THREE.CylinderGeometry(.2, .3, 1.3, 12).rotateX(Math.PI / 2), M.stem).position.z = -.6; };
    bloom([.35, 13.9, 2.6], 1.12, -.18, .3);
    const C2 = new THREE.CatmullRomCurve3([V(.32, 7.5, .1), V(1.7, 10, .4), V(2.9, 11, 1.1), V(3.1, 11, 1.9)]); add(s, new THREE.TubeGeometry(C2, 30, .15, 8), M.stem); bloom([3.15, 11, 2.4], .72, .1, .55);
  });
  const left = rigArm(kit, armL, G3.armL, G3.handL, h => {        // كتاب على راحة يده
    h.rotation.x = -.2; const b = new THREE.Group(); b.position.set(.4, 7.9, 3.35); b.rotation.set(-.1, 0, .06); h.add(b);
    const cov = canvasTex(384, 544, cover), face = std({ map: cov, roughness: .55, envMap: env, envMapIntensity: .45 }), plain = std({ color: '#5a1d1a', roughness: .6 });
    const edge = std({ map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#d9c79c'; g.fillRect(0, 0, w, h); const Q = rng(4); for (let y = 0; y < h; y += 2){ g.fillStyle = `rgba(90,60,25,${.1 + Q() * .3})`; g.fillRect(0, y, w, 1); } }), roughness: .95 });
    for (const s of [-1, 1]) add(b, new THREE.BoxGeometry(12, 17, .32), [plain, plain, plain, plain, face, face]).position.z = s * 1.44;
    add(b, new THREE.BoxGeometry(11.3, 16.3, 2.6), edge).position.x = .15; const sp = add(b, new THREE.CylinderGeometry(1.6, 1.6, 17, 24, 1, false, Math.PI, Math.PI), plain); sp.scale.x = .42; sp.position.x = -5.9;
    for (const y of [-5.5, 0, 5.5]) { const r = add(b, new THREE.TorusGeometry(1.62, .1, 8, 24, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), M.gold); r.scale.x = .42; r.position.set(-5.95, y, 0); }
  });
  await rest();

  /* الرأس */
  const head = new THREE.Group(); head.position.set(...HEAD); root.add(head);
  const morph = [add(head, addMorphs(G3.head, MORPHS2), M.face), add(head, addMorphs(G3.beard, MORPHS2), M.beard)]; await rest();
  const cA = col('#100a07'), cB = col('#513826'), pick = () => cA.clone().lerp(cB, R() * R() * 1.15), noise = k => V(R() - .5, R() - .5, R() - .5).multiplyScalar(k);
  const from = (g, n, fn) => { const P = g.attributes.position, N = g.attributes.normal, out = []; for (let i = 0; i < n; i++){ const v = Math.floor(R() * P.count), r = fn(V().fromBufferAttribute(P, v), V().fromBufferAttribute(N, v)); if (r){ r.n = r.n.clone().add(noise(1.1)).normalize(); out.push(r); } } return out; };
  const k = light ? .5 : 1, brows = [];
  for (let i = 0; i < 950; i++){                        // حاجبان مقوّسان
    const s = i % 2 ? 1 : -1, u = R(), x = lerp(1.15, 5.2, u), y = 2.45 + Math.sin(u * 2.5) * .88 - u * .42 + (R() - .5) * lerp(.72, .24, u), z = surfZ(skull, x, y); if (z < 2) continue;
    brows.push({ p: V(s * x, y, z - .05), n: V(s * u * .5, .2, .85), d: V(s, .75 - u * 1.15, .12 - u * .45), len: .36 + R() * .32, w: .021, tw: R(), c: cA });
  }
  const face = from(G3.beard, 9500 * k, (p, n) => {
    const nap = p.z < 0 && p.y > -10; if (n.y > .75 || (!nap && n.z < -.35 && p.y > -10)) return; const mus = !nap && p.y > -6.4 && p.z > 6, side = !nap && !mus && p.y > -6, d = mus ? V(Math.sign(p.x) * .9, -.35, 0) : nap ? V(p.x * .02, -1, -.05) : V(p.x * -.04, -1, .14);
    d.addScaledVector(n, mus ? .26 : nap ? .2 : .36).add(noise(.4)); return { p: p.addScaledVector(n, -.05), n, d, len: mus ? .42 + R() * .35 : side ? .25 + R() * .3 : nap ? .8 + R() * .8 : .4 + R() * .6, w: .017 + R() * .022, tw: R(), c: pick() };
  });
  const strands = add(head, addMorphs(hair([...brows, ...face], -.7), MORPHS2), M.hair, false); morph.push(strands); await rest();
  const curls = [1, -1].map(s => {                      // خصلتاه اللتان لُقّب بهما
    const g = new THREE.Group(); g.position.set(s * CURL[0], CURL[1], CURL[2]); head.add(g); const m = add(g, G3.curl, M.beard); m.scale.x = s;
    const h = add(g, hair(from(G3.curl, 1500 * k, (p, n) => { if (p.y > 2) return; const [ax, az] = curlAxis(p.y), a = Math.atan2(p.z - az, p.x - ax); const d = V(-Math.sin(a) * .8, -1, Math.cos(a) * .8).addScaledVector(n, .1).add(noise(.15)); return { p: p.addScaledVector(n, R() * .12), n, d, len: Math.max(.2, Math.min(.7 + R() * .9, p.y + 12.6)), w: .02 + R() * .025, tw: R(), c: pick() }; }), -.1), M.hair, false); h.scale.x = s; return { g, m, h, s };
  });
  add(head, G3.turban, M.linen); add(head, G3.cap, M.cap); add(head, new THREE.SphereGeometry(.62, 20, 14), M.gold).position.set(0, 17.35, -2.45);
  const eyes = makeEyes({ add, R, env, poreT, hairM: M.hair, lidColor: '#946245' }, head, cA); progress(1);

  const lite = () => strands.geometry.setDrawRange(0, 24 * (brows.length + Math.min(face.length, 4200)));
  const move = animate({ root, body, head, morph, eyes, right, left, R, ph: 71 });
  function update(t, dt, voice, viewer, calm){
    move(t, dt, voice, viewer, calm); const m = calm ? .2 : 1, a = voice.talking ? 1 : .55;
    curls.forEach(({ g, s }, i) => g.rotation.set(m * a * Math.sin(t * 1.9 + i * 1.3) * .05 - head.rotation.x * .5, 0, s * (.015 + m * a * (Math.sin(t * 1.55 + i * 2) * .5 + .5) * .055)));        // تنوسان
  }
  return { root, update, lite, parts: { body, head, right, left, mantleBody, robeSDF, cut: (x, y, z) => cutMantle(mantleBody(x, y, z), x, y, z), hang: { strands, curl1: curls[0].m, curl2: curls[1].m, curlHair: curls[0].h } } };
}
