// بداية المتحف: صدفة في قاع البحر، يلمسها الزائر فتنفتح عن لؤلؤة عليها ضاد، ويغمره نورها، ثم يجد نفسه واقفًا داخلها في السماء فتنزل به إلى الرصيف.
// الصدفة تحت قدميه ثابتة معه أثناء النزول، فترتاح عينه إليها ولا يدوخ. التصميم من blender/vr/shell/shell.py
import * as THREE from 'three';
import { model, texture, label, glows, time, clamp, lerp, TAU } from './kit.js';
import { NT } from './grain.js';
import { DUSK, CAUS, CLOUDS } from './sea.js';
import { ode, HINT } from './ode.js';

const ALT = 34, OPEN = 2.7, HOLD = 1.3, FALL = 11, LAND = 1.7, FAR = 2.75, BIG = 1.95;       // ارتفاع البداية بالمتر، ومدد المراحل بالثواني، وبُعد مفصل الصدفة، ومقاسها حين تحمل الزائر
const soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, glide = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
/* ───── ماء المتحف نفسه من تحته: تموج سطحه (D) وضوؤه على القاع (CA) وسماؤه وغيمه هي ما في sea.js، والامتصاص واللون بأرقامه ───── */
const TOP = 3.7;                                                       // سطح الماء فوق الرمل
const SEA = `uniform float t; uniform vec3 m; uniform sampler2D D; ${NT} ${DUSK} ${CAUS} ${CLOUDS}
  float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } vec3 enc(vec3 c){ return pow(max(c, 0.), vec3(.4545)); } vec3 lin(vec3 c){ return pow(max(c, 0.), vec3(2.2)); }
  const vec3 Lw = vec3(-.385, .770, -.509);                            // جهة الشمس بعد أن تنكسر في الماء
  vec2 slope(vec2 b){ vec2 a = texture2D(D, b / 8.8).rg, c = texture2D(D, vec2(b.x * .8 - b.y * .6, b.x * .6 + b.y * .8) / 27.).rg, e = texture2D(D, vec2(b.x * .28 - b.y * .96, b.x * .96 + b.y * .28) / 3.3 - t * vec2(.021, .033)).rg; return a * .050 + vec2(c.x * .8 + c.y * .6, -c.x * .6 + c.y * .8) * .050 + e * .042; }
  float sunOn(vec3 p){ return caustic(p.xz + Lw.xz / Lw.y * (${TOP.toFixed(1)} - p.y)); }
  vec3 scat(vec3 d){ float u = d.y; vec3 c = mix(vec3(.070, .470, .560), vec3(.235, .760, .790), smoothstep(-.35, .50, u)); return c + vec3(.17, .24, .18) * pow(max(dot(d, Lw), 0.), 5.) + vec3(.05, .09, .07) * max(dot(normalize(d.xz + 1e-4), sunD.xz), 0.); }
  vec3 haze(vec3 c, vec3 d, float s){ return mix(c * exp(-vec3(.46, .115, .058) * s * .075), scat(d), 1. - exp(-max(s - .8, 0.) * .085)); }
  // أعمدة النور: ضوء القاع نفسه، يُقرأ على طول شعاع العين
  float shafts(vec3 e, vec3 d, float s){ float o = 0., k = 0.; for (int i = 0; i < STEPS; i++){ float x = (float(i) + .35 + .5 * hh(gl_FragCoord.xy)) / float(STEPS) * min(s, 11.); vec3 p = e + d * x; vec2 g = p.xz + Lw.xz / Lw.y * (${TOP.toFixed(1)} - p.y); float w = exp(-x * .13); o += w * textureLod(CA, g / 2.9, 2.2).r * 6.; k += w; } return o / k; }
  vec3 rays(vec3 c, vec3 e, vec3 d, float s){ float a = shafts(e, d, s); return c + vec3(.170, .205, .170) * (a - .40) * (1. - exp(-s * .22)) * (.55 + .75 * pow(max(dot(d, Lw), 0.), 2.)); }
  // ما تعكسه الأشياء اللامعة: نافذة السماء من فوق، وزرقة الماء حولها، والرمل من تحت
  vec3 around(vec3 r, vec3 p){ vec3 c = mix(vec3(.42, .62, .55), scat(r), smoothstep(-.55, .05, r.y)); if (r.y > .45){ vec2 q = p.xz + r.xz / r.y * (${TOP.toFixed(1)} - p.y), s = slope(q); vec3 o = refract(r, normalize(vec3(s.x, -1., s.y)), 1.333); if (dot(o, o) > .1){ vec3 k = dusk(normalize(vec3(o.x, abs(o.y) + .02, o.z))); k += vec3(1., .92, .74) * pow(max(dot(normalize(o), m), 0.), 260.) * 2.4; c = mix(c, k, .80 * smoothstep(.60, .74, r.y)); } } return c; }`;
const VS = 'varying vec3 w, n, l; varying vec2 u; attribute vec3 color; varying vec3 vc; void main(){ u = uv; l = position; vc = color; n = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
const VW = 'varying vec3 w, n, l; void main(){ l = position; n = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';

/* ───── الخامات: اللون والتجاويف من بلندر. واللمعة والانعكاس وقوس عرق اللؤلؤ وضوء الموج تُحسب من زاوية العين ───── */
function skin(U, kind, map, dry){
  const body = {
    // باطن الصدفة عرق لؤلؤ: طبقات رقيقة يتغير لونها مع العين وتعكس ما حولها. وظاهرها كلس خشن فيه خطوط نمو
    valve: `float in_ = 1. - step(.5, u.x), near = smoothstep(3.2, .7, dist); vec2 g = u * vec2(620., 300.); float h0 = mix(nt(g * .5) + .5 * nt(g * 1.3), .6 * nt(u * vec2(90., 700.)) + .3 * nt(u * vec2(300., 90.)), in_); N = normalize(N + (vec3(dFdx(h0), dFdy(h0), 0.) * mat3(viewMatrix)) * mix(.55, .10, in_) * near);
      vec3 T = texture2D(map, u).rgb; T *= mix(1., .80 + .36 * h0 / 1.2, near * mix(1., .35, in_)); float nl = max(dot(N, L), 0.), f = pow(1. - max(dot(N, e), 0.), 2.4), q = length(w - pw); vec3 R = reflect(-e, N), film = .5 + .5 * cos(6.2832 * (vec3(.0, .33, .62) + f * 1.25 + u.y * 1.1 + .30 * nt(u * vec2(34., 11.)) + .10 * dot(N, L))); film = mix(vec3(.88, .80, .80), film, .42);
      c = T * (amb(N) + key * nl * sun); vec3 E = lin(env(R)); c = mix(c, c * (.72 + .56 * film), in_ * .75); c += in_ * E * film * (.05 + .62 * f) + (1. - in_) * E * f * .10; c += (in_ * .34 + .05) * pow(max(dot(R, L), 0.), mix(9., 42., in_)) * key * sun * .5; c += in_ * T * vec3(1., .74, .42) * glow * 1.5 / (1. + q * q * 9.);`,
    pearl: `float f = pow(1. - max(dot(N, e), 0.), 2.); vec3 R = reflect(-e, N), film = .5 + .5 * cos(6.2832 * (vec3(.02, .32, .64) + f * .95 + N.y * .25)) * .5 + vec3(.42, .38, .38), E = lin(env(R)); c = vec3(.86, .80, .76) * (amb(N) * .85 + key * max(dot(N, L), 0.) * .42 * sun) * (.80 + .40 * film); c += E * (.10 + .75 * f) * mix(vec3(1.), film * 1.5, .5) + pow(max(dot(R, L), 0.), 90.) * key * 1.3 + pow(max(dot(R, L), 0.), 14.) * key * .10; c += vec3(1., .80, .52) * glow * (.55 + .75 * max(dot(N, e), 0.));`,
    dad: `vec3 R = reflect(-e, normalize(N + .05 * (vec3(nt(l.xy * 420.), nt(l.yz * 420. + 9.), nt(l.zx * 420. + 4.)) - .5))); vec3 E = lin(env(R)); float f = pow(1. - max(dot(N, e), 0.), 5.); c = E * mix(vec3(1., .56, .17), vec3(1.), f) * 1.45 + vec3(1., .52, .12) * (amb(N) * .30 + key * pow(max(dot(R, L), 0.), 22.) * 1.5 * sun) + vec3(1., .46, .10) * glow * .34;`,
    reef: `N = normalize(N + (vec3(nt(l.xz * 90. + l.y * 60.), nt(l.zy * 90. + 5.), nt(l.yx * 90. + 8.)) - .5) * .55); c = vc * (.70 + .6 * nt(l.xz * 60. + l.y * 45.)) * (amb(N) + key * max(dot(N, L), 0.) * sun) * 1.35; c += vc * vec3(1., .74, .42) * glow * .7 / (1. + dot(w - pw, w - pw) * 2.);` }[kind];
  return new THREE.ShaderMaterial({ defines: { STEPS: 4, DRY: dry ? 1 : 0 }, uniforms: { ...U, map: { value: map || null } }, vertexShader: VS, side: THREE.DoubleSide,
    fragmentShader: `uniform sampler2D map; uniform float glow, gone; uniform vec3 pw; varying vec3 w, n, l, vc; varying vec2 u; ${SEA}
      #if DRY
      const vec3 key = vec3(1.02, .94, .78); vec3 env(vec3 r){ r.y = abs(r.y) * .96 + .04; vec3 k = dusk(normalize(r)); vec4 q = cloud(normalize(r)); return mix(k, q.rgb, q.a * .8); } vec3 amb(vec3 N){ return mix(vec3(.46, .40, .31), vec3(.50, .60, .74), .5 + .5 * N.y); }
      #else
      const vec3 key = vec3(1.38, 1.22, 1.02); vec3 env(vec3 r){ vec3 k = around(r, w); return mix(k, vec3(dot(k, vec3(.30, .50, .20))) * vec3(1.16, 1.02, .90), .62); } vec3 amb(vec3 N){ return mix(vec3(.45, .41, .35), vec3(.56, .65, .66), .5 + .5 * N.y); }
      #endif
      void main(){ float gg = 0.; if (gone > 0.){ gg = nt(l.xz * 26. + l.y * 19.); if (gg < gone * 1.05) discard; } vec3 ev = cameraPosition - w; float dist = length(ev); vec3 e = ev / dist, N = normalize(n), c; if (!gl_FrontFacing) N = -N; if (dot(N, e) < 0.) N = normalize(N - 1.02 * dot(N, e) * e);
      #if DRY
        vec3 L = m; float sun = 1.;
      #else
        vec3 L = Lw; float sun = .46 + .90 * sunOn(w);
      #endif
        ${body} c = enc(c);
      #if !DRY
        c = haze(c, -e, dist);
      #endif
        if (gone > 0.) c += vec3(1., .72, .36) * smoothstep(gone * 1.05 + .10, gone * 1.05, gg) * 1.2; gl_FragColor = vec4(c, 1.); }` });
}
// القاع: رمل شاطئ المتحف نفسه، بتموجه وأعشابه وحجارته، يعلو تحت الصدفة
const RISE = .64, mound = r => RISE * Math.exp(-((r / 1.62) ** 6)), roll = (x, z) => .10 * Math.sin(x * .55 + 1.3) * Math.sin(z * .47) + .05 * Math.sin(x * 1.3 - z * .9), floorAt = (x, z) => { const r = Math.hypot(x, z); return mound(r) + roll(x, z) * clamp((r - 2.6) / 3); };
function bed(U){
  const P = [], I = [], A = 72, B = 52, F = 34; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++){ const r = F * (j / B) ** 2.1, a = i / A * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; P.push(x, floorAt(x, z), z); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++){ const a = j * (A + 1) + i, b = a + A + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals();
  const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: { STEPS: 4 }, uniforms: U, vertexShader: VW,
    fragmentShader: `uniform float glow; uniform vec3 pw; varying vec3 w, n, l; ${SEA}
      float hs(vec2 p){ float q = fract((p.x * .80 + p.y * .60) * 2.7 + 1.5 * nt(p * .7) + .6 * nt(p * 2.1 + 5.)); q = pow(q, 1.3); return (.5 - .5 * cos(6.2832 * q)) * .020 * (.4 + .9 * nt(p * .5 + 2.)) + .0013 * nt(p * 24.); }
      void main(){ vec3 ev = cameraPosition - w; float dist = length(ev); vec3 d = -ev / dist; vec2 g = w.xz; float px = length(fwidth(g)), k = smoothstep(.10, .012, px); const float h = .010; float a = hs(g); vec3 N = normalize(normalize(n) * sign(n.y) + vec3(a - hs(g + vec2(h, 0.)), 0., a - hs(g + vec2(0., h))) / h * k);
        vec3 s = vec3(.95, .84, .64) * (.82 + .20 * nt(g * .34) + .07 * nt(g * 9.) * smoothstep(.10, .02, px)); float gr = hh(floor(g * 230.)); s *= 1. + (gr - .5) * .14 * smoothstep(.0032, .0010, px); s *= .94 + .12 * nt(g * 21.); s = mix(s, vec3(.98, .93, .84), step(.985, hh(floor(g * 60.) + 3.)) * smoothstep(.30, .16, length(fract(g * 60.) - .5)) * smoothstep(.012, .004, px) * .6);
        float wd = smoothstep(.56, .68, nt(g * .17 + 4.) * .62 + nt(g * .42) * .36 + .16 * nt(g * 2.3) - .08) * smoothstep(2.6, 4.2, length(l.xz)); s = mix(s, mix(vec3(.16, .34, .20), vec3(.36, .54, .26), nt(g * 3.1)) * (.7 + .7 * nt(g * vec2(11., 6.))), wd * .75);
        float ca = sunOn(w) * smoothstep(.40, .05, px), nl = max(dot(N, Lw), 0.) / Lw.y; float sh = 1. - .74 * smoothstep(1.30, .30, length((l.xz - vec2(-.10, -.08)) * vec2(.92, 1.06))); s *= (.66 + (.20 + 1.02 * ca) * nl * mix(.55, 1., sh)) * mix(.46, 1., sh); s *= vec3(1.10, 1.0, .93);
        s += vec3(.95, .62, .30) * glow * .30 / (1. + dot(w - pw, w - pw) * 1.6); vec3 c = haze(s, d, dist); c = rays(c, cameraPosition, d, dist); gl_FragColor = vec4(c, 1.); }` })); m.name = 'قاع'; return m;
}
// سطح الماء من تحته: نافذة سنيل، تُرى منها السماء والشمس والغيم مكسورة على الموج، وحولها مرآة تعكس القاع
function ceiling(U, steps){ const m = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: { STEPS: steps }, uniforms: U, vertexShader: VW,
  fragmentShader: `varying vec3 w, n, l; ${SEA} void main(){ vec3 d = w - cameraPosition; float dist = length(d); d /= dist; vec2 s = slope(w.xz) * smoothstep(34., 8., dist); vec3 N = normalize(vec3(s.x, -1., s.y)); vec3 r = reflect(d, N); r.y = -abs(r.y); float to = ${TOP.toFixed(1)} / max(-r.y, .12); vec2 g = w.xz + r.xz / max(-r.y, .12) * ${TOP.toFixed(1)}; vec3 sand = vec3(.95, .84, .64) * (.80 + .2 * nt(g * .34)) * (.58 + .55 * textureLod(CA, g / 2.9, 1.5).r * 6.), c = haze(sand, r, to);
      vec3 o = refract(d, N, 1.333); if (dot(o, o) > .1){ float ci = max(dot(d, -N), 0.), F = .02 + .98 * pow(1. - max(o.y, 0.), 5.); vec3 q = normalize(vec3(o.x, abs(o.y) + .004, o.z)), k = dusk(q); vec4 cl = cloud(q); k = mix(k, cl.rgb, cl.a * .85); float b = max(dot(q, m), 0.); k += vec3(1., .95, .82) * (pow(b, 900.) * 3. + pow(b, 60.) * .55 + pow(b, 9.) * .22); c = mix(k * vec3(.88, 1., .99), c, clamp(F, 0., 1.)); }
      c += vec3(.9, .98, .92) * pow(clamp(length(s) * 2.6, 0., 1.), 3.) * .22; c = mix(c * exp(-vec3(.46, .115, .058) * dist * .08), scat(d), 1. - exp(-max(dist - 3., 0.) * .062)); c = rays(c, cameraPosition, d, dist); gl_FragColor = vec4(c, 1.); }` })); m.position.y = TOP; m.name = 'سطح الماء'; return m; }
function deep(U, steps){ const m = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines: { STEPS: steps }, uniforms: U, vertexShader: VW, fragmentShader: `varying vec3 w, n, l; ${SEA} void main(){ vec3 d = normalize(w - cameraPosition); gl_FragColor = vec4(rays(scat(d), cameraPosition, d, 30.), 1.); }` })); m.renderOrder = 30; m.name = 'عمق'; return m; }
// عشب بحري يتمايل مع الموج، في خصل متفرقة حول الصدفة
function weed(U, n){ const g = new THREE.BufferGeometry(), P = [], I = [], S = 5; for (let i = 0; i <= S; i++){ const k = i / S, x = .012 * (1 - k * k * .85); P.push(-x, k, 0, x, k, 0); if (i < S){ const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: { STEPS: 4 }, uniforms: U, vertexShader: 'uniform float t; varying vec3 w; varying float k, s; void main(){ vec3 o = instanceMatrix[3].xyz; k = position.y; s = fract(o.x * 13.7 + o.z * 7.3); vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); float b = k * k; p.x += b * (.10 * sin(t * 1.1 + o.x * 1.7 + o.z) + .05 * sin(t * 2.3 + s * 20.)); p.z += b * (.07 * cos(t * .9 + o.z * 2.1) - .06); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; varying float k, s; ${SEA} void main(){ vec3 d = w - cameraPosition; float dist = length(d); d /= dist; vec3 c = mix(vec3(.12, .30, .14), mix(vec3(.38, .66, .26), vec3(.60, .70, .30), s), k) * (.66 + .75 * sunOn(w) * (.4 + .6 * k)); gl_FragColor = vec4(haze(c, d, dist), 1.); }` }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(); let sd = 5; const R = () => { sd = Math.imul(sd ^ sd >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((sd ^ sd >>> 13) >>> 0) / 4294967296; };
  const C = [[-2.3, -.9], [2.5, -1.2], [-3.3, 1.2], [3.5, .9], [-1.6, -3.1], [1.9, -3.6], [-4.8, -2.4], [5.2, -2.7], [.3, -5.2], [-3.4, 3.8], [3.8, 3.6]]; for (let i = 0; i < n; i++){ const c = C[i % C.length], a = R() * TAU, r = .55 * Math.sqrt(R()), x = c[0] + Math.sin(a) * r, z = c[1] + Math.cos(a) * r, h = .28 + .50 * R(); E.set((R() - .5) * .35, R() * TAU, (R() - .5) * .35); m.setMatrixAt(i, M.compose(new THREE.Vector3(x, floorAt(x, z) - .02, z), q.setFromEuler(E), new THREE.Vector3(1 + R(), h, 1))); } m.frustumCulled = false; m.name = 'عشب'; return m; }
// فقاعات تصعد متمايلة
function bubbles(U, n){ const P = [], S = []; for (let i = 0; i < n; i++){ const a = Math.random() * TAU, r = 1 + Math.random() * 3.2; P.push(Math.sin(a) * r, 0, Math.cos(a) * r); S.push(Math.random(), .012 + .03 * Math.random() ** 2, .10 + .16 * Math.random()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, h: { value: 900 } }, vertexShader: 'attribute vec3 s; uniform float t, h; varying float o; void main(){ float k = fract(s.x + t * s.z / 4.5); vec3 p = position; p.y = k * 4.5; p.x += sin(t * 2. + s.x * 40.) * .05; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(s.y * h / -q.z, 1.5, 60.); o = smoothstep(0., .08, k) * smoothstep(1., .8, k); }', fragmentShader: 'varying float o; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d = dot(p, p); if (d > 1.) discard; float r = smoothstep(.45, .98, d), g = smoothstep(.16, .0, length(p - vec2(-.35, -.38))); gl_FragColor = vec4(vec3(.75, .95, 1.), o * (r * .55 + g * .9 + .05)); }' })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'فقاعات'; return m; }

export async function opening({ api, spawn, world, sounds, water }){
  const [m, map, poem] = await Promise.all([model('sadafa', { normals: true }), texture('assets/sadafa.webp'), ode(api.audio)]), G = new THREE.Group(); G.name = 'صدفة البداية';
  const mk = () => ({ ...water, t: time, glow: { value: 0 }, gone: { value: 0 }, pw: { value: new THREE.Vector3() } }), U = mk(), UR = mk(), fx = -Math.sin(spawn.yaw), fz = -Math.cos(spawn.yaw);
  // قطعة الصدفة: المصراع الأعلى هو الأسفل مقلوبًا حول المفصل
  const make = (u, all) => { const S = new THREE.Group(), v = skin(u, 'valve', map, !all), lo = new THREE.Mesh(m.valve.geometry, v), hi = new THREE.Mesh(m.valve.geometry, v), hinge = new THREE.Group(); hi.scale.y = -1; hinge.add(hi); S.add(lo, hinge); lo.name = hi.name = 'مصراع'; let gem = null; if (all){ gem = new THREE.Group(); const p = new THREE.Mesh(m.pearl.geometry, skin(u, 'pearl')), d = new THREE.Mesh(m.dad.geometry, skin(u, 'dad')); p.name = 'لؤلؤة'; d.name = 'ضاد'; gem.add(p, d); gem.position.set(0, -.06, .50); const r = new THREE.Mesh(m.reef.geometry, skin(u, 'reef')); r.name = 'مرجان'; S.add(gem, r); } return { S, hinge, gem }; };
  const A = make(U, true), B = make(UR, false), under = new THREE.Group(); G.add(under, B.S);
  // تحت الماء: الصدفة أمام الزائر وفتحتها إليه
  under.position.set(spawn.x + fx * FAR, 0, spawn.z + fz * FAR); under.rotation.y = spawn.yaw; A.S.position.y = RISE + .315; const steps = api.modest ? 4 : 8, sand = bed(U), dome = deep(U, steps), top = ceiling(U, steps), grass = weed(U, api.modest ? 260 : 620), bub = bubbles(U, api.modest ? 34 : 60); sand.position.z = .45; dome.position.set(0, 1, FAR); grass.position.z = .45; bub.position.z = .5; const halo = glows([[0, .86, .55, 1]], { color: '#ffc983', size: 2.6, power: .001 }); under.add(A.S, sand, top, dome, grass, bub, halo);
  const say = label('المس الصدفة', 1.05, { h: .24, color: '#fff0d2' }); say.position.set(0, 1.84, .45); const skip = label('تخطَّ', .42, { h: .15, color: '#bfe3ea', glow: false }); skip.position.set(1.42, 1.02, .95); skip.rotation.y = .38; under.add(say, skip);
  // هدف اللمس أوسع من الصدفة نفسها
  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); hit.scale.set(1, .5, 1); hit.position.set(0, 1.0, .48); hit.name = 'الصدفة'; hit.userData.act = { kind: 'button', run: () => tap() }; skip.userData.act = { kind: 'button', run: () => finish(true) }; under.add(hit);
  // وهي تحمل الزائر: يقف في وسطها، ومصراعها الأعلى وراءه كظهر العرش
  B.S.scale.setScalar(BIG); B.S.position.set(spawn.x - fx * .98, 0, spawn.z - fz * .98); B.S.rotation.y = spawn.yaw + Math.PI; B.hinge.rotation.x = -1.36; const puffs = glows(Array.from({ length: 22 }, (_, i) => { const a = i * 2.399, r = 9 + (i * 7.3) % 15; return [spawn.x + Math.sin(a) * r, 5 + (i * 11.7) % 30, spawn.z + Math.cos(a) * r, .7 + (i * .37) % 1]; }), { color: '#ffffff', size: 8, power: .13 }); puffs.name = 'غيم'; G.add(puffs);
  // نور اللؤلؤة يغمر العين
  const flash = new THREE.Mesh(new THREE.SphereGeometry(.35, 20, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; void main(){ gl_FragColor = vec4(1., .955, .86, k); }' })); flash.renderOrder = 980; flash.frustumCulled = false; flash.name = 'نور'; api.camera.add(flash);

  G.add(poem.mesh); let live = false, due = 0, tilt = 0, ask = 0;
  // البيت أمام الزائر فوق الصدفة، وينزل معه من السماء. وعلى الشاشة يتبع ميل النظر حتى لا يخرج منها
  const board = (dt, P) => { poem.update(dt); if (!poem.mesh.visible) return; poem.air = st === 'wait' || st === 'open' ? 0 : 1; const e = P.head, goal = api.xr ? .13 : clamp(api.camera.rotation.x + (st === 'wait' || st === 'open' ? .24 : .30), -.4, .62), far = 3.3; tilt = Math.abs(goal - tilt) > .6 ? goal : lerp(tilt, goal, 1 - Math.exp(-dt * 6)); poem.mesh.position.set(e.x + fx * far * Math.cos(tilt), e.y + far * Math.sin(tilt), e.z + fz * far * Math.cos(tilt)); poem.mesh.lookAt(e.x, e.y, e.z); };
  let st = 'wait', c = 0, hot = 0; const alt = v => { const P = api.player; P.rig.position.y = P.lift + v; P.rig.updateMatrixWorld(true); P.headWorld(); B.S.position.y = v + .315 * BIG - .015; };
  const show = () => { const b = st === 'wait' || st === 'open'; under.visible = b; world.visible = !b; B.S.visible = puffs.visible = st === 'fall' || st === 'land'; flash.visible = flash.material.uniforms.k.value > .002; };
  function begin(){ if (st !== 'wait' && st !== 'open' && api.audio.ctx){ api.audio.clear(); self.sounds(api.audio); } st = 'wait'; c = hot = 0; poem.hush(0); due = 1.5; ask = 0; U.glow.value = UR.gone.value = 0; flash.material.uniforms.k.value = 0; A.hinge.rotation.x = -.08; A.gem.position.y = -.06; say.visible = skip.visible = hit.visible = true; show(); }
  function tap(){ if (st !== 'wait') return; st = 'open'; c = 0; say.visible = skip.visible = hit.visible = false; const a = api.audio; a.burst?.(null, { f: 260, q: .8, g: .22, d: 1.1 }); [523, 659, 784, 1047, 1319].forEach((f, i) => a.tone?.(null, { f, g: .035, d: 1.5, echo: .8, delay: .35 + i * .22 })); }
  function up(){ st = 'fall'; c = 0; api.player.freeze(true); api.audio.clear(); sounds(api.audio); api.audio.burst?.(null, { f: 420, q: .35, g: .16, d: FALL * .8 }); if (!api.xr) api.player.look(spawn.yaw, -.36); alt(ALT); show(); }
  function finish(cut){ if (cut) poem.hush(.5); if (st === 'done') return; const was = st; st = 'done'; alt(0); api.player.freeze(false); if (was === 'wait' || was === 'open'){ api.audio.clear(); sounds(api.audio); } if (!api.xr) api.player.look(spawn.yaw, spawn.pitch, !cut); if (cut) flash.material.uniforms.k.value = Math.max(.9, flash.material.uniforms.k.value); show(); }
  const self = { group: G, begin, finish, get below(){ return st === 'wait' || st === 'open'; }, get active(){ return st !== 'done'; }, get state(){ return st; }, get voice(){ return poem; }, get targets(){ return st === 'wait' ? [skip, hit] : []; },
    // كل ما في البداية يُرسم مرة وراء الستارة، فلا تقف الصورة عند الفتح ولا عند النزول
    prime(v){ if (v){ for (const o of [under, world, B.S, puffs, flash, poem.mesh]) o.visible = true; } else show(); },
    walk: (x, z) => Math.hypot(x - spawn.x, z - spawn.z) < .7 ? 0 : null,
    sounds(A2){ live = true; A2.bed({ freq: 140, q: .5, gain: .32, rate: .07, sway: .5 }); A2.bed({ freq: 340, q: .7, gain: .10, rate: .13, sway: .7 }); A2.hum([98, 146.8, 220], .010); A2.every(1.2, 4, o => { for (let i = 0; i < 2 + Math.random() * 4; i++) A2.tone(o, { f: 420 + Math.random() * 500, g: .018, d: .09, bend: 1.9, delay: i * .09, echo: .4 }); }, () => [spawn.x + fx * 2 + Math.random() * 2 - 1, .5, spawn.z + fz * 2]); },
    // البيت آخر ما يُضبط: بعد أن يستقر ارتفاع الزائر في هذا الإطار
    update(dt, t, P){ self.step(dt, t, P); board(dt, P); },
    step(dt, t, P){
      const F = flash.material.uniforms.k; if (live && due > 0 && (due -= dt) <= 0 && st !== 'done') poem.say(); if (st === 'done'){ if (F.value > 0){ F.value = Math.max(0, F.value - dt * 1.3); flash.visible = F.value > .002; } return; } c += dt; A.gem.getWorldPosition(U.pw.value);
      if (st === 'wait'){ hot = lerp(hot, P.pointing === hit.userData.act ? 1 : 0, 1 - Math.exp(-dt * 6)); const b = .5 + .5 * Math.sin(t * 1.3); const v = poem.level; A.hinge.rotation.x = -(.07 + .035 * b + .13 * hot + .10 * v); U.glow.value = .30 + .16 * b + .45 * hot + .75 * v; say.position.y = 1.84 + .018 * Math.sin(t * 1.3); ask = lerp(ask, live && due <= 0 && (!poem.on || poem.time > HINT) ? 1 : 0, 1 - Math.exp(-dt * 2.5)); say.material.opacity = (.78 + .22 * b) * ask; halo.material.uniforms.a.value = .10 + .10 * hot + .16 * v; }
      else if (st === 'open'){ const k = soft(0, 1.9, c); A.hinge.rotation.x = -lerp(.2, 1.42, k); A.gem.position.y = -.06 + .20 * soft(.5, 2.2, c); U.glow.value = .5 + 1.9 * soft(.3, 2.3, c); halo.material.uniforms.a.value = .2 + 1.1 * soft(.4, 2.2, c); F.value = soft(1.35, OPEN - .15, c); flash.visible = F.value > .002; if (c > OPEN){ if (api.reduced){ up(); finish(true); F.value = 1; } else up(); } }
      else if (st === 'fall'){ const k = glide((c - HOLD) / FALL); F.value = 1 - soft(.15, 1.9, c); flash.visible = F.value > .002; alt(ALT * (1 - k)); if (!api.xr) P.look(spawn.yaw, lerp(-.36, spawn.pitch, soft(.35, 1, (c - HOLD) / FALL)), true); if (c > HOLD + FALL){ st = 'land'; c = 0; api.audio.step?.('marble'); [784, 988, 1175].forEach((f, i) => api.audio.tone?.(null, { f, g: .028, d: 1.2, echo: .8, delay: i * .14 })); P.freeze(false); } }
      else { alt(0); UR.gone.value = soft(0, 1, c / LAND); if (c > LAND){ st = 'done'; show(); } } },
    dispose(){ poem.dispose(); flash.removeFromParent(); flash.geometry.dispose(); flash.material.dispose(); } };
  begin(); return self;
}
