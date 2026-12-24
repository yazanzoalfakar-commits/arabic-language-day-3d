// سينما الضاد: مقاعد يُجلس عليها، وشاشة منحنية يُعرض عليها الموشح والنونية، ونور الشاشة يصل إلى المقاعد
import * as THREE from 'three';
import { projector, sign, MUWASHAH, NUNIYYA } from '../film.js';
import { model, texture, grab, portal, glows, dust, V, time, clamp, lerp, ease, canvas, small } from '../kit.js';

const A = 17.8 / 9.25, ROWS = [[9, -.35], [7.35, .05], [5.7, .5], [4.05, 1], [2.4, 1.55], [.75, 2.1], [-1.2, 2.5]], Y0 = 2.5, CY = 22;
// أرض مدرجة مقوّسة: لكل صف ارتفاعه، وبين المقاعد ممران
function floorAt(x, z){ const y = -z, r = Math.hypot(x, CY - y), a = Math.atan2(x, CY - y); for (const [q, h] of ROWS){ const r0 = CY - q; if (r >= r0 - .75 && r < r0 + 1.05) return { r, a, r0, h: h - Y0 }; } return { r, a, r0: null, h: (r < 14 ? -.4 : 2.5) - Y0 }; }
const FLAT = `vec3 dec(vec3 t){ vec3 x = min(pow(t, vec3(2.2)), vec3(.985)); return x/(1. - x); } vec3 film(vec3 x){ x = max(x, 0.); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }`;
export function cinemaPlace(){
  const U = { lamp: { value: 1 }, glow: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } };
  let seats = null, API = null, show = null, button = null, picks = [];
  return { key: 'cinema', title: 'سينما الضاد', files: ['assets/cinema.glb', 'assets/cinema.json', 'assets/cinema-room-lamp.webp', 'assets/cinema-room-screen.webp', 'assets/cinema-seat-lamp.webp', 'assets/cinema-seat-screen.webp'], spawn: { x: 0, z: 1.75, yaw: 0, pitch: .04 },
    walk(x, z){ const y = -z; if (Math.abs(x) > 8.6 || y < -2.75 || y > 10.5) return null; const f = floorAt(x, z); if (y < -.3 && f.r0 !== CY - .75 || f.h > -.02) return f.h; if (f.r0 === null) return Math.abs(x) < 7 ? f.h : null;
      // داخل الصف: أمام المقاعد ممر ضيق، والممران بين الكتل مفتوحان
      if (Math.abs(f.a) > .6) return null; if (Math.abs(Math.abs(f.a) - .3) < .3 / f.r) return f.h; const q = f.r - f.r0; return q < -.27 ? f.h : null; },
    base: () => -3, surface: (x, z) => 'carpet', hop: () => true,
    async build(root, api){
      API = api; const names = ['room-lamp', 'room-screen', 'seat-lamp', 'seat-screen']; const [m, info, ...T] = await Promise.all([model('cinema'), grab('assets/cinema.json' + V).then(b => JSON.parse(new TextDecoder().decode(b))), ...names.map(n => texture(`assets/cinema-${n}.webp`, { srgb: false }))]);
      const W = new THREE.Group(); W.position.y = -Y0; root.add(W); const duo = (a, b, k = 1) => new THREE.ShaderMaterial({ uniforms: { a: { value: a }, b: { value: b }, k: { value: k }, ...U }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }', fragmentShader: `varying vec2 u; uniform sampler2D a, b; uniform float lamp, glow, k; uniform vec3 tint; ${FLAT} void main(){ vec3 c = dec(texture2D(a, u).rgb) * lamp * 1.7 + dec(texture2D(b, u).rgb) * tint * glow; gl_FragColor = vec4(pow(film(c * 1.35 * k), vec3(1. / 2.2)), 1.); }` });
      m.room.material = duo(T[0], T[1]); W.add(m.room); const M = new THREE.Matrix4(); seats = new THREE.InstancedMesh(m.seat.geometry, duo(T[2], T[3]), info.seat.length); info.seat.forEach((e, i) => seats.setMatrixAt(i, M.fromArray(e))); seats.computeBoundingSphere(); seats.name = 'مقاعد'; W.add(seats);
      // هدف بسيط لكل مقعد: يُشار إليه فيجلس الزائر
      const hit = new THREE.InstancedMesh(new THREE.BoxGeometry(.72, .95, .72).translate(0, .75, 0), new THREE.MeshBasicMaterial({ visible: false }), info.seat.length); info.seat.forEach((e, i) => hit.setMatrixAt(i, M.fromArray(e))); hit.computeBoundingSphere(); hit.visible = false; hit.userData.act = { kind: 'seat', run: h => this.sit(info.seat[h.id]) }; hit.name = 'أهداف المقاعد'; W.add(hit); hit.updateMatrixWorld(true); this.hit = hit; this.seats = info.seat;
      // الشاشة
      const g = m.screen.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2), t0 = 34 * Math.PI / 180; for (let i = 0; i < p.count; i++){ uv[i * 2] = Math.atan2(p.getX(i), -p.getZ(i) + 1) / t0 / 2 + .5; uv[i * 2 + 1] = (p.getY(i) - 1.75) / 9.25; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      show = projector({ films: [MUWASHAH, NUNIYYA], api, aspect: A, places: [[-4.5, 3, -12], [4.5, 3, -12]], label: t => { button?.userData.write(t, true); picks.forEach(b => b.userData.write(b.userData.film.short, b.userData.film === show.film)); } }); this.show = show; m.screen.material = show.material; m.screen.name = 'الشاشة'; m.screen.userData.act = { kind: 'screen', run: () => this.toggle() }; W.add(m.screen); this.screen = m.screen;
      const d = portal({ to: 'lobby', title: 'العودة إلى البهو', w: 1.9, h: 2.8, arch: false }); d.position.set(0, 0, 3.36); d.rotation.y = Math.PI; d.userData.near = 1.0; d.userData.plate.position.z = .2; d.userData.plate.position.y += .22; root.add(d); this.doors = [d];
      // زر التشغيل على حامل أمام المنصة
      button = sign(.62, () => this.toggle(), canvas); button.position.set(.95, 1.02, -.25); button.rotation.set(-.45, 0, 0); button.name = 'زر العرض'; root.add(button); picks = [MUWASHAH, NUNIYYA].map((f, i) => { const b = sign(.5, () => this.pick(f), canvas); b.userData.film = f; b.position.set(-.62 - i * .56, 1.02, -.25); b.rotation.x = -.45; root.add(b); return b; }); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 8), new THREE.MeshBasicMaterial({ color: '#7a5a28', toneMapped: false })); pole.position.set(.95, .5, -.29); root.add(pole); const p2 = pole.clone(); p2.position.x = -.9; root.add(p2); this.posts = [button, ...picks, pole, p2]; await show.load(MUWASHAH);
      root.add(dust(small ? 40 : 80, 7, 5, { power: .3 })); this.lampGlow = glows([-1, 1].flatMap(s => [0, 1, 2, 3].map(i => [s * 13.5, 3.5 - Y0, -(9 - 4.7 * i), 1.2])), { size: .9, power: .5 }); root.add(this.lampGlow);
    },
    targets(){ return [...this.doorMeshes, ...(API.xr ? [button, ...picks] : []), this.screen, this.hit]; },
    sit(e){ const x = e[12], z = e[14], y = e[13] - Y0, r = CY + z, a = Math.atan2(x, r), k = (r - .58) / r; API.player.sit({ x: x * (r - .02) / r, z: z, y: y, yaw: Math.atan2(x, 12.6 + z) * .9, pitch: .12, exit: [Math.sin(a) * (Math.hypot(x, r) - .5), Math.cos(a) * (Math.hypot(x, r) - .5) - CY] }); if (!show.lit) show.play(); },
    // يبدّل الفيلم ويشغّله في الحال
    async pick(f){ if (show.film !== f){ show.pause(); await show.load(f).catch(e => console.warn('الفيلم', e.message)); } show.play(); }, toggle(){ show.toggle(); }, get audioEl(){ return show?.el; }, hide(h){ if (h) show?.pause(); },
    hud(){ return show?.film ? [[show.label, () => this.toggle()], ...picks.map(b => b.userData.film).filter(f => f !== show.film).map(f => ['شاهد ' + f.short, () => this.pick(f)])] : []; },
    update(dt, t){
      this.posts.forEach(o => { o.visible = API.xr; });          // بلا نظارة تكفي أزرار الشاشة
      const r = show.update(dt, t); U.tint.value.fromArray(r.tint); U.glow.value = r.on * 3; U.lamp.value = lerp(1, .16, r.lit || 0); this.lampGlow.material.uniforms.a.value = lerp(.5, .16, r.lit || 0);
    },
    sounds(A){ A.bed({ freq: 150, gain: .03, rate: .05 }); }, dispose(){ show?.dispose(); button = null; }
  };
}
