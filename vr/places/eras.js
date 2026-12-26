// عبر العصور: ثمانية أبواب، وراء كل باب مشهد مجسم من عصره، وعلى جانبيه لوحان: كلام بصورته، وصور بأسمائها. وفي الوسط شجرة أوراقها حروف
import * as THREE from 'three';
import { model, texture, grab, V, glows, dust, flame, TAU, small, time, wrap, fit, flat, lerp, clamp, canvas } from '../kit.js';
import { photos } from '../exhibits.js';
import { pages } from './hall.js';
import { luxe } from '../luxe.js';
import { under, gild, eraWall, eraSky, eraBase, goldBark } from '../shine.js';
import { exitGate } from '../door.js';
import { ERAS } from '../../museum/pages.js?v=20261225-1';

const S = .92, N = 8, R = 10, step = TAU / N, F = '"IBM Plex Sans Arabic"', LIST = pages(ERAS, 'العربية عبر العصور');
const TW = 800, TH = 1380, GW = 640, GH = 1104, PW = 1.54, PH = 2.74;          // مقاس اللوحين بالبكسل، ثم بمقاس بلندر
const DOOR = { a: 5.5 * step, r: 3.05 }, CORE = 1.5 * S, WALK = 8.75 * S, FROM = { a: 3.5 * step, r: 6.5 };
const river = (v, t) => { const a = v * step, r = 1.5 + 8.2 * t, b = a + .3 * Math.sin(TAU * t) * (1 - t); return [-r * Math.sin(b), -r * Math.cos(b)]; };

// الأرض: لازورد داكن مصقول كالماء الساكن بنقشه نفسه، ومن كل باب لسان ضوء بلون عصره (لونه مأخوذ من صورة المشهد نفسه)
const FLOOR = `vec2 gq = vec2(p.x, -p.y) * .23630 + .5, px = fwidth(gq); float t0 = texture2D(gi, gq).r, wd = clamp(max(px.x, px.y) * 14., .04, .5), g = smoothstep(.5 - wd, .5 + wd, t0), nr = smoothstep(.010, .002, max(px.x, px.y)), ed = smoothstep(.26, .06, abs(texture2D(gi, gq, 2.5).r - .5)) * smoothstep(.014, .003, max(px.x, px.y));
  vec3 nv = mix(vec3(.0045, .0085, .046), vec3(.011, .021, .098), v) + vein * vec3(.045, .046, .070), ln2 = mix(vec3(.014, .030, .150), vec3(.026, .052, .215), v); float rr0 = length(p), band = smoothstep(7.42, 7.45, rr0) * smoothstep(8.37, 8.34, rr0); c = mix(nv, ln2, g) * (1. - ed * .4); float gl0 = ed * .34;
  { float a7 = atan(p.x, p.y) * 40. / 6.2831853, ia = floor(a7), big = step(.5, mod(ia, 2.)); vec2 s7 = abs(vec2((fract(a7) - .5) * rr0 * .1570796, rr0 - 7.895)); float d7 = min(max(s7.x, s7.y), (s7.x + s7.y) * .7071), z7 = mix(.17, .27, big); vec3 iv = mix(vec3(.62, .54, .42), vec3(.46, .37, .26), v) - vein * .16; c = mix(c, iv, band); c = mix(c, mix(vec3(.010, .030, .16), vec3(.012, .13, .15), big), band * smoothstep(z7 + .008, z7 - .004, d7)); gl0 = mix(gl0, max(ln(d7 - z7, .012), smoothstep(.07, .06, d7)), band); }
  gl0 = max(gl0, max(ln(rr0 - 7.43, .022), ln(rr0 - 8.36, .022))); gl0 = max(gl0, max(ln(rr0 - 2.05, .018), ln(rr0 - 2.20, .007))); c = mix(c, vec3(.62, .37, .10), gl0 * .85);
  float R9 = ${(R * S).toFixed(3)}, an = atan(-p.x, -p.y), st = 6.2831853 / 8., id = floor(an / st + .5), da = an - id * st, rr = length(p), al2 = rr * cos(da), lat = rr * sin(da), s9 = max(R9 - al2, 0.), hw = 1.15 + .24 * s9; vec3 dr = vec3(-sin(id * st) * (R9 + 1.), 2.1, -cos(id * st) * (R9 + 1.)) - ec; vec3 ec9 = pow(textureLod(eL, dr, 6.).rgb, vec3(2.2)); l += ec9 / (max(ec9.r, max(ec9.g, ec9.b)) * .6 + .12) * smoothstep(hw, hw * .45, abs(lat)) * exp(-s9 * .50) * 2.6;
  ref = mix(mix(.33, .24, g), .18, band) * (1. - gl0 * .5) + .50 * f;`;

/* ───── الرسم على اللوحين ───── */
// الصورة كاملة بلا قص، ووراءها نسخة معتمة منها تملأ الفراغ
function picture(g, im, x, y, w, h){
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#141c44'; g.fillRect(x, y, w, h);
  if (im){ const c = Math.max(w / im.width, h / im.height) * 1.15, k = Math.min(w / im.width, h / im.height), W = im.width * k, H = im.height * k; if (W < w - 2 || H < h - 2){ g.filter = 'blur(18px)'; g.globalAlpha = .45; g.drawImage(im, x + (w - im.width * c) / 2, y + (h - im.height * c) / 2, im.width * c, im.height * c); g.filter = 'none'; g.globalAlpha = 1; } g.drawImage(im, x + (w - W) / 2, y + (h - H) / 2, W, H); }
  g.restore();
}
const credit = a => a.by ? `${a.by} · ${a.lic}` : a.img.startsWith('File:') ? 'ويكيميديا كومنز' : '';
const base = (g, w, h) => { g.fillStyle = '#0b1030'; g.fillRect(0, 0, w, h); g.direction = 'rtl'; };
function textBoard(g, a){
  const M = 58, w = TW - M * 2, X = TW - M, foot = 118, top = 520; base(g, TW, TH); picture(g, a.pic, 0, 0, TW, 452);
  g.fillStyle = '#0b1030'; g.fillRect(0, 452, TW, 4); g.fillStyle = '#d7a04c'; g.fillRect(0, 454, TW, 4); g.textAlign = 'right'; g.font = `500 25px ${F}`; g.fillStyle = '#c9d1ea'; let y = 494; { let t = a.cap || ''; while (t && g.measureText(t).width > w) t = t.replace(/\s*\S+\s*…?$/, '…'); g.fillText(t, X, y); }
  const V_ = (a.verse || '').split(/<br>|<small>/).map(s => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean); let s = 56, L;
  for (; s > 25; s--){ g.font = `400 ${s}px ${F}`; L = { b: a.body.map(p => wrap(g, p, w)) }; g.font = '700 66px "El Messiri"'; L.t = wrap(g, a.title, w); L.q = Math.max(42, s); g.font = `700 ${L.q}px Amiri`; L.v = V_.flatMap(v => wrap(g, v, w)); L.h = top + L.t.length * 78 + 56 + L.b.flat().length * s * 1.52 + L.b.length * s * .34 + (L.v.length ? L.v.length * L.q * 1.42 + 30 : 0); if (L.h <= TH - foot) break; }
  y = top; for (const t of L.t){ y += 66; g.font = '700 66px "El Messiri"'; g.fillStyle = '#fff1d6'; g.fillText(t, X, y); y += 12; } y += 34; g.font = `500 31px ${F}`; g.fillStyle = '#ffb65c'; g.fillText(a.n ? `${a.era} · ${a.place}` : a.era, X, y); y += 22;
  g.font = `400 ${s}px ${F}`; g.fillStyle = '#e6eaf8'; for (const p of L.b){ for (const t of p){ y += s * 1.1; g.fillText(t, X, y); y += s * .42; } y += s * .34; }
  if (L.v.length){ y += 10; g.fillStyle = '#1b2350'; g.fillRect(M - 16, y, w + 32, L.v.length * L.q * 1.42 + 20); g.textAlign = 'center'; g.font = `700 ${L.q}px Amiri`; g.fillStyle = '#ffe2ae'; for (const t of L.v){ y += L.q * 1.12; g.fillText(t, TW / 2, y); y += L.q * .3; } }
  g.fillStyle = '#ffb65c'; g.beginPath(); g.roundRect(M, TH - 92, 296, 66, 33); g.fill(); g.textAlign = 'center'; g.font = '600 34px "El Messiri"'; g.fillStyle = '#0b1030'; g.fillText('الصفحة التالية', M + 148, TH - 47);
  g.textAlign = 'right'; g.font = `500 30px ${F}`; g.fillStyle = '#c9d1ea'; g.fillText(`${(a.n + 1).toLocaleString('ar-EG')} من ${a.of.toLocaleString('ar-EG')}`, X, TH - 48); return L.h <= TH - foot;
}
function gallery(g, P){                                            // صور الأجزاء الثلاثة، وتحت كل صورة اسمها وصاحبها
  base(g, GW, GH); const h = GH / 3; let ok = true; P.slice(1).forEach((a, i) => { const y = i * h + 14; picture(g, a.pic, 34, y, GW - 68, h - 104); g.strokeStyle = '#d7a04c'; g.lineWidth = 4; g.strokeRect(34, y, GW - 68, h - 104);
    let s = 25, L; do { g.font = `500 ${s}px ${F}`; L = wrap(g, a.cap || a.title, GW - 84); } while (L.length > 2 && --s > 18); if (L.length > 2) ok = false; g.textAlign = 'right'; g.fillStyle = '#fff1d6'; L.forEach((t, j) => g.fillText(t, GW - 42, y + h - 104 + 30 + j * (s + 4))); const c = credit(a); if (c && L.length < 3){ fit(g, c, `400 PX ${F}`, 17, GW - 90, 12); g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = '#9fb0de'; g.fillText(c, 42, y + h - 104 + 30 + L.length * (s + 4) - 2); g.direction = 'rtl'; } }); return ok;
}
async function bitmap(url){ const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return createImageBitmap(await r.blob()); }

/* ───── أوراق الشجرة: كل حرف معلق بخيطه، يتمايل ويلمع ───── */
function leaves(J){
  const HALF = []; const C = [[1.05, .84, .56], [.86, .58, .2], [1.05, 1, .88]], P = [], H = [], K = [], I = [], lp = [], lh = [], lk = []; let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [li, mi, x, y, z, rz, s, d] of J.leaves){ const L = J.letters[li], b = P.length / 3, c = Math.cos(rz), n = Math.sin(rz), ph = rnd() * TAU; for (let i = 0; i < L.p.length; i += 2){ const u = L.p[i] * s; P.push(u * c, L.p[i + 1] * s - d, -u * n); H.push(x, z + d, -y, ph); K.push(...C[mi]); } for (const i of L.i){ I.push(b + i); if (lp.length % 12 === 0) HALF.push(b + i); } lp.push(0, 0, 0, 0, -d - .02, 0); for (let k = 0; k < 2; k++){ lh.push(x, z + d, -y, ph); lk.push(.42, .28, .1); } }
  const geo = (p, h, k, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(h, 4)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 3)); if (i) g.setIndex(i); return g; };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: 'attribute vec4 h; attribute vec3 k; uniform float t; varying vec3 c; void main(){ float a = .16 * sin(t * .9 + h.w) + .05 * sin(t * 2.3 + h.w * 3.), b = .5 * sin(t * .5 + h.w * 2.); vec3 p = position; p.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xz; p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; c = k * (.8 + .28 * pow(.5 + .5 * sin(t * 1.1 + h.w * 5. + h.y), 3.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + h.xyz, 1.); }', fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4(min(c, 1.), 1.); }' });
  const G = new THREE.Group(), A = new THREE.Mesh(geo(P, H, K, I), m), B = new THREE.LineSegments(geo(lp, lh, lk), m); A.name = 'أوراق'; B.name = 'خيوط'; A.frustumCulled = B.frustumCulled = false; G.add(A, B);
  // صورتها في الأرض: ورقة من كل ورقتين، أخفت كلما علت
  const g2 = new THREE.BufferGeometry(); for (const k in A.geometry.attributes) g2.setAttribute(k, A.geometry.attributes[k]); g2.setIndex(HALF); const m2 = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time }, vertexShader: m.vertexShader.replace('gl_Position =', 'vec3 P9 = p + h.xyz; c *= exp(-P9.y * .16); P9.y = -P9.y; gl_Position =').replace('vec4(p + h.xyz, 1.)', 'vec4(P9, 1.)'), fragmentShader: m.fragmentShader }), T = new THREE.Mesh(g2, m2); T.frustumCulled = false; T.renderOrder = -10; T.name = 'صورة الأوراق'; G.userData.twin = T; return G;
}
/* ───── أنهار النور: حروف تجري من الجذور إلى كل عصر ───── */
function rivers(){
  const T = canvas(2048, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 128); g.fillStyle = '#fff'; g.font = '700 84px Amiri'; const A = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' '); A.forEach((c, i) => g.fillText(c, (i + .5) * 2048 / A.length, 88)); }, { wrapS: THREE.RepeatWrapping });
  const P = [], U = [], E = [], I = [], n = 40; for (let v = 0; v < N; v++){ const b = P.length / 3; for (let i = 0; i <= n; i++){ const t = i / n, [x, z] = river(v, t), [x1, z1] = river(v, Math.max(0, t - .01)), [x2, z2] = river(v, Math.min(1, t + .01)), l = Math.hypot(x2 - x1, z2 - z1), w = .15 + .13 * t, nx = -(z2 - z1) / l * w, nz = (x2 - x1) / l * w; P.push(x + nx, .02, z + nz, x - nx, .02, z - nz); U.push(t, 0, t, 1); E.push(v, v); if (i < n){ const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('e', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); const hot = { value: new Float32Array(N) };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: time, map: { value: T }, hot }, vertexShader: 'attribute float e; uniform float hot[8]; varying vec2 u; varying float k, h; void main(){ u = uv; k = e; h = hot[int(e + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float t; varying vec2 u; varying float k, h; void main(){ float s = 1. - abs(u.y * 2. - 1.), edge = smoothstep(0., .5, s), rim = smoothstep(.0, .1, s) * smoothstep(.26, .12, s); vec3 c = mix(vec3(1., .72, .36), vec3(.45, .68, 1.), step(.5, mod(k, 2.))); float ab = texture2D(map, vec2(-u.x * 1.15 + t * .022 + k * .13, u.y)).r, flow = .55 + .45 * sin(u.x * 22. - t * 2.2 + k), end = smoothstep(0., .04, u.x) * smoothstep(1., .93, u.x); gl_FragColor = vec4(c * ((.2 + .16 * flow) * edge + rim * .75 + ab * (.75 + .3 * flow)) * (.72 + .6 * h) * end, 1.); }` })); m.renderOrder = 2; m.name = 'أنهار'; m.userData.hot = hot.value; return m;
}

export function erasPlace(){
  const file = 'hall-5-eras', at = ['baysa', 'baysb'], items = []; let dead = false, hot = null, holder = null, L = null;
  const gx = -Math.sin(DOOR.a) * DOOR.r, gz = -Math.cos(DOOR.a) * DOOR.r, ga = DOOR.a;
  return { key: 'eras', title: 'عبر العصور', sub: 'ثمانية عصور', files: [`assets/${file}.glb`, `assets/${file}.json`, ...[...at, 'room', 'center', 'floor'].map(a => `assets/${file}-${a}.webp`)], items,
    spawn: { x: -Math.sin(FROM.a) * FROM.r, z: -Math.cos(FROM.a) * FROM.r, yaw: FROM.a + Math.PI },
    walk(x, z){ const d = Math.hypot(x, z), a = x - gx, b = z - gz, lx = a * Math.cos(ga) - b * Math.sin(ga), lz = a * Math.sin(ga) + b * Math.cos(ga); return d < WALK && d > CORE && !(Math.abs(lx) < .98 && Math.abs(lz) < .42) ? 0 : null; }, base: () => 0, hop: (h, x, z) => Math.hypot(x, z) < WALK, surface: () => 'marble',
    async build(root, api){
      const names = [...at, 'room', 'center'], [m, buf, FL, ...T] = await Promise.all([model(file, { normals: true }), grab(`assets/${file}.json${V}`), texture(`assets/${file}-floor.webp`, { srgb: false }), ...names.map(a => texture(`assets/${file}-${a}.webp`))]), hall = new THREE.Group(); hall.scale.setScalar(S); hall.name = 'القاعة'; root.add(hall);

      L = await luxe({ lite: !!(api.headset || small), U: { lamp: { value: 1 }, glow: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } }, gain: 1.25, box: [[-9.4, 0, -9.4], [9.4, 8.6, 9.4]], center: [0, 2.3, 0], ball: R * S + .25, pats: { g: { img: 'girih' }, l: { img: 'lace' } }, texs: [FL], dual: false });
      const gold = Object.fromEntries(at.map((a, i) => [a, gild(L.E, T[i], { base: .9 })])), bark = goldBark(L.E, T[3]), wall = Object.fromEntries(at.map((a, i) => [a, eraWall(L.E, T[i], L.P.girih, L.P.lace, S, R, !!(api.headset || small))])), solid = [];
      for (let i = 0; i < N; i++) for (const e of ['', 'm']){ const b = m['bay' + i + e]; if (!b) continue; b.material = (e ? gold : wall)[at[i < 4 ? 0 : 1]]; b.name = (e ? 'ذهب' : 'باب') + i; b.rotation.y = -i * step; hall.add(b); solid.push(b); }
      m.room.material = eraSky(L.E, (R + .1) * S, 8.4 * S, 4.4 * S); m.center.material = eraBase(L.E, T[3], S); m.centerm.material = bark; m.centerm.name = 'الشجرة'; const lv = leaves(JSON.parse(new TextDecoder().decode(buf))); hall.add(m.room, m.center, m.centerm, lv); const riv = rivers(); hot = riv.userData.hot; hall.add(riv);
      const f = flame(.55, .85); f.position.set(-.75, .1, -(R + 1.5)); hall.add(f);
      const plane = new THREE.PlaneGeometry(PW, PH);
      LIST.forEach((a, v) => { const an = v * step, g = new THREE.Group(); g.rotation.y = an; hall.add(g); const it = { i: v, a, an, page: 0, lit: .8, pos: new THREE.Vector3(-Math.sin(an) * R * S, 1.6, -Math.cos(an) * R * S) }; items.push(it);
        for (const [n, x, w, h] of [['text', 3.05, TW, TH], ['pics', -3.05, GW, GH]]){ const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const q = new THREE.Mesh(plane, flat(t)); q.position.set(x, 2.145, -(R - .075)); q.name = n === 'text' ? 'لوحة الكلام' : 'لوحة الصور'; g.add(q); solid.push(q); it[n] = { mesh: q, c, g: c.getContext('2d'), t }; }
        it.draw = () => { it.ok = textBoard(it.text.g, a.pages[it.page]); it.text.t.needsUpdate = true; }; it.drawPics = () => { it.okPics = gallery(it.pics.g, a.pages); it.pics.t.needsUpdate = true; }; it.draw(); it.drawPics();
        const go = p => { it.page = p % a.pages.length; it.draw(); api.audio.open(); };
        // زر الصفحة يقلبها. وعلى الشاشة: بقية اللوحة تفتح صفحة القراءة. وفي النظارة: كل صورة تفتح كلامها
        it.text.mesh.userData.act = { kind: 'panel', it, run: h => { const u = h?.uv; if (api.xr || (u && u.y < .085 && u.x < .5)) go(it.page + 1); else api.read(it); } };
        it.pics.mesh.userData.act = { kind: 'panel', it, run: h => { const u = h?.uv; if (api.xr && u) go(1 + Math.min(2, Math.floor((1 - u.y) * 3))); else api.read(it); } };
      });
      root.add(glows(LIST.flatMap((_, v) => { const a = v * step, p = (x, y, r, s) => [(x * Math.cos(a) - r * Math.sin(a)) * S, y * S, (-x * Math.sin(a) - r * Math.cos(a)) * S, s]; return [p(0, 7.3, 9.6, 1.5 * (v + 2) / 10), ...(v ? [] : [p(-.75, .5, 11.4, 1.6)])]; }), { size: 1.5, power: .3, color: '#ffd9a0' }));
      root.add(dust(small ? 90 : 170, 7.6, 6.5, { color: '#ffd79a', power: .6 }));
      const gate = await exitGate(); gate.position.set(gx, 0, gz); gate.rotation.y = ga; root.add(gate); this.doors = [gate.userData.door]; this.dynamic = [];
      // الأرض: تحتها المكان نفسه مقلوبًا: الأبواب بمشاهدها ولوحاتها والقبة والشجرة وباب العودة، ثم الرخام المصقول فوقها
      const fl = m.floor; fl.material = L.floor(0, `vec2(p.x / ${(22 * S).toFixed(3)} + .5, .5 + p.y / ${(22 * S).toFixed(3)})`, FLOOR, { gi: L.P.girih }); fl.name = 'أرض القاعة'; fl.renderOrder = 1; L.shoot(api.renderer, root, [m.center, m.centerm, lv, riv, gate], api.headset || small ? 512 : 768); hall.add(fl); lv.add(lv.userData.twin); // الأقرب يُرسم أولًا فلا يُحسب ما وراءه
      const rank = o => /^لوحة/.test(o.name) ? 1 : /^ذهب/.test(o.name) ? 2 : 3; solid.sort((a, b) => rank(a) - rank(b)); [gate.userData.frame, m.centerm, m.center, ...solid, m.room].forEach((o, i) => o.traverse(q => { if (!q.renderOrder && !q.material?.transparent) q.renderOrder = -1 + i * .01; }));
      under(root, [gate.userData.frame, m.centerm, m.center, ...solid, m.room], { y: 0, fade: .055, order: -10 });
    },
    // الصور محفوظة مع الموقع. كل عصر يُرسم حين تصل صوره
    async after(api, n = 0){ try { for (const it of items){ if (it.loaded) continue; await photos(it.a.pages); await Promise.all(it.a.pages.map(async p => { if (p.photo && !p.pic) p.pic = await bitmap(p.photo); })); if (dead) return; it.draw(); it.drawPics(); await api.upload(it.text.t); await api.upload(it.pics.t); it.loaded = true; } } catch (e){ console.warn('صور العصور', e.message); if (!dead && n < 4) setTimeout(() => { if (!dead) this.after(api, n + 1); }, 2000 * (n + 1)); } },
    targets(){ return [...items.flatMap(i => [i.text.mesh, i.pics.mesh]), ...this.doorMeshes]; },
    update(dt, t, P, api){ let best = null, bd = 5.6; for (const it of items){ const x = it.pos.x - P.head.x, z = it.pos.z - P.head.z, d = Math.hypot(x, z); if (d < bd && (x * P.dir.x + z * P.dir.z) / d > .5){ bd = d; best = it; } } holder = P.pointing?.kind === 'panel' ? P.pointing.it : best; api.near(holder);
      for (const it of items){ const d = Math.hypot(P.head.x - it.pos.x, P.head.z - it.pos.z), k = 1 - Math.exp(-dt * 4); it.lit = lerp(it.lit, it === holder ? 1 : clamp(1.1 - (d - 3) * .04, .78, 1), k); it.text.mesh.material.color.setScalar(it.lit); it.pics.mesh.material.color.setScalar(it.lit); hot[it.i] = lerp(hot[it.i], it === holder ? 1 : 0, k); } },
    hud(){ return holder ? [['الصفحة التالية', () => holder && holder.text.mesh.userData.act.run({ uv: { x: 0, y: 0 } })]] : []; },
    sounds(A){ A.bed({ freq: 210, gain: .04, rate: .05 }); A.hum([110, 164.8, 220], .01); A.crackle([-.75 * S, .5, -(R + 1.5) * S], .12); A.drops([-Math.sin(4 * step) * 11.5, .8, -Math.cos(4 * step) * 11.5]); A.every(5, 12, o => A.burst(o, { f: 2900, q: 12, g: .05, d: .5 }), () => [0, 5, 0]); },
    // للفحص الآلي: هل يكتمل نص كل صفحات كل لوحة؟
    complete(){ let n = 0; for (const it of items){ const was = it.page; let ok = it.okPics; for (it.page = 0; it.page < it.a.pages.length; it.page++){ it.draw(); ok &&= it.ok; } it.page = was; it.draw(); if (ok) n++; } return n; },
    dispose(){ dead = true; L?.dispose(); L = null; for (const it of items) for (const p of it.a.pages){ p.pic?.close?.(); p.pic = null; } }
  };
}
