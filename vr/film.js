// عارض السينما: لوحة الموشح تتحرك داخلها الكاميرا، وصوته، وكلماته في مواعيدها. يعمل بالطريقة نفسها على الجوال والكمبيوتر وداخل النظارة، وينعكس في الحوض.
import * as THREE from 'three';
import { FILMS } from '../museum/cinema.js?v=20261225-5';
import { V, clamp, lerp, ease, grab } from './kit.js';

const M = FILMS['موشح جادك الغيث'];
export const MUWASHAH = { title: M.title, by: M.by, image: '../museum/' + M.image, audio: '../museum/' + M.audio, lines: M.lines, shots: M.shots, D: 24 };   // D: مدة اللقطة بالثواني
const MELT = 2.6;                                                      // ذوبان كل لقطة في التي بعدها

export function projector({ api, aspect: A, places, label = () => {} }){
  const F = { tI: { value: null }, tJ: { value: null }, tC: { value: null }, uA: { value: new THREE.Vector3(.5, .5, 1) }, uB: { value: new THREE.Vector3(.5, .5, 1) }, K: { value: 1 }, uMix: { value: 0 }, uOn: { value: 0 }, uText: { value: 1 }, t: { value: 0 } };
  const tc = document.createElement('canvas'); tc.width = 1536; tc.height = 798; const x = tc.getContext('2d'), tt = new THREE.CanvasTexture(tc); tt.premultiplyAlpha = true; tt.generateMipmaps = false; tt.minFilter = THREE.LinearFilter; F.tC.value = tt;
  const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: F, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform sampler2D tI, tJ, tC; uniform vec3 uA, uB; uniform float K, uMix, uOn, uText, t; float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec2 at(vec3 s){ return vec2(s.x + (q.x - .5) * s.z, 1. - s.y + (q.y - .5) * s.z * K); }
      void main(){ vec3 c = mix(texture2D(tI, at(uA)).rgb, texture2D(tJ, at(uB)).rgb, uMix); c *= 1. + .02 * sin(t * 9.) * sin(t * 3.7); c += (hash(floor(q * vec2(900., 468.)) + floor(t * 18.)) - .5) * .03; vec2 v = q - .5; c *= 1. - dot(v, v) * .4; c = c * uOn + vec3(.028, .03, .045) * (1. - uOn); vec4 w = texture2D(tC, q); gl_FragColor = vec4(c * (1. - w.a * uText) + w.rgb * uText, 1.); }` });
  // idle: الستارة مغلقة. play، pause، end. fail: تعذّر الصوت
  let film = null, el = null, node = null, an = null, wave = null, pic = null, cut = [], tints = [], state = 'idle', on = 0, dead = false, id = 0, shown = null;
  const tint = [0, 0, 0], name = () => ({ idle: 'شغّل العرض', play: 'إيقاف مؤقت', pause: 'أكمل العرض', end: 'أعد العرض', fail: 'أعد المحاولة' })[state], set = s => { state = s; label(name()); };
  const write = (key, draw) => { if (shown === key) return; shown = key; x.clearRect(0, 0, 1536, 798); x.direction = 'rtl'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 22; draw(); tt.needsUpdate = true; };
  const text = (s, y, f, c, max = 1420) => { let px = +f.match(/(\d+)px/)[1]; do x.font = f.replace(/\d+px/, px + 'px'); while (x.measureText(s).width > max && (px -= 2) > 20); x.fillStyle = c; for (let k = 0; k < 3; k++) x.fillText(s, 768, y); };
  const stop = () => { if (el){ el.onended = el.onerror = null; el.pause(); el.removeAttribute('src'); el.load(); node?.forEach(n => n.disconnect()); el = node = an = null; } };
  // لون الضوء على القاعة: متوسط ما يظهر من اللوحة في كل لقطة
  const average = (im, ratio) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const h = c.getContext('2d', { willReadFrequently: true }); h.drawImage(im, 0, 0, 48, 36); const d = h.getImageData(0, 0, 48, 36).data; return ([px, py, w]) => { const r = [0, 0, 0], q = Math.min(1, w * ratio / A); let n = 0; for (let j = 0; j < 36; j++) for (let i = 0; i < 48; i++) if (Math.abs(i / 48 - px) < w / 2 && Math.abs(j / 36 - py) < q / 2){ for (let k = 0; k < 3; k++) r[k] += Math.pow(d[(j * 48 + i) * 4 + k] / 255, 2.2); n++; } return r.map(v => v / Math.max(1, n)); }; };
  async function load(f){
    const me = ++id, b = new Blob([await grab(f.image + V)]), [im, up] = await Promise.all([createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), createImageBitmap(b)]), ratio = im.width / im.height, av = average(up, ratio); up.close(); if (dead || me !== id) return im.close();
    const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; await api.upload(t); if (dead || me !== id) return t.dispose();
    // كل لقطة تملأ الشاشة ولا تخرج عن اللوحة
    const fit = s => { const w = Math.min(s[2], A / ratio, 1), q = w * ratio / A; return [clamp(s[0], w / 2, 1 - w / 2), clamp(s[1], q / 2, 1 - q / 2), w]; }; cut = f.shots.map(s => s.map(fit)); tints = cut.map(s => s.map(av)); F.K.value = ratio / A; F.tI.value = F.tJ.value = t; pic = t; film = f; set('idle');
  }
  function ensure(){
    if (el) return; el = new Audio(new URL(film.audio + V, location.href)); el.preload = 'auto'; el.onended = () => set('end'); el.onerror = () => { if (!dead){ stop(); set('fail'); } };
    const c = api.audio.ctx; if (c){ const s = c.createMediaElementSource(el); an = c.createAnalyser(); an.fftSize = 512; wave = new Float32Array(512); s.connect(an); node = [s, an, ...places.map(p => { const n = api.audio.at(p, 7, .6); s.connect(n); n.connect(api.audio.out); return n; })]; }
  }
  function play(){ if (!film) return; ensure(); if (state !== 'pause') el.currentTime = 0; set('play'); const a = el; a.play().catch(e => { if (e.name !== 'AbortError' && a === el && !dead) set('pause'); }); }
  function pause(){ if (state === 'play'){ el.pause(); set('pause'); } }
  return { material, load, play, pause, reset(){ if (film && state !== 'idle'){ stop(); set('idle'); } }, get film(){ return film; }, get el(){ return el; }, get state(){ return state; }, get lit(){ return state === 'play' || state === 'pause'; }, get button(){ return name(); },
    // ما يُكتب للزائر تحت الشاشة
    get label(){ return { idle: 'المس الشاشة ليبدأ العرض', pause: 'المس الشاشة لتكمل', end: 'المس الشاشة ليُعاد العرض', fail: 'تعذّر الصوت. المس الشاشة لتعيد المحاولة' }[state] || ''; },
    toggle(){ state === 'play' ? pause() : play(); },
    level(){ if (!an || !el || el.paused) return 0; an.getFloatTimeDomainData(wave); let s = 0; for (let i = 0; i < 512; i += 2) s += wave[i] * wave[i]; return Math.min(1, Math.sqrt(s / 256) * 4.2); },
    // يعود بقوة الشاشة ولون ضوئها، ليضيء بها المكان
    update(dt, t){
      F.t.value = t; if (!film) return { on: 0, lit: 0, tint }; const now = el?.currentTime || 0, D = film.D, N = cut.length, i = Math.floor(now / D), s = now % D, a = cut[i % N], b = cut[(i + 1) % N], at = (c, q) => c[0].map((v, m) => lerp(v, c[1][m], q)), mix = ease(clamp((s - (D - MELT)) / MELT));
      on += ((state === 'play' ? 1 : state === 'pause' ? .55 : 0) - on) * (1 - Math.exp(-dt * 1.4)); F.uA.value.fromArray(at(a, (s + (i ? MELT : 0)) / (D + MELT))); F.uB.value.fromArray(at(b, clamp((s - (D - MELT)) / (D + MELT)))); F.uMix.value = mix;
      // الاسم أول سبع ثوانٍ، ثم كلمات الموشح
      const first = Math.min(7, film.lines[0][0] - .4), live = state === 'play' || state === 'pause', cover = live && now < first ? 1 - ease(clamp((now - first + 2.4) / 2)) : live ? 0 : 1; F.uOn.value = on * (1 - cover * .7);
      if (cover > 0 || !live){ write('card', () => { text(film.title, 390, '700 128px "El Messiri"', '#F6E9CC'); text(film.by, 505, '400 62px Amiri', '#D9DEEE'); }); F.uText.value = cover; }
      else { const l = film.lines.find(l => now >= l[0] && now < l[1]); if (l){ write(l[2], () => { const g = x.createLinearGradient(0, 480, 0, 798); g.addColorStop(0, 'rgba(6,8,20,0)'); g.addColorStop(.7, 'rgba(6,8,20,.76)'); x.shadowBlur = 0; x.fillStyle = g; x.fillRect(0, 480, 1536, 318); x.shadowBlur = 22; text(l[2], 706, '700 84px Amiri', '#FFF6E2'); }); F.uText.value = clamp(Math.min((now - l[0]) / .35, (l[1] - now) / .3)); } else F.uText.value = 0; }
      const p = s / D, ta = tints[i % N], tb = tints[(i + 1) % N]; for (let k = 0; k < 3; k++) tint[k] = lerp(lerp(ta[0][k], ta[1][k], p), tb[0][k], mix); return { on: F.uOn.value * (1 + .05 * Math.sin(t * 9) * Math.sin(t * 3.7)), lit: on, tint };
    },
    dispose(){ dead = true; id++; stop(); pic?.dispose(); pic = null; tt.dispose(); material.dispose(); } };
}
// زر على حامل، يُكتب عليه نص يتغير
export function sign(w, run, canvas){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .3125), new THREE.MeshBasicMaterial({ toneMapped: false })); m.userData.act = { kind: 'button', run }; let was = ''; m.userData.write = (t, hot) => { if (was === t + hot) return; was = t + hot; const old = m.material.map; m.material.map = canvas(512, 160, c => { c.fillStyle = hot ? '#ffb65c' : '#0b1030'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#d7a04c'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144); c.fillStyle = hot ? '#0b1030' : '#ffe9c4'; let px = 64; do c.font = `700 ${px}px "El Messiri"`; while (c.measureText(t).width > 450 && (px -= 2) > 20); c.fillText(t, 256, 100); }); m.material.needsUpdate = true; old?.dispose(); }; return m; }
