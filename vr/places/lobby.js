// البهو: اثنا عشر بابًا ينفتح كل منها حين تقترب فترى المكان الذي وراءه، وفي الوسط ضاد ذهبية يدور حولها فلك من الحروف، فوق بركة موجها محسوب بمعادلة الموج
import * as THREE from 'three';
import { baked, grab, V, glows, dust, sky, flat, small, texture, time, TAU, clamp, lerp } from '../kit.js';
import { createSun } from '../sun.js';

const N = 12, STEP = TAU / N, R = 12, NY = R + .95, HY = NY + .085, DW = 2.3, WALK = 11.25, POOL = 2.37, WY = .085, SAD = 3.55;
// الترتيب من باب الدخول يمينًا. i: رقم القوس. ‏sub تُقرأ في صفحة الاسم فقط، فالاسم محفور فوق الباب
export const DOORS = [
  { i: 0, to: 'gate', title: 'باب الضاد', tint: '#8fa8ff' }, { i: 1, to: 'artifacts', title: 'آثار اللغة', tint: '#ffb673' }, { i: 2, to: 'scholars', title: 'علماء اللغة', tint: '#ffc87a' }, { i: 3, to: 'poets', title: 'الشعراء', tint: '#8fe0a0' }, { i: 4, to: 'scripts', title: 'الخط العربي', tint: '#fff0d8' }, { i: 5, to: 'cinema', title: 'سينما الضاد', tint: '#ff7a5a' },
  { i: 6, to: 'court', title: 'ساحة الشعراء', tint: '#ff9a50' }, { i: 7, to: 'tent', title: 'خيمة عنترة', tint: '#ffa040' }, { i: 8, to: 'eras', title: 'عبر العصور', tint: '#a8a0ff' }, { i: 9, to: 'achievements', title: 'الإنجازات', tint: '#6fe0e0' }, { i: 10, to: 'games', title: 'مجلس الألعاب', tint: '#ff9a78' }, { i: 11, to: 'thanks', title: 'شكر وتقدير', tint: '#d8a8ff' } ];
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

/* ───── وراء الباب: ممر قصير، ثم نافذة على المكان نفسه تتحرك صورتها مع عين الزائر ───── */
function tunnels(open){
  const P = [], C = [], I = [], c = new THREE.Color(), a = 1.26, h = 3.62, z0 = -(NY + .1), z1 = -(NY + 1.42), v = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const d of DOORS){ M.makeRotationY(-d.i * STEP); const q = (pts, l) => { const b = P.length / 3; pts.forEach((p, i) => { v.set(...p).applyMatrix4(M); P.push(v.x, v.y, v.z); c.set(d.tint).convertLinearToSRGB().multiplyScalar(l[i]); C.push(c.r, c.g, c.b); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }, f = .12, k = .62;
    q([[-a, 0, z0], [-a, h, z0], [-a, h, z1], [-a, 0, z1]], [f, f, k, k]); q([[a, 0, z0], [a, h, z0], [a, h, z1], [a, 0, z1]], [f, f, k, k]); q([[-a, h, z0], [a, h, z0], [a, h, z1], [-a, h, z1]], [f, f, k, k]); q([[-a, .004, z0], [a, .004, z0], [a, .004, z1], [-a, .004, z1]], [f * 1.6, f * 1.6, k, k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, vertexShader: 'varying vec3 c; void main(){ c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }' })); m.name = 'ممرات'; return m;
}
function windows(map, open){
  const P = [], L = [], D = [], I = [], C = [], a = 1.26, h = 3.62, z = -(NY + 1.4), v = new THREE.Vector3(), M = new THREE.Matrix4(), c = new THREE.Color();
  for (const d of DOORS){ M.makeRotationY(-d.i * STEP); const b = P.length / 3; c.set(d.tint).convertLinearToSRGB(); for (const [x, y] of [[-a, 0], [a, 0], [a, h], [-a, h]]){ v.set(x, y, z).applyMatrix4(M); P.push(v.x, v.y, v.z); L.push(x, y, z); D.push(d.i); C.push(c.r, c.g, c.b); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('l', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(D, 1)); g.setAttribute('k', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, op: open, t: time }, vertexShader: `attribute vec3 l, k; attribute float d; varying vec3 q, e, c; varying float i, o; uniform float op[12]; void main(){ q = l; c = k; i = d; o = op[int(d + .5)]; vec3 w = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; float a = d * ${STEP.toFixed(6)}; e = vec3(w.x * cos(a) + w.z * sin(a), w.y, -w.x * sin(a) + w.z * cos(a)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // الصورة على مستوى أبعد من الباب بأربعة أمتار ونصف: يمتد شعاع العين إليه، فيظهر عمق حقيقي
    fragmentShader: 'uniform sampler2D map; uniform float t; varying vec3 q, e, c; varying float i, o; void main(){ vec3 r = q - e; float k = 4.5 / max(-r.z, .05); vec2 p = q.xy + r.xy * k; vec2 u = clamp(vec2(p.x / 8.4 + .5, (p.y - 1.9) / 8.4 + .5), .004, .996); float n = floor(i + .5); vec3 s = pow(texture2D(map, (vec2(mod(n, 4.), 2. - floor(n / 4. + .001)) + u) / vec2(4., 3.)).rgb, vec3(.4545)); float v = smoothstep(1.26, .5, abs(q.x)) * smoothstep(3.7, 2.4, q.y); s = mix(c * .55, s * 1.12 + c * .05, .35 + .65 * v); gl_FragColor = vec4(s * (.35 + .65 * smoothstep(0., .5, o)), 1.); }' })); m.name = 'ما وراء الأبواب'; return m;
}

/* ───── الأرض: رخام مصقول يعكس البهو فعلًا، ونوره مخبوز ───── */
function floor(light, girih){
  girih.wrapS = girih.wrapT = THREE.RepeatWrapping; const g = new THREE.RingGeometry(2.6, R + 1, 96, 1).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { lm: { value: light }, gi: { value: girih } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D lm, gi; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      float ln(float d, float s){ float a = fwidth(d); return smoothstep(s + a, s - a, abs(d)); }
      void main(){ vec2 p = w.xz; float r = length(p), a = atan(p.x, -p.y); vec3 L = pow(texture2D(lm, vec2(p.x / 26.4 + .5, .5 + p.y / 26.4)).rgb, vec3(.4545)); L = L * L * 1.9 + L * .55;
        float v = n(p * .9 + n(p * 2.1) * 2.2) * .6 + n(p * 3.7) * .25 + n(p * 9.) * .15, vein = smoothstep(.06, .0, abs(v - .5)) * n(p * 1.7); vec3 dark = mix(vec3(.075, .115, .23), vec3(.13, .185, .33), v) + vein * vec3(.55, .50, .42), ivory = mix(vec3(.86, .8, .7), vec3(.7, .62, .5), v * .8), gold = vec3(.82, .58, .24), c = dark;
        // نجمة كبيرة من اثني عشر رأسًا حول البركة، رؤوسها تشير إلى الأبواب
        float s = ${(TAU / 12).toFixed(6)}, q = abs(mod(a + s * .5, s) - s * .5), x = r * cos(q), y = r * sin(q); float st = x * .42 + y * 1.0 - 3.55, s2 = x * .30 + y * .95 - 3.02; float in1 = smoothstep(.02, -.02, st), in2 = smoothstep(.02, -.02, s2);
        vec2 gu = p / 2.6; float gz = texture2D(gi, gu).r; c = mix(c, mix(ivory, dark * 1.2, smoothstep(.35, .65, gz)), in2 * step(r, 10.3)); c = mix(c, ivory, in1 * step(r, 8.6)); c = mix(c, gold, max(ln(st, .03) * step(r, 8.6), ln(s2, .035) * step(r, 10.3)));
        float ray = ln(y, .022) * step(7.0, r) * step(r, 10.3); c = mix(c, gold, max(ray, max(ln(r - 10.35, .035), max(ln(r - 11.15, .035), ln(r - 2.95, .03))))); if (r > 10.38 && r < 11.12){ vec2 zu = vec2(a * 10.75, r) / 1.5; c = mix(vec3(.06, .22, .38), ivory, smoothstep(.35, .65, texture2D(gi, zu).r)); }
        vec3 e = normalize(cameraPosition - w); float k = pow(1. - max(e.y, 0.), 3.), f = .12 + .46 * k; f *= .82 + .3 * n(p * 6.) * .5; gl_FragColor = vec4(c * L, 1. - clamp(f, 0., .85)); }` })); m.renderOrder = 1; m.name = 'أرض'; return m;
}

/* ───── معدن ذهبي يعكس البهو المصوَّر حوله، لا صورة جاهزة ───── */
export const METAL = `vec3 lin(vec3 c){ return pow(max(c, 0.), vec3(.4545)); }`;
export function gold(env, { tint = '#ffcf7a', rough = 2, glow = .16, mirror = false } = {}){
  return new THREE.ShaderMaterial({ side: mirror ? THREE.DoubleSide : THREE.FrontSide, uniforms: { env: { value: env }, c: { value: new THREE.Color(tint) }, b: { value: rough }, gl: { value: glow }, t: time }, vertexShader: `varying vec3 w, n; uniform float t; void main(){ vec4 p = modelMatrix * vec4(position, 1.); ${mirror ? 'p.x += .035 * sin(p.y * 7. + t * 1.7); p.z += .03 * sin(p.y * 9. - t * 1.3);' : ''} w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 w, n; uniform samplerCube env; uniform vec3 c; uniform float b, gl; ${METAL} void main(){ vec3 N = normalize(n), e = normalize(cameraPosition - w); ${mirror ? 'N.y = -N.y; e.y = -e.y;' : ''} if (dot(N, e) < 0.) N = -N; vec3 r = reflect(-e, N); float f = pow(1. - max(dot(N, e), 0.), 5.); vec3 k = textureLod(env, vec3(-r.x, r.yz), b).rgb * mix(c, vec3(1.), f) * 1.9 + c * (gl + .10 * max(N.y, 0.)); gl_FragColor = vec4(lin(k), 1.); }` });
}
function sadGeo(J){ const g = new THREE.BufferGeometry(), P = [], M = []; for (let i = 0; i < J.p.length; i += 3){ P.push(J.p[i], J.p[i + 2], -J.p[i + 1]); M.push(J.n[i], J.n[i + 2], -J.n[i + 1]); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(J.i); return g; }
// حلقة عريضة يقف عليها حروف: r نصف القطر، w عرضها
function ringGeo(r, w){ const s = [[r, -w], [r + .035, -w], [r + .05, 0], [r + .035, w], [r, w]].map(p => new THREE.Vector2(...p)); return new THREE.LatheGeometry([...s, s[0]], 84); }
function lettersOn(J, r, s, from, to){ const P = [], M = [], I = [], n = to - from; for (let k = 0; k < n; k++){ const L = J.letters[from + k], a = -k / n * TAU, b = P.length / 3, c = Math.cos(a), q = Math.sin(a); let lo = 0; for (let i = 1; i < L.p.length; i += 2) lo = Math.min(lo, L.p[i]); for (let i = 0; i < L.p.length; i += 2){ const x = L.p[i] * s, y = (L.p[i + 1] - lo / 2) * s, z = r + .055; P.push(x * c + z * q, y, -x * q + z * c); M.push(q, 0, c); } for (const i of L.i) I.push(b + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); return g; }
function heart(J, env, mirror){                                    // الضاد وفلكها. نسخة ثانية منها مقلوبة تحت الأرض هي صورتها
  const G = new THREE.Group(), au = gold(env, { mirror }), S = new THREE.Mesh(sadGeo(J), au); S.name = 'الضاد'; S.scale.setScalar(.92); const lit = new THREE.MeshBasicMaterial({ color: '#ffe6b0', side: THREE.DoubleSide, toneMapped: false }), rings = [[1.74, .10, 0, 14], [1.99, .085, 14, 28], [2.2, .055, 0, 0]].map(([r, w, a, b], i) => { const q = new THREE.Group(), m = new THREE.Mesh(ringGeo(r, w), gold(env, { mirror, tint: i === 1 ? '#ffe3b0' : '#ffc76a', rough: 2.4, glow: .2 })); q.add(m); if (b) q.add(new THREE.Mesh(lettersOn(J, r, .30, a, b), lit)); G.add(q); return q; });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 16), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n; void main(){ n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 n; void main(){ gl_FragColor = vec4(mix(vec3(1., .80, .52), vec3(1., .97, .88), smoothstep(.1, .9, normalize(n).z)), 1.); }' })); dot.position.set(.57, 1.43, 0); dot.name = 'نقطة القمر'; S.add(dot); G.add(S); G.position.y = SAD; return { G, S, rings };
}

/* ───── البركة: معادلة الموج ∂²h/∂t² = c²∇²h − k ∂h/∂t تُحل على شبكة كل إطار، والقطرات تسقط بتسارع الجاذبية ───── */
function pond(env, girih, n){
  const dx = 2 * POOL / (n - 1), c = 1.05, damp = .38, H = [new Float32Array(n * n), new Float32Array(n * n)], half = new Uint16Array(n * n), T = new THREE.DataTexture(half, n, n, THREE.RedFormat, THREE.HalfFloatType), inside = new Uint8Array(n * n); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) inside[j * n + i] = Math.hypot(i * dx - POOL, j * dx - POOL) < POOL - dx * .5 ? 1 : 0;
  const g = new THREE.CircleGeometry(POOL, 72).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { h: { value: T }, env: { value: env }, gi: { value: girih }, t: time, d: { value: 1 / n } }, vertexShader: 'varying vec3 w; varying vec2 u; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; u = position.xz / ' + (2 * POOL).toFixed(3) + ' + .5; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; varying vec2 u; uniform sampler2D h, gi; uniform samplerCube env; uniform float t, d; ${METAL} float H(vec2 p){ return texture2D(h, p).r; }
      void main(){ float a = H(u + vec2(d, 0.)), b = H(u - vec2(d, 0.)), c = H(u + vec2(0., d)), e = H(u - vec2(0., d)), o = H(u); vec2 s = vec2(a - b, c - e) / ${(2 * dx).toFixed(5)}; vec2 br = vec2(sin(w.x * 5. + t * 1.1) + sin(w.z * 7. - t * .9), cos(w.z * 6. + t) + sin(w.x * 8. - t * 1.2)) * .006; vec3 N = normalize(vec3(-s.x - br.x, 1., -s.y - br.y)), v = normalize(cameraPosition - w);
        // انعكاس مصحح بموضع النقطة في البهو، وانكسار بقانون سنيل، وتركيز الضوء على القاع من انحناء السطح
        vec3 r = reflect(-v, N); r.y = abs(r.y); vec3 q = w - vec3(0., 4., 0.); float B = dot(q, r), C = dot(q, q) - 144.; vec3 hit = w + r * (-B + sqrt(max(B * B - C, 0.))), l = hit - vec3(0., 1.2, 0.); float F = .02 + .98 * pow(1. - max(dot(N, v), 0.), 5.); vec3 rf = textureLod(env, vec3(-l.x, l.yz), 0.).rgb;
        vec3 fr = refract(-v, N, .752); vec2 fl = w.xz + fr.xz / max(-fr.y, .2) * .55; float lap = (a + b + c + e - 4. * o) / ${(dx * dx).toFixed(6)}, ca = clamp(1. - lap * .040, .35, 3.4), rr = length(fl), ga = texture2D(gi, fl / 1.25).r; vec3 tile = mix(vec3(.03, .22, .33), vec3(.72, .62, .42), smoothstep(.4, .6, ga)); float ang = atan(fl.x, fl.y); tile = mix(tile, vec3(.8, .55, .2), smoothstep(.03, .0, abs(rr - 1.25 - .28 * abs(sin(ang * 6.)))));
        float lit = .22 + .55 * exp(-rr * .55); vec3 floorC = tile * lit * ca * exp(-vec3(1.6, .45, .3) * .55 / max(-fr.y, .3)); vec3 k = mix(floorC, rf * 1.4, clamp(F * 1.25, 0., 1.)); float al = clamp(.80 - F * .1 + abs(s.x + s.y) * .4, .6, 1.); k += vec3(.50, .64, .95) * clamp(dot(s, v.xz) * .9, 0., .8); gl_FragColor = vec4(lin(k), al); }` })); m.position.y = WY; m.renderOrder = 2; m.name = 'بركة';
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
// عمود ضوء الشمس من فتحة القبة إلى البركة
function shaft(top){ const m = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.3, top, 40, 1, true).translate(0, top / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { t: time, H: { value: top } }, vertexShader: 'varying vec3 w, n; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = normal; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec3 w, n; uniform float t, H; void main(){ vec3 e = normalize(cameraPosition - w); vec2 f = normalize(e.xz); float k = pow(abs(dot(f, normalize(w.xz))), 2.2), y = w.y / H, a = atan(w.x, w.z); float s = .75 + .25 * sin(a * 9. + t * .12) * sin(a * 5. - t * .09); gl_FragColor = vec4(vec3(1., .80, .48) * k * s * (.09 + .30 * y) * smoothstep(0., .12, y), 1.); }' })); m.renderOrder = 6; m.name = 'ضوء الشمس'; return m; }

export function lobbyPlace(){
  const open = { value: new Float32Array(N) }, vel = new Float32Array(N); let water = null, sun = null, heard = -1, yaw = Math.PI, near = -1, pool = null, env = [];
  return { key: 'lobby', title: 'بهو المتحف', next: ['eras', 'artifacts'], files: ['assets/lobby.glb', 'assets/lobby.json', 'assets/lobby-views.webp', ...['bays', 'doors', 'room', 'center', 'floor'].map(a => `assets/lobby-${a}.webp`)], spawn: { x: 0, z: -9.6, yaw: Math.PI, pitch: .1 }, open,
    // يعود الزائر أمام الباب الذي خرج منه، ووجهه إلى وسط البهو
    arrive(from){ const d = DOORS.find(d => d.to === from); if (!d) return this.spawn; const p = at(d.i, 9.6); return { x: p.x, z: p.z, yaw: p.yaw + Math.PI, pitch: .1 }; },
    walk(x, z){ const d = Math.hypot(x, z); return d < WALK && d > 2.95 ? 0 : null; }, base: () => 0, surface: () => 'marble',
    // البركة في الوسط: يُقفز من حولها إلى الجهة الأخرى
    hop: (h, x, z) => Math.hypot(x, z) < WALK && Math.hypot(h.x, h.z) < WALK,
    async build(root, api){
      const [{ m, mat }, buf, views, girih] = await Promise.all([baked('lobby', ['bays', 'doors', 'room', 'center', 'floor']), grab('assets/lobby.json' + V), texture('assets/lobby-views.webp', { flip: true }), texture('assets/girih.webp', { srgb: false })]), J = JSON.parse(new TextDecoder().decode(buf)), solid = [], M = new THREE.Matrix4();
      const I = new THREE.InstancedMesh(m.bay0.geometry, mat.bays, N); I.name = 'أقواس'; for (let i = 0; i < N; i++) I.setMatrixAt(i, M.makeRotationY(-i * STEP)); I.computeBoundingSphere();
      const doors = new THREE.Mesh(merge(DOORS.map(d => [m['door' + d.i].geometry, new THREE.Matrix4().makeRotationY(-d.i * STEP)])), mat.doors); doors.name = 'أبواب'; const leaves = new THREE.Mesh(merge(DOORS.flatMap(d => [['L', -1], ['R', 1]].map(([k, s]) => [m[`leaf${d.i}${k}`].geometry, null, [s * DW / 2, s, d.i, 0]]))), swing(mat.doors, open)); leaves.name = 'مصاريع'; leaves.frustumCulled = false;
      m.room.material = mat.room; m.center.material = m.rim.material = mat.center; const tn = tunnels(open), wn = windows(views, open); solid.push(I, doors, leaves, m.room, m.center, m.rim, tn, wn); root.add(...solid);
      const day = sky({ stops: [[0, '#d6e9f5'], [.45, '#8fc1ea'], [1, '#3b83cc']], stars: 0 }); root.add(day);
      // البهو يُصوَّر مرة واحدة من وسطه، وصورته هي ما ينعكس على الذهب والماء
      const shot = (y, size) => { const was = root.visible; root.visible = true; const t = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(.1, 400, t); c.position.y = y; c.updateMatrixWorld(); root.updateMatrixWorld(true); c.update(api.renderer, root); root.visible = was; env.push(t); return t.texture; };
      const e = shot(3.2, 256); root.updateMatrixWorld(true);
      const H = heart(J, e, false), Hm = heart(J, e, true); root.add(H.G); this.hearts = [H, Hm];
      const fl = floor(mat.floor.map, girih); root.add(fl); const mir = new THREE.Group(); mir.name = 'انعكاس'; mir.scale.y = -1; for (const o of solid) if (o !== tn || !api.headset){ const q = o.clone(); if (o.isInstancedMesh) q.instanceMatrix = o.instanceMatrix; mir.add(q); } mir.add(Hm.G); root.add(mir);
      water = pond(shot(1.2, 256), girih, api.small || api.headset ? 96 : 144); this.pond = water; pool = water.mesh; root.add(pool, water.drops); pool.userData.act = { kind: 'button', run: h => { const p = h?.point; if (p){ water.poke(p.x, p.z, -.30, .15); api.audio.tone?.(null, { f: 520 + Math.random() * 300, g: .05, d: .16, bend: 1.6, echo: .8 }); } } };
      this.doors = DOORS.map(d => { const g = new THREE.Group(), p = at(d.i, NY), q = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.6).translate(0, 1.8, 0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); q.name = 'باب'; g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.add(q); g.userData = { door: true, to: d.to, title: d.title, mesh: q, near: 1.95, hot: v => { near = v ? d.i : -1; } }; q.userData = { act: { kind: 'door', to: d.to, title: d.title, group: g }, group: g }; root.add(g); return g; });
      const L = [], a = STEP / 2, r = (R - 1.15) / Math.cos(a) ; for (let i = 0; i < N; i++) L.push([Math.sin((i + .5) * STEP) * r, 4.62, -Math.cos((i + .5) * STEP) * r, 1]); root.add(glows(L, { size: 1.25, power: .42, color: '#ffbe78' }), glows([[0, SAD, 0, 1]], { color: '#ffcf8a', size: 6.5, power: .2 }), shaft(13.6), dust(small ? 70 : 170, 10, 8.5, { power: .55 }));
      sun = createSun(new THREE.Vector3(.02, .89, .455).normalize()); this.sun = sun; root.add(sun.G); api.camera.updateMatrixWorld();
    },
    targets(){ return [...this.doorMeshes, pool]; },
    update(dt, t, P, api){
      const a0 = Math.atan2(P.head.x, -P.head.z), rad = Math.hypot(P.head.x, P.head.z); let k = Math.round(a0 / STEP); k = (k % N + N) % N; const front = Math.abs(((a0 / STEP - k + N * 1.5) % N) - N * .5) < .42 && rad > 7.6;
      for (let i = 0; i < N; i++){ const to = (front && i === k) || near === i ? 1 : 0; vel[i] += ((to - open.value[i]) * 9 - vel[i] * 5.4) * dt; open.value[i] = clamp(open.value[i] + vel[i] * dt); if (to && heard !== i && open.value[i] > .02 && open.value[i] < .5){ heard = i; api.audio.open(); } if (!to && heard === i && open.value[i] < .02) heard = -1; }
      // الضاد تلتفت إلى الزائر، وحولها فلكها
      const want = Math.atan2(P.head.x, P.head.z); yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * (1 - Math.exp(-dt * 1.4));
      for (const H of this.hearts || []){ H.S.rotation.y = yaw; H.S.position.y = .07 * Math.sin(t * .8); H.rings[0].rotation.set(.35 + .1 * Math.sin(t * .21), t * .16, 0); H.rings[1].rotation.set(-.5, -t * .11, .35 + .12 * Math.sin(t * .17)); H.rings[2].rotation.set(1.25, t * .07, .2); }
      sun?.update(dt, api.camera, api.xr); water?.update(dt, d => api.audio.tone?.(null, { f: 760 + Math.random() * 700, g: .022, d: .12, bend: 1.7, echo: .8 }));
    },
    sounds(A){ A.bed({ freq: 230, gain: .025, rate: .06 }); A.hum([110, 164.8, 220], .009); A.bed({ freq: 1500, q: .5, gain: .05, rate: .5, sway: .2, pos: [0, .5, 0], ref: 1.4 }); for (const i of [1, 5, 9]){ const p = at(i + .5, 10); A.crackle([p.x, 4.4, p.z], .04); } },
    dispose(){ sun?.dispose(); sun = null; env.forEach(t => t.dispose()); env = []; }
  };
}
