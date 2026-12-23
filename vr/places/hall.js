// القاعات الأربع: قوس مخبوز يُنسخ حول الدائرة، وأرض مصقولة، ومعروضات، وباب العودة إلى البهو في الوسط
import * as THREE from 'three';
import { ARTIFACTS, SCHOLARS, POETS, SCRIPTS } from '../../museum/exhibits.js?v=20261224-1';
import { baked, gloss, mirror, sky, glows, dust, portal, TAU, small, canvas, texture } from '../kit.js';
import { hang } from '../exhibits.js';

// المقاسات من HALLS في museum/stage.js. ‏scale يصغّر القاعة لأنها صُممت لعين على ارتفاع مترين
const S = .8;
export const HALLS = {
  artifacts: { file: 'hall-1-artifacts', list: ARTIFACTS, title: 'قاعة آثار اللغة', sub: 'عشرون أثرًا من النقش إلى المعجم', bays: 20, kinds: 4, r: 10.62, y: 2.42, w: 1.86, h: 2.5, frame: '#8a5a2c', plaque: '#F3DDBB', shade: .7, mote: '#FFC98A', floor: '#0b0807', gloss: .06, lamp: [9.0, 4.25], walk: 8.9, stand: [9.35, 1.38], surface: 'stone' },
  scholars: { file: 'hall-2-scholars', list: SCHOLARS, title: 'قاعة علماء اللغة', sub: 'ثلاثة عشر عالمًا في بيت الحكمة', bays: 13, kinds: 3, r: 10.3, y: 2.3, w: 2.2, h: 2.75, frame: '#c08a3a', plaque: '#2A1808', plate: '#D9AE62', shade: .7, mote: '#FFCB7D', floor: '#0c0705', gloss: .06, lamp: [9.0, 4.52], walk: 8.75, stand: [9.1, 2.0], surface: 'marble' },
  poets: { file: 'hall-3-poets', list: POETS, title: 'قاعة الشعراء', sub: 'رواق أندلسي على بستان', bays: 13, kinds: 3, r: 10.36, y: 2.25, w: 1.95, h: 2.6, open: true, frame: '#c9983f', plaque: '#1C2A25', plate: '#EADFC6', shade: .7, mote: '#FFD79A', floor: '#050b0a', gloss: .07, lamp: [9.0, 4.5], walk: 8.7, stand: [9.15, 1.85], surface: 'marble' },
  scripts: { file: 'hall-4-scripts', list: SCRIPTS, title: 'قاعة الخط العربي', sub: 'تسعة خطوط على ورق أبيض', bays: 9, kinds: 3, r: 10.35, y: 2.45, w: 3.1, h: 2.75, frame: '#111111', plaque: '#14161F', shade: .42, dark: true, mote: '#1b1b22', floor: '#050507', gloss: .04, lamp: [6.8, 6.5], walk: 8.2, stand: [8.55, 2.15], surface: 'marble' }
};
export function hallPlace(key){
  const H = HALLS[key], step = TAU / H.bays, W = H.walk * S; let pieces = null;
  return { key, title: H.title, sub: H.sub, spawn: { x: 0, z: -1.7, yaw: 0 }, files: [`assets/${H.file}.glb`, `assets/${H.file}-bays.webp`, ...(H.open ? [] : [`assets/${H.file}-room.webp`])],
    walk(x, z){ const d = Math.hypot(x, z); return d < W && !(Math.abs(x) < .98 && Math.abs(z) < .42) ? 0 : null; }, base: () => 0, surface: () => H.surface,
    async build(root, api){
      const { m, mat } = await baked(H.file, H.open ? ['bays'] : ['bays', 'room']), hall = new THREE.Group(); hall.scale.setScalar(S); hall.name = 'القاعة'; root.add(hall); const solid = [];
      for (let v = 0; v < H.kinds; v++){ const src = m['bay' + v], at = []; for (let i = 0; i < H.bays; i++) if (i % H.kinds === v) at.push(i); const I = new THREE.InstancedMesh(src.geometry, mat.bays, at.length), M = new THREE.Matrix4(); I.name = 'أقواس' + v; at.forEach((i, j) => I.setMatrixAt(j, M.makeRotationY(-i * step))); I.computeBoundingSphere(); hall.add(I); solid.push(I); }
      if (!H.open){ m.room.material = mat.room; m.room.name = 'قبة'; hall.add(m.room); solid.push(m.room); }
      pieces = hang(root, H.list, H, { bays: H.bays, k: S, standR: H.stand[0] * S, standX: H.stand[1] * S });
      const g = gloss(10.9 * S, { color: H.floor, base: H.gloss * 1.6, rough: H.water ? 0 : .35 }); root.add(g);
      mirror(hall, solid); mirror(root, pieces.reflect);
      if (H.open || key === 'artifacts') root.add(sky({ stops: [[0, '#e07a5a'], [.05, '#a8568f'], [.16, '#4a3f98'], [.4, '#1c2a74'], [1, '#101a52']], stars: .9 }));
      root.add(glows([...Array(H.bays).keys()].map(i => [Math.sin(-i * step) * -H.lamp[0] * S, H.lamp[1] * S - .02, -Math.cos(i * step) * H.lamp[0] * S, key === 'scripts' ? .8 : 1]), { size: .55, power: key === 'scripts' ? .22 : .42 }));
      root.add(dust(small ? 60 : 120, 7.2, 4.4, { color: H.mote, dark: key === 'scripts', power: key === 'scripts' ? .5 : .5 }));
      // باب قائم في وسط القاعة، له وجهان، فلا يحجب أي معروض عن الواقف أمامه
      const gate = await exitGate(); root.add(gate); this.doors = [gate.userData.door];
      pieces.opened = it => api.audio.open(); this.pieces = pieces;
      this.dynamic = [pieces.board];
    },
    after(api){ pieces.load(api.upload).catch(e => { console.warn('تعذّر تحميل الصور من ويكيميديا', e.message); }); },
    targets(){ return [...pieces.items.map(i => i.pic), ...this.doorMeshes, ...(pieces.B.visible ? [pieces.board] : [])]; },
    update(dt, t, P, api){ const a = P.pointing; const it = a?.kind === 'exhibit' ? a.it : a?.kind === 'board' ? pieces.shown : pieces.nearest(P.head, P.dir) || (this.hold && Math.hypot(P.head.x - this.hold.pos.x, P.head.z - this.hold.pos.z) < 3.2 ? this.hold : null); this.hold = it; pieces.show(it || null); pieces.update(dt, P.head); api.near(it || null); },
    sounds(A){ if (key === 'artifacts'){ A.bed({ freq: 190, gain: .05, rate: .06 }); A.hum([98, 147], .012); for (const i of [3, 10, 16]) A.crackle([Math.sin(i * step) * -7, 3.3, -Math.cos(i * step) * 7], .1); }
      if (key === 'scholars'){ A.bed({ freq: 260, gain: .03 }); A.hum([130.8, 196], .012); const p = () => { const a = Math.random() * TAU; return [Math.sin(a) * 7, 1.5, Math.cos(a) * 7]; }; A.every(4, 11, o => { A.burst(o, { f: 3200, q: .7, g: .09, d: .22 }); setTimeout(() => A.burst(o, { f: 2100, q: .8, g: .05, d: .16 }), 130); }, p); A.crackle([0, 3.4, -7], .06); }
      if (key === 'poets'){ A.bed({ freq: 520, q: .4, gain: .035, rate: .13, sway: .7 }); A.bed({ freq: 1500, q: .8, gain: .11, rate: .4, sway: .25, pos: [9, .4, -5] }); A.drops([9, .4, -5]); for (const a of [.6, 2.4, 4.6]) A.crickets([Math.sin(a) * 11, .5, Math.cos(a) * 11]); }
      if (key === 'scripts'){ A.hum([174.6, 261.6, 349.2], .009); A.bed({ freq: 700, q: .3, gain: .014 }); A.every(6, 15, o => { for (let i = 0; i < 3; i++) setTimeout(() => A.burst(o, { f: 2600 + i * 500, q: 3, g: .05, d: .2 }), i * 230); }, () => { const a = Math.random() * TAU; return [Math.sin(a) * 7, 1.6, Math.cos(a) * 7]; }); } },
    dispose(){ if (pieces) pieces.dead = true; pieces = null; }
  };
}
/* باب العودة: عقد حجري مخبوز بلون فاتح من فوق وداكن من تحت */
async function exitGate(){
  const g = new THREE.Group(), w = 1.5, h = 2.35, sh = new THREE.Shape(), o = .2, r = w / 2, s = h - r * 1.25; sh.moveTo(-r - o, 0); sh.lineTo(-r - o, s + .2); sh.lineTo(-r - o, h + .34); sh.lineTo(r + o, h + .34); sh.lineTo(r + o, 0); sh.lineTo(r, 0); sh.lineTo(r, s); sh.quadraticCurveTo(r, s + r * .75, 0, h); sh.quadraticCurveTo(-r, s + r * .75, -r, s); sh.lineTo(-r, 0); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .34, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -.17), n = geo.attributes.normal, p = geo.attributes.position, C = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), inner = Math.max(0, 1 - Math.max(0, Math.abs(x) - r) / .3) * .3, up = n.getY(i), l = .42 + .22 * Math.abs(n.getZ(i)) + .3 * Math.max(0, up) - .12 * Math.max(0, -up) + inner + .1 * (y / 2.6); c.set('#cfa874').multiplyScalar(l); c.toArray(C, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.name = 'عقد'; g.add(m);
  const d = portal({ to: 'lobby', title: 'العودة إلى البهو', w: 1.5, h: 2.35 }); g.add(d); const pl = d.userData.plate; pl.position.set(0, 2.52, .215); pl.scale.setScalar(.78); const b = new THREE.Mesh(pl.geometry, pl.material); b.scale.copy(pl.scale); b.position.copy(pl.position); b.rotation.y = Math.PI; b.position.z = -.215; d.add(b); g.userData.door = d; return g;
}
