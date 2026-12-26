// برج الحمام: الحروف طيور، وهذه الغرفة بيتها. أربع ألعاب، لكل لعبة فعل واحد: ترمي، وتركّب، وتصوّب، وتجيب
// كل لعبة ملف في games/، وما يشتركن فيه هنا: المحطات، والجولة، والنتيجة، وحمل اللوح، واحتفال السرب
import * as THREE from 'three';
import { baked, dust, small, sky, time, clamp, lerp, ease, TAU } from '../kit.js';
import { exitGate, DOOR_FILES } from '../door.js';
import { COL, KIT_FILES, loadKit, ar, sheet, tag, confetti, trail, tunes, clay } from './games/kit.js';
import { createFlock, AB, NAME as NAMES } from './games/flock.js';
import { createHands } from './games/hands.js';
import { nestGame } from './games/nest.js';
import { dotsGame } from './games/dots.js';
import { postGame } from './games/post.js';
import { quizGame } from './games/quiz.js';
export const ROUND = 120, PADS = { nest: { x: 0, z: 4.7, yaw: 0 }, dots: { x: -3.32, z: -3.32, yaw: Math.PI / 4 }, post: { x: 3.32, z: -3.32, yaw: -Math.PI / 4 }, quiz: { x: 3.32, z: 3.32, yaw: -Math.PI * .75 } };
const best = { get(k){ try { return +(localStorage.getItem('dad-games-' + k) || 0); } catch (_){ return 0; } }, set(k, v){ try { localStorage.setItem('dad-games-' + k, v); } catch (_){} } };
const EDGE = a => { const s = TAU / 8, d = Math.abs(((a + s / 2) % s + s) % s - s / 2); return Math.cos(d); };

export function gamesPlace(){
  let api = null, H = null, F = null, S = [], now = null, playing = false, left = 0, streak = 0, points = 0, eye = 1.6, root = null, tune = null, busy = false, arrive = 0;
  const v = new THREE.Vector3(), w = new THREE.Vector3(), group = new THREE.Group(), carriers = [null, null]; group.name = 'محطة';
  const R = { group, wide: () => api.camera.aspect > .9 || H.xr, L: (x, y, z) => group.localToWorld(new THREE.Vector3(x, y, z)), left: () => left, get streak(){ return streak; }, get flock(){ return F; }, get hands(){ return H; }, get api(){ return api; }, get tune(){ return tune; }, get hint(){ return hint; }, best };
  let hint, conf, card, info, name, call, disc, signs = {}, nameOn = null, nameT = 0, infoT = 0, cardK = 0;

  R.burst = (...a) => conf.userData.burst(...a);
  /* ── الجولة ── */
  R.begin = () => { playing = true; left = ROUND; streak = points = 0; card.k = 0; cardK = 0; disc.k = 1; api.player.freeze(true); now.begin(); hud(); };
  R.score = (first, at) => { if (first){ points++; streak++; } else streak = 0; conf.userData.burst(at, first ? 34 + Math.min(40, streak * 8) : 14, 1.3 + streak * .1); H.buzz(.8, 70); if (streak >= 3){ F.party(R.L(0, eye + .9, -4.6), .9 + streak * .1); say(at, `${ar(streak)} متتالية!`); } hud(); };
  R.miss = () => { streak = 0; H.buzz(.25, 120); hud(); };
  R.finish = ({ total, fact, aya, extra }) => { playing = false; api.player.freeze(false); R.carry(null); const old = best.get(now.key), top = points > old; if (top) best.set(now.key, points); disc.k = 0; info.k = 0; infoT = 0; nameT = 0; tune.party(); F.party(R.L(0, eye + .2, -2.2), 5); for (let i = 0; i < 3; i++) setTimeout(() => conf.userData.burst(R.L((i - 1) * 1.1, eye + .5, -2.3), 50, 2.1), i * 380);
    const { base, text, g, c } = card; base(COL.paper, now.color); let y = 150; text(points === 0 ? 'بداية جميلة' : points >= total && total > 5 ? 'لا خطأ واحد!' : top && old ? 'رقم جديد!' : 'أحسنت!', y, 118, now.color); text(`${ar(points)} صحيحة من أول مرة${streak > 2 ? ` · سلسلة ${ar(streak)}` : ''} · أعلى رقم ${ar(Math.max(points, old))}`, y += 96, 58, COL.ink, '600 PX "IBM Plex Sans Arabic"'); if (extra) text(extra, y += 78, 54, COL.ind, '600 PX "IBM Plex Sans Arabic"'); g.fillStyle = '#e9d5b0'; g.fillRect(120, y += 44, c.width - 240, 4); if (fact){ text('احكِ لأهلك', y += 92, 70, COL.teal); y = text(fact, y + 84, 58, COL.ink, '500 PX "IBM Plex Sans Arabic"', 4, c.width - 170, 1.5); } if (aya){ text(aya.v[0].replace('_', aya.a), y += 118, 84, COL.ink, '700 PX Amiri'); text(`${aya.who} · ${aya.m}`, y += 62, 42, '#8a6a4c', '500 PX "IBM Plex Sans Arabic"'); } card.done(); card.k = 0; cardK = 1; sign(now.key); };
  function stop(){ if (!playing) return; playing = false; H.release(); now.stop(); R.carry(null); disc.k = 0; info.k = 0; infoT = 0; api.player.freeze(false); }
  R.line = (t, bg, d = 2.5, ink = '#fff8e8') => { info.write(t, { bg, ink, size: .44, font: '600 PX "IBM Plex Sans Arabic"' }); infoT = d; };
  const say = R.say = (b, t) => { name.write(t, { size: .60 }); nameOn = b; nameT = 1.5; };
  R.hush = () => { nameT = Math.min(nameT, .1); };
  // قرص الشمس: ما بقي من الوقت، والنتيجة في وسطه
  let discN = -1; function hud(){ const { g, c } = disc, W = c.width, r = W / 2 - 10, k = left / ROUND; g.clearRect(0, 0, W, W); g.fillStyle = '#f7e6c6'; g.beginPath(); g.arc(W / 2, W / 2, r, 0, TAU); g.fill(); g.fillStyle = k < .16 ? COL.coral : COL.saf; g.beginPath(); g.moveTo(W / 2, W / 2); g.arc(W / 2, W / 2, r, -Math.PI / 2 - TAU * k, -Math.PI / 2); g.fill(); g.fillStyle = COL.paper; g.beginPath(); g.arc(W / 2, W / 2, r * .70, 0, TAU); g.fill(); g.fillStyle = COL.ink; g.textAlign = 'center'; g.font = '700 104px "El Messiri"'; g.fillText(ar(points), W / 2, W / 2 + 34); disc.done(); }
  // طائران من السرب يحملان اللوح من طرفيه
  R.carry = (m, W = 0, HH = 0) => { if (!m){ for (let i = 0; i < 2; i++) if (carriers[i]){ carriers[i].free(); carriers[i] = null; } return; } for (let i = 0; i < 2; i++){ m.updateWorldMatrix(true, false); v.set((i ? -1 : 1) * W * .47, HH / 2 + .07, .02).applyMatrix4(m.matrixWorld); if (!carriers[i]){ const b = F.free(v, carriers[1 - i]); if (!b) continue; if (b.slot) b.slot.b = null; b.slot = null; carriers[i] = b; } carriers[i].go(v, 9, 9); } };
  // طائر اللوح إذا احتاجته اللعبة يترك اللوح ويحمله غيره، وإلا بقي معلقًا باللوح ووقفت الجولة
  R.spare = b => { const i = carriers.indexOf(b); if (i >= 0) carriers[i] = null; };

  /* ── المحطات ── */
  function sign(k){ const s = signs[k], G = S.find(x => x.key === k), b = best.get(k); s.base(COL.paper, G.color); const y = b ? 0 : 32; s.text(G.title, 150 + y, 128, G.color); s.text(G.sub, 232 + y, 54, COL.ink, '500 PX "IBM Plex Sans Arabic"'); if (b) s.text(`أعلى رقم هنا ${ar(b)}`, 306, 42, '#8a6a4c', '500 PX "IBM Plex Sans Arabic"'); s.done(); }
  function open(k){ if (now?.key === k) return; shut(); const G = S.find(s => s.key === k), p = PADS[k]; if (!G) return; now = G; group.position.set(p.x, 0, p.z); group.rotation.y = p.yaw; group.updateMatrixWorld(true); eye = clamp(api.player.head.y, 1.05, 1.85); G.open(eye); arrive = 0; }
  function shut(){ if (!now) return; stop(); now.close(); now = null; R.carry(null); card.k = 0; cardK = 0; info.k = 0; disc.k = 0; call.k = 0; }
  async function go(k){ if (busy) return; busy = true; stop(); await api.player.fade(1); const p = PADS[k]; api.player.enter(self, { ...p }); H.setPitch(0); shut(); open(k); await api.player.fade(0); busy = false; }
  R.go = go;

  const self = { key: 'games', title: 'مجلس الألعاب', wide: .62, files: ['assets/hall-7-games.glb', ...['bays', 'center', 'room', 'roof', 'out', 'land'].map(a => `assets/hall-7-games-${a}.webp`), ...KIT_FILES, ...DOOR_FILES], spawn: { ...PADS.nest },
    walk(x, z){ const d = Math.hypot(x, z), a = Math.atan2(x, z), n = d * EDGE(a), bay = Math.round(a / (TAU / 8)); if (d < 2.05 || n > (bay % 2 ? 6.75 : 6.1)) return null; const gx = Math.abs(x), gz = Math.abs(z - 6.35); return gx > .55 && gx < 1.25 && gz < .55 ? null : 0; }, base: () => 0, surface: (x, z) => S.length && Object.values(PADS).some(p => Math.hypot(x - p.x, z - p.z) < 1.05) ? 'carpet' : 'stone', hop: (h, x, z) => Math.hypot(x, z) < 6.8,
    get playing(){ return playing; }, get ready(){ return !busy && document.getElementById('start').hidden && !!now; },
    async build(g, a){
      api = a; root = g; await loadKit(); tune = tunes(api.audio); g.add(group); await room(g);
      F = createFlock([...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'].map(ch => ({ ch, size: .27 + Math.random() * .08 })).concat([{ ch: 'ض', hero: 1, color: COL.coral, size: .20 }, { ch: 'ظ', hero: 1, color: COL.teal, size: .23 }, { ch: '؟', hero: 1, color: COL.saf, size: .32 }], [...'نوسعمرله'].map(ch => ({ ch, size: .22 }))), { calm: api.reduced }); for (const b of F.birds) if (b.ch === '؟') b.o.y = 6.8; g.add(F.shadow, F.mesh);
      hint = trail(26); conf = confetti(170); card = sheet(2.5, 1.75, 1400); info = tag(2.1, .24, 1400); name = tag(.46, .15); call = tag(.62, .15); disc = sheet(.17, .17, 256, { flap: 0 }); g.add(hint.mesh, conf); group.add(card.mesh, info.mesh, disc.mesh); g.add(name.mesh, call.mesh); call.mesh.userData.act = { kind: 'button', run: () => { if (!playing && now) now.start(); } }; for (const s of [name, call, info]) s.mesh.renderOrder = 9; info.mesh.material.depthTest = false;
      H = createHands(api, self); S = [nestGame(R), dotsGame(R), postGame(R), quizGame(R)]; { const m = S[3].mat; m.position.x = PADS.quiz.x; m.position.z = PADS.quiz.z; m.rotation.y = PADS.quiz.yaw; g.add(m); }; H.grabs = () => [...(now ? now.items() : []), ...(playing ? [] : pets())];
      for (const G of S){ const s = signs[G.key] = sheet(1.75, .70, 900), p = PADS[G.key]; s.mesh.position.set(p.x, 2.55, p.z).addScaledVector(v.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), G.key === 'nest' ? -.4 : 1.15); if (G.key === 'nest') s.mesh.position.x = 1.9; s.mesh.userData.act = { kind: 'button', run: () => go(G.key) }; g.add(s.mesh); sign(G.key); }
      const gate = await exitGate(), d = gate.userData.door; gate.position.set(0, 0, 6.35); gate.rotation.y = Math.PI; g.add(gate); this.doors = [d]; d.userData.near = 1.05; this.games = S; this.R = R; this.F = F;
    },
    targets(){ return [...this.doorMeshes, ...Object.values(signs).map(s => s.mesh).filter(m => m.visible), ...(call && call.k > .5 && !playing ? [call.mesh] : [])]; },
    shown(){ F.settle(); open('nest'); }, get state(){ return { now: now?.key, playing, left: +left.toFixed(1), points, streak, ...(now?.state || {}) }; }, stop, go,
    // نزع النظارة أو ترك الصفحة ينهي الجولة، فيبدأ الزائر التالي من جديد
    reset(){ const held = H?.release(), was = playing; stop(); if (held && !was && !busy) api.player.freeze(false); }, hide(h){ if (h) this.reset(); },
    hud(){ return playing ? [['أنهِ الجولة', stop]] : S.filter(s => s !== now).map(s => [s.title, () => go(s.key)]); },
    update(dt, t, P){
      H.update(dt); const xr = H.xr; hint.px(xr ? 900 : api.renderer.domElement.height / 2 / Math.tan(api.camera.fov * Math.PI / 360));
      // في الجولة تُقفل القفزة حتى لا ينتقل من يمسك حرفًا. العصا اليسرى أو زر القائمة ينهيها
      if (playing && xr) for (const h of P.hands){ const a = h.src?.gamepad?.axes, b = h.src?.gamepad?.buttons; if (a && h.src.handedness === 'left' && Math.hypot(a[2] ?? a[0] ?? 0, a[3] ?? a[1] ?? 0) > .75 || b?.[4]?.pressed || b?.[5]?.pressed) stop(); }
      if (!playing && !busy && !H.pointers.some(p => p.item) && !H.screen.item){ let k = null; for (const s of S){ const p = PADS[s.key], d = Math.hypot(P.head.x - p.x, P.head.z - p.z); if (d < 1.0) k = s.key; } if (k) open(k); else if (now){ const p = PADS[now.key]; if (Math.hypot(P.head.x - p.x, P.head.z - p.z) > 1.35) shut(); } }
      if (now && !playing) eye = lerp(eye, clamp(P.head.y, 1.05, 1.85), 1 - Math.exp(-dt * 3)); if (now){ now.open === undefined || (now.eye = eye); arrive += dt; }
      if (playing){ left = Math.max(0, left - dt); const n = Math.ceil(left * 2); if (n !== discN){ discN = n; hud(); if (left < 5.2 && left > 0 && n % 2 === 0) tune.click(); } }
      if (now){ const q = now.discAt?.() || [0, -.40, xr ? -.86 : -1.08]; disc.mesh.position.set(q[0], eye + q[1], q[2]); disc.mesh.rotation.x = -.35; if (!playing) disc.k = 0; now.update(dt, t); }
      infoT -= dt; info.k = clamp(info.k + (infoT > 0 ? 6 : -5) * dt); info.mesh.position.set(0, eye + (now?.infoAt?.[0] ?? -.10), now?.infoAt?.[1] ?? -2.0); if (cardK){ card.k = clamp(card.k + dt * 3); card.mesh.position.set(0, eye + .36 + (1 - ease(card.k)) * .5, -2.35); }
      nameT -= dt; const face = (m, p, dy) => { m.position.copy(p).y += dy; m.lookAt(P.head.x, m.position.y, P.head.z); m.scale.setScalar(clamp(m.position.distanceTo(P.head) / 1.15, .42, 1.8)); }; name.k = clamp(nameT * 4); if (nameT > 0) face(name.mesh, nameOn.pos || nameOn, nameOn.pos ? .25 * clamp(nameOn.pos.distanceTo(P.head), .6, 1.6) : .45);
      const gd = !playing && now?.guide?.(); call.k = clamp(call.k + (gd && arrive > 1.2 && nameT < 0 ? 4 : -8) * dt); if (gd){ if (call.said !== now.key + cardK){ call.said = now.key + cardK; call.write(cardK ? 'العب مرة ثانية' : now.say, { bg: now.color, size: .52 }); } cardK ? face(call.mesh, R.L(0, eye - .50, -2.22), Math.sin(t * 4) * .012) : face(call.mesh, gd.pos, (xr ? .17 : .24) + Math.sin(t * 4) * .012); }
      for (const s of S){ const m = signs[s.key], show = now?.key !== s.key && !playing; m.k = clamp(m.k + (show ? 3 : -5) * dt); m.mesh.lookAt(P.head.x, m.mesh.position.y, P.head.z); }
      const hv = H.hover?.bird; for (const b of F.birds) if (b.mode !== 'held' && b.mode !== 'shot') b.glowTo = b === hv ? .4 : 0; land(dt, P); F.update(dt, P.head); this.extra?.(dt, t);
    },
    sounds(A){ A.bed({ freq: 520, q: .4, gain: .014, rate: .09 }); A.every(2.5, 7, () => tune.chirp(F.birds[Math.random() * F.birds.length | 0].pos, .018)); A.every(5, 12, () => { const n = Math.random() * 5 | 0; [0, 2, 1].forEach((d, i) => tune.note(n + d, .05, i * .32)); }); },
    dispose(){ H?.dispose(); }
  };
  /* ── حروف السرب تُمسك أيضًا، ومن مد يده ساكنة حط عليها أقربها ── */
  let still = 0, guest = null; const pets = () => F.birds.filter(b => !b.hero && !carriers.includes(b) && (b.mode === 'free' || b.mode === 'rest' || b === guest)).map(b => b.pet ||= { bird: b, pet: true, pos: b.pos, r: .16, far: 6, grab(p){ if (b.slot) b.slot.b = null; b.slot = null; b.mode = 'held'; b.glowTo = 1; b.sTo = 1.35; p.depth = .9; tune.letter(b.id, b.pos); tune.flutter(b.pos, .08); say(b, NAMES[b.id]); }, move(p){ b.to.copy(p.pos); b.to.y += H.xr ? .1 : 0; b.glowTo = 1; }, drop(p){ b.sTo = 1; b.free(); tune.flutter(b.pos); tune.chirp(b.pos); conf.userData.burst(b.pos, 8, .8, .02); }, cancel(){ b.sTo = 1; b.free(); } });
  function land(dt, P){ if (!H.xr || playing) { if (guest){ guest.free(); guest = null; } return; } const p = H.pointers.find(p => p.live && !p.item && p.pos.y > P.head.y - .55 && Math.hypot(p.pos.x - P.head.x, p.pos.z - P.head.z) > .38), busyNear = p && now?.items().some(g => g.pos.distanceTo(p.pos) < .30); if (!p || busyNear){ still = 0; if (guest && guest.mode !== 'held'){ guest.sTo = 1; guest.free(); } guest = null; return; } still += dt; if (still > .5 && !guest){ guest = F.free(p.pos); if (guest){ if (guest.slot) guest.slot.b = null; guest.slot = null; guest.told = false; } } if (guest && guest.mode !== 'held'){ guest.sit(v.copy(p.pos).setY(p.pos.y + .13), 5, 4.5); guest.glowTo = guest.near(.12) ? .8 : 0; if (!guest.told && guest.near(.12)){ guest.told = true; tune.letter(guest.id, guest.pos); H.pulse(p, .4, 40); say(guest, NAMES[guest.id]); } } }
  return self;
}
const ATLAS = ['bays', 'center', 'room', 'roof', 'out', 'land'];
async function room(g){
  const { m, mat } = await baked('hall-7-games', ATLAS), M = new THREE.Matrix4();
  for (let k = 0; k < 2; k++){ const I = new THREE.InstancedMesh(m['bay' + k].geometry, mat.bays, 4); I.name = 'أقواس' + k; for (let i = 0; i < 4; i++) I.setMatrixAt(i, M.makeRotationY(-(i * 2 + k) * TAU / 8)); I.computeBoundingSphere(); g.add(I); }
  for (const k of ['center', 'room', 'roof', 'out', 'land']){ m[k].material = mat[k]; g.add(m[k]); } mat.roof.side = THREE.DoubleSide; mat.out.side = THREE.DoubleSide;
  g.add(sky({ stops: [[0, '#ffeccb'], [.07, '#fbe6c4'], [.22, '#cfe6e2'], [.5, '#8fcbe0'], [1, '#5fa9d2']], stars: 0 }), dust(small ? 26 : 60, 6, 4.6, { power: .34, color: '#ffe1a0' }));
}
