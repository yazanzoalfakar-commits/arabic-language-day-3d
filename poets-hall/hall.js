// قاعة الشعراء: المشهد والنوافذ والصوت والواقع الافتراضي
import * as THREE from 'three';
import { POETS } from './poets.js';
import { Win, loadImages, ACT, GOLD, PALE, wrap, put, arch } from './panels.js';
import { createGyro } from './gyro.js';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => 1 - Math.pow(1 - t, 3);
const many = POETS.length > 1;
const canvas = $('scene');

/* ───── المشهد: سواد تام ولا يظهر إلا الشاعر والنوافذ ───── */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0x000000, 1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, .05, 40);
const EYE = 1.42, FZ = -1.9;                           // ارتفاع نظر الزائر وبُعد الشاعر
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
camera.position.y = EYE; camera.rotation.order = 'YXZ';

function spot(color, power, pos, at, angle, shadow){
  const l = new THREE.SpotLight(color, power, 0, angle, .85, 2); l.position.set(...pos); l.target.position.set(...at); scene.add(l, l.target);
  if (shadow){ l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = .6; l.shadow.camera.far = 6; l.shadow.bias = -.0006; l.shadow.normalBias = .006; l.shadow.radius = 4; }
}
spot('#ffe0b6', 40, [1.5, 2.75, FZ + 2.3], [0, 1.35, FZ], .5, true);
spot('#ffb863', 30, [-1.9, 2.5, FZ - 1.3], [0, 1.4, FZ], .55);
spot('#ffab55', 17, [1.8, 2.1, FZ - 1.5], [0, 1.3, FZ], .55);
spot('#ffdcb4', 5, [-1.3, 1.3, FZ + 2.2], [0, 1.4, FZ], .55);
scene.add(new THREE.HemisphereLight('#ffdcae', '#2a1604', .1));

let panelsOn = true;
const wins = [0, 1, 2].map(i => { const w = new Win(i, { many, reduced, playing: () => playing, shown: () => panelsOn }); scene.add(w.mesh); return w; });
function label(text, w, font, color, W = 1024, H = 128){
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
  m.userData.set = s => { g.clearRect(0, 0, W, H); if (s){ g.font = font; const L = wrap(g, s, W - 60), px = parseInt(font.match(/(\d+)px/)[1]) * 1.5; L.forEach((l, i) => { g.shadowColor = '#000'; g.shadowBlur = 14; put(g, l, W / 2, H / 2 + px * .24 + (i - (L.length - 1) / 2) * px, font, color); }); } t.needsUpdate = true; };
  m.userData.set(text); scene.add(m); return m;
}
let note, sub3d;
const pill = label('إظهار اللوحات', .62, '600 74px "Reem Kufi"', '#fbeecb', 640, 150); pill.position.set(.95, .95, -1.7); pill.lookAt(0, 1.4, 0); pill.visible = false;

/* ───── الباب المضيء ───── */
function makeDoor(side){
  const c = document.createElement('canvas'); c.width = 700; c.height = 1200; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false })); scene.add(m);
  m.position.set(side * 2.75, 1.25, -.35); m.lookAt(0, 1.25, 0);
  m.userData.paint = (title, name, hot) => {
    g.clearRect(0, 0, 700, 1200); const f = g.createLinearGradient(0, 0, 0, 1200); f.addColorStop(0, '#2a1b07'); f.addColorStop(1, hot ? '#b8832f' : '#7a5418');
    g.save(); g.shadowColor = 'rgba(240,180,80,.9)'; g.shadowBlur = 40; arch(g, 50, 50, 600, 1110, 300); g.fillStyle = f; g.fill(); g.restore(); g.strokeStyle = GOLD; g.lineWidth = 9; g.stroke();
    g.strokeStyle = PALE; g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; const s = -side, y = 520; g.beginPath(); g.moveTo(350 + s * 120, y); g.lineTo(350 - s * 120, y); g.moveTo(350 - s * 40, y - 85); g.lineTo(350 - s * 125, y); g.lineTo(350 - s * 40, y + 85); g.stroke();
    put(g, title, 350, 760, '600 62px "Reem Kufi"', PALE); put(g, name, 350, 860, '700 76px "Reem Kufi"', '#ffdf95'); tex.needsUpdate = true;
  };
  m.userData.door = side; return m;
}
const doorNext = makeDoor(-1), doorPrev = many ? makeDoor(1) : null, doors = [doorNext, doorPrev].filter(Boolean);
function paintDoors(){
  const at = i => POETS[(i + POETS.length) % POETS.length].short, h = hover?.door;
  if (many){ doorNext.userData.paint('الغرفة التالية', at(room + 1), h === -1); doorPrev.userData.paint('الغرفة السابقة', at(room - 1), h === 1); }
  else doorNext.userData.paint('العودة إلى', 'المتحف', h === -1);
}

/* ───── ترتيب النوافذ حسب الشاشة ───── */
const light = matchMedia('(pointer: coarse)').matches; let portrait = false, slow = false, baseFov = 56, zoomFov = 56, zoomed = null;
function layout(){
  if (renderer.xr.isPresenting) return;
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H); camera.aspect = W / H; portrait = W / H < .95;
  baseFov = portrait ? 66 : 56; zoomed = null; camera.fov = baseFov; camera.clearViewOffset(); camera.setViewOffset(W, H, 0, H * (portrait ? .07 : .045), W, H); camera.updateProjectionMatrix(); place(false);
}
function place(xr){
  const small = portrait && !xr, t = Math.tan(THREE.MathUtils.degToRad(baseFov / 2)), half = t * camera.aspect;
  wins.forEach(w => w.shape(small ? 'tall' : 'wide'));
  const set = (w, x, y, z, s, turnIn) => { w.base = s; w.mesh.position.set(x, y, z); w.mesh.rotation.set(0, 0, 0); if (turnIn) w.mesh.lookAt(0, y, 0); w.rot0 = w.mesh.rotation.y; };
  if (xr){ set(wins[0], 1.75, 1.42, -2.1, 1, true); set(wins[1], -1.75, 1.42, -2.1, 1, true); set(wins[2], 0, 2.62, -2.7, 1, false); return; }
  if (small){ const s = Math.min(1, half * 2.75 * 2 * .95 / wins[2].w); set(wins[0], 1.95, 1.4, -1.5, 1, true); set(wins[1], -1.95, 1.4, -1.5, 1, true); set(wins[2], 0, 2.18, -2.75, s, false); return; }
  // جدار واحد خلف الشاعر: لوحة الشعر فوق، واللوحتان على الجانبين
  const Z = 2.6, top = EYE - 2 * t * Z * .045 + t * Z, W = half * Z, sv = Math.min(1, W * 2 * .72 / wins[2].w), hv = wins[2].h * sv, ss = Math.min(1, (W - .47) * .98 / wins[0].w);
  const y = top - .03 - hv - .02 - wins[0].h * ss / 2, x = Math.min(W * .99 - wins[0].w * ss / 2, 1.75);
  set(wins[2], 0, top - .03 - hv / 2, -Z, sv, false); set(wins[0], x, y, -Z, ss, false); set(wins[1], -x, y, -Z, ss, false);
}addEventListener('resize', layout);

/* ───── الصوت وتحليله لتحريك الفم ───── */
const audio = new Audio(); audio.preload = 'auto';
let playing = false, env = null, capI = -1, opened = 0, room = 0, figure = null, hover = null, busy = false, entered = false;
async function analyse(url){                            // مرة واحدة: قوة الصوت وحدّته كل ١/٥٠ ثانية
  const raw = await (await fetch(url)).arrayBuffer(), rate = 16000, b = await new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, rate, rate).decodeAudioData(raw);
  const d = b.getChannelData(0), h = b.sampleRate / 50 | 0, n = d.length / h | 0, open = new Float32Array(n), bright = new Float32Array(n); let top = 0;
  for (let i = 0; i < n; i++){ let s = 0, z = 0; for (let j = i * h + 1; j < (i + 1) * h; j++){ s += d[j] * d[j]; if (d[j] * d[j - 1] < 0) z++; } open[i] = Math.sqrt(s / h); bright[i] = clamp((z / h - .05) / .22); }
  const sorted = [...open].sort((a, b) => a - b); top = sorted[Math.floor(n * .95)] || 1;
  for (let i = 0; i < n; i++) open[i] = Math.pow(clamp((open[i] / top - .06) / .94), .75) * (1 - bright[i] * .55);
  return { open, bright };
}
function sample(){ const t = audio.currentTime * 50 + 2, i = t | 0, f = t - i, L = a => (a[i] || 0) * (1 - f) + (a[i + 1] || 0) * f; return playing && env ? { open: L(env.open), bright: L(env.bright), talking: true } : { open: 0, bright: 0, talking: false }; }
const ICON = { play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' };
function paintPlay(){ $('play').innerHTML = playing ? ICON.stop + ACT.stop : ICON.play + ACT.play; wins.forEach(w => w.dirty = true); }
function play(){ if (audio.ended){ audio.currentTime = 0; opened = 0; } audio.play().catch(() => { playing = false; paintPlay(); }); }
audio.onplaying = () => { playing = true; paintPlay(); }; audio.onpause = audio.onended = () => { playing = false; paintPlay(); };
function follow(p){                                     // الترجمة وفتح النوافذ مع الكلام
  const t = audio.currentTime; let i = -1; if (t > 0 || playing) for (let k = 0; k < p.captions.length; k++) if (t >= p.captions[k][0]) i = k;
  if (i !== capI){ capI = i; const s = i < 0 ? '' : p.captions[i][1]; $('cap').textContent = s; sub3d.userData.set(s); }
  if (playing) while (opened < 3 && t >= p.opens[opened]) wins[opened++].setOpen(true);
}

/* ───── الغرف والانتقال ───── */
const veil = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); veil.renderOrder = 99; veil.frustumCulled = false; camera.add(veil);
let veilTo = 1; const models = new Map();
const pause = ms => new Promise(r => setTimeout(r, ms));
async function loadRoom(i, progress){
  const p = POETS[i]; loadImages(p, () => wins.forEach(w => w.dirty = true)).catch(e => console.warn('images', e)); if (!models.has(p.key)){ const build = await p.model(); const f = await build(progress); f.root.position.z = FZ; models.set(p.key, f); }
  if (figure) scene.remove(figure.root); figure = models.get(p.key); scene.add(figure.root); room = i; if (light || slow || renderer.xr.isPresenting) figure.lite?.();
  audio.pause(); audio.src = p.audio; capI = -2; opened = 0; env = null; wins.forEach(w => { w.setOpen(false); w.k = 0; w.dirty = true; }); paintDoors(); paintPlay();
  analyse(p.audio).then(e => { if (room === i) env = e; }).catch(e => console.warn('audio', e));
}
async function go(dir){
  if (busy) return; busy = true; audio.pause(); veilTo = 1; await pause(900);
  if (!many){ await renderer.xr.getSession()?.end().catch(() => {}); location.href = '../#poets'; return; }
  await loadRoom((room + dir + POETS.length) % POETS.length); yaw = pitch = 0; gyro.zero(); veilTo = 0; await pause(700); busy = false; play();
}
function act(a, w){ if (a === 'open') w.setOpen(true); else if (a === 'zoom') zoomed === w ? unzoom() : focusWin(w); else if (a === 'hide') showPanels(false); else if (a === 'show') showPanels(true); else if (a === 'play') play(); else if (a === 'stop') audio.pause(); else if (a === 'next') go(1); else if (a === 'prev') go(-1); }

/* ───── النظر بالسحب والضغط ───── */
let yaw = 0, pitch = 0, vy = 0, turn = null, drag = null;
// حركة الجهاز تُضاف إلى السحب. settle تثبّت الاتجاه الحالي وتبدأ القياس منه
const gyro = createGyro(() => { $('gyro').hidden = false; });
function settle(){ yaw += gyro.yaw; pitch += gyro.pitch; gyro.zero(); }
function paintGyro(){ $('gyro').setAttribute('aria-pressed', gyro.on && gyro.ready); }
$('gyro').onclick = async () => { if (!gyro.ready){ const r = await gyro.start(); if (r === 'denied') $('gyro').hidden = true; setTimeout(paintGyro, 400); return; } settle(); gyro.toggle(!gyro.on); if (!gyro.on) turn = { y: 0, p: 0 }; paintGyro(); };
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), O = new THREE.Vector3(), D = new THREE.Vector3(), mat = new THREE.Matrix4();
function target(){
  const h = ray.intersectObjects([...(panelsOn ? wins.map(w => w.mesh) : []), ...doors, ...(pill.visible ? [pill] : [])], false)[0]; if (!h) return null;
  if (h.object === pill) return { act: 'show', id: 'show', dist: h.distance };
  if (h.object.userData.door) return { door: h.object.userData.door, id: 'd' + h.object.userData.door, dist: h.distance };
  const w = h.object.userData.win, a = w.hit(h.uv); if (a === 'zoom' && renderer.xr.isPresenting) return null; return a ? { win: w, act: a, id: w.i + a, dist: h.distance } : null;
}
function fire(t){ if (!t || busy) return; if (t.door) go(t.door === -1 ? 1 : -1); else act(t.act, t.win); }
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
const lift = e => { if (drag && !drag.moved && e.type === 'pointerup'){ const t = aim(e); t ? fire(t) : zoomed && unzoom(); } drag = null; canvas.classList.remove('drag'); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
addEventListener('keydown', e => {
  if (!entered) return; const k = { ArrowRight: [-.12, 0], ArrowLeft: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key];
  if (k){ yaw += k[0]; pitch = clamp(pitch + k[1], -.7, .7); turn = null; e.preventDefault(); } else if (e.key === ' ' && e.target === canvas){ playing ? audio.pause() : play(); e.preventDefault(); }
});
// تقريب لوحة حتى تملأ الشاشة، ثم الرجوع
function markWin(){ document.querySelectorAll('[data-win]').forEach(b => b.setAttribute('aria-pressed', zoomed === wins[+b.dataset.win])); }
function focusWin(w){
  settle(); w.setOpen(true); zoomed = w; markWin(); const p = w.mesh.position, y = p.y - EYE, r = Math.hypot(p.x, p.z), D = Math.hypot(r, y), fh = portrait ? .7 : .72, s = w.base;
  const fov = 2 * Math.atan(Math.max(w.h * s / (2 * D * fh), w.w * s / (2 * D * .95 * camera.aspect))); zoomFov = THREE.MathUtils.radToDeg(fov);
  turn = { y: Math.atan2(-p.x, -p.z), p: Math.atan2(y, r) - ((1 - fh) / 2 - (portrait ? .13 : .045)) * fov };
}
function unzoom(){ settle(); zoomed = null; markWin(); turn = { y: 0, p: 0 }; }
function showPanels(v){ panelsOn = v; if (!v && zoomed) unzoom(); $('hide').textContent = v ? 'إخفاء اللوحات' : 'إظهار اللوحات'; $('hide').setAttribute('aria-pressed', !v); pill.visible = !v && renderer.xr.isPresenting; setHover(null); }
document.querySelectorAll('[data-win]').forEach(b => b.onclick = () => { const w = wins[+b.dataset.win]; if (!panelsOn) showPanels(true); zoomed === w ? unzoom() : focusWin(w); });
$('hide').onclick = () => showPanels(!panelsOn);
addEventListener('keydown', e => { if (e.key === 'Escape' && zoomed) unzoom(); });$('play').onclick = () => playing ? audio.pause() : play(); $('next').onclick = () => go(1); $('prev').onclick = () => go(-1); $('next').hidden = $('prev').hidden = !many;

/* ───── نظارة الواقع الافتراضي ───── */
const reticle = new THREE.Mesh(new THREE.RingGeometry(.011, .017, 32), new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, depthTest: false, toneMapped: false })); reticle.renderOrder = 90; reticle.visible = false; scene.add(reticle);
const hands = [0, 1].map(i => {
  const c = renderer.xr.getController(i), l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]), new THREE.LineBasicMaterial({ color: '#e2b65c', transparent: true, opacity: .5 })); l.visible = false; c.add(l);
  c.addEventListener('connected', e => { l.visible = e.data.targetRayMode === 'tracked-pointer'; }); c.addEventListener('disconnected', () => { l.visible = false; });
  c.addEventListener('select', () => { mat.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(mat); fire(target()); gazed = hover?.id; });
  rig.add(c); return c;
});
let gaze = 0, gazed = null;                             // نظرة ثابتة تفتح النافذة أو تضغط الزر
function gazeStep(dt, xr){
  const cam = xr ? renderer.xr.getCamera() : camera; O.setFromMatrixPosition(cam.matrixWorld); D.set(0, 0, -1).transformDirection(cam.matrixWorld); ray.ray.origin.copy(O); ray.ray.direction.copy(D);
  let t = target(); if (!xr && t && t.act !== 'open') t = null;   // خارج النظارة: النظر يفتح النوافذ فقط
  if (xr){ setHover(t); reticle.visible = true; const r = t ? t.dist - .03 : 1.8; reticle.position.copy(O).addScaledVector(D, r); reticle.lookAt(O); reticle.scale.setScalar(r * (t ? 1.4 : 1)); }
  if (!t){ if (gaze) wins.forEach(w => { if (w.dwell){ w.dwell = 0; w.dirty = true; } }); gaze = 0; gazed = null; return; }
  if (gazed === t.id) return; if (gazeStep.id !== t.id){ gazeStep.id = t.id; gaze = 0; }
  gaze += dt / (t.act === 'open' ? 1.1 : 1.8); if (t.win){ t.win.dwell = clamp(gaze); t.win.dirty = true; } if (gaze >= 1){ gazed = t.id; gaze = 0; if (t.win){ t.win.dwell = 0; } fire(t); }
}
async function startVR(){
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    s.addEventListener('end', () => { reticle.visible = sub3d.visible = note.visible = pill.visible = false; camera.position.set(0, EYE, 0); setHover(null); setTimeout(layout, 50); });
    await renderer.xr.setSession(s); place(true); figure?.lite?.(); sub3d.visible = note.visible = true; pill.visible = !panelsOn; if (!entered) enter(); else play();
  } catch (e){ console.warn('xr', e); }
}
navigator.xr?.isSessionSupported?.('immersive-vr').then(ok => { $('vr').hidden = !ok; if (ok){ const b = $('go').cloneNode(); b.id = 'go-vr'; b.className = 'btn'; b.textContent = 'ادخل بالنظارة'; b.disabled = $('go').disabled; b.onclick = startVR; $('go').after(b); } }).catch(() => {});
$('vr').onclick = startVR;

/* ───── الإقلاع ───── */
for (const i of POETS.flatMap(p => p.panels).flatMap(s => s.images)){          // قائمة مصادر الصور ورخصها
  const li = document.createElement('li'), a = document.createElement('a'); a.href = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(i.file.replaceAll(' ', '_')); a.target = '_blank'; a.rel = 'noopener'; a.textContent = i.caption; li.append(a, ` (${i.credit}، ${i.license})`); document.querySelector('#src ul').append(li);
}
function enter(){ entered = true; document.body.classList.remove('intro'); veilTo = 0; canvas.focus({ preventScroll: true }); play();
  if (light) gyro.start().then(r => { if (r === 'retry') $('gyro').hidden = false; setTimeout(paintGyro, 400); });
}
$('go').onclick = enter;
let tickN = 0, avg = 1 / 60; renderer.shadowMap.autoUpdate = false;
const clock = new THREE.Clock(), viewer = new THREE.Vector3();
function frame(){
  const dt = Math.min(clock.getDelta(), .2), t = clock.elapsedTime, xr = renderer.xr.isPresenting, p = POETS[room];
  if (!xr){
    if (turn){ const k = 1 - Math.exp(-dt * 4); yaw += (turn.y - yaw) * k; pitch += (turn.p - pitch) * k; if (Math.abs(turn.y - yaw) + Math.abs(turn.p - pitch) < .003) turn = null; }
    else if (!drag && Math.abs(vy) > 1e-4){ yaw += vy; vy *= Math.exp(-dt * 6); }
    const fv = zoomed ? zoomFov : baseFov; if (Math.abs(fv - camera.fov) > .02){ camera.fov += (fv - camera.fov) * (1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
    gyro.step(dt); const Y = yaw + gyro.yaw; camera.rotation.set(clamp(pitch + gyro.pitch, -1.2, 1.2), Y, 0); $('note').style.opacity = Math.cos(Y) > .95 && !zoomed ? 1 : 0;
  }
  veil.material.opacity += (veilTo - veil.material.opacity) * (1 - Math.exp(-dt * 4.5)); veil.visible = veil.material.opacity > .004;
  (xr ? renderer.xr.getCamera() : camera).getWorldPosition(viewer);
  if (figure){ follow(p); figure.update(t, dt, sample(), viewer, reduced); }
  if (entered && !busy) gazeStep(dt, xr);
  wins.forEach(w => { w.update(dt, t, p); if (!xr){ const m = w.mesh, to = zoomed === w ? Math.atan2(-m.position.x, -m.position.z) : w.rot0; m.rotation.y += (to - m.rotation.y) * (1 - Math.exp(-dt * 4)); } });
  renderer.shadowMap.needsUpdate = tickN++ % (xr || light || slow ? 3 : 1) === 0;   // تخفيف الحمل على النظارة والجوال
  if (entered && !xr && !slow){ avg += (dt - avg) * .02; if (tickN > 150 && avg > 1 / 38){ slow = true; figure.lite?.(); renderer.setPixelRatio(1); layout(); } }   // جهاز بطيء: دقة أخف
  renderer.render(scene, camera);
}
(async () => {
  try {
    await Promise.race([Promise.all(['700 60px "Reem Kufi"', '600 60px "Reem Kufi"', '400 40px Amiri', '700 100px Amiri'].map(f => document.fonts.load(f, 'ضاد'))), pause(4000)]);
    note = label('صورة تخيلية', .62, '400 84px Amiri', '#e8cf9b', 512, 128); note.position.set(0, .5, FZ + .62); note.visible = false;
    sub3d = label('', 1.7, '400 58px Amiri', '#fff3d6', 1300, 260); sub3d.position.set(0, .82, -1.62); sub3d.lookAt(0, 1.5, 0); sub3d.visible = false; sub3d.renderOrder = 5;
    layout(); await loadRoom(0, k => { $('go').textContent = `جارٍ تجهيز القاعة… ${Math.round(k * 100).toLocaleString('ar-EG')}٪`; });
    renderer.compile(scene, camera); renderer.setAnimationLoop(frame);
    for (const b of [$('go'), $('go-vr')]) if (b) b.disabled = false; $('go').textContent = 'ادخل القاعة'; $('go').focus({ preventScroll: true });
  } catch (e){ console.error(e); $('go').hidden = true; $('err').hidden = false; $('err').textContent = 'تعذّر تجهيز القاعة. تأكد من اتصالك بالإنترنت ثم أعد تحميل الصفحة.'; }
})();
if (location.hostname === 'localhost') window.hall = { wins, audio, scene, camera, get figure(){ return figure; }, look: (y, p) => { yaw = y; pitch = p; turn = null; } };
