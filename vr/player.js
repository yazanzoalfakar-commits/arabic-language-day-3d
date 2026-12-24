// الزائر: المشي والانتقال والالتفات، بالنظارة وبلوحة المفاتيح والماوس وباللمس، ومنع عبور الجدران
import * as THREE from 'three';
import { clamp, lerp, TAU } from './kit.js';

const UP = new THREE.Vector3(0, 1, 0), WALK = 1.9, EYE = 1.62, SEAT = 1.2, STEP = Math.PI / 6;
export function createPlayer({ renderer, scene, camera, canvas, audio, act, menu, over }){
  const rig = new THREE.Group(); rig.add(camera); scene.add(rig); camera.position.set(0, EYE, 0); camera.rotation.order = 'YXZ';
  let place = null, yaw = 0, pitch = 0, floor = 0, lift = 0, boost = null, frozen = true, seat = null, eye = EYE; const head = new THREE.Vector3(), last = new THREE.Vector3(), dir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), Q = new THREE.Quaternion();
  const xr = () => renderer.xr.isPresenting;

  /* ── ستارة التعتيم، وتظليل الأطراف أثناء المشي بالعصا ── */
  const shell = (frag, r, order) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform float k; void main(){ ' + frag + ' }' })); m.renderOrder = order; m.frustumCulled = false; m.visible = false; camera.add(m); return m; };
  const veil = shell('gl_FragColor = vec4(.018, .025, .07, k);', .25, 1000), edge = shell('float a = -normalize(d).z; gl_FragColor = vec4(.01, .015, .045, k * smoothstep(.93, .66, a));', .3, 990); veil.name = edge.name = 'ستارة'; let veilTo = 1, veilK = 1, edgeTo = 0, bump = 0;

  /* ── مؤشر الهبوط: حلقة على الأرض وقوس من اليد ── */
  const ring = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: '#ffd79a', transparent: true, opacity: .95, depthWrite: false, toneMapped: false }); ring.add(new THREE.Mesh(new THREE.RingGeometry(.2, .245, 40).rotateX(-Math.PI / 2), rm), new THREE.Mesh(new THREE.CircleGeometry(.05, 20).rotateX(-Math.PI / 2), rm)); ring.visible = false; ring.children.forEach(c => { c.renderOrder = 8; }); scene.add(ring);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff1cf', depthTest: false, transparent: true, toneMapped: false })); dot.renderOrder = 9; dot.visible = false; scene.add(dot);
  const SEG = 24, hands = [0, 1, 2, 3].map(i => { const c = renderer.xr.getController(i), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 6), 3)); const idx = []; for (let j = 0; j < SEG - 1; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); g.setIndex(idx); const l = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd08a', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); l.frustumCulled = false; l.visible = false; l.renderOrder = 8; scene.add(l);
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(.016, .09, 4, 10).rotateX(Math.PI / 2 - .5), new THREE.MeshBasicMaterial({ color: '#c9a05a', toneMapped: false })), gs = renderer.xr.getControllerGrip(i); grip.visible = false; gs.add(grip); rig.add(c, gs);
    const h = { c, l, grip, src: null, hit: null, i, snap: true, tele: false, btn: false };
    c.addEventListener('connected', e => { h.src = e.data; grip.visible = !e.data.hand && e.data.targetRayMode === 'tracked-pointer'; }); c.addEventListener('disconnected', () => { h.src = null; h.hit = null; l.visible = false; grip.visible = false; });
    // «select» تأتي من زناد يد التحكم، ومن قرصة اليد، ومن النظر والقرصة في آبل فيجن برو
    c.addEventListener('select', () => { if (frozen) return; aim(h); use(h.hit); }); return h; });
  const ray = new THREE.Raycaster();
  const ground = (x, z) => place ? place.walk(x, z) : null;
  // هل بين الزائر والهدف جدار أو معروض؟ فلا يقفز من خلفه
  function clear(x, z){ const n = Math.max(2, Math.ceil(Math.hypot(x - head.x, z - head.z) / .22)); let miss = 0; for (let i = 1; i <= n; i++){ if (ground(lerp(head.x, x, i / n), lerp(head.z, z, i / n)) === null) miss++; } return miss === 0 || place.hop?.(head, x, z); }
  const open = (o, d, L) => { for (let i = .15; i < L; i += .15){ const y = ground(o.x + d.x * i, o.z + d.z * i); if (y !== null && o.y + d.y * i < y - .03) return false; } return true; };      // لا يُضغط شيء من وراء الأرض
  // إلى أين يشير الشعاع: شيء يُضغط، أو موضع على الأرض
  function trace(o, d, arc, path){
    ray.set(o, d); ray.far = 30; const T = over?.() || place?.targets?.() || [], hit = T.length ? ray.intersectObjects(T, false)[0] : null, a = hit?.object.userData.act; let g = null; const p = tmp.copy(o), v = tmp2.copy(d).multiplyScalar(arc ? 7.5 : 12), n = arc ? 60 : 160, dt = arc ? .03 : .008; let px, py, pz;
    if (path) path.push(p.clone());
    for (let i = 0; i < n; i++){ px = p.x; py = p.y; pz = p.z; p.addScaledVector(v, dt); if (arc) v.y -= 9.8 * dt; if (path && i % 2) path.push(p.clone()); const y = ground(p.x, p.z), low = y === null ? place?.base?.(p.x, p.z) ?? rig.position.y - 3 : y; if (p.y <= low){ if (y !== null && py > y - .4){ const k = clamp((py - y) / Math.max(1e-4, py - p.y)); g = new THREE.Vector3(lerp(px, p.x, k), y, lerp(pz, p.z, k)); if (ground(g.x, g.z) === null || !clear(g.x, g.z)) g = null; } break; } }
    const gd = g ? g.distanceTo(o) : Infinity; // القوس يهبط قبل الجدار، فإن أصاب الشعاع المستقيم معروضًا أو بابًا فهو المقصود
    if (a && (arc ? open(o, d, hit.distance - .4) : hit.distance < gd + .3)) return { act: a, point: hit.point, dist: hit.distance, uv: hit.uv, id: hit.instanceId, object: hit.object }; return g ? { ground: g, dist: gd } : null;
  }
  const O = new THREE.Vector3(), D = new THREE.Vector3();
  function aim(h){ O.setFromMatrixPosition(h.c.matrixWorld); D.set(0, 0, -1).transformDirection(h.c.matrixWorld); const free = h.src && h.src.targetRayMode !== 'tracked-pointer'; h.path = free ? null : []; h.hit = trace(O, D, !free, h.path); return h.hit; }
  function use(t){ if (!t || frozen) return; if (t.act) act(t.act, t); else if (t.ground) jump(t.ground); }
  let jumping = false;
  function jump(p){ if (jumping) return; if (!xr()){ auto = { x: p.x, z: p.z, t: 0, d: Infinity }; return; } jumping = true; stand(); veilTo = 1; setTimeout(() => { headWorld(); rig.position.x += p.x - head.x; rig.position.z += p.z - head.z; settle(p.y); audio.step(place.surface?.(p.x, p.z)); veilTo = 0; jumping = false; }, 130); }
  function settle(y){ floor = y; rig.position.y = y + lift; rig.updateMatrixWorld(true); headWorld(); last.copy(head); foot.copy(head); }
  function headWorld(){ camera.updateWorldMatrix(true, false); return head.setFromMatrixPosition(camera.matrixWorld); }

  /* ── خطوة مع الانزلاق على الجدار بدل الوقوف عنده ── */
  function move(dx, dz){ headWorld(); for (const a of [0, .5, -.5, 1, -1, 1.35, -1.35]){ const c = Math.cos(a), s = Math.sin(a), m = Math.cos(a) * (a ? .9 : 1), x = (dx * c - dz * s) * m, z = (dx * s + dz * c) * m, y = ground(head.x + x, head.z + z); if (y !== null && Math.abs(y - floor) < .62){ rig.position.x += x; rig.position.z += z; floor = y; rig.updateMatrixWorld(true); headWorld(); last.copy(head); return true; } } return false; }
  function turn(a){ headWorld(); const x = head.x, z = head.z; if (xr()) rig.rotation.y += a; else yaw += a; rig.updateMatrixWorld(true); headWorld(); rig.position.x += x - head.x; rig.position.z += z - head.z; rig.updateMatrixWorld(true); headWorld(); last.copy(head); }

  /* ── الجلوس ── */
  function sit(s){ stand(); seat = s; auto = null; const go = () => { headWorld(); if (xr()){ dir.set(0, 0, -1).applyQuaternion(camera.quaternion); rig.rotation.y = s.yaw - Math.atan2(-dir.x, -dir.z); rig.updateMatrixWorld(true); headWorld(); } else { yaw = s.yaw; pitch = s.pitch || 0; } rig.position.x += s.x - head.x; rig.position.z += s.z - head.z; const h = xr() ? camera.position.y : EYE; boost = s.y + SEAT - h; rig.position.y = boost; rig.updateMatrixWorld(true); headWorld(); last.copy(head); }; veilTo = 1; setTimeout(() => { if (seat === s) go(); veilTo = 0; }, 200); }
  function stand(){ if (!seat) return; const s = seat; seat = null; boost = null; const y = ground(s.exit[0], s.exit[1]) ?? 0; headWorld(); rig.position.x += s.exit[0] - head.x; rig.position.z += s.exit[1] - head.z; settle(y); }

  /* ── الحاسوب والجوال ── */
  const K = {}, ndc = new THREE.Vector2(); let drag = null, auto = null, stick = null, hover = null; const st = document.getElementById('stick'), knob = st.firstElementChild;
  const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  addEventListener('keydown', e => { if (typing(e) || frozen || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Key[WASDQE]|Arrow)/.test(e.code)){ if (!K[e.code] && (e.code === 'KeyQ' || e.code === 'KeyE')) turn(e.code === 'KeyQ' ? STEP : -STEP); K[e.code] = 1; auto = null; if (e.code.startsWith('Arrow')) e.preventDefault(); } if (e.code === 'Enter' && (e.target === canvas || e.target === document.body)){ ndc.set(0, 0); ray.setFromCamera(ndc, camera); const t = trace(ray.ray.origin.clone(), ray.ray.direction.clone(), false); use(t); } });
  addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
  const pick = e => { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); return trace(ray.ray.origin.clone(), ray.ray.direction.clone(), false); };
  canvas.addEventListener('pointerdown', e => { if (frozen) return; canvas.focus({ preventScroll: true }); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (frozen || xr()) return; if (!drag){ if (e.pointerType === 'mouse'){ hover = pick(e); canvas.classList.toggle('hit', !!hover?.act); } return; } if (drag.id !== e.pointerId) return; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) drag.moved = true; if (!drag.moved) return; const s = THREE.MathUtils.degToRad(camera.fov) / innerHeight * 1.15; yaw += (e.clientX - drag.x) * s; pitch = clamp(pitch + (e.clientY - drag.y) * s, -1.25, 1.25); drag.x = e.clientX; drag.y = e.clientY; });
  const up = e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (!d.moved && e.type === 'pointerup' && !frozen) use(pick(e)); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hover = null; });
  const pull = e => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); stick = [x / l, y / l]; knob.style.transform = `translate(${stick[0] * 36}px,${stick[1] * 36}px)`; auto = null; };
  st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); pull(e); }); st.addEventListener('pointermove', e => { if (stick) pull(e); }); for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => { stick = null; knob.style.transform = ''; });

  /* ── كل إطار ── */
  const foot = new THREE.Vector3(); let hotDoor = null;
  function hoverOn(a){ const g = a?.kind === 'door' ? a.group || null : null; if (g !== hotDoor){ hotDoor?.userData.hot(false); g?.userData.hot(true); hotDoor = g; } }
  function update(dt){
    veilK += (veilTo - veilK) * (1 - Math.exp(-dt * (veilTo ? 22 : 7))); if (Math.abs(veilK - veilTo) < .004) veilK = veilTo; bump *= Math.exp(-dt * 5); veil.material.uniforms.k.value = Math.max(veilK, bump); veil.visible = veil.material.uniforms.k.value > .003;
    if (!place) return; let f = 0, s = 0, smooth = false;
    if (xr()){
      headWorld(); // حركة الزائر الحقيقية: إن دخل رأسه في جدار تراجع المكان معه، فلا يعبره
      if (!frozen && !seat && !jumping){ const y = ground(head.x, head.z); if (y === null || Math.abs(y - floor) > .62){ rig.position.x += last.x - head.x; rig.position.z += last.z - head.z; bump = Math.min(.55, bump + .2); rig.updateMatrixWorld(true); headWorld(); } else { floor = y; last.copy(head); } }
      for (const h of hands){ const a = h.src?.gamepad?.axes, b = h.src?.gamepad?.buttons; if (!a || frozen) continue; const x = a.length > 3 ? a[2] : a[0] || 0, y = a.length > 3 ? a[3] : a[1] || 0;
        if (h.src.handedness === 'left'){ if (Math.hypot(x, y) > .16){ f = -y; s = x; smooth = true; } } else if (Math.abs(x) > .7){ if (h.snap){ h.snap = false; turn(-Math.sign(x) * STEP); } } else if (Math.abs(x) < .4) h.snap = true;
        const m = !!(b?.[4]?.pressed || b?.[5]?.pressed); if (m && !h.btn) menu(); h.btn = m; }
      if (smooth){ dir.set(0, 0, -1).transformDirection(camera.matrixWorld); }
    } else {
      camera.position.set(0, eye, 0); camera.rotation.set(pitch, yaw, 0); f = (K.KeyW || K.ArrowUp || 0) - (K.KeyS || K.ArrowDown || 0); s = (K.KeyD || 0) - (K.KeyA || 0); const r = (K.ArrowLeft || 0) - (K.ArrowRight || 0); if (r) yaw += r * dt * 1.6; if (stick){ f = -stick[1]; s = stick[0]; }
      dir.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      if (auto && !frozen){ headWorld(); const dx = auto.x - head.x, dz = auto.z - head.z, d = Math.hypot(dx, dz); auto.t += dt; if (d < .12 || auto.t > 14 || d > auto.d + .5) auto = null; else { auto.d = Math.min(auto.d, d); stand(); const v = Math.min(d, WALK * 1.35 * dt) / d; if (!move(dx * v, dz * v)) auto = null; } }
    }
    if ((f || s) && !frozen){ if (seat) stand(); dir.y = 0; dir.normalize(); tmp.crossVectors(dir, UP); const l = Math.max(1, Math.hypot(f, s)), v = WALK * (xr() ? 1 : 1.15) * dt / l; move((dir.x * f + tmp.x * s) * v, (dir.z * f + tmp.z * s) * v); }
    edgeTo = smooth && !frozen ? .92 : 0; const e = edge.material.uniforms.k; e.value += (edgeTo - e.value) * (1 - Math.exp(-dt * 9)); edge.visible = e.value > .01;
    if (!seat) rig.position.y += (floor + lift - rig.position.y) * (1 - Math.exp(-dt * 11)); else rig.position.y = boost; rig.updateMatrixWorld(true); headWorld();
    if (!seat && !frozen){ const d = Math.hypot(head.x - foot.x, head.z - foot.z); if (d > (xr() ? .62 : .72)){ if (d < 2.5) audio.step(place.surface?.(head.x, head.z)); foot.copy(head); } }
    // المؤشرات
    let t = null; if (xr() && !frozen){ dot.visible = false; for (const h of hands){ const on = h.src && h.src.targetRayMode === 'tracked-pointer' && h.c.visible; h.l.visible = !!on; if (!on) continue; aim(h); draw(h); if (h.hit && (!t || h.hit.act)) t = h.hit; } } else { for (const h of hands) h.l.visible = false; if (!frozen && !drag?.moved) t = hover; }
    ring.visible = !!t?.ground && !seat; if (t?.ground){ ring.position.copy(t.ground); ring.position.y += .015; } dot.visible = xr() && !!t?.act; if (t?.act){ dot.position.copy(t.point); dot.scale.setScalar(clamp(t.dist * .45, 1, 4)); } hoverOn(t?.act); api.pointing = t?.act || null; api.aimed = t?.act ? t : null;
    camera.getWorldDirection(dir); audio.listen(head, dir, tmp.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(Q)));
  }
  function draw(h){ const P = h.path, a = h.l.geometry.attributes.position, end = h.hit?.act ? h.hit.point : h.hit?.ground || null; if (!P?.length){ h.l.visible = false; return; } if (h.hit?.act) for (let j = 0; j < SEG; j++) set(a, j, tmp.copy(O).lerp(end, j / (SEG - 1))); else for (let j = 0; j < SEG; j++){ const k = j / (SEG - 1) * (P.length - 1), i = Math.min(P.length - 2, k | 0); set(a, j, P.length > 1 ? tmp.copy(P[Math.max(0, i)]).lerp(P[i + 1], k - i) : P[0]); } a.needsUpdate = true; h.l.material.opacity = h.hit ? .6 : .22; }
  const side = new THREE.Vector3(); function set(a, j, p){ side.subVectors(p, camera.getWorldPosition(dir)).cross(UP).normalize().multiplyScalar(.004); a.setXYZ(j * 2, p.x - side.x, p.y, p.z - side.z); a.setXYZ(j * 2 + 1, p.x + side.x, p.y, p.z + side.z); }

  // عين طبيعية: الواقف على ارتفاعه الحقيقي، والجالس تُرفع عينه إلى ما يقارب الواقف حتى يرى اللوحات أمامه
  function measure(){ const y = camera.position.y; lift = y < 1.28 || y > 2.2 ? EYE - .07 - y : 0; }
  const api = { update, rig, head, dir, hands, pointing: null, get seat(){ return seat; }, get floor(){ return floor; }, get lift(){ return lift; }, get yaw(){ return yaw; }, headWorld, sit, stand, move, turn, measure, trace, use, jump,
    freeze(v){ frozen = v; if (v) auto = null; }, get frozen(){ return frozen; }, get veil(){ return veilK; }, fade(v){ veilTo = v; return new Promise(r => { const t0 = performance.now(), id = setInterval(() => { if (Math.abs(veilK - v) < .02 || performance.now() - t0 > 1500){ clearInterval(id); r(); } }, 16); }); },
    look(y, p = 0){ yaw = y; pitch = p; }, stepHeight(){ if (xr()){ lift = lift ? 0 : EYE - .07 - camera.position.y; } },
    enter(p, s){ place = p; seat = null; boost = null; auto = null; hover = null; hotDoor = null; pitch = s.pitch || 0; if (xr()){ measure(); dir.set(0, 0, -1).applyQuaternion(camera.quaternion); rig.rotation.y = s.yaw - Math.atan2(-dir.x, -dir.z); } else { rig.rotation.y = 0; lift = 0; yaw = s.yaw; camera.position.set(0, eye, 0); } rig.updateMatrixWorld(true); headWorld(); rig.position.x += s.x - head.x; rig.position.z += s.z - head.z; settle(ground(s.x, s.z) ?? 0); },
    leave(){ place = null; ring.visible = dot.visible = false; for (const h of hands) h.l.visible = false; },
    session(v){ if (!v){ camera.position.set(0, eye, 0); rig.rotation.y = 0; lift = 0; } } };
  return api;
}
