// أبيات حافظ إبراهيم على لسان اللغة العربية، تنطقها الصدفة: كل كلمة تضيء حين تُلفظ. المواعيد بالثواني من أول الملف assets/bahr.mp3
import * as THREE from 'three';
import { canvas, grab, V, clamp, lerp } from './kit.js';

// كل بيت شطران: الكلمات، ثم وقت بداية كل كلمة، وآخر رقم نهاية الشطر
const BAYT = [
  [['أَنا البَحرُ في أَحشائِهِ الدُرُّ كامِنٌ', [.08, .40, .95, 1.10, 1.90, 2.45, 3.15]], ['فَهَل سَأَلوا الغَوّاصَ عَن صَدَفاتي', [3.87, 4.20, 4.68, 5.30, 5.52, 6.37]]],
  [['فَيا وَيحَكُم أَبلى وَتَبلى مَحاسِني', [6.84, 7.18, 7.80, 8.32, 9.14, 10.02]], ['وَمِنكُم وَإِن عَزَّ الدَواءُ أَساتي', [10.51, 11.65, 12.28, 12.62, 13.26, 14.04]]],
  [['فَلا تَكِلوني لِلزَمانِ فَإِنَّني', [14.48, 14.80, 15.48, 16.78, 17.45]], ['أَخافُ عَلَيكُم أَن تَحينَ وَفاتي', [17.50, 17.98, 18.74, 19.05, 19.80, 20.57]]],
  [['أَرى لِرِجالِ الغَربِ عِزّاً وَمَنعَةً', [21.35, 21.65, 22.16, 22.60, 23.34, 24.04]], ['وَكَم عَزَّ أَقوامٌ بِعِزِّ لُغاتِ', [24.66, 25.00, 25.50, 26.77, 27.30, 28.10]]]];
export const LENGTH = 28.19, HINT = 5.5;                               // طول الإلقاء، ووقت «صدفاتي»: عندها تظهر دعوة اللمس
const W = 2048, H = 760, ROWS = [262, 500], GO = .55;                 // يظهر البيت قبل أول كلمة منه بنصف ثانية

export async function ode(audio){
  const raw = await grab('assets/bahr.mp3' + V).catch(() => null); let buf = null, src = null, vol = null, an = null, wave = null, t0 = 0, on = false, clock = 0, late = null, shown = -1, a = 0;
  // الأحمر حروف، والأزرق ظلها. مواضع الكلمات تُقاس بالخط نفسه
  const T = BAYT.map((b, i) => { const at = []; const t = canvas(W, H, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    const line = (s, y, f, pass) => { g.font = f; if (pass){ g.shadowBlur = 0; g.fillStyle = '#f00'; g.fillText(s, W / 2, y); } else { g.shadowColor = '#00f'; g.shadowBlur = 40; g.fillStyle = '#00f'; for (let k = 0; k < 2; k++) g.fillText(s, W / 2, y); } };
    let px = 190; for (const [s] of b){ do g.font = `700 ${px}px Amiri`; while (g.measureText(s).width > W - 260 && (px -= 2) > 60); } const f = `700 ${px}px Amiri`; for (const pass of [0, 1]){ b.forEach(([s], k) => line(s, ROWS[k], f, pass)); line('حافظ إبراهيم · بلسان اللغة العربية · إلقاء آلي', 700, '500 54px "IBM Plex Sans Arabic"', pass); }
    g.font = f; for (const [s, c] of b){ const w = s.split(' '), full = g.measureText(s).width; at.push({ c, x: [.5 + full / 2 / W, ...w.map((_, n) => .5 + (full / 2 - g.measureText(w.slice(0, n + 1).join(' ')).width) / W)] }); } }); t.colorSpace = THREE.NoColorSpace; return { t, at, from: b[0][1][0] - GO, to: b[1][1].at(-1) }; });
  const U = { map: { value: T[0].t }, o: { value: 0 }, air: { value: 0 }, e: { value: new THREE.Vector2(1, 1) } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9 * H / W), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float o, air; uniform vec2 e; varying vec2 u; void main(){ vec4 q = texture2D(map, u); float y = (1. - u.y) * ${H.toFixed(1)}, x = y < 335. ? e.x : e.y, by = step(630., y), lit = max(smoothstep(x - .012, x + .012, u.x), 0.) * (1. - by), edge = exp(-pow((u.x - x) * 26., 2.)) * (1. - by) * step(.02, x) * step(x, .985);
      vec3 c = mix(vec3(.93, .98, .98), mix(vec3(1., .80, .36), vec3(1., .97, .84), edge), lit); float a = q.r * mix(mix(.66, 1., lit), .88, by); vec2 pl = (u - vec2(.5, .47)) * vec2(2.05, 2.25); float plate = smoothstep(1., .25, pow(pow(abs(pl.x), 3.) + pow(abs(pl.y), 3.), .3333)), s = 1. - (1. - q.b * .85) * (1. - plate * mix(.34, .58, air)); gl_FragColor = vec4(mix(vec3(.01, .06, .12), c, q.r), max(a, s * (1. - q.r)) * o); if (gl_FragColor.a < .004) discard; }` })); m.renderOrder = 20; m.name = 'أبيات'; m.visible = false; m.frustumCulled = false; m.userData.maps = T.map(q => q.t);
  const reach = ({ c, x }, t) => { if (t <= c[0]) return 1; for (let i = 0; i < x.length - 1; i++) if (t < c[i + 1]) return lerp(x[i], x[i + 1], clamp((t - c[i]) / Math.min(c[i + 1] - c[i], .95))); return 0; };
  const now = () => src ? audio.ctx.currentTime - t0 : clock;
  const self = { mesh: m, get on(){ return on; }, get time(){ return on ? now() : 0; }, get level(){ return a; }, set air(v){ U.air.value = v; },
    async say(){ self.hush(0); on = true; clock = 0; const c = audio.ctx; if (!c || !raw) return; try { buf ||= await c.decodeAudioData(raw.slice(0)); } catch { return; } if (!on) return; src = c.createBufferSource(); src.buffer = buf; vol = c.createGain(); vol.gain.value = .88; an = c.createAnalyser(); an.fftSize = 512; wave = new Float32Array(512); src.connect(vol); vol.connect(an); an.connect(audio.out); t0 = c.currentTime + .05; src.start(t0); },
    // يسكت بنعومة، ولا يُقطع في وسط الكلمة إلا إن طلب الزائر التخطي
    hush(sec = .5){ on = false; if (!src) return; const s = src, v = vol, t = audio.ctx.currentTime; v.gain.setTargetAtTime(0, t, Math.max(sec / 4, .01)); try { s.stop(t + sec + .05); } catch {} s.onended = () => v.disconnect(); src = vol = an = null; },
    update(dt){ const t = on ? now() : 1e9; if (on && !src) clock += dt; if (on && t > LENGTH + 1.1){ on = false; src = null; }
      let i = -1; if (on) for (let k = 0; k < T.length; k++) if (t >= T[k].from && t < (T[k + 1] ? T[k + 1].from - .02 : LENGTH + .5)) i = k; if (i !== shown){ if (U.o.value < .06 || i >= 0 && shown < 0){ shown = i; if (i >= 0) U.map.value = T[i].t; } }
      const want = i >= 0 && i === shown ? 1 : 0; U.o.value += (want - U.o.value) * (1 - Math.exp(-dt * (want ? 5 : 16))); if (shown >= 0){ U.e.value.x = reach(T[shown].at[0], t); U.e.value.y = reach(T[shown].at[1], t); } m.visible = U.o.value > .01;
      let r = 0; if (an){ an.getFloatTimeDomainData(wave); for (const v of wave) r += v * v; r = clamp(Math.sqrt(r / wave.length) * 4.7); } a += (r - a) * (1 - Math.exp(-dt * (r > a ? 22 : 7))); },
    dispose(){ self.hush(0); T.forEach(q => q.t.dispose()); } };
  return self;
}
