// المكان حول الزائر: ساحة عربية في الصحراء وقت الغروب. صُممت في بلندر
// الثابت منها أشكال خفيفة عليها صورة مرسومة من موضع عين الزائر، والمتحرك (القافلة والنخيل والفوانيس...) مجسّمات حقيقية
import * as THREE from 'three';

const EYE = new THREE.Vector3(0, 1.42, 0), V = '?v=20261222-20', TAU = Math.PI * 2;
const COURT = [-90, 32], LAND = [-12, 28];              // حدود كل صورة بالدرجات فوق الأفق وتحته
const FIRE = new THREE.Vector3(4.1, .1, -4.1), BOOK = new THREE.Vector3(4.1, .5, 4.1), DAD = new THREE.Vector3(-4.2, 2.1, -4.2);

const PANO = `
  uniform float t; const float PI = 3.14159265;
  vec4 pano(sampler2D m, vec3 d, vec2 lat){                       // قراءة الصورة الدائرية بلا خط عند التقاء طرفيها
    float u = .5 + atan(d.x, -d.z) / (2. * PI), v = (asin(clamp(d.y, -1., 1.)) * 180. / PI - lat.x) / (lat.y - lat.x);
    float a = fract(u), b = fract(u + .5) - .5; return texture2D(m, vec2(fwidth(a) < fwidth(b) - .001 ? a : b, v));
  }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
const FLICK = 't * 9.) * .5 + sin(t * 23. + 1.) * .3 + sin(t * 4.3 + 2.) * .5';

async function unpack(url){
  let buf = await (await fetch(url)).arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), T = { uint16: Uint16Array, uint32: Uint32Array, float32: Float32Array, int8: Int8Array, uint8: Uint8Array }, out = {};
  for (const k in head){ out[k] = {}; for (const a in head[k]){ const [o, c, ty] = head[k][a]; out[k][a] = new T[ty](buf, 4 + n + o, c); } } return out;
}
async function picture(url, repeat){
  const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.NoColorSpace; t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4; return t;
}

export async function createPlace({ scene, renderer, light, sharp, reduced }){
  const big = (!light || sharp) && renderer.capabilities.maxTextureSize >= 8192, s = big ? '' : '-lite';
  const [geo, court, land, sky] = await Promise.all([unpack('place.bin.gz' + V), picture(`place-court${s}.webp` + V, true), picture(`place-land${s}.webp` + V, true), picture('place-sky.webp' + V, true)]);
  const root = new THREE.Group(); root.visible = false; scene.add(root); const time = { value: 0 }, poets = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) };

  /* ── السماء والأفق ── */
  const moon = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - .47, 0); moon.set(-Math.sin(1.08) * Math.cos(.47), Math.sin(.47), Math.cos(1.08) * Math.cos(.47));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: time, land: { value: land }, sky: { value: sky }, moon: { value: moon } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: PANO + `varying vec3 d; uniform sampler2D land, sky; uniform vec3 moon;
      void main(){ vec3 n = normalize(d); float e = degrees(asin(n.y)); vec3 hi = pano(sky, n, vec2(-90., 90.)).rgb, lo = pano(land, n, vec2(-12., 28.)).rgb; vec3 c = mix(lo, hi, smoothstep(23., 27., e));
        vec3 r = normalize(cross(vec3(0., 1., 0.), moon)), u = cross(moon, r); float a = distance(n, moon), b = distance(n, normalize(moon + r * .012 + u * .008)); c = mix(c, vec3(1., .95, .82), (1. - smoothstep(.0235, .025, a)) * smoothstep(.0215, .0235, b)); c += vec3(.5, .42, .36) * exp(-a * 16.) * .35;
        gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.); }` }));
  dome.position.copy(EYE); dome.renderOrder = -10; root.add(dome);

  /* ── الساحة ── */
  const cg = new THREE.BufferGeometry(), q = geo.court.pos; cg.setAttribute('position', new THREE.BufferAttribute(q, 3, true)); cg.setIndex(new THREE.BufferAttribute(geo.court.idx, 1)); cg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
  const cm = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time, court: { value: court }, eye: { value: EYE }, fire: { value: FIRE }, poets },
    vertexShader: 'varying vec3 w; void main(){ w = position * 24. - 12.; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
    fragmentShader: PANO + `varying vec3 w; uniform sampler2D court; uniform vec3 eye, fire; uniform vec4 poets[4];
      void main(){ vec3 c = pano(court, normalize(w - eye), vec2(-90., 32.)).rgb; vec3 f = w - fire; float k = sin(${FLICK};
        c *= 1. + vec3(.3, .19, .1) * k * exp(-dot(f, f) / 7.);                                   // ضوء النار يرتعش على ما حولها
        if (w.y < .06) for (int i = 0; i < 4; i++){ vec2 g = w.xz - poets[i].xy; float r = dot(g, g); c *= 1. - .62 * poets[i].z * exp(-r / .11); c *= 1. + vec3(.75, .5, .25) * poets[i].w * exp(-r / 1.6); }   // ظل الشاعر تحته وبقعة ضوئه
        gl_FragColor = vec4(c, 1.); }` })); cm.matrixAutoUpdate = false; root.add(cm);

  /* ── المجسّمات المتحركة ── */
  const MOVE = {
    camel: `float leg = floor(ext.x * 255. / 40. + .5); float ph = t * 2.44 + phase;
      if (leg > .5){ bool L = leg == 1. || leg == 3.; float a = ph + (L ? 0. : PI) + (leg > 2.5 ? .7 : 0.), h = .36 * sin(a), k = -.75 * max(0., cos(a)); vec2 hip = vec2(leg < 2.5 ? .52 : -.58, 1.34), kn = vec2(hip.x, .68);
        if (ext.y > .4){ p.xy = kn + rot(k) * (p.xy - kn); n.xy = rot(k) * n.xy; } p.xy = hip + rot(h) * (p.xy - hip); n.xy = rot(h) * n.xy; }
      else { p.y += .025 * sin(ph * 2.); p.z += .03 * sin(ph) * p.y * .5; } p.x += ext.z * .07 * sin(ph * 2. + .6); p.y += ext.z * .04 * sin(ph * 2.);`,
    lantern: 'float a = .075 * sin(t * 1.25 + phase) + .03 * sin(t * 2.1 + phase * 3.), b = .05 * sin(t * .95 + phase * 2.); p.xy = rot(a) * p.xy; p.zy = rot(b) * p.zy;',
    palm: 'float g = .7 + .3 * sin(t * .23 + phase); p.x += ext.x * (.10 + .13 * sin(t * .8 + phase)) * g; p.z += ext.x * .08 * sin(t * .63 + phase * 2.) * g; p.y += ext.y * .13 * sin(t * 1.7 + phase + p.x * 2. + p.z) * g; p.x += ext.y * .07 * sin(t * 2.3 + p.z * 3. + phase) * g;',
    flag: 'p.z += ext.x * .2 * sin(t * 5.2 + phase - ext.x * 7.); p.y -= ext.x * (.1 + .06 * sin(t * 1.3 + phase)); n.x += ext.x * .8 * cos(t * 5.2 + phase - ext.x * 7.);',
    falcon: 'float f = smoothstep(.1, .6, sin(t * .7 + phase)); p.y += ext.x * (.1 + .5 * f * sin(t * 8. + phase));',
    boat: 'p.xy = rot(.025 * sin(t * .8)) * p.xy; p.y += .06 * sin(t * 1.1);', dad: ''
  };
  function many(name, kind, list){
    const g = geo[name], b = new THREE.InstancedBufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(g.nor, 4, true)); b.setAttribute('tint', new THREE.BufferAttribute(g.col, 4, true)); b.setAttribute('ext', new THREE.BufferAttribute(g.ext, 4, true)); b.setIndex(new THREE.BufferAttribute(g.idx, 1));
    b.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(list.map((_, i) => i * 2.4 + .7)), 1));
    const m = new THREE.InstancedMesh(b, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time },
      vertexShader: `attribute vec4 tint, ext; attribute float phase; uniform float t; varying vec4 c; varying vec3 N, W; const float PI = 3.14159265; mat2 rot(float a){ float s = sin(a), k = cos(a); return mat2(k, s, -s, k); }
        void main(){ vec3 p = position, n = normal.xyz; ${MOVE[kind]} c = tint; N = mat3(instanceMatrix) * n; vec4 w = instanceMatrix * vec4(p, 1.); W = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec4 c; varying vec3 N, W; void main(){ vec3 n = normalize(N) * (gl_FrontFacing ? 1. : -1.), a = pow(c.rgb, vec3(2.2)); float s = max(dot(n, normalize(vec3(.7, .22, -.7))), 0.);
        vec3 l = mix(vec3(.13, .085, .075), vec3(.17, .17, .30), n.y * .5 + .5) + vec3(1.25, .55, .2) * s + vec3(.42, .21, .08) * max(dot(n, normalize(vec3(-W.x, 1.5, -W.z))), 0.) * smoothstep(24., 9., length(W.xz));   // دفء الفوانيس من جهة الساحة
        vec3 o = c.a > .8 ? a * vec3(2.2, 2., 1.8) + .18 : a * (l + c.a * 1.5); gl_FragColor = vec4(pow(1. - exp(-o * 1.7), vec3(1. / 2.2)), 1.); }` }), list.length);
    const o = new THREE.Object3D(); m.userData.put = (i, x, y, z, r, s = 1) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; };
    list.forEach((l, i) => m.userData.put(i, ...l)); m.frustumCulled = false; root.add(m); return m;
  }
  const spots = []; for (let k = 0; k < 4; k++) for (const [x, y, s] of [[2.98, 2.62, 1], [4.68, 2.62, 1], [-2.98, 2.62, 1], [-4.68, 2.62, 1], [0, 3.5, 1.35]]){ const a = k * Math.PI / 2, z = -6.82; spots.push([x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a), 0, s]); }
  many('lantern', 'lantern', spots);
  const PALMS = [[5.2, -.1, -10.6, 2, .95], [-10.7, -.1, -5.4, 4, 1.05], [10.5, -.1, 5.6, 1, 1], [-5.6, -.1, 10.5, 5, .95], ...(light ? [] : [[-5.4, -.1, -10.9, 3, .8]])]; many('palm', 'palm', PALMS);
  many('flag', 'flag', [[-7.5, 6.3, -7.5, .8], [7.5, 6.3, -7.5, .8], [7.5, 6.3, 7.5, .8], [-7.5, 6.3, 7.5, .8]]);
  const dad = many('dad', 'dad', [[0, 0, 0, 0]]), birds = many('falcon', 'falcon', [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), boat = many('boat', 'boat', [[0, 0, 0, 0]]);
  const RIDE = [0, 2, 4], LOAD = [1, 3], riders = many('camel_rider', 'camel', RIDE.map(() => [0, 0, 0, 0])), loads = many('camel_cargo', 'camel', LOAD.map(() => [0, 0, 0, 0]));
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 1.5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(.05, .02, .03, .55 * smoothstep(1., .1, length(u))); }' }), 5 + PALMS.length); shade.frustumCulled = false; root.add(shade);

  /* ── النقاط المضيئة: نجوم، هالات الفوانيس، شرر، رمل، حروف ── */
  const px = { value: 1 };
  function points(n, fill, vs, fs, uniforms = {}, blend = THREE.AdditiveBlending){
    const P = new Float32Array(n * 3), A = new Float32Array(n * 4); for (let i = 0; i < n; i++){ const [p, a] = fill(i); P.set(p, i * 3); A.set(a, i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { t: time, px, ...uniforms }, vertexShader: `attribute vec4 a; uniform float t, px; varying float o; varying vec4 A; void main(){ vec3 p = position; float size = 1.; A = a; ${vs} vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = size; }`, fragmentShader: `varying float o; varying vec4 A; uniform float t; void main(){ vec2 u = gl_PointCoord * 2. - 1.; float r = length(u); ${fs} }` })); m.frustumCulled = false; root.add(m); return m;
  }
  const R = Math.random;
  points(light ? 500 : 1000, () => { const y = .3 + .7 * R(), z = R() * TAU, h = Math.sqrt(1 - y * y), x = Math.sin(z) * h, w = -Math.cos(z) * h; const glow = Math.max(0, (x - w) * .707) * (1 - y); return [[x * 100, y * 100 + 1.42, w * 100], [R() * TAU, .6 + R() * R() * 2, Math.max(.05, 1 - glow * 1.5), .5 + R() * 2]]; },
    'o = a.z * (.55 + .45 * sin(t * a.w + a.x)); size = px * (1.2 + a.y * 1.3);', 'gl_FragColor = vec4(vec3(.95, .93, 1.) * o * smoothstep(1., .1, r), 1.);');
  points(spots.length + 1, i => i < spots.length ? [[spots[i][0], spots[i][1] - .6 * spots[i][4], spots[i][2]], [i * 1.7, spots[i][4], 0, 0]] : [[FIRE.x, .5, FIRE.z], [3, 3, 1, 0]],
    'vec4 q = modelViewMatrix * vec4(p, 1.); o = .30 + .05 * sin(t * 7. + a.x) + .04 * sin(t * 13. + a.x * 2.); size = px * 640. * a.y / -q.z;', 'float g = max(0., 1. - r); gl_FragColor = vec4(vec3(1., .52, .18) * o * g * g, 1.);');
  points(26, () => [[FIRE.x, .2, FIRE.z], [R() * TAU, .25 + R() * .35, R(), R()]],
    'float l = fract(t * a.y + a.z); p += vec3(sin(a.x + l * 4.) * (.12 + l * .4), l * 1.9, cos(a.x * 2. + l * 5.) * (.12 + l * .4)); o = (1. - l) * smoothstep(0., .1, l); vec4 q = modelViewMatrix * vec4(p, 1.); size = px * 16. / -q.z;', 'gl_FragColor = vec4(vec3(1., .5, .14) * o * smoothstep(1., .2, r), 1.);');
  points(light ? 90 : 200, () => { const a = R() * TAU, d = 8.6 + R() * 7; return [[Math.sin(a) * d, .1 + R() * R() * 1.6, Math.cos(a) * d], [R(), .5 + R(), R() * TAU, 0]]; },                 // هبّة رمل كل حين
    'float g = smoothstep(.35, .95, sin(t * .21)), l = fract(a.x + t * .09 * a.y); p.x += (l - .5) * 7.; p.z += (l - .5) * 3.; p.y += .25 * sin(l * 9. + a.z); o = g * sin(l * PI_) * .34; vec4 q = modelViewMatrix * vec4(p, 1.); size = px * (90. * a.y + 30.) / -q.z;'.replace('PI_', '3.1416'), 'gl_FragColor = vec4(vec3(.62, .4, .22), o * (1. - r) * step(r, 1.));', {}, THREE.NormalBlending);
  // حروف من ذهب تطير من الكتاب المفتوح ومن حول الضاد
  await document.fonts.load('700 80px "Reem Kufi"', 'ضاد').catch(() => {}); const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.font = '700 78px "Reem Kufi"'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 12; [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'].forEach((l, i) => x.fillText(l, (i % 8) * 128 + 64, (i >> 3) * 128 + 82)); const at = new THREE.CanvasTexture(c); at.flipY = false; at.colorSpace = THREE.NoColorSpace;
  points(28, i => { const o = i % 7 < 4 ? BOOK : DAD; return [[o.x, o.y, o.z], [i, i * .618 % 1, R() * TAU, .03 + R() * .025]]; },
    'float l = fract(t * a.w + a.y), w = a.z + l * 3.2; p += vec3(cos(w) * (.15 + l * 1.1), l * 3., sin(w) * (.15 + l * 1.1)); o = smoothstep(0., .12, l) * smoothstep(1., .6, l); vec4 q = modelViewMatrix * vec4(p, 1.); size = px * 190. / -q.z;', 'vec2 k = vec2(mod(A.x, 8.), floor(A.x / 8.)); float g = texture2D(at, (k + gl_PointCoord) / vec2(8., 4.)).a; gl_FragColor = vec4(vec3(1., .76, .3) * g * o, 1.);'.replace('float g', 'float g'), { at: { value: at } }).material.fragmentShader = `uniform sampler2D at; varying float o; varying vec4 A; void main(){ vec2 k = vec2(mod(A.x, 8.), floor(A.x / 8.)); float g = texture2D(at, (k + gl_PointCoord) / vec2(8., 4.)).a; gl_FragColor = vec4(vec3(1., .76, .3) * g * o, 1.); }`;

  /* ── لهب النار وشهاب ── */
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.25).translate(0, .6, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform float t; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec2 p = vec2(u.x * 2. - 1., u.y); float w = n(vec2(p.x * 3., p.y * 3. - t * 2.6)) * .6 + n(vec2(p.x * 7., p.y * 6. - t * 4.5)) * .4; p.x += (w - .5) * p.y * 1.1; float b = 1. - abs(p.x) / (.62 * pow(1. - p.y, .75) * (.35 + min(1., p.y * 6.) * .65) + .001), f = smoothstep(0., .55, b * (.55 + w * .9) - p.y * .35); f *= smoothstep(0., .05, p.y);
        gl_FragColor = vec4(mix(vec3(1., .22, .03), vec3(1., .82, .38), smoothstep(.35, 1., f * (1.15 - p.y))) * f, 1.); }` })); flame.position.copy(FIRE); flame.rotation.y = -Math.PI / 4; root.add(flame);
  const meteor = new THREE.Mesh(new THREE.PlaneGeometry(16, .28), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float y = 1. - abs(u.y * 2. - 1.); gl_FragColor = vec4(vec3(1., .96, .86) * pow(u.x, 2.5) * y * y * k, 1.); }' })); meteor.visible = false; root.add(meteor);
  const mA = new THREE.Vector3(), mB = new THREE.Vector3(), mX = new THREE.Vector3(), mY = new THREE.Vector3(), mZ = new THREE.Vector3(), mM = new THREE.Matrix4(); let next = 5, born = -9;
  const shadeAt = new THREE.Object3D(); PALMS.forEach((p, i) => { shadeAt.position.set(p[0] - .3, -.03, p[2] + .3); shadeAt.rotation.y = Math.PI / 4; shadeAt.scale.setScalar(.75); shadeAt.updateMatrix(); shade.setMatrixAt(5 + i, shadeAt.matrix); }); shadeAt.scale.setScalar(1);

  let clock = 0, walk = -.9;                             // القافلة تقترب من بوابة المتنبي عند الدخول
  function update(dt, stations, glow, now, yaw){
    if (!root.visible) return; if (!reduced) clock += dt; const T = time.value = clock; px.value = renderer.xr.isPresenting ? 1.4 : renderer.domElement.height / 800;
    stations.forEach((s, i) => { if (i < 4){ const z = s.body.position.z; poets.value[i].set(Math.sin(s.yaw) * z, Math.cos(s.yaw) * z, s.figure ? 1 : 0, s === now ? glow : 0); } });
    const D = 13.2; walk = -.9 + T * .062; const step = (m, slot, i) => { const a = walk - slot * .27, x = Math.sin(a) * D, z = -Math.cos(a) * D; m.userData.put(i, x, -.05, z, -a, 1); shadeAt.position.set(x, -.02, z); shadeAt.rotation.y = -a; shadeAt.updateMatrix(); shade.setMatrixAt(slot, shadeAt.matrix); };
    RIDE.forEach((s, i) => step(riders, s, i)); LOAD.forEach((s, i) => step(loads, s, i)); shade.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 3; i++){ const a = T * (.16 + i * .03) + i * 2.1, r = 17 + i * 4; birds.userData.put(i, Math.sin(a) * r, 7.6 + i * 1.3 + Math.sin(T * .3 + i) * .7, -Math.cos(a) * r, -a, 1.5); }
    const b = T * .028 + .25, z = Math.sin(b) * 24; boat.userData.put(0, -30, -.6, z, Math.cos(b) > 0 ? -Math.PI / 2 : Math.PI / 2, 1);
    dad.userData.put(0, -4.2, 1.13 + .035 * Math.sin(T * .9), -4.2, Math.PI / 4 + .35 * Math.sin(T * .45), 1);
    if (T > next){ born = T; next = T + 9 + Math.random() * 12; const y = -(yaw || 0) + (Math.random() - .5) * 1.1, e = .52 + Math.random() * .22, s = Math.random() < .5 ? -1 : 1; mA.set(Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e)).multiplyScalar(95); mB.set(Math.cos(y) * s, -.35, Math.sin(y) * s).normalize(); }
    const l = (T - born) / 1.1; meteor.visible = l >= 0 && l < 1; if (meteor.visible){ meteor.position.copy(mA).addScaledVector(mB, l * 42); mZ.copy(meteor.position).normalize().negate(); mX.copy(mB).addScaledVector(mZ, -mB.dot(mZ)).normalize(); mY.crossVectors(mZ, mX); meteor.quaternion.setFromRotationMatrix(mM.makeBasis(mX, mY, mZ)); meteor.material.uniforms.k.value = Math.sin(l * Math.PI); }
  }
  for (const m of [court, land, sky]) renderer.initTexture(m);
  // جهاز ضعيف: تُخفى الأشياء الدقيقة ويبقى المكان
  const fine = []; root.traverse(o => { if (o.material?.transparent) o.renderOrder = -5; if (o.isPoints) fine.push(o); });     // خلف لوحات الشعراء
  return { root, update, time, lite: () => { fine.slice(2).forEach(o => { o.visible = false; }); } };
}
