// مقاطع يوتيوب على شاشة الدار، بمشغّلها الرسمي لأن حقوقها لأصحابها: المشغّل وراء المشهد، والمشهد شفاف في موضع الشاشة فقط،
// فيظهر المقطع كاملًا وراء الستارة والمقاعد. النظارة لا تعرض صفحات الويب داخلها، فيبقى لها فيلمنا (film.js)
import * as THREE from 'three';
import { youtube } from '../museum/cinema.js?v=20261225-1';
import { clamp, canvas } from './kit.js';
// مستوى الفيديو أمام الشاشة المنحنية مباشرة: نصف العرض وارتفاع المركز والبعد
const HW = 7.6, HH = HW * 9 / 16, CYV = 6.375, Z = -11.86;
export function createTube({ film, y0 }){
  const box = document.getElementById('tube'), el = document.getElementById('scene'), f = film.tube, hole = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HH * 2), new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, depthWrite: false, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }' }));
  hole.position.set(0, CYV - y0, Z); hole.renderOrder = 900; hole.visible = false; hole.frustumCulled = false; hole.name = 'نافذة الفيديو';
  // بقعة ضوء ناعمة تنعكس على البركة والأرض بدل صورة ليست صورة المقطع
  const soft = canvas(64, 36, g => { const q = g.createRadialGradient(32, 18, 2, 32, 18, 30); q.addColorStop(0, f.color); q.addColorStop(1, '#05060c'); g.fillStyle = q; g.fillRect(0, 0, 64, 36); }); soft.colorSpace = THREE.NoColorSpace;
  const tint = new THREE.Color(f.color).convertLinearToSRGB().toArray().map(v => Math.pow(v, 2.2) * .8), pane = document.createElement('div'); box.replaceChildren(pane);
  let state = 'idle', on = 0, still = 0, last = 0, failed = false, quiet = false, dead = false, open = true;
  const yt = youtube(f, pane, s => { if (dead) return; if (s === 'error'){ failed = true; state = 'idle'; } else if (s === 1){ if (state === 'wait' || state === 'pause' && open) state = 'play'; else if (state !== 'play') yt.pause(); } else if (s === 2 && state === 'play') state = 'pause'; else if (s === 0) state = 'end'; }); yt.pane.hidden = false; yt.ready.catch(() => { failed = true; });
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), S = 2 * HW / 1280;
  return { hole, soft, tint, get failed(){ return failed; }, get state(){ return state; }, get lit(){ return state !== 'idle' && state !== 'end'; }, get time(){ return yt.currentTime; }, get ended(){ return state === 'end'; }, yt,
    get label(){ return state === 'play' || state === 'wait' ? 'إيقاف مؤقت' : (state === 'pause' ? 'أكمل ' : state === 'end' ? 'أعد ' : 'شغّل ') + film.short; },
    prime(){ if (state === 'idle') yt.prime(); },
    play(){ if (state === 'end') yt.currentTime = 0; state = 'wait'; still = 0; yt.play().then(() => { if (dead) return yt.pause(); if (state === 'wait') state = 'play'; if (quiet) yt.mute(true); }).catch(() => { if (state === 'wait') failed = true; }); },
    pause(){ if (state === 'play' || state === 'wait'){ state = 'pause'; yt.pause(); } },
    toggle(){ state === 'play' || state === 'wait' ? this.pause() : this.play(); }, mute(v){ quiet = v; yt.mute(v); },
    // show: هل يظهر الفيديو الآن؟ (لا يظهر داخل النظارة، ولا وقت قراءة الأبيات، ولا قبل أن تُفتح الستارة)
    update(dt, camera, show){
      const v = show && !failed && state !== 'idle' && state !== 'end' && (state !== 'wait' || yt.currentTime > 0 || still > 1.2), now = yt.currentTime; on += ((state === 'play' ? 1 : state === 'pause' ? .5 : 0) - on) * (1 - Math.exp(-dt * 1.6));
      still = now !== last ? 0 : still + dt; last = now; if (state === 'play' && now >= f.end - .25){ yt.pause(); state = 'end'; }
      // إن وقف المقطع لإعلان أو لإذن من المتصفح وصلت اللمسات إلى مشغّل يوتيوب نفسه
      const free = v && (state === 'wait' || state === 'play') && still > 1.8; el.style.pointerEvents = free ? 'none' : ''; hole.visible = v; if (box.hidden === v) box.hidden = !v; if (!v) return on;
      const W = innerWidth, H = innerHeight; camera.updateWorldMatrix(true, false); hole.updateWorldMatrix(true, false); L.set(S, 0, 0, -HW, 0, -S, 0, HH, 0, 0, 1, 0, 0, 0, 0, 1); M.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix).multiply(hole.matrixWorld).multiply(L); const e = M.elements, m = [];
      for (let c = 0; c < 4; c++){ const x = e[c * 4], y = e[c * 4 + 1], w = e[c * 4 + 3]; m.push((x + w) * W / 2, (w - y) * H / 2, c === 2 ? 1 : 0, w); } const k = 1 / (Math.abs(m[15]) || 1); pane.style.transform = `matrix3d(${m.map((n, i) => (i === 10 ? 1 : n * k).toFixed(8)).join(',')})`; return on; },
    dispose(){ dead = true; el.style.pointerEvents = ''; yt.destroy(); box.hidden = true; box.replaceChildren(); soft.dispose(); hole.geometry.dispose(); hole.material.dispose(); } };
}
