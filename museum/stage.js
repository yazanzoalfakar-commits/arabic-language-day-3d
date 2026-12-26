// مسرح المتحف: واجهة «الضاد» والقمر نقطتها، ثم القاعات الأربع والنور يتبع الزائر من لوحة إلى لوحة.
// الصور مرسومة في بلندر بطبقتين: ضوء السماء وضوء المصابيح، ويجمعهما الموقع فيشعل ويطفئ كما يشاء.
import * as THREE from 'three';
const V = '?v=20261224-2', url =          // نسخة الصور وحدها، ومثلها في سطر التحميل المسبق أول index.html
  f => new URL('./' + f + V, import.meta.url).href;
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = { io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 4), in: t => t * t * t };

// كل قاعة: عدد أقواسها في بلندر، وكم شكلًا مختلفًا منها في الصورة، وأين تُعلّق اللوحة
export const HALLS = {
  artifacts: { id: 1, bays: 20, kinds: 4, r: 10.62, y: 2.42, w: 1.86, h: 2.5, exp: 1.5, sky: .42, lamp: 1.75, dim: .1, tint: [.62, .78, 1.2],  frame: 0x8a5a2c, plaque: '#F3DDBB', mote: '#FFC98A', water: 0 },
  scholars:  { id: 2, bays: 16, kinds: 3, r: 10.3,  y: 2.05, w: 1.96, h: 2.46, exp: 1.6, sky: .7, lamp: 1.5, dim: .14, tint: [.7, .85, 1.2], frame: 0xc08a3a, plaque: '#2A1808', plate: '#D9AE62', mote: '#FFCB7D', water: 0 },
  poets:     { id: 3, bays: 13, kinds: 3, r: 10.36, y: 2.25, w: 1.95, h: 2.6,  exp: 1.3, sky: .42, lamp: 1.6, dim: .12, tint: [.72, .86, 1.25], frame: 0xc9983f, plaque: '#1C2A25', plate: '#EADFC6', mote: '#FFD79A', water: 1 },
  scripts:   { id: 4, bays: 9,  kinds: 3, r: 10.35, y: 2.45, w: 3.1,  h: 2.75, exp: 1.05, sky: .95, lamp: 1.35, dim: .4, tint: [1, 1, 1], frame: 0x111111, plaque: '#14161F', mote: '#111111', water: 1 },
};

const DECODE = `vec4 T2(sampler2D s, vec2 u){ return texture2D(s, vec2(u.x, 1. - u.y)); } vec3 dec(vec4 t){ vec3 x = min(pow(t.rgb, vec3(2.2)), vec3(.985)); return x / (1. - x); }
  vec3 film(vec3 x){ x = max(x, 0.); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;

export function createStage({ canvas, reduced = false, onSelect, onOpen, onMiss, onMove }){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x070b22, 1); renderer.toneMapping = THREE.NoToneMapping; renderer.debug.checkShaderErrors = /[?&]check\b/.test(location.search);          // سؤاله عن أخطاء الخامات يوقف الصورة: للفحص فقط
  // الجوال قد يسترد ذاكرة الرسوم والصفحة في الخلفية، والصور تُحذف من الذاكرة بعد إرسالها: فتُفتح الصفحة من جديد في مكانها
  canvas.addEventListener('webglcontextrestored', () => { try { if (Date.now() - (+sessionStorage.getItem('dad-gl') || 0) < 3e4) return; sessionStorage.setItem('dad-gl', Date.now()); location.reload(); } catch (_){} });
  const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75); renderer.setPixelRatio(dpr);
  // الصورة تُفك في الخلفية لا عند أول رسم، فلا تقف القاعة لحظة فتحها. تصل بلا قلب، والخامة تقرؤها مقلوبة (T2)
  const bits = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); const b = await r.blob(); try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (_){ const im = new Image(), s = im.src = URL.createObjectURL(b); try { await im.decode(); } finally { URL.revokeObjectURL(s); } return im; } };          // المتصفح القديم يفكها كصورة عادية
  const wrapT = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { im.close?.(); t.onUpdate = null; }; return t; };
  const tex = async (f, srgb) => wrapT(await bits(url(f)), srgb), beat = () => new Promise(r => { const id = setTimeout(r, 90); requestAnimationFrame(() => { clearTimeout(id); r(); }); });
  const send = async L => { for (const t of L){ renderer.initTexture(t); await beat(); } };          // إلى كرت الشاشة صورة في كل إطار
  const tries = async (f, s) => { for (let k = 0; ; k++) try { return await tex(f, s); } catch (e){ if (k > 2) throw e; await new Promise(r => setTimeout(r, 600 * (k + 1))); } };
  const L = small ? '-s' : '';
  const T = { v: 0 }, timers = new Set();
  // حركة بزمن معروف، تتوقف مع توقف المشهد
  const tween = (ms, fn, e = ease.io) => new Promise(res => { if (reduced) ms = Math.min(ms, 1); const o = { t: 0, ms, fn, e, res }; timers.add(o); });

  /* ───────────── الواجهة ───────────── */
  const gate = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const G = { uSky: { value: null }, uLamp: { value: null }, uGS: { value: null }, uGL: { value: null }, uMask: { value: null }, uMoon: { value: null }, uC: { value: new THREE.Vector2(0, .12) }, uH: { value: .4 }, uA: { value: 1 }, uT: T, uM: { value: new THREE.Vector3(-.3, .02, .034) }, uGlow: { value: 0 }, uLit: { value: 0 }, uIn: { value: 0 }, uShow: { value: 0 }, uP: { value: new THREE.Vector2() } };
  gate.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: G, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp float; varying vec2 q; uniform sampler2D uSky, uLamp, uGS, uGL, uMask, uMoon; uniform vec2 uC, uP; uniform float uH, uA, uT, uGlow, uLit, uIn, uShow; uniform vec3 uM; ${DECODE}
    const float X = .8391, Y0 = -.36083, Y1 = .64613;
    vec2 uv(vec2 p){ return vec2((p.x + X)/(2.*X), (p.y - Y0)/(Y1 - Y0)); }
    void main(){
      vec2 p = uC + q*vec2(uH*uA, uH), s = p; float below = smoothstep(Y0 + .03, Y0 - .03, p.y);
      s.y = max(s.y, Y0 + .002); vec4 m = T2(uMask, uv(s));
      // الماء يتموّج
      float d = clamp((-.045 - p.y)/.32, 0., 1.2), wv = (vn(vec2(p.x*26., p.y*150./(.35 + d) + uT*.55)) - .5) + .5*(vn(vec2(p.x*60. + 7., p.y*330./(.4 + d) - uT*.8)) - .5);
      vec2 w = s + vec2(wv*.011*d, wv*.004*d); if (T2(uMask, uv(w)).r > .5 && m.r > .5) s = w;
      vec2 u = clamp(uv(s), .0005, .9995); vec3 sk = dec(T2(uSky, u)), la = dec(T2(uLamp, u));
      vec2 gi = (u - vec2(.47, .42))/vec2(.18, .23); vec2 e = smoothstep(vec2(0.), vec2(.04), gi)*smoothstep(vec2(1.), vec2(.96), gi); float gz = e.x*e.y*smoothstep(.34, .2, uH);
      if (gz > .001){ sk = mix(sk, dec(T2(uGS, gi)), gz); la = mix(la, dec(T2(uGL, gi)), gz); }
      float sky = 1. - m.a; vec3 c = sk*(.78 + .34*uGlow); c = mix(vec3(dot(c, vec3(.25, .5, .25))), c, .86);
      // نجوم
      vec2 g = p*vec2(58.), id = floor(g); float h = hash(id); vec2 o = vec2(hash(id + 3.1), hash(id + 7.7))*.7 + .15; float st = step(.86, h)*pow(fract(h*57.), 1.6)*1.25*smoothstep(.062*(.5 + fract(h*31.)*.9), 0., length(fract(g) - o)); st *= (.55 + .45*sin(uT*(1. + h*2.) + h*40.))*smoothstep(.06, .34, p.y);
      c += st*vec3(.75, .85, 1.)*sky*.9;
      // القمر، وهالته، وانعكاسه
      vec2 r = (p - uM.xy)/uM.z; float R = length(r); vec4 mo = T2(uMoon, clamp(r*.49 + .5, 0., 1.)); float disc = smoothstep(1.0, .97, R);
      c = mix(c, pow(mo.rgb, vec3(2.4))*vec3(1.0, 1.0, .95)*(.8 + .5*uGlow), disc*sky);
      c += vec3(.40, .52, .95)*(.07/(1. + R*R*.55) + .26*uGlow*exp(-R*.55))*(1. - disc)*sky*smoothstep(.02, .1, uM.y);
      float gl = exp(-pow((p.x - uM.x)/(.02 + .05*d), 2.))*smoothstep(-.17, -.30, p.y)*smoothstep(.45, .62, vn(vec2(p.x*34., p.y*210. + uT*.9)));
      c += vec3(.62, .72, 1.)*gl*uGlow*.3*max(m.r, below);
      c += la*uLit*vec3(1.05, .98, .92)*1.25;
      c = mix(c, c*vec3(.35, .4, .55), below*.75);
      // الدخول: نور الباب يملأ الشاشة
      vec2 dq = q*vec2(uA, 1.); c += vec3(1.6, .95, .5)*uIn*uIn*3.2*exp(-dot(dq, dq)*mix(5., .25, uIn)); 
      float vg = 1. - .32*dot(q, q)*.5; vec3 o3 = pow(film(c*1.25*vg), vec3(1./2.2)); o3 = mix(vec3(.027, .043, .133), o3, uShow);
      gl_FragColor = vec4(o3 + (hash(gl_FragCoord.xy + fract(uT)) - .5)/255., 1.);
    }` })));
  const MOON = { x: .0732, y: .334, r: .0345 }, DOOR = { x: .0732, y: .138 };
  let gateReady = null, view0 = { x: 0, y: .12, h: .4 };
  function loadGate(){ return gateReady ||= Promise.all([tries('gate-sky.webp'), tries('gate-lamp.webp'), tries('door-sky.webp'), tries('door-lamp.webp'), tries('gate-mask.png'), tries('moon.webp')]).then(async L => { await send(L); const [a, b, c, d, e, f] = L; G.uSky.value = a; G.uLamp.value = b; G.uGS.value = c; G.uGL.value = d; G.uMask.value = e; G.uMoon.value = f; renderer.compileAsync(hall, cam).catch(() => {}); }); }
  function gateLayout(){ const A = innerWidth / innerHeight; G.uA.value = A;
    // في العرض: الحرف في الوسط. وفي الطول: الحرف يملأ العرض، والعنوان تحته على الماء
    let h = Math.min(.395, .82 / A), y = .125, x = 0; if (A < 1.05){ h = .315 / A; y = .135 - (h - .3) * .34; x = -.02; } view0 = { x, y, h }; if (!entering){ G.uC.value.set(x, y); G.uH.value = h; } }
  // يطلع القمر من وراء الكثبان حتى يصير نقطة الضاد، فتضيء المصابيح
  async function rise(){
    await loadGate(); mode = 'gate'; gateLayout();
    await Promise.all([tween(900, t => G.uShow.value = t, ease.out), tween(reduced ? 1 : 3600, t => { const a = lerp(Math.PI * .97, Math.PI * .5, t); G.uM.value.set(MOON.x + Math.cos(a) * .42, .0 + Math.sin(a) * MOON.y, lerp(MOON.r * 1.25, MOON.r, t)); }, t => 1 - Math.pow(1 - t, 2.4))]);
    G.uM.value.set(MOON.x, MOON.y, MOON.r); tween(700, t => G.uGlow.value = 1 + .9 * Math.sin(t * Math.PI) * (1 - t) * 2 * .6 - (1 - Math.min(1, t * 3)), t => t);
    tween(1500, t => { G.uLit.value = t * (t < .5 ? .75 + .25 * Math.sin(t * 60) : 1); }, ease.out);
  }
  let entering = false;
  async function enter(){ entering = true; const a = { x: G.uC.value.x, y: G.uC.value.y, h: G.uH.value }; tween(1100, t => { G.uLit.value = Math.max(G.uLit.value, t); });
    await tween(2300, t => { const k = Math.pow(.035 / a.h, t), z = (1 - k) / (1 - .035 / a.h); G.uH.value = a.h * k; G.uC.value.set(lerp(a.x, DOOR.x, z), lerp(a.y, DOOR.y, z)); G.uIn.value = clamp((t - .45) / .5); }, ease.io); }

  /* ───────────── القاعات ───────────── */
  const hall = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 80); cam.rotation.order = 'YXZ'; hall.add(cam);
  const EYE = 2, R = 10.05;
  const U = { tBS: { value: null }, tBL: { value: null }, tCS: { value: null }, tCL: { value: null }, uStep: { value: 1 }, uK: { value: 1 }, uYaw: { value: 0 }, uLampOn: { value: 1 }, uSkyOn: { value: 1 }, uDim: { value: .15 }, uExp: { value: 1 }, uT: T, uWater: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 }, uOpen: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
  const room = new THREE.Group(); hall.add(room);
  const roomMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec3 P; void main(){ P = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.); }',
    fragmentShader: `precision highp float; varying vec3 P; uniform sampler2D tBS, tBL, tCS, tCL; uniform float uStep, uK, uYaw, uLampOn, uSkyOn, uDim, uExp, uT, uWater, uFade, uFlash, uOpen; uniform vec3 uTint; ${DECODE}
    void main(){
      vec3 d = P - vec3(0., ${EYE.toFixed(1)}, 0.); float lon = atan(d.x, -d.z), lat = atan(d.y, length(d.xz));
      if (uWater > .5 && P.y < .02){ float n = length(P.xz); if (n < 9.0){ float k = smoothstep(9., 7.5, n); lon += (vn(P.xz*2.6 + uT*.22) - .5)*.010*k; lat += (vn(P.xz*3.4 - uT*.3) - .5)*.014*k; } }
      float b = floor(lon/uStep + .5), l = lon - b*uStep, n = floor(6.28319/uStep + .5), id = floor(mod(b + n*4. + .5, n)), v = floor(mod(id + .5, uK));
      float u = clamp((v*uStep + l + uStep*.5)/(uK*uStep), .0006, .9994);
      vec3 sk, la; if (lat < .6981){ vec2 t = vec2(u, clamp((lat + .5934)/1.2915, .001, .999)); sk = dec(T2(tBS, t)); la = dec(T2(tBL, t)); }
      else { vec2 t = vec2(u, clamp((lat - .6981)/.8727, .002, .998)); sk = dec(T2(tCS, t)); la = dec(T2(tCL, t)); }
      float a = abs(mod(lon + uYaw + 3.14159, 6.28319) - 3.14159)/uStep, w = mix(uDim*(1. - .6*uOpen), 1., 1. - smoothstep(.34, 1.05, a));
      w = mix(w, 1., smoothstep(.75, 1.1, lat)*.6);
      vec3 c = sk*uTint*uSkyOn*(1. - .55*uOpen) + la*uLampOn*w; c *= 1. - smoothstep(-.42, -.6, lat)*.9; c = mix(vec3(dot(c, vec3(.28, .52, .2))), c, .82);
      c = c*uExp + vec3(1.6, 1.0, .55)*uFlash; vec3 o = pow(film(c), vec3(1./2.2))*uFade;
      gl_FragColor = vec4(o + (hash(gl_FragCoord.xy + fract(uT)) - .5)/255., 1.);
    }` });
  { const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 9, 90, 1, true), roomMat); wall.position.y = 4.5; const fl = new THREE.Mesh(new THREE.CircleGeometry(R, 90), roomMat); fl.rotation.x = -Math.PI / 2; const dm = new THREE.Mesh(new THREE.SphereGeometry(R, 60, 24, 0, TAU, 0, Math.PI / 2 + .03), roomMat); dm.position.y = 9.02; dm.scale.y = .62; room.add(wall, fl, dm); room.children.forEach(m => { m.renderOrder = 0; m.frustumCulled = false; }); }

  const arts = new THREE.Group(); hall.add(arts);
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const shadowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.shadowColor = '#000'; x.shadowBlur = 24; x.shadowOffsetX = 200; x.fillStyle = '#000'; x.fillRect(-176, 24, 80, 80); return new THREE.CanvasTexture(c); })();
  const fadeT = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(.35, '#111'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c); })();
  let H = null, items = [], pieces = [], N = 1, STEP = 1, key = null, cur = 0, texs = {};
  let row = Promise.resolve();
  // إطار فارغ واحد لكل القاعة حتى تصل صورها
  const blanks = {}; function blank(dark){ return blanks[dark] ||= (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 4; const x = c.getContext('2d'); x.fillStyle = dark ? '#171a2b' : '#1a2042'; x.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); }
  // اسم المعروض يُكتب مرة ويبقى
  const plates = new Map(), plaque = (...a) => { const k = a.join('|'); if (!plates.has(k)) plates.set(k, write(...a)); return plates.get(k); };
  function write(text, color, plate){ const c = document.createElement('canvas'); c.width = 768; c.height = 128; const x = c.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; let f = 58; do { x.font = `600 ${f}px "El Messiri"`; f -= 2; } while (x.measureText(text).width > 740 && f > 26); if (plate){ const w = Math.min(760, x.measureText(text).width + 70); x.fillStyle = plate; x.beginPath(); x.roundRect(384 - w / 2, 14, w, 98, 12); x.fill(); x.fillStyle = color; } x.fillText(text, 384, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function build(k, list){
    pieces.forEach(p => p.g.traverse(o => { if (o.material && o.material !== roomMat){ if (o.material.map && o.material.map !== shadowT) o.material.map.dispose(); o.material.dispose();          // ما يبقى منها (الأسماء والإطار الفارغ) يُرسل من جديد عند الحاجة
        } })); arts.clear(); pieces = [];
    H = HALLS[k]; items = list; N = list.length; STEP = TAU / H.bays; key = k;
    list.forEach((it, i) => {
      const a = i * STEP, g = new THREE.Group(); g.rotation.y = a; const f = new THREE.Group(); f.position.set(0, H.y, -H.r); g.add(f);
      const M = o => new THREE.MeshBasicMaterial(o), sh = new THREE.Mesh(plane, M({ map: shadowT, transparent: true, opacity: k === 'scripts' ? .42 : .75, depthWrite: false })), fr = new THREE.Mesh(box, M({ color: H.frame })), pic = new THREE.Mesh(plane, M({ map: blank(k === 'scripts') })), rf = new THREE.Mesh(plane, M({ map: pic.material.map, transparent: true, alphaMap: fadeT, depthTest: false, depthWrite: false, opacity: k === 'scripts' ? .55 : .5 })), pl = new THREE.Mesh(plane, M({ map: plaque(it.short, H.plaque, H.plate), transparent: true, depthWrite: false }));
      sh.renderOrder = 1; fr.renderOrder = 2; pic.renderOrder = 3; pl.renderOrder = 3; rf.renderOrder = 1; f.add(sh, fr, pic, pl, rf); pic.userData.i = i; arts.add(g);
      const p = { g, f, sh, fr, pic, pl, rf, a, w: 1, h: 1, lit: 0 }; pieces.push(p); size(p, H.w * .8, Math.min(H.h, H.w * 1.05));
      if (it.imgEl) photo(i, it.imgEl);
    });
    U.uStep.value = STEP; U.uK.value = H.kinds; U.uDim.value = H.dim; U.uExp.value = H.exp; U.uWater.value = H.water; U.uTint.value.fromArray(H.tint); motes(k);
  }
  function size(p, w, h){ p.w = w; p.h = h; const y = (H.h - h) * .06; p.pic.scale.set(w, h, 1); p.pic.position.set(0, y, .06); p.fr.scale.set(w + .1, h + .1, .1); p.fr.position.set(0, y, 0); p.sh.scale.set((w + .1) * 1.62, (h + .1) * 1.6, 1); p.sh.position.set(.04, y - .09, -.09);
    p.pl.scale.set(1.62, .27, 1); p.pl.position.set(0, y - h / 2 - .25, .02); p.rf.scale.set(w, h, 1); p.rf.scale.y = -h; p.rf.position.set(0, -2 * H.y - y, .06); }
  function photo(i, img){ const p = pieces[i]; if (!p) return; const r = img.width / img.height; let w = H.w, h = w / r; if (h > H.h){ h = H.h; w = h * r; } size(p, w, h);
    const put = t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; const old = p.pic.material.map; p.pic.material.map = p.rf.material.map = t; if (!Object.values(blanks).includes(old)) old.dispose(); p.born = T.v; };
    // تُفك في الخلفية وتُرسل واحدة بعد واحدة، فلا تتقطع الحركة والصور تصل
    row = row.then(async () => { let t; try { const im = await createImageBitmap(await (await fetch(img.currentSrc || img.src)).blob(), { premultiplyAlpha: 'none' }); if (pieces[i] !== p){ im.close(); return; } t = new THREE.Texture(im); t.flipY = false; t.repeat.y = -1; t.offset.y = 1; t.onUpdate = () => { im.close(); t.onUpdate = null; }; } catch (_){ if (pieces[i] !== p) return; t = new THREE.Texture(img); } put(t); renderer.initTexture(t); await beat(); }); }
  // غبار مضيء، وكل ذرة منه حرف
  let dust = null; const AB = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
  function motes(k){
    if (dust){ hall.remove(dust); dust.geometry.dispose(); dust.material.map.dispose(); dust.material.dispose(); dust = null; } if (reduced) return;
    const c = document.createElement('canvas'); c.width = 448; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 44px "Amiri"'; [...AB].forEach((ch, i) => x.fillText(ch, (i % 7) * 64 + 32, (i / 7 | 0) * 64 + 28)); const t = new THREE.CanvasTexture(c);
    const n = small ? 60 : 110, pos = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++){ const a = Math.random() * TAU, r = 4.4 + Math.random() * 4.6; pos.set([Math.sin(a) * r, Math.random() * 5.6 + .3, -Math.cos(a) * r], i * 3); s.set([i % 28, Math.random(), .5 + Math.random()], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 3));
    dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: k === 'scripts' ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { map: { value: t }, uT: T, uC: { value: new THREE.Color(H.mote) }, uPx: { value: 1 }, uYaw: U.uYaw, uFade: U.uFade, uOpen: U.uOpen },
      vertexShader: `attribute vec3 s; uniform float uT, uPx, uYaw, uOpen; varying float vA, vI; void main(){ vec3 p = position; p.y = mod(p.y + uT*.045*s.z, 5.9) + .1; p.x += sin(uT*.16*s.z + s.y*6.28)*.35; float a = abs(mod(atan(p.x, -p.z) + uYaw + 3.14159, 6.28319) - 3.14159); vA = (1. - .85*uOpen)*(.12 + .42*smoothstep(.55, .0, a))*smoothstep(.1, .7, p.y)*smoothstep(6., 5., p.y); vI = s.x; vec4 m = viewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*m; gl_PointSize = uPx*(.055 + .05*s.z)/-m.z; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 uC; uniform float uFade; varying float vA, vI; void main(){ vec2 c = (vec2(mod(vI, 7.), floor(vI/7.)) + gl_PointCoord)/vec2(7., 4.); float a = texture2D(map, vec2(c.x, 1. - c.y)).a; gl_FragColor = vec4(uC, a*vA*uFade); }` }));
    dust.material.map = t; dust.renderOrder = 5; dust.frustumCulled = false; hall.add(dust);
  }
  const name = (k, n) => `hall${HALLS[k].id}-${n}${n[0] === 'b' ? L : ''}.webp`, cache = {}; const want = k => cache[k] ||= Promise.all(['b-sky', 'b-lamp', 'c-sky', 'c-lamp'].map(n => tries(name(k, n)))).catch(e => { delete cache[k]; throw e; });
  function release(){ for (const k in cache) if (k !== key){ const c = cache[k]; delete cache[k]; c.then(a => a.forEach(t => { t.onUpdate?.(); t.dispose(); })).catch(() => {}); } }   // تُفرَّغ من كرت الشاشة، وملفاتها تبقى عند المتصفح

  // تجهيز القاعة والزائر ما زال أمام البوابة: صورها وأسماؤها وخاماتها، قليلًا قليلًا
  async function prep(k, list){ const t = await want(k); await send(t); const Q = HALLS[k]; for (const it of list){ plaque(it.short, Q.plaque, Q.plate); await beat(); await beat(); } await renderer.compileAsync(hall, cam).catch(() => {}); }
  async function openHall(k, list, i = 0){ const t = await want(k); await send(t); [U.tBS.value, U.tBL.value, U.tCS.value, U.tCL.value] = t; build(k, list); release(); cur = i; yaw = goal = i * STEP; vel = 0; mode = 'hall'; layout(); snap(); }
  // دخول القاعة: النظر على القبة ثم ينزل إلى اللوحة الأولى
  function reveal(ms = 2600, flash = 0){ if (!H) return Promise.resolve(); if (reduced){ look.p = 0; U.uLampOn.value = H.lamp; U.uSkyOn.value = H.sky; U.uFade.value = 1; U.uFlash.value = 0; return Promise.resolve(); }
    const y0 = goal; U.uFade.value = 1; U.uSkyOn.value = H.sky;
    return Promise.all([tween(ms, t => { look.p = lerp(1.0, 0, t); look.y = lerp(-.9, 0, t); look.z = lerp(1.35, 1, t); }), tween(ms * .8, t => { U.uFlash.value = flash * (1 - t) * (1 - t); }, ease.out), tween(ms, t => { const s = clamp((t - .35) / .65); U.uLampOn.value = H.lamp * s * (s < .7 && s > .05 ? .82 + .18 * Math.sin(s * 70) : 1); }, t => t)]); }

  /* ───────────── الحركة والتفاعل ───────────── */
  let mode = 'idle', yaw = 0, goal = 0, vel = 0, dragging = false, moved = 0, px = 0, py = 0, open = 0, openTo = 0, paused = false; const look = { p: 0, y: 0, z: 1 }, mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const F = { fov: 32, sx: 0, sy: 0, d: 0 }, F1 = { fov: 32, sx: 0, sy: 0, d: 0 }; let pad = { top: 76, bottom: 190, side: 0, sheet: 0 };
  const near = i => { const b = i * STEP, n = Math.round((goal - b) / TAU); return b + n * TAU; };
  // إن كان عدد المعروضات أقل من الأقواس يلتف الترتيب على الأقواس المشغولة فقط
  const idx = y => { let k = Math.round(y / STEP); return ((k % H.bays) + H.bays) % H.bays; };
  function goTo(i, quiet){ if (!pieces.length) return; i = ((i % N) + N) % N; goal = near(i); if (i !== cur){ cur = i; onSelect?.(i, quiet); } }
  function layout(){
    const W = innerWidth, Hh = innerHeight, A = W / Hh; renderer.setSize(W, Hh, false); cam.aspect = A; gateLayout(); if (!H) return;
    const top = pad.top, bot = Hh - pad.bottom, free = Math.max(Hh * .3, bot - top), D = H.r, artH = H.h + (A < 1 ? .6 : 1.5), artW = H.w + .3;
    const ppm = Math.min(free / artH, W * (A < 1 ? .84 : .5) / artW); F.fov = 2 * Math.atan(Hh / 2 / (ppm * D)) * 180 / Math.PI; F.sx = W / 2; F.sy = top + free / 2 - (A < 1 ? .1 : .16) * ppm; F.d = 0;
    // عند فتح اللوحة: تقترب وتنزاح إلى المساحة الحرة
    const side = pad.side, sheet = pad.sheet, fw = W - side, fh = Hh - sheet, t2 = side ? 40 : 60, p2 = Math.min((fh - t2 - (side ? 70 : 24)) / (H.h + .35), fw * .84 / (H.w + .12)); F1.fov = F.fov; F1.sx = fw / 2; F1.sy = t2 + (fh - t2) / 2 - (side ? 10 : 0); F1.d = clamp(D - Hh / 2 / Math.tan(F.fov * Math.PI / 360) / p2, -2, 4.6);
  }
  function snap(){ open = openTo; }
  function frame(){ // عدسة تحفظ استقامة الأعمدة: لا ميل للكاميرا، بل إزاحة للصورة
    const W = innerWidth, Hh = innerHeight, o = open, fov = lerp(F.fov, F1.fov, o) * look.z, d = lerp(F.d, F1.d, o); cam.fov = fov; const ppm = Hh / 2 / Math.tan(fov * Math.PI / 360) / (H.r - d), k = clamp(1 - look.p * 1.6);
    const nx = W / 2, ny = Hh / 2 - (H.y - EYE) * ppm; cam.setViewOffset(W, Hh, (nx - lerp(F.sx, F1.sx, o)) * k, (ny - lerp(F.sy, F1.sy, o)) * k, W, Hh);
    const y = yaw + look.y + mouse.sx * -.05, mx = mouse.sx * .32 * (1 - o * .5), c = Math.cos(yaw), s = Math.sin(yaw); cam.rotation.set(look.p - mouse.sy * .018, y, 0); cam.position.set(-s * d + c * mx, EYE - mouse.sy * .12, -c * d - s * mx); if (dust) dust.material.uniforms.uPx.value = Hh * dpr / 2 / Math.tan(fov * Math.PI / 360); }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y){ ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(pieces.map(p => p.pic), false); return h.length ? h[0].object.userData.i : -1; }
  canvas.addEventListener('pointerdown', e => { if (mode !== 'hall') return; dragging = true; moved = 0; px = e.clientX; py = e.clientY; vel = 0; canvas.setPointerCapture(e.pointerId); onMove?.(); });
  canvas.addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; if (mode !== 'hall') return;
    if (dragging){ const dx = e.clientX - px; px = e.clientX; moved += Math.abs(dx) + Math.abs(e.clientY - py) * .3; py = e.clientY; const d = dx / innerWidth * 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) * 1.15; if (open < .5){ goal += d; vel = lerp(vel, d, .5); const i = idx(goal); if (i !== cur && i < N){ cur = i; onSelect?.(i); } } onMove?.(); }
    else canvas.style.cursor = pick(e.clientX, e.clientY) >= 0 ? 'pointer' : 'grab'; });
  const up = e => { if (!dragging) return; dragging = false; if (mode !== 'hall') return; if (moved < 7){ const i = pick(e.clientX, e.clientY); if (i >= 0) i === cur && Math.abs(yaw - goal) < .12 ? onOpen?.(i) : goTo(i); else onMiss?.(); }
    else if (open > .5){ if (Math.abs(vel) > .002) goTo(cur + Math.sign(vel)); } else { let i = Math.round((goal + clamp(vel * 9, -STEP * 1.1, STEP * 1.1)) / STEP); goal = i * STEP; i = ((i % H.bays) + H.bays) % H.bays; goTo(Math.min(i, N - 1)); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let wheelT = 0; canvas.addEventListener('wheel', e => { if (mode !== 'hall') return; e.preventDefault(); onMove?.(); const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : -e.deltaX, n = performance.now(); if (Math.abs(d) < 8 || n - wheelT < 420) return; wheelT = n; goTo(cur + Math.sign(d)); }, { passive: false });
  addEventListener('resize', layout);

  let show = null; const clock = new THREE.Clock(); let slow = 0, ft = 0, fn = 0; const colA = new THREE.Color();
  function tick(){
    requestAnimationFrame(tick); const raw = clock.getDelta(), dt = Math.min(raw, .1); if (document.hidden) return;
    if (paused && !timers.size) return; T.v += dt;
    for (const o of timers){ o.t += Math.min(raw, .5) * 1000; const k = Math.min(1, o.t / o.ms); o.fn(o.e(k)); if (k >= 1){ timers.delete(o); o.res(); } }
    // تُخفَّض الدقة إن ثقل الجهاز
    if (!timers.size && raw < .2){ ft += raw; if (++fn === 45){ const f = ft / fn; ft = fn = 0; if (f > 1 / 27 && dpr > 1 && slow < 3){ slow++; dpr = Math.max(1, dpr - .3); renderer.setPixelRatio(dpr); layout(); } } }
    const q = 1 - Math.exp(-dt * 5); mouse.sx += ((reduced ? 0 : mouse.x) - mouse.sx) * q * .6; mouse.sy += ((reduced ? 0 : mouse.y) - mouse.sy) * q * .6;
    if (mode === 'gate'){ if (!entering) G.uC.value.set(view0.x + mouse.sx * .012, view0.y - mouse.sy * .008); renderer.render(gate, flat); return; }
    if (mode === 'cine'){ show?.(dt); return; }
    if (mode !== 'hall') return;
    if (dragging) yaw += (goal - yaw) * (1 - Math.exp(-dt * 22)); else yaw += (goal - yaw) * (reduced ? 1 : 1 - Math.exp(-dt * 4.6));
    open += (openTo - open) * (reduced ? 1 : 1 - Math.exp(-dt * 4.2)); if (Math.abs(open - openTo) < .0004) open = openTo;
    U.uYaw.value = yaw; U.uOpen.value = open; const on = U.uLampOn.value / (H.lamp || 1), fade = U.uFade.value;
    for (const p of pieces){ const a = Math.abs(((p.a - yaw) % TAU + TAU + Math.PI) % TAU - Math.PI) / STEP, s = clamp((a - .34) / .71), w = lerp(1, H.dim * .9, s * s * (3 - 2 * s)); p.g.visible = a * STEP < 1.5; const b = clamp(.1 + w * on * .92) * fade; colA.setRGB(b, b * lerp(1, .93, w), b * lerp(1.12, .84, w)); p.pic.material.color.copy(colA); p.rf.material.color.copy(colA); p.fr.material.color.set(H.frame).multiplyScalar(clamp(b * 1.15)); p.pl.material.opacity = H.plate ? 1 - open * .9 : key === 'scripts' ? .45 + .5 * w : clamp(.3 + .7 * w * on) * (1 - open * .9); if (H.plate) p.pl.material.color.copy(colA); p.pl.visible = innerWidth > innerHeight * .95; p.rf.visible = a < 2.2; p.sh.material.opacity = (key === 'scripts' ? .42 : .7) * fade; }
    frame(); renderer.render(hall, cam);
  }
  layout(); tick();
  return { loadGate, rise, enter, openHall, prep, reveal, want, photo, goTo, layout, tween, ease, file: (k, n) => url(name(k, n)),
    setPad(p){ Object.assign(pad, p); layout(); }, setOpen(v){ openTo = v ? 1 : 0; }, fade(v, ms = 400){ const a = U.uFade.value; return tween(ms, t => U.uFade.value = lerp(a, v, t)); },
    cinema(fn){ show = fn; mode = fn ? 'cine' : 'hall'; canvas.style.cursor = 'grab'; if (!fn) layout(); }, tries,
    leaveGate(){ mode = 'hall'; entering = false; }, get mode(){ return mode; }, get current(){ return cur; }, get count(){ return N; }, set paused(v){ paused = v; }, get paused(){ return paused; }, _: { U, G, cam, F, F1, hall, renderer, T, look, get yaw(){ return yaw; } } };
}
