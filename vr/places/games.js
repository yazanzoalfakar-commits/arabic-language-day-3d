// مجلس الألعاب: أربع شاشات، على كل شاشة لعبة، يُختار الجواب بالإشارة أو باللمس. الأسئلة هي أسئلة الموقع نفسها في museum/pages.js
import * as THREE from 'three';
import { QUIZ, DAD, WORDS, DOTS } from '../../museum/pages.js?v=20261224-2';
import { baked, portal, glows, dust, small, wrap, TAU } from '../kit.js';
import { exitGate } from './hall.js';

const N = 8, STEP = TAU / N, R = 7.6, W = 1400, H = 920, ar = n => n.toLocaleString('ar-EG'), mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const right = (o, k) => ({ t: o, ok: k === 0 });
// كل لعبة: عنوانها، ولونها، وكيف تُبنى أسئلتها: { top, q: سطور السؤال, big, opts, why }
export const GAMES = [
  { key: 'quiz', bay: 0, title: 'اختبر معلوماتك', sub: 'عشرة أسئلة عن العربية وعلمائها وشعرائها', tint: '#2f63b8', rounds: () => mix(QUIZ).slice(0, 10).map(e => ({ q: [e.q], opts: mix(e.o.map(right)), why: e.why })) },
  { key: 'dad', bay: 2, title: 'ضاد أم ظاء؟', sub: 'اختر الحرف الناقص في كل بيت، من الجاهلية إلى اليوم', tint: '#b8432f', rounds: () => DAD.map(e => ({ top: `${e.era} · ${e.who}`, q: e.v.map(l => l.replace('_', '[؟]')), verse: true, opts: ['ض', 'ظ'].map(t => ({ t, ok: t === e.a })), huge: true, why: `${e.m}. ${e.f}` })) },
  { key: 'dots', bay: 4, title: 'قبل النقاط', sub: 'كلمة كُتبت بلا نقاط كما كانت قديمًا. فما هي؟', tint: '#1f7f6c', rounds: () => mix(DOTS).slice(0, 8).map(e => ({ q: [e.s.replace('{}', '(' + e.r + ')')], opts: mix(e.o.map(right)), why: e.n })) },
  { key: 'words', bay: 6, title: 'كلمات سافرت', sub: 'كلمات أجنبية أصلها عربي. اختر الأصل', tint: '#c98a1e', rounds: () => mix(WORDS).slice(0, 8).map(e => ({ big: e.w, top: `كلمة ${e.l}: ${e.g}`, q: [], opts: mix([{ t: e.a, ok: true }, ...mix(WORDS.filter(x => x !== e)).slice(0, 3).map(x => ({ t: x.a, ok: false }))]), why: `${e.a}: ${e.ar}. ${e.f}` })) }
];

/* ───── شاشة لعبة واحدة ───── */
function screen(G, api){
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.3), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.name = 'شاشة:' + G.key; let st = 'intro', L = [], i = 0, score = 0, pick = -1, B = [], hot = -1;
  const F = '"IBM Plex Sans Arabic"', put = (s, x, y, f, col, al = 'center') => { g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  // أكبر خط يتسع له النص في السطور المتاحة
  const block = (s, y, max, rows, font, col, gap = 1.45) => { let px = max, w; do { g.font = font.replace('PX', px + 'px'); w = s.flatMap(l => wrap(g, l, W - 170)); } while (w.length > rows && (px -= 2) > 24); w.forEach((l, k) => put(l, W / 2, y + k * px * gap, font.replace('PX', px + 'px'), col)); return y + w.length * px * gap; };
  const btn = (x, y, w, h, text, run, o = {}) => { const k = B.push({ x, y, w, h, run }) - 1; g.fillStyle = o.fill || (hot === k ? '#ffdca6' : '#eef1fa'); g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); let px = o.px || 54; do g.font = `600 ${px}px ${o.font || F}`; while (g.measureText(text).width > w - 50 && (px -= 2) > 22); put(text, x + w / 2, y + h / 2 + px * .34, `600 ${px}px ${o.font || F}`, o.ink || '#0b1030'); };
  function draw(){
    B = []; g.direction = 'rtl'; const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#18215a'); bg.addColorStop(1, '#0a0f2c'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = G.tint; g.fillRect(0, 0, W, 16);
    if (st === 'intro'){ block([G.title], 330, 150, 1, '700 PX "El Messiri"', '#fff1d6'); block([G.sub], 470, 54, 2, `500 PX ${F}`, '#c9d1ea'); btn(W / 2 - 230, 660, 460, 130, 'ابدأ', start, { fill: hot === 0 ? '#ffd08a' : '#ffb65c', px: 66 }); }
    else if (st === 'end'){ const k = score / L.length; block([`${ar(score)} من ${ar(L.length)}`], 330, 170, 1, '700 PX "El Messiri"', '#ffb65c'); block([k === 1 ? 'ممتاز، كل إجاباتك صحيحة!' : k >= .7 ? 'أحسنت، معلوماتك قوية!' : k >= .4 ? 'جيد، جرّب مرة ثانية لترفع نتيجتك.' : 'لا بأس، زر قاعات المتحف ثم عد إلينا.'], 480, 60, 2, `500 PX ${F}`, '#eef1fa'); btn(W / 2 - 230, 660, 460, 130, 'العب من جديد', start, { fill: hot === 0 ? '#ffd08a' : '#ffb65c' }); }
    else { const q = L[i]; put(`${ar(i + 1)} من ${ar(L.length)}`, W - 60, 82, `500 40px ${F}`, '#c9d1ea', 'right'); put(`النتيجة ${ar(score)}`, 60, 82, `600 40px ${F}`, '#ffb65c', 'left');
      let y = 178; if (q.top) y = block([q.top], y, 42, 2, `500 PX ${F}`, '#ffc67e') + 34; if (q.big) y = block([q.big], y + 60, 130, 1, '700 PX "El Messiri"', '#fff') - 40; if (q.q.length) block(q.q, y + 40, q.verse ? 88 : 84, q.verse ? 4 : 3, q.verse ? '700 PX Amiri' : '600 PX "El Messiri"', '#fff1d6', 1.5);
      if (pick < 0){ const n = q.opts.length, cols = n === 3 ? 3 : 2, rows = Math.ceil(n / cols), w = (W - 120 - (cols - 1) * 30) / cols, h = q.huge ? 220 : 124, y0 = H - 60 - rows * h - (rows - 1) * 26; q.opts.forEach((o, k) => btn(W - 60 - w - (k % cols) * (w + 30), y0 + (k / cols | 0) * (h + 26), w, h, o.t, () => answer(k), { px: q.huge ? 150 : 56, font: q.huge ? '"El Messiri"' : F })); }
      else { const ok = q.opts[pick].ok, a = q.opts.find(o => o.ok).t; g.fillStyle = ok ? '#17553f' : '#6b2a20'; g.beginPath(); g.roundRect(50, 500, W - 100, 360, 30); g.fill(); put(ok ? 'صحيح! ' + a : 'الصحيح: ' + a, W / 2, 578, '700 58px "El Messiri"', '#fff'); let px = 40, w; do { g.font = `400 ${px}px ${F}`; w = wrap(g, q.why, W - 190); } while (w.length > 3 && (px -= 2) > 24); w.forEach((l, k) => put(l, W / 2, 638 + k * px * 1.5, `400 ${px}px ${F}`, '#eef1fa')); btn(W / 2 - 180, 768, 360, 80, i + 1 < L.length ? 'التالي' : 'النتيجة', next, { fill: hot === 0 ? '#ffd08a' : '#ffb65c', px: 44 }); } }
    t.needsUpdate = true;
  }
  const start = () => { L = G.rounds(); i = 0; score = 0; pick = -1; st = 'play'; hot = -1; draw(); }, next = () => { pick = -1; hot = -1; if (++i >= L.length) st = 'end'; draw(); };
  function answer(k){ pick = k; hot = -1; const ok = L[i].opts[k].ok; if (ok) score++; const A = api.audio, o = A.out; if (A.ctx && o){ (ok ? [880, 1320] : [240, 180]).forEach((f, n) => setTimeout(() => A.burst(o, { f, q: 14, g: .5, d: .16 }), n * 110)); } draw(); }
  const at = uv => { const x = uv.x * W, y = (1 - uv.y) * H; return B.findIndex(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); };
  m.userData.act = { kind: 'panel', run: h => { const k = h?.uv ? at(h.uv) : -1; if (k >= 0) B[k].run(); } }; draw();
  return { mesh: m, key: G.key, redraw: draw, state: () => ({ st, i, n: L.length, score, buttons: B.length }), press: k => B[k]?.run(), rightOne: () => L[i]?.opts.findIndex(o => o.ok), hover(uv){ const k = uv ? at(uv) : -1; if (k !== hot){ hot = k; draw(); } } };
}
export function gamesPlace(){
  let S = [], API = null;
  return { key: 'games', title: 'مجلس الألعاب', files: ['assets/hall-7-games.glb', 'assets/hall-7-games-bays.webp', 'assets/hall-7-games-room.webp', 'assets/hall-7-games-center.webp'], spawn: { x: 0, z: -2.5, yaw: 0 },
    walk(x, z){ const d = Math.hypot(x, z), a = Math.round(Math.atan2(-x, -z) / STEP), r = ((a % N) + N) % N; if (d < 1.75 || d > (r % 2 ? 6.05 : 6.6)) return null; return Math.hypot(x - 2.75, z - 0) < .55 ? null : 0; }, base: () => 0, surface: () => 'marble', hop: (h, x, z) => Math.hypot(x, z) < 6.6,
    async build(root, api){
      API = api; const { m, mat } = await baked('hall-7-games', ['bays', 'room', 'center']), M = new THREE.Matrix4(); for (let v = 0; v < 2; v++){ const I = new THREE.InstancedMesh(m['bay' + v].geometry, mat.bays, 4); I.name = 'أقواس' + v; for (let i = 0; i < 4; i++) I.setMatrixAt(i, M.makeRotationY(-(i * 2 + v) * STEP)); I.computeBoundingSphere(); root.add(I); } m.room.material = mat.room; m.center.material = mat.center; root.add(m.room, m.center);
      S = GAMES.map(G => { const s = screen(G, api), a = -G.bay * STEP; s.mesh.position.set(-Math.sin(a) * (R + .06), 1.9, -Math.cos(a) * (R + .06)); s.mesh.rotation.y = a; root.add(s.mesh); return s; }); this.screens = S;
      const L = []; for (let i = 0; i < N; i++){ const a = -i * STEP, add = (x, y, r) => L.push([x * Math.cos(a) - r * Math.sin(a), y, -x * Math.sin(a) - r * Math.cos(a), 1]); if (i % 2) add(0, 3.58, R - 1.5); else for (const s of [-1, 1]) add(s * 2.3, 3.95, R - .5); } root.add(glows(L, { size: .7, power: .42 }), dust(small ? 40 : 90, 6, 4.4, { power: .5, color: '#ffd79a' }));
      const gate = await exitGate(), d = gate.userData.door; gate.position.set(4.2, 0, 4.2); gate.scale.setScalar(.92); gate.rotation.y = -Math.PI * .75; gate.position.setLength(5.35); root.add(gate); this.doors = [d]; d.userData.near = 1.3;
    },
    targets(){ return [...this.doorMeshes, ...S.map(s => s.mesh)]; },
    update(dt, t, P){ const h = P.aimed; for (const s of S) s.hover(h?.object === s.mesh ? h.uv : null); },
    sounds(A){ A.bed({ freq: 420, q: .4, gain: .02, rate: .1 }); A.hum([196, 293.7], .006); for (const a of [.4, 2.3, 4.2]) A.crackle([Math.sin(a) * 6, 3.6, Math.cos(a) * 6], .05); }
  };
}
