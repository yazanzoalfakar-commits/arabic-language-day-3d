// عارض السينما: فيديو من ملفاتنا على الشاشة المنحنية، بصوته ولون ضوئه. يعمل بالطريقة نفسها على الجوال والكمبيوتر وداخل النظارة، وينعكس في الحوض والمرايا.
// لتركيب فيلم: bash work/reel.sh <muwashah|nuniyya|antarah> <ملف الفيديو>، ثم video: true في FILMS داخل museum/cinema.js. وما دام false تعرض الشاشة «قريبًا». ولصاحب المتحف أن يضع مكانه فيديو من جهاز العرض برابط التجهيز vr/?change (own.js)، فيبقى في الجهاز ولا يُرفع.
import * as THREE from 'three';
import { FILMS } from '../museum/cinema.js?v=20261225-4';
import { V, clamp, lerp, ease, grab } from './kit.js';
import { pick, recall, forget } from './own.js';

const F0 = (k, key, by, poster) => ({ ...FILMS[k], key, by: FILMS[k].by || by, poster, src: FILMS[k].video ? `assets/films/${key}.mp4` : null });
export const MUWASHAH = F0('موشح جادك الغيث', 'muwashah', 'لسان الدين بن الخطيب', '../museum/cinema/muwashah.webp');
export const NUNIYYA = F0('نونية ابن زيدون', 'nuniyya', 'إلى ولّادة، من قرطبة', 'assets/films/nuniyya-5.webp');
export const MUALLAQA = F0('المعلقات', 'antarah', 'من شعر الجاهلية', 'assets/films/antarah-3.webp');
export const SOON = 'العرض الجديد قريبًا', TITLE = 3.6, HOLD = 1.2;                // مدة العنوان قبل الفيلم، وما يبقى منه فوق أول فيديو الجهاز، ليستر أزرار التسجيل دون أن ينقص الصوت

export function projector({ api, setup = false, aspect: A, places, label = () => {} }){
  const F = { tI: { value: null }, tJ: { value: null }, tC: { value: null }, uA: { value: new THREE.Vector3(.5, .5, 1) }, uB: { value: new THREE.Vector3(.5, .5, 1) }, K: { value: 1 }, uMix: { value: 0 }, uOn: { value: 0 }, uText: { value: 1 }, t: { value: 0 } };
  const tc = document.createElement('canvas'); tc.width = 1536; tc.height = 798; const x = tc.getContext('2d'), tt = new THREE.CanvasTexture(tc); tt.premultiplyAlpha = true; tt.generateMipmaps = false; tt.minFilter = THREE.LinearFilter; F.tC.value = tt;
  const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: F, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform sampler2D tI, tC; uniform vec3 uA; uniform float K, uOn, uText;
      void main(){ vec3 c = texture2D(tI, vec2(uA.x + (q.x - .5) * uA.z, 1. - uA.y + (q.y - .5) * uA.z * K)).rgb; vec2 v = q - .5; c *= 1. - dot(v, v) * .22; c = c * uOn + vec3(.028, .03, .045) * (1. - uOn); vec4 w = texture2D(tC, q); gl_FragColor = vec4(c * (1. - w.a * uText) + w.rgb * uText, 1.); }` });
  // idle: الستارة مغلقة. card: العنوان. play، pause، end. soon: لا فيلم بعد. fail: تعذّر الملف
  let film = null, el = null, vt = null, node = null, an = null, wave = null, state = 'idle', run = 0, on = 0, cover = 1, pic = null, dead = false, id = 0, shown = null, tick = 0, own = null, hint = '', asking = false, byline = '';
  const tint = [0, 0, 0], goal = [0, 0, 0];
  const src = () => own?.url || (film?.src ? film.src + V : null);
  const set = s => { state = s; label(name()); };
  const name = () => ({ idle: src() ? 'شغّل العرض' : 'افتح الستارة', soon: 'أغلق الستارة', card: 'إيقاف مؤقت', play: 'إيقاف مؤقت', pause: 'أكمل العرض', end: 'أعد العرض', fail: 'أعد المحاولة' })[state];
  const write = (s1, s2) => { const key = s1 + s2; if (shown === key) return; shown = key; x.clearRect(0, 0, 1536, 798); x.direction = 'rtl'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 22; for (const [s, y, w, f, size, c] of [[s1, 390, 700, '"El Messiri"', 128, '#F6E9CC'], [s2, 505, 400, 'Amiri', 62, '#D9DEEE']]){ let px = size; do x.font = `${w} ${px}px ${f}`; while (x.measureText(s).width > 1420 && (px -= 2) > 20); x.fillStyle = c; for (let k = 0; k < 3; k++) x.fillText(s, 768, y); } tt.needsUpdate = true; };
  // الصورة تملأ الشاشة، ويُقص الزائد من طرفيها
  // crop: موضع الصورة داخل الفيديو [س، ص، عرض، ارتفاع] إن كان حولها سواد
  const fill = (ratio, [cx, cy, cw, ch] = [0, 0, 1, 1]) => { const K = ratio / A, w = Math.min(cw, ch / K); F.K.value = K; F.uA.value.set(cx + cw / 2, cy + ch / 2, w); F.uB.value.copy(F.uA.value); };
  // لون ضوء الشاشة على القاعة: متوسط الصورة نفسها، أربع مرات في الثانية
  const sc = document.createElement('canvas'); sc.width = 16; sc.height = 9; const sx = sc.getContext('2d', { willReadFrequently: true });
  const sample = im => { try { sx.drawImage(im, 0, 0, 16, 9); const d = sx.getImageData(0, 0, 16, 9).data; for (let k = 0; k < 3; k++){ let r = 0; for (let i = k; i < d.length; i += 4) r += (d[i] / 255) ** 2.2; goal[k] = r / 144; } } catch {} };
  const use = t => { F.tI.value = F.tJ.value = t; };
  const stop = () => { if (el){ el.pause(); el.removeAttribute('src'); el.load(); node?.forEach(n => n.disconnect()); vt?.dispose(); el = vt = node = an = null; } };
  async function load(f){
    const me = ++id, b = new Blob([await grab(f.poster + V)]), im = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    if (dead || me !== id) return im.close(); stop(); pic?.t.dispose(); const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; sample(im); pic = { t, ratio: im.width / im.height, tint: [...goal] }; film = f; use(t); fill(pic.ratio); on = 0; cover = 1; await api.upload(t); own = await recall(f.key); if (dead || me !== id) return; set('idle');
  }
  function ensure(){
    if (el) return; el = document.createElement('video'); el.playsInline = true; el.disablePictureInPicture = el.disableRemotePlayback = true; el.setAttribute('playsinline', ''); el.preload = 'auto'; el.src = src();
    el.onended = () => set('end'); el.onerror = () => { if (el && !dead){ stop(); use(pic.t); fill(pic.ratio); set('fail'); } };
    vt = new THREE.VideoTexture(el); vt.colorSpace = THREE.NoColorSpace; vt.generateMipmaps = false; vt.minFilter = vt.magFilter = THREE.LinearFilter;
    const c = api.audio.ctx; if (c){ const s = c.createMediaElementSource(el); an = c.createAnalyser(); an.fftSize = 512; wave = new Float32Array(512); s.connect(an); node = [s, an, ...places.map(p => { const n = api.audio.at(p, 7, .6); s.connect(n); n.connect(api.audio.out); return n; })]; }
  }
  const roll = () => el?.play().catch(e => { if (e.name !== 'AbortError' && el && !dead) set('pause'); });
  // فيديو من جهاز الزائر: يُختار مرة، ثم يُحفظ في متصفحه وحده. منتقي الملفات لا يُفتح داخل النظارة، فيُختار قبل لبسها
  async function choose(){
    if (!film || asking) return; if (api.xr){ hint = 'اخرج إلى الصفحة واختر الفيديو، ثم ادخل بالنظارة'; return set('soon'); }
    const f = film; pause(); asking = true; let got = null; try { got = await pick(f.key, () => { if (!dead) hint = 'نجهّز الفيديو…', set('soon'); }); } catch (e){ if (!dead && f === film) hint = e.message, set('soon'); } asking = false;
    if (dead || f !== film || !got) return; stop(); use(pic.t); fill(pic.ratio); own = got; state = 'idle'; play();
  }
  function play(){
    if (!film) return; if (!src()) return setup ? choose() : set('soon'); const fresh = state === 'idle' || state === 'soon' || state === 'end' || state === 'fail'; ensure();
    if (!fresh){ set(run < TITLE ? 'card' : 'play'); if (run >= TITLE) roll(); return; }
    // اللمسة تأذن للصوت: يبدأ الفيلم ويقف فورًا، ثم ينطلق من أوله بعد العنوان
    run = 0; cover = 1; el.currentTime = 0; set('card'); const v = el; v.play().then(() => { if (v === el && state !== 'play'){ v.pause(); v.currentTime = 0; } }).catch(() => {});
  }
  function pause(){ if (state === 'play' || state === 'card'){ el?.pause(); set('pause'); } }
  // عند الخروج: تُغلق الستارة ويعود الفيلم إلى أوله. فتح منتقي الملفات ليس خروجًا
  function reset(){ if (!film || asking || state === 'idle') return; stop(); use(pic.t); fill(pic.ratio); hint = ''; run = 0; set('idle'); }
  return { material, load, play, pause, reset, get film(){ return film; }, get el(){ return el; }, get state(){ return state; }, set by(v){ byline = v; }, get lit(){ return state === 'card' || state === 'play' || state === 'pause' || state === 'soon'; },
    // ما يُكتب للزائر تحت الشاشة
    get label(){ return { idle: src() ? 'المس الشاشة ليبدأ العرض' : setup ? 'المس الستارة واختر الفيديو من جهازك' : 'المس الستارة', pause: 'المس الشاشة لتكمل', end: 'المس الشاشة ليُعاد العرض', soon: asking ? '' : setup ? 'اختر الفيديو من جهازك' : SOON, fail: 'تعذّر الفيلم. المس الشاشة لتعيد المحاولة' }[state] || ''; }, get button(){ return name(); }, get ready(){ return !!src(); }, get own(){ return !!own; }, choose, async drop(){ reset(); await forget(film.key); own = null; set('idle'); },
    toggle(){ state === 'play' || state === 'card' ? pause() : state === 'soon' && (asking || api.xr || !setup) ? asking || set('idle') : play(); },
    level(){ if (!an || el.paused) return 0; an.getFloatTimeDomainData(wave); let s = 0; for (let i = 0; i < 512; i += 2) s += wave[i] * wave[i]; return Math.min(1, Math.sqrt(s / 256) * 4.2); },
    // صورة العنوان ساكنة، حين يكون العرض لمقطع يوتيوب ولم يبدأ بعد
    still(k){ use(pic.t); fill(pic.ratio); F.uOn.value = k; F.uText.value = 1; },
    // يعود بقوة الشاشة ولون ضوئها، ليضيء بها المكان
    update(dt, t){
      F.t.value = t; if (!film) return { on: 0, lit: 0, tint }; const a = dt => 1 - Math.exp(-dt);
      if (state === 'card' && (run += dt) >= TITLE){ set('play'); roll(); }
      const video = el && el.readyState >= 2 && el.videoWidth && run >= TITLE && state !== 'end' && state !== 'card' && (!own || el.currentTime >= HOLD); if (video && F.tI.value !== vt){ use(vt); fill(el.videoWidth / el.videoHeight, own?.crop); cover = 1; } else if (!video && state !== 'pause' && F.tI.value !== pic.t){ use(pic.t); fill(pic.ratio); goal.splice(0, 3, ...pic.tint); }
      if (video && state === 'play' && (tick += dt) > .25){ tick = 0; sample(el); }
      cover = clamp(cover + (video ? -dt / 1.1 : dt / .8)); on += ({ card: .30, play: 1, pause: .5, soon: .42 }[state] || 0) ? (({ card: .30, play: video ? 1 : .30, pause: .5, soon: .42 })[state] - on) * a(dt * 1.8) : -on * a(dt * 1.4); for (let k = 0; k < 3; k++) tint[k] += (goal[k] - tint[k]) * a(dt * 5);
      write(film.title, state === 'soon' ? hint || SOON : byline || film.by); F.uText.value = ease(cover); F.uOn.value = on; return { on, lit: on, tint };
    },
    dispose(){ dead = true; id++; stop(); pic?.t.dispose(); pic = null; tt.dispose(); material.dispose(); } };
}
// زر على حامل، يُكتب عليه نص يتغير
export function sign(w, run, canvas){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .3125), new THREE.MeshBasicMaterial({ toneMapped: false })); m.userData.act = { kind: 'button', run }; let was = ''; m.userData.write = (t, hot) => { if (was === t + hot) return; was = t + hot; const old = m.material.map; m.material.map = canvas(512, 160, c => { c.fillStyle = hot ? '#ffb65c' : '#0b1030'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#d7a04c'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144); c.fillStyle = hot ? '#0b1030' : '#ffe9c4'; let px = 64; do c.font = `700 ${px}px "El Messiri"`; while (c.measureText(t).width > 450 && (px -= 2) > 20); c.fillText(t, 256, 100); }); m.material.needsUpdate = true; old?.dispose(); }; return m; }
