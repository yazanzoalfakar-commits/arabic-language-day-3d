// مبنى الضاد من الخارج: ليل وقمر وماء، ودرج يصعده الزائر حتى الباب
import * as THREE from 'three';
import { model, texture, flat, sky, glows, grab, portal, V, time, clamp } from '../kit.js';

// مقاس بلندر: المبنى عند س=5.7، وسطح الممر عند -4.95. يُصغَّر إلى 0.8 ويوضع أول الممر عند الصفر
const S = .8, AX = 5.7, Y0 = -4.95, WL = (-5.2 - Y0) * S; const X = x => (x - AX) * S, Y = z => (z - Y0) * S, Z = y => -y * S;
const P0 = Z(-35), P1 = Z(-15.6), P2 = Z(0), P3 = Z(2.5), TOP = Y(2.66);
export function gatePlace(){
  return { key: 'gate', title: 'متحف الضاد', next: ['lobby'], files: ['assets/building.glb', 'assets/building.json', 'assets/building-mus.webp', 'assets/building-land.webp', 'assets/building-trees.webp'], spawn: { x: 0, z: 27, yaw: 0, pitch: .12 },
    arrive(from){ return from === 'lobby' ? { x: 0, z: P2 + .9, yaw: Math.PI, pitch: -.05 } : this.spawn; },
    walk(x, z){ const a = Math.abs(x); if (z > P0 || z < P3) return null; if (z > P1) return a < 1.36 ? 0 : null; if (z > P2) return a < 1.72 ? clamp((P1 - z) / (P1 - P2)) * TOP : null; return a < 1.1 ? TOP : null; },
    base: (x, z) => z < P2 + .5 ? TOP - 2 : WL, surface: () => 'stone',
    async build(root){
      const [m, a, b, c, g, lat, moon] = await Promise.all([model('building'), texture('assets/building-mus.webp'), texture('assets/building-land.webp'), texture('assets/building-trees.webp'), grab('assets/building.json' + V).then(b => JSON.parse(new TextDecoder().decode(b))), texture('assets/girih.webp', { srgb: false }), texture('../museum/moon.webp', { flip: true })]);
      const W = new THREE.Group(); W.scale.setScalar(S); W.position.set(-AX * S, -Y0 * S, 0); W.name = 'المبنى'; root.add(W); const solid = [];
      m.mus.material = flat(a); const haze = flat(b); haze.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float hz;').replace('#include <project_vertex>', '#include <project_vertex>\nhz = -mvPosition.z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float hz;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(.155, .075, .15), .85 * smoothstep(38., 330., hz));\n#include <opaque_fragment>'); }; m.land.material = haze;
      for (const q of [m.mus.material, haze]) q.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -WL + .01)];      // المغمور في الماء لا يُرسم، فيظهر الانعكاس وحده
      const trees = flat(c, { side: THREE.DoubleSide }); W.add(m.mus, m.land); solid.push(m.mus, m.land);
      for (const k in g){ const I = new THREE.InstancedMesh(m[k].geometry, trees, g[k].length), M = new THREE.Matrix4(); g[k].forEach((e, i) => I.setMatrixAt(i, M.fromArray(e))); I.computeBoundingSphere(); I.name = k; W.add(I); solid.push(I); if (k.startsWith('camel')) (this.camels ||= []).push([I, g[k].map(e => new THREE.Matrix4().fromArray(e))]); }
      // المشربية: خشب مخرّم يظهر النور من ورائه
      lat.wrapS = lat.wrapT = THREE.RepeatWrapping; const p = m.lattice.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++){ uv[i * 2] = (p.getX(i) - AX) / 7.2; uv[i * 2 + 1] = -p.getY(i) / 7.2; } m.lattice.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.lattice.material = new THREE.MeshBasicMaterial({ color: '#3a1f0c', alphaMap: lat, alphaTest: .45, side: THREE.DoubleSide, toneMapped: false }); W.add(m.lattice);
      // انعكاس المكان في الماء، ثم الماء فوقه
      // ما تحت الماء من الأرض يُقص من الانعكاس، وإلا ظهر فوق السطح مقلوبًا
      const cut = [new THREE.Plane(new THREE.Vector3(0, -1, 0), WL)], under = new Map([m.mus.material, haze, trees].map(q => { const c = q.clone(); c.onBeforeCompile = q.onBeforeCompile; c.customProgramCacheKey = () => 'r' + q.uuid; c.clippingPlanes = cut; return [q, c]; })); const R = new THREE.Group(); R.name = 'انعكاس'; R.scale.set(S, -S, S); R.position.set(-AX * S, 2 * WL + Y0 * S, 0); for (const o of solid){ const q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, under.get(o.material), o.count) : new THREE.Mesh(o.geometry, under.get(o.material)); if (o.isInstancedMesh){ q.instanceMatrix = o.instanceMatrix; q.computeBoundingSphere(); } R.add(q); } root.add(R);
      const dir = new THREE.Vector3(-.03, .6, -1).normalize(); root.add(water(dir)); root.add(sky({ stops: [[0, '#f08a4b'], [.045, '#d9627a'], [.12, '#7d4fa0'], [.27, '#2f3d92'], [.52, '#141f5e'], [1, '#080e30']], moon: { dir, size: .052, map: moon }, stars: 1.1, mirror: true }));
      const L = []; for (const i of [0, 2, 4, 6, 8]){ const f = i / 8, y = -15.6 * f, z = 3.26 + (-4.3 - 3.26) * f; for (const s of [-1, 1]) L.push([X(AX + s * 2.78), Y(z + .45), Z(y - .1), 1.1]); } for (const y of [-20.1, -25.9, -31.7]) for (const s of [-1, 1]) L.push([X(AX + s * 1.8), Y(-4.95 + .4), Z(y), .9]); root.add(glows(L, { size: 1.15, power: .55 }));
      root.add(glows([[0, Y(5.2), Z(3.6), 1]], { size: 7, power: .32, color: '#ffb15a' }));
      const d = portal({ to: 'lobby', title: 'ادخل المتحف', w: 2.86, h: 4.2, plate: false }); d.position.set(0, TOP, Z(3.9)); d.userData.near = 2.05; root.add(d); this.doors = [d];
    },
    targets(){ return this.doorMeshes; },
    // قافلة بعيدة تسير ببطء على الأفق
    update(dt, t){ const M = new THREE.Matrix4(), T = new THREE.Matrix4(); for (const [I, E] of this.camels || []){ E.forEach((e, i) => { T.makeTranslation(((t * .35 + i * 3) % 46) - i * 3, .1 * Math.sin(t * 2.4 + i * 2), 0); I.setMatrixAt(i, M.multiplyMatrices(T, e)); }); I.instanceMatrix.needsUpdate = true; } },
    sounds(A){ A.bed({ freq: 330, q: .4, gain: .06, rate: .09, sway: .8 }); A.bed({ freq: 900, q: .5, gain: .07, rate: .3, sway: .5, pos: [-5, -.2, 18], ref: 2 }); A.bed({ freq: 900, q: .5, gain: .07, rate: .27, sway: .5, pos: [6, -.2, 14], ref: 2 }); for (const p of [[14, 0, 8], [-16, 0, 4], [10, 0, 24]]) A.crickets(p); for (const y of [-20, -31]) A.crackle([1.4, .4, -y * S], .05); A.hum([82.4, 123.5], .008); }
  };
}
function water(dir){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(150, 88).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { t: time, m: { value: dir } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 m; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec3 e = cameraPosition - w; float d = length(e); e /= d; vec2 q = w.xz; float s = smoothstep(70., 8., d); vec2 r = vec2(n(q * vec2(1.1, 2.6) + t * vec2(.22, .5)) + .5 * n(q * vec2(3.1, 6.) - t * vec2(.3, .7)), n(q * vec2(1.3, 2.4) - t * vec2(.26, .4)) + .5 * n(q * vec2(2.7, 5.4) + t * vec2(.4, .6))) - .75; vec3 N = normalize(vec3(r.x * .11 * s, 1., r.y * .16 * s));
        float f = .04 + .96 * pow(1. - max(dot(e, N), 0.), 5.), a = 1. - clamp(f * 1.5 + .2, 0., .86); vec3 c = vec3(.012, .022, .06) + vec3(.05, .04, .1) * f; float g = pow(max(dot(reflect(-e, N), m), 0.), 420.); a = clamp(a + (r.x + r.y) * .22 * s * (1. - f), .08, .95); c += vec3(.8, .85, 1.) * g * 1.2; gl_FragColor = vec4(c, min(1., a + g)); }` })); m.position.set(-AX * S, WL, -(-22.5) * S); m.renderOrder = 1; m.name = 'ماء'; return m;
}
