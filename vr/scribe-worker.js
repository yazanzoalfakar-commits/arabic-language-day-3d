// خيط الكتابة: يرسم اللوحات بعيدًا عن الصورة، فلا تقف وهي تُكتب. يُحمَّل من scribe.js
const lib = import('./boards.js' + self.location.search), SAMPLE = 'متحف الضاد ٠١٢٣ ﴿﴾ ﷺ Aa 0123 · —';
const ready = (async () => {
  if (!self.fonts || !self.FontFace || !self.OffscreenCanvas) throw new Error('لا يدعمه المتصفح'); const url = new URL('../vendor/fonts/fonts.css?v=1', self.location.href), css = await (await fetch(url)).text();
  for (const m of css.matchAll(/@font-face\s*\{([^}]*)\}/g)){ const p = k => m[1].match(new RegExp('(?:^|;)\\s*' + k + '\\s*:\\s*([^;]+)'))?.[1].trim(), src = p('src')?.match(/url\(["']?([^"')]+)/)?.[1]; if (src) self.fonts.add(new FontFace(p('font-family').replace(/["']/g, ''), `url(${new URL(src, url).href})`, { weight: p('font-weight') || '400', style: p('font-style') || 'normal', unicodeRange: p('unicode-range') || 'U+0-10FFFF' })); }
})();
const loaded = new Map(), font = (f, t) => { const k = f + t; if (!loaded.has(k)) loaded.set(k, self.fonts.load(f, t)); return loaded.get(k); };
const image = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return createImageBitmap(await r.blob()); };
let line = Promise.resolve();
self.onmessage = ({ data: { id, kind, data } }) => { line = line.then(async () => {
  try {
    const { TASKS, render } = await lib; await ready; const T = TASKS[kind], F = typeof T.fonts === 'function' ? T.fonts(data) : T.fonts; await Promise.all(F.map(f => font(f, T.sample?.(data) || SAMPLE))); if (kind === 'warm') return;
    const r = await render(kind, data, image); if (r.raw) self.postMessage({ id, info: r.info }, [r.info.buffer]); else { const b = r.canvas.transferToImageBitmap(); self.postMessage({ id, info: r.info, image: b }, [b]); }
  } catch (e){ self.postMessage({ id, error: String(e?.message || e) }); }
}); };
ready.then(() => self.postMessage({ ready: true }), e => self.postMessage({ ready: false, error: String(e?.message || e) }));
