// طلب لوحة مكتوبة: ترسمها scribe-worker.js في خيط وحده وتعود صورة جاهزة. وإن لم يدعمها المتصفح رُسمت هنا في إطار وحدها
import * as THREE from 'three';
import { render, TASKS } from './boards.js';
const wait = new Map(); let W = null, n = 0, up = null, last = Promise.resolve();
const image = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return createImageBitmap(await r.blob()); }, soon = () => new Promise(r => { const id = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(id); r(); }); });
// يُشغَّل الخيط مرة، أثناء التحميل
export function hire(){ return up ||= new Promise(done => { try { const u = new URL('./scribe-worker.js', import.meta.url); u.search = new URL(import.meta.url).search; W = new Worker(u, { type: 'module' }); const t = setTimeout(() => done(false), 9000); W.onmessage = ({ data: d }) => { if ('ready' in d){ clearTimeout(t); if (!d.ready) console.info('الكتابة في الخيط الرئيس:', d.error); done(d.ready); return; } const f = wait.get(d.id); wait.delete(d.id); f?.(d); }; W.onerror = () => { clearTimeout(t); done(false); for (const f of wait.values()) f({ error: 'توقف' }); wait.clear(); }; } catch (_){ done(false); } }); }
async function here(kind, data){ last = last.catch(() => {}).then(async () => { await soon(); const r = await render(kind, data, image); return { info: r.info, image: r.raw ? null : r.canvas }; }); return last; }
// يرجع { image, info }. ما رُسم في الخيط ImageBitmap، وما رُسم هنا canvas
export async function scribe(kind, data){ if (!TASKS[kind]) throw new Error(kind); if (!await hire()) return here(kind, data); const id = ++n, r = await new Promise(f => { wait.set(id, f); W.postMessage({ id, kind, data }); }); return r.error ? here(kind, data) : r; }
// خامة تنتظر ما يُكتب عليها
export const slate = (srgb = true) => { const t = new THREE.Texture(); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
export function lay(t, im){ t.image = im; t.needsUpdate = true; t.onUpdate = im.close ? () => { im.close(); t.onUpdate = null; } : null; return t; }
