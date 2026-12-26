// تشويش جاهز: قيم عشوائية وشبكة خلايا تُحسبان مرة في صورتين صغيرتين، ثم تُقرآن بدل حسابهما لكل نقطة في كل إطار. الشكل نفسه بعُشر الكلفة
import * as THREE from 'three';
import { shared } from './kit.js';
const N = 256; let nt = null, lt = null;
// أربع قيم مستقلة في كل نقطة: فقراءة واحدة تعطي تشويشين أو أربعة
function values(){ const d = new Uint8Array(N * N * 4); let s = 1; for (let i = 0; i < d.length; i++){ s = Math.imul(s + 0x6D2B79F5 | 0, 1); let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; d[i] = ((t ^ t >>> 14) >>> 0) >>> 24; } const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return shared(t); }
// بُعد كل نقطة عن أقرب حدّ بين خليتين (١٦×١٦ خلية تتكرر بلا فاصل)
function cells(){ const C = 16, K = N / C, px = [], py = [], d = new Uint8Array(N * N); let s = 77; const r = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < C * C; i++){ px.push(r()); py.push(r()); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const fx = (x + .5) / K, fy = (y + .5) / K, ix = fx | 0, iy = fy | 0; let a = 9, b = 9; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++){ const k = (iy + q + C) % C * C + (ix + p + C) % C, dx = ix + p + px[k] - fx, dy = iy + q + py[k] - fy, l = dx * dx + dy * dy; if (l < a){ b = a; a = l; } else if (l < b) b = l; } d[y * N + x] = Math.min(255, (Math.sqrt(b) - Math.sqrt(a)) * 182); }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return shared(t); }
export const GRAIN = { NT: { get value(){ return nt ||= values(); } }, LT: { get value(){ return lt ||= cells(); } } };
// nt كتشويش القيم المعتاد، وnt2 اثنان مستقلان بقراءة واحدة. ft طبقات، وlace شبكة الزبد
export const NT = `uniform sampler2D NT; vec4 nt4(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(NT, (i + f + .5) / 256., 0.); } float nt(vec2 p){ return nt4(p).r; } vec2 nt2(vec2 p){ return nt4(p).rg; } float ft(vec2 p){ return nt(p) * .5 + nt(p * 2.03 + 7.) * .25 + nt(p * 4.1 + 3.) * .125 + nt(p * 8.3) * .0625; }`;
export const LT = `uniform sampler2D LT; float lace(vec2 p){ float th = .10 + .62 * nt(p * .55 + 2.); p += 1.15 * nt2(p * .8) + .42 * nt2(p * 2.6 + 1.); return 1. - smoothstep(0., th, texture2D(LT, p / 16.).r * 1.401); }`;
