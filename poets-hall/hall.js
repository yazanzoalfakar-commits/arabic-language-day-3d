// قاعة الشعراء: المشهد والنوافذ والصوت والواقع الافتراضي
import * as THREE from 'three';
import { POETS } from './poets.js';
import { Win, loadImages, ACT, GOLD, PALE, wrap, put, arch } from './panels.js';
import { createGyro } from './gyro.js';
import { createPlace } from './place.js?v=20261222-20';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => 1 - Math.pow(1 - t, 3);
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a)), STEP = Math.PI * 2 / Math.max(4, POETS.length), WALL = 2.6;   // القاعة مكعب: كل شاعر على يمين الذي قبله، وله جدار كامل فلا تتداخل اللوحات
const canvas = $('scene');

/* ───── المشهد: ساحة عربية في الصحراء (place.js)، وفيها الشعراء والنوافذ ───── */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
// نظارة ميتا أو بيكو أو آبل (سفاري آبل فيجن يعرّف نفسه كجهاز ماك، لكن فيه WebXR)
const UA = navigator.userAgent, apple = 'xr' in navigator && /Macintosh/.test(UA) && !/Chrome/.test(UA), headset = apple || /OculusBrowser|Quest|Pico|Wolvic/i.test(UA);
const coarse = headset || matchMedia('(pointer: coarse)').matches; let ratio = Math.min(devicePixelRatio, coarse ? 1.75 : 1.5); renderer.setPixelRatio(ratio); renderer.setClearColor(0x000000, 1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.debug.checkShaderErrors = false;      // الفحص يوقف الصورة حتى تجهز كل خامة، ولا يفيد الزائر
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, .05, 260);
const EYE = 1.42, FZ = -1.9, FAR = -5.6;                           // ارتفاع نظر الزائر، وموقف الشاعر قريبًا وبعيدًا
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
camera.position.y = EYE; camera.rotation.order = 'YXZ';

const lampPivot = new THREE.Group(), lamps = new THREE.Group(); lampPivot.add(lamps); scene.add(lampPivot);         // إضاءة واحدة تنتقل إلى الشاعر الذي ينظر إليه الزائر
let caster; function spot(color, power, pos, at, angle, shadow){
  const l = new THREE.SpotLight(color, power, 0, angle, .85, 2); l.position.set(...pos); l.target.position.set(...at); l.userData.power = power; lamps.add(l, l.target);
  if (shadow){ l.castShadow = true; l.shadow.mapSize.setScalar(coarse ? 1024 : 2048); l.shadow.camera.near = .6; l.shadow.camera.far = 6; l.shadow.bias = -.0006; l.shadow.normalBias = .006; l.shadow.radius = coarse ? 2 : 4; caster = l; }
}
spot('#ffe0b6', 40, [1.5, 2.75, FZ + 2.3], [0, 1.35, FZ], .5, true);
spot('#ffb863', 30, [-1.9, 2.5, FZ - 1.3], [0, 1.4, FZ], .55);
spot('#ffab55', 17, [1.8, 2.1, FZ - 1.5], [0, 1.3, FZ], .55);
spot('#ffdcb4', 5, [-1.3, 1.3, FZ + 2.2], [0, 1.4, FZ], .55);
{ const sky = new THREE.HemisphereLight('#b3a8d8', '#d08a4c', 1.5), sun = new THREE.DirectionalLight('#ff9a52', 1.5); sun.position.set(7, 3, -7); scene.add(sky, sun); }            // ضوء الغروب على الشعراء كلهم، ويزيد عليه ضوء من ينظر إليه الزائر
let court = null;

let panelsOn = true;
const stations = POETS.map((p, i) => {                 // ركن لكل شاعر: مجسّمه ولوحاته وموضع كلامه
  const g = new THREE.Group(), st = { p, i, g, yaw: -i * STEP, figure: null, warm: 0, env: null, url: p.audio, t: 0, done: false, opened: 0, topic: null, rest: false, mark: 0, near: false, w: 0 }; g.rotation.y = st.yaw; scene.add(g);
  st.body = new THREE.Group(); st.body.position.z = FAR; g.add(st.body);       // يحمل المجسّم ويقرّبه ويبعده
  st.touch = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.76, 12)); st.touch.position.y = .88; st.touch.visible = false; st.touch.userData.poet = st; st.body.add(st.touch);
  st.wins = [0, 1, 2].map(k => { const w = new Win(k, { reduced, playing: k => playing && room === i && (!st.topic || st.topic.k === k), shown: () => panelsOn && here(st) }); w.st = st; w.vis = 0; g.add(w.mesh); return w; }); return st;
});
const cur = () => stations[room], allWins = stations.flatMap(s => s.wins);
function label(text, w, font, color, W = 1024, H = 128){
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
  m.userData.set = s => { g.clearRect(0, 0, W, H); if (s){ g.font = font; const L = wrap(g, s, W - 60), px = parseInt(font.match(/(\d+)px/)[1]) * 1.5; L.forEach((l, i) => { g.shadowColor = '#000'; g.shadowBlur = 14; put(g, l, W / 2, H / 2 + px * .24 + (i - (L.length - 1) / 2) * px, font, color); }); } t.needsUpdate = true; };
  m.userData.set(text); scene.add(m); return m;
}
let sub3d;
const pill = label('إظهار اللوحات', .62, '600 74px "Reem Kufi"', '#fbeecb', 640, 150); pill.position.set(.95, .95, -1.7); pill.lookAt(0, 1.4, 0); pill.visible = false;

/* ───── الباب المضيء ───── */
function makeDoor(side){
  const c = document.createElement('canvas'); c.width = 700; c.height = 1200; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false })); scene.add(m);
  m.scale.setScalar(.42); m.position.set(side * 2.1 * Math.sin(STEP / 2), .46, -2.1 * Math.cos(STEP / 2)); m.lookAt(0, 1.4, 0); m.visible = false;      // للنظارة فقط: في الزاوية قرب الأرض تحت اللوحات. وعلى الشاشة يكفي زر العودة
  m.userData.paint = (title, name, hot) => {
    g.clearRect(0, 0, 700, 1200); const f = g.createLinearGradient(0, 0, 0, 1200); f.addColorStop(0, '#2a1b07'); f.addColorStop(1, hot ? '#b8832f' : '#7a5418');
    g.save(); g.shadowColor = 'rgba(240,180,80,.9)'; g.shadowBlur = 40; arch(g, 50, 50, 600, 1110, 300); g.fillStyle = f; g.fill(); g.restore(); g.strokeStyle = GOLD; g.lineWidth = 9; g.stroke();
    g.strokeStyle = PALE; g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; const s = -side, y = 520; g.beginPath(); g.moveTo(350 + s * 120, y); g.lineTo(350 - s * 120, y); g.moveTo(350 - s * 40, y - 85); g.lineTo(350 - s * 125, y); g.lineTo(350 - s * 40, y + 85); g.stroke();
    put(g, title, 350, 760, '600 62px "Reem Kufi"', PALE); put(g, name, 350, 860, '700 76px "Reem Kufi"', '#ffdf95'); tex.needsUpdate = true;
  };
  m.userData.door = side; return m;
}
const exitDoor = makeDoor(-1), doors = [exitDoor];
function paintDoors(){ exitDoor.userData.paint('العودة إلى', 'المتحف', !!hover?.door); }
/* ───── ترتيب النوافذ حسب الشاشة ───── */
const light = coarse; let portrait = false, slow = false, baseFov = 56, zoomFov = 56, zoomed = null;
function layout(){
  if (renderer.xr.isPresenting) return;
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H); camera.aspect = W / H; portrait = W / H < .95;
  baseFov = portrait ? 66 : 56; zoomed = null; camera.fov = baseFov; camera.clearViewOffset(); camera.setViewOffset(W, H, 0, H * (portrait ? .07 : .045), W, H); camera.updateProjectionMatrix(); place(false);
}
function place(xr){
  const small = portrait && !xr, t = Math.tan(THREE.MathUtils.degToRad(baseFov / 2)), half = t * camera.aspect;
  const set = (w, x, y, z, s, turnIn) => { w.base = s; w.mesh.position.set(x, y, z); w.mesh.rotation.set(0, 0, 0); if (turnIn) w.mesh.rotation.y = Math.atan2(-x, -z); w.rot0 = w.mesh.rotation.y; };
  for (const { wins } of stations){
    wins.forEach(w => w.shape(small ? 'tall' : 'wide'));
    if (xr){ set(wins[0], 1.62, 1.42, -WALL, .94, false); set(wins[1], -1.62, 1.42, -WALL, .94, false); set(wins[2], 0, 2.62, -WALL, 1, false); continue; }
    if (small){ const s = Math.min(1, half * WALL * 2 * .95 / wins[2].w); set(wins[0], 1.62, 1.4, -WALL, 1.16, false); set(wins[1], -1.62, 1.4, -WALL, 1.16, false); set(wins[2], 0, 2.14, -WALL, s, false); continue; }
    // جدار خلف الشاعر: لوحة الشعر فوق، واللوحتان على الجانبين
    const Z = WALL, top = EYE - 2 * t * Z * .045 + t * Z, W = half * Z, sv = Math.min(1, W * 2 * .72 / wins[2].w), hv = wins[2].h * sv, ss = Math.min(1, (W - .47) * .98 / wins[0].w);
    const y = top - .03 - hv - .02 - wins[0].h * ss / 2, x = Math.min(W * .99 - wins[0].w * ss / 2, 1.75);
    set(wins[2], 0, top - .03 - hv / 2, -Z, sv, false); set(wins[0], x, y, -Z, ss, false); set(wins[1], -x, y, -Z, ss, false);
  }
}
addEventListener('resize', layout);

/* ───── الصوت وتحليله لتحريك الفم ───── */
const audio = new Audio(); audio.preload = 'auto';
let playing = false, want = true, capI = -1, room = 0, hover = null, busy = false, entered = false;
async function analyse(st){                             // مرة واحدة: قوة الصوت وحدّته كل ١/٥٠ ثانية
  const raw = await (await fetch(st.p.audio)).arrayBuffer(); st.url = URL.createObjectURL(new Blob([raw], { type: 'audio/mpeg' }));   // جاهز في الذاكرة كي يبدأ فورًا
  const rate = 16000, b = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, rate, rate).decodeAudioData(raw);
  const d = b.getChannelData(0), h = b.sampleRate / 50 | 0, n = d.length / h | 0, open = new Float32Array(n), bright = new Float32Array(n); let top = 0;
  for (let i = 0; i < n; i++){ let s = 0, z = 0; for (let j = i * h + 1; j < (i + 1) * h; j++){ s += d[j] * d[j]; if (d[j] * d[j - 1] < 0) z++; } open[i] = Math.sqrt(s / h); bright[i] = clamp((z / h - .05) / .22); }
  const sorted = [...open].sort((a, b) => a - b); top = sorted[Math.floor(n * .95)] || 1;
  for (let i = 0; i < n; i++) open[i] = Math.pow(clamp((open[i] / top - .06) / .94), .75) * (1 - bright[i] * .55);
  return { open, bright };
}
function sample(){ const env = cur().env, t = audio.currentTime * 50 + 2, i = t | 0, f = t - i, L = a => (a[i] || 0) * (1 - f) + (a[i + 1] || 0) * f; return playing && env ? { open: L(env.open), bright: L(env.bright), talking: true } : { open: 0, bright: 0, talking: false }; }
const ICON = { play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' };
function paintPlay(){ $('play').innerHTML = playing ? ICON.stop + ACT.stop : ICON.play + ACT.play; cur().wins.forEach(w => w.dirty = true); }
// ضغطة على لوحة: يترك ما كان يقوله ويبدأ موضوعها من أوله، ثم يسكت عند نهايته. وزر التشغيل يكمل القصة من حيث توقفت
function talk(w){
  const st = w.st, k = w.i, parts = st.p.topics[k], from = parts[0][0]; if (st === cur() && st.topic?.k === k && playing) return;
  if (!st.topic){ const t = st.done ? 0 : st === cur() ? audio.currentTime : st.t; st.mark = st.p.captions.reduce((a, c) => c[0] <= t ? c[0] : a, 0); }
  st.topic = { k, n: 0, parts }; st.done = false; st.rest = false; st.t = from; want = true;
  if (st === cur()){ if (st.url.startsWith('blob:') && audio.src !== st.url) setAudio(st); else audio.currentTime = from; play(); }   // النسخة التي في الذاكرة تقفز إلى أي موضع فورًا else select(st.i);
  st.wins.forEach(x => x.dirty = true);
}
function endTopic(s){ s.topic = null; s.t = s.mark; s.rest = true; if (s === cur()){ audio.pause(); audio.currentTime = s.mark; } s.wins.forEach(x => x.dirty = true); }
function play(){ const s = cur(); want = true; s.near = true; s.rest = false; if (audio.ended || s.done){ audio.currentTime = 0; s.opened = 0; s.done = false; } audio.play().catch(() => { playing = false; paintPlay(); }); }
function stop(){ want = false; audio.pause(); }
audio.onplaying = () => { playing = true; paintPlay(); }; audio.onpause = () => { playing = false; paintPlay(); }; audio.onended = () => { cur().done = true; playing = false; paintPlay(); };
audio.ontimeupdate = () => { if (entered) follow(); };       // احتياط: ينتهي الموضوع في وقته ولو أبطأ الجهاز الصورة
function follow(){                                      // الترجمة وفتح النوافذ مع الكلام
  const s = cur(), L = s.p.captions; let t = audio.currentTime;
  if (s.topic && playing && !audio.seeking){ const q = s.topic, [a, b] = q.parts[q.n]; if (t < a - .3) audio.currentTime = a; else if (t >= b - .12){ if (++q.n < q.parts.length) audio.currentTime = q.parts[q.n][0]; else endTopic(s); } t = audio.currentTime; }
  let i = -1; if (s.near && !s.rest && (!s.topic || t >= s.topic.parts[Math.min(s.topic.n, s.topic.parts.length - 1)][0] - .3) && (t > 0 || playing)) for (let k = 0; k < L.length; k++) if (t >= L[k][0]) i = k;
  if (i !== capI){ capI = i; const c = i < 0 ? '' : L[i][1]; $('cap').textContent = c; sub3d.userData.set(c); }
  if (playing && !s.topic) while (s.opened < 3 && t >= s.p.opens[s.opened]) s.wins[s.opened++].setOpen(true);
}
/* ───── الشعراء والتنقل بينهم ───── */
const veil = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); veil.renderOrder = 99; veil.frustumCulled = false; camera.add(veil);
let veilTo = 1;
const pause = ms => new Promise(r => setTimeout(r, ms));
async function loadStation(st, progress){
  loadImages(st.p, () => st.wins.forEach(w => w.dirty = true)).catch(e => console.warn('images', e)).finally(() => { st.pics = true; });
  analyse(st).then(e => { st.env = e; }).catch(e => console.warn('audio', e));
  const build = await st.p.model(), f = await build(progress, { light }); if (light || slow || renderer.xr.isPresenting) f.lite?.();
  // يُجهَّز قبل ظهوره وعلى دفعات: يُرسل إلى كرت الشاشة قطعة قطعة وهو مصغّر لا يُرى، فلا تتجمد القاعة
  const parts = []; f.root.traverse(o => { if (o.isMesh && o.visible){ parts.push(o); o.visible = false; } }); st.body.scale.setScalar(1e-4); st.body.add(f.root);
  await renderer.compileAsync(scene, camera);
  for (let i = 0; i < parts.length; i++){ parts[i].visible = true; if (parts[i].geometry.attributes.position.count > 4000 || i % 12 === 11) await shown(); } await shown();
  st.body.scale.setScalar(1); st.figure = f; st.warm = 2;
}
let looping = false;
function shown(){ if (looping && !document.hidden) return new Promise(r => { const id = setTimeout(r, 250); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(id); r(); })); }); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); return pause(0); }
// لوحة واحدة فقط تُرسم في كل إطار، وتُجهَّز قبل ظهورها
function drawPanels(moving){
  for (const w of allWins) if (w.dirty && !w.stale()) w.draw(w.st.p);   // تغيّر زر فقط: خفيف
  const ready = w => w.stale() && w.mesh.visible ? 4 : moving ? 0 : w.stale(false) ? 2 : w.stale(true) && w.st.pics ? 1 : 0, score = w => ready(w) && ready(w) + (w.st === cur()) * 1.5; let best = null, top = 0; for (const w of allWins){ const k = score(w); if (k > top){ top = k; best = w; } }
  if (best) paint(best, best.stale() && best.mesh.visible ? best.open : !best.stale(false));
}
function paint(w, o){ w.draw(w.st.p, o); for (const t of [w.faces[+o].tex, w.stex, w.vtex]) if (t) renderer.initTexture(t); }
function setAudio(st){ audio.src = st.url; capI = -2; if (st.t) audio.addEventListener('loadedmetadata', () => { if (cur() === st) audio.currentTime = st.t; }, { once: true }); }
function select(i){                                     // ينتقل الكلام إلى الشاعر الذي أمام الزائر، ويحفظ موضع الآخر
  if (i === room) return; const old = cur(); old.t = old.done ? 0 : audio.currentTime; audio.pause(); playing = false; old.wins.forEach(w => w.dirty = true);
  room = i; setAudio(cur()); cur().g.add(sub3d, pill); paintPlay(); paintSides(); markWin(); if (want && cur().near && !cur().done) play();
}
function come(st){                                      // ضغطة تقرّبه فيتكلم، وضغطة ترجعه مكانه فيسكت
  if (zoomed) unzoom(); if (st !== cur()) select(st.i); if (st.near){ st.near = false; audio.pause(); if (st.topic) endTopic(st); } else play(); if (!renderer.xr.isPresenting) face(st.i);
}
function slide(s, dt){                                  // ينسحب نحو الزائر أو إلى مكانه بخط مستقيم، بلا مشي ولا التفات
  s.w = reduced ? +s.near : clamp(s.w + (s.near ? dt : -dt) / 1.2); s.body.position.z = FAR + (FZ - FAR) * s.w * s.w * (3 - 2 * s.w);
}
const here = s => s.near && s.w > .97;                  // وصل عند الزائر، فتظهر لوحاته
function paintHint(){ document.body.classList.toggle('far', !cur().near); const s = cur(), on = !s.near && s.w === 0 && !!s.figure; if ($('hint').hidden === on) $('hint').hidden = !on; if (on && $('hint').dataset.i !== s.p.key){ $('hint').dataset.i = s.p.key; $('hint').textContent = `اضغط على ${s.p.to || s.p.short} ليقترب منك`; } }
function face(i){ settle(); zoomed = null; turn = { y: yaw + wrapPi(stations[i].yaw - yaw), p: stations[i].near ? 0 : UP }; if (stations[i].figure) select(i); markWin(); }
function paintSides(){ for (const [id, st] of [['to-right', stations[room + 1]], ['to-left', stations[room - 1]]]){ const b = $(id); b.hidden = !st; if (st){ b.querySelector('span').textContent = st.p.short; b.onclick = () => face(st.i); } } }
async function leave(){ if (busy) return; busy = true; audio.pause(); veilTo = 1; await pause(900); await renderer.xr.getSession()?.end().catch(() => {}); location.href = '../#poets'; }
function act(a, w){
  if (a === 'open'){ w.setOpen(true); talk(w); } else if (a === 'zoom'){ if (zoomed === w) unzoom(); else { talk(w); if (!renderer.xr.isPresenting) focusWin(w); } } else if (a === 'play' && w) talk(w); else if (a === 'hide') showPanels(false); else if (a === 'show') showPanels(true); else if (a === 'play') play(); else if (a === 'stop') stop();
}
/* ───── النظر بالسحب والضغط ───── */
const UP = .075;                                         // وهو بعيد: نظرة أعلى قليلًا ليظهر اسمه على البوابة
let yaw = 0, pitch = UP, vy = 0, turn = null, drag = null;
// حركة الجهاز تُضاف إلى السحب. settle تثبّت الاتجاه الحالي وتبدأ القياس منه
const gyro = createGyro(() => { $('gyro').hidden = false; });
function settle(){ yaw += gyro.yaw; pitch += gyro.pitch; gyro.zero(); }
function paintGyro(){ $('gyro').setAttribute('aria-pressed', gyro.on && gyro.ready); }
$('gyro').onclick = async () => { if (!gyro.ready){ const r = await gyro.start(); if (r === 'denied') $('gyro').hidden = true; setTimeout(paintGyro, 400); return; } settle(); gyro.toggle(!gyro.on); if (!gyro.on) face(room); paintGyro(); };
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), O = new THREE.Vector3(), D = new THREE.Vector3(), mat = new THREE.Matrix4();
function target(){
  const h = ray.intersectObjects([...(panelsOn ? allWins.filter(w => here(w.st)).map(w => w.mesh) : []), ...doors.filter(d => d.visible), ...stations.filter(s => s.figure).map(s => s.touch), ...(pill.visible ? [pill] : [])], false)[0]; if (!h) return null;
  if (h.object.userData.poet) return { poet: h.object.userData.poet, id: 'p' + h.object.userData.poet.p.key, dist: h.distance };
  if (h.object === pill) return { act: 'show', id: 'show', dist: h.distance };
  if (h.object.userData.door) return { door: h.object.userData.door, id: 'd' + h.object.userData.door, dist: h.distance };
  const w = h.object.userData.win, a = w.hit(h.uv); return a ? { win: w, act: a, id: w.st.p.key + w.i + a, dist: h.distance } : null;
}
function fire(t){ if (!t || busy) return; if (t.door) leave(); else if (t.poet) come(t.poet); else act(t.act, t.win); }
function setHover(t){
  if (t?.id === hover?.id) return; if (hover?.win){ hover.win.hot = null; hover.win.dwell = 0; hover.win.dirty = true; } const d = hover?.door || t?.door;
  hover = t; if (t?.win){ t.win.hot = t.act; t.win.dirty = true; } if (d) paintDoors(); canvas.classList.toggle('hit', !!t);
}
const aim = e => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); return target(); };
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; turn = null; vy = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); });
canvas.addEventListener('pointermove', e => {
  if (!drag){ if (e.pointerType === 'mouse') setHover(aim(e)); return; }
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) drag.moved = true; if (!drag.moved) return;
  const s = THREE.MathUtils.degToRad(camera.fov) / innerHeight * 1.15; vy = (e.clientX - drag.x) * s; yaw += vy; vy = clamp(vy, -.035, .035); pitch = clamp(pitch + (e.clientY - drag.y) * s, -.7, .7); drag.x = e.clientX; drag.y = e.clientY; setHover(null);
});
const lift = e => { if (drag && !drag.moved && e.type === 'pointerup'){ const t = aim(e); zoomed && (!t || t.poet) ? unzoom() : fire(t); } drag = null; canvas.classList.remove('drag'); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
addEventListener('keydown', e => {
  if (!entered) return; const k = { ArrowRight: [-.12, 0], ArrowLeft: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key];
  if (k){ yaw += k[0]; pitch = clamp(pitch + k[1], -.7, .7); turn = null; e.preventDefault(); } else if (e.key === ' ' && e.target === canvas){ playing ? stop() : play(); e.preventDefault(); } else if (e.key === 'Enter' && e.target === canvas) come(cur());
});
// تقريب لوحة حتى تملأ الشاشة، ثم الرجوع
function markWin(){ document.body.classList.toggle('zoom', !!zoomed); document.querySelectorAll('[data-win]').forEach(b => b.setAttribute('aria-pressed', zoomed === cur().wins[+b.dataset.win])); }
function focusWin(w){
  settle(); w.setOpen(true); zoomed = w; markWin(); const p = w.mesh.position, y = p.y - EYE, r = Math.hypot(p.x, p.z), D = Math.hypot(r, y), fh = portrait ? .7 : .72, s = w.base;
  const fov = 2 * Math.atan(Math.max(w.h * s / (2 * D * fh), w.w * s / (2 * D * .95 * camera.aspect))); zoomFov = THREE.MathUtils.radToDeg(fov);
  turn = { y: yaw + wrapPi(w.st.yaw + Math.atan2(-p.x, -p.z) - yaw), p: Math.atan2(y, r) - ((1 - fh) / 2 - (portrait ? .13 : .045)) * fov };
}
function unzoom(){ face(room); }
function showPanels(v){ panelsOn = v; if (!v && zoomed) unzoom(); $('hide').textContent = v ? 'إخفاء اللوحات' : 'إظهار اللوحات'; $('hide').setAttribute('aria-pressed', !v); pill.visible = !v && renderer.xr.isPresenting; setHover(null); }
document.querySelectorAll('[data-win]').forEach(b => b.onclick = () => { const w = cur().wins[+b.dataset.win]; if (!panelsOn) showPanels(true); if (zoomed === w) unzoom(); else { talk(w); focusWin(w); } });
$('hide').onclick = () => showPanels(!panelsOn);
addEventListener('keydown', e => { if (e.key === 'Escape' && zoomed) unzoom(); });
$('hint').onclick = () => come(cur());
$('play').onclick = () => playing ? stop() : play();

/* ───── نظارة الواقع الافتراضي ───── */
const reticle = new THREE.Mesh(new THREE.RingGeometry(.011, .017, 32), new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, depthTest: false, toneMapped: false })); reticle.renderOrder = 90; reticle.visible = false; scene.add(reticle);
function fromHand(c){ mat.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(mat); return target(); }
// أربعة مداخل لا اثنان: نظارة آبل تضيف مدخلًا مؤقتًا مع كل قرصة بالإصبعين، غير اليدين
const hands = [0, 1, 2, 3].map(i => {
  const c = renderer.xr.getController(i), l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]), new THREE.LineBasicMaterial({ color: '#e2b65c', transparent: true, opacity: .5 })); l.visible = false; c.add(l);
  c.userData.line = l;
  c.addEventListener('connected', e => { l.visible = e.data.targetRayMode === 'tracked-pointer'; }); c.addEventListener('disconnected', () => { l.visible = false; });
  c.addEventListener('select', () => { const h = fromHand(c); fire(h); if (h) gazed = h.id; });
  rig.add(c); return c;
});
let gaze = 0, gazed = null;                             // نظرة ثابتة تفتح النافذة أو تضغط الزر
function gazeStep(dt, xr){
  let aimed = null, pointing = false;                   // شعاع اليد: يطول حتى ما يشير إليه
  if (xr) for (const c of hands) if (c.visible && c.userData.line.visible){ const h = fromHand(c); pointing = true; c.userData.line.scale.z = (h ? h.dist : 3) / 3; aimed ||= h; }
  const cam = camera; O.setFromMatrixPosition(cam.matrixWorld); D.set(0, 0, -1).transformDirection(cam.matrixWorld); ray.ray.origin.copy(O); ray.ray.direction.copy(D);
  let t = target(); if ((!xr && t && t.act !== 'open') || t?.poet?.near || t?.act === 'zoom' || (pointing && t && !t.poet && t.act !== 'open')) t = null;   // خارج النظارة: النظر يفتح النوافذ فقط
  if (xr){ setHover(aimed || t); reticle.visible = !pointing || !!t; const r = t ? t.dist - .03 : 1.8; reticle.position.copy(O).addScaledVector(D, r); reticle.lookAt(O); reticle.scale.setScalar(r * (t ? 1.4 : 1)); }
  if (!t){ if (gaze) allWins.forEach(w => { if (w.dwell){ w.dwell = 0; w.dirty = true; } }); gaze = 0; gazed = null; return; }
  if (gazed === t.id) return; if (gazeStep.id !== t.id){ gazeStep.id = t.id; gaze = 0; }
  gaze += dt / (t.act === 'open' ? 1.1 : t.door ? 3 : 1.8); if (t.win){ t.win.dwell = clamp(gaze); t.win.dirty = true; } if (gaze >= 1){ gazed = t.id; gaze = 0; if (t.win){ t.win.dwell = 0; } fire(t); }
}
// في النظارة تُرسم القاعة مرتين، لكل عين مرة: الشاعر البعيد يكفيه أقل من نصف شعر لحيته، والفرق لا يُرى من بعيد
function thin(s, far){
  if (s.thin === far) return; s.thin = far; s.fur ||= (() => { const a = []; s.figure.root.traverse(o => { const g = o.geometry; if (o.isMesh && Number.isFinite(g.drawRange.count)) a.push([g, g.drawRange.count]); }); return a; })();
  for (const [g, n] of s.fur) g.setDrawRange(0, far ? Math.floor(n * .45 / 72) * 72 : n);
}
// يضع الزائر في وسط الساحة ووجهه إلى الشاعر، أينما وقف وأينما التفت في الواقع
let centre = 0;
function recentre(){
  const p = camera.position; D.set(0, 0, -1).applyQuaternion(camera.quaternion); rig.rotation.y = cur().yaw - Math.atan2(-D.x, -D.z);
  rig.position.set(-p.x, 0, -p.z).applyAxisAngle(rig.up, rig.rotation.y); if (p.y < .9 || p.y > 2.1) rig.position.y = EYE - p.y; veilTo = 0;      // ارتفاع غير معقول: النظارة لا تعرف مكان الأرض
}
function unlock(){ audio.play().catch(() => {}); audio.pause(); }      // سفاري لا يسمح بالصوت لاحقًا إلا إذا بدأ مرة من ضغطة
async function startVR(){
  try {
    unlock(); const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: apple ? ['local-floor'] : ['local-floor', 'bounded-floor', 'hand-tracking'] });
    let held = false; s.addEventListener('visibilitychange', () => { if (s.visibilityState === 'hidden'){ held = playing; audio.pause(); } else if (held && s.visibilityState === 'visible'){ held = false; play(); } });      // خلع النظارة يوقف الكلام
    s.addEventListener('end', () => { exitDoor.visible = reticle.visible = sub3d.visible = pill.visible = false; stations.forEach(s => s.figure && thin(s, false)); stations.forEach(s => s.note.visible = false); rig.rotation.y = 0; rig.position.set(0, 0, 0); veilTo = 0; audio.pause(); yaw = cur().yaw; pitch = 0; camera.position.set(0, EYE, 0); setHover(null); setTimeout(layout, 50); });
    zoomed = turn = null; markWin(); veil.material.opacity = veilTo = 1; await renderer.xr.setSession(s); renderer.xr.setFoveation(1); renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { centre = 3; }); place(true); exitDoor.visible = true; rig.rotation.y = cur().yaw; stations.forEach(s => { s.figure?.lite?.(); s.note.visible = true; }); sub3d.visible = true; pill.visible = !panelsOn; if (!entered) enter(true); else if (cur().near) play(); veilTo = 1; centre = 3; avg = 1 / 72; tickN = 0;
  } catch (e){ console.warn('xr', e); renderer.xr.getSession()?.end().catch(() => {}); veil.material.opacity = veilTo = entered ? 0 : 1; if (!entered){ $('err').hidden = false; $('err').textContent = 'تعذّر الدخول بالنظارة. اسمح للمتصفح بالواقع الافتراضي ثم حاول مرة أخرى.'; } }
}
navigator.xr?.isSessionSupported?.('immersive-vr').then(ok => { $('vr').hidden = !ok; if (ok){ const b = $('go').cloneNode(); b.id = 'go-vr'; b.className = 'btn'; b.textContent = 'ادخل بالنظارة'; b.disabled = $('go').disabled; b.onclick = startVR; if (headset){ b.className = 'btn main'; $('go').classList.remove('main'); $('go').before(b); } else $('go').after(b); } }).catch(() => {});
$('vr').onclick = startVR;
if (headset) ['حرّك رأسك لتنظر حولك في كل اتجاه.', 'انظر إلى الشاعر لحظة، فيقترب منك ويتحدث وتظهر لوحاته.', 'انظر إلى اللوحة لحظة، أو أشر إليها بيدك واضغط، فتُفتح ويحدّثك عنها.'].forEach((s, i) => { const li = document.querySelectorAll('.how li')[i], n = li && [...li.childNodes].findLast(n => n.textContent.trim() && n.nodeName !== 'svg'); if (n) n.textContent = s; });

/* ───── الإقلاع ───── */
for (const i of POETS.flatMap(p => p.panels).flatMap(s => s.images)){          // قائمة مصادر الصور ورخصها
  const li = document.createElement('li'), a = document.createElement('a'); a.href = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(i.file.replaceAll(' ', '_')); a.target = '_blank'; a.rel = 'noopener'; a.textContent = i.caption; li.append(a, ` (${i.credit}، ${i.license})`); document.querySelector('#src ul').append(li);
}
function enter(vr){ entered = true; document.body.classList.remove('intro'); veilTo = 0; canvas.focus({ preventScroll: true });
  if (vr !== true) unlock(); if (light && !headset) gyro.start().then(r => { if (r === 'retry') $('gyro').hidden = false; setTimeout(paintGyro, 400); });
}
$('go').onclick = enter;
let tickN = 0, avg = 1 / 60, near = null, stay = 0, glow = 1; renderer.shadowMap.autoUpdate = false;
const QUIET = { open: 0, bright: 0, talking: false }, clock = new THREE.Clock(), viewer = new THREE.Vector3();
function frame(){
  const dt = Math.min(clock.getDelta(), .2), t = clock.elapsedTime, xr = renderer.xr.isPresenting;
  if (xr && centre && !--centre) recentre();
  if (!xr){
    if (turn){ const k = 1 - Math.exp(-dt * 4); yaw += (turn.y - yaw) * k; pitch += (turn.p - pitch) * k; if (Math.abs(turn.y - yaw) + Math.abs(turn.p - pitch) < .003) turn = null; }
    else if (!drag && Math.abs(vy) > 1e-4){ yaw += vy; vy *= Math.exp(-dt * 6); }
    const fv = zoomed ? zoomFov : baseFov; if (Math.abs(fv - camera.fov) > .02){ camera.fov += (fv - camera.fov) * (1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
    gyro.step(dt); camera.rotation.set(clamp(pitch + gyro.pitch, -1.2, 1.2), yaw + gyro.yaw, 0);
  }
  veil.material.opacity += (veilTo - veil.material.opacity) * (1 - Math.exp(-dt * 4.5)); veil.visible = veil.material.opacity > .004;
  camera.getWorldPosition(viewer);                      // كاميرا المشهد لا كاميرا النظارة الداخلية: هذه تعرف دوران القاعة حول الزائر
  // من أمام الزائر الآن؟ عليه تقع الإضاءة، وإذا ثبت النظر عليه بدأ الكلام
  let Y = yaw + gyro.yaw; if (xr){ D.set(0, 0, -1).transformDirection(camera.matrixWorld); Y = Math.atan2(-D.x, -D.z); }
  const off = s => Math.abs(wrapPi(Y - s.yaw)), n = stations.reduce((a, b) => off(b) < off(a) - (a === near ? .03 : 0) ? b : a, near || stations[0]), gap = off(n);
  const glowTo = (1 - .75 * THREE.MathUtils.smoothstep(gap, Math.min(.62, STEP * .465), Math.min(.78, STEP * .54))) * (hover?.poet === n ? 1.3 : 1);   // يزداد ضوؤه إذا مرّ المؤشر عليه
  let fresh = false; if (n !== near){ near = n; lampPivot.rotation.y = n.yaw; glow = .25; fresh = true; } for (const s of stations) slide(s, dt); lamps.position.z = n.body.position.z - FZ; paintHint(); glow += (glowTo - glow) * (1 - Math.exp(-dt * 7)); for (const l of lamps.children) if (l.isLight) l.intensity = l.userData.power * glow;
  if (zoomed && !turn && !xr && Math.abs(wrapPi(Y - zoomed.st.yaw - Math.atan2(-zoomed.mesh.position.x, -zoomed.mesh.position.z))) > .5){ zoomed = null; markWin(); }   // التفت بعيدًا عن اللوحة المقرّبة
  if (entered && !busy && !zoomed && !turn && n.i !== room && n.figure && gap < .5){ stay += dt; if (stay > .4) select(n.i); } else stay = 0;
  for (const s of stations) s.call.visible = xr && !s.near && s.w === 0 && !!s.figure;
  if (!xr) $('note').style.opacity = off(cur()) < .3 && !zoomed ? 1 : 0;
  const side = xr ? 1.5 : Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) + .25; follow();
  for (const s of stations) if (s.figure){ s.figure.root.visible = off(s) < side || s.warm > 0; if (s.warm) s.warm--; if (s.figure.root.visible) s.figure.update(t, dt, s === cur() ? sample() : QUIET, viewer, reduced); }
  if (xr) for (const s of stations) if (s.figure) thin(s, s.w === 0);
  if (entered && !busy) gazeStep(dt, xr);
  allWins.forEach(w => { w.update(dt, t, w.st.p); if (!xr){ const m = w.mesh, to = zoomed === w ? Math.atan2(-m.position.x, -m.position.z) : w.rot0; m.rotation.y += (to - m.rotation.y) * (1 - Math.exp(-dt * 4)); } });
  const moving = stations.some(s => s.w > 0 && s.w < 1); if (entered && !busy) drawPanels(moving);
  // الظل يُرسم كل ثلاثة إطارات تخفيفًا على الجوال والنظارة، لكن موضعه يتبع الشاعر في كل إطار وإلا ظهرت عليه خطوط سوداء وهو يتحرك
  tickN++; const redraw = fresh || n.warm > 0 || tickN % (xr && slow ? 6 : xr || light || slow ? 3 : 1) === 0; renderer.shadowMap.needsUpdate = redraw; if (!redraw){ lampPivot.updateMatrixWorld(true); caster.shadow.updateMatrices(caster); }
  if (entered && !xr && !slow){ if (dt < .12) avg += (dt - avg) * .03; if (tickN > 90 && avg > 1 / 45 && !moving){ if (ratio > 1){ ratio = Math.max(1, ratio - .25); renderer.setPixelRatio(ratio); } else { slow = true; court?.lite(); stations.forEach(s => s.figure?.lite?.()); } tickN = 0; avg = 1 / 60; } }   // جهاز بطيء: تخف الدقة درجة درجة، لا دفعة واحدة
  if (xr && !slow && dt < .12){ avg += (dt - avg) * .02; if (tickN > 300 && avg > 1 / 55){ slow = true; court?.lite(); } }      // نظارة أضعف: تُخفى الأشياء الدقيقة فقط
  court?.update(dt, stations, glow, n, Y);
  renderer.render(scene, camera);
}
(async () => {
  try {
    await Promise.race([Promise.all(['700 60px "Reem Kufi"', '600 60px "Reem Kufi"', '400 40px Amiri', '700 100px Amiri'].map(f => document.fonts.load(f, 'ضاد'))), pause(4000)]);
    for (const s of stations){ s.note = label('صورة تخيلية', .62, '400 84px Amiri', '#e8cf9b', 512, 128); s.note.position.set(0, .5, .62); s.note.visible = false; s.body.add(s.note); s.call = label('انظر إليّ لأقترب منك', 1.7, '700 84px Amiri', '#ffe3a0', 900, 140); s.call.position.set(0, 1.95, 0); s.call.visible = false; s.body.add(s.call); }
    sub3d = label('', 1.7, '400 58px Amiri', '#fff3d6', 1300, 260); sub3d.position.set(0, .82, -1.62); sub3d.lookAt(0, 1.5, 0); sub3d.visible = false; sub3d.renderOrder = 5;
    room = Math.max(0, POETS.findIndex(p => '#' + p.key === location.hash)); yaw = cur().yaw; cur().g.add(sub3d, pill); layout(); paintDoors(); paintSides(); paintPlay(); setAudio(cur()); const ground = createPlace({ scene, renderer, light, sharp: headset, reduced }).then(p => { court = p; p.root.visible = true; }).catch(e => console.warn('place', e)); await loadStation(cur(), k => { $('go').textContent = `جارٍ تجهيز القاعة… ${Math.round(k * 100).toLocaleString('ar-EG')}٪`; });
    await ground; await renderer.compileAsync(scene, camera); cur().wins.forEach(w => { w.draw(w.st.p); paint(w, false); });
    // بقية الشعراء ولوحاتهم تُجهَّز قبل الدخول كي لا تتوقف الصورة والزائر في القاعة. وإن كان الإنترنت بطيئًا فُتح الباب بعد ١٠ ثوانٍ وأُكمل الباقي في الخلفية
    let k = 1; const say = () => { if ($('go').disabled) $('go').textContent = `يتجهز الشعراء… ${k.toLocaleString('ar-EG')} من ${stations.length.toLocaleString('ar-EG')}`; }; say();
    const rest = (async () => {
      for (const s of stations) if (!s.figure){ await loadStation(s).catch(e => console.warn('figure', e)); k++; say(); }
      for (const open of [false, true]) for (const w of allWins){ if (entered) return; if (open) for (let i = 0; i < 30 && !w.st.pics; i++) await pause(100); if (w.stale(open)) paint(w, open); await pause(0); }
    })().catch(e => console.warn('rest', e));
    await Promise.race([rest, pause(10000)]); looping = true; renderer.setAnimationLoop(frame);
    for (const b of [$('go'), $('go-vr')]) if (b) b.disabled = false; $('go').textContent = 'ادخل القاعة'; $('go').focus({ preventScroll: true });
  } catch (e){ console.error(e); $('go').hidden = true; $('err').hidden = false; $('err').textContent = 'تعذّر تجهيز القاعة. تأكد من اتصالك بالإنترنت ثم أعد تحميل الصفحة.'; }
})();
if (location.hostname === 'localhost') window.hall = { stations, get place(){ return court; }, audio, scene, camera, renderer, get wins(){ return cur().wins; }, get room(){ return room; }, get figure(){ return cur().figure; }, look: (y, p) => { yaw = y; pitch = p; turn = null; } };
