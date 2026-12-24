// عارض الأفلام داخل النظارة: صور تتحرك وتذوب في بعضها، وصوت، وكلمات في مواعيدها. تستعمله السينما وخيمة عنترة.
// مقاطع يوتيوب لا تظهر داخل النظارة، فالنونية والمعلقة هنا بصور من بلندر وإلقاء مولَّد آليًا. لاستبدال الإلقاء: ضع ملفًا جديدًا في assets/films وعدّل المواعيد في films.json
import * as THREE from 'three';
import { FILMS } from '../museum/cinema.js?v=20261224-1';
import { V, clamp, lerp, ease, grab } from './kit.js';

const M = FILMS['موشح جادك الغيث'], pan = (a, b) => [a, b];
export const MUWASHAH = { key: 'muwashah', title: M.title, by: M.by, short: 'الموشح', images: ['../museum/' + M.image], audio: '../museum/' + M.audio, lines: M.lines, shots: M.shots.map(s => [0, ...s]), D: 24, ratio: 960 / 712 };
export const NUNIYYA = { key: 'nuniyya', title: 'نونية ابن زيدون', by: 'إلى ولّادة، من قرطبة · إلقاء آلي', short: 'النونية', timed: true, D: 16.6, ratio: 1.6, images: [1, 2, 3, 4, 5, 6].map(i => `assets/films/nuniyya-${i}.webp`), audio: 'assets/films/nuniyya.m4a',
  shots: [[0, [.5, .5, 1], [.5, .52, .86]], [1, [.36, .52, .82], [.6, .52, .82]], [2, [.5, .56, .8], [.5, .46, .98]], [3, [.62, .5, .84], [.4, .5, .9]], [4, [.5, .42, .82], [.5, .56, .96]], [5, [.5, .5, .98], [.5, .48, .8]]] };
export const MUALLAQA = { key: 'antarah', title: 'معلقة عنترة بن شداد', by: 'من شعر الجاهلية · إلقاء آلي', short: 'المعلقة', timed: true, D: 16, ratio: 1.6, images: [1, 2, 3, 4, 5, 6].map(i => `assets/films/antarah-${i}.webp`), audio: 'assets/films/antarah.m4a',
  shots: [[0, [.5, .5, 1], [.44, .54, .84]], [1, [.4, .5, .84], [.58, .5, .84]], [2, [.5, .54, .82], [.5, .48, .98]], [3, [.5, .4, .84], [.5, .56, .94]], [4, [.62, .5, .84], [.4, .5, .86]], [5, [.5, .5, .98], [.5, .5, .8]]] };

export function projector({ films, api, aspect: A, places, label = () => {} }){
  const F = { tI: { value: null }, tJ: { value: null }, tC: { value: null }, uA: { value: new THREE.Vector3(.5, .5, 1) }, uB: { value: new THREE.Vector3(.5, .5, 1) }, K: { value: 1 }, uMix: { value: 0 }, uOn: { value: 0 }, uText: { value: 1 }, t: { value: 0 } };
  const tc = document.createElement('canvas'); tc.width = 1536; tc.height = 798; const x = tc.getContext('2d'), tt = new THREE.CanvasTexture(tc); tt.premultiplyAlpha = true; tt.generateMipmaps = false; tt.minFilter = THREE.LinearFilter; F.tC.value = tt;
  const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: F, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform sampler2D tI, tJ, tC; uniform vec3 uA, uB; uniform float K, uMix, uOn, uText, t; float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec2 at(vec3 s){ return vec2(s.x + (q.x - .5) * s.z, 1. - s.y + (q.y - .5) * s.z * K); }
      void main(){ vec3 c = mix(texture2D(tI, at(uA)).rgb, texture2D(tJ, at(uB)).rgb, uMix); c *= 1. + .02 * sin(t * 9.) * sin(t * 3.7); c += (hash(floor(q * vec2(900., 468.)) + floor(t * 18.)) - .5) * .03; vec2 v = q - .5; c *= 1. - dot(v, v) * .55; c = c * uOn + vec3(.028, .03, .045); vec4 w = texture2D(tC, q); gl_FragColor = vec4(c * (1. - w.a * uText) + w.rgb * uText, 1.); }` });
  let film = null, el = null, node = null, on = 0, lit = false, shown = null, cut = null, tints = null, lines = [], pics = [], dead = false, run = 0, sayNow = '';
  const audioOut = []; const say = t => { sayNow = t; label(t); };
  const write = (key, draw) => { if (shown === key) return; shown = key; x.clearRect(0, 0, 1536, 798); x.direction = 'rtl'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 22; draw?.(); tt.needsUpdate = true; };
  const text = (s, y, f, c, max = 1420) => { let px = +f.match(/(\d+)px/)[1]; do x.font = f.replace(/\d+px/, px + 'px'); while (x.measureText(s).width > max && (px -= 2) > 20); x.fillStyle = c; for (let k = 0; k < 3; k++) x.fillText(s, 768, y); };
  const stop = () => { if (el){ el.pause(); el.removeAttribute('src'); el.load(); node?.forEach(n => n.disconnect()); el = node = null; } };
  // لون الضوء المنعكس على المكان يتبع لقطة الفيلم
  const average = (im, ratio) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const h = c.getContext('2d', { willReadFrequently: true }); h.drawImage(im, 0, 0, 48, 36); const d = h.getImageData(0, 0, 48, 36).data; return ([px, py, w]) => { const r = [0, 0, 0], q = Math.min(1, w * ratio / A); let n = 0; for (let j = 0; j < 36; j++) for (let i = 0; i < 48; i++) if (Math.abs(i / 48 - px) < w / 2 && Math.abs(j / 36 - py) < q / 2){ for (let k = 0; k < 3; k++) r[k] += Math.pow(d[(j * 48 + i) * 4 + k] / 255, 2.2); n++; } return r.map(v => v / Math.max(1, n)); }; };
  async function load(f){
    const id = ++run; const got = await Promise.all(f.images.map(async u => { const b = new Blob([await grab(u + V)]), im = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), up = await createImageBitmap(b), av = average(up, f.ratio); up.close(); const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return { t, av }; })), T = f.timed ? JSON.parse(new TextDecoder().decode(await grab('assets/films/films.json' + V)))[f.key].lines : f.lines;
    if (dead || id !== run){ got.forEach(g => g.t.dispose()); return; }
    for (const g of got) await api.upload(g.t); const old = pics; stop(); lit = false; on = 0; film = f; lines = T; pics = got; F.K.value = f.ratio / A; const fit = s => { const w = Math.min(s[2], A / f.ratio), q = w * f.ratio / A; return [clamp(s[0], w / 2, 1 - w / 2), clamp(s[1], q / 2, 1 - q / 2), w]; }; cut = f.shots.map(([i, a, b]) => ({ i, s: [fit(a), fit(b)] })); tints = cut.map(c => c.s.map(pics[c.i].av)); F.tI.value = F.tJ.value = pics[0].t; shown = null; old.forEach(p => p.t.dispose()); say('شغّل ' + f.short);
  }
  function ensure(){ if (el) return el; el = new Audio(new URL(film.audio + V, location.href)); el.preload = 'auto'; el.onended = () => { lit = false; say('أعد ' + film.short); }; el.onerror = () => { if (!dead && el){ lit = false; say('تعذّر الصوت'); } }; const c = api.audio.ctx; if (c){ const s = c.createMediaElementSource(el); node = [s, ...places.map(p => { const n = api.audio.at(p, 7, .6); s.connect(n); n.connect(api.audio.out); return n; })]; } return el; }
  function play(){ if (!film) return; const a = ensure(); if (a.ended) a.currentTime = 0; lit = true; a.play().then(() => say('إيقاف مؤقت')).catch(e => { if (e.name !== 'AbortError'){ lit = false; say('شغّل ' + film.short); } }); }
  function pause(){ if (el && !el.paused){ el.pause(); say('أكمل ' + film.short); } }
  return { material, load, play, pause, get film(){ return film; }, get el(){ return el; }, get lit(){ return lit; }, get label(){ return sayNow; },
    toggle(){ el && !el.paused ? pause() : play(); },
    // يعود بقوة الشاشة ولون ضوئها، ليضيء بها المكان
    update(dt, t){
      F.t.value = t; if (!film) return { on: 0, tint: [0, 0, 0] }; const now = el?.currentTime || 0, playing = el && !el.paused && !el.ended, D = film.D, N = cut.length, i = Math.floor(now / D), p = (now % D) / D, mix = ease(clamp((now % D - (D - 2.6)) / 2.6)), a = cut[i % N], b = cut[(i + 1) % N], at = (s, q) => s[0].map((v, m) => lerp(v, s[1][m], q)); on += ((lit ? playing ? 1 : .55 : 0) - on) * (1 - Math.exp(-dt * 1.1));
      F.tI.value = pics[a.i].t; F.tJ.value = pics[b.i].t; F.uA.value.fromArray(at(a.s, (p * D + 2.6) / (D + 2.6))); F.uB.value.fromArray(at(b.s, clamp((now % D - (D - 2.6)) / (D + 2.6)))); F.uMix.value = mix; const first = Math.min(7, lines[0][0] - .4), cover = lit && now < first ? 1 - ease(clamp((now - first + 2.4) / 2)) : 0; F.uOn.value = on * (1 - cover * .85);
      const ta = tints[i % N], tb = tints[(i + 1) % N], fl = 1 + .05 * Math.sin(t * 9) * Math.sin(t * 3.7);
      if (now < first || !lit){ write('card' + film.key, () => { text(film.title, 390, '700 128px "El Messiri"', '#F6E9CC'); text(film.by, 505, '400 62px Amiri', '#D9DEEE'); }); F.uText.value = lit ? cover : 1; }
      else { const l = lines.find(l => now >= l[0] && now < l[1]); if (l){ write(l[2], () => { const g = x.createLinearGradient(0, 480, 0, 798); g.addColorStop(0, 'rgba(6,8,20,0)'); g.addColorStop(.7, 'rgba(6,8,20,.76)'); x.shadowBlur = 0; x.fillStyle = g; x.fillRect(0, 480, 1536, 318); x.shadowBlur = 22; text(l[2], 706, '700 84px Amiri', '#FFF6E2'); }); F.uText.value = clamp(Math.min((now - l[0]) / .35, (l[1] - now) / .3)); } else F.uText.value = 0; }
      return { on: F.uOn.value * fl, lit: on, tint: [0, 1, 2].map(m => lerp(lerp(ta[0][m], ta[1][m], p), tb[0][m], mix)) };
    },
    dispose(){ dead = true; run++; stop(); pics.forEach(p => p.t.dispose()); pics = []; tt.dispose(); } };
}
// زر على حامل، يُكتب عليه نص يتغير
export function sign(w, run, canvas){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .3125), new THREE.MeshBasicMaterial({ toneMapped: false })); m.userData.act = { kind: 'button', run }; let was = ''; m.userData.write = (t, hot) => { if (was === t + hot) return; was = t + hot; const old = m.material.map; m.material.map = canvas(512, 160, c => { c.fillStyle = hot ? '#ffb65c' : '#0b1030'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#d7a04c'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144); c.fillStyle = hot ? '#0b1030' : '#ffe9c4'; let px = 64; do c.font = `700 ${px}px "El Messiri"`; while (c.measureText(t).width > 450 && (px -= 2) > 20); c.fillText(t, 256, 100); }); m.material.needsUpdate = true; old?.dispose(); }; return m; }
