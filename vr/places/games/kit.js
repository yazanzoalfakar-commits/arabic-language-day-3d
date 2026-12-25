// أدوات الغرفة: خامة مضاءة خفيفة للأشياء الحية، ولوح ورق يُكتب عليه، وقصاصات، وخط منقط، وأوتار
import * as THREE from 'three';
import { model, grab, canvas, wrap, time, clamp, TAU, V } from '../../kit.js';

export const COL = { teal: '#1f8f86', coral: '#e2583e', saf: '#f0a92b', ind: '#33519e', plum: '#8a3b6b', wood: '#a06a3e', clay: '#d08a5c', ink: '#3b2114', paper: '#fdf3df' };
export const ar = n => n.toLocaleString('ar-EG', { useGrouping: false }), mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const SUN = new THREE.Vector3(.42, .82, .39).normalize();
// ضوء واحد لكل ما يتحرك: شمس من فتحة السقف، وسماء من فوق، ودفء من الأرض. يطابق خبز الغرفة ولا يكلّف نورًا حيًا
export const LIGHT = `vec3 lit(vec3 c, vec3 n, float ao){ float s = max(dot(n, vec3(${SUN.x.toFixed(3)}, ${SUN.y.toFixed(3)}, ${SUN.z.toFixed(3)})) * .8 + .2, 0.); vec3 h = mix(vec3(.62, .47, .34), vec3(.80, .82, .84), n.y * .5 + .5); return c * (h * ao * .74 + vec3(1., .90, .72) * s * .62); }
vec3 out3(vec3 c){ c = c * (2.51 * c * .62 + .03) / (c * (2.43 * c * .62 + .59) + .10); return pow(clamp(c * 1.02, 0., 1.), vec3(.4545)); }`;
export function clay(color, o = {}){ return new THREE.ShaderMaterial({ vertexColors: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.fade, depthWrite: !o.fade || o.depth !== false, uniforms: { c: { value: new THREE.Color(color) }, glow: { value: 0 }, alpha: { value: 1 } },
  vertexShader: `varying vec3 n, v; varying float a; void main(){ vec4 p = vec4(position, 1.); vec3 m = normal; v = vec3(1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; m = mat3(instanceMatrix) * m;
    #endif
    #ifdef USE_INSTANCING_COLOR
      v = instanceColor;
    #endif
    a = color.r; n = normalize(mat3(modelMatrix) * m); gl_Position = projectionMatrix * modelViewMatrix * p; }`,
  fragmentShader: `uniform vec3 c; uniform float glow, alpha; varying vec3 n, v; varying float a; ${LIGHT} void main(){ vec3 m = normalize(n) * (gl_FrontFacing ? 1. : -1.), k = c * v; gl_FragColor = vec4(out3(mix(lit(k, m, a), k * 1.7 + .10, glow)), alpha); }` }); }
const white = g => { if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
export const box = (w, h, d, color) => new THREE.Mesh(white(new THREE.BoxGeometry(w, h, d)), clay(color));

let K = null, J = null;
export const KIT_FILES = ['assets/games-kit.glb', 'assets/games-kit.json'];
export async function loadKit(){ K = await model('games-kit', { normals: true }); J = JSON.parse(new TextDecoder().decode(await grab('assets/games-kit.json' + V))); for (const k in K) white(K[k].geometry); return K; }
export const geo = n => K[n].geometry, info = () => J, piece = (n, color, o) => new THREE.Mesh(geo(n), clay(color, o));

/* ───── لوح ورق: يُكتب عليه، ويرفّ قليلًا، وحوافه مقصوصة باليد ───── */
export function sheet(w, h, px = 1400, o = {}){
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 20, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: t }, t: time, f: { value: o.flap ?? .02 }, k: { value: 1 }, W: { value: w } }, vertexShader: 'varying vec2 u; varying float s; uniform float t, f, W; void main(){ u = uv; vec3 p = position; float a = p.x * 3.1 + t * 1.7; p.z += sin(a) * f * (1.2 - uv.y) + (.25 - pow(p.x / W, 2.)) * f * 2.; s = cos(a) * f * 3.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 u; varying float s; void main(){ vec4 c = texture2D(map, gl_FrontFacing ? u : vec2(1. - u.x, u.y)); if (c.a * k < .02) discard; gl_FragColor = vec4(pow(c.rgb, vec3(.4545)) * (1. + s), c.a * k); }' })); m.name = 'لوح'; m.renderOrder = 4; m.visible = false;
  const base = (tone = COL.paper, edge = COL.coral) => { const W = c.width, H = c.height, r = i => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, d = 7; g.clearRect(0, 0, W, H); g.beginPath(); const P = []; for (let x = 14; x < W - 14; x += 46) P.push([x, 12 + r(x) * d]); for (let y = 14; y < H - 14; y += 46) P.push([W - 12 - r(y + 7) * d, y]); for (let x = W - 14; x > 14; x -= 46) P.push([x, H - 12 - r(x + 3) * d]); for (let y = H - 14; y > 14; y -= 46) P.push([12 + r(y + 11) * d, y]); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = tone; g.fill(); g.save(); g.clip(); g.globalAlpha = .05; g.strokeStyle = '#8a5a2c'; g.lineWidth = 1.5; for (let i = 0; i < 150; i++){ const x = r(i) * W, y = r(i + 400) * H, a = r(i + 80) * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 9); g.stroke(); } g.globalAlpha = 1;
    // شريط مثلثات منسوج في الأسفل
    if (edge){ g.fillStyle = edge; const n = Math.round(W / 40), s = W / n; for (let i = 0; i < n; i++){ g.beginPath(); g.moveTo(i * s + 4, H - 8); g.lineTo(i * s + s / 2, H - 34); g.lineTo(i * s + s - 4, H - 8); g.fill(); } } g.restore(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; };
  const text = (s, y, px, col = COL.ink, font = '700 PX "El Messiri"', rows = 1, max = c.width - 110, gap = 1.42) => { let L; do { g.font = font.replace('PX', px + 'px'); L = wrap(g, s, max); } while ((L.length > rows || L.some(l => g.measureText(l).width > max)) && (px -= 2) > 22); g.fillStyle = col; L.forEach((l, i) => g.fillText(l, c.width / 2, y + i * px * gap)); return y + (L.length - 1) * px * gap; };
  return { mesh: m, g, c, w, h, base, text, done(){ t.needsUpdate = true; m.visible = true; }, set k(v){ m.material.uniforms.k.value = v; m.visible = v > .02; }, get k(){ return m.material.uniforms.k.value; } };
}
// بطاقة صغيرة تطفو: اسم حرف، أو «+١»
export function tag(w = .5, h = .16, px = 512){ const s = sheet(w, h, px, { flap: 0 }); s.write = (t, { bg = COL.ink, ink = '#fff4dc', size = .56, font = '700 PX "El Messiri"' } = {}) => { const { g, c } = s, H = c.height; g.clearRect(0, 0, c.width, H); g.direction = 'rtl'; g.textAlign = 'center'; let p = H * size; do g.font = font.replace('PX', p + 'px'); while (g.measureText(t).width > c.width - H * .6 && (p -= 2) > 16); const w = g.measureText(t).width + H * .7; if (bg){ g.fillStyle = bg; g.beginPath(); g.roundRect((c.width - w) / 2, 2, w, H - 4, H * .44); g.fill(); } g.fillStyle = ink; g.fillText(t, c.width / 2, H / 2 + p * .32); s.done(); return s; }; return s; }

/* ───── قصاصات ورق تتطاير، كلها في نداء رسم واحد ───── */
export function confetti(n = 150){
  const q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); q.index = b.index; q.setAttribute('position', b.attributes.position); const o = new Float32Array(n * 4).fill(-99), v = new Float32Array(n * 4), c = new Float32Array(n * 3), P = [COL.teal, COL.coral, COL.saf, COL.ind, COL.plum, '#fff3da'].map(x => new THREE.Color(x).convertLinearToSRGB()); const A = [['o', o, 4], ['v', v, 4], ['c', c, 3]].map(([k, a, s]) => { const t = new THREE.InstancedBufferAttribute(a, s); t.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, t); return t; });
  const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: 'attribute vec4 o, v; attribute vec3 c; uniform float t; varying vec3 k; void main(){ float a = t - o.w, s = v.w * smoothstep(0., .08, a) * smoothstep(2.6, 1.9, a); vec3 p = o.xyz + v.xyz * (1. - exp(-a * 2.6)) / 2.6; p.y -= a * a * .34; float r = a * (5. + v.w * 90.) + v.x * 9.; vec2 e = position.xy * vec2(1., .62) * s; vec3 X = vec3(cos(r), 0., sin(r)), Y = vec3(sin(r) * .7, .55, -cos(r) * .7); k = c * (.82 + .25 * abs(cos(r))); if (a < 0. || a > 2.6) p = vec3(0., -50., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p + X * e.x + Y * e.y, 1.); }', fragmentShader: 'varying vec3 k; void main(){ gl_FragColor = vec4(k, 1.); }' })); m.frustumCulled = false; m.name = 'قصاصات'; let i = 0;
  m.userData.burst = (p, k = 40, power = 1.6, size = .035) => { for (let j = 0; j < k; j++, i = (i + 1) % n){ const a = Math.random() * TAU, u = Math.random() * 1.6 - .4, r = Math.sqrt(1 - Math.min(1, u * u)) * power; o.set([p.x, p.y, p.z, time.value + Math.random() * .06], i * 4); v.set([Math.cos(a) * r * 1.6, (u + .5) * power * 1.5, Math.sin(a) * r * 1.6, size * (.6 + Math.random())], i * 4); P[j % P.length].toArray(c, i * 3); } for (const x of A) x.needsUpdate = true; }; return m;
}
/* ───── نقاط تسير على مسار: دليل الرمي ومسار المقلاع ───── */
export function trail(n = 26){
  const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', p); g.setAttribute('i', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => i / n), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, a: { value: 0 }, px: { value: 900 }, c: { value: new THREE.Color(COL.coral).convertLinearToSRGB() }, s: { value: .026 } }, vertexShader: 'attribute float i; uniform float t, px, s; varying float o; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); o = (.45 + .55 * pow(.5 + .5 * cos((i - fract(t * .9)) * 6.283), 3.)) * smoothstep(1.02, .8, i) * smoothstep(-.02, .1, i); gl_Position = projectionMatrix * v; gl_PointSize = max(2.5, px * s * (.7 + .5 * o) / -v.z); }', fragmentShader: 'uniform vec3 c; uniform float a; varying float o; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(mix(vec3(1., .97, .9), c, smoothstep(.40, .30, d)), o * a); }' })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.name = 'مسار';
  return { mesh: m, n, set(f, a = 1){ for (let i = 0; i < n; i++){ const q = f(i / (n - 1)); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true; m.visible = true; m.material.uniforms.a.value = a; }, hide(){ m.visible = false; }, px(v){ m.material.uniforms.px.value = v; } };
}

/* ───── أوتار: كل حرف له نغمة، والصواب جملة صاعدة ─────
   لا تسجيل صوتي هنا لأن نطق الحروف يحتاج معلمًا. حين تصل التسجيلات ضعها في assets/letters باسم 01.mp3 (ألف) إلى 28.mp3 (ياء)، واجعل VOICES = true */
export const VOICES = false; const NOTE = [0, 2, 4, 7, 9], hz = d => 196 * 2 ** ((NOTE[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12), wires = new Map(), voices = new Map();
export function tunes(A){
  const wire = f => { const k = Math.round(f); if (wires.has(k)) return wires.get(k); const c = A.ctx, sr = c.sampleRate, n = Math.round(sr / f), b = c.createBuffer(1, sr * 1.5, sr), d = b.getChannelData(0), r = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++){ const x = Math.random() * 2 - 1; l = l * .45 + x * .55; r[i] = l; } let j = 0; for (let i = 0; i < d.length; i++){ const q = (j + 1) % n; d[i] = r[j]; r[j] = (r[j] * .5 + r[q] * .5) * .9965; j = q; } for (let i = 0; i < 2000; i++) d[d.length - 1 - i] *= i / 2000; wires.set(k, b); return b; };
  const pluck = (f, g = .34, delay = 0, pos = null) => { if (!A.ctx || !A.on) return; const s = A.ctx.createBufferSource(), a = A.ctx.createGain(); s.buffer = wire(f); a.gain.value = g; s.connect(a); if (pos){ const p = A.at([pos.x, pos.y, pos.z], 1.2, .7); a.connect(p); p.connect(A.out); } else a.connect(A.out); s.start(A.ctx.currentTime + delay); };
  const T = { pluck, note: (d, g, w, p) => pluck(hz(d), g, w, p),
    letter(i, pos){ if (VOICES && i < 28){ const k = String(i + 1).padStart(2, '0'), play = b => { const s = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.out); s.start(); }; if (voices.has(k)) return play(voices.get(k)); if (A.ctx) fetch(`assets/letters/${k}.mp3`).then(r => r.arrayBuffer()).then(b => A.ctx.decodeAudioData(b)).then(b => { voices.set(k, b); play(b); }).catch(() => T.note(i % 12, .4, 0, pos)); return; } T.note(i % 12, .42, 0, pos); T.note(i % 12 + 5, .12, .07, pos); },
    chirp(pos, g = .05){ if (!A.ctx) return; const p = pos ? A.at([pos.x, pos.y, pos.z], 1.4, .9) : null; if (p) p.connect(A.out); const f = 1900 + Math.random() * 900; A.tone(p, { f, g, d: .07, bend: 1.45 }); A.tone(p, { f: f * 1.2, g: g * .7, d: .06, bend: 1.3, delay: .09 }); },
    flutter(pos, g = .12){ if (!A.ctx) return; for (let i = 0; i < 4; i++) setTimeout(() => A.burst(null, { f: 700 - i * 60, q: .8, g: g * (1 - i * .18), d: .06 }), i * 62); },
    right(k = 0){ [0, 2, 4, 5].forEach((d, i) => T.note(d + Math.min(k, 6) + 5, .34, i * .085)); A.tone(null, { f: 1568, g: .025, d: .5, echo: .8, delay: .3 }); }, wrong(){ A.burst(null, { f: 420, q: 5, g: .5, d: .09 }); setTimeout(() => A.burst(null, { f: 300, q: 5, g: .45, d: .12 }), 130); T.note(-2, .2, .02); },
    click(){ A.burst(null, { f: 2300, q: 5, g: .22, d: .03 }); A.burst(null, { f: 900, q: 6, g: .3, d: .05 }); }, swish(){ A.burst(null, { f: 900, q: .7, g: .2, d: .22 }); }, stretch(k){ A.tone(null, { f: 110 + k * 130, g: .03, d: .05, type: 'triangle' }); },
    party(){ [[0, 5], [4, 7], [5, 9], [7, 10], [9, 12], [10, 14]].forEach((c, i) => c.forEach(d => T.note(d, .3, i * .15))); [0, .3, .45, .75, .9].forEach((d, i) => setTimeout(() => A.burst(null, { f: i % 2 ? 260 : 150, q: 2.4, g: .5, d: .12, echo: .2 }), d * 1000)); } }; return T;
}
