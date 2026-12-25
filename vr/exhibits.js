// تعليق المعروضات في قاعتها، واللوحة العربية التي تظهر بجانب المعروض على حامل
import * as THREE from 'three';
import { TAU, canvas, wrap, fit, flat, lerp, clamp } from './kit.js';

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
async function bitmap(url, tries = 0){ try { const r = await fetch(url + (tries ? (url.includes('?') ? '&' : '?') + 'retry=' + tries : '')); if (!r.ok) throw new Error(r.status); return await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); } catch (e){ if (tries > 2) throw e; await new Promise(r => setTimeout(r, 800 * (tries + 1))); return bitmap(url, tries + 1); } }

const lines = html => html.split(/<br>|<small>/).map(s => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
// سطر التعريف: للشعراء بيت من شطرين، ولا يُكرر إن كان هو نفسه البيت المكتوب فوقه
export const lead = a => Array.isArray(a.line) ? (a.verse.includes(a.line[0]) ? '' : a.line.join(' … ')) : a.line || '';
const source = a => (a.by ? `${a.by} · ${a.lic} · ` : '') + (a.page ? decodeURIComponent(a.page.replace(/^https?:\/\//, '')).replace(/_/g, ' ') : 'commons.wikimedia.org · ' + a.img.replace(/^File:/, ''));

/* ───── اللوحة ───── */
export const BOARD = { w: 1.02, h: 1.46, W: 1024, H: 1466 };
function paint(g, a){
  const { W, H } = BOARD, M = 66, w = W - M * 2, R = W - M, F = '"IBM Plex Sans Arabic"';
  g.fillStyle = '#0b1030'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d7a04c'; g.lineWidth = 8; g.strokeRect(16, 16, W - 32, H - 32); g.textAlign = 'right'; g.direction = 'rtl';
  const V = lines(a.verse || ''), foot = 150, para = [...(lead(a) ? [lead(a)] : []), ...a.body];
  // أكبر خط يتسع له الشرح كله: لا يُقص شيء من النص
  let s = 46, L; for (; s > 26; s -= 1){ g.font = `400 ${s}px ${F}`; L = { body: para.map(p => wrap(g, p, w)), fact: wrap(g, a.fact || '', w - 40) }; const n = L.body.flat().length, f = L.fact.length; g.font = `600 78px "El Messiri"`; L.title = wrap(g, a.title, w); g.font = '700 50px Amiri'; L.verse = V.flatMap(v => wrap(g, v, w));
    g.font = `500 36px ${F}`; L.meta = [a.era, a.place].flatMap(t => wrap(g, t, w)); L.total = 60 + L.title.length * 92 + L.meta.length * 50 + 26 + L.verse.length * 74 + 20 + n * s * 1.55 + para.length * s * .4 + f * s * 1.5 + 56; if (L.total <= H - foot) break; }
  let y = 60; const put = (t, font, color, x = R) => { g.font = font; g.fillStyle = color; g.fillText(t, x, y); };
  for (const t of L.title){ y += 80; put(t, '700 78px "El Messiri"', '#fff1d6'); y += 12; }
  for (const t of L.meta){ y += 46; put(t, `500 36px ${F}`, '#ffb65c'); y += 4; } y += 26;
  g.textAlign = 'center'; for (const t of L.verse){ y += 58; put(t, '700 50px Amiri', '#fff', W / 2); y += 16; } g.textAlign = 'right'; y += 20;
  for (const p of L.body){ for (const t of p){ y += s * 1.1; put(t, `400 ${s}px ${F}`, '#e6eaf8'); y += s * .45; } y += s * .4; }
  if (L.fact.length){ const h = L.fact.length * s * 1.5 + 34; g.fillStyle = '#1b2350'; g.fillRect(M - 22, y, w + 44, h); y += 14; for (const t of L.fact){ y += s * 1.08; put(t, `500 ${s}px ${F}`, '#ffdca6', R - 18); y += s * .42; } }
  // مصدر الصورة ظاهر دائمًا
  g.fillStyle = '#d7a04c'; g.fillRect(M, H - foot + 8, w, 2); y = H - foot + 54;
  if (a.of){ g.fillStyle = '#ffb65c'; g.beginPath(); g.roundRect(M, H - 108, 330, 74, 37); g.fill(); g.textAlign = 'center'; g.font = '600 38px "El Messiri"'; g.fillStyle = '#0b1030'; g.fillText('الصفحة التالية', M + 165, H - 58); g.textAlign = 'right'; g.font = `500 32px ${F}`; g.fillStyle = '#c9d1ea'; g.fillText(`${(a.n + 1).toLocaleString('ar-EG')} من ${a.of.toLocaleString('ar-EG')} · الصورة من ويكيميديا كومنز`, R, H - 60); return L.total <= H - foot; }
  // صورة ليست من كومنز: يُذكر أصلها كما هو
  if (a.img?.startsWith('museum:')){ put('مصدر الصورة', `500 30px ${F}`, '#c9d1ea'); g.font = `400 28px ${F}`; g.fillStyle = '#9fb0de'; wrap(g, `${a.by} · ${a.lic}`, w).slice(0, 2).forEach((b, i) => g.fillText(b, R, y + 40 + i * 36)); return L.total <= H - foot; }
  put('مصدر الصورة: ويكيميديا كومنز', `500 30px ${F}`, '#c9d1ea');
  g.direction = 'ltr'; g.textAlign = 'left'; const src = source(a); g.font = `400 24px ${F}`; let t = src; const bits = []; while (t && bits.length < 2){ let k = t.length; while (g.measureText(t.slice(0, k)).width > w) k--; bits.push(t.slice(0, k)); t = t.slice(k); } g.fillStyle = '#9fb0de'; bits.forEach((b, i) => g.fillText(b, M, y + 40 + i * 30)); g.direction = 'rtl';
  return L.total <= H - foot;
}

/* ───── القاعة: إطارات وصور وأسماء، وحوامل نحاسية ثابتة ───── */
// cfg بمقاس بلندر: r نصف القطر، y ارتفاع المركز، w,h أكبر مقاس، k مقياس القاعة
export function hang(root, list, cfg, { bays, k = .8, standR, standX, lowres = false }){
  const N = list.length, step = TAU / bays, G = new THREE.Group(); G.name = 'معروضات'; root.add(G); const items = [], R = cfg.r * k, Y = cfg.y * k, X0 = (cfg.x || 0) * k;          // x: إزاحة الصورة عن وسط القوس
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1), O = new THREE.Object3D();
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
    const an = i * step, blank = canvas(256, 256, g => { g.fillStyle = cfg.dark ? '#171a2b' : '#1a2042'; g.fillRect(0, 0, 256, 256); fit(g, a.short, '600 PX "El Messiri"', 44, 220); g.fillStyle = '#c9d1ea'; g.fillText(a.short, 128, 138); });
    const pic = new THREE.Mesh(plane, flat(blank)); pic.name = 'صورة'; G.add(pic); const it = { i, a, an, pic, lit: 0, w: 1, h: 1, pos: new THREE.Vector3(), front: new THREE.Vector3() }; pic.userData.act = { kind: 'exhibit', it }; items.push(it);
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
  items.forEach(it => { const sd = cfg.plateY && it.i === N - 1 ? -1 : 1; placeAt(O, it.an, -standX * sd, 0, -standR); it.stand = O.position.clone(); O.rotation.y = it.an + sd * Math.atan2(standX, standR) * .3; it.turn = O.rotation.y; O.updateMatrix(); stands.setMatrixAt(it.i, O.matrix); });
  const tag = canvas(512, 208, g => { g.fillStyle = '#0b1030'; g.fillRect(0, 0, 512, 208); g.strokeStyle = '#d7a04c'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 188); g.fillStyle = '#ffe9c4'; g.font = '600 62px "El Messiri"'; g.fillText('اقترب لتقرأ', 256, 124); }), tags = inst(new THREE.PlaneGeometry(.43, .175).rotateX(-.5).translate(0, .846, .033), flat(tag), N, 'بطاقات'); for (let i = 0; i < N; i++){ stands.getMatrixAt(i, O.matrix); tags.setMatrixAt(i, O.matrix); }
  // لوحة واحدة لكل يد أو نظرة تكفي: يُعاد رسمها حين يتغير المعروض
  const bc = document.createElement('canvas'); bc.width = BOARD.W; bc.height = BOARD.H; const bg = bc.getContext('2d'), bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), flat(bt)); board.name = 'لوحة'; const back = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w + .03, BOARD.h + .03, .024), new THREE.MeshBasicMaterial({ color: '#8a6428', toneMapped: false })); back.position.z = -.014; back.name = 'ظهر اللوحة'; const B = new THREE.Group(); B.add(back, board); B.visible = false; G.add(B); if (cfg.plateY){ stands.count = tags.count = 0; const leg = new THREE.Mesh(new THREE.BoxGeometry(.05, .98, .05).translate(0, -BOARD.h / 2 - .49, -.02), back.material); leg.name = 'ساق اللوحة'; B.add(leg); } board.userData.act = { kind: 'board' };
  let shown = null, want = null, k1 = 0, wait = 0;
  const api = { items, group: G, board, B, get shown(){ return B.visible ? shown : null; }, count: N, complete: null,
    show(it){ want = it; },
    update(dt, head){
      if (want !== shown){ k1 -= dt * 7; if (k1 <= 0){ k1 = 0; shown = want; if (shown){ shown.page = 0; api.complete = paint(bg, shown.a.pages ? shown.a.pages[0] : shown.a); bt.needsUpdate = true; B.position.set(shown.stand.x, .97 + BOARD.h / 2, shown.stand.z); B.rotation.y = shown.turn; api.opened?.(shown); } } } else if (shown) k1 = Math.min(1, k1 + dt * 5);
      B.visible = !!shown && k1 > .01; const e = k1 * k1 * (3 - 2 * k1); B.scale.set(1, Math.max(.001, e), 1); if (shown) B.position.y = .97 + BOARD.h / 2 * e;
      // النور يتبع الزائر من لوحة إلى لوحة، كما في الموقع
      for (const it of items){ const d = Math.hypot(head.x - it.pos.x, head.z - it.pos.z), to = clamp(1.12 - (d - 2.4) * .055, .74, 1); it.lit = lerp(it.lit, it === want ? 1 : to, 1 - Math.exp(-dt * 4)); it.pic.material.color.setScalar(it.lit); }
    },
    nearest(head, dir, max = 3){ let best = null, bd = max; for (const it of items){ const dx = it.pos.x - head.x, dz = it.pos.z - head.z, d = Math.hypot(dx, dz); if (d < bd && (dx * dir.x + dz * dir.z) / d > .55){ bd = d; best = it; } } return best; },
    // الصفحة التالية من لوحة لها صفحات، وتتبدل الصورة المعلقة إن كان للصفحة صورة
    async turn(it, ready){ const P = it.a.pages; if (!P) return; it.page = ((it.page || 0) + 1) % P.length; const a = P[it.page]; api.complete = paint(bg, a); bt.needsUpdate = true; if (a.img){ await photos(P); if (a.photo && it.src !== a.photo){ it.src = a.photo; await put(it, a, ready).catch(e => console.warn('صورة', e.message)); } } },
    async load(ready){
      await photos(list); let done = 0; const q = [...items], one = async () => { for (let it; (it = q.shift());){ if (!it.a.photo || api.dead) continue; try { it.src = it.a.photo; await put(it, it.a, ready); done++; } catch (e){ console.warn('صورة', it.a.short, e.message); } } }; await Promise.all([one(), one(), one()]); return done; }
  };
  async function put(it, a, ready){ const im = await bitmap(a.photo); if (api.dead){ im.close(); return; } const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { im.close(); t.onUpdate = null; }; const r = im.width / im.height; let w = cfg.w, h = w / r; if (h > cfg.h){ h = cfg.h; w = h * r; } await ready(t); if (api.dead){ t.dispose(); return; } const old = it.pic.material.map; it.pic.material.map = t; old.dispose(); size(it, w, h); it.loaded = true; }
  api.reflect = [frames, ...items.map(i => i.pic), stands]; return api;
}
