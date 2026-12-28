// تعليق المعروضات في قاعتها، واللوحة العربية التي تظهر بجانب المعروض على حامل
import * as THREE from 'three';
import { TAU, canvas, fit, flat, lerp, clamp } from './kit.js';
import { BOARD, lead } from './boards.js';
import { scribe, slate, lay } from './scribe.js';
export { BOARD, lead };

/* ───── الصور: نسختها المحفوظة مع الموقع أولًا (museum/photos)، وما ليس فيها يُطلب من ويكيميديا كومنز ───── */
const asked = new Map(), HERE = '../museum/photos/'; let saved = null;
const local = () => saved ||= fetch(HERE + 'photos.json?v=3').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { saved = null; console.warn('الصور المحفوظة', e.message); return {}; });
export async function photos(list){
  const L = await local(); for (const a of list) if (a.img && !a.photo){ const q = L[a.img]; if (q){ a.photo = HERE + q.src; a.page = q.page; a.by = q.by; a.lic = q.lic; } else if (!a.img.startsWith('File:')) a.photo = '../' + a.img; }
  const need = list.filter(a => !a.photo && a.img); if (!need.length) return;
  const key = need[0].img; if (asked.has(key)) return asked.get(key);
  const p = fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=900&titles=' + encodeURIComponent(need.map(a => a.img).join('|'))).then(r => r.json()).then(j => {
    const norm = Object.fromEntries((j.query.normalized || []).map(n => [n.from, n.to])), by = Object.fromEntries(Object.values(j.query.pages).map(p => [p.title, p.imageinfo?.[0]]));
    for (const a of need){ const i = by[norm[a.img] || a.img]; if (i){ a.photo = i.thumburl; a.page = i.descriptionurl; } }
  }).catch(e => { asked.delete(key); throw e; }); asked.set(key, p); return p;
}
async function bitmap(url, tries = 0){ try { const r = await fetch(url + (tries ? (url.includes('?') ? '&' : '?') + 'retry=' + tries : '')); if (!r.ok) throw new Error(r.status); return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none' }); }          // بلا قلب: قلب الصورة هنا يوقف العرض، فقُلبت إحداثيات السطح بدلًا منها
 catch (e){ if (tries > 2) throw e; await new Promise(r => setTimeout(r, 800 * (tries + 1))); return bitmap(url, tries + 1); } }

/* ───── القاعة: إطارات وصور وأسماء، وحوامل نحاسية ثابتة ───── */
// cfg بمقاس بلندر: r نصف القطر، y ارتفاع المركز، w,h أكبر مقاس، k مقياس القاعة
export function hang(root, list, cfg, { bays, k = .8, standR, standX, face = 0, lowres = false }){
  const N = list.length, step = TAU / bays, G = new THREE.Group(); G.name = 'معروضات'; root.add(G); const items = [], R = cfg.r * k, Y = cfg.y * k, X0 = (cfg.x || 0) * k;          // x: إزاحة الصورة عن وسط القوس
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1), leaf = new THREE.PlaneGeometry(1, 1), O = new THREE.Object3D(); { const u = leaf.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); }
  const inst = (geo, mat, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.name = name; m.frustumCulled = false; G.add(m); return m; };
  // الإطار: ضلع مضيء من أعلى وداكن من أسفل، فيبدو مجسّمًا بلا نور حي
  { const c = [], q = box.attributes.normal; for (let i = 0; i < q.count; i++){ const v = q.getY(i) > .5 ? 1.5 : q.getY(i) < -.5 ? .35 : q.getZ(i) > .5 ? 1 : .7; c.push(v, v, v); } box.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const frames = inst(box, new THREE.MeshBasicMaterial({ color: cfg.frame, vertexColors: true, toneMapped: false }), N, 'إطارات');
  const shT = canvas(128, 128, g => { g.shadowColor = '#000'; g.shadowBlur = 22; g.shadowOffsetX = 200; g.fillStyle = '#000'; g.fillRect(-170, 30, 68, 68); }), shades = inst(plane, new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, opacity: cfg.shade, color: '#000' }), N, 'ظلال'); shades.renderOrder = 1;
  // الأسماء كلها في صورة واحدة ونداء رسم واحد
  const PW = 640, PH = 112, cols = 2, rows = Math.ceil(N / cols), names = canvas(PW * cols, PH * rows, g => list.forEach((a, i) => { const x = (i % cols + .5) * PW, y = ((i / cols | 0) + .5) * PH; g.font = '600 50px "El Messiri"'; fit(g, a.short, '600 PX "El Messiri"', 52, PW - 90); const w = g.measureText(a.short).width + 60; if (cfg.plate){ g.fillStyle = cfg.plate; g.beginPath(); g.roundRect(x - w / 2, y - 44, w, 88, 12); g.fill(); } g.fillStyle = cfg.plaque; g.fillText(a.short, x, y + 17); }));
  const pg = new THREE.BufferGeometry(), pp = [], pu = [], pi = [], gap = [];
  const placeAt = (o, a, x, y, z) => { o.position.set(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)); o.rotation.set(0, a, 0); };
  list.forEach((a, i) => {
    const an = i * step, blank = canvas(256, 256, g => { g.fillStyle = cfg.dark ? '#171a2b' : '#1a2042'; g.fillRect(0, 0, 256, 256); fit(g, a.short, '600 PX "El Messiri"', 44, 220); g.fillStyle = '#c9d1ea'; g.fillText(a.short, 128, 138); }, { flipY: false });
    const pic = new THREE.Mesh(leaf, flat(blank)); pic.name = 'صورة'; G.add(pic); const it = { i, a, an, pic, lit: 0, w: 1, h: 1, pos: new THREE.Vector3(), front: new THREE.Vector3() }; pic.userData.act = { kind: 'exhibit', it }; items.push(it);
    size(it, cfg.w * .8, Math.min(cfg.h, cfg.w * 1.05));
    it.front.set(0, 0, -1).applyAxisAngle(pic.up, an);                  // من المركز إلى المعروض
    const b = pp.length / 3; for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]){ placeAt(O, an, X0 + u * 1.62 * k * 1.15 * (cfg.plateS || 1), 0, -R + (cfg.plateZ || .02)); pp.push(O.position.x, v * .283 * k * 1.15, O.position.z); pu.push((i % cols + .5 + u) / cols, 1 - ((i / cols | 0) + .5 - v) / rows); } pi.push(b, b + 1, b + 2, b, b + 2, b + 3); gap.push(it);
  });
  function size(it, w, h){
    w *= k; h *= k; it.w = w; it.h = h; const y = Y + (cfg.h * k - h) * .06; it.y = y; placeAt(O, it.an, X0, y, -R + .06); it.pic.position.copy(O.position); it.pic.rotation.y = it.an; it.pic.scale.set(w, h, 1); it.pos.copy(O.position); it.pic.updateMatrix(); it.pic.updateMatrixWorld(); if (it.pic.userData.twin) it.pic.userData.twin.matrixWorldNeedsUpdate = true;
    placeAt(O, it.an, X0, y, -R); O.scale.set(w + .08, h + .08, .09); O.updateMatrix(); frames.setMatrixAt(it.i, O.matrix); frames.instanceMatrix.needsUpdate = true;
    placeAt(O, it.an, X0 + .03, y - .07, -R - .06); O.scale.set((w + .08) * 1.62, (h + .08) * 1.6, 1); O.updateMatrix(); shades.setMatrixAt(it.i, O.matrix); shades.instanceMatrix.needsUpdate = true; O.scale.setScalar(1);
    if (pg.attributes.position){ const p = pg.attributes.position; for (let j = 0; j < 4; j++) p.setY(it.i * 4 + j, (cfg.plateY || y - h / 2 - .2 * k - .04) + (j < 2 ? -.5 : .5) * .283 * k * 1.15 * (cfg.plateS || 1)); p.needsUpdate = true; }
  }
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); pg.setIndex(pi); const plates = new THREE.Mesh(pg, flat(names, { transparent: true, depthWrite: false })); plates.name = 'أسماء'; plates.renderOrder = 2; plates.frustumCulled = false; G.add(plates); items.forEach(it => size(it, it.w / k, it.h / k));

  // حامل نحاسي بجانب كل معروض: قاعدة وعمود، واللوحة تُركّب عليه حين يقترب الزائر
  const stand = (() => { const parts = [new THREE.CylinderGeometry(.17, .19, .03, 20).translate(0, .015, 0), new THREE.CylinderGeometry(.016, .016, .8, 8).translate(0, .42, 0), new THREE.BoxGeometry(.46, .2, .018).rotateX(-.5).translate(0, .84, .02)], P = [], C = [], I = []; for (const g of parts){ const b = P.length / 3, n = g.attributes.normal; P.push(...g.attributes.position.array); for (let i = 0; i < n.count; i++){ const v = .55 + .45 * Math.max(0, n.getY(i)) + .25 * n.getZ(i) + .1 * n.getX(i); C.push(v, v * .74, v * .4); } I.push(...[...g.index.array].map(x => x + b)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; })();
  const stands = inst(stand, new THREE.MeshBasicMaterial({ color: '#c9a05a', vertexColors: true, toneMapped: false }), N, 'حوامل');
  items.forEach(it => { const sd = cfg.plateY && it.i === N - 1 ? -1 : 1; placeAt(O, it.an, -standX * sd, 0, -standR); it.stand = O.position.clone(); O.rotation.y = it.an + sd * Math.atan2(standX, standR) * .3; if (face) O.rotation.y = Math.atan2(-Math.sin(it.an) * face - it.stand.x, -Math.cos(it.an) * face - it.stand.z); it.turn = O.rotation.y;          // face: اللوحة تواجه من يقف أمام المعروض على هذا البعد من الوسط
    O.updateMatrix(); stands.setMatrixAt(it.i, O.matrix); });
  const tag = canvas(512, 208, g => { g.fillStyle = '#0b1030'; g.fillRect(0, 0, 512, 208); g.strokeStyle = '#d7a04c'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 188); g.fillStyle = '#ffe9c4'; g.font = '600 62px "El Messiri"'; g.fillText('اقترب لتقرأ', 256, 124); }), tags = inst(new THREE.PlaneGeometry(.43, .175).rotateX(-.5).translate(0, .846, .033), flat(tag), N, 'بطاقات'); for (let i = 0; i < N; i++){ stands.getMatrixAt(i, O.matrix); tags.setMatrixAt(i, O.matrix); }
  // لوحة واحدة تكفي: تُكتب من جديد حين يتغير المعروض، في خيط وحدها، ثم تظهر
  const bt = slate();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), flat(bt)); board.name = 'لوحة'; const back = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w + .03, BOARD.h + .03, .024), new THREE.MeshBasicMaterial({ color: '#8a6428', toneMapped: false })); back.position.z = -.014; back.name = 'ظهر اللوحة'; const B = new THREE.Group(); B.add(back, board); B.visible = false; G.add(B); if (cfg.plateY){ stands.count = tags.count = 0; const leg = new THREE.Mesh(new THREE.BoxGeometry(.05, .98, .05).translate(0, -BOARD.h / 2 - .49, -.02), back.material); leg.name = 'ساق اللوحة'; B.add(leg); } board.userData.act = { kind: 'board' };
  // بُعد الزائر عن المعروض: عن صورته، وإن كان معها مجسم في وسط القوس فعن أقربها، ومعها اللوحة نفسها
  let held = null; const away = (it, h) => { let d = Math.hypot(h.x - it.pos.x, h.z - it.pos.z); if (X0){ d = Math.min(d, Math.hypot(h.x + Math.sin(it.an) * (R + .5), h.z + Math.cos(it.an) * (R + .5)), Math.hypot(h.x - it.stand.x, h.z - it.stand.z)); } return d; };
  let shown = null, want = null, k1 = 0, turn = 0, ready = false;
  const plain = ({ title, era, place, verse, line, body, fact, img, page, by, lic, n, of }) => ({ title, era, place, verse, line, body, fact, img, page, by, lic, n, of });
  async function write(a, fresh){ const me = ++turn, r = await scribe('board', plain(a)).catch(e => { console.warn('لوحة', e.message); return null; }); if (!r) return; if (me !== turn || api.dead){ r.image?.close?.(); return; } api.complete = r.info; lay(bt, r.image); ready = true; if (fresh && shown) api.opened?.(shown); }
  const api = { items, group: G, board, B, get shown(){ return B.visible ? shown : null; }, count: N, complete: null,
    show(it){ want = it; },
    update(dt, head){
      if (want !== shown){ k1 -= dt * 7; if (k1 <= 0){ k1 = 0; shown = want; ready = false; turn++; if (shown){ shown.page = 0; B.position.set(shown.stand.x, .97 + BOARD.h / 2, shown.stand.z); B.rotation.y = shown.turn; write(shown.a.pages ? shown.a.pages[0] : shown.a, true); } } }
      else if (shown && ready) k1 = Math.min(1, k1 + dt * 5);
      B.visible = !!shown && k1 > .01; const e = k1 * k1 * (3 - 2 * k1); B.scale.set(1, Math.max(.001, e), 1); if (shown) B.position.y = .97 + BOARD.h / 2 * e;
      // النور يتبع الزائر من لوحة إلى لوحة، كما في الموقع
      for (const it of items){ const d = Math.hypot(head.x - it.pos.x, head.z - it.pos.z), to = clamp(1.12 - (d - 2.4) * .055, .74, 1); it.lit = lerp(it.lit, it === want ? 1 : to, 1 - Math.exp(-dt * 4)); it.pic.material.color.setScalar(it.lit); }
    },
    // أي معروض لوحته ظاهرة؟ تظهر وحدها حين يقترب من معروض أمامه (near)، ثم تثبت مهما التفت أو أشار حتى يبتعد (far).
    // ولا تتبدل وهو بين معروضين إلا إن اتجه إلى الثاني وصار أقرب إليه بوضوح. ومن بعيد يكفي أن يشير إلى الصورة
    pick(P, near = 3.4, far = 4.8){
      const h = P.head; let best = null, bd = 1e9; for (const it of items){ const d = away(it, h), x = it.pos.x - h.x, z = it.pos.z - h.z; if (d < bd && (x * P.dir.x + z * P.dir.z) / Math.hypot(x, z) > .35){ bd = d; best = it; } }
      if (held && away(held, h) > far && !(P.pointing?.kind === 'exhibit' && P.pointing.it === held)) held = null;
      if (best && bd < near && (!held || best !== held && away(held, h) > bd + .4)) held = best;
      if (!held && P.pointing?.kind === 'exhibit') held = P.pointing.it; api.show(held); return held; },
    nearest(head, dir, max = 3){ let best = null, bd = max; for (const it of items){ const dx = it.pos.x - head.x, dz = it.pos.z - head.z, d = Math.hypot(dx, dz); if (d < bd && (dx * dir.x + dz * dir.z) / d > .55){ bd = d; best = it; } } return best; },
    // الصفحة التالية من لوحة لها صفحات، وتتبدل الصورة المعلقة إن كان للصفحة صورة
    async turn(it, ready){ const P = it.a.pages; if (!P) return; it.page = ((it.page || 0) + 1) % P.length; const a = P[it.page]; write(a); if (a.img){ await photos(P); if (a.photo && it.src !== a.photo){ it.src = a.photo; await put(it, a, ready).catch(e => console.warn('صورة', e.message)); } } },
    async load(ready){
      await photos(list); let done = 0; const q = [...items], one = async () => { for (let it; (it = q.shift());){ if (!it.a.photo || api.dead) continue; try { it.src = it.a.photo; await put(it, it.a, ready); done++; } catch (e){ console.warn('صورة', it.a.short, e.message); } } }; await Promise.all([one(), one(), one()]); return done; }
  };
  async function put(it, a, ready){ const im = await bitmap(a.photo); if (api.dead){ im.close(); return; } const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { im.close(); t.onUpdate = null; }; const r = im.width / im.height; let w = cfg.w, h = w / r; if (h > cfg.h){ h = cfg.h; w = h * r; } await ready(t); if (api.dead){ t.dispose(); return; } const old = it.pic.material.map; it.pic.material.map = t; old.dispose(); size(it, w, h); it.loaded = true; }
  api.reflect = [frames, ...items.map(i => i.pic), stands]; return api;
}
