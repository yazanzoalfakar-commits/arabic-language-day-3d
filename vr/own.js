// فيديو من جهاز الزائر لشاشة السينما: يُقرأ من جهازه مباشرة، ويُحفظ في متصفحه (IndexedDB) ليعود دون اختيار جديد. لا يُرسل إلى أي مكان.
const db = () => new Promise((ok, no) => { const r = indexedDB.open('cinema-own', 1); r.onupgradeneeded = () => r.result.createObjectStore('films'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('films', mode), q = f(t.objectStore('films')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const urls = {}, link = (key, file) => { if (urls[key]) URL.revokeObjectURL(urls[key]); return urls[key] = URL.createObjectURL(file); };
export async function recall(key){ try { const x = await store('readonly', s => s.get(key)); return x ? { url: link(key, x.file), crop: x.crop } : null; } catch { return null; } }

export const forget = key => store('readwrite', s => s.delete(key)).catch(() => {});

// السواد حول الصورة: تُقرأ لقطات متفرقة، ويُؤخذ أوسع إطار فيه ضوء
async function frame(url){
  const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto';
  const wait = (n, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), ms); v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(new Error('bad')); }, { once: true }); });
  try {
    const m = wait('loadeddata', 12000); v.src = url; await m; if (!v.videoWidth) throw new Error('bad');
    const W = 160, H = 90, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); let x0 = W, x1 = -1, y0 = H, y1 = -1; const D = isFinite(v.duration) ? v.duration : 0;
    try { for (let i = 1; i <= 8 && D > 4; i++){ const s = wait('seeked', 2500); v.currentTime = D * i / 9; await s; g.drawImage(v, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const k = (y * W + x) * 4; if (Math.max(d[k], d[k + 1], d[k + 2]) > 26){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } } } catch {}
    const w = x1 - x0 + 1, h = y1 - y0 + 1, q = (a, n) => a > 1 ? (a + 1) / n : 0; if (w < W * .3 || h < H * .3) return [0, 0, 1, 1];
    const l = q(x0, W), r = q(W - 1 - x1, W), t = q(y0, H), b = q(H - 1 - y1, H); return [l, t, 1 - l - r, 1 - t - b];
  } finally { v.removeAttribute('src'); v.load(); }
}

// يعود بالفيديو، أو null إن أُغلقت النافذة دون اختيار. busy تُنادى بعد الاختيار وقبل التجهيز
export function pick(key, busy){
  return new Promise((ok, no) => {
    document.getElementById('own-film')?.remove(); const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; i.id = 'own-film'; i.hidden = true; document.body.append(i);
    i.addEventListener('cancel', () => { i.remove(); ok(null); });
    i.addEventListener('change', async () => { const file = i.files[0]; i.remove(); if (!file) return ok(null); busy(); const url = URL.createObjectURL(file);
      try { const crop = await frame(url); store('readwrite', s => s.put({ file, crop }, key)).catch(() => {}); ok({ url: link(key, file), crop }); } catch { no(new Error('هذا الفيديو لا يعمل في المتصفح، جرّب ملف MP4')); } finally { URL.revokeObjectURL(url); } });
    i.click();
  });
}
