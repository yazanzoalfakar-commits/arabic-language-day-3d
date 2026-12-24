// اللوحات الكبيرة خلف الشاعر: رسمها، وصورها، وأزرارها
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const GOLD = '#D9B25F', PALE = '#FFF6DE';
// ألوان اللوحة: لون بطاقات المعرض، ولكل شاعر أن يحدد لونه في poets.js
const MUSEUM = { on: ['#1F3678', '#0E1A45'], off: ['#26418F', '#14235A'], glow: 'rgba(96,132,230,.55)', deep: '#0A1333', soft: '#DCE3F7', lit: '#3355B4', ink: '#0E1A45' }; let TH = MUSEUM;
export const ACT = { play: 'تشغيل الصوت', stop: 'إيقاف الصوت', hide: 'إخفاء اللوحات', prev: 'السابقة', next: 'التالية' };
export function wrap(g, text, max){ const out = []; let l = ''; for (const w of text.split(' ')){ const n = l ? l + ' ' + w : w; if (g.measureText(n).width > max && l){ out.push(l); l = w; } else l = n; } out.push(l); return out; }
export function put(g, text, x, y, font, color, align = 'center'){ g.font = font; g.fillStyle = color; g.textAlign = align; g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.fillText(text, x, y); }
export function arch(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.bezierCurveTo(x, y + r * .42, x + w * .33, y + r * .3, x + w / 2, y); g.bezierCurveTo(x + w * .67, y + r * .3, x + w, y + r * .42, x + w, y + r); g.lineTo(x + w, y + h); g.closePath(); }
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// زجاج داكن شفاف يظهر المكان من ورائه، بلون الشاعر، وأركانه مقوّسة إلى الداخل كالزخرفة العربية
const GLASS = { open: .64, shut: .5 };                  // كلما زاد الرقم قلّت الشفافية
function cartouche(g, W, H, m, r){ g.beginPath(); g.moveTo(m + r, m); g.lineTo(W - m - r, m); g.arc(W - m, m, r, Math.PI, Math.PI / 2, true); g.lineTo(W - m, H - m - r); g.arc(W - m, H - m, r, -Math.PI / 2, Math.PI, true); g.lineTo(m + r, H - m); g.arc(m, H - m, r, 0, -Math.PI / 2, true); g.lineTo(m, m + r); g.arc(m, m, r, Math.PI / 2, 0, true); g.closePath(); }
function plate(g, W, H, on){
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, TH.on[1]); f.addColorStop(1, TH.deep);
  cartouche(g, W, H, 24, 46); g.globalAlpha = on ? GLASS.open : GLASS.shut; g.fillStyle = f; g.fill(); g.globalAlpha = .9; g.strokeStyle = GOLD; g.lineWidth = 3.5; g.stroke(); g.globalAlpha = .35; cartouche(g, W, H, 36, 46); g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
}
function lattice(g, W, H){                              // نجوم خفيفة على اللوحة المغلقة
  g.save(); cartouche(g, W, H, 36, 46); g.clip(); g.strokeStyle = 'rgba(217,178,95,.16)'; g.lineWidth = 3;
  const s = 116; for (let y = H / 2 % s - s; y < H + s; y += s) for (let x = W / 2 % s - s; x < W + s; x += s){ g.beginPath(); for (let i = 0; i <= 16; i++){ const a = i * Math.PI / 8, r = i % 2 ? 34 : 58; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  g.restore();
}
// صورة تملأ إطارها. at: موضع التركيز من الصورة (٠ إلى ١)
function picture(g, im, x, y, w, h){
  rrect(g, x, y, w, h, 14); g.fillStyle = TH.deep; g.fill();
  if (im.el){
    const iw = im.el.naturalWidth, ih = im.el.naturalHeight, s = Math.max(w / iw, h / ih) * (im.zoom || 1), sw = w / s, sh = h / s, [ax, ay] = im.at || [.5, .5];
    g.save(); g.clip(); g.drawImage(im.el, clamp(iw * ax - sw / 2, 0, iw - sw), clamp(ih * ay - sh / 2, 0, ih - sh), sw, sh, x, y, w, h); g.restore();
  }
  rrect(g, x, y, w, h, 14); g.strokeStyle = GOLD; g.lineWidth = 4; g.stroke();
}
function gallery(g, list, W, y, h, cap){                // الصور جنبًا إلى جنب، وتحت كل صورة عنوانها
  const M = 76, G = 28, w = (W - M * 2 - G * (list.length - 1)) / list.length;
  list.forEach((im, i) => {
    const x = W - M - w - i * (w + G); picture(g, im, x, y, w, h);
    g.font = `400 ${cap}px Amiri`; const px = Math.min(cap, cap * w / g.measureText(im.caption).width); ink(g, im.caption, x + w / 2, y + h + cap * 1.15, `400 ${px}px Amiri`, TH.soft);
  });
}
// أكبر خط يتسع له المكان، ثم يكتب الفقرات أو الصفوف [عنوان، قيمة]
// كتابة على الزجاج: حد داكن رفيع حول الحروف يبقيها واضحة مهما كان وراءها
function ink(g, text, x, y, font, color, align = 'center'){ g.font = font; g.textAlign = align; g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(8,5,3,.5)'; g.strokeText(text, x, y); put(g, text, x, y, font, color, align); }
function flow(g, items, W, y, H, maxPx){
  const M = 84, w = W - M * 2; let px = maxPx, L; const height = () => L.reduce((s, l) => s + l.gap + px * 1.42, 0);
  for (; px > 34; px -= 2){
    L = [];
    for (const it of items){ const row = Array.isArray(it), pad = row ? px * 3.4 : 0; g.font = `400 ${px}px Amiri`;
      wrap(g, row ? it[1] : it, w - pad).forEach((t, i) => L.push({ t, pad, head: row && !i ? it[0] : null, gap: !i && L.length ? px * (row ? .22 : .3) : 0 })); }
    if (height() <= H) break;
  }
  let cy = y + Math.min(40, Math.max(0, (H - height()) / 2)) + px * 1.05;
  for (const l of L){ cy += l.gap; if (l.head) ink(g, l.head, W - M, cy, `600 ${px * .86}px "Reem Kufi"`, GOLD, 'right'); ink(g, l.t, W - M - l.pad, cy, `400 ${px}px Amiri`, PALE, 'right'); cy += px * 1.42; }
}
const sideDraw = k => (g, p, W, H) => {
  const s = p.panels[k], tall = H > W, ih = tall ? 330 : 350, cap = tall ? 38 : 42;
  gallery(g, s.images, W, 74, ih, cap); let y = 74 + ih + cap * 1.6 + 84;
  ink(g, s.title, W / 2, y, `700 ${tall ? 84 : 92}px "Reem Kufi"`, GOLD); if (s.sub){ y += 66; ink(g, s.sub, W / 2, y, '400 50px Amiri', PALE); }
  flow(g, s.text, W, y + 18, H - 176 - y - 18, tall ? 66 : 64);
};
const verseBox = W => { const tall = W < 1600, right = W - 80, left = tall ? 80 : 820; return { tall, right, left, cx: (left + right) / 2, big: tall ? 100 : 122, y0: tall ? 150 : 165, dy: tall ? 128 : 150 }; };
function verseDraw(g, p, W, H){
  const s = p.panels[2], im = s.images[0], { tall, right, left, cx, y0, dy } = verseBox(W);
  if (tall && im.el){ const e = im.el, k = Math.max(W / e.naturalWidth, H / e.naturalHeight), w = e.naturalWidth * k, h = e.naturalHeight * k; g.save(); rrect(g, 44, 44, W - 88, H - 88, 16); g.clip(); g.globalAlpha = .16; g.drawImage(e, (W - w) / 2, (H - h) / 2, w, h); g.restore(); }
  if (!tall){ picture(g, im, 76, 76, 700, 460); ink(g, im.caption, 426, 596, '400 44px Amiri', TH.soft); }
  const y = y0 + dy + (tall ? 92 : 104), m = tall ? 38 : 46; g.font = '400 60px Amiri'; const px = Math.min(tall ? 46 : 66, 60 * (right - left) / g.measureText(s.more).width); ink(g, s.more, cx, y, `400 ${px}px Amiri`, '#FFF6DE');
  g.font = `400 ${m}px Amiri`; wrap(g, s.text, right - left).forEach((l, i) => ink(g, l, cx, y + 70 + i * m * 1.35, `400 ${m}px Amiri`, TH.soft));
}
// البيت في طبقة وحده: يُرسم مرة واحدة، ثم يكشفه كرت الشاشة من اليمين إلى اليسار بلا إعادة رسم
const LINES = 4;
function verseLayer(){
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let tex = null;
  const u = { map: { value: null }, rev: { value: 0 }, alpha: { value: 1 }, n: { value: 1 }, size: { value: new THREE.Vector2(1, 1) }, line: { value: Array.from({ length: LINES }, () => new THREE.Vector4()) } };
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float rev, alpha, n; uniform vec2 size; uniform vec4 line[${LINES}]; varying vec2 vU;
      void main(){ vec4 t = texture2D(map, vU); vec2 p = vec2(vU.x, 1. - vU.y) * size; float show = 0., glow = 0.;
        for (int i = 0; i < ${LINES}; i++){ if (float(i) >= n) break; vec4 L = line[i]; float r = clamp(rev * n - float(i), 0., 1.), x = L.x - L.y * r; if (p.y > L.z && p.y <= L.w && r > 0.) show = smoothstep(x - 2., x + 2., p.x); if (r > 0. && r < 1.) glow = .75 * max(0., 1. - distance(p, vec2(x, L.w - 45. - 34.)) / 70.); }
        float a = max(t.a * show, glow); gl_FragColor = vec4(mix(vec3(1., .72, .28), t.rgb, clamp(t.a * show / max(a, .001), 0., 1.)), a * alpha);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -.9; m.position.z = .002;
  return { m, u, draw(p, W, H, w){
    const { right, left, cx, big, y0, dy } = verseBox(W), h = Math.min(H, Math.ceil(y0 + dy * (p.verse.length - 1) + big * .75)), k = w / W; c.width = W; c.height = h;
    p.verse.slice(0, LINES).forEach((l, i) => { const y = y0 + i * dy, f = `700 ${big}px Amiri`; g.font = f; const tw = Math.min(right - left, g.measureText(l).width + 40); ink(g, l, cx, y, f, '#F3D58A'); u.line.value[i].set(cx + tw / 2, tw, i ? y - dy + 45 : 0, i === p.verse.length - 1 ? h : y + 45); });
    u.n.value = Math.min(LINES, p.verse.length); u.size.value.set(W, h); tex?.dispose(); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; u.map.value = tex;
    m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(w, h * k); m.position.y = (H - h) * k / 2; return tex; } };
}
const STRIP = 110;                                      // شريط الأزرار طبقة صغيرة وحده، فلا تُعاد اللوحة كلها مع كل ضغطة
// [عرض اللوحة وارتفاعها بالبكسل، وعرضها بالمتر]: عريضة للحاسوب والنظارة، وطولية للجوال
const WIN = [
  { title: 'الاسم والعصر', wide: [1400, 1230, 1.6], tall: [1100, 1500, 1.25], draw: sideDraw(0) },
  { title: 'نبذة عنه', wide: [1400, 1230, 1.6], tall: [1100, 1500, 1.25], draw: sideDraw(1) },
  { title: 'من شعره', wide: [2400, 690, 3.05], tall: [1300, 700, 1.7], verse: true, draw: verseDraw },
];

export class Win {
  constructor(i, ctx){                                  // ctx: { many, reduced, playing, shown }
    Object.assign(this, { i, ctx, def: WIN[i], open: false, k: 0, vis: 1, rev: 0, hot: null, dirty: true, dwell: 0, last: 0, base: 1 });
    this.faces = [.5, 1].map(k => { const c = document.createElement('canvas'); return { k, c, g: c.getContext('2d', { willReadFrequently: true }), tex: null, key: null }; });   // وجه مغلق بنصف الدقة، ووجه مفتوح: كلاهما جاهز قبل الحاجة إليه
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); this.mesh.renderOrder = -1;
    this.mesh.userData.win = this;
    this.sc = document.createElement('canvas'); this.sg = this.sc.getContext('2d', { willReadFrequently: true }); this.strip = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); this.strip.renderOrder = -.8; this.strip.position.z = .004; this.mesh.add(this.strip);
    if (this.def.verse){ this.verse = verseLayer(); this.mesh.add(this.verse.m); }
    this.shape('wide');
  }
  shape(mode){
    if (this.mode === mode) return; this.mode = mode; [this.W, this.H, this.w] = this.def[mode]; this.h = this.w * this.H / this.W;
    for (const f of this.faces){ f.c.width = this.W * f.k; f.c.height = this.H * f.k; f.tex?.dispose(); f.tex = new THREE.CanvasTexture(f.c); f.tex.colorSpace = THREE.SRGBColorSpace; f.tex.anisotropy = 8; f.key = null; }
    this.mesh.material.map = this.tex; this.mesh.material.needsUpdate = true;
    this.mesh.geometry.dispose(); this.mesh.geometry = new THREE.PlaneGeometry(this.w, this.h); this.dirty = true;
    this.sc.width = this.W; this.sc.height = STRIP; this.stex?.dispose(); this.stex = new THREE.CanvasTexture(this.sc); this.stex.colorSpace = THREE.SRGBColorSpace; this.stex.anisotropy = 4; this.strip.material.map = this.stex; this.strip.material.needsUpdate = true;
    this.strip.geometry.dispose(); this.strip.geometry = new THREE.PlaneGeometry(this.w, this.w * STRIP / this.W);
  }
  buttons(){
    const { W, H, ctx, def } = this, a = [ctx.many && 'prev', 'play', 'stop', 'hide', ctx.many && 'next'].filter(Boolean), left = def.verse && this.mode === 'wide' ? 800 : 76, room = W - 76 - left, gap = 18;
    const bw = Math.min(340, (room - gap * (a.length - 1)) / a.length), bh = def.verse ? 74 : 86, x0 = left + room / 2 + (a.length * (bw + gap) - gap) / 2;
    return a.map((act, i) => ({ act, x: x0 - i * (bw + gap) - bw, y: H - 68 - bh, w: bw, h: bh }));
  }
  setOpen(v){ if (this.open === v) return; this.open = v; this.mesh.material.map = this.tex; this.dirty = true; if (v) this.rev = this.ctx.reduced ? 1 : 0; }
  hit(uv){ if (!this.open) return 'open'; const x = uv.x * this.W, y = (1 - uv.y) * this.H; return this.buttons().find(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)?.act || 'zoom'; }
  get tex(){ return this.faces[+this.open].tex; }
  want(o){ return this.mode + (o ? this.st.p.panels[this.i].images.filter(i => i.el).length : ''); }
  stale(o = this.open){ return this.faces[+o].key !== this.want(o); }
  // يرسم الأزرار، ثم وجه اللوحة إن تغيّر محتواه. الأزرار وحدها تُرسم في الشريط الصغير
  draw(p, o = this.open){
    TH = p.theme || MUSEUM; if (o === this.open){ this.dirty = false; this.drawStrip(); } if (!this.stale(o)) return;
    const { def: d, W, H } = this, f = this.faces[+o], g = f.g; f.key = this.want(o); g.setTransform(f.k, 0, 0, f.k, 0, 0); g.clearRect(0, 0, W, H); plate(g, W, H, o);
    if (!o){
      lattice(g, W, H); const y = H / 2 + 10;
      g.save(); g.shadowColor = '#000'; g.shadowBlur = 26 * f.k; for (let i = 0; i < 3; i++) put(g, d.title, W / 2, y, '700 128px "Reem Kufi"', PALE); ink(g, 'انظر إليّ أو اضغط لأُفتح', W / 2, y + 100, '400 62px Amiri', '#FFE7AE'); g.restore();
    } else { d.draw(g, p, W, H); if (this.verse && this.vmode !== this.mode){ this.vmode = this.mode; this.vtex = this.verse.draw(p, W, H, this.w); } }
    f.tex.needsUpdate = true;
  }
  drawStrip(){
    const { sg: g, W, H } = this, B = this.open ? this.buttons() : [], mid = this.open ? B[0].y + B[0].h / 2 : H / 2 + 160, on = this.ctx.playing(this.i); this.strip.position.y = (H / 2 - mid) * this.w / W; g.clearRect(0, 0, W, STRIP);
    if (!this.open && this.dwell > 0){ g.strokeStyle = PALE; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2 + 260, STRIP / 2); g.lineTo(W / 2 + 260 - 520 * this.dwell, STRIP / 2); g.stroke(); }
    for (const b of B){
      const y = (STRIP - b.h) / 2, lit = (b.act === 'play' && on) || (b.act === 'stop' && !on), h = this.hot === b.act;
      rrect(g, b.x, y, b.w, b.h, b.h / 2); g.globalAlpha = h || lit ? 1 : .6; g.fillStyle = h ? GOLD : lit ? TH.lit : TH.deep; g.fill(); g.globalAlpha = 1; g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
      if (h && this.dwell > 0){ g.save(); g.clip(); g.fillStyle = '#FFF1C9'; g.fillRect(b.x + b.w * (1 - this.dwell), y, b.w * this.dwell, b.h); g.restore(); }
      put(g, ACT[b.act], b.x + b.w / 2, y + b.h / 2 + 14, `600 ${Math.min(44, b.w / 6.6)}px "Reem Kufi"`, h ? TH.ink : PALE);
    }
    this.stex.needsUpdate = true;
  }
  update(dt, t, p){
    const k = 1 - Math.exp(-dt * 6); this.k += ((this.open ? 1 : 0) - this.k) * k; this.vis += ((this.ctx.shown() ? 1 : 0) - this.vis) * k;
    this.mesh.visible = this.vis > .01; this.mesh.scale.setScalar(this.base * (.92 + .08 * this.k)); this.mesh.material.opacity = this.vis; this.strip.material.opacity = Math.min(1, this.mesh.material.opacity * 1.2); if (!this.mesh.visible) return;
    if (this.verse){ if (this.open && this.rev < 1) this.rev = Math.min(1, this.rev + dt / 6); this.verse.m.visible = this.open && this.rev > 0; this.verse.u.rev.value = this.rev; this.verse.u.alpha.value = this.mesh.material.opacity; }
  }
}
export async function loadImages(p, done){              // محفوظة مع الموقع في museum/photos، وما ليس فيها يُطلب من ويكيميديا كومنز
  const all = p.panels.flatMap(s => s.images).filter(i => !i.el); if (!all.length) return; const by = {};
  const L = await fetch('../museum/photos/photos.json?v=2').then(r => r.json()).catch(() => ({})); for (const i of all){ const q = L['File:' + i.file]; if (q) by['File:' + i.file] = '../museum/photos/' + q.src; }
  const need = all.filter(i => !by['File:' + i.file]);
  if (need.length){ const j = await (await fetch('https://commons.wikimedia.org/w/api.php?origin=*&format=json&action=query&prop=imageinfo&iiprop=url&iiurlwidth=960&titles=' + encodeURIComponent(need.map(i => 'File:' + i.file).join('|')))).json();
  Object.values(j.query.pages).forEach(q => { if (q.imageinfo) by[q.title] = q.imageinfo[0].thumburl; }); }
  await Promise.all(all.map(i => new Promise(res => { const src = by['File:' + i.file]; if (!src) return res(); const e = new Image(); e.crossOrigin = 'anonymous'; e.onload = () => { i.el = e; done(); res(); }; e.onerror = res; e.src = src; })));
}
