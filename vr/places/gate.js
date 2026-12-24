// مبنى الضاد من الخارج: خليج وكثبان وبحر حي، ودرج يصعده الزائر حتى الباب
import * as THREE from 'three';
import { model, texture, flat, glows, grab, portal, V, small, clamp } from '../kit.js';
import { sea, duskSky, sandMaterial, aired } from '../sea.js';

// مقاس بلندر: المبنى عند س=5.7، وسطح الممر عند -4.95. يُصغَّر إلى 0.8 ويوضع أول الممر عند الصفر
const S = .8, AX = 5.7, Y0 = -4.95, WL = (-5.2 - Y0) * S; const X = x => (x - AX) * S, Y = z => (z - Y0) * S, Z = y => -y * S;
const P0 = Z(-35), P1 = Z(-15.6), P2 = Z(0), P3 = Z(2.5), TOP = Y(2.66);
export function gatePlace(){
  let water = null, path = null;
  return { key: 'gate', title: 'متحف الضاد', next: ['lobby'], files: ['assets/building.glb', 'assets/building.json', 'assets/building-mus.webp', 'assets/building-land.webp', 'assets/building-trees.webp', 'assets/sea.bin', 'assets/sea.json'], spawn: { x: 0, z: 27, yaw: 0, pitch: .12 },
    arrive(from){ return from === 'lobby' ? { x: 0, z: P2 + .9, yaw: Math.PI, pitch: -.05 } : this.spawn; },
    walk(x, z){ const a = Math.abs(x); if (z > P0 || z < P3) return null; if (z > P1) return a < 1.36 ? 0 : null; if (z > P2) return a < 1.72 ? clamp((P1 - z) / (P1 - P2)) * TOP : null; return a < 1.1 ? TOP : null; },
    base: (x, z) => z < P2 + .5 ? TOP - 2 : WL, surface: () => 'stone',
    async build(root, api){
      const [m, a, b, c, g, lat, moon] = await Promise.all([model('building'), texture('assets/building-mus.webp'), texture('assets/building-land.webp'), texture('assets/building-trees.webp'), grab('assets/building.json' + V).then(b => JSON.parse(new TextDecoder().decode(b))), texture('assets/girih.webp', { srgb: false }), texture('../museum/moon.webp', { flip: true })]);
      const W = new THREE.Group(); W.scale.setScalar(S); W.position.set(-AX * S, -Y0 * S, 0); W.name = 'المبنى'; root.add(W); const solid = [];
      m.mus.material = aired(a); m.land.material = sandMaterial(b, WL, { clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 1, 0), -WL + .16)] });      // القاع يلونه الماء نفسه، فيُقص حتى لا يحجب الانعكاس
      for (const q of [m.mus.material]) q.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -WL + .4)];
      const trees = aired(c, { side: THREE.DoubleSide, sway: .0011, warm: 1.25 }); W.add(m.mus, m.land); solid.push(m.mus, m.land);
      for (const k in g){ const I = new THREE.InstancedMesh(m[k].geometry, trees, g[k].length), M = new THREE.Matrix4(); g[k].forEach((e, i) => I.setMatrixAt(i, M.fromArray(e))); I.computeBoundingSphere(); I.name = k; W.add(I); solid.push(I); if (k.startsWith('camel')) (this.camels ||= []).push([I, g[k].map(e => new THREE.Matrix4().fromArray(e))]); }
      // المشربية: خشب مخرّم يظهر النور من ورائه
      lat.wrapS = lat.wrapT = THREE.RepeatWrapping; const p = m.lattice.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++){ uv[i * 2] = (p.getX(i) - AX) / 7.2; uv[i * 2 + 1] = -p.getY(i) / 7.2; } m.lattice.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.lattice.material = new THREE.MeshBasicMaterial({ color: '#3a1f0c', alphaMap: lat, alphaTest: .45, side: THREE.DoubleSide, toneMapped: false }); W.add(m.lattice);
      // المكان مقلوبًا تحت سطح الماء: يُصوَّر كل إطار ثم يقرؤه الماء ويموّجه، وفي النظارة يظهر من خلال الماء مباشرة
      const cut = [new THREE.Plane(new THREE.Vector3(0, -1, 0), WL + .03)], under = new Map([[m.mus.material, aired(a, { clippingPlanes: cut })], [m.land.material, flat(b, { clippingPlanes: cut })], [trees, aired(c, { side: THREE.DoubleSide, sway: .0011, warm: 1.25, clippingPlanes: cut })]]); const R = new THREE.Group(); R.name = 'انعكاس'; R.scale.set(S, -S, S); R.position.set(-AX * S, 2 * WL + Y0 * S, 0);
      for (const o of solid){ if (o === m.land && api.headset) continue; const q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, under.get(o.material), o.count) : new THREE.Mesh(o.geometry, under.get(o.material)); if (o.isInstancedMesh){ q.instanceMatrix = o.instanceMatrix; q.computeBoundingSphere(); } R.add(q); } root.add(R);
      const dir = new THREE.Vector3(-.03, .6, -1).normalize(); water = await sea({ S, AX, WL, renderer: api.renderer, camera: api.camera, rig: api.player.rig, moonDir: dir, mirrored: R, lite: small || api.headset }); path = water.meta.path; root.add(water.mesh, duskSky(dir, moon));
      const L = []; for (const i of [0, 2, 4, 6, 8]){ const f = i / 8, y = -15.6 * f, z = 3.26 + (-4.3 - 3.26) * f; for (const s of [-1, 1]) L.push([X(AX + s * 2.78), Y(z + .45), Z(y - .1), 1.1]); } for (const y of [-20.1, -25.9, -31.7]) for (const s of [-1, 1]) L.push([X(AX + s * 1.8), Y(-4.95 + .4), Z(y), .9]); root.add(glows(L, { size: 1.15, power: .55 }));
      root.add(glows([[0, Y(5.2), Z(3.6), 1]], { size: 7, power: .32, color: '#ffb15a' }));
      const d = portal({ to: 'lobby', title: 'ادخل المتحف', w: 2.86, h: 4.2, plate: false }); d.position.set(0, TOP, Z(3.9)); d.userData.near = 2.05; root.add(d); this.doors = [d];
    },
    targets(){ return this.doorMeshes; },
    // قافلة بعيدة تسير ببطء على الأفق
    update(dt, t, P, api){ water?.update(api.xr); const M = new THREE.Matrix4(), T = new THREE.Matrix4(); for (const [I, E] of this.camels || []){ E.forEach((e, i) => { const n = Math.max(0, Math.min(4, Math.round((e.elements[12] + 70) / 8.5))), d = (t * .42 + n * 3) % 46, q = path?.[n] || [0], k = Math.min(q.length - 2, d / 2 | 0), y = q[k] + (q[k + 1] - q[k]) * (d / 2 - k); T.makeTranslation(d, y + .06 * Math.sin(t * 2.4 + n * 2), 0); I.setMatrixAt(i, M.multiplyMatrices(T, e)); }); I.instanceMatrix.needsUpdate = true; } },
    // هدير الموج يعلو ويهبط مع دورته: ٦٫٢ ثانية
    sounds(A){ A.bed({ freq: 330, q: .4, gain: .05, rate: .09, sway: .8 }); for (const [x, z, r] of [[-26, 10, .161], [26, 14, .161], [-34, 22, .256], [36, 26, .256]]) A.bed({ freq: 620, q: .35, gain: .5, rate: r, sway: .85, pos: [x, -.2, z], ref: 6 }); A.bed({ freq: 900, q: .5, gain: .06, rate: .3, sway: .5, pos: [-3, -.2, 18], ref: 1.5 }); for (const p of [[18, 0, -2], [-22, 0, -4]]) A.crickets(p); for (const y of [-20, -31]) A.crackle([1.4, .4, -y * S], .05); A.hum([82.4, 123.5], .008); },
    dispose(){ water?.dispose(); water = null; }
  };
}
