// الزائر: المشي والانتقال والالتفات، بالنظارة وبلوحة المفاتيح والماوس وباللمس، ومنع عبور الجدران
import * as THREE from 'three';
import { clamp, lerp } from './kit.js';
import { createHands } from './hands.js';

const UP = new THREE.Vector3(0, 1, 0), WALK = 1.9, EYE = 1.62, SEAT = 1.2, STEP = Math.PI / 6, SPIN = 1.9, STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
// يقترب من هدفه بنعومة، وبالسرعة نفسها مهما كان عدد الإطارات
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), COS = [], SIN = []; for (let i = 0; i < 16; i++){ COS.push(Math.cos(i * Math.PI / 8)); SIN.push(Math.sin(i * Math.PI / 8)); }
export function createPlayer({ renderer, scene, camera, canvas, audio, act, menu, over }){
  const rig = new THREE.Group(); rig.add(camera); scene.add(rig); camera.position.set(0, EYE, 0); camera.rotation.order = 'YXZ';
  let place = null, yaw = 0, pitch = 0, floor = 0, lift = 0, boost = null, frozen = true, seat = null, eye = EYE;
  // yawT وpitchT: إلى أين ينظر. spin: ما بقي من دفعة السحب. vx وvz: سرعة المشي. glide: ما بقي من لفة الخطوة. rate: سرعة اللف المتصل في النظارة
  let yawT = 0, pitchT = 0, spin = 0, tilt = 0, vx = 0, vz = 0, glide = 0, rate = 0, steps = false; try { steps = localStorage.getItem('dad-turn') === 'step'; } catch (_){} const head = new THREE.Vector3(), last = new THREE.Vector3(), dir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), Q = new THREE.Quaternion();
  const xr = () => renderer.xr.isPresenting;

  /* ── ستارة التعتيم، وتظليل الأطراف أثناء المشي بالعصا ── */
  const shell = (frag, r, order) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform float k; void main(){ ' + frag + ' }' })); m.renderOrder = order; m.frustumCulled = false; m.visible = false; camera.add(m); return m; };
  const veil = shell('gl_FragColor = vec4(.018, .025, .07, k);', .25, 1000), edge = shell('float a = -normalize(d).z; gl_FragColor = vec4(.01, .015, .045, k * smoothstep(.93, .66, a));', .3, 990); veil.name = edge.name = 'ستارة'; let veilTo = 1, veilK = 1, edgeTo = 0, bump = 0;

  /* ── مؤشر الهبوط: حلقة على الأرض وقوس من اليد ── */
  const ring = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: '#ffd79a', transparent: true, opacity: .95, depthWrite: false, toneMapped: false }); ring.add(new THREE.Mesh(new THREE.RingGeometry(.2, .245, 40).rotateX(-Math.PI / 2), rm), new THREE.Mesh(new THREE.CircleGeometry(.05, 20).rotateX(-Math.PI / 2), rm)); ring.visible = false; ring.children.forEach(c => { c.renderOrder = 8; }); scene.add(ring);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff1cf', depthTest: false, transparent: true, toneMapped: false })); dot.renderOrder = 9; dot.visible = false; scene.add(dot);
  const SEG = 24, hands = [0, 1, 2, 3].map(i => { const c = renderer.xr.getController(i), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 6), 3)); const idx = []; for (let j = 0; j < SEG - 1; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); g.setIndex(idx); const l = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd08a', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false })); l.frustumCulled = false; l.visible = false; l.renderOrder = 8; scene.add(l);
    const grip = new THREE.Object3D(), gs = renderer.xr.getControllerGrip(i); gs.add(grip); rig.add(c, gs);
    const h = { c, l, grip, src: null, hit: null, i, snap: true, tele: false, btn: false };
    c.addEventListener('connected', e => { h.src = e.data; }); c.addEventListener('disconnected', () => { h.src = null; h.hit = null; l.visible = false; });
    // «select» تأتي من زناد يد التحكم، ومن قرصة اليد، ومن النظر والقرصة في آبل فيجن برو
    c.addEventListener('select', () => { if (frozen) return; aim(h); use(h.hit); }); return h; });
  const flesh = createHands(renderer, rig, hands);
  const ray = new THREE.Raycaster();
  const ground = (x, z) => place ? place.walk(x, z) : null;
  // هل بين الزائر والهدف جدار أو معروض؟ فلا يقفز من خلفه
  function clear(x, z){ const n = Math.max(2, Math.ceil(Math.hypot(x - head.x, z - head.z) / .22)); let miss = 0; for (let i = 1; i <= n; i++){ if (ground(lerp(head.x, x, i / n), lerp(head.z, z, i / n)) === null) miss++; } return miss === 0 || place.hop?.(head, x, z); }
  const open = (o, d, L) => { for (let i = .25; i < L; i += .25){ const y = ground(o.x + d.x * i, o.z + d.z * i); if (y !== null && o.y + d.y * i < y - .03) return false; } return true; };      // لا يُضغط شيء من وراء الأرض
  // ما يُضغط في المكان يُجمع مرة في الإطار، لا مرة لكل يد
  let tick = 0, tickT = -1, list = []; const targets = () => { if (tickT !== tick){ tickT = tick; list = over?.() || place?.targets?.() || []; } return list; };
  // إلى أين يشير الشعاع: شيء يُضغط، أو موضع على الأرض. path: نقاط القوس، محفوظة لا تُصنع من جديد
  const pt = new THREE.Vector3(), pv = new THREE.Vector3();
  function trace(o, d, arc, path){
    ray.set(o, d); ray.far = 30; const T = targets(), hit = T.length ? ray.intersectObjects(T, false)[0] : null, a = hit?.object.userData.act; let g = null; const p = pt.copy(o), v = pv.copy(d).multiplyScalar(arc ? 7.5 : 12), n = arc ? 60 : 160, dt = arc ? .03 : .008; let px, py, pz;
    if (path){ path.n = 0; path[path.n++].copy(p); }
    for (let i = 0; i < n; i++){ px = p.x; py = p.y; pz = p.z; p.addScaledVector(v, dt); if (arc) v.y -= 9.8 * dt; if (path && i % 2) path[path.n++].copy(p); const y = ground(p.x, p.z), low = y === null ? place?.base?.(p.x, p.z) ?? rig.position.y - 3 : y; if (p.y <= low){ if (y !== null && py > y - .4){ const k = clamp((py - y) / Math.max(1e-4, py - p.y)), x = lerp(px, p.x, k), z = lerp(pz, p.z, k); if (ground(x, z) !== null && clear(x, z)) g = new THREE.Vector3(x, y, z); } break; } }
    const gd = g ? g.distanceTo(o) : Infinity; // القوس يهبط قبل الجدار، فإن أصاب الشعاع المستقيم معروضًا أو بابًا فهو المقصود
    if (a && (arc ? open(o, d, hit.distance - .4) : hit.distance < gd + .3)) return { act: a, point: hit.point, dist: hit.distance, uv: hit.uv, id: hit.instanceId, object: hit.object }; return g ? { ground: g, dist: gd } : null;
  }
  const O = new THREE.Vector3(), D = new THREE.Vector3();
  function aim(h){ O.setFromMatrixPosition(h.c.matrixWorld); D.set(0, 0, -1).transformDirection(h.c.matrixWorld); const free = h.src && h.src.targetRayMode !== 'tracked-pointer'; h.path = free ? null : h.arc ||= Object.assign(Array.from({ length: 34 }, () => new THREE.Vector3()), { n: 0 }); h.hit = trace(O, D, !free, h.path); return h.hit; }
  function use(t){ if (!t || frozen) return; if (t.act) act(t.act, t); else if (t.ground) jump(t.ground); }
  let jumping = false;
  function jump(p){ if (jumping) return; if (!xr()){ stand(); headWorld(); auto = { P: route(p.x, p.z), i: 0, t: 0, still: 0 }; return; } jumping = true; stand(); halt(); veilTo = 1; setTimeout(() => { headWorld(); rig.position.x += p.x - head.x; rig.position.z += p.z - head.z; settle(p.y); audio.step(place.surface?.(p.x, p.z)); veilTo = 0; jumping = false; }, 130); }
  const halt = () => { vx = vz = spin = tilt = glide = rate = 0; auto = null; };
  // الطريق: خط مستقيم إن خلا، وإلا فأقصر مسار على شبكة صغيرة، ثم يُشدّ فلا يبقى فيه إلا الانعطافات
  let shut = []; const road = (x, z) => { for (const d of shut) if (Math.hypot(x - d.x, z - d.z) < d.r) return null; return ground(x, z); };          // shut: أبواب يمر الطريق بعيدًا عنها، فلا يخرج من المكان وهو يلفّ حول شيء
  function line(ax, az, bx, bz){ const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .14)); let y0 = ground(ax, az) ?? floor; for (let i = 1; i <= n; i++){ const y = road(lerp(ax, bx, i / n), lerp(az, bz, i / n)); if (y === null || Math.abs(y - y0) > .62) return false; y0 = y; } return true; }
  function route(x, z){
    const end = [{ x, z }], ox = head.x, oz = head.z; shut = (place.doors || []).flatMap(g => { g.getWorldPosition(tmp); const n = g.userData.near || .95, e = Math.min(Math.hypot(tmp.x - x, tmp.z - z), Math.hypot(tmp.x - ox, tmp.z - oz)); return e > n ? [{ x: tmp.x, z: tmp.z, r: Math.min(n + .25, e - .02) }] : []; }); if (line(ox, oz, x, z)) return end;
    // شبكة واسعة أولًا، فإن لم تصل فأدقّ منها: قد يكون بينهما ممر ضيق كما بين صفوف المقاعد
    const wide = search(x, z, .3, 6), off = r => Math.hypot(r.P.at(-1).x - x, r.P.at(-1).z - z); if (wide.got || off(wide) < .35) return wide.P;
    const fine = search(x, z, .15, 7); return fine.got || off(fine) < off(wide) ? fine.P : wide.P;
  }
  function search(x, z, C, room){
    const end = [{ x, z }], ox = head.x, oz = head.z, M = Math.ceil(Math.min(17, Math.hypot(x - ox, z - oz) + room) / C), W = M * 2 + 1, G = new Float64Array(W * W).fill(Infinity), H = new Float32Array(W * W).fill(NaN), from = new Int32Array(W * W).fill(-1), heap = [], at = k => [ox + (k % W - M) * C, oz + ((k / W | 0) - M) * C], far = k => { const [a, b] = at(k); return Math.hypot(a - x, b - z); };
    const push = (k, f) => { let i = heap.length; heap.push([f, k]); while (i){ const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; heap[p] = [f, k]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length){ let i = 0; heap[0] = l; for (;;){ let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; heap[c] = l; i = c; } } return r; };
    const s = M * W + M; G[s] = 0; H[s] = floor; push(s, far(s)); let got = -1, n = 0, best = s;
    while (heap.length && n < 24000){ const [f, k] = pop(); if (f > G[k] + far(k) + 1e-4) continue; n++; if (far(k) < far(best)) best = k; if (far(k) < C * 1.2){ const [a, b] = at(k); if (line(a, b, x, z)){ got = k; break; } } const i = k % W, j = k / W | 0; for (let q = 0; q < 8; q++){ const a = i + [1, 1, 0, -1, -1, -1, 0, 1][q], b = j + [0, 1, 1, 1, 0, -1, -1, -1][q]; if (a < 0 || b < 0 || a >= W || b >= W) continue; const m = b * W + a, g = G[k] + (q & 1 ? 1.4142 : 1) * C; if (g >= G[m] - 1e-6) continue; if (H[m] !== H[m]){ const [u, w] = at(m); H[m] = road(u, w) ?? 1e6; } if (Math.abs(H[m] - H[k]) > .62) continue; G[m] = g; from[m] = k; push(m, g + far(m)); } }
    const found = got >= 0, P = found ? [{ x, z }] : []; if (!found) got = best; if (got === s) return { P: end, got: found };          // بقعة لا طريق إليها: يذهب إلى أقرب موضع منها
    for (let k = got; k !== s && k >= 0; k = from[k]){ const [a, b] = at(k); P.push({ x: a, z: b }); } P.push({ x: ox, z: oz }); P.reverse();
    const out = []; for (let i = 0; i < P.length - 1;){ let j = P.length - 1; while (j > i + 1 && !line(P[i].x, P[i].z, P[j].x, P[j].z)) j--; out.push(P[j]); i = j; } return { P: out, got: found };
  }
  function settle(y){ floor = y; rig.position.y = y + lift; rig.updateMatrixWorld(true); headWorld(); last.copy(head); foot.copy(head); }
  function headWorld(){ camera.updateWorldMatrix(true, false); return head.setFromMatrixPosition(camera.matrixWorld); }

  /* ── خطوة مع الانزلاق على الجدار: يُحسب اتجاه الجدار من حوله، فيمشي بمحاذاته بلا ارتجاف ── */
  const free = (x, z) => { const y = ground(x, z); return y !== null && Math.abs(y - floor) < .62 ? y : null; };
  function shift(x, z, y){ rig.position.x += x; rig.position.z += z; head.x += x; head.z += z; floor = y; last.copy(head); }
  function move(dx, dz){
    let y = free(head.x + dx, head.z + dz); if (y !== null){ shift(dx, dz, y); return 1; } const L = Math.hypot(dx, dz), r = Math.max(.12, L * 1.3), shutAt = a => free(head.x + Math.cos(a) * r, head.z + Math.sin(a) * r) === null; let nx = 0, nz = 0, was = shutAt(0);
    for (let i = 1; i <= 16; i++){ const b = i * Math.PI / 8, now = i === 16 ? shutAt(0) : free(head.x + COS[i] * r, head.z + SIN[i] * r) === null; let t = b; if (now !== was){ let u = b - Math.PI / 8, w = b; for (let k = 0; k < 6; k++){ const m = (u + w) / 2; if (shutAt(m) === was) u = m; else w = m; } t = (u + w) / 2; } const p = b - Math.PI / 8, from = was ? p : t, to = now ? b : t; if (was || now){ nx -= Math.sin(to) - Math.sin(from); nz -= Math.cos(from) - Math.cos(to); } was = now; }
    const l = Math.hypot(nx, nz); if (l < .01) return 0; nx /= l; nz /= l; const q = Math.min(0, dx * nx + dz * nz); dx -= q * nx; dz -= q * nz;
    for (const k of [1, .6, .3]) for (const e of [.0006, .003, .009, .02]){ const x = dx * k + nx * e, z = dz * k + nz * e; if ((y = free(head.x + x, head.z + z)) !== null){ shift(x, z, y); return L ? Math.hypot(dx, dz) * k / L : 1; } } return 0;
  }
  // لفة حول رأس الزائر نفسه، فلا ينزاح مكانه
  function spinRig(a){ const c = Math.cos(a), s = Math.sin(a), x = rig.position.x - head.x, z = rig.position.z - head.z; rig.rotation.y += a; rig.position.x = head.x + x * c + z * s; rig.position.z = head.z - x * s + z * c; }
  function turn(a){ if (xr()) glide += a; else { yawT += a; spin = 0; } }
  // ارتفاع الأرض تحت القدمين وما حولهما: الدرج يصير منحدرًا ناعمًا بدل القفز درجة درجة
  function level(){ let s = floor * 2, n = 2; for (let i = 0; i < 16; i += 2){ const y = free(head.x + COS[i] * .33, head.z + SIN[i] * .33); if (y !== null){ s += y; n++; } } return s / n; }

  /* ── الجلوس ── */
  function sit(s){ stand(); seat = s; halt(); const go = () => { headWorld(); if (xr()){ dir.set(0, 0, -1).applyQuaternion(camera.quaternion); rig.rotation.y = s.yaw - Math.atan2(-dir.x, -dir.z); rig.updateMatrixWorld(true); headWorld(); } else { yaw = yawT = s.yaw; pitch = pitchT = s.pitch || 0; } rig.position.x += s.x - head.x; rig.position.z += s.z - head.z; const h = xr() ? camera.position.y : EYE; boost = s.y + SEAT - h; rig.position.y = boost; rig.updateMatrixWorld(true); headWorld(); last.copy(head); }; veilTo = 1; setTimeout(() => { if (seat === s) go(); veilTo = 0; }, 200); }
  function stand(){ if (!seat) return; const s = seat; seat = null; boost = null; vx = vz = 0; const y = ground(s.exit[0], s.exit[1]) ?? 0; headWorld(); rig.position.x += s.exit[0] - head.x; rig.position.z += s.exit[1] - head.z; settle(y); }

  /* ── الحاسوب والجوال ── */
  const K = {}, ndc = new THREE.Vector2(); let drag = null, auto = null, stick = null, hover = null, mouse = null, fresh = false; const st = document.getElementById('stick'), knob = st.firstElementChild;
  const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  addEventListener('keydown', e => { if (typing(e) || frozen || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Key[WASDQE]|Arrow|Shift)/.test(e.code)){ if (!K[e.code] && (e.code === 'KeyQ' || e.code === 'KeyE')) turn(e.code === 'KeyQ' ? STEP : -STEP); K[e.code] = 1; if (!e.code.startsWith('Shift')) auto = null; if (e.code.startsWith('Arrow')) e.preventDefault(); } if (e.code === 'Enter' && (e.target === canvas || e.target === document.body)){ ndc.set(0, 0); ray.setFromCamera(ndc, camera); const t = trace(ray.ray.origin.clone(), ray.ray.direction.clone(), false); use(t); } });
  addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
  const pick = e => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); return trace(ray.ray.origin.clone(), ray.ray.direction.clone(), false); };
  canvas.addEventListener('pointerdown', e => { if (frozen) return; canvas.focus({ preventScroll: true }); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp, moved: false }; spin = tilt = 0; canvas.setPointerCapture(e.pointerId); });
  // الموضع يُحفظ هنا ويُسأل عمّا تحته مرة في الإطار، لا مع كل حركة صغيرة للفأرة
  canvas.addEventListener('pointermove', e => { if (frozen || xr()) return; if (!drag){ if (e.pointerType === 'mouse'){ mouse = { clientX: e.clientX, clientY: e.clientY }; fresh = true; } return; } if (drag.id !== e.pointerId) return; if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7){ drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; } if (!drag.moved) return;
    const s = THREE.MathUtils.degToRad(camera.fov) / innerHeight * 1.15, a = (e.clientX - drag.x) * s, b = (e.clientY - drag.y) * s, t = Math.max(.004, (e.timeStamp - drag.t) / 1000), k = Math.min(1, t * 22); yawT += a; pitchT = clamp(pitchT + b, -1.25, 1.25); spin += (a / t - spin) * k; tilt += (b / t - tilt) * k; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; });
  const up = e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (!d.moved || STILL || e.timeStamp - d.t > 70) spin = tilt = 0; else { spin = clamp(spin, -3.2, 3.2); tilt = clamp(tilt, -1.6, 1.6); } if (!d.moved && e.type === 'pointerup' && !frozen) use(pick(e)); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hover = mouse = null; });
  const pull = e => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); stick = [x / l, y / l]; knob.style.transform = `translate(${stick[0] * 36}px,${stick[1] * 36}px)`; auto = null; };
  st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); pull(e); }); st.addEventListener('pointermove', e => { if (stick) pull(e); }); for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { stick = null; knob.style.transform = ''; });

  /* ── كل إطار ── */
  const foot = new THREE.Vector3(); let hotDoor = null;
  let shown = false; function hoverOn(a){ const g = a?.kind === 'door' ? a.group || null : null; if (g !== hotDoor){ hotDoor?.userData.hot(false); g?.userData.hot(true); hotDoor = g; } }
  function update(dt){
    tick++; veilK += (veilTo - veilK) * (1 - Math.exp(-dt * (veilTo ? 22 : 8))); if (Math.abs(veilK - veilTo) < .004) veilK = veilTo; bump *= Math.exp(-dt * 5); veil.material.uniforms.k.value = Math.max(veilK, bump); veil.visible = veil.material.uniforms.k.value > .003;
    if (!place) return; const vr = xr(), on = !frozen; let f = 0, s = 0, run = 1, wx = 0, wz = 0, turning = 0; headWorld();
    if (vr){
      // حركة الزائر الحقيقية: إن دخل رأسه في جدار تراجع المكان معه، فلا يعبره
      if (on && !seat && !jumping){ const y = free(head.x, head.z); if (y === null){ rig.position.x += last.x - head.x; rig.position.z += last.z - head.z; head.x = last.x; head.z = last.z; bump = Math.min(.55, bump + .2); } else { floor = y; last.copy(head); } }
      let lean = 0; for (const h of hands){ const a = h.src?.gamepad?.axes, b = h.src?.gamepad?.buttons; if (!a || !on) continue; const x = a.length > 3 ? a[2] : a[0] || 0, y = a.length > 3 ? a[3] : a[1] || 0;
        if (h.src.handedness === 'left'){ const m = Math.hypot(x, y), q = clamp((m - .13) / .85); if (q){ const c = Math.pow(q, 1.35) / m; f = -y * c; s = x * c; } } else if (!steps){ const q = clamp((Math.abs(x) - .16) / .8); lean = -Math.sign(x) * Math.pow(q, 1.6); } else if (Math.abs(x) > .7){ if (h.snap){ h.snap = false; turn(-Math.sign(x) * STEP); } } else if (Math.abs(x) < .4) h.snap = true;
        const m = !!(b?.[4]?.pressed || b?.[5]?.pressed); if (m && !h.btn) menu(); h.btn = m; }
      rate = damp(rate, lean * SPIN, 13, dt); if (Math.abs(rate) < .004) rate = 0; let a = rate * dt; if (glide){ const g = Math.abs(glide) < .004 ? glide : glide * (1 - Math.exp(-dt * 24)); glide -= g; a += g; } if (a) spinRig(a); turning = Math.abs(rate) / SPIN;
      // جهة المشي من الرأس، وتبقى صحيحة حتى إن نظر إلى الأرض أو إلى السقف
      if (f || s){ dir.set(0, 0, -1).transformDirection(camera.matrixWorld); tmp.set(0, 1, 0).transformDirection(camera.matrixWorld); dir.addScaledVector(tmp, -dir.y); if (a){ const c = Math.cos(a), n = Math.sin(a), x = dir.x; dir.x = x * c + dir.z * n; dir.z = dir.z * c - x * n; } }
    } else {
      if (K.ArrowLeft || K.ArrowRight) rate = damp(rate, ((K.ArrowLeft || 0) - (K.ArrowRight || 0)) * 1.8, 9, dt); else rate = damp(rate, 0, 12, dt); if (on && Math.abs(rate) > .003) yawT += rate * dt;
      if (!drag && (spin || tilt)){ yawT += spin * dt; pitchT = clamp(pitchT + tilt * dt, -1.25, 1.25); const e = Math.exp(-dt * 5.2); spin *= e; tilt *= e; if (Math.abs(spin) + Math.abs(tilt) < .012) spin = tilt = 0; }
      const e = 1 - Math.exp(-dt * (drag ? 27 : 15)); yaw += (yawT - yaw) * e; pitch += (pitchT - pitch) * e; if (Math.abs(yawT - yaw) < 1e-5) yaw = yawT; camera.position.set(0, eye, 0); camera.rotation.set(pitch, yaw, 0);
      f = (K.KeyW || K.ArrowUp || 0) - (K.KeyS || K.ArrowDown || 0); s = (K.KeyD || 0) - (K.KeyA || 0); if (stick){ const m = Math.hypot(stick[0], stick[1]), c = m ? Math.pow(clamp((m - .06) / .94), 1.25) / m : 0; f = -stick[1] * c; s = stick[0] * c; } run = K.ShiftLeft || K.ShiftRight ? 1.8 : 1; dir.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      // المشي إلى حيث ضغط: يسرع إن بعُد، ويهدأ قبل أن يصل
      if (auto && on){ stand(); auto.t += dt; const P = auto.P; let g = P[auto.i], x = g.x - head.x, z = g.z - head.z, d = Math.hypot(x, z); if (d < .38 && auto.i < P.length - 1){ g = P[++auto.i]; x = g.x - head.x; z = g.z - head.z; d = Math.hypot(x, z); } let left = d; for (let i = auto.i; i < P.length - 1; i++) left += Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z);
        if (left < .06 || auto.t > 24 || auto.still > .35) auto = null; else { const v = Math.min(clamp(left * .7, WALK * 1.3, 4.2), Math.sqrt(5.6 * left)); wx = x / d * v; wz = z / d * v; } }
    }
    if ((f || s) && on){ if (seat) stand(); dir.y = 0; dir.normalize(); tmp.crossVectors(dir, UP); const l = Math.max(1, Math.hypot(f, s)), v = WALK * (vr ? 1 : 1.15) * run / l; wx = (dir.x * f + tmp.x * s) * v; wz = (dir.z * f + tmp.z * s) * v; }
    // السرعة تصعد وتهبط بنعومة. في النظارة أسرع استجابة، لأن البطء فيها يدوّخ
    if (on && !seat){ const k = vr ? 15 : wx || wz ? 10 : 13; vx = damp(vx, wx, k, dt); vz = damp(vz, wz, k, dt); const v = Math.hypot(vx, vz); if (v > .015){ const x = head.x, z = head.z; move(vx * dt, vz * dt); if (dt > 0){ const ax = (head.x - x) / dt, az = (head.z - z) / dt; if (Math.hypot(ax - vx, az - vz) > .05){ vx = damp(vx, ax, 24, dt); vz = damp(vz, az, 24, dt); } if (auto) auto.still = Math.hypot(ax, az) < .18 && auto.t > .3 ? auto.still + dt : 0; } } else if (!wx && !wz) vx = vz = 0; else if (auto) auto.still += dt; } else vx = vz = 0;
    const pace = Math.min(1, Math.hypot(vx, vz) / WALK); edgeTo = vr && on ? Math.max(pace * .92, turning * .8) : 0; const e = edge.material.uniforms.k; e.value += (edgeTo - e.value) * (1 - Math.exp(-dt * 9)); edge.visible = e.value > .01;
    if (!seat) rig.position.y = damp(rig.position.y, level() + lift, 10, dt); else rig.position.y = boost; rig.updateMatrixWorld(true); headWorld();
    if (!seat && on){ const d = Math.hypot(head.x - foot.x, head.z - foot.z); if (d > (vr ? .62 : .72)){ if (d < 2.5) audio.step(place.surface?.(head.x, head.z)); foot.copy(head); } }
    flesh.update(dt, vr);
    // المؤشرات
    let t = null; if (vr && on){ dot.visible = false; for (const h of hands){ const q = h.src && h.src.targetRayMode === 'tracked-pointer' && h.c.visible; h.l.visible = !!q; if (!q) continue; aim(h); draw(h); if (h.hit && (!t || h.hit.act)) t = h.hit; } }
    else { for (const h of hands) h.l.visible = false; if (on && !drag?.moved && !vr){ if (mouse && (fresh || tick % (pace > .05 || rate || spin ? 2 : 6) === 0)){ fresh = false; hover = pick(mouse); } t = hover; } }
    if (!vr && shown !== !!(on && hover?.act)){ shown = !shown; canvas.classList.toggle('hit', shown); }
    ring.visible = !!t?.ground && !seat; if (t?.ground){ ring.position.copy(t.ground); ring.position.y += .015; } dot.visible = vr && !!t?.act; if (t?.act){ dot.position.copy(t.point); dot.scale.setScalar(clamp(t.dist * .45, 1, 4)); } hoverOn(t?.act); api.pointing = t?.act || null; api.aimed = t?.act ? t : null;
    dir.set(0, 0, -1).transformDirection(camera.matrixWorld); audio.listen(head, dir, tmp.set(0, 1, 0).transformDirection(camera.matrixWorld));
  }
  function draw(h){ const P = h.path, a = h.l.geometry.attributes.position, end = h.hit?.act ? h.hit.point : h.hit?.ground || null; if (!P?.n){ h.l.visible = false; return; } if (h.hit?.act) for (let j = 0; j < SEG; j++) set(a, j, tmp.copy(O).lerp(end, j / (SEG - 1))); else for (let j = 0; j < SEG; j++){ const k = j / (SEG - 1) * (P.n - 1), i = Math.min(P.n - 2, k | 0); set(a, j, P.n > 1 ? tmp.copy(P[Math.max(0, i)]).lerp(P[i + 1], k - i) : P[0]); } a.needsUpdate = true; h.l.material.opacity = h.hit ? .6 : .22; }
  const side = new THREE.Vector3(); function set(a, j, p){ side.subVectors(p, head).cross(UP).normalize().multiplyScalar(.004); a.setXYZ(j * 2, p.x - side.x, p.y, p.z - side.z); a.setXYZ(j * 2 + 1, p.x + side.x, p.y, p.z + side.z); }

  // عين طبيعية: الواقف على ارتفاعه الحقيقي، والجالس تُرفع عينه إلى ما يقارب الواقف حتى يرى اللوحات أمامه
  function measure(){ const y = camera.position.y; lift = y < 1.28 || y > 2.2 ? EYE - .07 - y : 0; }
  const api = { update, rig, head, dir, hands, flesh, pointing: null, get seat(){ return seat; }, get floor(){ return floor; }, get lift(){ return lift; }, get yaw(){ return yawT; }, headWorld, get stepTurn(){ return steps; }, setTurn(v){ steps = v; glide = rate = 0; try { localStorage.setItem('dad-turn', v ? 'step' : 'smooth'); } catch (_){} }, sit, stand, move, turn, measure, trace, use, jump, route,
    freeze(v){ frozen = v; if (v) halt(); }, get frozen(){ return frozen; }, get veil(){ return veilK; }, fade(v){ veilTo = v; return new Promise(r => { const t0 = performance.now(), id = setInterval(() => { if (Math.abs(veilK - v) < .02 || performance.now() - t0 > 1500){ clearInterval(id); r(); } }, 16); }); },
    look(y, p = 0, soft = false){ yawT = y; pitchT = p; spin = tilt = 0; if (!soft){ yaw = y; pitch = p; } }, stepHeight(){ if (xr()){ lift = lift ? 0 : EYE - .07 - camera.position.y; } },
    enter(p, s){ place = p; seat = null; boost = null; halt(); shown = false; canvas.classList.remove('hit'); hover = null; hotDoor = null; tickT = -1; pitch = pitchT = s.pitch || 0; if (xr()){ measure(); dir.set(0, 0, -1).applyQuaternion(camera.quaternion); rig.rotation.y = s.yaw - Math.atan2(-dir.x, -dir.z); } else { rig.rotation.y = 0; lift = 0; yaw = yawT = s.yaw; camera.position.set(0, eye, 0); camera.rotation.set(pitch, yaw, 0); } rig.updateMatrixWorld(true); headWorld(); rig.position.x += s.x - head.x; rig.position.z += s.z - head.z; settle(ground(s.x, s.z) ?? 0); },
    leave(){ place = null; ring.visible = dot.visible = false; for (const h of hands) h.l.visible = false; },
    session(v){ halt(); if (!v){ camera.position.set(0, eye, 0); rig.rotation.y = 0; lift = 0; } } };
  return api;
}
