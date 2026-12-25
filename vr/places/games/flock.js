// سرب الحروف: كل حرف طائر له جناحان من ورق. السرب كله نداء رسم واحد، وظله على الأرض نداء ثانٍ
import * as THREE from 'three';
import { clamp, lerp, TAU, time } from '../../kit.js';
import { geo, COL, LIGHT, SUN } from './kit.js';
export const AB = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي؟', NAME = ['ألف', 'باء', 'تاء', 'ثاء', 'جيم', 'حاء', 'خاء', 'دال', 'ذال', 'راء', 'زاي', 'سين', 'شين', 'صاد', 'ضاد', 'طاء', 'ظاء', 'عين', 'غين', 'فاء', 'قاف', 'كاف', 'لام', 'ميم', 'نون', 'هاء', 'واو', 'ياء', ''];
export const TOWER = { h: 4.7, r0: 1.28, r1: .74, rows: 7, n: 14, r: y => lerp(1.28, .74, y / 4.7), ledge(k, i){ const y = .92 + k * .56, a = (i + (k % 2) * .5) * TAU / 14, r = TOWER.r(y) + .15; return new THREE.Vector3(Math.sin(a) * r, y + .17, Math.cos(a) * r); } };
const tint = [COL.teal, COL.coral, COL.saf, COL.ind, COL.plum], Z = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), D = new THREE.Vector3();
export function createFlock(list, { calm = false } = {}){
  const N = list.length, P = [], Nn = [], C = [], A = [], I = [];
  const put = (g, id, part, side = 1) => { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, x = g.index; for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c ? c.getX(i) : 1); A.push(id, part, side); } for (let i = 0; i < x.count; i++) I.push(x.getX(i) + b); };
  list.forEach((b, i) => { put(geo('L' + String(AB.indexOf(b.ch)).padStart(2, '0')), i, 0); put(geo('wing'), i, 1, 1); put(geo('wing'), i, 1, -1); put(geo('tail'), i, 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('ao', new THREE.Float32BufferAttribute(C, 1)); g.setAttribute('b', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const data = new Float32Array(N * 16), tex = new THREE.DataTexture(data, 4, N, THREE.RGBAFormat, THREE.FloatType), U = { T: { value: tex } };
  // سطور الصورة: الموضع والحجم، الدوران، (رفرفة، تأخر الطرف، طي، توهج)، اللون
  const VS = `attribute float ao; attribute vec3 b; uniform highp sampler2D T; varying vec3 n, k; varying float a, gl, w; vec3 rot(vec4 q, vec3 p){ return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
    vec4 bird(){ int i = int(b.x + .5); vec4 t0 = texelFetch(T, ivec2(0, i), 0), q = texelFetch(T, ivec2(1, i), 0), s = texelFetch(T, ivec2(2, i), 0), c = texelFetch(T, ivec2(3, i), 0); vec3 p = position; n = normal; k = c.rgb; w = 0.; a = ao; gl = s.w;
      if (b.y > .5 && b.y < 1.5){ float u = p.x, r = s.x + s.y * u; w = 1. - .16 * smoothstep(.55, 1., u); p.x *= mix(1.25, .42, s.z); p.y = p.y * mix(1.2, .95, s.z) - s.z * u * .30; p.z -= s.z * u * .34; float co = cos(r), si = sin(r); p = vec3(p.x * co - p.y * si * .35, p.y * mix(1., co, .3) + p.x * si, p.z); n = normalize(vec3(-si, co * .55, .75)); p.x = (p.x + .03) * b.z; n.x *= b.z; p += vec3(.10 * b.z, .20, -.12); a = 1. - .3 * (1. - smoothstep(0., .25, u)); }
      else if (b.y > 1.5){ w = .9; p += vec3(0., -.14, -.10); }
      n = rot(q, n); return vec4(t0.xyz + rot(q, p * t0.w), t0.w); }`;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `${VS} void main(){ vec4 p = bird(); gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz, 1.); }`,
    fragmentShader: `varying vec3 n, k; varying float a, gl, w; ${LIGHT} void main(){ vec3 m = normalize(n) * (gl_FrontFacing || w < .01 ? 1. : -1.), c = mix(k, mix(k, vec3(.96, .92, .83), .94), step(.01, w)); c = w > .01 ? mix(k, c, smoothstep(.83, .93, w)) : c; vec3 r = lit(c, m, a); if (w > .01) r += c * .55; gl_FragColor = vec4(out3(mix(r, c * 1.5 + .14, gl * (w > .01 ? .55 : 1.))), 1.); }` })); m.frustumCulled = false; m.name = 'سرب';
  // الظل: السرب نفسه مضغوط على الأرض في جهة الشمس، ولا يتراكب لأن العمق يُكتب
  const sh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthFunc: THREE.LessDepth, uniforms: U, vertexShader: `${VS} varying float o; void main(){ vec4 p = bird(); vec3 q = p.xyz - vec3(${(SUN.x / SUN.y).toFixed(3)}, 1., ${(SUN.z / SUN.y).toFixed(3)}) * (p.y - .014); o = smoothstep(6.6, 5.6, length(q.xz)) * smoothstep(6.5, 2., p.y) * step(.001, p.w); if (o < .01) q.y = -9.; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`, fragmentShader: 'varying float o; void main(){ gl_FragColor = vec4(.23, .12, .07, .20 * o); }' })); sh.frustumCulled = false; sh.renderOrder = 1; sh.name = 'ظل السرب';

  const birds = list.map((b, i) => { const c = new THREE.Color(b.color || tint[i % 5]); return Object.assign({ i, ch: b.ch, id: AB.indexOf(b.ch), hero: !!b.hero, pos: new THREE.Vector3(0, 6, 0), vel: new THREE.Vector3(), base: b.size || .30, s: 0, sTo: 1, glow: 0, glowTo: 0, fold: 0, ph: Math.random() * TAU, yaw: 0, bank: 0, pitch: 0, mode: 'free', to: new THREE.Vector3(), k: 5, max: 3.2, wait: Math.random() * 6, slot: null,
    o: { a: Math.random() * TAU, w: (.14 + Math.random() * .10) * (i % 7 ? 1 : -1), r: 2.2 + Math.random() * 2.9, y: 2.75 + Math.random() * 2.1, n: Math.random() * 99 }, color: c,
    go(p, k = 5, max = 4){ this.mode = 'go'; this.to.copy(p); this.k = k; this.max = max; this.fold1 = 0; return this; }, sit(p, k = 5, max = 4){ this.go(p, k, max); this.fold1 = 1; return this; }, free(){ this.mode = 'free'; this.glowTo = 0; this.fold1 = 0; this.slot = null; this.wait = 6 + Math.random() * 14; return this; }, near(d = .06){ return this.pos.distanceTo(this.to) < d; } }, {}); });
  const slots = []; for (let k = 0; k < TOWER.rows; k++) for (let i = 0; i < TOWER.n; i++) slots.push({ p: TOWER.ledge(k, i), b: null });
  const path = (b, t, v) => { const o = b.o, a = o.a + t * o.w, r = o.r + Math.sin(t * .31 + o.n) * .5; return v.set(Math.sin(a) * r, o.y + Math.sin(t * .47 + o.n * 2) * .34, Math.cos(a) * r); };
  let party = 0, center = new THREE.Vector3();
  const F = { mesh: m, shadow: sh, birds, get: ch => birds.find(b => b.ch === ch && !b.hero), count: N,
    party(p, d = 4){ party = d; center.copy(p); for (const b of birds) if (b.mode === 'free' || b.mode === 'rest'){ b.mode = 'free'; if (b.slot) b.slot.b = null; b.slot = null; } },
    free: (p, skip) => { let r = null, d = 99; for (const b of birds) if (!b.hero && (b.mode === 'free' || b.mode === 'rest') && b !== skip){ const q = b.pos.distanceTo(p); if (q < d){ d = q; r = b; } } return r; },
    settle(){ for (const b of birds){ if (b.mode === 'free') path(b, time.value, b.pos); b.s = b.sTo; } },
    update(dt, head){ const t = time.value; party = Math.max(0, party - dt);
      for (const b of birds){ Z.copy(b.pos); const T0 = b.to;
        if (b.mode === 'free'){ path(b, t, T0); if (party){ const a = b.o.a * 1.7 + t * 2.1; T0.set(center.x + Math.sin(a) * (1.9 + b.i % 4 * .35), center.y + 1.1 + (b.i % 5) * .32 + Math.sin(t * 3 + b.i) * .2, center.z + Math.cos(a) * (1.9 + b.i % 4 * .35)); }
          b.wait -= dt; if (b.wait < 0 && !b.hero && !party){ const s = slots[Math.random() * slots.length | 0]; if (!s.b){ s.b = b; b.slot = s; b.mode = 'rest'; b.wait = 7 + Math.random() * 16; } else b.wait = 1; } b.k = 1.7; b.max = party ? 6 : 2.6; b.fold1 = 0; }
        else if (b.mode === 'rest'){ T0.copy(b.slot.p); b.k = 3; b.max = 2.4; b.fold1 = 1; b.wait -= dt; if (b.wait < 0){ b.slot.b = null; b.free(); } }
        if (b.mode === 'shot'){ if (b.fly(dt) && b.mode === 'shot') b.mode = 'done'; }
        else if (b.mode === 'held') b.pos.lerp(T0, 1 - Math.exp(-dt * 26));
        else if (b.mode !== 'done' && b.mode !== 'still'){ D.subVectors(T0, b.pos); const d = D.length(), v = Math.min(b.max, d * b.k); if (d > 1e-4){ D.multiplyScalar(v / d); if (d > .5 && b.mode !== 'free') D.y += Math.sin(t * 4 + b.i) * .12; } b.vel.lerp(D, 1 - Math.exp(-dt * 7)); b.pos.addScaledVector(b.vel, dt); }
        const vx = (b.pos.x - Z.x) / Math.max(dt, .004), vy = (b.pos.y - Z.y) / Math.max(dt, .004), vz = (b.pos.z - Z.z) / Math.max(dt, .004), sp = Math.hypot(vx, vy, vz), yaw = Math.atan2(head.x - b.pos.x, head.z - b.pos.z), side = vx * Math.cos(yaw) - vz * Math.sin(yaw);
        // الوجه إلى الزائر دائمًا، فلا يُقرأ حرف معكوسًا
        let dy = yaw - b.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); b.yaw += dy * (1 - Math.exp(-dt * 8)); b.bank += (clamp(-side * .22, -.55, .55) - b.bank) * (1 - Math.exp(-dt * 6)); const land = b.fold1 && b.mode !== 'held' && b.mode !== 'shot' && sp < .35 ? .62 : 0, e = 1 - Math.exp(-dt * 7); b.fold += (land - b.fold) * e; b.s += (b.sTo - b.s) * (1 - Math.exp(-dt * 11)); b.glow += (b.glowTo - b.glow) * (1 - Math.exp(-dt * 12));
        b.ph += dt * (b.mode === 'held' ? 7 : lerp(9 + Math.min(9, sp * 2.4 + Math.max(0, vy) * 4), 2.2, b.fold)); const amp = lerp(b.mode === 'held' ? .22 : .62, .05, b.fold), hop = b.fold > .55 && calm === false ? Math.max(0, Math.sin(t * 1.3 + b.i * 2.1) - .93) * .5 : 0, f = Math.sin(b.ph), j = b.i * 16;
        E.set(clamp(-vy * .05, -.2, .2), b.yaw, b.bank + (b.wob || 0)); Q.setFromEuler(E); data[j] = b.pos.x; data[j + 1] = b.pos.y + hop - f * amp * .03; data[j + 2] = b.pos.z; data[j + 3] = Math.max(0, b.s * b.base); data[j + 4] = Q.x; data[j + 5] = Q.y; data[j + 6] = Q.z; data[j + 7] = Q.w; data[j + 8] = lerp(.18 + f * amp, .30, b.fold); data[j + 9] = -Math.cos(b.ph) * amp * .75; data[j + 10] = b.fold; data[j + 11] = b.glow; b.color.toArray(data, j + 12); }
      tex.needsUpdate = true; } };
  return F;
}
