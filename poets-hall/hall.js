// قاعة الشعراء: المشهد والنوافذ والصوت والواقع الافتراضي
import * as THREE from 'three';
import { POETS } from './poets.js';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => 1 - Math.pow(1 - t, 3);
const GOLD = '#e2b65c', PALE = '#fbeecb', many = POETS.length > 1;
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
spot('#ffd398', 46, [1.5, 2.75, FZ + 2.3], [0, 1.35, FZ], .5, true);
spot('#ffb45a', 34, [-1.9, 2.5, FZ - 1.3], [0, 1.4, FZ], .55);
spot('#ffa040', 22, [1.8, 2.1, FZ - 1.5], [0, 1.3, FZ], .55);
spot('#ffcf9a', 3.2, [-1.3, 1.3, FZ + 2.2], [0, 1.4, FZ], .55);
scene.add(new THREE.HemisphereLight('#ffdcae', '#2a1604', .1));

/* ───── رسم النوافذ على لوحات ───── */
const ACT = { play: 'تشغيل الصوت', stop: 'إيقاف الصوت', prev: 'السابقة', next: 'التالية' };
function wrap(g, text, max){ const out = []; let l = ''; for (const w of text.split(' ')){ const n = l ? l + ' ' + w : w; if (g.measureText(n).width > max && l){ out.push(l); l = w; } else l = n; } out.push(l); return out; }
function arch(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.bezierCurveTo(x, y + r * .42, x + w * .33, y + r * .3, x + w / 2, y); g.bezierCurveTo(x + w * .67, y + r * .3, x + w, y + r * .42, x + w, y + r); g.lineTo(x + w, y + h); g.closePath(); }
function plate(g, W, H, isArch, on){
  const shape = (i, r) => isArch ? arch(g, i, i, W - i * 2, H - i * 2, r) : (g.beginPath(), g.roundRect(i, i, W - i * 2, H - i * 2, 34));
  const f = g.createRadialGradient(W / 2, H * .45, 20, W / 2, H * .5, Math.max(W, H) * .7); f.addColorStop(0, on ? '#3a270c' : '#4d3410'); f.addColorStop(1, '#0d0802');
  g.save(); g.shadowColor = 'rgba(226,170,70,.75)'; g.shadowBlur = 30; shape(34, 250); g.fillStyle = f; g.fill(); g.restore();
  g.strokeStyle = GOLD; g.lineWidth = 7; g.stroke(); g.lineWidth = 2; g.globalAlpha = .7; shape(52, 240); g.stroke(); g.globalAlpha = 1;
}
function lattice(g, W, H){                              // مشربية النافذة المغلقة
  g.save(); arch(g, 52, 52, W - 104, H - 104, 240); g.clip(); g.strokeStyle = 'rgba(226,182,92,.34)'; g.lineWidth = 4;
  const s = 116; for (let y = 0; y < H + s; y += s) for (let x = W / 2 % s - s; x < W + s; x += s){ g.beginPath(); for (let i = 0; i <= 16; i++){ const a = i * Math.PI / 8, r = i % 2 ? 34 : 58; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  g.restore();
}
function put(g, text, x, y, font, color, align = 'center'){ g.font = font; g.fillStyle = color; g.textAlign = align; g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.fillText(text, x, y); }

const WIN = [
  { title: 'الاسم والعصر', W: 900, H: many ? 1180 : 1080, w: 1.02, draw(g, p, W){
    put(g, p.name.split(' ').slice(0, 2).join(' '), W / 2, 350, '700 84px "Reem Kufi"', GOLD); put(g, p.name.split(' ').slice(2).join(' '), W / 2, 455, '700 96px "Reem Kufi"', GOLD);
    put(g, p.full, W / 2, 540, '400 54px Amiri', PALE); g.fillStyle = GOLD; g.fillRect(W / 2 - 110, 575, 220, 3);
    put(g, p.era, W / 2, 660, '600 58px "Reem Kufi"', PALE); put(g, p.dates + '  ·  ' + p.datesM, W / 2, 735, '400 46px Amiri', PALE); put(g, p.place, W / 2, 805, '400 46px Amiri', PALE); } },
  { title: 'نبذة عنه', W: 900, H: many ? 1180 : 1080, w: 1.02, draw(g, p, W){
    put(g, p.short, W / 2, 285, '700 72px "Reem Kufi"', GOLD); g.font = '400 57px Amiri'; wrap(g, p.bio, W - 190).forEach((l, i) => put(g, l, W / 2, 378 + i * 80, '400 57px Amiri', PALE)); } },
  { title: 'من شعره', W: 1500, H: 640, w: 2.35, flat: true, draw(g, p, W, H, rev){
    const f = '700 104px Amiri', M = 100;
    p.verse.forEach((l, i) => { const y = 178 + i * 158, r = clamp(rev * p.verse.length - i); if (r <= 0) return; g.font = f; const w = Math.min(W - M * 2, g.measureText(l).width + 40), x1 = W / 2 + w / 2;
      g.save(); g.beginPath(); g.rect(x1 - w * r, y - 140, w * r, 220); g.clip(); put(g, l, W / 2, y, f, '#ffdf95'); g.restore();
      if (r < 1){ const q = g.createRadialGradient(x1 - w * r, y - 34, 0, x1 - w * r, y - 34, 70); q.addColorStop(0, 'rgba(255,225,150,.75)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(x1 - w * r - 70, y - 104, 140, 140); } });
    put(g, p.verseNote, W / 2, 446, '400 40px Amiri', '#d9bd85'); } },
];
class Win {
  constructor(i){
    Object.assign(this, { i, def: WIN[i], open: false, k: 0, rev: 0, hot: null, dirty: true, dwell: 0, shown: 0 });
    const d = this.def; this.c = document.createElement('canvas'); this.c.width = d.W; this.c.height = d.H; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.w * d.H / d.W), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, toneMapped: false, depthWrite: false }));
    this.mesh.userData.win = this; scene.add(this.mesh);
  }
  buttons(){                                            // أزرار داخل النافذة المفتوحة
    const a = [many && 'prev', 'play', 'stop', many && 'next'].filter(Boolean), { W, H, flat } = this.def;
    const cols = flat ? a.length : 2, bw = flat ? 260 : 330, bh = 80, gap = 20, x0 = W / 2 + (Math.min(cols, a.length) * (bw + gap) - gap) / 2, y0 = flat ? H - 144 : H - 78 - Math.ceil(a.length / cols) * (bh + 14);
    return a.map((act, i) => ({ act, x: x0 - (i % cols) * (bw + gap) - bw, y: y0 + Math.floor(i / cols) * (bh + 14), w: bw, h: bh }));
  }
  setOpen(v){ if (this.open === v) return; this.open = v; this.dirty = true; if (v) this.rev = reduced ? 1 : 0; document.querySelector(`[data-win="${this.i}"]`).setAttribute('aria-pressed', v); }
  hit(uv){ if (!this.open) return 'open'; const x = uv.x * this.def.W, y = (1 - uv.y) * this.def.H; return this.buttons().find(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)?.act || null; }
  draw(p){
    const { g, def: d } = this, { W, H } = d; g.clearRect(0, 0, W, H); plate(g, W, H, !d.flat, this.open);
    if (!this.open){
      if (!d.flat) lattice(g, W, H); const y = H / 2 + (d.flat ? 20 : 40);
      g.save(); g.shadowColor = '#000'; g.shadowBlur = 26; for (let i = 0; i < 3; i++) put(g, d.title, W / 2, y, '700 104px "Reem Kufi"', PALE); put(g, 'انظر إليّ أو اضغط لأُفتح', W / 2, y + 90, '400 48px Amiri', GOLD); g.restore();
      if (this.dwell > 0){ g.strokeStyle = PALE; g.lineWidth = 9; g.lineCap = 'round'; const w = 420 * this.dwell; g.beginPath(); g.moveTo(W / 2 + 210, y + 140); g.lineTo(W / 2 + 210 - w, y + 140); g.stroke(); }
    } else {
      d.draw(g, p, W, H, this.rev);
      for (const b of this.buttons()){
        const on = (b.act === 'play') === playing && (b.act === 'play' || b.act === 'stop'), h = this.hot === b.act;
        g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 40); g.fillStyle = h ? GOLD : on ? '#6b4a16' : '#1b1204'; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
        if (h && this.dwell > 0){ g.save(); g.clip(); g.fillStyle = '#fff0c4'; g.fillRect(b.x + b.w * (1 - this.dwell), b.y, b.w * this.dwell, b.h); g.restore(); }
        put(g, ACT[b.act], b.x + b.w / 2, b.y + 53, '600 40px "Reem Kufi"', h ? '#1d1304' : PALE);
      }
    }
    this.tex.needsUpdate = true; this.dirty = false;
  }
  update(dt, p){
    this.k += ((this.open ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 6)); this.mesh.scale.setScalar(this.base * (.74 + .26 * this.k)); this.mesh.material.opacity = .62 + .38 * this.k;
    if (this.open && this.i === 2 && this.rev < 1){ this.rev = Math.min(1, this.rev + dt / 6); this.dirty = true; }
    if (this.dirty) this.draw(p);
  }
}
const wins = [0, 1, 2].map(i => new Win(i));

function label(text, w, font, color, W = 1024, H = 128){
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
  m.userData.set = s => { g.clearRect(0, 0, W, H); if (s){ g.font = font; const L = wrap(g, s, W - 60), px = parseInt(font.match(/(\d+)px/)[1]) * 1.5; L.forEach((l, i) => { g.shadowColor = '#000'; g.shadowBlur = 14; put(g, l, W / 2, H / 2 + px * .24 + (i - (L.length - 1) / 2) * px, font, color); }); } t.needsUpdate = true; };
  m.userData.set(text); scene.add(m); return m;
}
let note, sub3d;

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
let portrait = false;
function layout(){
  if (renderer.xr.isPresenting) return;
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H); camera.aspect = W / H; portrait = W / H < .95;
  camera.fov = portrait ? 66 : 56; camera.clearViewOffset(); camera.setViewOffset(W, H, 0, H * (portrait ? .07 : .045), W, H); camera.updateProjectionMatrix(); place(false);
}
function place(xr){
  const small = portrait && !xr, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  const near = !xr && !small && half < .78;
  const set = (w, x, y, z, s) => { w.base = s; w.mesh.position.set(x, y, z); w.mesh.lookAt(0, xr ? 1.5 : EYE, 0); };
  const x = small ? 1.45 : xr ? 1.35 : Math.min(1.3, half * 2 * .665);
  set(wins[0], x, 1.42, small ? -1.5 : -2, small ? .82 : near ? .7 : xr ? 1 : .78); set(wins[1], -x, 1.42, small ? -1.5 : -2, small ? .82 : near ? .7 : xr ? 1 : .78);
  set(wins[2], 0, xr ? 2.32 : small ? 2.16 : 2.24, small ? -2.75 : -2.75, small ? Math.min(.78, half * 2.75 * 2 * .94 / 2.35) : near ? .7 : .8);
}
addEventListener('resize', layout);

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
  const p = POETS[i]; if (!models.has(p.key)){ const build = await p.model(); const f = await build(progress); f.root.position.z = FZ; models.set(p.key, f); }
  if (figure) scene.remove(figure.root); figure = models.get(p.key); scene.add(figure.root); room = i;
  audio.pause(); audio.src = p.audio; capI = -2; opened = 0; env = null; wins.forEach(w => { w.setOpen(false); w.k = 0; w.dirty = true; }); paintDoors(); paintPlay();
  analyse(p.audio).then(e => { if (room === i) env = e; }).catch(e => console.warn('audio', e));
}
async function go(dir){
  if (busy) return; busy = true; audio.pause(); veilTo = 1; await pause(900);
  if (!many){ await renderer.xr.getSession()?.end().catch(() => {}); location.href = '../#poets'; return; }
  await loadRoom((room + dir + POETS.length) % POETS.length); yaw = pitch = 0; veilTo = 0; await pause(700); busy = false; play();
}
function act(a, w){ if (a === 'open') w.setOpen(true); else if (a === 'play') play(); else if (a === 'stop') audio.pause(); else if (a === 'next') go(1); else if (a === 'prev') go(-1); }

/* ───── النظر بالسحب والضغط ───── */
let yaw = 0, pitch = 0, vy = 0, turn = null, drag = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), O = new THREE.Vector3(), D = new THREE.Vector3(), mat = new THREE.Matrix4();
function target(){
  const h = ray.intersectObjects([...wins.map(w => w.mesh), ...doors], false)[0]; if (!h) return null;
  if (h.object.userData.door) return { door: h.object.userData.door, id: 'd' + h.object.userData.door, dist: h.distance };
  const w = h.object.userData.win, a = w.hit(h.uv); return a ? { win: w, act: a, id: w.i + a, dist: h.distance } : null;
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
const lift = e => { if (drag && !drag.moved && e.type === 'pointerup') fire(aim(e)); drag = null; canvas.classList.remove('drag'); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
addEventListener('keydown', e => {
  if (!entered) return; const k = { ArrowRight: [-.12, 0], ArrowLeft: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key];
  if (k){ yaw += k[0]; pitch = clamp(pitch + k[1], -.7, .7); turn = null; e.preventDefault(); } else if (e.key === ' ' && e.target === canvas){ playing ? audio.pause() : play(); e.preventDefault(); }
});
function lookAtWin(w){ const p = w.mesh.position; turn = { y: Math.atan2(-p.x, -p.z) * (portrait || w.i === 2 ? 1 : .35), p: w.i === 2 ? .12 : 0 }; }
document.querySelectorAll('[data-win]').forEach(b => b.onclick = () => { const w = wins[+b.dataset.win]; w.setOpen(!w.open); if (w.open) lookAtWin(w); else turn = { y: 0, p: 0 }; });
$('play').onclick = () => playing ? audio.pause() : play(); $('next').onclick = () => go(1); $('prev').onclick = () => go(-1); $('next').hidden = $('prev').hidden = !many;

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
    s.addEventListener('end', () => { reticle.visible = sub3d.visible = note.visible = false; camera.position.set(0, EYE, 0); setHover(null); setTimeout(layout, 50); });
    await renderer.xr.setSession(s); place(true); sub3d.visible = note.visible = true; if (!entered) enter(); else play();
  } catch (e){ console.warn('xr', e); }
}
navigator.xr?.isSessionSupported?.('immersive-vr').then(ok => { $('vr').hidden = !ok; if (ok){ const b = $('go').cloneNode(); b.id = 'go-vr'; b.className = 'btn'; b.textContent = 'ادخل بالنظارة'; b.disabled = $('go').disabled; b.onclick = startVR; $('go').after(b); } }).catch(() => {});
$('vr').onclick = startVR;

/* ───── الإقلاع ───── */
function enter(){ entered = true; document.body.classList.remove('intro'); veilTo = 0; canvas.focus({ preventScroll: true }); play(); }
$('go').onclick = enter;
const light = matchMedia('(pointer: coarse)').matches; let tickN = 0, slow = false, avg = 1 / 60; renderer.shadowMap.autoUpdate = false;
const clock = new THREE.Clock(), viewer = new THREE.Vector3();
function frame(){
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, xr = renderer.xr.isPresenting, p = POETS[room];
  if (!xr){
    if (turn){ const k = 1 - Math.exp(-dt * 4); yaw += (turn.y - yaw) * k; pitch += (turn.p - pitch) * k; if (Math.abs(turn.y - yaw) < .003) turn = null; }
    else if (!drag && Math.abs(vy) > 1e-4){ yaw += vy; vy *= Math.exp(-dt * 6); }
    camera.rotation.set(pitch, yaw, 0); $('note').style.opacity = Math.cos(yaw) > .9 ? 1 : 0;
  }
  veil.material.opacity += (veilTo - veil.material.opacity) * (1 - Math.exp(-dt * 4.5)); veil.visible = veil.material.opacity > .004;
  (xr ? renderer.xr.getCamera() : camera).getWorldPosition(viewer);
  if (figure){ follow(p); figure.update(t, dt, sample(), viewer, reduced); }
  if (entered && !busy) gazeStep(dt, xr);
  wins.forEach((w, i) => { w.update(dt, p); if (!reduced) w.mesh.position.y += Math.cos(t * .8 + i * 2) * .00012; });
  renderer.shadowMap.needsUpdate = tickN++ % (xr || light || slow ? 3 : 1) === 0;   // تخفيف الحمل على النظارة والجوال
  if (entered && !xr && !slow){ avg += (dt - avg) * .02; if (tickN > 150 && avg > 1 / 38){ slow = true; renderer.setPixelRatio(1); layout(); } }   // جهاز بطيء: دقة أخف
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
