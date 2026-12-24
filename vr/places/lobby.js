// البهو: اثنا عشر بابًا حول نافورة الضاد
import * as THREE from 'three';
import { baked, gloss, glows, dust, portal, sky, flat, small, TAU, time } from '../kit.js';

const N = 12, STEP = TAU / N, R = 10.4, WALK = 9.35;
// الترتيب من باب الدخول يمينًا. angle: رقم القوس
export const DOORS = [
  { i: 0, to: 'gate', title: 'باب الضاد', sub: 'الخروج إلى الصحراء', tint: '#7f9ae8' }, { i: 1, to: 'artifacts', title: 'آثار اللغة', sub: 'عشرون أثرًا' }, { i: 2, to: 'scholars', title: 'علماء اللغة', sub: 'ثلاثة عشر عالمًا' }, { i: 3, to: 'poets', title: 'الشعراء', sub: 'ثلاثة عشر شاعرًا' }, { i: 4, to: 'scripts', title: 'الخط العربي', sub: 'تسعة خطوط', tint: '#ffe2b8' }, { i: 5, to: 'cinema', title: 'سينما الضاد', sub: 'الموشح والنونية', tint: '#ff8a5c' },
  { i: 6, to: 'court', title: 'ساحة الشعراء', sub: 'أربعة شعراء يحدثونك', tint: '#ff9f6b' }, { i: 7, to: 'tent', title: 'خيمة عنترة', sub: 'إلقاء المعلقة', tint: '#ff9a3c' }, { i: 8, to: 'eras', title: 'عبر العصور', sub: 'ثمانية عصور', tint: '#8fa8ff' }, { i: 9, to: 'achievements', title: 'الإنجازات', sub: 'المرصد والعلوم', tint: '#6fd0d8' }, { i: 10, to: 'games', title: 'مجلس الألعاب', sub: 'المسابقة وثلاث ألعاب', tint: '#ff8f6f' }, { i: 11, to: 'thanks', title: 'شكر وتقدير', sub: 'أهل المتحف', tint: '#c9b6ff' } ];
// القوس رقم i يدور -i*STEP حول المحور، كما في بلندر
const at = (i, r) => ({ x: Math.sin(i * STEP) * r, z: -Math.cos(i * STEP) * r, yaw: -i * STEP });
export function lobbyPlace(){
  return { key: 'lobby', title: 'بهو المتحف', next: ['scripts', 'artifacts'], files: ['assets/lobby.glb', 'assets/lobby-bays.webp', 'assets/lobby-dome.webp', 'assets/lobby-center.webp'], spawn: { x: 0, z: -6.4, yaw: Math.PI },
    // يعود الزائر أمام الباب الذي خرج منه، ووجهه إلى وسط البهو
    arrive(from){ const d = DOORS.find(d => d.to === from); if (!d) return this.spawn; const p = at(d.i, 7.7); return { x: p.x, z: p.z, yaw: p.yaw + Math.PI }; },
    walk(x, z){ const d = Math.hypot(x, z); return d < WALK && d > 1.72 ? 0 : null; }, base: () => 0, surface: () => 'marble',
    // النافورة في الوسط: يُقفز من حولها إلى الجهة الأخرى
    hop: (h, x, z) => Math.hypot(x, z) < WALK && Math.hypot(h.x, h.z) < WALK,
    async build(root){
      const { m, mat } = await baked('lobby', ['bays', 'dome', 'center']), I = new THREE.InstancedMesh(m.bay0.geometry, mat.bays, N), M = new THREE.Matrix4(); I.name = 'أقواس'; for (let i = 0; i < N; i++) I.setMatrixAt(i, M.makeRotationY(-i * STEP)); I.computeBoundingSphere(); root.add(I);
      m.room.material = mat.dome; m.center.material = mat.center; root.add(m.room, m.center);
      const water = gloss(1.2, { color: '#0a2a38', base: .25, y: .43 }); water.renderOrder = 2; root.add(water);
      root.add(sky({ stops: [[0, '#1a2350'], [.5, '#101b52'], [1, '#070d2c']], stars: 1 }));
      this.doors = DOORS.map(d => { const g = portal({ ...d, w: 2.3, h: 3.4, arch: false }), p = at(d.i, R + .4); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.userData.near = 1.75; const pl = g.userData.plate; pl.position.set(0, 3.86, .62); pl.scale.setScalar(1.12); root.add(g); return g; });
      const L = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]){ const a = -i * STEP, x = s * 1.68, z = -(R - .34); L.push([x * Math.cos(a) + z * Math.sin(a), 2.42, -x * Math.sin(a) + z * Math.cos(a), 1]); } root.add(glows(L, { size: .62, power: .5 }));
      root.add(glows([[0, 2.62, 0, 1]], { color: '#c9d6ff', size: 1.1, power: .35 }), dust(small ? 60 : 140, 9, 5.4, { power: .5 }));
      root.add(jets());
    },
    targets(){ return this.doorMeshes; },
    sounds(A){ A.bed({ freq: 230, gain: .025, rate: .06 }); A.hum([110, 164.8, 220], .009); A.bed({ freq: 1700, q: .6, gain: .16, rate: .7, sway: .2, pos: [0, .5, 0], ref: 1.2 }); A.drops([.5, .5, .4]); for (const i of [1, 5, 9]){ const p = at(i, 10); A.crackle([p.x, 2.4, p.z], .06); } }
  };
}
// ثماني نوافير رفيعة من حافة الحوض
function jets(){
  const n = 8 * 26, P = new Float32Array(n * 3), S = new Float32Array(n * 2); for (let i = 0; i < n; i++){ S[i * 2] = (i % 8) * TAU / 8 + TAU / 16; S[i * 2 + 1] = Math.floor(i / 8) / 26 + Math.random() * .01; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time }, vertexShader: 'attribute vec2 s; uniform float t; varying float o; void main(){ float k = fract(s.y + t * .9), r = mix(1.16, .5, k); vec3 p = vec3(cos(s.x) * r, .48 + 2.6 * k * (1. - k) * .62, sin(s.x) * r); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 26. / -v.z; o = .55 * smoothstep(0., .1, k) * smoothstep(1., .9, k); }', fragmentShader: 'varying float o; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.72, .86, 1.) * o * (1. - d) * step(d, 1.), 1.); }' })); m.frustumCulled = false; m.renderOrder = 5; m.name = 'ماء'; return m;
}
