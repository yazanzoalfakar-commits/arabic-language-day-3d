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

function plate(g, W, H, on){
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, (on ? TH.on : TH.off)[0]); f.addColorStop(1, (on ? TH.on : TH.off)[1]);
  g.save(); g.shadowColor = TH.glow; g.shadowBlur = 26; rrect(g, 28, 28, W - 56, H - 56, 26); g.fillStyle = f; g.fill(); g.restore();
  g.strokeStyle = GOLD; g.lineWidth = 7; g.stroke(); g.lineWidth = 2; g.globalAlpha = .7; rrect(g, 44, 44, W - 88, H - 88, 16); g.stroke(); g.globalAlpha = 1; g.fillStyle = GOLD;
  for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]){ g.beginPath(); for (let i = 0; i < 16; i++){ const a = i * Math.PI / 8, r = i % 2 ? 13 : 21; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
}
function lattice(g, W, H){                              // مشربية اللوحة المغلقة
  g.save(); rrect(g, 44, 44, W - 88, H - 88, 16); g.clip(); g.strokeStyle = 'rgba(217,178,95,.28)'; g.lineWidth = 4;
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
    g.font = `400 ${cap}px Amiri`; const px = Math.min(cap, cap * w / g.measureText(im.caption).width); put(g, im.caption, x + w / 2, y + h + cap * 1.15, `400 ${px}px Amiri`, TH.soft);
  });
}
// أكبر خط يتسع له المكان، ثم يكتب الفقرات أو الصفوف [عنوان، قيمة]
function flow(g, items, W, y, H, maxPx){
  const M = 84, w = W - M * 2; let px = maxPx, L; const height = () => L.reduce((s, l) => s + l.gap + px * 1.42, 0);
  for (; px > 34; px -= 2){
    L = [];
    for (const it of items){ const row = Array.isArray(it), pad = row ? px * 3.4 : 0; g.font = `400 ${px}px Amiri`;
      wrap(g, row ? it[1] : it, w - pad).forEach((t, i) => L.push({ t, pad, head: row && !i ? it[0] : null, gap: !i && L.length ? px * (row ? .22 : .3) : 0 })); }
    if (height() <= H) break;
  }
  let cy = y + Math.min(40, Math.max(0, (H - height()) / 2)) + px * 1.05;
  for (const l of L){ cy += l.gap; if (l.head) put(g, l.head, W - M, cy, `600 ${px * .86}px "Reem Kufi"`, GOLD, 'right'); put(g, l.t, W - M - l.pad, cy, `400 ${px}px Amiri`, PALE, 'right'); cy += px * 1.42; }
}
const sideDraw = k => (g, p, W, H) => {
  const s = p.panels[k], tall = H > W, ih = tall ? 330 : 350, cap = tall ? 38 : 42;
  gallery(g, s.images, W, 74, ih, cap); let y = 74 + ih + cap * 1.6 + 84;
  put(g, s.title, W / 2, y, `700 ${tall ? 84 : 92}px "Reem Kufi"`, GOLD); if (s.sub){ y += 66; put(g, s.sub, W / 2, y, '400 50px Amiri', PALE); }
  flow(g, s.text, W, y + 18, H - 176 - y - 18, tall ? 66 : 64);
};
function verseDraw(g, p, W, H, rev){
  const s = p.panels[2], im = s.images[0], tall = W < 1600, right = W - 80, left = tall ? 80 : 820, cx = (left + right) / 2, big = tall ? 100 : 122, y0 = tall ? 150 : 165, dy = tall ? 128 : 150;
  if (tall && im.el){ const e = im.el, k = Math.max(W / e.naturalWidth, H / e.naturalHeight), w = e.naturalWidth * k, h = e.naturalHeight * k; g.save(); rrect(g, 44, 44, W - 88, H - 88, 16); g.clip(); g.globalAlpha = .16; g.drawImage(e, (W - w) / 2, (H - h) / 2, w, h); g.restore(); }
  if (!tall){ picture(g, im, 76, 76, 700, 460); put(g, im.caption, 426, 596, '400 44px Amiri', TH.soft); }
  p.verse.forEach((l, i) => {                           // يظهر البيت من اليمين إلى اليسار
    const y = y0 + i * dy, r = clamp(rev * p.verse.length - i), f = `700 ${big}px Amiri`; if (r <= 0) return; g.font = f; const w = Math.min(right - left, g.measureText(l).width + 40), x1 = cx + w / 2, xr = x1 - w * r;
    g.save(); g.beginPath(); g.rect(xr, y - big * 1.35, w * r, big * 2.1); g.clip(); put(g, l, cx, y, f, '#F3D58A'); g.restore();
    if (r < 1){ const q = g.createRadialGradient(xr, y - 34, 0, xr, y - 34, 70); q.addColorStop(0, 'rgba(255,225,150,.75)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(xr - 70, y - 104, 140, 140); }
  });
  const y = y0 + dy + (tall ? 92 : 104), m = tall ? 38 : 46; g.font = '400 60px Amiri'; const px = Math.min(tall ? 46 : 66, 60 * (right - left) / g.measureText(s.more).width); put(g, s.more, cx, y, `400 ${px}px Amiri`, '#FFF6DE');
  g.font = `400 ${m}px Amiri`; wrap(g, s.text, right - left).forEach((l, i) => put(g, l, cx, y + 70 + i * m * 1.35, `400 ${m}px Amiri`, TH.soft));
}
// [عرض اللوحة وارتفاعها بالبكسل، وعرضها بالمتر]: عريضة للحاسوب والنظارة، وطولية للجوال
const WIN = [
  { title: 'الاسم والعصر', wide: [1400, 1230, 1.6], tall: [1100, 1500, 1.25], draw: sideDraw(0) },
  { title: 'نبذة عنه', wide: [1400, 1230, 1.6], tall: [1100, 1500, 1.25], draw: sideDraw(1) },
  { title: 'من شعره', wide: [2400, 690, 3.05], tall: [1300, 700, 1.7], verse: true, draw: verseDraw },
];

export class Win {
  constructor(i, ctx){                                  // ctx: { many, reduced, playing, shown }
    Object.assign(this, { i, ctx, def: WIN[i], open: false, k: 0, vis: 1, rev: 0, hot: null, dirty: true, dwell: 0, last: 0, base: 1 });
    this.c = document.createElement('canvas'); this.g = this.c.getContext('2d');
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); this.mesh.renderOrder = -1;
    this.mesh.userData.win = this; this.shape('wide');
  }
  shape(mode){
    if (this.mode === mode) return; this.mode = mode; [this.W, this.H, this.w] = this.def[mode]; this.h = this.w * this.H / this.W; this.c.width = this.W; this.c.height = this.H;
    this.tex?.dispose(); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.mesh.material.map = this.tex; this.mesh.material.needsUpdate = true;
    this.mesh.geometry.dispose(); this.mesh.geometry = new THREE.PlaneGeometry(this.w, this.h); this.dirty = true;
  }
  buttons(){
    const { W, H, ctx, def } = this, a = [ctx.many && 'prev', 'play', 'stop', 'hide', ctx.many && 'next'].filter(Boolean), left = def.verse && this.mode === 'wide' ? 800 : 76, room = W - 76 - left, gap = 18;
    const bw = Math.min(340, (room - gap * (a.length - 1)) / a.length), bh = def.verse ? 74 : 86, x0 = left + room / 2 + (a.length * (bw + gap) - gap) / 2;
    return a.map((act, i) => ({ act, x: x0 - i * (bw + gap) - bw, y: H - 68 - bh, w: bw, h: bh }));
  }
  setOpen(v){ if (this.open === v) return; this.open = v; this.dirty = true; if (v) this.rev = this.ctx.reduced ? 1 : 0; }
  hit(uv){ if (!this.open) return 'open'; const x = uv.x * this.W, y = (1 - uv.y) * this.H; return this.buttons().find(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)?.act || 'zoom'; }
  draw(p){
    const { g, def: d, W, H } = this; TH = p.theme || MUSEUM; g.clearRect(0, 0, W, H); plate(g, W, H, this.open);
    if (!this.open){
      lattice(g, W, H); const y = H / 2 + 10;
      g.save(); g.shadowColor = '#000'; g.shadowBlur = 26; for (let i = 0; i < 3; i++) put(g, d.title, W / 2, y, '700 128px "Reem Kufi"', PALE); put(g, 'انظر إليّ أو اضغط لأُفتح', W / 2, y + 100, '400 60px Amiri', GOLD); g.restore();
      if (this.dwell > 0){ g.strokeStyle = PALE; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2 + 260, y + 150); g.lineTo(W / 2 + 260 - 520 * this.dwell, y + 150); g.stroke(); }
    } else {
      d.draw(g, p, W, H, this.rev); const on = this.ctx.playing();
      for (const b of this.buttons()){
        const lit = (b.act === 'play' && on) || (b.act === 'stop' && !on), h = this.hot === b.act;
        rrect(g, b.x, b.y, b.w, b.h, b.h / 2); g.fillStyle = h ? GOLD : lit ? TH.lit : TH.deep; g.fill(); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
        if (h && this.dwell > 0){ g.save(); g.clip(); g.fillStyle = '#FFF1C9'; g.fillRect(b.x + b.w * (1 - this.dwell), b.y, b.w * this.dwell, b.h); g.restore(); }
        put(g, ACT[b.act], b.x + b.w / 2, b.y + b.h / 2 + 14, `600 ${Math.min(44, b.w / 6.6)}px "Reem Kufi"`, h ? TH.ink : PALE);
      }
    }
    this.tex.needsUpdate = true; this.dirty = false;
  }
  update(dt, t, p){
    const k = 1 - Math.exp(-dt * 6); this.k += ((this.open ? 1 : 0) - this.k) * k; this.vis += ((this.ctx.shown() ? 1 : 0) - this.vis) * k;
    this.mesh.visible = this.vis > .01; this.mesh.scale.setScalar(this.base * (.92 + .08 * this.k)); this.mesh.material.opacity = (.62 + .38 * this.k) * this.vis; if (!this.mesh.visible) return;
    if (this.open && this.def.verse && this.rev < 1){ this.rev = Math.min(1, this.rev + dt / 6); if (t - this.last > .05 || this.rev === 1){ this.last = t; this.dirty = true; } }
    if (this.dirty) this.draw(p);
  }
}
export async function loadImages(p, done){              // من ويكيميديا كومنز كبقية صور المتحف
  const all = p.panels.flatMap(s => s.images).filter(i => !i.el); if (!all.length) return;
  const j = await (await fetch('https://commons.wikimedia.org/w/api.php?origin=*&format=json&action=query&prop=imageinfo&iiprop=url&iiurlwidth=960&titles=' + encodeURIComponent(all.map(i => 'File:' + i.file).join('|')))).json(), by = {};
  Object.values(j.query.pages).forEach(q => { if (q.imageinfo) by[q.title] = q.imageinfo[0].thumburl; });
  await Promise.all(all.map(i => new Promise(res => { const src = by['File:' + i.file]; if (!src) return res(); const e = new Image(); e.crossOrigin = 'anonymous'; e.onload = () => { i.el = e; done(); res(); }; e.onerror = res; e.src = src; })));
}
