// غرفة الشكر «المحبرة»: المتحف كله خرج من محبرة واحدة، وهؤلاء من كتبوه.
// الأسماء على صفحات مخطوط مضيئة، وفي الوسط دواة يصعد منها خيط حبر ذهبي إلى القبة. النص يُقرأ من صفحة الشكر في index.html نفسها
import * as THREE from 'three';
import { exitGate } from '../door.js';
import { baked, texture, gloss, glows, dust, canvas, wrap, fit, flat, small, TAU, V, time, clamp } from '../kit.js';

const N = 6, STEP = TAU / N, F = '"IBM Plex Sans Arabic"', M = '"El Messiri"', PAGE = 6.452, INK_Y = .40, INK = '#131a40', GILT = '#a8701c';
const S = 3.5, W = 1200, K = W / S, TOP = 3.75, X = x => W / 2 + x * K, Y = z => (TOP - z) * K;        // لوحة الصفحة: من المتر إلى النقطة
async function read(){ const d = new DOMParser().parseFromString(await (await fetch('../index.html' + V)).text(), 'text/html'), q = s => d.querySelector('#thanks ' + s), T = e => (e?.textContent || '').replace(/\s+/g, ' ').trim(); return { title: T(q('.ty-title')), lead: T(q('.ty-lead')), end: T(q('.ty-end')), blocks: [...d.querySelectorAll('#thanks .ty-block')].map(b => ({ h: T(b.querySelector('h3')), names: [...b.querySelectorAll('.ty-sup b, li')].map(T) })) }; }

/* ───── رسم الصفحات ───── */
// محيط العقد نفسه الذي في blender/thanks_build.py، موسّعًا بمقدار d
function arch(d, base = .5, n = 16){ const AW = 1.85, AZ = 2.42, AR = .9, AT = 62 * Math.PI / 180, r = AR + d, cx = AW - AR, R = [[cx + r, base]]; for (let i = 0; i <= n; i++) R.push([cx + r * Math.cos(AT * i / n), AZ + r * Math.sin(AT * i / n)]); const [x, z] = R.at(-1); return [...R, [0, z + x / Math.tan(AT)], ...R.slice().reverse().map(p => [-p[0], p[1]])]; }
const trace = (g, P) => { g.beginPath(); P.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(z))); g.closePath(); };
const nuqta = (g, x, y, k) => { g.beginPath(); g.moveTo(x, y - k * 1.15); g.lineTo(x + k, y); g.lineTo(x, y + k * 1.15); g.lineTo(x - k, y); g.closePath(); g.fill(); };
function drop(g, x, y, k){ const c = g.createLinearGradient(x - k, y - k, x + k, y + k); c.addColorStop(0, '#e9b65a'); c.addColorStop(1, '#94590f'); g.fillStyle = c; g.beginPath(); g.moveTo(x, y - k * 1.75); g.bezierCurveTo(x + k * .35, y - k * .8, x + k, y - k * .35, x + k, y + k * .22); g.arc(x, y + k * .22, k, 0, Math.PI); g.bezierCurveTo(x - k, y - k * .35, x - k * .35, y - k * .8, x, y - k * 1.75); g.fill(); }
function frame(g, night){
  if (night){ trace(g, arch(-.125, .505)); const c = g.createRadialGradient(W / 2, Y(2.1), 40, W / 2, Y(2.0), W * .62); c.addColorStop(0, '#1b2560'); c.addColorStop(1, '#0b1030'); g.fillStyle = c; g.fill(); }
  // إطار مذهّب: شريط كحلي بين خطين، وفيه نقاط القلم
  trace(g, arch(-.185, .555)); g.strokeStyle = night ? '#0b1030' : '#17215a'; g.lineWidth = .062 * K; g.lineJoin = 'miter'; g.stroke();
  for (const [d, b, w] of [[-.149, .519, 5], [-.221, .591, 5], [-.247, .617, 2.2]]){ trace(g, arch(d, b)); g.strokeStyle = GILT; g.lineWidth = w; g.stroke(); }
  const P = arch(-.185, .555, 40), Q = [...P, P[0]], L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const n = 2 * Math.round(L.at(-1) / .17 / 2); g.fillStyle = '#d9a24a';
  for (let j = 0, i = 1; j < n; j++){ const s = (j + .5) / n * L.at(-1); while (L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1]); nuqta(g, X(Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * t), Y(Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * t), j % 2 ? 4.2 : 7.6); }
}
// أسطر متقاربة الطول، فلا تبقى كلمة وحدها في السطر الأخير
function even(g, t, max){ const n = wrap(g, t, max).length; let w = max; while (w > max * .6 && wrap(g, t, w - 6).length === n) w -= 6; return wrap(g, t, w); }
const put = (g, t, x, z, font, color, align = 'center') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, X(x), Y(z)); };
function heading(g, t, z){ const px = fit(g, t, `700 PX ${M}`, .27 * K, 2.05 * K); put(g, t, 0, z, `700 ${px}px ${M}`, INK); g.fillStyle = GILT; const y = Y(z - .17); for (const s of [-1, 1]){ const c = g.createLinearGradient(W / 2 + s * 40, 0, W / 2 + s * 300, 0); c.addColorStop(0, GILT); c.addColorStop(1, 'rgba(168,112,28,0)'); g.fillStyle = c; g.fillRect(s > 0 ? W / 2 + 40 : W / 2 - 300, y - 1.5, 260, 3); } g.fillStyle = GILT; nuqta(g, W / 2, y, 10); nuqta(g, W / 2 - 24, y, 6); nuqta(g, W / 2 + 24, y, 6); }
function names(g, b){
  heading(g, b.h, 2.98); const n = b.names.length;
  if (n < 5) b.names.forEach((t, k) => { const z = (n > 2 ? 1.54 : 1.62) - (k - (n - 1) / 2) * (n > 2 ? .62 : .74), px = fit(g, t, `700 PX ${M}`, .33 * K, 2.56 * K); drop(g, W / 2, Y(z + (n > 2 ? .32 : .36)), n > 2 ? 14 : 17); put(g, t, 0, z, `700 ${px}px ${M}`, INK); });
  else {                                                      // عمودان، ولكل اسم قطرته. الاسم الأخير الفردي في الوسط
    const rows = Math.ceil(n / 2), dz = Math.min(.262, 1.80 / (rows - 1)), px = Math.min(...b.names.map(t => fit(g, t, `600 PX ${F}`, .196 * K, 1.22 * K)));
    b.names.forEach((t, k) => { const z = 2.53 - (k >> 1) * dz, last = n % 2 && k === n - 1; g.font = `600 ${px}px ${F}`; const w = g.measureText(t).width / K, r = last ? w / 2 : k % 2 ? -.085 : 1.285; put(g, t, r, z, `600 ${px}px ${F}`, INK, 'right'); drop(g, X(r + .088), Y(z + .058), 11); });
  }
}

/* ───── الحبر والذهب: صورة الغرفة من بلندر، لا كاميرا إضافية ───── */
const ENV = `vec2 eq(vec3 d){ return vec2(atan(d.z, d.x) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5); }`;
// ما ينعكس عليه الحبر والأرض: صورة الغرفة، وفوقها اللوحات نفسها بأسمائها في مكانها الصحيح (شريط واحد فيه الصفحات الست)
const PAGES = `uniform sampler2D pg; vec4 page(vec3 p, vec3 r){ float t = 99., k = 0.; vec2 q = vec2(0.); for (int i = 0; i < 6; i++){ float a = float(i) * 1.04719755; vec3 n = vec3(sin(a), 0., -cos(a)); float d = dot(r, n), h = (${PAGE.toFixed(3)} - dot(p, n)) / max(d, 1e-4); if (d > 1e-4 && h < t){ t = h; k = float(i); vec3 x = p + r * h; q = vec2(x.x * cos(a) + x.z * sin(a), x.y); } }
  vec2 g = vec2(q.x / ${S.toFixed(1)} + .5, (q.y - ${(TOP - S).toFixed(3)}) / ${S.toFixed(1)}); vec2 e = step(vec2(.004), g) * step(g, vec2(.996)); return texture2D(pg, vec2((k + clamp(g.x, .004, .996)) / 6., g.y)) * e.x * e.y; }`;
// أرض مصقولة: لمعة شفافة فوق الأرض المخبوزة، تقوى كلما مال النظر، وفيها عروق رخام خفيفة
const shineMat = (map, pg) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: map }, pg: { value: pg } },
  vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 w; uniform sampler2D map; ${ENV} ${PAGES} float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ vec3 v = normalize(w - cameraPosition); vec2 b = vec2(n(w.xz * 1.7), n(w.zx * 1.9 + 7.)) - .5; vec3 m = normalize(vec3(b.x * .012, 1., b.y * .012)), r = reflect(v, m), p = vec3(w.x, 0., w.z); float q = dot(p, r), s = -q + sqrt(max(q * q - dot(p, p) + 43.56, 0.)); vec3 c = texture2D(map, eq(normalize(p + r * s))).rgb; vec4 g = page(p, r); c = c * (1. - g.a) + g.rgb;
      float F = .13 + .55 * pow(clamp(1. + v.y, 0., 1.), 3.); F *= (.86 + .28 * n(w.xz * 1.3)) * smoothstep(1.62, 1.95, length(w.xz)); vec2 z = w.xz * .9; float a = n(z + n(z * 2.3) * 2.2) * .7 + n(z * 4.1) * .3, k = smoothstep(.035, .0, abs(a - .5)) * n(z * 1.9) * (1. - F);
      gl_FragColor = vec4(c * F + vec3(.085, .08, .11) * k, F * .72 + k * .08); }` });
// سطح الحبر: يعكس الغرفة في مكانها الصحيح (كرة نصف قطرها 6.6 م)، ويتموج ببطء من موضع خروج الخيط
const inkMat = (map, pg) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, pg: { value: pg }, t: time, o: { value: new THREE.Vector2(.98, -.05) } },
  vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec3 w; uniform sampler2D map; uniform float t; uniform vec2 o; ${ENV} ${PAGES}
    void main(){ vec3 v = normalize(w - cameraPosition); vec2 q = w.xz - o; float d = length(q), a = .0065 * exp(-d * 1.1) * cos(d * 17. - t * 1.5) + .0016 * sin(w.x * 5. + t * .5) * cos(w.z * 6. - t * .4); vec3 n = normalize(vec3(-q.x / (d + .06) * a, 1., -q.y / (d + .06) * a)), r = reflect(v, n); vec3 p = vec3(w.x, 0., w.z); float b = dot(p, r), s = -b + sqrt(b * b - dot(p, p) + 43.56);
      vec3 c = texture2D(map, eq(normalize(p + r * s))).rgb; vec4 g = page(p + vec3(0., w.y, 0.), r); c = c * (1. - g.a) + g.rgb; float f = .40 + .55 * pow(1. - max(-v.y, 0.), 3.); gl_FragColor = vec4(vec3(.012, .016, .045) + c * f * vec3(1., .95, .88), 1.); }` });
const goldMat = map => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map } },
  vertexShader: `varying vec3 w, n; void main(){ mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    vec4 p = m * vec4(position, 1.); w = p.xyz; n = mat3(m) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `varying vec3 w, n; uniform sampler2D map; ${ENV}
    void main(){ vec3 v = normalize(w - cameraPosition), m = normalize(n); if (dot(m, v) > 0.) m = -m; vec3 r = reflect(v, m), e = texture2D(map, eq(r)).rgb; float l = dot(e, vec3(.3, .5, .2)), f = pow(1. + dot(m, v), 4.), k = .5 + .5 * dot(m, normalize(vec3(.35, -.75, .55)));
      vec3 c = mix(vec3(.24, .10, .015), vec3(1., .76, .38), smoothstep(.06, .78, l * .72 + k * k * .62)); c = mix(c, vec3(1., .92, .72), smoothstep(.55, 1., l) * .75) + vec3(.42, .30, .15) * f * .45; gl_FragColor = vec4(c, 1.); }` });

export function thanksPlace(){
  return { key: 'thanks', title: 'شكر وتقدير', files: ['assets/hall-8-thanks.glb', 'assets/hall-8-thanks-bays.webp', 'assets/hall-8-thanks-room.webp', 'assets/hall-8-thanks-center.webp', 'assets/thanks-env.webp', 'assets/thanks-gold.webp'], spawn: { x: 0, z: 3.6, yaw: 0, pitch: .15 },
    walk(x, z){ const d = Math.hypot(x, z); return d > 1.95 && d < 5.2 ? 0 : null; }, base: () => 0, surface: () => 'marble', hop: (h, x, z) => Math.hypot(x, z) < 5.2,
    async build(root, api){
      const logo = new THREE.ImageLoader().loadAsync('../assets/intro-art.webp').catch(e => { console.warn('شعار', e.message); return null; });
      const [{ m, mat }, D, env, soft, art] = await Promise.all([baked('hall-8-thanks', ['bays', 'room', 'center']), read(), texture('assets/thanks-env.webp', { flip: true, srgb: false, mips: false }), texture('assets/thanks-gold.webp', { flip: true, srgb: false, mips: false }), logo]);
      env.wrapS = soft.wrapS = THREE.RepeatWrapping;
      const I = new THREE.InstancedMesh(m.bay0.geometry, mat.bays, N), Q = new THREE.Matrix4(); I.name = 'أقواس'; for (let i = 0; i < N; i++) I.setMatrixAt(i, Q.makeRotationY(-i * STEP)); I.computeBoundingSphere(); root.add(I); m.room.material = mat.room; m.center.material = mat.center; root.add(m.room, m.center);
      // شريط الانعكاس: كل لوحة تُرسم فيه مصغرة ساعة رسمها
      const AT = small ? 256 : 512, strip = document.createElement('canvas'); strip.width = AT * N; strip.height = AT; const sg = strip.getContext('2d'), pages = new THREE.CanvasTexture(strip); sg.direction = 'rtl'; sg.textBaseline = 'alphabetic'; pages.colorSpace = THREE.NoColorSpace; pages.generateMipmaps = true; pages.minFilter = THREE.LinearMipmapLinearFilter; pages.premultiplyAlpha = true;
      // الدواة: صورة الغرفة في الحبر، وفوقها لمعة الماء الجاهزة
      const ink = new THREE.Mesh(new THREE.CircleGeometry(1.352, 64).rotateX(-Math.PI / 2), inkMat(env, pages)); ink.position.y = INK_Y; ink.name = 'حبر'; root.add(ink); const water = gloss(1.35, { color: '#0a1238', base: .86, y: INK_Y + .002 }); water.renderOrder = 2; root.add(water);
      const gold = goldMat(soft); m.ink.geometry.computeVertexNormals(); m.ink.material = gold; m.ink.name = 'خيط الحبر'; root.add(m.ink);
      // صفحات الأسماء
      const hang = (i, draw, night) => { const a = -i * STEP, p = new THREE.Mesh(new THREE.PlaneGeometry(S, S), flat(canvas(W, W, g => { frame(g, night); draw(g); }), { transparent: true, depthWrite: false })); p.position.set(-Math.sin(a) * PAGE, TOP - S / 2, -Math.cos(a) * PAGE); p.rotation.y = a; p.renderOrder = 2; p.name = 'لوح شكر'; root.add(p); sg.save(); sg.translate(i * AT, 0); sg.scale(AT / W, AT / W); sg.beginPath(); sg.rect(0, 0, W, W); sg.clip(); frame(sg, night); draw(sg); sg.restore(); pages.needsUpdate = true; return p; };
      const shine = new THREE.Mesh(new THREE.CircleGeometry(6.9, 6).rotateX(-Math.PI / 2), shineMat(env, pages)); shine.position.y = .004; shine.renderOrder = 1; shine.name = 'لمعة الأرض'; root.add(shine);
      hang(0, g => { const px = fit(g, D.title, `700 PX ${M}`, .56 * K, 2.4 * K); put(g, D.title, 0, 2.55, `700 ${px}px ${M}`, INK); g.fillStyle = GILT; nuqta(g, W / 2, Y(2.27), 11); nuqta(g, W / 2 - 27, Y(2.27), 7); nuqta(g, W / 2 + 27, Y(2.27), 7); const f = `500 ${.158 * K}px ${F}`; g.font = f; even(g, D.lead, 2.5 * K).forEach((l, k) => put(g, l, 0, 1.94 - k * .262, f, INK)); });
      const [sup, dev, act] = D.blocks; if (dev) hang(1, g => names(g, dev)); if (sup) hang(5, g => names(g, sup)); if (act) hang(2, g => names(g, act));
      hang(4, g => { if (art){ const h = 1.72 * K, w = h * art.width / art.height; g.drawImage(art, W / 2 - w / 2, Y(3.02), w, h); } const px = fit(g, D.end, `700 PX ${M}`, .23 * K, 2.4 * K); put(g, D.end, 0, .93, `700 ${px}px ${M}`, '#ffd08a'); }, true);
      const R = 6.2, a = -3 * STEP, gate = await exitGate({ both: false, scale: .84 }), d = gate.userData.door; gate.position.set(-Math.sin(a) * (R - .72), .02, -Math.cos(a) * (R - .72)); gate.rotation.y = a; d.userData.near = 1.2; root.add(gate); this.doors = [d];
      // قطرة لكل اسم: تصعد من الحبر حتى تصير خطًا. وتختفي ما دامت أمام كلام، فلا تغطي اسمًا
      const n = D.blocks.reduce((s, b) => s + b.names.length, 0), G = new THREE.SphereGeometry(1, 10, 8), P = G.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0){ const k = -P.getY(i); P.setXYZ(i, P.getX(i) * (1 - .45 * k), P.getY(i) * (1 + .9 * k), P.getZ(i) * (1 - .45 * k)); } G.computeVertexNormals();
      const drops = new THREE.InstancedMesh(G, goldMat(soft), n), size = new Float32Array(n), v = new THREE.Vector3(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(); drops.name = 'قطرات'; drops.frustumCulled = false; root.add(drops);
      const covers = (h, p) => { for (let i = 0; i < N; i++){ if (i === 3) continue; const a = i * STEP, nx = Math.sin(a), nz = -Math.cos(a), dn = (p.x - h.x) * nx + (p.z - h.z) * nz; if (dn <= 0) continue; const t = (PAGE - h.x * nx - h.z * nz) / dn, y = h.y + (p.y - h.y) * t, s = (h.x + (p.x - h.x) * t) * -nz + (h.z + (p.z - h.z) * t) * nx; if (Math.abs(s) < 1.62 && y > .5 && y < 3.45) return true; } return false; };
      this.update = (dt, now, player) => { const T = api.reduced ? 0 : now * .011; for (let i = 0; i < n; i++){ const u = (i / n + T) % 1; v.set(.98 + .022 * Math.sin(u * 9 + i), .47 + u * 2.14, -.05 + .022 * Math.cos(u * 7 + i * 2)); const goal = covers(player.head, v) ? 0 : (.55 + .45 * Math.sin(i * 5.1)) * .008 + .015; size[i] += (goal * clamp(u * 9) * clamp((1 - u) * 14) - size[i]) * Math.min(1, dt * 5); sc.setScalar(Math.max(size[i], 1e-5)); drops.setMatrixAt(i, Q.compose(v, q0, sc)); } drops.instanceMatrix.needsUpdate = true; };
      const L = []; for (let i = 0; i < N; i++){ const b = -i * STEP; for (const x of [-3, 3]){ const r = 5.93; L.push([x * Math.cos(b) - r * Math.sin(b), 3.45, -x * Math.sin(b) - r * Math.cos(b), 1]); } } root.add(glows(L, { size: .62, power: .34 }), dust(small ? 14 : 28, 5, 4.6, { power: .35 }));
    },
    targets(){ return this.doorMeshes; },
    sounds(A){ A.bed({ freq: 260, gain: .025, rate: .06 }); A.hum([130.8, 196, 261.6], .01); A.drops([.98, .4, -.05]); }
  };
}
