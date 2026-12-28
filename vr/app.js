// متحف الضاد بالنظارة: جلسة واحدة، ومكان واحد محمّل في كل مرة، وستارة قصيرة بين الأماكن
import * as THREE from 'three';
import { fonts, grab, free, setRenderer, setPx, time, label, small, ringCull, V } from './kit.js';
import { createPlayer } from './player.js';
import { audio } from './sound.js';
import { lead, photos } from './exhibits.js';
import { hire } from './scribe.js';
import { hallPlace } from './places/hall.js';
import { grandPlace } from './places/grand.js';
import { erasPlace } from './places/eras.js';
import { gatePlace } from './places/gate.js';
import { lobbyPlace } from './places/lobby.js';
import { sciencePlace } from './places/science.js';
import { cinePlace } from './places/cine.js';
import { courtPlace } from './places/court.js';
import { gamesPlace } from './places/games.js';
import { thanksPlace } from './places/thanks.js';

const $ = id => document.getElementById(id), pause = ms => new Promise(r => setTimeout(r, ms));
export const PLACES = { gate: gatePlace, lobby: lobbyPlace, cinema: cinePlace, court: courtPlace, artifacts: () => grandPlace('artifacts'), scholars: () => grandPlace('scholars'), poets: () => grandPlace('poets'), scripts: () => hallPlace('scripts'), eras: erasPlace, achievements: sciencePlace, games: gamesPlace, thanks: thanksPlace };


/* ───── العارض: بلا أنوار ولا ظلال ولا معالجة ألوان، فكل لون مخبوز ───── */
const UA = navigator.userAgent, apple = 'xr' in navigator && /Macintosh/.test(UA) && !/Chrome/.test(UA), headset = apple || /OculusBrowser|Quest|Pico|Wolvic/i.test(UA), touch = !headset && matchMedia('(pointer: coarse)').matches, strong = apple || /Quest (3|Pro)|Pico ?4 ?Ultra/i.test(UA);          // نظارة قوية: تأخذ ما يأخذه الحاسوب
const canvas = $('scene'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); let ratio = Math.min(devicePixelRatio, touch ? 1.75 : 1.5);
// الجوال قد يسترد ذاكرة الرسوم والصفحة في الخلفية، والصور تُحذف من الذاكرة بعد إرسالها: فتُفتح الصفحة من جديد في المكان نفسه
canvas.addEventListener('webglcontextrestored', () => { try { if (Date.now() - (+sessionStorage.getItem('dad-gl') || 0) < 3e4) return; sessionStorage.setItem('dad-gl', Date.now()); location.reload(); } catch (_){} });
renderer.setPixelRatio(ratio); renderer.setClearColor('#0b1030', 1); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.localClippingEnabled = true; setRenderer(renderer);
renderer.debug.checkShaderErrors = /[?&]check\b/.test(location.search);          // السؤال عن أخطاء الخامات يوقف الصورة عند أول ظهور لكل خامة: للفحص فقط
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, .05, 700);
let menuG = null;
const player = createPlayer({ renderer, scene, camera, canvas, audio, act, menu, over: () => menuG?.children });

/* ───── الانتقال بين الأماكن ───── */
// داخل صفحة المتحف: تُفتح السينما وحدها، وما عداها عودة إلى القاعة
const inside = parent !== window && new URLSearchParams(location.search).get('in') === 'museum', tell = (m, x) => parent.postMessage({ museum: m, ...x }, location.origin);
if (inside) addEventListener('message', e => { if (e.origin === location.origin && e.source === parent && e.data?.museum === 'go') travel(e.data.to); });
let now = null, root = null, busy = false, key = '', entered = false, note = null;
const api = { inside, audio, player, renderer, scene, camera, travel, headset, strong, modest: small || headset && !strong, small, near, read: it => { if (!renderer.xr.isPresenting) sheet(it.a); }, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, get xr(){ return renderer.xr.isPresenting; },
  // الصور الثقيلة تُرسل إلى كرت الشاشة واحدة واحدة، لا دفعة واحدة
  upload(t){ return (queue = queue.then(async () => { renderer.initTexture(t); await pause(30); })); } };
let queue = Promise.resolve();
// تجهيز الخامات كما ستُرسم فعلًا، وإلا أُعيد تجهيزها لحظة الرسم فتقف الصورة:
// المشهد نفسه هو الهدف، لأن تمرير المكان وحده يعدّ أنواره مرتين. وما له مستوى قصّ يُجهَّز وحده بعد إعلام العارض بعدد المستويات
const bare = new THREE.Scene(); let nook = null;
function planes(n){ const was = renderer.getRenderTarget(), xr = renderer.xr.enabled; nook ||= new THREE.WebGLRenderTarget(4, 4); renderer.xr.enabled = false; renderer.clippingPlanes = Array.from({ length: n }, () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)); renderer.setRenderTarget(nook); renderer.render(bare, camera); renderer.setRenderTarget(was); renderer.xr.enabled = xr; }
async function brew(){
  const all = [], cut = new Map(); scene.traverse(o => { if (!o.material) return; const n = [o.material].flat()[0]?.clippingPlanes?.length || 0; if (n) (cut.get(n) || cut.set(n, []).get(n)).push(o); }); const held = [...cut.values()].flat().map(o => [o, o.material]); held.forEach(([o]) => { o.material = null; }); all.push(renderer.compileAsync(scene, camera)); held.forEach(([o, m]) => { o.material = m; });
  for (const [n, L] of cut){ planes(n); const G = new THREE.Group(); G.children = L; all.push(renderer.compileAsync(G, camera, scene)); planes(0); G.children = []; } await Promise.all(all);
}
async function open(k, from, home){
  const place = PLACES[k](), g = new THREE.Group(); g.name = 'مكان:' + k; g.visible = false; place.from = from; place.fresh = !!home || from === '';
  await place.build(g, api); place.doorMeshes = (place.doors || []).flatMap(d => [d.userData.mesh, ...(d.userData.plate ? [d.userData.plate] : [])]);
  scene.add(g); g.updateMatrixWorld(true);
  // التجهيز وراء الستارة: الخامات والصور والأشكال كلها تصل إلى كرت الشاشة قبل أن يرى الزائر شيئًا
  const tex = new Set(); g.traverse(o => { for (const m of [o.material].flat()) if (m){ for (const p in m) if (m[p]?.isTexture) tex.add(m[p]); for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) tex.add(u.value); } });
  for (const t of tex) if (t.image){ renderer.initTexture(t); await pause(0); }
  g.visible = true; const cook = brew(); g.visible = false; await cook; g.visible = true; return { place, g };          // لا يُرسم قبل أن تكتمل خاماته، فتبقى علامة الانتظار تدور
}
// كل شيء يُرسم مرة وراء الستارة، حتى ما كان خلف الزائر، فلا تقف الصورة عند أول التفات
let cull = null;          // تختار الأقواس الظاهرة في كل إطار
async function warm(g){ now?.prime?.(true); const L = []; g.traverse(o => { if (o.geometry && o.frustumCulled){ o.frustumCulled = false; L.push(o); } }); for (let i = 0; i < 2; i++) await frameDone(); for (const o of L) o.frustumCulled = true; now?.prime?.(false); cull = root === g ? ringCull(g) : null; await frameDone(); }
// ما قد يزوره بعدها يُنزَّل ملفًا بعد ملف، ولا يُرسل إلى كرت الشاشة
const seen = new Set(); async function ahead(k){ if (!PLACES[k] || seen.has(k) || k === key) return; seen.add(k); const p = PLACES[k](); for (const f of p.files || []){ while (busy) await pause(400); await grab(f + V).catch(() => {}); await pause(80); } p.ahead?.(); }
async function travel(k, opt = {}){
  if (busy || !PLACES[k]) return; if (!opt.keep) hush(); if (inside && k !== 'cinema') return tell('leave'); busy = true; const from = key; player.freeze(true); audio.whoosh(); sheet(null); closeMenu(); $('read').hidden = true; let slow = 0;
  try {
    const t0 = performance.now(); await player.fade(1); slow = setTimeout(() => { say('جارٍ فتح المكان…'); }, 700); audio.clear();
    if (now){ cull = null; player.leave(); now.dispose?.(); free(root); now = root = null; renderer.renderLists.dispose(); }           // تُحرَّر القاعة السابقة قبل تحميل التالية
    const { place, g } = await open(k, from, opt.home); now = place; root = g; key = k; size(); const s = opt.spawn || opt.home && place.spawn || place.arrive?.(from) || place.spawn; player.enter(place, s); await place.settle?.(); await warm(g);
    clearTimeout(slow); say(''); document.title = `${place.title} · متحف الضاد`; $('where').textContent = place.title; $('home').hidden = k === 'lobby' || k === 'gate'; document.body.dataset.place = k; history.replaceState(null, '', '#' + k);
    if (entered) place.sounds?.(audio); place.after?.(api); player.freeze(!entered); busy = false; ready(); if (renderer.xr.isPresenting) Q.begin(); api.took = performance.now() - t0; await player.fade(0); place.shown?.(api); if (inside){ enter(); tell('ready', { key: k }); }
    if (place.next?.length) setTimeout(async () => { for (const n of place.next) if (now === place) await ahead(n); }, 2500);
  } catch (e){ clearTimeout(slow); say(''); busy = false; console.error('تعذّر فتح المكان', k, e); fail(why(e), k); if (from && from !== k) return travel(from, { keep: true }); player.freeze(false); player.fade(0); }
}
const frameDone = () => new Promise(r => { waiting.push(r); setTimeout(r, 200); }); let waiting = [];
function say(t){ if (note){ note.traverse(o => { o.material?.map?.dispose(); o.material?.dispose(); o.geometry?.dispose(); }); note.removeFromParent(); note = null; } if (!t) return; note = label(t, 1.1, { h: .16 }); note.material.depthTest = false; note.renderOrder = 1001; note.position.set(0, -.05, -1.6); if (busy){ const r = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: time }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float d = abs(length(u) - .8), a = fract(atan(u.y, u.x) * .15915494 + t * .9), w = fwidth(d) + .004; gl_FragColor = vec4(vec3(1., .80, .48), smoothstep(.07 + w, .07 - w, d) * (.10 + .90 * a * a)); }' })); r.renderOrder = 1001; r.position.y = .16; r.name = 'انتظار'; note.add(r); } camera.add(note); }
// رسالة الخطأ فوق كل شيء، قبل الدخول وبعده. again: المكان الذي يعيد الزر فتحه
let again = ''; const hush = () => { $('err').hidden = true; };
const why = e => navigator.onLine === false ? 'انقطع الاتصال بالإنترنت. تأكد من الشبكة ثم حاول مرة أخرى.' : /^4\d\d /.test(e?.message) ? 'هذا المكان غير متاح الآن، لأن أحد ملفاته غير موجود في الموقع.' : e instanceof TypeError && /fetch|network|load failed/i.test(e.message) ? 'تعذّر الوصول إلى الموقع. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.' : 'تعذّر فتح المكان. حاول مرة أخرى.';
$('err-go').onclick = () => { audio.unlock(); travel(again); canvas.focus({ preventScroll: true }); }; $('err-x').onclick = () => { hush(); canvas.focus({ preventScroll: true }); };
function fail(t, k = ''){ again = k; $('err').hidden = false; $('err-t').textContent = t; $('err-go').hidden = !k; if (renderer.xr.isPresenting){ say(t); setTimeout(() => say(''), 3500); } }

/* ───── الأفعال: باب، ومعروض، ومقعد، وزر ───── */
function act(a, hit){
  if (busy) return; audio.unlock(); audio.click();
  if (a.kind === 'door') travel(a.to); else if (a.kind === 'exhibit'){ if (!renderer.xr.isPresenting) sheet(a.it.a); } else if (a.kind === 'board'){ if (!renderer.xr.isPresenting && now.pieces?.shown) sheet(now.pieces.shown.a); } else a.run?.(hit);
}
let close = null; function near(it){ if (it === close) return; close = it; const b = $('read'); b.hidden = !it || renderer.xr.isPresenting || !$('sheet').hidden; if (it) b.textContent = 'اقرأ عن: ' + it.a.short; }
$('read').onclick = () => close && sheet(close.a);
function sheet(a){
  const s = $('sheet'); s.hidden = !a; $('read').hidden = !!a || !close || renderer.xr.isPresenting; if (!a) return; const T = $('s-text'); T.textContent = ''; const el = (n, t, c) => { const e = document.createElement(n); if (c) e.className = c; e.textContent = t; T.append(e); return e; };
  const link = (p, q) => { if (!q.page && q.img?.startsWith('museum:')){ p.append(`${q.by} · ${q.lic}`); return; } const l = document.createElement('a'); l.href = q.page || 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(q.img); l.target = '_blank'; l.rel = 'noopener'; l.textContent = q.by ? `${q.by} · ${q.lic}` : 'ويكيميديا كومنز'; p.append(l); };
  s.classList.toggle('long', !!a.src); const im = $('s-img'); im.hidden = !a.photo || !!a.src; if (a.src){ story(a, el, link); photos(a.pages).then(() => { if (!s.hidden && T.dataset.k === a.short) for (const p of a.pages) for (const i of T.querySelectorAll('img')) if (i.dataset.t === p.img && p.photo && !i.src) i.src = p.photo; }).catch(() => {}); T.dataset.k = a.short; s.scrollTop = 0; $('close').focus({ preventScroll: true }); return; } T.dataset.k = '';
  if (a.photo){ im.src = a.photo; im.alt = a.title; }
  el('h2', a.title); el('p', `${a.era} · ${a.place}`, 'era'); { const v = el('p', '', 'verse'); v.innerHTML = a.verse || ''; } if (lead(a)) el('p', lead(a)); for (const p of a.body) el('p', p); if (a.fact) el('p', 'هل تعلم؟ ' + a.fact); link(el('p', 'مصدر الصورة: '), a); s.scrollTop = 0; $('close').focus({ preventScroll: true });
}
// صفحة القراءة للعصور والإنجازات: كل جزء معه صورته واسمها وصاحبها
function story(a, el, link){
  const e = a.src, fig = p => { if (!p.img) return; const f = el('figure', ''), i = document.createElement('img'), c = document.createElement('figcaption'); i.dataset.t = p.img; i.alt = p.cap || p.title; i.decoding = 'async'; if (p.photo) i.src = p.photo; c.textContent = p.cap || ''; if (p.img.startsWith('File:')){ const s = document.createElement('small'); s.textContent = 'الصورة: '; link(s, p); c.append(s); } f.append(i, c); };
  fig(a.pages[0]); el('h2', e.name); el('p', e.years, 'era'); el('p', e.lead, 'lead'); e.parts.forEach((p, i) => { el('h3', p.h); fig(a.pages[i + 1]); el('p', p.p); }); if (e.marks?.length){ el('h3', 'باختصار'); const u = el('ul', ''); for (const m of e.marks){ const l = document.createElement('li'); l.textContent = m; u.append(l); } } if (e.quote){ const v = el('p', '', 'verse'); v.innerHTML = `${e.quote}<small>${e.qby}</small>`; } if (e.fact) el('p', 'هل تعلم؟ ' + e.fact);
}
$('close').onclick = () => { sheet(null); canvas.focus({ preventScroll: true }); }; addEventListener('keydown', e => { if (e.key === 'Escape') inside ? tell('leave') : sheet(null); });

/* ───── قائمة داخل النظارة: زرّا B و Y ───── */
// كلمات القائمة تُرسم مرة وتبقى، وتُجهَّز والزائر ما زال أمام صفحة البداية: فلا تقف الصورة عند الدخول ولا عند فتحها
const words = new Map(), word = t => { let l = words.get(t); if (!l){ words.set(t, l = label(t, .86, { h: .12, glow: false })); l.position.z = .004; l.renderOrder = 12; l.material.depthTest = false; } return l; };
async function readyMenu(){ for (const t of ['العودة إلى البهو', 'مكان البداية', 'العين على ارتفاعي الحقيقي', 'ارفع نظري (للجالس)', 'إيقاف الصوت', 'تشغيل الصوت', 'الالتفات: خطوات', 'الالتفات: سلس', 'إغلاق القائمة']){ if (words.has(t)) continue; await pause(120); renderer.initTexture(word(t).material.map); } }
function closeMenu(){ if (menuG){ for (const b of [...menuG.children]){ b.children[0]?.removeFromParent(); b.geometry.dispose(); b.material.dispose(); } menuG.removeFromParent(); menuG = null; } }
function menu(){
  if (busy || !now) return; audio.click(); if (menuG) return closeMenu(); menuG = new THREE.Group(); const items = [...(key !== 'lobby' && key !== 'gate' ? [['العودة إلى البهو', () => travel('lobby')]] : []), ['مكان البداية', start], [player.lift ? 'العين على ارتفاعي الحقيقي' : 'ارفع نظري (للجالس)', () => { player.stepHeight(); }], [audio.on ? 'إيقاف الصوت' : 'تشغيل الصوت', () => setSound(!audio.on)], [player.stepTurn ? 'الالتفات: خطوات' : 'الالتفات: سلس', () => player.setTurn(!player.stepTurn)], ['إغلاق القائمة', () => {}]];
  items.forEach(([t, run], i) => { const back = new THREE.Mesh(new THREE.PlaneGeometry(.92, .15), new THREE.MeshBasicMaterial({ color: '#18204f', toneMapped: false })), l = word(t); back.renderOrder = 11; back.material.depthTest = false; back.material.transparent = true; back.position.y = (items.length / 2 - i - .5) * .18; back.add(l); back.userData.act = { kind: 'button', run: () => { closeMenu(); run(); } }; menuG.add(back); });
  menuG.position.copy(player.head).addScaledVector(player.dir.setY(0).normalize(), 1.35); menuG.position.y = player.head.y - .12; menuG.lookAt(player.head.x, menuG.position.y, player.head.z); scene.add(menuG);
}
// أول المتحف: الساحة على البحر، من أي مكان كان الزائر
// البداية من الصدفة دائمًا: تُعاد في مكانها إن كانت مبنية، وإلا فُتحت الساحة من جديد بها
async function start(){ if (busy) return; if (key !== 'gate' || !now.intro) return travel('gate', { home: true }); player.freeze(true); await player.fade(1); now.begin(); player.enter(now, now.spawn); player.freeze(false); player.fade(0); }
function setSound(v){ audio.unlock(); audio.set(v); $('sound').setAttribute('aria-pressed', v); now?.muted?.(!v); }
$('sound').setAttribute('aria-pressed', audio.on); $('sound').onclick = () => setSound(!audio.on); $('home').onclick = () => { audio.unlock(); travel('lobby'); };

/* ───── الدخول والجلسة ───── */
function enter(){ if (entered) return; entered = true; audio.unlock(); $('start').hidden = true; $('bar').hidden = inside; $('stick').hidden = !touch; player.freeze(busy); if (!busy) now?.sounds?.(audio); canvas.focus({ preventScroll: true }); }
$('go').onclick = enter;
function ready(){ if (!$('go').disabled) return; $('go').disabled = false; $('go').textContent = headset ? 'بلا نظارة' : 'ادخل المتحف'; }          // لا يُفتح الزر قبل أن يجهز مكان
{ const b = $('fs'), D = document, el = D.documentElement, full = () => D.fullscreenElement || D.webkitFullscreenElement; b.hidden = headset || !(D.fullscreenEnabled || D.webkitFullscreenEnabled);          // ملء الشاشة، ويختفي حيث لا يدعمه المتصفح
  b.onclick = async () => { try { if (full()) await (D.exitFullscreen || D.webkitExitFullscreen).call(D); else await (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (e){ console.warn('fullscreen', e); } canvas.focus({ preventScroll: true }); }; }
// جودة النظارة: دقة شاشتها الفعلية لا المقاس الافتراضي الأصغر، وأطراف واضحة. إن أبطأت زاد تخفيف الأطراف درجة درجة، فإن بقيت بطيئة حُفظ ذلك وبدأت الجلسة التالية بدقة أقل
const Q = { load(){ try { return Math.min(2, +localStorage.getItem('dad-xr-ease') || 0); } catch (_){ return 0; } }, save(v){ try { localStorage.setItem('dad-xr-ease', v); } catch (_){} }, base: 0, fov: 0, low: 0, sum: 0, n: 0, good: 0, skip: 0, saved: false,
  // العدسة تمطّ وسط الصورة، فيُرسم فوق دقة الشاشة ليبقى الوسط حادًا. ‏Quest 3S يعرّف نفسه في المتصفح باسم Quest 3، ويُعرف من نسبة شاشته (1.09)، وأطراف عدسته ناعمة أصلًا فيكفيها أخف تخفيف
  slim: false, scale(s){ let k = 1.3; try { k = XRWebGLLayer.getNativeFramebufferScaleFactor(s) || k; } catch (_){} this.slim = /Quest 3/.test(UA) && k < 1.16; const top = apple ? k : this.slim ? Math.max(k, 1.1) : strong ? Math.min(k, 1.2) : Math.min(k, 1.1); return Math.max(.88, top - this.load() * .11); },
  // كل مكان يبدأ واضحًا، وأول ثانيتين بعد فتحه لا تُحسبان
  begin(){ this.base = this.low = this.fov = this.slim ? .4 : strong ? .3 : .5; this.sum = this.n = this.good = 0; this.skip = 2; renderer.xr.setFoveation(this.fov); },
  tick(raw){ if (this.skip > 0){ this.skip -= raw; return; } if (raw > .2) return; this.sum += raw; if (++this.n < 40) return; const f = renderer.xr.getSession()?.frameRate || 72, k = this.sum / this.n * f; this.sum = this.n = 0;
    if (k > 1.16){ this.good = 0; if (this.fov < 1){ this.fov = Math.min(1, this.fov + .2); this.low = Math.max(this.low, this.fov - .1); renderer.xr.setFoveation(this.fov); } else if (!this.saved){ this.saved = true; this.save(this.load() + 1); now?.ease?.(); } }
    else if (k < 1.04 && ++this.good > 22){ if (this.fov - .2 >= this.low){ this.good = 0; this.fov -= .2; renderer.xr.setFoveation(this.fov); } else if (this.good > 108 && this.fov <= this.base && this.load() && !this.saved){ this.saved = true; this.save(this.load() - 1); } } } };          // دقيقة كاملة من السلاسة تعيد الدقة في الجلسة التالية
async function startXR(){
  audio.unlock(); try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: apple ? ['local-floor'] : ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] });
    s.addEventListener('visibilitychange', () => { const h = s.visibilityState === 'hidden'; audio.pause(h); now?.hide?.(h); }); s.addEventListener('end', () => { closeMenu(); now?.reset?.(); now?.skip?.(); player.session(false); setTimeout(() => { size(); if (now) player.enter(now, { ...now.spawn }); player.fade(0); }, 60); });
    player.fade(1); renderer.xr.setFramebufferScaleFactor(Q.scale(s)); await renderer.xr.setSession(s); Q.begin(); try { const f = s.supportedFrameRates; if (f?.length) await s.updateTargetFrameRate([...f].includes(72) ? 72 : Math.max(...f)); } catch (_){}
    renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { player.measure(); }); $('read').hidden = true; sheet(null); enter(); await pause(350); if (now && !busy){ player.freeze(true); try { now.begin?.(); player.enter(now, now.spawn); await warm(root); } finally { player.freeze(false); } } player.fade(0); readyMenu();
  } catch (e){ console.warn('xr', e); fail('تعذّر بدء جلسة النظارة. افتح الصفحة في متصفح النظارة عبر رابط https أو localhost.'); player.fade(0); }
}
$('go-vr').onclick = $('vr2').onclick = startXR;
const canVR = navigator.xr?.isSessionSupported?.('immersive-vr').then(ok => { $('go-vr').hidden = $('vr2').hidden = !ok; if (ok && headset) $('go').textContent = 'بلا نظارة'; return ok; }).catch(() => false);
$('how').textContent = headset ? 'أشر إلى الأرض واضغط الزناد أو اقرص بإصبعيك لتنتقل. العصا اليسرى للمشي، واليمنى للالتفات.' : touch ? 'اسحب الشاشة لتلتفت، وامشِ بالدائرة، والمس الأرض لتصل إليها، والمس المعروض لتقرأ عنه.' : 'امشِ بالأسهم أو WASD، والتفت بسحب الماوس، واضغط على الأرض لتصل إليها، وعلى المعروض لتقرأ عنه.';

// wide: السينما تتسع لشاشتها كلها والجوال بالطول
function size(){ if (renderer.xr.isPresenting) return; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; const base = camera.aspect < .8 ? 78 : 68; camera.fov = now?.wide ? Math.min(106, Math.max(base, Math.atan(now.wide / camera.aspect) * 360 / Math.PI)) : base; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
document.addEventListener('visibilitychange', () => { if (!renderer.xr.isPresenting){ audio.pause(document.hidden); if (document.hidden) now?.reset?.(); } });

/* ───── أزرار المكان على الشاشة، لمن يزور بلا نظارة ───── */
let hudKey = '', hudN = 0; function hud(L){ const k = L.map(b => b[0]).join('|'); if (k === hudKey) return; hudKey = k; const H = $('hud'); H.hidden = !L.length; H.replaceChildren(...L.map(([t], i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { audio.unlock(); audio.click(); now?.hud?.()[i]?.[1](); }; return b; })); }

/* ───── الحلقة ───── */
let avg = 1 / 60, n = 0, doorArmed = 0, last = 0, beat = 1 / 60; export const stats = { calls: 0, triangles: 0, points: 0 };
// stamp: زمن الشاشة نفسها، لا زمن وصول الكود. وما قلّ فرقه عن المعتاد يُحسب بالمعتاد، فلا ترتجف الحركة
function frame(stamp){
  const raw = last ? Math.min(.5, Math.max(.001, (stamp - last) / 1000)) : beat, xr = renderer.xr.isPresenting; last = stamp; if (raw < .06) beat += (raw - beat) * .08; const dt = Math.min(Math.abs(raw - beat) < beat * .3 ? beat : raw, .05); time.value += dt; setPx(xr ? (renderer.xr.getBaseLayer?.()?.framebufferHeight || renderer.xr.getBaseLayer?.()?.textureHeight || 1800) * .5 : renderer.domElement.height / 2 / Math.tan(camera.fov * Math.PI / 360));
  player.update(dt); if (now && !busy){ now.update?.(dt, time.value, player, api);
    // المشي نحو الباب يفتحه: لا حاجة إلى زر
    if (entered && !player.frozen){ let d = 9; for (const g of now.doors || []) g.userData.tick?.(dt, player.head, audio); for (const g of now.doors || []){ const p = g.getWorldPosition(v3), q = Math.hypot(player.head.x - p.x, player.head.z - p.z); if (q < d) d = q; if (q < 3.4) ahead(g.userData.to); if (doorArmed && q < (g.userData.near || .95)){ doorArmed = 0; travel(g.userData.to); break; } } if (d > 1.35) doorArmed = 1; } } else doorArmed = 0;
  if (++hudN % 12 === 0) hud(!xr && entered && !busy ? now?.hud?.() || [] : []);
  cull?.(xr ? renderer.xr.getCamera() : camera, xr ? .7 : .35); renderer.render(scene, camera);  stats.calls = renderer.info.render.calls; stats.triangles = renderer.info.render.triangles; stats.points = renderer.info.render.points; if (!xr && !busy) now?.post?.(renderer); if (waiting.length){ waiting.forEach(r => r()); waiting = []; }
  if (xr && entered && !busy) Q.tick(raw);
  if (!xr && entered && !busy && dt < .049){ avg += (raw - avg) * .03; if (++n > 120 && avg > 1 / 32 && ratio > 1){ ratio = Math.max(1, ratio - .25); size(); n = 0; avg = 1 / 60; } }
}
const v3 = new THREE.Vector3(); export const app = { get place(){ return now; }, get root(){ return root; }, get key(){ return key; }, get busy(){ return busy; }, get menu(){ return menuG; }, get took(){ return api.took; }, openMenu: menu, player, renderer, scene, camera, travel, stats, quality: Q, start, menuOpen: menu, audio, enter, startXR, PLACES, THREE };

(async () => {
  if (!renderer.getContext()){ fail('متصفحك لا يدعم العرض ثلاثي الأبعاد.'); return; }
  hire(); await fonts(); renderer.setAnimationLoop(frame); const h0 = location.hash.slice(1), h = /^(cine-|tent$)/.test(h0) ? 'cinema' : h0; const first = travel(PLACES[h] ? h : PLACES.gate ? 'gate' : 'scripts'); setTimeout(() => audio.prepare(), 60); await first; canVR?.then(ok => { if (ok) readyMenu(); }); if (!now) $('go').textContent = 'تعذّر الفتح'; $('go-vr').focus?.();
})().catch(e => { console.error(e); fail('تعذّر تجهيز المتحف. تأكد من اتصالك بالإنترنت ثم أعد تحميل الصفحة.'); });
if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.museum = app;
