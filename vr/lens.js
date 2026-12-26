// ماء البحر على العدسة نفسها: بقع ناعمة خارج البؤرة على الأطراف، تذيب ما وراءها بلا حافة. تأتي مع موجة كبيرة قريبة وتجف خلال ثلاث ثوانٍ، وبينها لا يُرسم شيء. للشاشة، وللنظارة نسختها في visor.js
import * as THREE from 'three';
import { time } from './kit.js';
export function createLens(){
  let amt = 0, tex = null; const size = new THREE.Vector2(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), U = { map: { value: null }, a: { value: 0 }, t: time, r: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D map; uniform float a, t, r; vec3 h3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      // بقعة لكل خلية: تظهر ببطء، وتنزلق قليلًا، ثم تجف. الأحمر والأخضر ميلها، والأزرق قوتها
      vec3 blob(vec2 p, float s, float k){ p *= s; p.y += t * .012; vec3 a = vec3(0.); vec2 c = floor(p); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 id = c + vec2(i, j); vec3 n = h3(id + s * 3.7); if (n.x > k) continue; float l = fract(t * .035 + n.y * 5.), R = .16 + .34 * n.z * n.z; vec2 d = p - id - .5 - (n.yz - .5) * .7 + vec2(0., l * .35); d *= vec2(1., .90); float w = smoothstep(R, R * .25, length(d)) * smoothstep(0., .12, l) * smoothstep(1., .7, l) * smoothstep(0., .10, k - n.x); if (w > a.z) a = vec3(d / R, w); } return a; }
      vec3 soft(vec2 q, float R){ vec3 s = vec3(0.); for (int i = 0; i < 16; i++){ float an = float(i) * 2.399; s += texture2D(map, clamp(q + vec2(cos(an) / r, sin(an)) * sqrt((float(i) + .5) / 16.) * R, .001, .999)).rgb; } return s / 16.; }
      void main(){ vec2 p = vec2(u.x * r, u.y); vec3 b = texture2D(map, u).rgb; float e = length((u - .5) * vec2(1.25, 1.35)) * 1.55;
        vec3 s = blob(p, 2.6, a * 1.25), s2 = blob(p + 5.3, 4.4, a * 1.0); if (s2.z * .8 > s.z) s = vec3(s2.xy, s2.z * .8); float w = s.z * smoothstep(.26, .66, e) * smoothstep(0., .20, a);
        vec3 o2 = b; if (w > .01) o2 = mix(o2, soft(clamp(u - s.xy * .095 / vec2(r, 1.), .001, .999), .012) * (1.04 + .08 * smoothstep(.3, .9, length(s.xy))) + .018, min(w, .90));
        gl_FragColor = vec4(o2, 1.); }` })); m.frustumCulled = false; sc.add(m);
  return { get amount(){ return amt; }, wet(k){ amt = Math.min(.65, Math.max(amt, k)); }, update(dt){ amt = Math.max(0, amt - dt * .22); },
    // يُجهَّز وراء الستارة، فلا تقف الصورة مع أول موجة
    async warm(renderer){ await renderer.compileAsync(sc, cam).catch(() => {}); const was = amt; amt = .03; this.render(renderer); amt = was; },
    render(renderer){ if (amt < .02) return; renderer.getDrawingBufferSize(size); if (!tex || tex.image.width !== size.x || tex.image.height !== size.y){ tex?.dispose(); tex = new THREE.FramebufferTexture(size.x, size.y); tex.minFilter = tex.magFilter = THREE.LinearFilter; U.map.value = tex; } renderer.copyFramebufferToTexture(tex); U.a.value = amt; U.r.value = size.x / size.y; const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(sc, cam); renderer.autoClear = ac; }, dispose(){ tex?.dispose(); m.geometry.dispose(); m.material.dispose(); } };
}
