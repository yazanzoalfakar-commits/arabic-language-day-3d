// انعكاس الماء والأرض، والرخام الحي: تستعمله غرفة الشكر وعبر العصور والسينما. لا يغيّر شيئًا في الملفات المشتركة
// الصورة المقلوبة هنا تُحسب في الخامة نفسها لا بقلب الجسم، فيبقى لمعان الذهب فيها صحيحًا، وتبهت كلما ابتعد ما ينعكس
import * as THREE from 'three';
import { time } from './kit.js';
import { ENV, HDR, NOISE, VS } from './luxe.js';

const f1 = v => Number(v).toFixed(4);
const HIT = y => `vec3 _r = vec3(w.x, ${f1(2 * y)} - w.y, w.z) - cameraPosition; vec2 _h = cameraPosition.xz + _r.xz * ((${f1(y)} - cameraPosition.y) / min(_r.y, -1e-4));`;
// خامة الصورة: y ارتفاع السطح، وinside شرط بلغة الخامة على نقطة السطح _h، وfade سرعة البهتان مع الارتفاع
function twin(m, { y, inside, fade, wobble, mist }){
  const eye = `vec3(cameraPosition.x, ${f1(2 * y)} - cameraPosition.y, cameraPosition.z)`, cut = `if (w.y < ${f1(y + .012)}) discard; ${HIT(y)} ${inside ? `if (!(${inside})) discard;` : ''}`, end = `{ float _f = exp(-max(w.y - ${f1(y)}, 0.) * ${f1(fade)}); gl_FragColor.rgb = mix(vec3(${mist.map(f1).join(', ')}), gl_FragColor.rgb, _f); }`;
  const mv = `p.y = ${f1(2 * y)} - p.y; ${wobble ? `{ float _k = clamp((w.y - ${f1(y)}) * ${f1(wobble)}, 0., .05); p.x += _k * (sin(p.z * 3.1 + _t * .9) + .5 * sin(p.y * 5.3 - _t * 1.3)); p.z += _k * cos(p.x * 2.7 - _t * .8); }` : ''}`;
  let o;
  if (m.isShaderMaterial && m.vertexShader === VS){ const i = m.fragmentShader.lastIndexOf('}'), fs = m.fragmentShader.slice(0, i).replace(/cameraPosition/g, eye).replace('void main(){', `void main(){ ${cut.replace(/cameraPosition/g, 'EYE_')} `).replace(/EYE_/g, 'cameraPosition') + end + ' }';
    o = new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, _t: time }, vertexShader: 'uniform float _t;\n' + VS.replace('gl_Position =', `${mv} gl_Position =`), fragmentShader: fs });
  } else { const map = m.map || null, c = m.color || new THREE.Color(1, 1, 1), op = m.transparent; o = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, c: { value: c }, _t: time }, vertexShader: 'uniform float _t;\n' + VS.replace('attribute vec2 uv1; ', '').replace('q = uv1; ', 'q = uv; ').replace('nn = mat3(modelMatrix) * mat3(IM) * normal; ', 'nn = vec3(0.); ').replace('gl_Position =', `${mv} gl_Position =`),
      fragmentShader: `varying vec2 u, q; varying vec3 w, nn; uniform sampler2D map; uniform vec3 c; void main(){ ${cut} vec4 k = ${map ? 'texture2D(map, u)' : 'vec4(1.)'}; ${op ? 'if (k.a < .03) discard;' : ''} gl_FragColor = vec4(pow(k.rgb * c, vec3(.4545)), ${op ? 'k.a' : '1.'}); ${end} }` });
    if (op){ o.blending = THREE.CustomBlending; o.depthWrite = false; } }
  o.side = THREE.DoubleSide; o.polygonOffset = true; o.polygonOffsetFactor = -1; o.polygonOffsetUnits = -4; return o;
}
// نسخة مقلوبة تحت السطح: الأشكال نفسها بلا نسخ في الذاكرة. live ما يتحرك منها
export function under(root, objs, { y = 0, inside = '', fade = .3, wobble = 0, mist = [0, 0, .004], order = -19, live = [] } = {}){
  root.updateMatrixWorld(true); const G = new THREE.Group(), T = new Map(), F = []; G.name = 'صورة مقلوبة'; const o = { y, inside, fade, wobble, mist };
  const add = (s, moves) => s.traverse(q => { if (!q.isMesh || !q.visible || q.material.colorWrite === false || q.material.blending === THREE.AdditiveBlending) return; if (q.material.isShaderMaterial && q.material.vertexShader !== VS) return; if (!T.has(q.material)) T.set(q.material, twin(q.material, o)); const c = q.isInstancedMesh ? new THREE.InstancedMesh(q.geometry, T.get(q.material), q.count) : new THREE.Mesh(q.geometry, T.get(q.material)); if (q.isInstancedMesh) c.instanceMatrix = q.instanceMatrix; c.matrixAutoUpdate = false; c.matrix.copy(q.matrixWorld); c.frustumCulled = false; c.renderOrder = order + (q.material.transparent ? .5 : 0); c.name = 'صورة ' + q.name; G.add(c); if (moves) F.push([q, c]); });
  objs.forEach(s => add(s, false)); live.forEach(s => add(s, true)); root.add(G); return { G, update(){ for (const [q, c] of F){ c.matrix.copy(q.matrixWorld); c.matrixWorldNeedsUpdate = true; } } };
}
export const N3 = 'float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973) * 7.13); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + 1.), f.x), f.y), f.z); }';
// بركة ساكنة: ما تحتها صورة مقلوبة، وعلى سطحها تموج خفيف، وكل فانوس يكسر ضوءه عليها. lamps: [x, y, z, w] مواضع الفوانيس
export function pond(R, y, lamps, { shape = 'circle', deep = [.004, .014, .034], glow = [1, .66, .30], base = .56 } = {}){
  const n = lamps.length, g = shape === 'hex' ? new THREE.CircleGeometry(R, 6) : new THREE.CircleGeometry(R, 72); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, depthWrite: true, uniforms: { t: time, L: { value: lamps.map(l => new THREE.Vector3(l[0], l[1], l[2])) } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 L[${n}]; ${NOISE}
      float hgt(vec2 p){ return n(p * 2.3 + vec2(t * .11, -t * .07)) * .60 + n(p * 5.7 - vec2(t * .16, t * .13)) * .28 + n(p * 13. + vec2(-t * .22, t * .19)) * .12; }
      vec2 ring(vec2 p){ vec2 o = vec2(0.); for (int i = 0; i < 2; i++){ float T = t * .16 + float(i) * .5, c = floor(T), f = fract(T); vec2 q = p - (vec2(h(vec2(c, 3. + float(i))), h(vec2(c, 7. + float(i)))) - .5) * ${f1(R * 1.2)}; float d = length(q); o += q / max(d, .02) * sin((d - f * 1.5) * 34.) * exp(-abs(d - f * 1.5) * 9.) * (1. - f) * (1. - f); } return o; }
      void main(){ vec2 p = w.xz; float e0 = .012, a = hgt(p); vec2 d = vec2(hgt(p + vec2(e0, 0.)) - a, hgt(p + vec2(0., e0)) - a) / e0 * .020 + ring(p) * .020; vec3 e = normalize(cameraPosition - w), N = normalize(vec3(-d.x, 1., -d.y)), r = reflect(-e, N);
        float f = pow(clamp(1. - dot(e, N), 0., 1.), 3.5), F = ${f1(base)} + (1. - ${f1(base)}) * f; vec3 s = vec3(0.); for (int i = 0; i < ${n}; i++){ vec3 v = L[i] - w; float D = dot(v, v); v *= inversesqrt(D); float c = max(dot(r, v), 0.), z = pow(c, 1400.) * 1.6 + pow(c, 90.) * .055; s += z / (1. + D * .03); }
        vec3 col = vec3(${deep.map(f1).join(', ')}) * (.8 + .5 * a) * 4.; vec3 lit = vec3(${glow.map(f1).join(', ')}) * s * F; float A = 1. - F; gl_FragColor = vec4(pow(col, vec3(.4545)) * .55 * A + lit, A); }` }));
  m.position.y = y; m.renderOrder = -17; m.name = 'بركة'; return m;
}
// ذهب وخشب مذهّب فوق صورة مخبوزة جاهزة: لونه ونوره من الصورة، ولمعانه من المكان. bark لجذع محفور بألياف
export function gild(E, map, { bark = false, base = .95, tone = [1, .775, .32] } = {}){
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E, m: { value: map } }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${N3} uniform sampler2D m; void main(){ vec3 e = normalize(cameraPosition - w), N = normalize(nn), fw = fwidth(w); if (dot(N, e) < 0.) N = -N; float g0 = max(fw.x, max(fw.y, fw.z)), nr = smoothstep(.010, .002, g0), s1 = n3(w * vec3(210., 34., 210.)) - .5, dent = n3(w * 6.) - .5;
    ${bark ? 'float md = smoothstep(.05, .01, g0); vec3 fb = vec3(n3(w * vec3(22., 3.2, 22.)), n3(w * vec3(9., 9., 9.) + 5.), n3(w * vec3(22., 3.2, 22.) + 11.)) - .5; N = normalize(N + fb * .30 * md + s1 * .08 * nr); float gro = smoothstep(.25, .62, n3(w * vec3(22., 3.2, 22.)));' : 'N = normalize(N + vec3(s1, s1 * .4, -s1) * .015 * nr + dent * .012); float gro = 1.;'}
    vec3 b = texture2D(m, u).rgb; float lu = dot(b, vec3(.3, .6, .1)), ao = smoothstep(.0, .22, lu) * .8 + .2, f = pow(clamp(1. - dot(N, e), 0., 1.), 5.); ${bark ? 'ao *= mix(1., .60 + .40 * gro, md);' : ''} float gd = ${bark ? '1.' : 'smoothstep(.22, .55, (max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b))) / max(max(b.r, max(b.g, b.b)), .02)) * step(b.b, b.r)'}; vec3 au = mix(vec3(${tone.map(f1).join(', ')}), vec3(.97, .71, .26), dent + .5), er = rflx(reflect(-e, N), ${bark ? '3.4' : '2.6'} + dent * .4), g = mix(vec3(dot(er, vec3(.3, .6, .1))), er, .3) * mix(mix(vec3(.30), au, gd), vec3(1., .92, .80), f) * ${bark ? '1.9' : '1.5'} * ao + rflx(N, 5.) * mix(vec3(.30), au, gd) * ${bark ? '.6' : '.35'} * ao; vec3 c = mix(vec3(lu), b, .80) * ${f1(base)} * ${bark ? 'mix(1., .78 + .40 * gro, md)' : '1.'} + film(g * k); c = max(mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1. + .28 * gd), vec3(0.)); gl_FragColor = vec4(pow(min(c, 1.), vec3(1. / 2.2)), 1.); }` });
}
// ما ينعكس من الجدران والأبواب على أرض غرفة مستديرة، من الصورة المكعبة وحدها: بلا مثلثات زائدة
export function skirt(E, R, y = 0){
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...E }, vertexShader: VS.replace('attribute vec2 uv1; ', '').replace('q = uv1; ', 'q = uv; '), fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${NOISE} void main(){ vec3 e = normalize(cameraPosition - w), N = normalize(vec3((n(w.xz * 1.7) - .5) * .010, 1., (n(w.zx * 1.9 + 7.) - .5) * .010)); float d = ${f1(R)} - length(w.xz); vec3 c = rflx(reflect(-e, N), .4 + smoothstep(1., 7., d) * 2.2); gl_FragColor = vec4(pow(min(c * k, 1.), vec3(1. / 2.2)), 1.); }` }));
  m.position.y = y; m.renderOrder = -21; m.name = 'صورة الأبواب في الأرض'; return m;
}
// ما ينعكس على رخام الدار المنخفض: من الصورة المكعبة، بلا رسم المكان مرة ثانية
export function wade(E, y){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(29, 11).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...E }, vertexShader: VS.replace('attribute vec2 uv1; ', '').replace('q = uv1; ', 'q = uv; '), fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} void main(){ vec3 e = normalize(cameraPosition - w); gl_FragColor = vec4(pow(film(rflx(reflect(-e, vec3(0., 1., 0.)), .8) * k), vec3(1. / 2.2)), 1.); }` }));
  m.position.set(0, y - .001, -10); m.renderOrder = -21; m.name = 'صورة الدار في الرخام'; return m;
}
