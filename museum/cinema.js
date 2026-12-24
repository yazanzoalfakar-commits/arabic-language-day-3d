// سينما الضاد: قاعة من بلندر وشاشة منحنية. ينظر الزائر إلى الشاشة ثلاث ثوانٍ فيبدأ العرض.
// لإضافة فيلم: ضع صوته وصورته، أو الفيديو، في museum/cinema وأضف سطرًا في FILMS، والمفتاح هو الاسم القصير للأثر.
import * as THREE from 'three';
export const FILMS = {
  'موشح جادك الغيث': { title: 'موشح «جادك الغيث»', by: 'لسان الدين بن الخطيب', image: 'cinema/muwashah.webp', audio: 'cinema/muwashah.m4a', length: 308.35, youtube: '3ptDqd0c2ts', end: 232,
    lines: [[64.3,70.1,'ما لقلبي كلّما هبَّتْ صَبا'],[70.1,75.4,'عادَهُ عيدٌ من الشوقِ جديدْ'],[75.5,81.7,'كان في اللوحِ له مُكتتَبا'],[81.7,86.4,'قولُهُ: إنّ عذابي لشديدْ'],[86.5,91.6,'لاعجٌ في أضلُعي قد أُضرِما'],[91.6,98.2,'فهي نارٌ في هشيمِ اليَبَسِ'],[98.2,103.8,'لم يَدَعْ في مهجتي إلا ذَما'],[103.8,108.8,'كبقاءِ الصبحِ بعدَ الغَلَسِ'],
      [141,146.6,'يا أُهَيلَ الحيِّ من وادي الغَضا'],[146.6,151.8,'وبقلبي مسكنٌ أنتم بهِ'],[151.8,157.6,'ضاق عن وَجدي بكم رَحبُ الفضا'],[157.6,164,'لا أُبالي شرقَهُ من غربِهِ'],[164.1,169.2,'فأعيدوا عهدَ أُنسٍ قد مضى'],[169.3,174.4,'تُعتِقوا عانيكُمُ من كَربِهِ'],[174.7,178.5,'واتّقوا اللهَ وأحيُوا مُغرَما'],[178.5,185.3,'يتلاشى نَفَسًا في نَفَسِ'],
      [239.2,245.1,'وَطَرٌ ما فيهِ من عيبٍ سوى'],[245.1,250.4,'أنّهُ مرَّ كلمحِ البصرِ'],[250.4,255.6,'سدّدَ السهمَ وسمّى ورمى'],[255.6,260.9,'ففؤادي نُهبةُ المفترِسِ'],[261.4,266.5,'والذي أجرى دموعي عَندَما'],[266.5,272.6,'عندما أعرضتَ من غيرِ سببْ'],[272.6,277.3,'ضَعْ على صدري يُمناكَ فما'],[277.3,283,'أجدرَ الماءَ بإطفاءِ اللهبْ']],
    // لقطات داخل اللوحة: [س، ص، عرض الإطار] في البداية ثم النهاية، نسبةً إلى الصورة
    shots: [[[.5,.36,1],[.5,.62,.94]],[[.2,.62,.62],[.36,.66,.68]],[[.72,.72,.62],[.62,.66,.74]],[[.32,.24,.66],[.66,.3,.74]],[[.5,.64,.64],[.5,.58,.96]],[[.84,.62,.64],[.66,.42,.8]]] },
  // من يوتيوب بمشغّله الرسمي، لأن حقوقه محفوظة لأصحابه: يُعرض من أوله حتى end بالثواني. ولفيديو نملكه: video وratio بدل youtube
  'نونية ابن زيدون': { title: 'نونية ابن زيدون', by: 'إلقاء: أسامة الواعظ', youtube: '1M3EQAII0sA', end: 360, length: 360 },
  'المعلقات': { title: 'معلقة عنترة', by: 'إلقاء: مشاري راشد العفاسي', room: 'tent', youtube: 'XfGclerFayk', end: 360, length: 360 } };
const A = 17.8 / 9.25, IA = 960 / 712, EYE = 4.25, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = t => t * t * (3 - 2 * t);
// لكل قاعة صورتاها من بلندر ومقاس شاشتها فيها: نصف قطر الانحناء ومركزه عن عين الزائر، ونصف زاويتها، وأسفلها وأعلاها، وارتفاع مركز إطار يوتيوب، ثم سعة النظر ورفعه
const ROOMS = { room: { R: 15, c: -.6, T: 34, z0: 1.75, z1: 11, y: 6.375, fov: .57, up: .17 }, tent: { R: 26, c: 11.84 - 26 * Math.cos(19.1 * Math.PI / 180), T: 19.1, z0: 2, z1: 11.4, y: 2 + 26 * Math.sin(19.1 * Math.PI / 180) * 9 / 16, fov: .7, up: .235 } };
const CODE = `vec3 dec(vec4 t){ vec3 x = min(pow(t.rgb, vec3(2.2)), vec3(.985)); return x/(1. - x); } vec3 film(vec3 x){ x = max(x, 0.); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); } float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }`;

// مشغّل يوتيوب بنفس واجهة عنصر الصوت
let api = null; const loadApi = () => api ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(); const p = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { p?.(); ok(); }; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no(new Error('youtube')); }; document.head.append(s); });
export function youtube(f, box, on){
  let yt = null, st = -1, wait = null, priming = false, trying = false, blocked = false, isReady = false; const pane = document.createElement('div'), el = document.createElement('div'); pane.hidden = true; pane.append(el); box.append(pane);
  const change = e => { st = e.data; if (st === 1){ try { yt.unloadModule('captions'); } catch (_){} if (priming){ priming = false; yt.pauseVideo(); yt.seekTo(0, true); return; } wait?.(); } if (!trying) on(st); };
  const ready = loadApi().then(() => new Promise(ok => { yt = new YT.Player(el, { width: 1280, height: 720, videoId: f.youtube, host: 'https://www.youtube-nocookie.com', playerVars: { end: f.end, playsinline: 1, rel: 0, controls: 0, fs: 0, disablekb: 1, iv_load_policy: 3, cc_load_policy: 0, origin: location.origin }, events: { onReady: () => { isReady = true; ok(); }, onStateChange: change, onAutoplayBlocked: () => { blocked = true; }, onError: () => on('error') } }); }));
  return { ready, pane, silent: false, muted: false, readyState: 4, seeking: false, get duration(){ return f.end; }, get ended(){ return st === 0 || this.currentTime >= f.end - .3; }, get currentTime(){ return yt?.getCurrentTime?.() || 0; }, set currentTime(v){ if (yt?.seekTo && (v || this.currentTime > .5)) yt.seekTo(Math.min(v, f.end - 1), true); }, buffered: { length: 1, start: () => 0, end: () => 1e6 },
    // داخل ضغطة الزائر على السينما: يبدأ لحظة بلا صوت ثم يقف، فيسمح المتصفح بتشغيله بعدها من غير ضغطة ثانية
    prime(){ if (!isReady || st === 1) return; priming = true; blocked = false; yt.setVolume(0); yt.playVideo(); },
    play(){ return ready.then(() => new Promise((ok, no) => { priming = blocked = false; yt.setVolume(100); if (st === 1) return ok(); if (this.ended) yt.seekTo(0, true); let n = 0;
      // إن منعه المتصفح بدأ صامتًا ثم نرفع الصوت، وإن بقي ممنوعًا فأول لمسة على الشاشة تشغّل الصوت
      const id = setInterval(() => { n++; if (!(blocked || n > (st === 3 ? 60 : 14))) return; if (this.silent){ clearInterval(id); wait = null; no(new Error('blocked')); } else { this.silent = true; blocked = false; n = 0; yt.mute(); yt.playVideo(); } }, 250);
      wait = () => { clearInterval(id); wait = null; ok(); if (this.silent) setTimeout(() => this.loud(), 400); }; yt.playVideo(); })); },
    loud(){ if (trying || st !== 1) return; trying = true; yt.unMute(); yt.setVolume(100); setTimeout(() => { if (st === 2){ yt.mute(); yt.playVideo(); this.silent = true; } else this.silent = false; setTimeout(() => { trying = false; on(st); }, 500); }, 500); },
    mute(v){ if (isReady) v ? yt.mute() : yt.unMute(); }, destroy(){ try { yt?.destroy?.(); } catch (_){} pane.remove(); },
    pause(){ priming = false; if (yt?.pauseVideo && st !== -1 && st !== 5) yt.pauseVideo(); } };
}

export function createCinema({ stage, canvas, base, box, reduced, onState, onEnd }){
  const { renderer, T } = stage._, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 60); cam.rotation.order = 'YXZ';
  const U = { tL: { value: null }, tS: { value: null }, uLamp: { value: 1 }, uGlow: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uT: T };
  const room = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 P; void main(){ P = position; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position, 1.); }',
    fragmentShader: `precision highp float; varying vec3 P; uniform sampler2D tL, tS; uniform float uLamp, uGlow, uT; uniform vec3 uTint; ${CODE} void main(){ vec3 d = normalize(P); vec2 a = degrees(vec2(atan(d.x, -d.z), asin(d.y))); vec2 u = vec2((a.x + 82.)/164., (a.y + 40.)/96.); vec2 e = smoothstep(vec2(-.01), vec2(.05), u)*smoothstep(vec2(1.01), vec2(.95), u); u = clamp(u, .001, .999);
      vec3 c = dec(texture2D(tL, u))*uLamp*1.7 + dec(texture2D(tS, u))*uTint*uGlow; vec3 o = pow(film(c*1.35), vec3(1./2.2))*e.x*e.y; gl_FragColor = vec4(o + (hash(gl_FragCoord.xy + fract(uT)) - .5)/255., 1.); }` })); room.frustumCulled = false; scene.add(room);
  // الشاشة المنحنية، بنفس مقاسها في بلندر
  const F = { tI: { value: null }, tC: { value: null }, uA: { value: new THREE.Vector3(.5, .5, 1) }, uB: { value: new THREE.Vector3(.5, .5, 1) }, uMix: { value: 0 }, uOn: { value: 0 }, uText: { value: 0 }, uFilm: { value: 0 }, tJ: { value: null }, uJ: { value: 1 }, uT: T };
  { const g = new THREE.PlaneGeometry(1, 1, 64, 1);
    var screen = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: F, depthTest: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position, 1.); }',
      fragmentShader: `precision highp float; varying vec2 q; uniform sampler2D tI, tJ, tC; uniform float uJ; uniform vec3 uA, uB; uniform float uMix, uOn, uText, uFilm, uT; ${CODE} const float K = ${(IA / A).toFixed(4)};
      vec3 pic(vec3 s){ vec2 u = vec2(s.x + (q.x - .5)*s.z, 1. - s.y + (q.y - .5)*s.z*K); return texture2D(tI, u).rgb; }
      vec3 reel(){ vec2 u = vec2(.004 + q.x*.992, .004 + q.y*min(uFilm/${A.toFixed(4)}, .992)); return mix(texture2D(tJ, u).rgb, texture2D(tI, u).rgb, uJ); }   // تذوب كل صورة في التي بعدها فتنساب الحركة، والفيلم يملأ الشاشة، والقص من أعلى الصورة فقط كي تبقى الكلمات
      void main(){ vec3 c = uFilm > 0. ? reel() : mix(pic(uA), pic(uB), uMix); float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, 1.06); c *= 1. + .035*sin(uT*9.)*sin(uT*3.7); c += (hash(floor(q*vec2(900., 468.)) + floor(uT*18.)) - .5)*.055;
        vec2 v = q - .5; c *= 1. - dot(v, v)*.55; c = c*uOn + vec3(.028, .03, .045); vec4 t = texture2D(tC, q); c = c*(1. - t.a*uText) + t.rgb*uText; gl_FragColor = vec4(c, 1.); }` })); screen.frustumCulled = false; screen.renderOrder = 1; scene.add(screen); }
  let G = null;
  function enter(k, [lamp, glow]){ G = ROOMS[k]; U.tL.value = lamp; U.tS.value = glow; const T = G.T * Math.PI / 180, p = screen.geometry.attributes.position; G.d = G.R * Math.cos(T) + G.c; G.w = 2 * G.R * Math.sin(T);
    for (let i = 0; i < p.count; i++){ const t = ((i % 65) / 64 - .5) * 2 * T; p.setXYZ(i, G.R * Math.sin(t), (i < 65 ? G.z1 : G.z0) - EYE, -(G.R * Math.cos(t) + G.c)); } p.needsUpdate = true;
    // إطار يوتيوب مستوٍ، فنضعه عند حافتي الشاشة المنحنية ليملأها كلها، ونقصّه بشكل انحنائها كما يُرى من مقعد الزائر
    const at = (i, y) => { const t = (i / 24 - .5) * 2 * T, q = G.d / (G.R * Math.cos(t) + G.c), m = 1280 / G.w; return `${(640 + G.R * Math.sin(t) * q * m).toFixed(1)}px ${(360 - ((y - EYE) * q - (G.y - EYE)) * m).toFixed(1)}px`; }, n = [...Array(25).keys()]; box.style.clipPath = `polygon(${[...n.map(i => at(i, G.z1)), ...n.reverse().map(i => at(i, G.z0))].join(',')})`; }
  // ما يُكتب على الشاشة: العنوان ثم كلمات الموشح
  const tc = document.createElement('canvas'); tc.width = 1536; tc.height = 798; const x = tc.getContext('2d'), tt = new THREE.CanvasTexture(tc); tt.premultiplyAlpha = true; tt.generateMipmaps = false; tt.minFilter = THREE.LinearFilter; F.tC.value = tt; let shown = null;
  function write(key, draw){ if (shown === key) return; shown = key; x.clearRect(0, 0, 1536, 798); x.direction = 'rtl'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 22; draw?.(); tt.needsUpdate = true; }
  const text = (s, y, font, col) => { x.font = font; x.fillStyle = col; for (let i = 0; i < 3; i++) x.fillText(s, 768, y); };

  const card = () => { text(film.title, 390, '700 128px "El Messiri"', '#F6E9CC'); text(film.by, 505, '400 62px "Amiri"', '#D9DEEE'); };
  // لكل عرض مشغّله: صوت فقط أو فيديو
  const players = {}; let audio = new Audio();
  function player(f){ if (f.youtube) return players[f.youtube] ||= youtube(f, box, s => { if (audio !== players[f.youtube]) return; if (s === 1 && state !== 'play'){ if (state === 'wait' || state === 'idle') audio.pause(); else say('play'); } else if (s === 1) say('play'); else if (s === 2 && state === 'play') say('pause'); else if (s === 0 && state === 'play'){ say('end'); onEnd?.(); } else if (s === 'error') say('fail'); }); const k = f.video || f.audio; if (players[k]) return players[k]; const m = document.createElement(f.video ? 'video' : 'audio'); m.preload = 'auto'; if (f.video){ m.playsInline = true; m.setAttribute('playsinline', ''); m.width = 960; m.height = 550; m.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(m); }
    m.onended = () => { if (m === audio){ say('end'); onEnd?.(); } }; m.addEventListener('waiting', () => { if (m === audio && state === 'play' && !m.seeking) hold(); }); m.src = new URL(k + base.search, base).href; return players[k] = m; }
  const probe = document.createElement('canvas'); probe.width = 16; probe.height = 9; const pg = probe.getContext('2d', { willReadFrequently: true }); let glow = [0, 0, 0], probeT = 0;
  function sampleVideo(){ if (audio.readyState < 2) return; pg.drawImage(audio, 0, 0, 16, 9); const d = pg.getImageData(0, 0, 16, 9).data, r = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let m = 0; m < 3; m++) r[m] += Math.pow(d[i + m] / 255, 2.2) / 144; glow = r; }
  let film = null, state = 'idle', held = 0, yaw = 0, pitch = 0, gy = 0, gp = 0, tints = [], on = 0, seen = false;
  const say = s => { state = s; onState?.(s, { left: Math.max(1, Math.ceil(3 - held)), p: held / 3, looking: Math.abs(yaw) < .26, silent: !!audio.silent }); };
  const rooms = {}, load = (k = 'room') => rooms[k] ||= Promise.all([stage.tries(`cinema/${k}-lamp.webp`), stage.tries(`cinema/${k}-screen.webp`)]).catch(e => { delete rooms[k]; throw e; });
  // لون الضوء المنعكس على القاعة يتبع لقطة الفيلم
  function average(img){ const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 48, 36); const d = g.getImageData(0, 0, 48, 36).data; return ([px, py, w]) => { let r = [0, 0, 0], n = 0; const h = w * IA / A; for (let j = 0; j < 36; j++) for (let i = 0; i < 48; i++) if (Math.abs(i / 48 - px) < w / 2 && Math.abs(j / 36 - py) < h / 2){ const k = (j * 48 + i) * 4; for (let m = 0; m < 3; m++) r[m] += Math.pow(d[k + m] / 255, 2.2); n++; } return r.map(v => v / Math.max(1, n)); }; }
  const fit = s => { const w = s[2], h = w * IA / A; return [clamp(s[0], w / 2, 1 - w / 2), clamp(s[1], h / 2, 1 - h / 2), w]; };
  // يُستدعى داخل الضغطة نفسها حتى يسمح المتصفح بالصوت لاحقًا
  function unlock(f){ const m = player(f); if (f.youtube) return m.prime(); m.muted = true; m.play().then(() => { if (m !== audio || state !== 'play'){ m.pause(); m.currentTime = 0; } m.muted = false; useBlob(f, m); }).catch(() => { m.muted = false; useBlob(f, m); }); }
  // للتجربة على الجهاز فقط: الخادم المحلي لا يدعم القفز داخل الملف
  const blobs = {}, fetchAudio = f => blobs[f.video || f.audio] ||= fetch(new URL((f.video || f.audio) + base.search, base)).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => { delete blobs[f.video || f.audio]; return null; });
  const useBlob = (f, m) => location.hostname !== 'localhost' ? null : fetchAudio(f).then(u => { if (u && m.src !== u && !(m === audio && (state === 'play' || state === 'pause' || state === 'ready'))){ m.src = u; m.load(); } });
  async function open(f){ box.parentElement.style.display = 'none'; audio.pause(); audio = player(f); film = f; const k = f.room || 'room'; for (const p of Object.values(players)) if (p.pane) p.pane.hidden = p !== audio; F.uFilm.value = f.ratio || 0;
    if (f.youtube){ enter(k, await load(k)); audio.currentTime = 0; audio.pause(); }
    else if (f.video){ enter(k, await load(k)); F.tI.value?.dispose(); reelTex.forEach(t => t?.dispose()); reelTex = [0, 1].map(() => { const t = new THREE.Texture(audio); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }); F.tI.value = F.tJ.value = null; glow = [0, 0, 0]; watch(audio); }
    else { const [t, r] = await Promise.all([stage.tries(f.image), load(k)]); enter(k, r); F.tI.value?.dispose(); F.tI.value = t; const av = average(t.image); f.cut ||= f.shots.map(s => s.map(fit)); tints = f.cut.map(s => s.map(av)); }
    seen = false; held = on = yaw = pitch = gy = gp = 0; F.uOn.value = 0; U.uLamp.value = 1; write('card' + f.title, card); say('wait'); stage.cinema(frame); }
  // صورتان من الفيديو: الحالية والسابقة، تُحدَّثان مع كل صورة جديدة فقط
  let reelTex = [], turn = 0, frameAt = 0, gap = .083, watching = 0;
  function watch(m){ const id = ++watching; let last = 0; const got = () => { if (id !== watching || state === 'idle') return; turn ^= 1; const t = reelTex[turn]; t.needsUpdate = true; F.tI.value = t; F.tJ.value = reelTex[turn ^ 1].version ? reelTex[turn ^ 1] : t; const n = performance.now() / 1000; gap = clamp(n - frameAt, .03, .1); frameAt = n; };
    if (m.requestVideoFrameCallback){ const f = () => { if (id !== watching) return; got(); m.requestVideoFrameCallback(f); }; m.requestVideoFrameCallback(f); } else { const f = () => { if (id !== watching) return; if (m.readyState > 1 && Math.abs(m.currentTime - last) > .08){ last = m.currentTime; got(); } setTimeout(f, 40); }; f(); } }
  // إن بطؤ الإنترنت يتوقف العرض لحظة حتى يتجمع منه ما يكفي، بدل أن يتقطع
  let since = 0; const ahead = () => { const b = audio.buffered, t = audio.currentTime; for (let i = 0; i < b.length; i++) if (t >= b.start(i) - .3 && t <= b.end(i) + .1) return b.end(i) >= audio.duration - .5 ? 99 : b.end(i) - t; return 0; };
  function hold(){ since = 0; audio.pause(); say('load'); }
  function start(){ if (audio.readyState < 3 || ahead() < 5) return hold(); go(); }
  function go(){ audio.play().then(() => say('play')).catch(() => say('tap')); }
  function toggle(){ if (state === 'play' && audio.silent) return audio.loud(); if (state === 'play' || state === 'load'){ audio.pause(); say('pause'); } else { if (audio.ended || state === 'end') audio.currentTime = 0; start(); } }
  function close(){ box.parentElement.style.display = 'none'; audio.pause(); audio.currentTime = 0; say('idle'); stage.cinema(null); }

  let jump = 0, drag = false, px = 0, py = 0, moved = 0; const live = () => state !== 'idle';
  canvas.addEventListener('pointerdown', e => { if (!live()) return; drag = true; moved = 0; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!live() || !drag) return; const k = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360)) / innerHeight, dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy); gy = clamp(gy + dx * k, -.72, .72); gp = clamp(gp + dy * k, -.22, .3); });
  canvas.addEventListener('pointerup', () => { if (!live() || !drag) return; drag = false; if (moved < 8) toggle(); }); canvas.addEventListener('pointercancel', () => drag = false);

  // إطار يوتيوب مستوٍ، فنضعه عند حافتي الشاشة المنحنية ليملأها كلها، ونقصّه بشكل انحنائها كما يُرى من مقعد الزائر، ويتحرك معها حين يلتفت
  let lastT = 0, still = 0, moving = 0;
  function place(W, H, hh, mid){ const show = ['ready', 'play', 'pause', 'tap', 'load'].includes(state); box.parentElement.style.display = show ? 'block' : 'none'; if (!show) return;
    const f = H / 2 / hh, wrap = box.parentElement, d = G.d, s = G.w / 1280; wrap.style.perspective = f + 'px'; wrap.style.perspectiveOrigin = '50% 50%'; wrap.style.transform = `translateY(${(mid / hh * H / 2).toFixed(1)}px)`;
    box.style.transform = `translate(-50%,-50%) translateZ(${f.toFixed(1)}px) rotateX(${pitch.toFixed(4)}rad) rotateY(${(-yaw).toFixed(4)}rad) translate3d(0,${(-(G.y - EYE) * 100).toFixed(1)}px,${-d * 100}px) scale(${(s * 100).toFixed(4)})`; }
  function frame(dt){
    const W = innerWidth, H = innerHeight, asp = W / H, hh = Math.min(1.75, Math.max(G.fov, (G === ROOMS.room ? .79 : .84) / asp)), t = audio.currentTime, k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    yaw += (gy - yaw) * k; pitch += (gp - pitch) * k; cam.aspect = asp; cam.fov = Math.atan(hh) * 360 / Math.PI; const mid = G.up; cam.setViewOffset(W, H, 0, -mid / hh * H / 2, W, H); cam.rotation.set(pitch, yaw, 0);
    if (state === 'wait'){ const look = Math.abs(yaw) < .26 && !document.hidden; held = look && seen ? held + Math.min(dt, .1) : 0; if (held >= 3) { say('ready'); start(); } else say('wait'); }
    if (state === 'load'){ since += dt; const need = Math.min(9, 5 + since * .2); if (audio.readyState > 2 && (ahead() >= need || (audio.readyState === 4 && since > 6))) go(); }
    const lit = state === 'play' || state === 'pause' || (state === 'load' && audio.currentTime > .2); on += ((lit ? 1 : 0) - on) * (1 - Math.exp(-dt * 1.1));
    if (film.youtube){ place(W, H, hh, mid); const t = audio.currentTime;
      // أثناء العرض السحب واللمس لنا مثل بقية العروض، وإن وقف المقطع لإعلان أو غيره عادت اللمسات إلى يوتيوب
      moving = t > lastT && t - lastT < 1 ? moving + 1 : t === lastT ? moving : 0; if (state !== 'tap') moving = 0; else if (moving > 3) say('play');   // بدأ متأخرًا بسبب بطء الشبكة
      still = t !== lastT ? 0 : still + dt; lastT = t; box.style.pointerEvents = state === 'play' && t > .5 && still < 1.5 ? 'none' : 'auto';
      if (state === 'play' && t >= film.end - .25){ audio.pause(); say('end'); onEnd?.(); }
      const fl = .3 + .06 * Math.sin(T.v * .7) + .03 * Math.sin(T.v * 2.3); U.uTint.value.set(fl * 1.12, fl, fl * .95); F.uOn.value = 0; U.uGlow.value = on * (state === 'pause' ? .5 : 1) * 2.2; U.uLamp.value = lerp(1, .1, on); F.uText.value = state === 'end' || state === 'fail' ? 1 : 0; if (F.uText.value) write('card' + film.title, card); renderer.render(scene, cam); return; }
    if (film.video){
      if (state === 'play' && (probeT += dt) > .4){ probeT = 0; sampleVideo(); } const v = U.uTint.value, z = 1 - Math.exp(-dt * 3); v.x += (glow[0] - v.x) * z; v.y += (glow[1] - v.y) * z; v.z += (glow[2] - v.z) * z;
      F.uJ.value = clamp((performance.now() / 1000 - frameAt) / gap); F.uOn.value = on * (state === 'pause' ? .5 : 1); U.uGlow.value = F.uOn.value * 2.6; U.uLamp.value = lerp(1, .1, on); F.uText.value = state === 'end' ? 1 : 0; if (state === 'end') write('card' + film.title, card); renderer.render(scene, cam); return;
    }
    const N = film.cut.length, D = 24, i = Math.floor(t / D), p = (t % D) / D, x2 = ss(clamp((t % D - (D - 2.6)) / 2.6)), a = film.cut[i % N], b = film.cut[(i + 1) % N], at = (s, q) => s[0].map((v, m) => lerp(v, s[1][m], q));
    F.uA.value.fromArray(at(a, (p * D + 2.6) / (D + 2.6))); F.uB.value.fromArray(at(b, clamp((t % D - (D - 2.6)) / (D + 2.6)))); F.uMix.value = x2;
    const cover = lit && t < 7 ? 1 - ss(clamp((t - 4.5) / 2)) : 0; F.uOn.value = on * (1 - cover * .85) * (state === 'pause' ? .5 : 1);
    const ta = tints[i % N], tb = tints[(i + 1) % N], fl = 1 + .05 * Math.sin(T.v * 9) * Math.sin(T.v * 3.7), c = [0, 1, 2].map(m => lerp(lerp(ta[0][m], ta[1][m], p), tb[0][m], x2)); U.uTint.value.fromArray(c); U.uGlow.value = F.uOn.value * fl * 2.6; U.uLamp.value = lerp(1, .1, on);
    // العنوان والكلمات
    if (t < 7 || !lit){ if (state !== 'pause'){ write('card' + film.title, card); F.uText.value = lit ? cover : state === 'end' ? 1 : .0; } }
    else { const l = film.lines.find(l => t >= l[0] && t < l[1]); if (l){ write(l[2], () => { const g = x.createLinearGradient(0, 520, 0, 798); g.addColorStop(0, 'rgba(6,8,20,0)'); g.addColorStop(.7, 'rgba(6,8,20,.72)'); x.shadowBlur = 0; x.fillStyle = g; x.fillRect(0, 520, 1536, 278); x.shadowBlur = 22; text(l[2], 712, '700 74px "Amiri"', '#FFF6E2'); }); F.uText.value = clamp(Math.min((t - l[0]) / .35, (l[1] - t) / .3)); } else F.uText.value = 0; }
    renderer.render(scene, cam);
  }
  return { FILMS, load, prepare(f){ for (const x of f ? [f] : Object.values(FILMS)) if (x.youtube) player(x); }, begin(){ seen = true; held = 0; }, unlock, open, close, toggle, seek(v){ audio.currentTime = v; if (state === 'play') { clearTimeout(jump); jump = setTimeout(() => { if (state === 'play' && ahead() < 1) hold(); }, 500); } if (state === 'end') { say('pause'); } }, get time(){ return audio.currentTime; }, get length(){ return audio.duration || film?.length || 0; }, get state(){ return state; }, get film(){ return film; }, stop(){ audio.pause(); } };
}
