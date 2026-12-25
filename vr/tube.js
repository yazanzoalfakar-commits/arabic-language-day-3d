// مقطع يوتيوب على شاشة الدار، بمشغّل يوتيوب الرسمي لأن حقوقه لأصحابه، فلا يُنسخ ولا يُرفع عندنا.
// المشغّل وراء المشهد، والمشهد شفاف في موضع الشاشة فقط. الصفحة كلها فوقه، و#tube خامل (inert)، فلا تصل إليه لمسة ولا مفتاح: لا إيقاف ولا تقديم ولا انتقال إلى مقطع آخر.
// يظهر وهو يعمل فقط. زر التشغيل والمقاطع المقترحة لا تظهر إلا والمقطع واقف، فتكون الشاشة حينها للعنوان أو الستارة.
// متصفح النظارة لا يعرض صفحات الويب داخل الجلسة، فيبقى لها فيلمنا (film.js)، وكذلك إن تعذّر يوتيوب.
import * as THREE from 'three';
import { canvas } from './kit.js';

// مستوى الفيديو عند حافتي الشاشة: نصف العرض وارتفاع المركز والبعد
const HW = 8.5, HH = HW * 9 / 16, CYV = 6.375, Z = -11.5, PW = 1280, PH = 720;
const TITLE = 4;                                                        // مشغّل يوتيوب يُظهر أزراره أول ثلاث ثوانٍ من كل تشغيل، فيبقى عنوان القصيدة على الشاشة حتى تختفي، والصوت يبدأ مع اللمسة
const SLOW = 5, GIVE = 14;                                              // ثوانٍ بلا بداية: نجرّب صامتًا، ثم نرجع إلى فيلمنا

let api = null;
const loadApi = () => api ||= new Promise((ok, no) => {
  if (window.YT?.Player) return ok(); const bad = () => { api = null; no(new Error('youtube')); };
  window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = bad; document.head.append(s);
});

// f: { id, end, color }
export function createTube(f, screen){
  const box = document.getElementById('tube'), pane = document.createElement('div'), slot = document.createElement('div'); pane.append(slot); box.replaceChildren(pane);
  // النافذة هي سطح الشاشة المنحنية نفسه، والفيديو مستوٍ عند حافتيها فيغطيها كلها، ويُقص من وسط أعلاه وأسفله قليل
  const hole = new THREE.Mesh(screen.geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }' }));
  hole.position.copy(screen.position); hole.quaternion.copy(screen.quaternion); hole.scale.copy(screen.scale); hole.renderOrder = 900; hole.visible = false; hole.frustumCulled = false; hole.name = 'نافذة الفيديو'; screen.parent.add(hole);
  const flat = new THREE.Object3D(); flat.position.set(0, CYV, Z); screen.parent.add(flat);
  // بقعة ضوء ناعمة تنعكس على الحوض والأرض، لأن صورة المقطع نفسها لا تُقرأ من مشغّل يوتيوب
  const soft = canvas(64, 36, g => { const q = g.createRadialGradient(32, 18, 2, 32, 18, 30); q.addColorStop(0, f.color); q.addColorStop(1, '#05060c'); g.fillStyle = q; g.fillRect(0, 0, 64, 36); }); soft.colorSpace = THREE.NoColorSpace;
  const tint = new THREE.Color(f.color).convertLinearToSRGB().toArray().map(v => Math.pow(v, 2.2) * .8);
  // idle: الستارة مغلقة. wait: لُمست ولم يبدأ بعد. play. end: انتهت المدة
  let yt = null, ready = false, st = -1, state = 'idle', failed = false, dead = false, on = 0, wait = 0, run = 0, stall = 0, last = 0, tries = 0, silent = false, quiet = false, lifting = 0;
  const clip = { videoId: f.id, startSeconds: 0, endSeconds: f.end };
  const start = () => { if (!ready || dead) return; yt.setVolume(100); quiet || silent ? yt.mute() : yt.unMute(); yt.playVideo(); };
  // بدأ صامتًا لأن المتصفح منع الصوت: نرفعه، فإن أوقفه المتصفح عاد صامتًا حتى لمسة الزائر التالية
  const loud = () => { if (!ready || quiet || lifting || state !== 'play') return; yt.unMute(); lifting = setTimeout(() => { lifting = 0; if (dead || state !== 'play') return; if (st === 2){ yt.mute(); yt.playVideo(); } else silent = false; }, 600); };
  function change(e){
    st = e.data; if (dead) return;
    if (st === 1){ try { yt.unloadModule('captions'); } catch {} if (state === 'wait'){ state = 'play'; run = 0; if (silent) setTimeout(loud, 400); } else if (state !== 'play') yt.pauseVideo(); }
    else if (st === 2 && state === 'play' && !lifting){ if (yt.getCurrentTime() >= f.end - 1) finish(); else { run = 0; yt.playVideo(); } }     // أزرار الوسائط في الجهاز أو السماعة لا توقفه
    else if (st === 0 && state === 'play') finish();
  }
  const rewind = () => { hole.visible = false; box.hidden = true; clearTimeout(lifting); lifting = 0; silent = false; wait = last = tries = 0; if (ready) yt.cueVideoById(clip); };
  function fail(){ if (dead) return; failed = true; rewind(); }
  // انقطع أثناء العرض: يكمل من حيث وقف مرتين، ثم فيلمنا
  function broke(e){ if (dead) return; if (e.data === 5 && state === 'play' && tries < 2){ tries++; run = 0; yt.loadVideoById({ ...clip, startSeconds: Math.floor(last) }); } else fail(); }
  function finish(){ state = 'end'; rewind(); }
  loadApi().then(() => {
    if (dead) return; yt = new YT.Player(slot, { width: PW, height: PH, videoId: f.id, host: 'https://www.youtube-nocookie.com', playerVars: { start: 0, end: f.end, autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin },
      events: { onReady(){ if (dead) return; ready = true; if (state === 'wait') start(); }, onStateChange: change, onAutoplayBlocked(){ if (state === 'wait' && !silent){ silent = true; start(); } }, onError: broke } });
  }).catch(fail);
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), S = 2 * HW / PW;
  return { hole, soft, tint, get failed(){ return failed; }, get state(){ return state; }, get lit(){ return state === 'wait' || state === 'play'; }, get shown(){ return hole.visible; }, get time(){ return ready ? yt.getCurrentTime() || 0 : 0; },
    get label(){ return state === 'idle' ? 'المس الشاشة ليبدأ العرض' : state === 'end' ? 'المس الشاشة ليُعاد العرض' : state === 'play' && silent && !quiet && !lifting ? 'المس الشاشة لتسمع الصوت' : ''; },
    // تُنادى داخل لمسة الزائر، فيأذن المتصفح بالصوت. واللمس أثناء العرض لا يغيّر شيئًا، إلا رفع الصوت إن كان المتصفح قد منعه
    touch(){ if (state === 'play'){ if (silent) loud(); return; } if (state === 'wait') return; state = 'wait'; wait = 0; start(); },
    mute(v){ quiet = v; if (ready) v ? yt.mute() : yt.unMute(); },
    reset(){ if (state === 'idle') return; state = 'idle'; rewind(); },
    update(dt, camera){
      on += ((hole.visible ? 1 : state === 'wait' || state === 'play' ? .3 : 0) - on) * (1 - Math.exp(-dt * 1.8));
      if (state === 'wait'){ wait += dt; if (wait > SLOW && !silent && ready){ silent = true; start(); } if (wait > GIVE) fail(); }
      if (state === 'play'){ const now = this.time; if (now > last) last = now; if (now >= f.end - .3) finish(); }
      // إن علق المقطع لبطء الإنترنت أظهر يوتيوب أزراره، فيعود العنوان حتى يكمل وتختفي
      stall = state === 'play' && st === 3 ? stall + dt : 0; if (stall > .5) run = 0; if (stall > 20){ stall = 0; broke({ data: 5 }); } if (state === 'play' && st === 1) run += dt;
      const v = !failed && state === 'play' && run > TITLE && (st === 1 || st === 3); hole.visible = v; if (box.hidden === v) box.hidden = !v; if (!v) return on;
      // تُطابق زوايا المشغّل زوايا الشاشة في المشهد
      camera.updateWorldMatrix(true, false); flat.updateWorldMatrix(true, false); L.set(S, 0, 0, -HW, 0, -S, 0, HH, 0, 0, 1, 0, 0, 0, 0, 1); M.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix).multiply(flat.matrixWorld).multiply(L); const e = M.elements, m = [], W = innerWidth, H = innerHeight;
      for (let c = 0; c < 4; c++){ const x = e[c * 4], y = e[c * 4 + 1], w = e[c * 4 + 3]; m.push((x + w) * W / 2, (w - y) * H / 2, c === 2 ? 1 : 0, w); } const k = 1 / (Math.abs(m[15]) || 1); pane.style.transform = `matrix3d(${m.map((n, i) => (i === 10 ? 1 : n * k).toFixed(8)).join(',')})`; return on;
    },
    dispose(){ dead = true; clearTimeout(lifting); try { yt?.destroy?.(); } catch {} box.hidden = true; box.replaceChildren(); soft.dispose(); hole.material.dispose(); } };
}
