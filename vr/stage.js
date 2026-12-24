// خشبة المسرح في الدور الثلاث: حوض مرفوع تحت الشاشة يعكسها ويعكس المكان، وشلال، ومرايا، وبلور الثريات. كلها حية فتتغير مع زاوية النظر
import * as THREE from 'three';
import { ENV, HDR, NOISE, VS } from './luxe.js';
import { time, small, TAU } from './kit.js';
export const TOP = 1.63 - 2.5;                                       // ارتفاع سطح الحوض، ومعه يُحسب انعكاس الشاشة
const KIND = {
  // ماء دار الغيث: مطر ودوائر تتسع، ولون فيروزي في العمق
  rain: `vec2 d = drop(w.xz) * (.05 + .13 * lv) + vec2(n(w.xz * 3. + t * .5) - .5, n(w.xz * 3. + 7. - t * .4) - .5) * .055; vec3 base = vec3(.012, .115, .125) * (.6 + .5 * n(w.xz * 1.6 + d * 3.)) * (.45 + .6 * lamp); float lo = .34;`,
  // حبر سينما النون: أسود ساكن كالمرآة، تمر فيه موجة بطيئة
  ink: `vec2 d = vec2(n(w.xz * 1.1 + t * .16) - .5, n(w.xz * 1.1 + 9. - t * .13) - .5) * .018 + drop(w.xz * .45 + 3.) * .010; vec3 base = vec3(.006, .007, .022); float lo = .58;`,
  // غدير الجواء: ماء داكن يحركه هواء الليل، وعليه وهج النار
  oasis: `vec2 d = vec2(n(w.xz * 3.4 + vec2(t * .5, 0.)) - n(w.xz * 3.4 + vec2(0., t * .45) + 3.), n(w.xz * 3.1 - vec2(t * .4, 0.)) - n(w.xz * 3.1 + 9.)) * .030; vec3 base = vec3(.010, .040, .055) * (.5 + .5 * lamp) + vec3(1., .42, .10) * .05 * smoothstep(3.5, 6.6, abs(w.x)); float lo = .36;` };
export function basin(kind, F, E, { lv, op, gain, W = 8.68 }){
  const N = 40, P = [], I = []; for (let i = 0; i <= N; i++){ const x = -W + 2 * W * i / N; P.push(x, TOP, -8.93, x, TOP, 1 - Math.sqrt(14.97 ** 2 - x * x)); if (i < N){ const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...E, tI: F.tI, tJ: F.tJ, tC: F.tC, uA: F.uA, uB: F.uB, K: F.K, uMix: F.uMix, uOn: F.uOn, uText: F.uText, t: time, lv, op, gain }, vertexShader: VS,
    fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${NOISE} uniform sampler2D tI, tJ, tC; uniform vec3 uA, uB; uniform float K, uMix, uOn, uText, t, lv, op, gain;
      vec3 scr(vec2 q){ vec2 a = vec2(uA.x + (q.x - .5) * uA.z, 1. - uA.y + (q.y - .5) * uA.z * K), b = vec2(uB.x + (q.x - .5) * uB.z, 1. - uB.y + (q.y - .5) * uB.z * K); vec3 c = mix(texture2D(tI, a).rgb, texture2D(tJ, b).rgb, uMix) * uOn; vec4 k = texture2D(tC, q); return c * (1. - k.a * uText) + k.rgb * uText; }
      vec2 drop(vec2 p){ vec2 o = vec2(0.); for (int i = 0; i < 2; i++){ float s = i == 0 ? 1.1 : 1.9; vec2 q = p * s + float(i) * 7.3, id = floor(q), f = fract(q) - .5; float r = h(id), tt = fract(t * (.5 + .4 * r) + r * 9.), d = length(f - (vec2(h(id + 3.), h(id + 5.)) - .5) * .5); o += normalize(f + 1e-4) * sin((d - tt * .55) * 46.) * exp(-abs(d - tt * .55) * 16.) * (1. - tt); } return o; }
      void main(){ ${KIND[kind]} vec3 e = normalize(cameraPosition - w), N = normalize(vec3(d.x, 1., d.y)), r = reflect(-e, N); r.y = abs(r.y); if (cameraPosition.y < w.y) discard;
        vec2 o = w.xz - vec2(0., 1.); float a = dot(r.xz, r.xz), b = dot(o, r.xz), c = dot(o, o) - 225., s = (-b + sqrt(max(b * b - a * c, 0.))) / max(a, 1e-4); vec3 p = w + r * s; vec2 q = vec2(atan(p.x, 1. - p.z) / 1.186824 + .5, (p.y + .75) / 9.25);
        float edge = mix(-.004, .585, clamp(op * 1.25, 0., 1.)), in1 = smoothstep(edge + .004, edge - .004, abs(atan(p.x, 1. - p.z))) * smoothstep(-.005, .01, q.y) * smoothstep(1., .985, q.y) * step(r.z, 0.);
        float f = lo + (1. - lo) * pow(1. - max(dot(e, N), 0.), 2.2), sp = pow(max(0., length(d) * 9. - .25), 2.); vec3 env = pow(film(rflx(r, .6) * k * 1.25), vec3(1. / 2.2)), img = mix(env, min(pow(scr(clamp(q + vec2(0., d.y * .9), 0., 1.)), vec3(mix(1., .82, gain))) * mix(.96, 1.5, gain), 1.), in1);
        vec3 col = mix(base, img, f) + vec3(1., .88, .66) * sp * .10; gl_FragColor = vec4(col, .985); }` }));
  m.renderOrder = 2; m.frustumCulled = false; m.name = 'حوض المسرح'; return m;
}
// ماء رقيق ينزل من حافة الحوض إلى الساقية
export function cascade(lv){ const m = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 1.95).translate(0, TOP - .93, -8.70), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, lv }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform float t, lv; ${NOISE} void main(){ float y = 1. - u.y, v = sqrt(y + .02); float s = n(vec2(u.x * 130., v * 5. - t * 2.6)) * .6 + .4 * n(vec2(u.x * 46., v * 9. - t * 3.4)), a = smoothstep(.38, .86, s) * (.35 + .3 * y) + .10; a += smoothstep(.90, 1., y) * .45 * n(vec2(u.x * 60., t * 5.)); a *= smoothstep(0., .02, u.x) * smoothstep(1., .98, u.x) * (.75 + .5 * lv); gl_FragColor = vec4(mix(vec3(.55, .86, .90), vec3(1., .96, .86), s), a * .72); }` })); m.renderOrder = 3; m.name = 'شلال الدار'; return m; }
// مرايا عتيقة: [س، ع، ص، زاوية، عرض، أسفل، أعلى]
export function mirrors(E, list){
  const G = new THREE.Group(), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${NOISE} void main(){ vec3 e = normalize(cameraPosition - w), N = normalize(nn); if (dot(N, e) < 0.) N = -N; float a = n(w.zy * 2.2 + n(w.zy * 5.) * 1.4), old = smoothstep(.62, .95, a); N = normalize(N + (vec3(n(w.yz * 1.7), n(w.zy * 1.9 + 4.), n(w.yz * 2.1 + 8.)) - .5) * .012); vec3 r = reflect(-e, N), c = rflx(r, .2 + 2.4 * old) * mix(vec3(.86, .88, .97), vec3(.62, .50, .36), old * .7); float f = pow(1. - max(dot(N, e), 0.), 4.); gl_FragColor = vec4(pow(film(c * k * (.92 + .5 * f)), vec3(1. / 2.2)), 1.); }` });
  for (const [x, y0, z, ry, W, a, b] of list){ const h = W / 2 - .02, sp = b - W * .42, S = new THREE.Shape(); S.moveTo(-h, a); S.lineTo(h, a); S.lineTo(h, sp); S.quadraticCurveTo(h, sp + (b - sp) * .62, 0, b - .02); S.quadraticCurveTo(-h, sp + (b - sp) * .62, -h, sp); const m = new THREE.Mesh(new THREE.ShapeGeometry(S, 10), mat); m.position.set(x, -y0, z); m.rotation.y = ry; m.name = 'مرآة'; G.add(m); } return G;
}
// بلور الثريا: خيوط تتدلى من كل طوق وتتقوس بين الأطواق، وكل حبة تكسر ضوء المكان
export function crystals(E, tiers, y0, z){
  const L = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), put = (x, y, zz, s, a) => L.push(M.compose(P.set(x, y - y0, zz + z), q.setFromAxisAngle(Y, a), S.set(s, s * 1.75, s)).clone());
  tiers.forEach(([r, h], i) => { const n = Math.round(r * (small ? 14 : 22)); for (let k = 0; k < n; k++){ const a = k / n * TAU, m = 2 + (k % 3 === 0 ? 2 : k % 2); for (let j = 0; j < m; j++) put(r * Math.cos(a), h - .24 - j * .17, r * Math.sin(a), j === m - 1 ? .075 : .045, a * 3 + j); }
    const nx = tiers[i + 1]; if (nx) for (let k = 0; k < (small ? 10 : 18); k++){ const a = k / (small ? 10 : 18) * TAU; for (let j = 1; j < 9; j++){ const v = j / 9, R = r + (nx[0] - r) * v; put(R * Math.cos(a), h + (nx[1] - h) * v - .42 * Math.sin(Math.PI * v), R * Math.sin(a), .042, a + j); } } });
  for (let j = 0; j < 7; j++) put(0, tiers[0][1] - .75 - j * .22, 0, .16 - .015 * j, j);
  const I = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.ShaderMaterial({ uniforms: { ...E, t: time }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; uniform float t; ${ENV} ${HDR} ${NOISE} void main(){ vec3 e = normalize(cameraPosition - w), N = normalize(nn), r = reflect(-e, N), g = refract(-e, N, .66); float f = pow(1. - max(dot(N, e), 0.), 3.), s = pow(.5 + .5 * sin(dot(N, e) * 34. + h(floor(w.xz * 23.) + floor(w.y * 9.)) * 6.28 + t * .9), 22.); vec3 c = rflx(r, 1.2) * (.7 + .8 * f) + vec3(rflx(g, 1.4).r * 1.08, rflx(g + .02, 1.4).g, rflx(g + .04, 1.4).b * 1.12) * .8 + vec3(1., .93, .80) * s * (.10 + .55 * lamp) / k * 2.2; gl_FragColor = vec4(pow(film(c * k), vec3(1. / 2.2)), 1.); }` }), L.length); L.forEach((m, i) => I.setMatrixAt(i, m)); I.computeBoundingSphere(); I.name = 'بلور'; return I;
}
