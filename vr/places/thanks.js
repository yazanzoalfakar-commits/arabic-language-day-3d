// غرفة الشكر: صحن صغير تحت مئات الفوانيس، والأسماء على أقواسه. النص يُقرأ من صفحة الشكر في index.html نفسها
import * as THREE from 'three';
import { baked, gloss, glows, dust, portal, canvas, wrap, fit, flat, small, TAU, V } from '../kit.js';

const N = 6, STEP = TAU / N, R = 6.2, W = 1200, H = 900, F = '"IBM Plex Sans Arabic"';
async function read(){ const d = new DOMParser().parseFromString(await (await fetch('../index.html' + V)).text(), 'text/html'), q = s => d.querySelector('#thanks ' + s), T = e => (e?.textContent || '').replace(/\s+/g, ' ').trim(); return { title: T(q('.ty-title')), lead: T(q('.ty-lead')), end: T(q('.ty-end')), blocks: [...d.querySelectorAll('#thanks .ty-block')].map(b => ({ h: T(b.querySelector('h3')), names: [...b.querySelectorAll('.ty-sup b, li')].map(T) })) }; }
export function thanksPlace(){
  return { key: 'thanks', title: 'شكر وتقدير', files: ['assets/hall-8-thanks.glb', 'assets/hall-8-thanks-bays.webp', 'assets/hall-8-thanks-room.webp', 'assets/hall-8-thanks-center.webp'], spawn: { x: 0, z: 3.6, yaw: 0, pitch: .06 },
    walk(x, z){ const d = Math.hypot(x, z); return d > 1.95 && d < 5.2 ? 0 : null; }, base: () => 0, surface: () => 'marble', hop: (h, x, z) => Math.hypot(x, z) < 5.2,
    async build(root, api){
      const [{ m, mat }, D] = await Promise.all([baked('hall-8-thanks', ['bays', 'room', 'center']), read()]), I = new THREE.InstancedMesh(m.bay0.geometry, mat.bays, N), M = new THREE.Matrix4(); I.name = 'أقواس'; for (let i = 0; i < N; i++) I.setMatrixAt(i, M.makeRotationY(-i * STEP)); I.computeBoundingSphere(); root.add(I); m.room.material = mat.room; m.center.material = mat.center; root.add(m.room, m.center);
      const water = gloss(1.36, { color: '#123f70', base: .1, y: .335 }); water.renderOrder = 2; root.add(water);
      const hang = (i, draw) => { const a = -i * STEP, p = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 2.51), flat(canvas(W, H, draw), { transparent: true, depthWrite: false })); p.position.set(-Math.sin(a) * (R + .36), 1.82, -Math.cos(a) * (R + .36)); p.rotation.y = a; p.renderOrder = 2; p.name = 'لوح شكر'; root.add(p); return p; };
      const put = (g, t, y, f, c, x = W / 2) => { g.font = f; g.fillStyle = c; g.fillText(t, x, y); }, glow = g => { g.shadowColor = 'rgba(255,160,60,.55)'; g.shadowBlur = 26; };
      // أمام الداخل: الشكر، ثم الأسماء على الجانبين
      hang(0, g => { glow(g); put(g, D.title, 330, '700 190px "El Messiri"', '#ffd08a'); g.shadowBlur = 0; g.font = `500 60px ${F}`; wrap(g, D.lead, W - 180).forEach((l, k) => put(g, l, 480 + k * 94, `500 60px ${F}`, '#eef1fa')); });
      const names = (i, b) => hang(i, g => { glow(g); put(g, b.h, 170, '700 84px "El Messiri"', '#ffd08a'); g.shadowBlur = 0; const n = b.names.length; if (n < 5) b.names.forEach((t, k) => { const px = fit(g, t, '700 PX "El Messiri"', 88, W - 120); put(g, t, 400 + k * 170, `700 ${px}px "El Messiri"`, '#fff'); }); else { const cols = 3, rows = Math.ceil(n / cols); b.names.forEach((t, k) => { const px = fit(g, t, `600 PX ${F}`, 60, W / cols - 36); put(g, t, 310 + (k / cols | 0) * (520 / (rows - 1 || 1)), `600 ${px}px ${F}`, '#fff', W - (k % cols + .5) * W / cols); }); } });
      const [sup, dev, act] = D.blocks; if (dev) names(1, dev); if (sup) names(5, sup); if (act) names(2, act);
      hang(4, g => { glow(g); put(g, D.end, 820, '700 66px "El Messiri"', '#ffd08a'); }); 
      const pic = async (url, i, w, h, y, bg) => { const im = await new THREE.TextureLoader().loadAsync(url); im.colorSpace = THREE.SRGBColorSpace; im.anisotropy = 8; const a = -i * STEP, r = R + .33, q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(im, { transparent: true })); q.position.set(-Math.sin(a) * r, y, -Math.cos(a) * r); q.rotation.y = a; q.renderOrder = 3; if (bg){ const b = new THREE.Mesh(new THREE.PlaneGeometry(w + .22, h + .22), new THREE.MeshBasicMaterial({ color: bg, toneMapped: false })); b.position.set(-Math.sin(a) * (r + .015), y, -Math.cos(a) * (r + .015)); b.rotation.y = a; root.add(b); } root.add(q); };
      await Promise.all([pic('../assets/intro-art.webp', 4, 1.75, 1.712, 2.05), ]).catch(e => console.warn('شعار', e.message));
      const d = portal({ to: 'lobby', title: 'العودة إلى البهو', w: 1.7, h: 2.6 }), a = -3 * STEP; d.position.set(-Math.sin(a) * (R + .3), .36, -Math.cos(a) * (R + .3)); d.rotation.y = a; d.userData.near = 1.55; d.userData.plate.position.set(0, 2.98, .06); root.add(d); this.doors = [d];
      const L = []; for (let i = 0; i < N; i++){ const b = -i * STEP; for (const s of [-1, 1]){ const x = s * 3.53, r = R - .8; L.push([x * Math.cos(b) - r * Math.sin(b), 3.12, -x * Math.sin(b) - r * Math.cos(b), 1]); } } root.add(glows(L, { size: .6, power: .4 }), dust(small ? 60 : 150, 5, 4.6, { power: .6 }));
    },
    targets(){ return this.doorMeshes; },
    sounds(A){ A.bed({ freq: 260, gain: .025, rate: .06 }); A.hum([130.8, 196, 261.6], .01); A.drops([0, .4, 0]); }
  };
}
