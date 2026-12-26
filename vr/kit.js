// أدوات مشتركة بين الأماكن: تحميل المجسمات المخبوزة، والسماء، والكتابة العربية على canvas، والأبواب، والغبار، ووهج الفوانيس
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { wrap, fit } from './boards.js';
export { wrap, fit };

export const V = '?v=23', TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
export const NIGHT = '#0b1030', LAMP = '#ffb65c', time = { value: 0 };          // وقت واحد لكل المؤثرات
export const small = matchMedia('(pointer: coarse)').matches && !/OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent);
let renderer = null; export const setRenderer = r => { renderer = r; };

/* ───── التحميل. الملفات تبقى مضغوطة في الذاكرة، وما في كرت الشاشة يُحرَّر عند المغادرة ───── */
const files = new Map();
export function grab(url){ if (!files.has(url)) files.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); }).catch(e => { files.delete(url); throw e; })); return files.get(url); }
const loader = new GLTFLoader();
export async function model(name, { normals = false } = {}){ const g = await loader.parseAsync((await grab(`assets/${name}.glb${V}`)).slice(0), ''); g.scene.updateMatrixWorld(true); const out = {}; g.scene.traverse(o => { if (o.isMesh){ if (!normals) o.geometry.deleteAttribute('normal'); out[o.name] = o; } }); return out; }
export async function texture(path, { flip = false, srgb = true, mips = true } = {}){
  const b = await grab(path + V), im = await createImageBitmap(new Blob([b]), { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.generateMipmaps = mips; if (!mips) t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  t.onUpdate = () => { im.close?.(); t.onUpdate = null; };            // بعد وصولها إلى كرت الشاشة لا حاجة لنسختها في الذاكرة
  return t;
}
// خامة غير مضاءة: اللون النهائي مخبوز في الصورة كما هو
export const flat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...o });
export async function baked(place, atlases){ const [m, ...t] = await Promise.all([model(place), ...atlases.map(a => texture(`assets/${place}-${a}.webp`))]); return { m, mat: Object.fromEntries(atlases.map((a, i) => [a, flat(t[i])])) }; }

/* ───── كتابة عربية على canvas ───── */
export const FONTS = ['700 60px "El Messiri"', '600 60px "El Messiri"', '400 40px Amiri', '700 40px Amiri', '500 40px "IBM Plex Sans Arabic"', '600 40px "IBM Plex Sans Arabic"', '400 40px "IBM Plex Sans Arabic"'];
export const fonts = () => Promise.race([Promise.all(FONTS.map(f => document.fonts.load(f, 'متحف الضاد'))), new Promise(r => setTimeout(r, 6000))]);
export function canvas(w, h, draw, o = {}){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, o); return t; }
export function label(text, w, { h = .22, color = '#ffe9c4', font = '700 PX "El Messiri"', glow = true } = {}){
  const W = 1024, H = Math.round(W * h / w), t = canvas(W, H, g => { const px = fit(g, text, font, Math.round(H * .62), W - 50); g.fillStyle = color; if (glow){ g.shadowColor = 'rgba(255,150,50,.75)'; g.shadowBlur = H * .14; } g.fillText(text, W / 2, H / 2 + px * .3); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(t, { transparent: true, depthWrite: false })); m.renderOrder = 3; return m;
}

/* ───── أرض مصقولة: صورة القاعة مقلوبة تحتها، وتزيد اللمعة كلما مالت العين ───── */
export function gloss(R, { color = '#07060a', base = .05, rough = 0, y = 0 } = {}){
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { t: time, c: { value: new THREE.Color(color) }, b: { value: base }, r: { value: rough } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform vec3 c; uniform float b, r, t; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec3 e = normalize(cameraPosition - w); float k = pow(1. - max(e.y, 0.), 4.), a = b + (.62 - b) * k; a *= 1. - r * n(w.xz * 2.4) * .6; gl_FragColor = vec4(c * (.8 + .4 * n(w.xz * 5.)), 1. - a); }` })); m.position.y = y; m.renderOrder = 1; m.name = 'أرض'; return m;
}
// صورة المكان في الأرض: نفس الأشكال والخامات بلا نسخ في الذاكرة
export function mirror(root, objs, y = 0){ const g = new THREE.Group(); g.name = 'انعكاس'; g.scale.y = -1; g.position.y = 2 * y; for (const o of objs){ const u = o.userData; o.userData = {}; o.updateMatrix(); const c = o.clone(); o.userData = u; c.matrixAutoUpdate = false; c.matrix = o.matrix; if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix; u.twin = c; g.add(c); } root.add(g); return g; }

/* ───── السماء ───── */
// cap: ما يُرسم من القبة من سمتها نزولًا (راديان)، للأماكن المسقوفة التي لا يُرى فيها إلا أعلاها
export function sky({ stops, moon = null, stars = 1, mirror = false, cap = Math.PI }){
  const S = [...stops, ...Array(6 - stops.length).fill(stops.at(-1))], m = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24, 0, TAU, 0, cap), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: time, c: { value: S.map(s => new THREE.Color(s[1]).convertLinearToSRGB()) }, p: { value: S.map(s => s[0]) }, m: { value: (moon?.dir || new THREE.Vector3(0, -1, 0)).clone().normalize() }, ms: { value: moon?.size || 0 }, mt: { value: moon?.map || null }, st: { value: stars } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 c[6], m; uniform float p[6], t, ms, st; uniform sampler2D mt; float h(vec3 q){ return fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){ vec3 n = normalize(d);${mirror ? ' n.y = abs(n.y);' : ''} float e = max(n.y, 0.); vec3 k = c[0]; for (int i = 0; i < 5; i++) k = mix(k, c[i + 1], smoothstep(p[i], p[i + 1] + 1e-4, e));
        vec3 g = n * 90., id = floor(g), f = fract(g) - .5; float r = h(id), s = step(.965, r) * smoothstep(.26 * (.5 + r * .5), .02, length(f - (vec3(h(id + 1.), h(id + 2.), h(id + 3.)) - .5) * .5)); k += st * s * vec3(.8, .88, 1.) * (.55 + .45 * sin(t * (1. + fract(r * 91.) * 2.) + r * 400.)) * smoothstep(.02, .25, n.y);
        if (ms > 0.){ vec3 rt = normalize(cross(vec3(0., 1., 0.), m)), up = cross(m, rt); vec2 q = vec2(dot(n, rt), dot(n, up)) / ms; float R = length(q) + step(dot(n, m), 0.) * 99.; k += vec3(.34, .42, .75) * (.10 / (1. + R * R * .3)) + vec3(.4, .5, .9) * .3 * exp(-R * .8); k = mix(k, texture2D(mt, vec2(-q.x, q.y) * .49 + .5).rgb * 1.08, smoothstep(1.02, .97, R)); }
        gl_FragColor = vec4(k + (h(vec3(gl_FragCoord.xy, 1.)) - .5) / 255., 1.); }` })); m.frustumCulled = false; m.renderOrder = cap < 3 ? -10 : 40; m.name = 'سماء'; return m;          // آخر المصمت: فلا يُحسب منها إلا ما يظهر
}

/* ───── نقاط مضيئة: وهج المصابيح يرتعش، وغبار من حروف يسبح في الضوء ───── */
export const glowTex = (() => { let t; return () => t ||= canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); })();
const px = { value: 900 }; export const setPx = v => { px.value = v; };
export function glows(list, { color = '#ffa04a', size = .8, power = .5 } = {}){       // list: [x, y, z, حجم]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(list.map(p => p[3] || 1), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time, px, map: { value: glowTex() }, c: { value: new THREE.Color(color).convertLinearToSRGB() }, z: { value: size }, a: { value: power } },
    vertexShader: 'attribute float s; uniform float t, px, z, a; varying float o; void main(){ float k = position.x * 7. + position.z * 13. + position.y * 3.; o = a * (.86 + .09 * sin(t * 9. + k) + .07 * sin(t * 21. + k * 2.) + .06 * sin(t * 3.1 + k)); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(px * z * s / -p.z, 700.); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 c; varying float o; void main(){ gl_FragColor = vec4(c * texture2D(map, gl_PointCoord).a * o, 1.); }' })); m.renderOrder = 6; m.frustumCulled = false; m.name = 'وهج'; return m;
}
const AB = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'; let abc = null;
export function dust(n, R, H, { color = '#ffc98a', dark = false, y = .2, power = .55 } = {}){
  abc ||= canvas(448, 256, g => { g.fillStyle = '#fff'; g.font = '700 44px Amiri'; g.textBaseline = 'middle'; [...AB].forEach((c, i) => g.fillText(c, i % 7 * 64 + 32, (i / 7 | 0) * 64 + 28)); }, { flipY: false });
  const P = [], S = []; for (let i = 0; i < n; i++){ const a = Math.random() * TAU, r = R * Math.sqrt(Math.random()); P.push(Math.sin(a) * r, Math.random() * H, Math.cos(a) * r); S.push(i % 28, Math.random(), .5 + Math.random()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { t: time, px, map: { value: abc }, c: { value: new THREE.Color(color).convertLinearToSRGB() }, H: { value: H }, a: { value: power } },
    vertexShader: 'attribute vec3 s; uniform float t, px, H, a; varying float o, id; void main(){ vec3 p = position; p.y = mod(p.y + t * .035 * s.z, H); p.x += sin(t * .16 * s.z + s.y * 6.28) * .3; float h = p.y / H; id = s.x; vec4 v = modelViewMatrix * vec4(p, 1.); float d = -v.z; o = a * smoothstep(0., .12, h) * smoothstep(1., .8, h) * smoothstep(.5, 1.4, d) * (.5 + .5 * sin(t * .6 * s.z + s.y * 40.)); gl_Position = projectionMatrix * v; gl_PointSize = px * (.035 + .03 * s.z) / d; }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 c; varying float o, id; void main(){ vec2 k = vec2(mod(id, 7.), floor(id / 7. + .01)); gl_FragColor = vec4(c, texture2D(map, (k + gl_PointCoord) / vec2(7., 4.)).a * o); }' })); m.position.y = y; m.renderOrder = 7; m.frustumCulled = false; m.name = 'غبار'; return m;
}

/* ───── باب: نور دافئ داخل عقد، وفوقه اسم المكان. يُدخل منه مشيًا أو بالإشارة إليه ───── */
export function portal({ to, title, sub, w = 1.5, h = 2.6, tint = '#ffb65c', plate = true, arch = true }){
  const g = new THREE.Group(), sh = new THREE.Shape(), r = w / 2, s = arch ? h - r * 1.25 : h; sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, s); if (arch){ sh.quadraticCurveTo(r, s + r * .75, 0, h); sh.quadraticCurveTo(-r, s + r * .75, -r, s); } else sh.lineTo(-r, s);
  const geo = new THREE.ShapeGeometry(sh, 10), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time, c: { value: new THREE.Color(tint).convertLinearToSRGB() }, hot: { value: 0 }, s: { value: new THREE.Vector2(w, h) } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform vec3 c; uniform vec2 s; uniform float t, hot; void main(){ vec2 q = vec2(p.x / s.x * 2., p.y / s.y); float d = length(vec2(q.x * .9, (q.y - .42) * 1.5)); vec3 k = mix(vec3(1., .93, .78), c, smoothstep(0., .75, d)); k = mix(k, c * .34, smoothstep(.55, 1.35, d)); k *= .86 + .05 * sin(t * 1.3 + q.y * 3.) + .22 * hot; gl_FragColor = vec4(k, 1.); }` });
  const m = new THREE.Mesh(geo, mat); m.userData.act = { kind: 'door', to, title }; m.name = 'باب'; g.add(m);
  if (plate){ const W = 1024, H = sub ? 330 : 230, pw = Math.max(1.7, w * 1.1), t = canvas(W, H, c => { c.fillStyle = '#0b1030'; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 26); c.fill(); c.strokeStyle = '#d7a04c'; c.lineWidth = 6; c.stroke(); let px = fit(c, title, '700 PX "El Messiri"', 128, W - 90); c.fillStyle = '#fff1d6'; c.fillText(title, W / 2, sub ? 150 : H / 2 + px * .3); if (sub){ fit(c, sub, '500 PX "IBM Plex Sans Arabic"', 58, W - 90); c.fillStyle = '#ffc67e'; c.fillText(sub, W / 2, 258); } });
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(pw, pw * H / W), flat(t)); s2.position.set(0, h + pw * H / W / 2 + .14, .06); s2.userData.act = m.userData.act; s2.name = 'لافتة'; g.add(s2); g.userData.plate = s2; }
  g.userData = { ...g.userData, door: true, to, title, mesh: m, w, h, hot: v => { mat.uniforms.hot.value = v ? 1 : 0; } }; m.userData.group = g; if (g.userData.plate) g.userData.plate.userData.group = g; return g;
}

/* ───── لهب ───── */
export function flame(w = .9, h = 1.2){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: 'varying vec2 u; varying float k; void main(){ u = uv; vec4 o = modelMatrix * vec4(0., 0., 0., 1.); k = o.x + o.z * 1.7; vec3 d = cameraPosition - o.xyz; vec2 f = normalize(d.xz); vec4 p = o + vec4(f.y * position.x, position.y, -f.x * position.x, 0.); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec2 u; varying float k; uniform float t; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec2 p = vec2(u.x * 2. - 1., u.y); float w = n(vec2(p.x * 3. + k, p.y * 3. - t * 2.6)) * .6 + n(vec2(p.x * 7. + k, p.y * 6. - t * 4.5)) * .4; p.x += (w - .5) * p.y * 1.1; float b = 1. - abs(p.x) / (.62 * pow(1. - p.y, .75) * (.35 + min(1., p.y * 6.) * .65) + .001), f = smoothstep(0., .55, b * (.55 + w * .9) - p.y * .35) * smoothstep(0., .05, p.y); gl_FragColor = vec4(mix(vec3(1., .22, .03), vec3(1., .82, .38), smoothstep(.35, 1., f * (1.15 - p.y))) * f, 1.); }` })); m.frustumCulled = false; m.renderOrder = 6; m.name = 'لهب'; return m;
}

/* ───── الأقواس المنسوخة حول القاعة: يُرسم منها ما أمام الزائر وصورته في الأرض، والأقرب أولًا ───── */
export function ringCull(root){
  const G = new Map(); root.updateMatrixWorld(true); root.traverse(o => { if (o.isInstancedMesh && (o.instanceMatrix.full?.n ?? o.count) > 5 && /^(أقواس|باطن القوس|قواعد)/.test(o.name)) (G.get(o.instanceMatrix) || G.set(o.instanceMatrix, []).get(o.instanceMatrix)).push(o); }); if (!G.size) return null;
  const L = [], M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere(), P = new THREE.Vector3();
  // الأصل محفوظ مع المصفوفة نفسها، لأن هذه تُستدعى مرة ثانية عند دخول النظارة وقد حُذف منها ما خلف الزائر
  for (const [at, set] of G){ const { n, src } = at.full ||= { n: set[0].count, src: at.array.slice() }, balls = []; for (const o of set){ o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); for (let i = 0; i < n; i++) balls.push(new THREE.Sphere().copy(o.geometry.boundingSphere).applyMatrix4(M.fromArray(src, i * 16)).applyMatrix4(o.matrixWorld)); o.frustumCulled = false; } L.push({ at, set, n, src, balls, key: '', all: true }); }
  // slack: زيادة تكفي أسرع التفاتة بين إطارين
  return (cam, slack = .35) => { F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); P.setFromMatrixPosition(cam.matrixWorld);
    for (const g of L){ const on = []; for (let i = 0; i < g.n; i++) for (let k = 0; k < g.set.length; k++){ const b = g.balls[k * g.n + i]; S.center.copy(b.center); S.radius = b.radius + slack; if (F.intersectsSphere(S)){ on.push([b.center.distanceToSquared(P), i]); break; } } on.sort((a, b) => a[0] - b[0]); const key = on.map(e => e[1]).join(); if (key === g.key) continue; g.key = key; on.forEach(([, i], j) => { for (let q = 0; q < 16; q++) g.at.array[j * 16 + q] = g.src[i * 16 + q]; }); g.at.needsUpdate = true; for (const o of g.set){ o.count = on.length; o.visible = on.length > 0; } } };
}

/* ───── تحرير الذاكرة ───── */
const keep = new Set(); export const shared = t => { keep.add(t); return t; };
export function free(root){
  const G = new Set(), M = new Set(), T = new Set();
  root.traverse(o => { if (o.geometry) G.add(o.geometry); if (o.isInstancedMesh) o.dispose(); if (o.skeleton) o.skeleton.dispose(); for (const m of [o.material, ...(o.userData.mats || [])].flat()) if (m) M.add(m); });
  for (const m of M){ for (const k in m) if (m[k]?.isTexture) T.add(m[k]); for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) T.add(u.value); m.dispose(); }
  G.forEach(g => g.dispose()); T.forEach(t => { if (!keep.has(t) && t !== abc && t !== glowTex()) t.dispose(); }); root.removeFromParent();
}
