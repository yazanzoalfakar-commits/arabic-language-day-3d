// انعكاس الماء والأرض، والرخام الحي: تستعمله غرفة الشكر وعبر العصور والسينما. لا يغيّر شيئًا في الملفات المشتركة
// الصورة المقلوبة هنا تُحسب في الخامة نفسها لا بقلب الجسم، فيبقى لمعان الذهب فيها صحيحًا، وتبهت كلما ابتعد ما ينعكس
import * as THREE from 'three';
import { time } from './kit.js';
import { ENV, HDR, NOISE, VS } from './luxe.js';

const f1 = v => Number(v).toFixed(4);
const HIT = y => `vec3 _r = vec3(w.x, ${f1(2 * y)} - w.y, w.z) - cameraPosition; vec2 _h = cameraPosition.xz + _r.xz * ((${f1(y)} - cameraPosition.y) / min(_r.y, -1e-4));`;
// خامة الصورة: y ارتفاع السطح، وinside شرط بلغة الخامة على نقطة السطح _h، وfade سرعة البهتان مع الارتفاع
function twin(m, { y, inside, fade, wobble, mist }){
  const src = m.userData.plain || m.fragmentShader, eye = `vec3(cameraPosition.x, ${f1(2 * y)} - cameraPosition.y, cameraPosition.z)`, cut = inside ? `if (w.y < ${f1(y + .012)}) discard; ${HIT(y)} if (!(${inside})) discard;` : '', end = `{ float _f = exp(-max(w.y - ${f1(y)}, 0.) * ${f1(fade)}); gl_FragColor.rgb = mix(vec3(${mist.map(f1).join(', ')}), gl_FragColor.rgb, _f); }`;
  const mv = `p.y = ${f1(2 * y)} - ${inside ? 'p.y' : `max(p.y, ${f1(y + .006)}) - (w.y < ${f1(y - .02)} || (abs(nn.y) > .9 * length(nn) && length(nn) > 0. && w.y < ${f1(y + .04)}) ? .15 : 0.)`}; ${wobble ? `{ float _k = clamp((w.y - ${f1(y)}) * ${f1(wobble)}, 0., .05); p.x += _k * (sin(p.z * 3.1 + _t * .9) + .5 * sin(p.y * 5.3 - _t * 1.3)); p.z += _k * cos(p.x * 2.7 - _t * .8); }` : ''}`;
  let o;
  if (m.isShaderMaterial && m.vertexShader === VS){ const i = src.lastIndexOf('}'), fs = src.slice(0, i).replace(/cameraPosition/g, eye).replace('void main(){', `void main(){ ${cut.replace(/cameraPosition/g, 'EYE_')} `).replace(/EYE_/g, 'cameraPosition') + end + ' }';
    o = new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, _t: time }, vertexShader: 'uniform float _t;\n' + VS.replace('gl_Position =', `${mv} gl_Position =`), fragmentShader: fs });
  } else { const map = m.map || null, c = m.color || new THREE.Color(1, 1, 1), op = m.transparent; o = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, c: { value: c }, _t: time }, vertexShader: 'uniform float _t;\n' + VS.replace('attribute vec2 uv1; ', '').replace('q = uv1; ', 'q = uv; ').replace('nn = mat3(modelMatrix) * mat3(IM) * normal; ', 'nn = vec3(0.); ').replace('gl_Position =', `${mv} gl_Position =`),
      fragmentShader: `varying vec2 u, q; varying vec3 w, nn; uniform sampler2D map; uniform vec3 c; void main(){ ${cut} vec4 k = ${map ? 'texture2D(map, u)' : 'vec4(1.)'}; ${op ? 'if (k.a < .03) discard;' : ''} gl_FragColor = vec4(pow(k.rgb * c, vec3(.4545)), ${op ? 'k.a' : '1.'}); ${end} }` });
    if (op){ o.blending = THREE.CustomBlending; o.depthWrite = false; } }
  o.side = THREE.DoubleSide; o.polygonOffset = true; o.polygonOffsetFactor = -1; o.polygonOffsetUnits = -4; return o;
}
// نسخة مقلوبة تحت السطح: الأشكال نفسها بلا نسخ في الذاكرة. live ما يتحرك منها
export function under(root, objs, { y = 0, inside = '', fade = .3, wobble = 0, mist = [0, 0, .004], order = -19, live = [] } = {}){
  root.updateMatrixWorld(true); const G = new THREE.Group(), T = new Map(), F = []; let nth = 0; G.name = 'صورة مقلوبة'; const o = { y, inside, fade, wobble, mist };
  const add = (s, moves) => s.traverse(q => { if (!q.isMesh || !q.visible || q.material.colorWrite === false || q.material.blending === THREE.AdditiveBlending) return; if (q.material.isShaderMaterial && q.material.vertexShader !== VS) return; if (!T.has(q.material)) T.set(q.material, twin(q.material, o)); const c = q.isInstancedMesh ? new THREE.InstancedMesh(q.geometry, T.get(q.material), q.count) : new THREE.Mesh(q.geometry, T.get(q.material)); if (q.isInstancedMesh) c.instanceMatrix = q.instanceMatrix; c.matrixAutoUpdate = false; c.matrix.copy(q.matrixWorld); c.frustumCulled = false; if (!q.isInstancedMesh && !moves && !wobble){ q.geometry.boundingSphere || q.geometry.computeBoundingSphere(); const B = q.geometry.boundingSphere.clone().applyMatrix4(q.matrixWorld); B.center.y = 2 * y - B.center.y; c.boundingSphere = B.applyMatrix4(q.matrixWorld.clone().invert()); c.frustumCulled = true; } c.renderOrder = order + (q.material.transparent ? .5 : 0) + Math.min(nth++, 400) * .001; c.name = 'صورة ' + q.name; G.add(c); if (moves) F.push([q, c]); });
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
// خامة ومعها نسخة خفيفة لصورتها في الأرض: PLAIN يحذف ما لا تراه العين هناك (الانعكاس والعروق والحبيبات)
const light = m => { m.userData.plain = '#define PLAIN\n' + m.fragmentShader; return m; };
// ذهب وخشب مذهّب فوق صورة مخبوزة جاهزة: لونه ونوره من الصورة، ولمعانه من المكان. bark لجذع محفور بألياف
export function gild(E, map, { bark = false, base = .95, tone = [1, .775, .32] } = {}){
  return light(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E, m: { value: map } }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${N3} uniform sampler2D m; void main(){ 
#ifdef PLAIN
{ vec3 b0 = texture2D(m, u).rgb; float g0 = smoothstep(.22, .55, (max(b0.r, max(b0.g, b0.b)) - min(b0.r, min(b0.g, b0.b))) / max(max(b0.r, max(b0.g, b0.b)), .02)) * step(b0.b, b0.r); gl_FragColor = vec4(pow(mix(b0, b0 * vec3(1.25, 1.2, .9) + vec3(.10, .055, .012), g0), vec3(1. / 2.2)), 1.); }
#else
vec3 e = normalize(cameraPosition - w), N = normalize(nn), fw = fwidth(w); if (dot(N, e) < 0.) N = -N; float g0 = max(fw.x, max(fw.y, fw.z)), nr = smoothstep(.010, .002, g0), s1 = n3(w * vec3(210., 34., 210.)) - .5, dent = n3(w * 6.) - .5;
    ${bark ? 'float md = smoothstep(.05, .01, g0); vec3 fb = vec3(n3(w * vec3(22., 3.2, 22.)), n3(w * vec3(9., 9., 9.) + 5.), n3(w * vec3(22., 3.2, 22.) + 11.)) - .5; N = normalize(N + fb * .30 * md + s1 * .08 * nr); float gro = smoothstep(.25, .62, n3(w * vec3(22., 3.2, 22.)));' : 'N = normalize(N + vec3(s1, s1 * .4, -s1) * .015 * nr + dent * .012); float gro = 1.;'}
    vec3 b = texture2D(m, u).rgb; float lu = dot(b, vec3(.3, .6, .1)), ao = smoothstep(.0, .22, lu) * .8 + .2, f = pow(clamp(1. - dot(N, e), 0., 1.), 5.); ${bark ? 'ao *= mix(1., .60 + .40 * gro, md);' : ''} float gd = ${bark ? '1.' : 'smoothstep(.22, .55, (max(b.r, max(b.g, b.b)) - min(b.r, min(b.g, b.b))) / max(max(b.r, max(b.g, b.b)), .02)) * step(b.b, b.r)'}; vec3 au = mix(vec3(${tone.map(f1).join(', ')}), vec3(.97, .71, .26), dent + .5), er = rflx(reflect(-e, N), ${bark ? '3.4' : '2.6'} + dent * .4), g = mix(vec3(dot(er, vec3(.3, .6, .1))), er, .3) * mix(mix(vec3(.30), au, gd), vec3(1., .92, .80), f) * ${bark ? '1.9' : '1.5'} * ao + rflx(N, 5.) * mix(vec3(.30), au, gd) * ${bark ? '.6' : '.35'} * ao; vec3 c = mix(vec3(lu), b, .80) * ${f1(base)} * ${bark ? 'mix(1., .78 + .40 * gro, md)' : '1.'} + film(g * k); c = max(mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1. + .28 * gd), vec3(0.)); gl_FragColor = vec4(pow(min(c, 1.), vec3(1. / 2.2)), 1.); 
#endif
}` }));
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
// جدران عبر العصور: نورها وظلها من الصورة المخبوزة، ونقشها ورخامها يُحسبان في مكانهما فيبقيان حادين من قريب.
// المشاهد وراء الأبواب والأقمار تبقى من الصورة كما هي. q9 موضع النقطة في بابها بمقاس بلندر: س عن وسط الباب، والارتفاع، والبعد عن الجدار
const STAR8 = 'float star8(vec2 p){ p = abs(p); return min(max(p.x, p.y), (p.x + p.y) * .7071); }';
export function eraWall(E, map, girih, lace, S, R, lite){
  return light(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E, m: { value: map }, gi: girih, la: lace }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${NOISE} ${STAR8} uniform sampler2D m, gi, la;
    vec3 marble(vec3 p){
#ifdef PLAIN
return vec3(.72, .63, .50);
#endif
 vec2 a = vec2(p.x * .8 + p.z * .6 + p.y * .35, p.y * .75 - p.x * .3 + p.z * .2) * 1.7; float v = n(a + n(a * 2.1) * 1.9) * .7 + n(a * 4.3) * .3, t = n(a * .7 + 5.); return mix(mix(vec3(.80, .72, .60), vec3(.66, .56, .43), t), vec3(.30, .23, .16), smoothstep(.040, .0, abs(v - .5)) * smoothstep(.3, .65, t) * .42); }

#ifdef PLAIN
#define NG .5
#else
#define NG n(g * 2.3)
#endif
    float edge(float d, float s){ float a = fwidth(d) + .001; return smoothstep(s + a, s - a, abs(d)); }
    void main(){ vec3 b = texture2D(m, u).rgb; float an = atan(-w.x, -w.z), id = floor(an / .78539816 + .5) * .78539816; vec3 p = vec3(w.x * cos(id) - w.z * sin(id), w.y, -w.x * sin(id) - w.z * cos(id)) / ${f1(S)}, N = normalize(nn); p.z -= ${f1(R)}; float face = -(N.x * sin(id) + N.z * cos(id)), ax = abs(p.x);
      vec3 e = normalize(cameraPosition - w); if (dot(N, e) < 0.) N = -N; bool jamb = p.z > .03 && p.z < .72 && (abs(N.y) < .92 || p.y > 1.) && abs(face) < .6; float moon = length(vec2(p.x, p.y - 7.3));
      if ((p.z > .06 && !jamb) || p.y > 8.41 || (moon < .60 && p.z < -.03) || (p.y < .03 && abs(N.y) > .9)){ gl_FragColor = vec4(pow(b, vec3(1. / 2.2)), 1.); return; }
      float lu = dot(b, vec3(.3, .6, .1)), li = lu / .054, gl = 0., au = 0.; vec3 al; vec2 g = vec2(p.x, p.y);
      bool post = p.y < 5.64 && (ax > 3.955 || (ax > 3.9 && p.z < -.035) || (ax > 3.78 && p.z < -.11)), board = ax > 2.1 && ax < 3.95 && p.y > .60 && p.y < 3.70, cor = p.z < -.20 && p.y > 5.55 && p.y < 5.9, trim = p.z < -.10 && ax < 2.6 && !cor;
      if (post){ li = (.15 + .36 * clamp(face, 0., 1.)) * (.80 + .35 * smoothstep(5., 1.5, p.y)); al = marble(w / ${f1(S)}); au = max(smoothstep(5.02, 5.05, p.y), smoothstep(.34, .31, p.y)); gl = 1.; }
      else if (cor){ li = lu / .070; al = marble(w / ${f1(S)}); gl = .8; }
      else if (jamb){ li = min(li, .62); float t = texture2D(gi, vec2(p.z * .62, p.y * .62), 1.5).r; al = mix(vec3(.012, .030, .125), vec3(.02, .16, .19), smoothstep(.42, .58, t)); au = smoothstep(.30, .10, abs(t - .5)) * .8; gl = .8; }
      else if (trim){ li = lu / .070; al = marble(w / ${f1(S)}); gl = .8; }
      else if (board){ al = vec3(.012, .022, .095); gl = .4; }
      else if (ax > 2.17 && p.y > 3.93 && p.y < 5.03){ float t = texture2D(la, vec2(p.x, p.y) * .95).r, fr = max(abs(ax - 3.02) - .80, abs(p.y - 4.48) - .50); al = mix(vec3(.010, .035, .155), vec3(.80, .66, .42), smoothstep(.40, .60, t)); al *= .75 + .5 * smoothstep(.45, .7, t); au = edge(fr, .022); al = mix(al, vec3(.010, .020, .090), step(.022, fr)); li = max(li, .10) * 1.05; gl = .3; }
      else if (p.y < .60){ vec2 c = fract(g * vec2(3.2, 3.2) + vec2(.5, .08)) - .5, ci = floor(g * 3.2 + vec2(.5, .08)); float d = star8(c), aa = clamp(length(fwidth(g)) * 2.2, .006, .2), k = mod(ci.x + ci.y, 2.); al = mix(mix(vec3(.012, .16, .17), vec3(.012, .035, .20), k), vec3(.72, .64, .50), smoothstep(.367 - aa, .367 + aa, d)); al = mix(al, vec3(.70, .60, .44), smoothstep(.142 + aa, .142 - aa, d)); al *= .86 + .28 * h(ci); au = max(edge(p.y - .575, .020), edge(d - .15, .012)); gl = 1.; }
      else if (p.y > 5.6){ float t = texture2D(gi, g * .36, 1.5).r, ln = smoothstep(.30, .10, abs(t - .5)) * smoothstep(.016, .004, max(fwidth(g).x, fwidth(g).y)); al = mix(vec3(.011, .021, .105), vec3(.018, .040, .175), smoothstep(.42, .58, t)) * (.85 + .3 * NG); al += vec3(.10, .062, .018) * ln * .85; au = max(edge(p.y - 6.02, .016), max(edge(p.y - 8.18, .024), edge(p.y - 8.07, .010))); au = max(au, edge(moon - .72, .012)); gl = .35; }
      else { float t = texture2D(gi, g * .52, 1.5).r, ln = smoothstep(.30, .10, abs(t - .5)) * smoothstep(.012, .003, max(fwidth(g).x, fwidth(g).y)); al = mix(vec3(.010, .020, .100), vec3(.016, .036, .160), smoothstep(.42, .58, t)) * (.85 + .3 * NG); al += vec3(.09, .056, .016) * ln * .7; au = edge(p.y - 5.42, .014); gl = .35; }
      li = clamp(li, .035, 3.); li = (li / (1. + max(li - .5, 0.) * .75)) * 1.7; vec3 warm = post ? vec3(1.05, .98, .88) : mix(vec3(1.), clamp(b / max(lu, .002) * vec3(1., .72, .30), vec3(.5), vec3(1.7)), .30); float f = pow(clamp(1. - dot(N, e), 0., 1.), 4.); vec3 r = reflect(-e, N), c = al * li * warm * k;

#ifdef PLAIN
      c = mix(c, vec3(.62, .36, .10) * k, au);
#else
      if (gl > ${lite ? '.6' : '.3'}) c += rflx(r, 1.8) * k * (.035 + .40 * f) * gl * (1. - au);
      if (au > .01){ vec3 er = rflx(r, 2.6) * k; float hi = dot(er, vec3(.3, .6, .1)), ao = smoothstep(.0, .5, li) * .7 + .3; vec3 go = mix(vec3(.20, .085, .012), vec3(1., .70, .27), smoothstep(.02, .55, hi + .18 + .16 * N.y)) * ao + vec3(1., .82, .5) * f * .15; c = mix(c, go * 1.05, au); }
#endif

      gl_FragColor = vec4(pow(film(c), vec3(1. / 2.2)), 1.); }` }));
}
// قبة عبر العصور: صفوف مقرنصات عند حافتها، ثم سماء فيها نجوم تلمع وأضلاع ذهب تلتقي في شمسة
export function eraSky(E, R, y0, H){
  return light(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E, t: time }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; uniform float t; ${ENV} ${HDR} ${NOISE}
    float edge(float d, float s){ float a = fwidth(d) + .0005; return smoothstep(s + a, s - a, abs(d)); }
    void main(){ float r = length(w.xz) / ${f1(R)}, y = clamp((w.y - ${f1(y0)}) / ${f1(H)}, 0., 1.), el = asin(y) * .63661977, an = atan(w.x, w.z) * .15915494; vec3 c; vec3 gold = vec3(.86, .56, .19);
      if (w.y < ${f1(y0 + .012)}) c = mix(vec3(.020, .032, .13), gold * .55, max(edge(fract(an * 48.) - .5, .03), step(.98, r)));
      else if (el < .34){ float v = el / .34 * 5., row = floor(v), k = fract(v), a = an * 64. + mod(row, 2.) * .5, x = abs(fract(a) - .5) * 2., aa = max(fwidth(v), .02), arch = 1. - pow(x, 2.2) * .80, in1 = smoothstep(arch + aa, arch - aa, k), dz = clamp(k / max(arch, .05), 0., 1.); vec3 s1 = mix(vec3(.92, .62, .30), vec3(1., .80, .52), h(vec2(floor(a), row))); float sh = (.10 + .95 * pow(1. - dz, 1.3)) * (1. - .35 * x * x) * (.55 + .12 * row); c = s1 * sh * .62; vec3 up = vec3(.016, .030, .13) * (.6 + .1 * row); c = mix(up, c, in1); c = mix(c, gold * (.75 + .1 * row), smoothstep(.09, .0, abs(k - arch)) * .9); }
      else { float s = (el - .34) / .66; vec3 deep = mix(vec3(.013, .019, .085), vec3(.004, .007, .036), smoothstep(0., .8, s)); deep += vec3(.022, .016, .045) * pow(n(vec2(cos(an * 6.2832), sin(an * 6.2832)) * (1. - s) * 3.2 + 4.), 2.) * 1.3; c = deep;
        
#ifndef PLAIN
        vec2 sp = vec2(cos(an * 6.2831853), sin(an * 6.2831853)) * (1. - s) * 13., ci = floor(sp), cf = fract(sp) - .5; float hh = h(ci + 7.); if (hh > .42){ vec2 o = (vec2(h(ci + 1.), h(ci + 3.)) - .5) * .55, d = cf - o; float z = mix(.035, .15, pow(h(ci + 5.), 4.)), tw = .75 + .25 * sin(t * (1. + hh * 2.) + hh * 60.), l = length(d), ray = max(0., 1. - abs(d.x * d.y) * 900. / (z * 9.)) * smoothstep(z * 2.6, 0., l); c += vec3(1., .90, .70) * tw * (smoothstep(z * .55, z * .2, l) * 1.5 + ray * .55 + exp(-l * l / (z * z) * 1.4) * .16); }
#endif

        float rb = abs(fract(an * 16. + .5) - .5) / 16. * 6.2832 * (1. - s) * 6.3, wv = abs(fract(an * 16. + .5) - .5) * 2., ar = .18 + .30 * sqrt(max(1. - wv * wv, 0.)); c = mix(c, gold * (.65 + .35 * s), max(edge(rb, .028) * step(ar, s), smoothstep(.016, .006, abs(s - ar))) * .95); c = mix(c, gold, smoothstep(.022, .012, s)); float m = 1. - s, pt = m - .030 * cos(an * 6.2832 * 16.); c = mix(c, vec3(1., .74, .34) * 1.25, smoothstep(.155, .145, pt)); c = mix(c, vec3(.020, .040, .17), smoothstep(.105, .098, pt)); c = mix(c, vec3(1., .86, .56) * 1.6, smoothstep(.060, .050, m)); c += vec3(1., .72, .36) * exp(-m * 7.) * .22; }
      gl_FragColor = vec4(pow(film(c * 1.25), vec3(1. / 2.2)), 1.); }` }));
}
// ذهب الشجرة: جذوع مفتولة فيها حزوز ناعمة، يلمع ما واجه النور ويغمق ما احتجب
export function goldBark(E, map){
  return light(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E, m: { value: map } }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${N3} uniform sampler2D m; void main(){ 
#ifdef PLAIN
{ vec3 N0 = normalize(nn); float l0 = dot(texture2D(m, u, 3.).rgb, vec3(.3, .6, .1)); gl_FragColor = vec4(pow(mix(vec3(.10, .045, .010), vec3(.72, .42, .12), clamp(l0 * .9 + .30 + .25 * N0.y, 0., 1.)), vec3(1. / 2.2)), 1.); }
#else
vec3 e = normalize(cameraPosition - w), N = normalize(nn), fw = fwidth(w); if (dot(N, e) < 0.) N = -N; float g0 = max(fw.x, max(fw.y, fw.z)), nr = smoothstep(.012, .002, g0);
    vec3 s = vec3(w.x * 62., w.y * 5., w.z * 62.); float a = n3(s), b = n3(s + vec3(1.1, 0., 0.)), c0 = n3(s + vec3(0., 0., 1.1)); N = normalize(N + vec3(a - b, 0., a - c0) * .13 * nr + (vec3(n3(w * 2.3), n3(w * 2.3 + 7.), n3(w * 2.3 + 13.)) - .5) * .10);
    vec3 bk = texture2D(m, u, 3.).rgb, r = reflect(-e, N), er = rflx(r, 3.6) * k; float lu = dot(bk, vec3(.3, .6, .1)), ao = smoothstep(.0, .20, lu) * .75 + .25, hi = dot(er, vec3(.3, .6, .1)), f = pow(clamp(1. - dot(N, e), 0., 1.), 4.), kd = .5 + .5 * dot(N, normalize(vec3(.3, .75, .45)));
    float x = smoothstep(.0, 1., hi * .75 + kd * .42 + lu * .55 - .10); vec3 c = mix(vec3(.15, .060, .010), vec3(.86, .50, .13), smoothstep(.0, .72, x)); c = mix(c, vec3(1., .84, .48), smoothstep(.55, 1.1, x)); c = c * ao * (1. - (1. - smoothstep(.25, .55, a)) * .16 * nr) + mix(er, vec3(hi), .6) * vec3(1., .80, .45) * .30 * ao + vec3(1., .76, .40) * f * .16; gl_FragColor = vec4(pow(film(c * .95), vec3(1. / 2.2)), 1.); 
#endif
}` }));
}
// قاعدة الشجرة: رخام بحزام ذهب، ونورها من صورتها
export function eraBase(E, map, S){
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...E, m: { value: map } }, vertexShader: VS, fragmentShader: `varying vec2 u, q; varying vec3 w, nn; ${ENV} ${HDR} ${NOISE} ${STAR8} uniform sampler2D m; void main(){ vec3 e = normalize(cameraPosition - w), N = normalize(nn), p = w / ${f1(S)}; if (dot(N, e) < 0.) N = -N; float lu = dot(texture2D(m, u).rgb, vec3(.3, .6, .1)), li = clamp(lu / .085, .06, 2.2) * 1.5, r9 = length(p.xz); vec2 a = vec2(p.x + p.y * .6, p.z + p.y * .4) * 1.9; float v = n(a + n(a * 2.1) * 1.9) * .7 + n(a * 4.3) * .3; vec3 al = mix(mix(vec3(.80, .72, .60), vec3(.66, .56, .43), n(a * .7 + 5.)), vec3(.30, .23, .16), smoothstep(.040, .0, abs(v - .5)) * .7);
    float an = atan(p.x, p.z) * 24. / 6.2831853; vec2 s = vec2((fract(an) - .5) * r9 * .2618, N.y > .7 ? r9 - .98 : 9.); float d = star8(s), aa = fwidth(d) + .001; al = mix(al, vec3(.012, .035, .19), smoothstep(.115 + aa, .115 - aa, d)); float au = max(smoothstep(.012 + aa, .012 - aa, abs(d - .115)), smoothstep(.045 + aa, .045 - aa, d)); vec3 rf = rflx(reflect(-e, N), 2.) * k; float f = pow(clamp(1. - dot(N, e), 0., 1.), 4.); vec3 c = al * li * k * .8 + rf * (.04 + .4 * f); c = mix(c, vec3(.95, .62, .22) * (.35 + dot(rf, vec3(.3, .6, .1)) * 1.2) * (.4 + li * .5), au); gl_FragColor = vec4(pow(film(c), vec3(1. / 2.2)), 1.); }` });
}
