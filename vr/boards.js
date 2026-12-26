// كل ما يُكتب على اللوحات، بلا أي شيء من مكتبة العرض: يعمل في خيط وحده (scribe-worker.js)، أو هنا إن لم يدعمه المتصفح
const TAU = Math.PI * 2, make = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function wrap(g, text, max){ const out = []; let l = ''; for (const w of text.split(/\s+/)){ const n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > max){ out.push(l); l = w; } else l = n; } if (l) out.push(l); return out; }
export function fit(g, text, font, px, max, min = 20){ do g.font = font.replace('PX', px + 'px'); while (g.measureText(text).width > max && (px -= 2) > min); return px; }
// كسر السطور من عرض كل كلمة: تُقاس الكلمة مرة بمقاس 100 ثم يُضرب عرضها في أي مقاس. فاختيار الخط المناسب لنص طويل لا يوقف الصورة. font فيه PX مكان المقاس
const words = new Map(); let ruler = null;
export function flow(text, font, size, max){
  let W = words.get(font); if (!W) words.set(font, W = new Map()); let on = false; const w = t => { let v = W.get(t); if (v === undefined){ ruler ||= make(8, 8).getContext('2d'); if (!on){ on = true; ruler.direction = 'rtl'; ruler.font = font.replace('PX', '100px'); } W.set(t, v = ruler.measureText(t).width / 100); } return v; };
  const out = [], lim = max / size * .997, sp = w(' '); let l = '', n = 0; for (const t of text.split(/\s+/)){ const q = w(t); if (l && n + sp + q > lim){ out.push(l); l = t; n = q; } else { n += l ? sp + q : q; l = l ? l + ' ' + t : t; } } if (l) out.push(l); return out;
}

const lines = html => html.split(/<br>|<small>/).map(s => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
// سطر التعريف: للشعراء بيت من شطرين، ولا يُكرر إن كان هو نفسه البيت المكتوب فوقه
export const lead = a => Array.isArray(a.line) ? (a.verse.includes(a.line[0]) ? '' : a.line.join(' … ')) : a.line || '';
const source = a => (a.by ? `${a.by} · ${a.lic} · ` : '') + (a.page ? decodeURIComponent(a.page.replace(/^https?:\/\//, '')).replace(/_/g, ' ') : 'commons.wikimedia.org · ' + a.img.replace(/^File:/, ''));

/* ───── اللوحة ───── */
export const BOARD = { w: 1.02, h: 1.46, W: 1024, H: 1466 };
const FT = '"IBM Plex Sans Arabic"', plans = new WeakMap();
// تقسيم النص على اللوحة: يُحسب مرة لكل معروض. أكبر خط يتسع له الشرح كله، فلا يُقص شيء منه
function plan(a){
  if (plans.has(a)) return plans.get(a); const w = BOARD.W - 132, foot = 150, V = lines(a.verse || ''), para = [...(lead(a) ? [lead(a)] : []), ...a.body];
  const L = { title: flow(a.title, '700 PX "El Messiri"', 78, w), verse: V.flatMap(v => flow(v, '700 PX Amiri', 50, w)), meta: [a.era, a.place].flatMap(t => flow(t || '', `500 PX ${FT}`, 36, w)) }, top = 60 + L.title.length * 92 + L.meta.length * 50 + 26 + L.verse.length * 74 + 20 + 56; let s = 46;
  for (; s > 26; s--){ L.body = para.map(p => flow(p, `400 PX ${FT}`, s, w)); L.fact = flow(a.fact || '', `500 PX ${FT}`, s, w - 40); L.total = top + L.body.flat().length * s * 1.55 + para.length * s * .4 + L.fact.length * s * 1.5; if (L.total <= BOARD.H - foot) break; }
  L.s = s; L.ok = L.total <= BOARD.H - foot; plans.set(a, L); return L;
}
function board(g, a){
  const { W, H } = BOARD, M = 66, w = W - M * 2, R = W - M, F = FT, L = plan(a), s = L.s, foot = 150;
  g.fillStyle = '#0b1030'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d7a04c'; g.lineWidth = 8; g.strokeRect(16, 16, W - 32, H - 32); g.textAlign = 'right'; g.direction = 'rtl';
  let y = 60; const put = (t, font, color, x = R) => { g.font = font; g.fillStyle = color; g.fillText(t, x, y); };
  for (const t of L.title){ y += 80; put(t, '700 78px "El Messiri"', '#fff1d6'); y += 12; }
  for (const t of L.meta){ y += 46; put(t, `500 36px ${F}`, '#ffb65c'); y += 4; } y += 26;
  g.textAlign = 'center'; for (const t of L.verse){ y += 58; put(t, '700 50px Amiri', '#fff', W / 2); y += 16; } g.textAlign = 'right'; y += 20;
  for (const p of L.body){ for (const t of p){ y += s * 1.1; put(t, `400 ${s}px ${F}`, '#e6eaf8'); y += s * .45; } y += s * .4; }
  if (L.fact.length){ const h = L.fact.length * s * 1.5 + 34; g.fillStyle = '#1b2350'; g.fillRect(M - 22, y, w + 44, h); y += 14; for (const t of L.fact){ y += s * 1.08; put(t, `500 ${s}px ${F}`, '#ffdca6', R - 18); y += s * .42; } }
  // مصدر الصورة ظاهر دائمًا
  g.fillStyle = '#d7a04c'; g.fillRect(M, H - foot + 8, w, 2); y = H - foot + 54;
  if (a.of){ g.fillStyle = '#ffb65c'; g.beginPath(); g.roundRect(M, H - 108, 330, 74, 37); g.fill(); g.textAlign = 'center'; g.font = '600 38px "El Messiri"'; g.fillStyle = '#0b1030'; g.fillText('الصفحة التالية', M + 165, H - 58); g.textAlign = 'right'; g.font = `500 32px ${F}`; g.fillStyle = '#c9d1ea'; g.fillText(`${(a.n + 1).toLocaleString('ar-EG')} من ${a.of.toLocaleString('ar-EG')} · الصورة من ويكيميديا كومنز`, R, H - 60); return L.ok; }
  // صورة ليست من كومنز: يُذكر أصلها كما هو
  if (a.img?.startsWith('museum:')){ put('مصدر الصورة', `500 30px ${F}`, '#c9d1ea'); g.font = `400 28px ${F}`; g.fillStyle = '#9fb0de'; wrap(g, `${a.by} · ${a.lic}`, w).slice(0, 2).forEach((b, i) => g.fillText(b, R, y + 40 + i * 36)); return L.ok; }
  put('مصدر الصورة: ويكيميديا كومنز', `500 30px ${F}`, '#c9d1ea');
  g.direction = 'ltr'; g.textAlign = 'left'; const src = source(a); g.font = `400 24px ${F}`; let t = src; const bits = []; while (t && bits.length < 2){ let k = t.length; while (g.measureText(t.slice(0, k)).width > w) k--; bits.push(t.slice(0, k)); t = t.slice(k); } g.fillStyle = '#9fb0de'; bits.forEach((b, i) => g.fillText(b, M, y + 40 + i * 30)); g.direction = 'rtl';
  return L.ok;
}

/* ───── لوحا العصر: كلام بصورته، وصور بأسمائها ───── */
export const TW = 800, TH = 1380, GW = 640, GH = 1104;
// الصورة كاملة بلا قص، ووراءها نسخة معتمة منها تملأ الفراغ. التمويه بتصغيرها ثم تكبيرها: مرشح blur يوقف الصورة
let tiny = null;
function haze(g, im, x, y, w, h){ const [a, b] = tiny ||= [make(24, 16), make(96, 64)], p = a.getContext('2d'), q = b.getContext('2d'); p.imageSmoothingQuality = q.imageSmoothingQuality = 'high'; p.drawImage(im, 0, 0, a.width, a.height); q.drawImage(a, 0, 0, b.width, b.height); g.globalAlpha = .45; g.imageSmoothingQuality = 'high'; g.drawImage(b, x, y, w, h); g.globalAlpha = 1; }
function picture(g, im, x, y, w, h){
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#141c44'; g.fillRect(x, y, w, h);
  if (im){ const c = Math.max(w / im.width, h / im.height) * 1.15, k = Math.min(w / im.width, h / im.height), W = im.width * k, H = im.height * k; if (W < w - 2 || H < h - 2) haze(g, im, x + (w - im.width * c) / 2, y + (h - im.height * c) / 2, im.width * c, im.height * c); g.drawImage(im, x + (w - W) / 2, y + (h - H) / 2, W, H); }
  g.restore();
}
const credit = a => a.by ? `${a.by} · ${a.lic}` : a.img.startsWith('File:') ? 'ويكيميديا كومنز' : '';
const base = (g, w, h) => { g.fillStyle = '#0b1030'; g.fillRect(0, 0, w, h); g.direction = 'rtl'; };
function textBoard(g, a, im){
  const M = 58, w = TW - M * 2, X = TW - M, foot = 118, top = 520; base(g, TW, TH); picture(g, im[0], 0, 0, TW, 452);
  g.fillStyle = '#0b1030'; g.fillRect(0, 452, TW, 4); g.fillStyle = '#d7a04c'; g.fillRect(0, 454, TW, 4); g.textAlign = 'right'; g.font = `500 25px ${FT}`; g.fillStyle = '#c9d1ea'; let y = 494; { let t = a.cap || ''; while (t && g.measureText(t).width > w) t = t.replace(/\s*\S+\s*…?$/, '…'); g.fillText(t, X, y); }
  const V_ = (a.verse || '').split(/<br>|<small>/).map(s => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean); let s = 56, L;
  const T = flow(a.title, '700 PX "El Messiri"', 66, w); for (; s > 25; s--){ const q = Math.max(42, s); L = { t: T, q, b: a.body.map(p => flow(p, `400 PX ${FT}`, s, w)), v: V_.flatMap(v => flow(v, '700 PX Amiri', q, w)) }; L.h = top + L.t.length * 78 + 56 + L.b.flat().length * s * 1.52 + L.b.length * s * .34 + (L.v.length ? L.v.length * q * 1.42 + 30 : 0); if (L.h <= TH - foot) break; }
  y = top; for (const t of L.t){ y += 66; g.font = '700 66px "El Messiri"'; g.fillStyle = '#fff1d6'; g.fillText(t, X, y); y += 12; } y += 34; g.font = `500 31px ${FT}`; g.fillStyle = '#ffb65c'; g.fillText(a.n ? `${a.era} · ${a.place}` : a.era, X, y); y += 22;
  g.font = `400 ${s}px ${FT}`; g.fillStyle = '#e6eaf8'; for (const p of L.b){ for (const t of p){ y += s * 1.1; g.fillText(t, X, y); y += s * .42; } y += s * .34; }
  if (L.v.length){ y += 10; g.fillStyle = '#1b2350'; g.fillRect(M - 16, y, w + 32, L.v.length * L.q * 1.42 + 20); g.textAlign = 'center'; g.font = `700 ${L.q}px Amiri`; g.fillStyle = '#ffe2ae'; for (const t of L.v){ y += L.q * 1.12; g.fillText(t, TW / 2, y); y += L.q * .3; } }
  g.fillStyle = '#ffb65c'; g.beginPath(); g.roundRect(M, TH - 92, 296, 66, 33); g.fill(); g.textAlign = 'center'; g.font = '600 34px "El Messiri"'; g.fillStyle = '#0b1030'; g.fillText('الصفحة التالية', M + 148, TH - 47);
  g.textAlign = 'right'; g.font = `500 30px ${FT}`; g.fillStyle = '#c9d1ea'; g.fillText(`${(a.n + 1).toLocaleString('ar-EG')} من ${a.of.toLocaleString('ar-EG')}`, X, TH - 48); return L.h <= TH - foot;
}
function gallery(g, P, im){                                            // صور الأجزاء الثلاثة، وتحت كل صورة اسمها وصاحبها
  base(g, GW, GH); const h = GH / 3; let ok = true; P.forEach((a, i) => { const y = i * h + 14; picture(g, im[i], 34, y, GW - 68, h - 104); g.strokeStyle = '#d7a04c'; g.lineWidth = 4; g.strokeRect(34, y, GW - 68, h - 104);
    let s = 25, L; do { g.font = `500 ${s}px ${FT}`; L = wrap(g, a.cap || a.title, GW - 84); } while (L.length > 2 && --s > 18); if (L.length > 2) ok = false; g.textAlign = 'right'; g.fillStyle = '#fff1d6'; L.forEach((t, j) => g.fillText(t, GW - 42, y + h - 104 + 30 + j * (s + 4))); const c = credit(a); if (c && L.length < 3){ fit(g, c, `400 PX ${FT}`, 17, GW - 90, 12); g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = '#9fb0de'; g.fillText(c, 42, y + h - 104 + 30 + L.length * (s + 4) - 2); g.direction = 'rtl'; } }); return ok;
}

/* ───── شجرة الاشتقاق في سماء قاعة العلماء ───── */
export const ROOTS = [['ك ت ب', 'كاتِب', 'مكتوب', 'كِتاب', 'مكتبة', 'كُتّاب', 'مَكتَب', 'كِتابة', 'كَتيبة', 'اكتِتاب', 'مُكاتبة', 'استِكتاب', 'كُتَيِّب'], ['ع ل م', 'عالِم', 'معلوم', 'عِلم', 'مُعلِّم', 'تعليم', 'عَلامة', 'إعلام', 'استِعلام', 'مَعلَم', 'عُلَماء', 'تَعلُّم', 'عَلَم'], ['ج م ع', 'جامِع', 'مجموع', 'جَماعة', 'جامِعة', 'مُجتمَع', 'إجماع', 'اجتِماع', 'تَجمُّع', 'مجموعة', 'جُمُعة', 'مَجمَع', 'جَميع']];
function tree(g, R, N){
  const S = N / 2; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.save(); g.translate(S, S); g.scale(S, S); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 7; const rn = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++){ const a = rn() * TAU, r = .15 + .84 * Math.sqrt(rn()), q = .0008 + .0022 * rn() ** 3; g.fillStyle = `rgba(190,210,255,${.25 + .6 * rn()})`; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, q, 0, 7); g.fill(); }
    const text = (t, r, a, px, col) => { g.save(); g.rotate(a); g.translate(0, r); g.scale(1 / 1000, 1 / 1000); g.font = `700 ${px}px "El Messiri"`; g.fillStyle = col; g.shadowColor = 'rgba(255,170,70,.8)'; g.shadowBlur = 14 * N / 2048; g.fillText(t, 0, 0); g.restore(); };
    const n = R.length - 1; for (let i = 0; i < n; i++){ const a = (i + .5) / n * TAU, far = i % 2 ? .80 : .52, end = far - .07, bend = (i % 2 ? 1 : -1) * .10, at = (r, d) => [-Math.sin(a + d) * r, Math.cos(a + d) * r]; g.lineCap = 'round'; for (const [w, col] of [[.012, 'rgba(255,150,50,.22)'], [.0042, 'rgba(255,205,120,.95)']]){ g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...at(.135, -bend * .6)); g.bezierCurveTo(...at(.26, bend * 1.4), ...at(end * .75, -bend), ...at(end, 0)); g.stroke(); }
      for (let k = 0; k < 5; k++){ const r = .22 + (end - .24) * k / 5, d = bend * (.6 - k * .22), sd = k % 2 ? 1 : -1, [x, y] = at(r, d + sd * .035 / r * .5); g.save(); g.translate(x, y); g.rotate(a + sd * .7); g.fillStyle = 'rgba(255,196,96,.85)'; g.beginPath(); g.ellipse(0, 0, .0055, .015, 0, 0, 7); g.fill(); g.restore(); }
      text(R[i + 1], far, a, i % 2 ? 104 : 86, '#ffe6b4'); }
    g.strokeStyle = 'rgba(255,205,120,.9)'; g.lineWidth = .004; g.beginPath(); g.arc(0, 0, .122, 0, 7); g.stroke(); text(R[0], 0, 0, 74, '#fff6dc'); g.restore();
}

/* ───── الرمل الذي يكتب: مواضع الحبات على الكلمة ───── */
// الكلمة نفسها «قلم» بحروف نبطية ثم بخطوط العربية
export const PEN = [['\u{1089A}\u{10891}\u{10892}', '400 PX "Noto Sans Nabataean"', 'حروف نبطية'], ['قلم', '700 PX "Reem Kufi"', 'الخط الكوفي'], ['قلم', '700 PX Amiri', 'خط النسخ'], ['قلم', '700 PX "Aref Ruqaa"', 'خط الرقعة'], ['قلم', '700 PX "Noto Nastaliq Urdu"', 'خط النستعليق']];
function sand(g, [t, font], n){
  g.fillStyle = '#000'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.direction = 'rtl'; g.textAlign = 'center'; let px = 300, m; do { g.font = font.replace('PX', px + 'px'); m = g.measureText(t); px -= 6; } while ((m.width > 560 || m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 310) && px > 40); g.fillText(t, 320, 180 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); const d = g.getImageData(0, 0, 640, 360).data, Q = []; for (let y = 0; y < 360; y += 2) for (let x = 0; x < 640; x += 2) if (d[(y * 640 + x) * 4] > 120) Q.push(x, y); const k = Q.length / 2;
  const B = new Float32Array(n * 3); for (let i = 0; i < n; i++){ const q = (i * 7919 % k) * 2; B[i * 3] = (Q[q] - 320 + Math.random() * 2) / 104; B[i * 3 + 1] = (180 - Q[q + 1] + Math.random() * 2) / 104; B[i * 3 + 2] = (Math.random() - .5) * .30; } return B;
}

/* ───── الأعمال ─────: الخطوط التي تحتاجها، والمقاس، والرسم. كل صورة تُرسم مقلوبة، فتُرسل إلى كرت الشاشة كما هي بلا قلب */
const UI = ['400 40px "IBM Plex Sans Arabic"', '500 40px "IBM Plex Sans Arabic"', '600 40px "El Messiri"', '700 40px "El Messiri"', '700 40px Amiri'];
export const TASKS = {
  board: { fonts: UI, size: () => [BOARD.W, BOARD.H], draw: (g, a) => board(g, a) },
  text: { fonts: UI, size: () => [TW, TH], pics: a => [a.photo], draw: (g, a, im) => textBoard(g, a, im) },
  gallery: { fonts: UI, size: () => [GW, GH], pics: P => P.map(a => a.photo), draw: (g, P, im) => gallery(g, P, im) },
  tree: { fonts: UI.slice(3, 4), size: d => [d.N, d.N], draw: (g, d) => tree(g, d.R, d.N) },
  pill: { fonts: UI.slice(2, 3), size: () => [768, 144], draw(g, t){ g.clearRect(0, 0, 768, 144); g.textAlign = 'center'; g.fillStyle = 'rgba(42,20,8,.78)'; g.beginPath(); g.roundRect(120, 12, 528, 120, 60); g.fill(); fit(g, t, '600 PX "El Messiri"', 70, 460); g.fillStyle = '#ffe2a8'; g.fillText(t, 384, 96); } },
  sand: { fonts: d => [d.pen[1].replace('PX', '40px')], sample: d => d.pen[0], size: () => [640, 360], flip: false, raw: true, draw: (g, d) => sand(g, d.pen, d.n) }
};
export async function render(kind, data, image){
  const T = TASKS[kind], [w, h] = T.size(data), im = await Promise.all((T.pics?.(data) || []).map(u => u ? image(u).catch(() => null) : null)), c = make(w, h), g = c.getContext('2d', T.raw ? { willReadFrequently: true } : undefined);
  if (T.flip !== false) g.setTransform(1, 0, 0, -1, 0, h); g.direction = 'rtl'; const info = T.draw(g, data, im); im.forEach(i => i?.close?.()); return { canvas: c, info, raw: !!T.raw };
}
