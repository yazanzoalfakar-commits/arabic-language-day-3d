// البهو: أحد عشر بابًا ومحراب سلسبيل، ينفتح كل باب منها حين تقترب فترى المكان الذي وراءه، وفي الوسط ضاد ذهبية يدور حولها فلك من الحروف، فوق بركة موجها محسوب بمعادلة الموج
import * as THREE from 'three';
import { model, grab, V, glows, dust, sky, small, texture, time, TAU, clamp, lerp } from '../kit.js';
import { createSun } from '../sun.js';

const N = 12, STEP = TAU / N, R = 12, NY = R + .95, HY = NY + .085, DW = 2.3, WALK = 11.25, POOL = 2.37, WY = .085, SAD = 3.55;
// الترتيب من باب الدخول يمينًا. i: رقم القوس. ‏sub تُقرأ في صفحة الاسم فقط، فالاسم محفور فوق الباب
export const DOORS = [
  { i: 0, to: 'gate', title: 'باب الضاد', tint: '#8fa8ff' }, { i: 1, to: 'artifacts', title: 'آثار اللغة', tint: '#ffb673' }, { i: 2, to: 'scholars', title: 'علماء اللغة', tint: '#ffc87a' }, { i: 3, to: 'poets', title: 'الشعراء', tint: '#8fe0a0' }, { i: 4, to: 'scripts', title: 'الخط العربي', tint: '#fff0d8' }, { i: 5, to: 'cinema', title: 'سينما الضاد', tint: '#ff7a5a' },
  { i: 6, to: 'court', title: 'ساحة الشعراء', tint: '#ff9a50' }, { i: 8, to: 'eras', title: 'عبر العصور', tint: '#a8a0ff' }, { i: 9, to: 'achievements', title: 'الإنجازات', tint: '#6fe0e0' }, { i: 10, to: 'games', title: 'مجلس الألعاب', tint: '#ff9a78' }, { i: 11, to: 'thanks', title: 'شكر وتقدير', tint: '#d8a8ff' } ];
const NICHE = 7;                                                   // محراب السلسبيل: لا باب وراءه
// القوس رقم i يدور -i*STEP حول المحور، كما في بلندر
const at = (i, r) => ({ x: Math.sin(i * STEP) * r, z: -Math.cos(i * STEP) * r, yaw: -i * STEP });

/* ───── دمج الأشكال: نداء رسم واحد لاثني عشر بابًا، وواحد لأربعة وعشرين مصراعًا ───── */
export function merge(list){                                              // [شكل، مصفوفة، صفة لكل نقطة]
  let n = 0, k = 0; for (const [g] of list){ n += g.attributes.position.count; k += g.index.count; }
  const P = new Float32Array(n * 3), U = new Float32Array(n * 2), A = new Float32Array(n * 4), I = new Uint32Array(k), v = new THREE.Vector3(); let a = 0, b = 0;
  for (const [g, m, x] of list){ const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(P, (a + i) * 3); U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); if (x) A.set(x, (a + i) * 4); } const q = g.index.array; for (let i = 0; i < q.length; i++) I[b + i] = q[i] + a; a += p.count; b += q.length; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('hg', new THREE.BufferAttribute(A, 4)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
// المصراع يدور حول مفصلته في كرت الشاشة. hg: موضع المفصلة، وجهتها، ورقم الباب
const swing = (mat, open) => { const m = mat.clone(); m.onBeforeCompile = s => { s.uniforms.op = open; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 hg; uniform float op[12]; vec2 rt(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }').replace('#include <begin_vertex>', `vec3 transformed = position; int di = int(hg.z + .5); transformed.xz = rt(transformed.xz, -hg.y * op[di] * 1.52); transformed.x += hg.x; transformed.z -= ${HY.toFixed(3)}; transformed.xz = rt(transformed.xz, -hg.z * ${STEP.toFixed(6)});`); }; m.customProgramCacheKey = () => 'leaf'; return m; };

/* ───── خامة القاعة: الصورة المخبوزة تحمل النور، والنقش وعرق الخشب والرخام ولمعة المعدن تُرسم هنا حية ─────
   uv1: إحداثيات السطح بالمتر، وuv2.x: رقم الخامة في lobby-mats.json. فالحدّة لا تتعلق بمقاس الصورة، واللمعة تتحرك مع العين */
const CAP = 14.2, LAMP = (R - 1.15) / Math.cos(STEP / 2);
// أين يصيب الشعاع المنعكس جدار البهو؟ بدونها تبدو الأبواب على الذهب كأنها في آخر الدنيا ولا تتحرك مع الزائر
const ROOM = `uniform samplerCube env; uniform float eh, el, on;
  vec3 reach(vec3 p, vec3 r){ vec3 q = p - vec3(0., 4., 0.); float b = dot(q, r), c = dot(q, q) - ${(CAP * CAP).toFixed(2)}; return p + r * (-b + sqrt(max(b * b - c, 0.))); }
  vec3 seen(vec3 h, float lod){ vec3 l = h - vec3(0., eh, 0.); return textureLod(env, vec3(-l.x, l.yz), lod + el).rgb * on; }
  float lamps(vec3 h, float k){ float a = mod(atan(h.x, -h.z), ${STEP.toFixed(6)}) - ${(STEP / 2).toFixed(6)}; vec2 d = vec2(a * ${LAMP.toFixed(2)}, h.y - 4.62); return exp(-dot(d, d) * k) * on; }
  vec3 soft(vec3 c){ float m = max(c.r, max(c.g, c.b)), k = m < .62 ? m : .62 + .38 * (1. - exp(-(m - .62) / .38)); return mix(c * k / max(m, 1e-4), vec3(k), .28 * smoothstep(1., 3., m)); }      // ما زاد نوره يلين ولا يحترق
  vec3 enc(vec3 c){ return on > .5 ? pow(soft(max(c, 0.)), vec3(.4545)) : c; }`;
const DET1 = { plaster: 2, brush: 3 }, DET2 = { wood: 0, velvet: 1, paper: 2, marble: 3 }, hot = i => [0, 1, 2, 3].map(k => +(k === i));
function matTable(M){                                                       // ستة صفوف لكل خامة، تُقرأ في رأس الشيدر
  const n = M.length, D = new Float32Array(n * 6 * 4), put = (r, i, v) => D.set(v, (r * n + i) * 4);
  M.forEach((m, i) => { const p = m.pat > 0, d1 = m.det in DET1; put(0, i, [...m.a, +p]); put(1, i, [...m.b, m.metal]); put(2, i, p ? hot(m.pat - 1) : d1 ? hot(DET1[m.det]) : [0, 0, 0, 0]); put(3, i, p || d1 ? hot(p ? 2 : -1) : hot(DET2[m.det])); put(4, i, [p ? m.scale : m.ds, m.ds, p || !d1 ? 0 : m.dk, d1 && !p ? 0 : m.dk]); put(5, i, [m.gloss, m.lod, m.det === 'velvet' && m.dk > .6 ? 1 : 0, 0]); });
  const t = new THREE.DataTexture(D, n, 6, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
async function tiles(lite){                                                     // ثماني قطع رمادية في صورة واحدة، تُفرَّق على قنوات صورتين تتكرران
  const im = await createImageBitmap(new Blob([await grab('assets/lobby-tiles.webp' + V)]), { colorSpaceConversion: 'none' }), S = 1024, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close?.();
  return [0, 1].map(k => { const o = new Uint8Array(S * S * 4); for (let j = 0; j < 4; j++){ const d = g.getImageData(j * S, k * S, S, S).data; for (let i = 0; i < S * S; i++) o[i * 4 + j] = d[i * 4]; } const t = new THREE.DataTexture(o, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = lite ? 2 : 8; t.needsUpdate = true; return t; });
}
function stone(map, U, open, round){                                               // open: المصاريع تدور في كرت الشاشة كما كانت
  return new THREE.ShaderMaterial({ defines: open ? { SWING: 1 } : round ? { ROUND: 1 } : {}, uniforms: { map: { value: map }, ...U, ...(open ? { op: open } : {}) },
    vertexShader: `attribute vec2 uv1, uv2; uniform sampler2D table; varying vec2 u, q; varying vec3 w, n; varying vec4 ta, tb, m1, m2, k, g;
      #ifdef SWING
        attribute vec4 hg; uniform float op[12]; vec2 rt(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }
      #endif
      void main(){ u = uv; q = vec2(uv1.x, 1. - uv1.y); int i = int(uv2.x + .5); ta = texelFetch(table, ivec2(i, 0), 0); tb = texelFetch(table, ivec2(i, 1), 0); m1 = texelFetch(table, ivec2(i, 2), 0); m2 = texelFetch(table, ivec2(i, 3), 0); k = texelFetch(table, ivec2(i, 4), 0); g = texelFetch(table, ivec2(i, 5), 0);
        #ifdef ROUND
          if (tb.w > .5) q = q.yx;                                             // خطوط الصقل تلتف مع الحلقة
        #endif
        vec4 p = vec4(position, 1.); vec3 m = normal;
        #ifdef SWING
          if (hg.w > .5){ int d = int(hg.z + .5); float a = -hg.y * op[d] * 1.52; p.xz = rt(p.xz, a); m.xz = rt(m.xz, a); p.x += hg.x; p.z -= ${HY.toFixed(3)}; a = -hg.z * ${STEP.toFixed(6)}; p.xz = rt(p.xz, a); m.xz = rt(m.xz, a); }
        #endif
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; m = mat3(instanceMatrix) * m;
        #endif
        p = modelMatrix * p; w = p.xyz; n = mat3(modelMatrix) * m; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform sampler2D map, T1, T2; varying vec2 u, q; varying vec3 w, n; varying vec4 ta, tb, m1, m2, k, g; ${ROOM}
      void main(){ vec3 B = texture2D(map, u).rgb; vec3 N = normalize(n), E = cameraPosition - w; float far = length(E); E /= far; if (dot(N, E) < 0.) N = -N;
        float near = smoothstep(13., 9., far), pat = ta.w, p = .5, d = .5, shine = max(tb.w, step(.15, g.x));
        // رقم الخامة ثابت على المثلث كله، فلا تُقرأ إلا الصور التي تحتاجها
        if (pat + k.z * near > 0.) p = dot(texture2D(T1, q * k.x), m1); if (k.w * near > 0.) d = mix(.5, dot(texture2D(T2, q * k.y), m2), near);
        p = mix(.45, p, mix(1., smoothstep(.03, .16, abs(dot(N, E))), pat)); vec3 c = B * mix(vec3(1. + k.z * near * (p - .5) * 2.), mix(ta.rgb, tb.rgb, .07 + .84 * p), pat) * (1. + k.w * (d - .5) * 2.);
        
        // بروز النقش والعرق: ارتفاعه من الصورة نفسها، يخفت مع البعد فلا يومض
        float h = p * (pat * .0035 + k.z * .0012) + d * k.w * .0011, hx = dFdx(h), hy = dFdy(h), fade = smoothstep(7., 1.2, far) * mix(1., .10, tb.w); vec3 dx = dFdx(w), dy = dFdy(w), M = N;
        if (fade > 0.){ vec3 rx = cross(dy, N), ry = cross(N, dx); float det = dot(dx, rx); M = normalize(abs(det) * N - sign(det) * (hx * rx + hy * ry) * fade); c *= clamp(1. + dot(M - N, normalize(vec3(-w.x * .05, 1., -w.z * .05))) * 1.1, .55, 1.5); }
        float ne = max(dot(M, E), 0.), f = pow(1. - ne, 5.), lum = dot(B, vec3(.3, .5, .2)), occ = smoothstep(.0, .14, lum) * (.45 + .55 * smoothstep(.0, .42, lum)); vec3 rr = reflect(-E, M), env3 = vec3(lum * .6); float gl = 0., ls = log2(max(length(fwidth(rr)) * 300., 1.));
        if (shine > 0.){ vec3 hit = tb.w > 0. ? reach(w, rr) : w + rr * 13.; float ql = max(g.y + tb.w * (1.55 + (d + p - .5) * .35), min(ls, 6.)) + smoothstep(8., 20., far) * tb.w * 1.2; env3 = seen(hit, ql); env3 = mix(env3, vec3(dot(env3, vec3(.35, .5, .15))), .72 * tb.w);      // زرقة القبة على الذهب تصير خضرة، فيأخذ الذهب نورها دون لونها
          if (ls < 5.5 && abs(hit.y - 4.62) < 3.2) gl = lamps(hit, 2.6 / (1. + ql)) * smoothstep(5.5, 3., ls); }
        vec3 tn = mix(ta.rgb, sqrt(ta.rgb), .12), me = c * .36 + pow(env3, vec3(1.35)) * mix(tn * sqrt(tn), vec3(1.), f * .5) * 1.18 * occ + tn * vec3(1., .84, .60) * gl * .9 * occ;
        vec3 di = c * .90 * (1. + g.z * .55 * pow(1. - ne, 2.2)) + g.x * occ * (env3 * (.055 + .80 * f) + vec3(1., .74, .42) * gl * .20);
        gl_FragColor = vec4(enc(mix(mix(c, di, on), mix(c, me, on), tb.w)), 1.); }` });
}
// القبة: دافئة عند الإفريز، وتغمق كلما ارتفعت. ونجومها لا تخفت معها
function vault(map){ return new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, vertexShader: 'varying vec2 u; varying float y; void main(){ u = uv; y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; varying float y; uniform sampler2D map; void main(){ vec3 c = texture2D(map, u).rgb; float s = smoothstep(.10, .45, c.g), k = smoothstep(9.2, 14.6, y); c *= mix(mix(vec3(1.12, 1.02, .98), vec3(.42, .50, .74), k), vec3(1.), s); gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }` }); }
// يدمج أبوابًا متجاورة مع مصاريعها في نداء رسم واحد، ومعها الاتجاهات والإحداثيات الثلاث
function weld(list){
  let n = 0, k = 0; for (const [g] of list){ n += g.attributes.position.count; k += g.index.count; }
  const P = new Float32Array(n * 3), M = new Float32Array(n * 3), U = [0, 1, 2].map(() => new Float32Array(n * 2)), A = new Float32Array(n * 4), I = new Uint32Array(k), v = new THREE.Vector3(), B = new THREE.Box3(); let a = 0, b = 0;
  for (const [g, m, x] of list){ const p = g.attributes.position, q = g.attributes.normal, T = [g.attributes.uv, g.attributes.uv1, g.attributes.uv2]; for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(P, (a + i) * 3); if (!x) B.expandByPoint(v); v.fromBufferAttribute(q, i); if (m) v.transformDirection(m); v.toArray(M, (a + i) * 3); T.forEach((t, j) => { U[j][(a + i) * 2] = t.getX(i); U[j][(a + i) * 2 + 1] = t.getY(i); }); if (x) A.set(x, (a + i) * 4); } const q2 = g.index.array; for (let i = 0; i < q2.length; i++) I[b + i] = q2[i] + a; a += p.count; b += q2.length; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(M, 3)); ['uv', 'uv1', 'uv2'].forEach((s, j) => o.setAttribute(s, new THREE.BufferAttribute(U[j], 2))); o.setAttribute('hg', new THREE.BufferAttribute(A, 4)); o.setIndex(new THREE.BufferAttribute(I, 1)); o.boundingSphere = B.expandByScalar(1.4).getBoundingSphere(new THREE.Sphere()); return o;
}

/* ───── وراء الباب: ممر من رخام أرضه تعكس المكان، ثم المكان نفسه تتحرك صورته مع عين الزائر ───── */
// نقطة في إحداثيات الباب وعينٌ فيها: أين يقع الشعاع على صورة المكان؟
const VIEW = `uniform sampler2D map; vec3 place(vec3 q, vec3 r, float i, float lod){ float k = (${(NY + 1.4 + 4.5).toFixed(2)} + q.z) / max(-r.z, .05); vec2 p = q.xy + r.xy * k, u = clamp(vec2(p.x / 8.4 + .5, (p.y - 1.9) / 8.4 + .5), .006, .994); float n = floor(i + .5); return textureLod(map, (vec2(mod(n, 4.), 2. - floor(n / 4. + .001)) + u) / vec2(4., 3.), lod).rgb; }`;
const LOCAL = `vec3 w = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; float a = d * ${STEP.toFixed(6)}; e = vec3(w.x * cos(a) + w.z * sin(a), w.y, -w.x * sin(a) + w.z * cos(a));`;
function tunnels(map, open, T2){
  const P = [], L = [], D = [], C = [], F = [], I = [], c = new THREE.Color(), a = 1.26, h = 3.62, z0 = -(NY + .1), z1 = -(NY + 1.42), v = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const d of DOORS){ M.makeRotationY(-d.i * STEP); c.set(d.tint); const q = (pts, f) => { const b = P.length / 3; for (const p of pts){ v.set(...p); L.push(v.x, v.y, v.z); v.applyMatrix4(M); P.push(v.x, v.y, v.z); D.push(d.i); C.push(c.r, c.g, c.b); F.push(f); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    q([[-a, 0, z0], [-a, h, z0], [-a, h, z1], [-a, 0, z1]], 1); q([[a, 0, z0], [a, h, z0], [a, h, z1], [a, 0, z1]], 1); q([[-a, h, z0], [a, h, z0], [a, h, z1], [-a, h, z1]], 2); q([[-a, .004, z0 + .16], [a, .004, z0 + .16], [a, .004, z1], [-a, .004, z1]], 0); }
  const g = new THREE.BufferGeometry(); for (const [k, x, n] of [['position', P, 3], ['l', L, 3], ['d', D, 1], ['k', C, 3], ['f', F, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(x, n)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, op: open, T2: { value: T2 } }, vertexShader: `attribute vec3 l, k; attribute float d, f; varying vec3 q, e, c; varying float i, o, s; uniform float op[12]; void main(){ q = l; c = k; i = d; s = f; o = op[int(d + .5)]; ${LOCAL} gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 q, e, c; varying float i, o, s; uniform sampler2D T2; ${VIEW} void main(){ vec3 r = normalize(q - e); float z = (-q.z - ${(NY + .1).toFixed(2)}) / 1.32, m; vec3 col, gl = place(vec3(0., 1.7, q.z), vec3(0., 0., -1.), i, 6.);
      if (s < .5){ vec3 b = vec3(r.x, -r.y, r.z); m = texture2D(T2, q.xz * .42 + i * .37).a; vec3 st = mix(vec3(.10, .085, .075), vec3(.46, .41, .35), m); col = st * (c * .35 + gl * 1.1) * (.30 + .9 * z) + place(q, b, i, 2.6) * (.16 + .55 * pow(1. - max(b.y, 0.), 3.)); col *= .55 + .45 * smoothstep(0., .22, z); }
      else { vec2 t = s < 1.5 ? q.zy : q.xz; m = texture2D(T2, t * .5 + i * .23).a; vec3 st = mix(vec3(.20, .17, .15), vec3(.62, .56, .48), m); float hh = s < 1.5 ? smoothstep(0., .5, q.y) * (1. - .55 * smoothstep(2., 3.6, q.y)) : .5; col = st * (gl * 1.25 + c * .16) * (.10 + 1.05 * z * z) * (.35 + .65 * hh); if (s < 1.5) col = mix(col, vec3(.75, .48, .16) * (gl + .05) * (.25 + 1.2 * z), smoothstep(.012, .006, abs(q.y - .34)) + smoothstep(.012, .006, abs(q.y - 2.62))); }
      gl_FragColor = vec4(pow(col * (.25 + .75 * smoothstep(0., .5, o)), vec3(.4545)), 1.); }` })); m.name = 'ممرات'; return m;
}
function windows(map, open){
  const P = [], L = [], D = [], I = [], C = [], a = 1.26, h = 3.62, z = -(NY + 1.4), v = new THREE.Vector3(), M = new THREE.Matrix4(), c = new THREE.Color();
  for (const d of DOORS){ M.makeRotationY(-d.i * STEP); const b = P.length / 3; c.set(d.tint).convertLinearToSRGB(); for (const [x, y] of [[-a, 0], [a, 0], [a, h], [-a, h]]){ v.set(x, y, z).applyMatrix4(M); P.push(v.x, v.y, v.z); L.push(x, y, z); D.push(d.i); C.push(c.r, c.g, c.b); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('l', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('k', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, op: open }, vertexShader: `attribute vec3 l, k; attribute float d; varying vec3 q, e, c; varying float i, o; uniform float op[12]; void main(){ q = l; c = k; i = d; o = op[int(d + .5)]; ${LOCAL} gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // الصورة على مستوى أبعد من الباب بأربعة أمتار ونصف: يمتد شعاع العين إليه، فيظهر عمق حقيقي
    fragmentShader: `varying vec3 q, e, c; varying float i, o; ${VIEW} void main(){ vec3 s = place(q, q - e, i, 0.); float v = smoothstep(1.27, 1.02, abs(q.x)) * smoothstep(3.66, 3.1, q.y); gl_FragColor = vec4(pow(s * 1.10 * (.45 + .55 * v), vec3(.4545)) * (.35 + .65 * smoothstep(0., .5, o)), 1.); }` })); m.name = 'ما وراء الأبواب'; return m;
}

/* ───── الأرض: رخام مصقول يعكس البهو من صورته المكعبة. ما قرب من الأرض ينعكس واضحًا، ويخفت ويتموّه ما ارتفع ─────
   اللون مضروب مسبقًا في الشفافية: تحته سواد، وصورة الضاد وحدها. فلا تُرسم القاعة مرتين */
function floor(light, girih, U){
  girih.wrapS = girih.wrapT = THREE.RepeatWrapping; const g = new THREE.RingGeometry(2.6, R + 1, 96, 1).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { lm: { value: light }, gi: { value: girih }, ...U }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D lm, gi, T2; ${ROOM} float ln(float d, float s){ float a = fwidth(d); return smoothstep(s + a, s - a, abs(d)); }
      void main(){ vec2 p = w.xz; float r = length(p), a = atan(p.x, -p.y); vec3 L = pow(texture2D(lm, vec2(p.x / 26.4 + .5, .5 + p.y / 26.4)).rgb, vec3(.4545)); L = L * L * 1.75 + L * .5; L = mix(L, vec3(dot(L, vec3(.36, .44, .20))) * vec3(1.03, 1., .95), .66) * .94; vec3 e = normalize(cameraPosition - w);
        // طبقتان من العروق: واحدة على السطح، وأخرى أعمق تنزاح مع العين، فيبدو للرخام عمق
        vec2 dp = e.xz / max(e.y, .25) * .035; float va = texture2D(T2, p * .155).a, vb = texture2D(T2, mat2(.8, .6, -.6, .8) * (p - dp) * .33 + .31).a, v = va * .62 + vb * .38, deep = smoothstep(.60, .10, v) * .72, cloud = smoothstep(.35, .85, vb);
        vec3 dark = mix(vec3(.060, .095, .205), vec3(.125, .180, .335), cloud) + deep * vec3(.42, .37, .29), ivory = mix(vec3(.74, .675, .60), vec3(.875, .82, .745), cloud) - deep * vec3(.28, .30, .31), gold = vec3(.86, .62, .27), c = dark;
        // نجمة كبيرة من اثني عشر رأسًا حول البركة، رؤوسها تشير إلى الأبواب
        float s = ${(TAU / 12).toFixed(6)}, q = abs(mod(a + s * .5, s) - s * .5), x = r * cos(q), y = r * sin(q); float st = x * .42 + y * 1.0 - 3.55, s2 = x * .30 + y * .95 - 3.02; float in1 = smoothstep(.02, -.02, st), in2 = smoothstep(.02, -.02, s2);
        vec2 gu = p / 2.6; float au = 0.; bool ring = r > 10.38 && r < 11.12; vec2 zu = vec2(a * 10.75, r) / 1.5, gx = dFdx(p), gy = dFdy(p); float gz = ring ? textureLod(gi, zu, log2(max(max(length(gx), length(gy)) / 1.5 * 1024. * .6, 1.))).r : textureGrad(gi, gu, gx / 2.6, gy / 2.6).r; c = mix(c, mix(ivory, dark * 1.2, smoothstep(.35, .65, gz)), in2 * step(r, 10.3)); c = mix(c, ivory, in1 * step(r, 8.6)); au = max(ln(st, .03) * step(r, 8.6), ln(s2, .035) * step(r, 10.3));
        float ray = ln(y, .022) * step(7.0, r) * step(r, 10.3); au = max(au, max(ray, max(ln(r - 10.35, .035), max(ln(r - 11.15, .035), ln(r - 2.95, .03))))); if (ring) c = mix(vec3(.06, .22, .38), ivory, smoothstep(.35, .65, gz)); c = mix(c, gold, au);
        vec3 N = normalize(vec3((va - .5) * .006, 1., (vb - .5) * .006)), hit = reach(w, reflect(-e, N)); float t = length(hit - w), k = pow(1. - max(e.y, 0.), 3.2), F = (.10 + .86 * k) * mix(1., .55, smoothstep(6., 19., t)); vec3 E = seen(hit, clamp(t * .13 - .75, 0., 2.8)); float gl = lamps(vec3(hit.x, 4.62 + (hit.y - 4.62) * .55, hit.z), .9);
        vec3 base = pow(max(c * L, 0.), vec3(2.2)), col = mix(base * (1. - F * .8) + E * F * 1.25, base * .55 + E * vec3(1., .74, .36) * (.45 + F), au) + vec3(1., .78, .52) * gl * (.05 + F * .45); gl_FragColor = vec4(enc(col), on > .5 ? 1. - clamp(F * 1.15 + .05, 0., .8) : 1.); }` })); m.renderOrder = 1; m.name = 'أرض'; return m;
}

/* ───── معدن ذهبي يعكس البهو المصوَّر حوله، لا صورة جاهزة ───── */
export const METAL = `vec3 lin(vec3 c){ return pow(max(c, 0.), vec3(.4545)); }`;
export function gold(env, { tint = '#ffcf7a', rough = 2, glow = .16, mirror = false } = {}){
  return new THREE.ShaderMaterial({ side: mirror ? THREE.DoubleSide : THREE.FrontSide, uniforms: { env: { value: env }, c: { value: new THREE.Color(tint) }, b: { value: rough }, gl: { value: glow }, t: time }, vertexShader: `varying vec3 w, n; uniform float t; void main(){ vec4 p = modelMatrix * vec4(position, 1.); ${mirror ? 'p.x += .035 * sin(p.y * 7. + t * 1.7); p.z += .03 * sin(p.y * 9. - t * 1.3);' : ''} w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 w, n; uniform samplerCube env; uniform vec3 c; uniform float b, gl; ${METAL} void main(){ vec3 N = normalize(n), e = normalize(cameraPosition - w); ${mirror ? 'N.y = -N.y; e.y = -e.y;' : ''} if (dot(N, e) < 0.) N = -N; vec3 r = reflect(-e, N); float f = pow(1. - max(dot(N, e), 0.), 5.); vec3 k = textureLod(env, vec3(-r.x, r.yz), b).rgb * mix(c, vec3(1.), f) * 1.9 + c * (gl + .10 * max(N.y, 0.)); gl_FragColor = vec4(lin(k), 1.); }` });
}
// ذهب الضاد والفلك: يعرف موضعه في البهو، فتتحرك الأبواب على سطحه مع خطوات الزائر، ووضوحه من مقاس النقطة على الشاشة فلا يتكسر عند الحواف
function aurum(U, { tint = '#ffcf7a', glow = .20, lod = 2.6, mirror = false } = {}){
  return new THREE.ShaderMaterial({ side: mirror ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...U, c: { value: new THREE.Color(tint) }, gl: { value: glow }, lo: { value: lod }, t: time }, vertexShader: `varying vec3 w, n; uniform float t; void main(){ vec4 p = modelMatrix * vec4(position, 1.); ${mirror ? 'p.x += .010 * sin(p.y * 7. + t * 1.7); p.z += .010 * sin(p.y * 9. - t * 1.3);' : ''} w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 w, n; uniform vec3 c; uniform float gl, lo; ${ROOM} void main(){ vec3 N = normalize(n), P = w, e = normalize(cameraPosition - w); ${mirror ? 'N.y = -N.y; e.y = -e.y; P.y = -P.y;' : ''} if (dot(N, e) < 0.) N = -N; vec3 r = reflect(-e, N), h = reach(P, r), l = normalize(h - vec3(0., eh, 0.)); float f = pow(1. - max(dot(N, e), 0.), 5.), sp = length(fwidth(r)); 
      vec3 E = seen(h, max(lo, log2(max(sp * 256., 1.)))); float g = lamps(h, 3.2), b = dot(E, vec3(.35, .5, .15)), hz = dot(seen(h, 5.5), vec3(.35, .5, .15)); vec3 k = mix(vec3(b), E, .25) * c * (.40 + 2.3 * smoothstep(.06, .70, b)) * mix(1., 1.6, f) + c * (gl * (.5 + 1.8 * hz) + .16 * pow(max(N.y, 0.), 2.) + .05 * max(-N.y, 0.)) + mix(c, vec3(1.), .55) * g * 1.7;  gl_FragColor = vec4(enc(k), 1.); }` });
}
export function sadGeo(J){ const g = new THREE.BufferGeometry(), P = [], M = []; for (let i = 0; i < J.p.length; i += 3){ P.push(J.p[i], J.p[i + 2], -J.p[i + 1]); M.push(J.n[i], J.n[i + 2], -J.n[i + 1]); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(J.i); return g; }
// حلقة عريضة يقف عليها حروف: r نصف القطر، w عرضها
function ringGeo(r, w){ const s = [[r, -w], [r + .035, -w], [r + .05, 0], [r + .035, w], [r, w]].map(p => new THREE.Vector2(...p)); return new THREE.LatheGeometry([...s, s[0]], 128); }
function lettersOn(J, r, s, from, to){ const P = [], M = [], I = [], n = to - from; for (let k = 0; k < n; k++){ const L = J.letters[from + k], a = -k / n * TAU, b = P.length / 3, c = Math.cos(a), q = Math.sin(a); let lo = 0; for (let i = 1; i < L.p.length; i += 2) lo = Math.min(lo, L.p[i]); for (let i = 0; i < L.p.length; i += 2){ const x = L.p[i] * s, y = (L.p[i + 1] - lo / 2) * s, z = r + .055; P.push(x * c + z * q, y, -x * q + z * c); M.push(q, 0, c); } for (const i of L.i) I.push(b + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return g; }
function heart(J, U, mirror){                                    // الضاد وفلكها. نسخة ثانية منها مقلوبة تحت الأرض هي صورتها
  const G = new THREE.Group(), au = aurum(U, { mirror, tint: '#ffab38' }); const S = new THREE.Mesh(sadGeo(J), au); S.name = 'الضاد'; S.scale.setScalar(.92); const lit = aurum(U, { mirror, tint: '#ffe2a6', glow: .60, lod: 2.6 }); lit.side = THREE.DoubleSide; const rings = [[1.74, .10, 0, 14], [1.99, .085, 14, 28], [2.2, .055, 0, 0]].map(([r, w, a, b], i) => { const q = new THREE.Group(), m = new THREE.Mesh(ringGeo(r, w), aurum(U, { mirror, tint: i === 1 ? '#ffc870' : '#ffac3a', lod: 2.2, glow: .14 })); q.add(m); if (b) q.add(new THREE.Mesh(lettersOn(J, r, .30, a, b), lit)); G.add(q); return q; });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 16), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n; void main(){ n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 n; void main(){ gl_FragColor = vec4(mix(vec3(1., .80, .52), vec3(1., .97, .88), smoothstep(.1, .9, normalize(n).z)), 1.); }' })); dot.position.set(.57, 1.43, 0); dot.name = 'نقطة القمر'; S.add(dot); G.add(S); G.position.y = SAD; return { G, S, rings };
}

/* ───── البركة: معادلة الموج ∂²h/∂t² = c²∇²h − k ∂h/∂t تُحل على شبكة كل إطار، والقطرات تسقط بتسارع الجاذبية ───── */
function pond(U, girih, n){
  const dx = 2 * POOL / (n - 1), c = 1.05, damp = .38, H = [new Float32Array(n * n), new Float32Array(n * n)], half = new Uint16Array(n * n), T = new THREE.DataTexture(half, n, n, THREE.RedFormat, THREE.HalfFloatType), inside = new Uint8Array(n * n); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) inside[j * n + i] = Math.hypot(i * dx - POOL, j * dx - POOL) < POOL - dx * .5 ? 1 : 0;
  const g = new THREE.CircleGeometry(POOL, 72).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { h: { value: T }, gi: { value: girih }, t: time, d: { value: 1 / n }, ...U }, vertexShader: 'varying vec3 w; varying vec2 u; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; u = position.xz / ' + (2 * POOL).toFixed(3) + ' + .5; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; varying vec2 u; uniform sampler2D h, gi, T2; uniform float t, d; ${ROOM} float H(vec2 p){ return texture2D(h, p).r; }
      // نور يتراقص: خطوط يجمعها سطح الماء على القاع
      float dance(vec2 p){ p -= 250.; vec2 q = p; float s = 1.; for (int i = 0; i < 4; i++){ float a = t * .55 * (1. - 3.5 / float(i + 1)); q = p + vec2(cos(a - q.x) + sin(a + q.y), sin(a - q.y) + cos(a + q.x)); s += 1. / length(vec2(p.x / (sin(q.x + a) / .005), p.y / (cos(q.y + a) / .005))); } s /= 4.; return clamp(pow(abs(1.17 - pow(s, 1.4)), 8.), 0., 1.4); }
      void main(){ float a = H(u + vec2(d, 0.)), b = H(u - vec2(d, 0.)), c = H(u + vec2(0., d)), e = H(u - vec2(0., d)), o = H(u); vec2 s = vec2(a - b, c - e) / ${(2 * dx).toFixed(5)}; vec2 br = vec2(sin(w.x * 5. + t * 1.1) + sin(w.z * 7. - t * .9), cos(w.z * 6. + t) + sin(w.x * 8. - t * 1.2)) * .0045; vec3 N = normalize(vec3(-s.x - br.x, 1., -s.y - br.y)), v = normalize(cameraPosition - w);
        vec3 r = reflect(-v, N); r.y = abs(r.y); vec3 hit = reach(w, r); float F = .02 + .98 * pow(1. - max(dot(N, v), 0.), 5.); vec3 rf = seen(hit, .3);
        // انكسار بقانون سنيل إلى القاع أو إلى جدار الحوض، أيهما أقرب
        vec3 fr = refract(-v, N, .752); float tb = .55 / max(-fr.y, .2); vec2 fl = w.xz + fr.xz * tb; float A = dot(fr.xz, fr.xz), Bb = dot(w.xz, fr.xz), tw = (-Bb + sqrt(max(Bb * Bb - A * (dot(w.xz, w.xz) - ${(POOL * POOL).toFixed(3)}), 0.))) / max(A, 1e-4); bool side = tw < tb; float tt = min(tb, tw); vec3 at = w + fr * tt;
        float lap = (a + b + c + e - 4. * o) / ${(dx * dx).toFixed(6)}, foc = clamp(1. - lap * .040, .45, 2.6), rr = length(at.xz), ang = atan(at.x, at.z); vec3 tile;
        if (side) tile = mix(vec3(.50, .47, .40), vec3(.72, .68, .60), texture2D(T2, vec2(ang * 1.1, at.y * .5)).a); else { float ga = texture2D(gi, at.xz / 1.25).r; tile = mix(vec3(.030, .125, .235), vec3(.60, .60, .46), smoothstep(.4, .6, ga)) * (.78 + .44 * texture2D(T2, at.xz * .4).a); tile = mix(tile, vec3(.86, .60, .22), smoothstep(.034, .018, abs(rr - 1.25 - .28 * abs(sin(ang * 6.))))); }
        float ca = dance(at.xz * 4.6), lit = (.24 + .52 * exp(-rr * rr * .36)) * (side ? .75 : 1.) * smoothstep(-.62, .05, at.y - (side ? 0. : -.5)); vec3 k = tile * lit * (.62 * foc + ca * 2.6 * foc) * exp(-vec3(.95, .34, .22) * tt * 1.45) * vec3(1.02, 1., .95);
        float gl = lamps(hit, 1.6); k = k * (1. - F) + rf * (F * 1.35 + .05) + vec3(1., .80, .52) * gl * (.10 + F); k += vec3(.55, .66, .85) * clamp(dot(s, v.xz) * .55, 0., .5); gl_FragColor = vec4(enc(k), 1. - clamp(F * .9 + .045, 0., .75)); }` })); m.position.y = WY; m.renderOrder = 2; m.name = 'بركة';
  let cur = 0, acc = 0; const drops = [], ls = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe2a4', toneMapped: false })), D = new THREE.InstancedMesh(ls.geometry, ls.material, 6), M = new THREE.Matrix4(); D.name = 'قطرات'; D.frustumCulled = false; let wait = .6;
  const poke = (x, z, amp, w = .09) => { const A = H[cur], B = H[1 - cur], q = Math.ceil(w * 2.6 / dx), ci = Math.round((x + POOL) / dx), cj = Math.round((z + POOL) / dx); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++){ const I = ci + i, J = cj + j; if (I < 1 || J < 1 || I > n - 2 || J > n - 2) continue; const k = J * n + I; if (!inside[k]) continue; const r2 = (i * i + j * j) * dx * dx / (w * w), v = amp * (1 - r2) * Math.exp(-r2); A[k] += v; B[k] += v; } };
  const stepT = Math.min(1 / 60, .62 * dx / c), k2 = (c * stepT / dx) ** 2;
  return { mesh: m, drops: D, poke, get energy(){ let s = 0; for (const v of H[cur]) s += v * v; return s; },
    update(dt, sound){
      wait -= dt; if (wait < 0){ wait = .9 + Math.random() * 1.3; const a = Math.random() * TAU, r = .25 + Math.random() * 1.0; drops.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: SAD - .7, v: 0 }); if (drops.length > 6) drops.shift(); }
      for (let i = drops.length - 1; i >= 0; i--){ const d = drops[i]; d.v += 9.81 * dt; d.y -= d.v * dt; if (d.y < WY){ poke(d.x, d.z, .16, .11); sound?.(d); drops.splice(i, 1); } }
      for (let i = 0; i < 6; i++){ const d = drops[i]; if (d) M.makeScale(1, 1 + Math.min(1.5, d.v * .22), 1).setPosition(d.x, d.y, d.z); else M.makeScale(0, 0, 0); D.setMatrixAt(i, M); } D.instanceMatrix.needsUpdate = true;
      acc = Math.min(acc + dt, stepT * 5); while (acc >= stepT){ acc -= stepT; const A = H[cur], B = H[1 - cur], f = 1 - damp * stepT; for (let j = 1; j < n - 1; j++) for (let i = 1, k = j * n + 1; i < n - 1; i++, k++){ if (!inside[k]) continue; const o = A[k], s = (inside[k - 1] ? A[k - 1] : o) + (inside[k + 1] ? A[k + 1] : o) + (inside[k - n] ? A[k - n] : o) + (inside[k + n] ? A[k + n] : o) - 4 * o; B[k] = o + (o - B[k]) * f + k2 * s; } cur = 1 - cur; }
      const A = H[cur]; for (let k = 0; k < A.length; k++) half[k] = THREE.DataUtils.toHalfFloat(A[k]); T.needsUpdate = true; } };
}
// ماء المحراب: ينزل على لوح الرخام طبقة رقيقة متموجة، ثم يملأ الحوض
function fall(){ const G = new THREE.Group(), p = at(NICHE, NY + .27), P = 'float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }', V2 = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'; G.position.set(p.x, 0, p.z); G.rotation.y = p.yaw; G.name = 'سلسبيل البهو';
  const s = new THREE.Mesh(new THREE.PlaneGeometry(.84, 1.98).translate(0, 1.58, -.02), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time }, vertexShader: V2, fragmentShader: `varying vec2 u; uniform float t; ${P} void main(){ float x = abs(u.x - .5) * 2., y = u.y, w = mix(.96, .22, smoothstep(.55, 1., y)); float a = n(vec2(u.x * 13., y * 3. + t * 1.9)) * .6 + n(vec2(u.x * 34., y * 8. + t * 3.6)) * .4, k = smoothstep(.42, .85, a); vec3 c = mix(vec3(.30, .66, .74), vec3(.95, .99, 1.), k); gl_FragColor = vec4(c, (.20 + .62 * k) * smoothstep(w, w * .7, x)); }` })); s.renderOrder = 3; s.name = 'ماء نازل';
  const b = new THREE.Mesh(new THREE.CircleGeometry(.76, 40).rotateX(-Math.PI / 2).translate(0, .585, .39), new THREE.ShaderMaterial({ transparent: true, uniforms: { t: time }, vertexShader: V2, fragmentShader: `varying vec2 u; uniform float t; ${P} void main(){ vec2 p = (u - .5) * 2.; float d = length(p - vec2(0., .5)), r = sin(d * 34. - t * 7.) * exp(-d * 2.6), k = n(p * 6. + vec2(t * .7, -t * .5)); vec3 c = mix(vec3(.02, .22, .28), vec3(.45, .80, .84), .35 + .4 * r + .25 * k); c += vec3(1., .92, .75) * smoothstep(.55, .9, r * .6 + k * .5); gl_FragColor = vec4(c, .92); }` })); b.renderOrder = 2; b.name = 'ماء الحوض'; G.add(s, b); return G; }
// عمود ضوء الشمس من فتحة القبة إلى البركة
function shaft(top){ const m = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.3, top, 40, 1, true).translate(0, top / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { t: time, H: { value: top } }, vertexShader: 'varying vec3 w, n; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = normal; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec3 w, n; uniform float t, H; void main(){ vec3 e = normalize(cameraPosition - w); vec2 f = normalize(e.xz); float k = pow(abs(dot(f, normalize(w.xz))), 2.2), y = w.y / H, a = atan(w.x, w.z); float s = .75 + .25 * sin(a * 9. + t * .12) * sin(a * 5. - t * .09); gl_FragColor = vec4(vec3(1., .80, .48) * k * s * (.09 + .30 * y) * smoothstep(0., .12, y), 1.); }' })); m.renderOrder = 6; m.name = 'ضوء الشمس'; return m; }

export function lobbyPlace(){
  const open = { value: new Float32Array(N) }, vel = new Float32Array(N); let water = null, sun = null, heard = -1, yaw = Math.PI, near = -1, pool = null, env = [], pairs = [], bays = null, seen = ''; const look = new THREE.Vector3(), eye = new THREE.Vector3(), turn = new THREE.Matrix4();
  return { key: 'lobby', title: 'بهو المتحف', next: ['eras', 'artifacts'], files: ['assets/lobby.glb', 'assets/lobby.json', 'assets/lobby-views.webp', 'assets/lobby-mats.json', 'assets/lobby-tiles.webp', ...['bays', 'doors', 'room', 'center', 'floor'].map(a => `assets/lobby-${a}.webp`)], spawn: { x: 0, z: -9.6, yaw: Math.PI, pitch: .1 }, open,
    // يعود الزائر أمام الباب الذي خرج منه، ووجهه إلى وسط البهو
    arrive(from){ const d = DOORS.find(d => d.to === from); if (!d) return this.spawn; const p = at(d.i, 9.6); return { x: p.x, z: p.z, yaw: p.yaw + Math.PI, pitch: .1 }; },
    walk(x, z){ const d = Math.hypot(x, z); return d < WALK && d > 2.95 ? 0 : null; }, base: () => 0, surface: () => 'marble',
    // البركة في الوسط: يُقفز من حولها إلى الجهة الأخرى
    hop: (h, x, z) => Math.hypot(x, z) < WALK && Math.hypot(h.x, h.z) < WALK,
    async build(root, api){
      // مستويان: كامل للحاسوب، ومتوازن للنظارة والجوال
      const full = !(api.headset || api.small), size = full ? 1024 : 512, [m, A, bufs, views, girih, [T1, T2]] = await Promise.all([model('lobby', { normals: true }), Promise.all(['bays', 'doors', 'room', 'center', 'floor'].map(a => texture(`assets/lobby-${a}.webp`))), Promise.all([grab('assets/lobby.json' + V), grab('assets/lobby-mats.json' + V)]), texture('assets/lobby-views.webp', { flip: true }), texture('assets/girih.webp', { srgb: false }), tiles(api.modest)]), [J, mats] = bufs.map(b => JSON.parse(new TextDecoder().decode(b))), M = new THREE.Matrix4(), solid = [];
      const on = { value: 0 }, el = { value: Math.log2(size / 512) }, table = { value: matTable(mats) }, rig = eh => ({ env: { value: null }, eh: { value: eh }, el, on, T1: { value: T1 }, T2: { value: T2 }, table }), Ua = rig(3.2), Ub = rig(1.5), [tb, td, tr, tc, tf] = A;
      const mb = stone(tb, Ub), mc = stone(tc, Ub, null, true), md = stone(td, Ub, open);
      // الأقواس الاثنا عشر نداء رسم واحد، والأبواب ستة أزواج. وما خلف الزائر لا يُرسم
      const sides = i => [-.62, .62].flatMap(k => [10.6, 14].map(d => [Math.sin((i + k) * STEP) * d, -Math.cos((i + k) * STEP) * d]));
      bays = new THREE.InstancedMesh(m.bay0.geometry, mb, N); bays.name = 'أقواس'; bays.frustumCulled = false; for (let i = 0; i < N; i++) bays.setMatrixAt(i, M.makeRotationY(-i * STEP)); solid.push(bays);
      for (let q = 0; q < N / 2; q++){ const L = [], ids = [q * 2, q * 2 + 1]; for (const i of ids){ L.push([m['door' + i].geometry, new THREE.Matrix4().makeRotationY(-i * STEP)]); if (i !== NICHE) for (const [k, s] of [['L', -1], ['R', 1]]) L.push([m[`leaf${i}${k}`].geometry, null, [s * DW / 2, s, i, 1]]); } const D = new THREE.Mesh(weld(L), md); D.name = 'أبواب'; solid.push(D); pairs.push(D); }
      this._sides = Array.from({ length: N }, (_, i) => sides(i));
      m.room.material = vault(tr); m.room.renderOrder = .7; bays.renderOrder = .5; m.center.material = m.rim.material = mc; const tn = tunnels(views, open, T2), wn = windows(views, open); solid.push(m.room, m.center, m.rim, tn, wn); root.add(...solid);
      const day = sky({ stops: [[0, '#d6e9f5'], [.45, '#8fc1ea'], [1, '#3b83cc']], stars: 0 }); day.traverse(o => { o.renderOrder = .9; }); root.add(day); const fl = floor(tf, girih, Ub); root.add(fl);
      // البهو يُصوَّر مرتين عند الدخول، والأرض والأبواب فيه: مرة من عند الضاد لذهبها، ومرة من ارتفاع العين للأرض والماء والجدران
      const shot = (U, y) => { const was = root.visible; root.visible = true; const t = new THREE.WebGLCubeRenderTarget(size, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(.1, 400, t); c.position.y = y; c.updateMatrixWorld(); root.updateMatrixWorld(true); c.update(api.renderer, root); root.visible = was; env.push(t); return t.texture; };
      const ea = shot(Ua, 3.2), eb = shot(Ub, 1.5); Ua.env.value = ea; Ub.env.value = eb; on.value = 1;
      const H = heart(J, Ua, false), Hm = heart(J, Ua, true); root.add(H.G); this.hearts = [H, Hm];
      // تحت الأرض سواد وصورة الضاد وحدها، وبقية الانعكاس من الصورة المكعبة
      const under = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.1, R + 1.1, 9, 32, 1).translate(0, -4.62, 0), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, toneMapped: false })), mir = new THREE.Group(); under.name = 'سواد'; mir.name = 'انعكاس'; mir.scale.y = -1; mir.add(Hm.G); root.add(under, mir);
      water = pond(Ub, girih, api.small || api.headset ? 96 : 144); this.pond = water; pool = water.mesh; root.add(pool, water.drops); pool.userData.act = { kind: 'button', run: h => { const p = h?.point; if (p){ water.poke(p.x, p.z, -.30, .15); api.audio.tone?.(null, { f: 520 + Math.random() * 300, g: .05, d: .16, bend: 1.6, echo: .8 }); } } };
      this.doors = DOORS.map(d => { const g = new THREE.Group(), p = at(d.i, NY), q = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.6).translate(0, 1.8, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); q.name = 'باب'; g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.add(q); g.userData = { door: true, to: d.to, title: d.title, mesh: q, near: 1.95, hot: v => { near = v ? d.i : -1; } }; q.userData = { act: { kind: 'door', to: d.to, title: d.title, group: g }, group: g }; root.add(g); return g; });
      this._eye = api.camera; const L = [], a = STEP / 2, r = (R - 1.15) / Math.cos(a) ; for (let i = 0; i < N; i++) L.push([Math.sin((i + .5) * STEP) * r, 4.62, -Math.cos((i + .5) * STEP) * r, 1]); root.add(glows(L, { size: 1.15, power: .30, color: '#ffb468' }), glows([[0, SAD, 0, 1]], { color: '#ffcf8a', size: 6.5, power: .2 }), shaft(13.6), dust(small ? 70 : 170, 10, 8.5, { power: .55 }));
      { const back = new THREE.Mesh(new THREE.CylinderGeometry(14.7, 14.7, 9.4, 48, 1, true).translate(0, 4.7, 0), new THREE.MeshBasicMaterial({ color: '#2c2438', side: THREE.BackSide, toneMapped: false })); back.name = 'ظهر الجدران'; back.renderOrder = .8; root.add(back); }      // لا تطل السماء من شق صغير
      root.add(fall()); sun = createSun(new THREE.Vector3(.02, .89, .455).normalize()); this.sun = sun; root.add(sun.G); api.camera.updateMatrixWorld();
    },
    targets(){ return [...this.doorMeshes, pool]; },
    // ما كان كله خلف كتفي الزائر لا يُرسم (الحد ٧٠ درجة عن اليمين واليسار، ويتسع كلما رفع رأسه أو خفضه)
    cull(cam){
      cam.getWorldDirection(look); cam.getWorldPosition(eye); const l = Math.hypot(look.x, look.z), edge = l < .76 ? -9 : Math.min(.35, (l - .766) * 1.71), see = this._sides.map(W => W.some(([a, b]) => { const x = a - eye.x, z = b - eye.z; return (x * look.x + z * look.z) / l > edge * Math.hypot(x, z); }));
      pairs.forEach((D, q) => { D.visible = see[q * 2] || see[q * 2 + 1]; }); const far = i => Math.hypot(Math.sin(i * STEP) * 11.5 - eye.x, -Math.cos(i * STEP) * 11.5 - eye.z); pairs.forEach((D, q) => { D.renderOrder = far(q * 2 + .5) * .02; });
      const list = see.map((v, i) => v ? i : -1).filter(i => i >= 0).sort((a, b) => far(a) - far(b)), key = list.join(); if (key === seen) return; seen = key; let n = 0; for (const i of list) bays.setMatrixAt(n++, turn.makeRotationY(-i * STEP)); bays.count = n; bays.instanceMatrix.needsUpdate = true;
    },
    freeze(){ this.cull(this._eye); },
    update(dt, t, P, api){
      this.cull(api.camera);
      const a0 = Math.atan2(P.head.x, -P.head.z), rad = Math.hypot(P.head.x, P.head.z); let k = Math.round(a0 / STEP); k = (k % N + N) % N; const front = Math.abs(((a0 / STEP - k + N * 1.5) % N) - N * .5) < .42 && rad > 7.6;
      for (let i = 0; i < N; i++){ if (i === NICHE) continue; const to = (front && i === k) || near === i ? 1 : 0; vel[i] += ((to - open.value[i]) * 9 - vel[i] * 5.4) * dt; open.value[i] = clamp(open.value[i] + vel[i] * dt); if (to && heard !== i && open.value[i] > .02 && open.value[i] < .5){ heard = i; api.audio.open(); } if (!to && heard === i && open.value[i] < .02) heard = -1; }
      // الضاد تلتفت إلى الزائر، وحولها فلكها
      const want = Math.atan2(P.head.x, P.head.z); yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (1 - Math.exp(-dt * 1.4));
      for (const H of this.hearts || []){ H.S.rotation.y = yaw; H.S.position.y = .07 * Math.sin(t * .8); H.rings[0].rotation.set(.35 + .1 * Math.sin(t * .21), t * .16, 0); H.rings[1].rotation.set(-.5, -t * .11, .35 + .12 * Math.sin(t * .17)); H.rings[2].rotation.set(1.25, t * .07, .2); }
      sun?.update(dt, api.camera, api.xr); water?.update(dt, d => api.audio.tone?.(null, { f: 760 + Math.random() * 700, g: .022, d: .12, bend: 1.7, echo: .8 }));
    },
    sounds(A){ A.bed({ freq: 230, gain: .025, rate: .06 }); A.hum([110, 164.8, 220], .009); A.bed({ freq: 1500, q: .5, gain: .05, rate: .5, sway: .2, pos: [0, .5, 0], ref: 1.4 }); for (const i of [1, 5, 9]){ const p = at(i + .5, 10); A.crackle([p.x, 4.4, p.z], .04); } },
    dispose(){ sun?.dispose(); sun = null; env.forEach(t => t.dispose()); env = []; pairs = []; bays = null; seen = ''; }
  };
}
