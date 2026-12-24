// أفلام الدور على الجوال والكمبيوتر: مقاطع أصحابها تُبث من مشغّلها الرسمي (لا تُنسخ ولا تُرفع). المشغّل وراء المشهد، والمشهد شفاف في موضع الشاشة،
// فيظهر الفيلم وراء الستارة والمقاعد. وضوؤه على القاعة والماء من خريطة ألوان صغيرة (light-*.png، ٣٢×١٨ لونًا كل خمس ثوانٍ). النظارة لا تعرض صفحات الويب داخلها، فلها فيلمنا (film.js)
import * as THREE from 'three';
import { youtube } from '../museum/cinema.js?v=20261225-1';
import { canvas, grab, V } from './kit.js';
// مستوى الفيلم يلامس حافتي الشاشة المنحنية: نصف العرض وارتفاع المركز والبعد
const HW = 8.22, HH = HW * 9 / 16, CYV = 6.375, Z = -11.56;
export function createTube({ film, y0, op }){
  const box = document.getElementById('tube'), el = document.getElementById('scene'), f = film.tube, Y = CYV - y0, PW = f.fill ? f.fill[2] : 1280, S = 2 * HW / PW;
  // ما تستره الستارة من الفيلم يبقى مستورًا: شعاع النظر يُتبع إلى قوس الستارة
  const mat = () => new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, depthWrite: false, uniforms: { op }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec3 w; uniform float op; void main(){ vec2 o = cameraPosition.xz - vec2(0., 1.), d = normalize(w.xz - cameraPosition.xz); float b = dot(o, d), t = -b + sqrt(max(b * b - dot(o, o) + 211.7, 0.)); vec2 p = o + d * t; float a = abs(atan(p.x, -p.y)); if (a > mix(-.004, .585, clamp(op * 1.25, 0., 1.)) + .006 * sin(a * 150.)) discard; gl_FragColor = vec4(0.); }' });
  const plane = new THREE.PlaneGeometry(HW * 2, HH * 2), hole = new THREE.Mesh(plane, mat()), G = new THREE.Group();
  hole.position.set(0, Y, Z); hole.renderOrder = 900; hole.frustumCulled = false; hole.name = 'نافذة الفيلم'; G.add(hole); G.visible = false;
  // خريطة الضوء: شرائح يذوب بعضها في بعض مع زمن الفيلم
  const STEP = 5, tone = d => { let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4){ r += (d[i] / 255) ** 2.2; g += (d[i + 1] / 255) ** 2.2; b += (d[i + 2] / 255) ** 2.2; } const n = d.length / 4; return [r / n, g / n, b / n]; }, strip = (im, y) => { let C; const t = canvas(32, 18, g => { im ? g.drawImage(im, 0, y, 32, 18, 0, 0, 32, 18) : (g.fillStyle = f.color, g.fillRect(0, 0, 32, 18)); C = tone(g.getImageData(0, 0, 32, 18).data); }); t.colorSpace = THREE.NoColorSpace; return { t, c: C }; };
  let maps = [strip(null, 0)]; grab(`assets/films/light-${film.key}.png` + V).then(b => createImageBitmap(new Blob([b]))).then(im => { if (dead) return; const old = maps; maps = [...Array(im.height / 18)].map((_, i) => strip(im, i * 18)); old.forEach(m => m.t.dispose()); }).catch(() => {});
  const pane = document.createElement('div'), clip = document.createElement('div'), inner = document.createElement('div'); clip.className = 'clip'; clip.append(inner); pane.append(clip); box.replaceChildren(pane);
  // صورة المقطع قد تكون صغيرة وسط سواد: تُكبَّر حتى تملأ الشاشة
  pane.style.width = clip.style.width = PW + 'px'; pane.style.height = clip.style.height = PW * 9 / 16 + 'px'; inner.style.cssText = `position:absolute;left:${f.fill ? -f.fill[0] : 0}px;top:${f.fill ? -f.fill[1] : 0}px;width:1280px;height:720px`;
  // المكبَّر تمتد أطرافه المقصوصة خارج الشاشة، فإن صارت خلف الناظر توقف المتصفح عن رسمه: تُصغَّر الشاشة حينها بقدر ما يلزم فقط
  const [x0, y0c] = f.fill || [0, 0], hx = PW / 2, hy = PW * 9 / 32, far = [[-x0, -y0c], [1280 - x0, -y0c], [-x0, 720 - y0c], [1280 - x0, 720 - y0c]].map(([x, y]) => [x - hx, y - hy]); let zoom = 0;
  const fit = (a, b, c) => { const w0 = c + a * hx + b * hy, m = .015 * Math.abs(w0); let z = 1; while (z > .4 && far.some(([x, y]) => w0 + (a * x + b * y) * z < m)) z -= .01; return f.fill ? z : 1; };
  const zoomTo = z => { if (Math.abs(z - zoom) < .001) return; zoom = z; hole.scale.set(z, z, 1); }; zoomTo(1);
  let state = 'idle', run = 0, on = 0, still = 0, last = 0, failed = false, quiet = false, dead = false;
  const yt = youtube(f, inner, s => { if (dead) return; if (s === 'error'){ failed = true; state = 'idle'; } else if (s === 1){ if (state === 'wait') state = 'play'; else if (state !== 'play') yt.pause(); } else if (s === 2 && state === 'play') state = 'pause'; else if (s === 0) state = 'end'; }); yt.pane.hidden = false; yt.ready.catch(() => { failed = true; });
  const M = new THREE.Matrix4(), L = new THREE.Matrix4();
  return { hole: G, yt, light(){ const k = Math.max(0, (yt.currentTime - 2) / STEP), n = maps.length, i = Math.floor(k), u = n < 2 ? 0 : k - i, A = maps[i % n], B = maps[(i + 1) % n], e = Math.min(1, Math.max(0, (u - .7) / .3)); return { a: A.t, b: B.t, mix: e, tint: [0, 1, 2].map(m => (A.c[m] * (1 - e) + B.c[m] * e) * 1.5) }; }, get failed(){ return failed; }, get state(){ return state; }, get lit(){ return state !== 'idle' && state !== 'end'; }, get time(){ return yt.currentTime; }, get ended(){ return state === 'end'; }, get live(){ return G.visible; },
    get label(){ return state === 'play' || state === 'wait' ? '' : state === 'pause' ? 'المس الشاشة لتكمل' : state === 'end' ? 'المس الشاشة ليُعاد العرض' : 'المس الشاشة ليبدأ العرض'; },
    play(){ if (state === 'end') yt.currentTime = 0; state = 'wait'; still = run = 0; yt.play().then(() => { if (dead) return yt.pause(); if (state === 'wait') state = 'play'; if (quiet) yt.mute(true); }).catch(() => { if (state === 'wait') failed = true; }); },
    pause(){ if (state === 'play' || state === 'wait'){ state = 'pause'; yt.pause(); } },
    toggle(){ state === 'play' || state === 'wait' ? this.pause() : this.play(); }, mute(v){ quiet = v; yt.mute(v); },
    // show: لا يظهر الفيلم داخل النظارة، ولا وقت قراءة الأبيات
    update(dt, camera, show){
      if (state === 'play' && still < .5) run += dt;      // العنوان على الشاشة أولًا، ثم الفيلم
      const now = yt.currentTime, v = show && !failed && (run > 4.2 || still > 7) && state !== 'pause' && state !== 'end' && state !== 'idle'; on += ((state === 'play' ? 1 : state === 'pause' ? .35 : 0) - on) * (1 - Math.exp(-dt * 1.8));
      still = now !== last ? 0 : still + dt; last = now; if (state === 'play' && now >= f.end - .25){ yt.pause(); state = 'end'; }
      // إن وقف المقطع لإعلان أو لإذن من المتصفح وصلت اللمسات إلى المشغّل نفسه
      const free = v && still > 4; el.style.pointerEvents = free ? 'none' : ''; G.visible = v; if (box.hidden === v) box.hidden = !v; if (!v) return on;
      const W = innerWidth, H = innerHeight, m = []; camera.updateWorldMatrix(true, false);
      const solve = z => { L.set(S * z, 0, 0, -HW * z, 0, -S * z, 0, Y + HH * z, 0, 0, 1, Z, 0, 0, 0, 1); M.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix).multiply(L); const e = M.elements; m.length = 0; for (let c = 0; c < 4; c++){ const x = e[c * 4], y = e[c * 4 + 1], w = e[c * 4 + 3]; m.push((x + w) * W / 2, (w - y) * H / 2, c === 2 ? 1 : 0, w); } };
      solve(1); const z = fit(m[3], m[7], m[15]); if (z < 1) solve(z); zoomTo(z); const k = 1 / (Math.abs(m[15]) || 1); pane.style.transform = `matrix3d(${m.map((n, i) => (i === 10 ? 1 : n * k).toFixed(8)).join(',')})`; return on; },
    dispose(){ dead = true; el.style.pointerEvents = ''; yt.destroy(); box.hidden = true; box.replaceChildren(); maps.forEach(m => m.t.dispose()); plane.dispose(); hole.material.dispose(); } };
}
