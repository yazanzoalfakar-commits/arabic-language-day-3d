// مجسّم تخيّلي لأحمد شوقي: وجه الشيخوخة كما في صورته، ببدلة داكنة وببيونة، وبيده ديوانه «الشوقيات». نُحت كله في بلندر
// الوحدة: سنتيمتر، والوجه نحو ‎+z، ويمينه نحو ‎-x
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';
import { lerp, smooth, rng, addMorphs } from './sculpt.js?v=20261222-16';
import { MORPHS, makeArm, canvasTex, speckle, threads, envTex, pores, detail, makeEyes, animate, loadBaked, morphFrom, shapeLids } from './mutanabbi-model.js?v=20261222-16';

const HEAD = [0, 157, 2.5], BROWS = 1150, MOUSTACHE = 4000;
const armR = makeArm(-1, [-24.2, 108.5, 1], [.1, .3, .95], [.62, .75, -.1]);
const armL = makeArm(1, [23.8, 108.5, 1], [-.36, -.06, .93], [-.05, .97, .04]);

function cover(g, w, h){                                // غلاف الديوان، وعنوانه يُقرأ من جهة الزائر
  g.fillStyle = '#17324a'; g.fillRect(0, 0, w, h); speckle(g, w, h, .12, 8); g.save(); g.translate(w, h); g.rotate(Math.PI);
  g.strokeStyle = g.fillStyle = '#d0a552'; g.lineWidth = w * .012; g.strokeRect(w * .06, h * .045, w * .88, h * .91); g.lineWidth = w * .005; g.strokeRect(w * .09, h * .067, w * .82, h * .866);
  g.textAlign = 'center'; g.direction = 'rtl'; g.font = `700 ${w * .21}px Amiri`; g.fillText('الشوقيات', w / 2, h * .37); g.font = `700 ${w * .125}px Amiri`; g.fillText('أحمد شوقي', w / 2, h * .79);
  g.lineWidth = w * .009; g.beginPath(); for (let i = 0; i < 16; i++){ const a = i * Math.PI / 8, r = w * (i % 2 ? .055 : .088); g.lineTo(w / 2 + Math.cos(a) * r, h * .56 + Math.sin(a) * r); } g.closePath(); g.stroke(); g.restore();
}

export async function buildShawqi(progress = () => {}, { light = false } = {}){
  const B = await loadBaked('shawqi', light) || await loadBaked('shawqi', !light); if (!B) throw new Error('shawqi: model file did not load');
  progress(.7); const rest = () => new Promise(r => setTimeout(r, 0));
  const root = new THREE.Group(); root.scale.setScalar(.0097);
  const add = (parent, g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const R = rng(1868), env = envTex(), std = o => new THREE.MeshStandardMaterial(o), paint = o => std({ vertexColors: true, ...o });
  const weaveT = canvasTex(128, 128, threads(4), { data: true }), poreT = canvasTex(256, 256, pores, { data: true });
  const skin = k => detail(paint({ roughness: .52, envMap: env, envMapIntensity: .3 }), poreT, .24, .03, .1, k);
  const M = {
    skin: skin(true), face: skin('face'), beard: detail(paint({ roughness: .85 }), poreT, .5, .1, .8), hair: paint({ roughness: .58, side: THREE.DoubleSide }),
    suit: detail(paint({ roughness: .84, side: THREE.DoubleSide }), weaveT, .5, .03, .5), shirt: detail(paint({ roughness: .8 }), weaveT, .6, .012, .12),
    silk: paint({ roughness: .36, envMap: env, envMapIntensity: .7 }), shoe: paint({ roughness: .24, envMap: env, envMapIntensity: .9 }), horn: paint({ roughness: .4, envMap: env, envMapIntensity: .5 }),
  };

  M.suit.color.setRGB(1.25, 1.42, 1.85); M.hair.color.setRGB(.56, .64, .8);          // لون يناسب إضاءة القاعة

  /* الجسم والبدلة */
  const body = new THREE.Group(); root.add(body);
  for (const [n, m] of [['trousers', 'suit'], ['shoes', 'shoe'], ['shirt', 'shirt'], ['vest', 'suit'], ['jacket', 'suit'], ['collar', 'shirt'], ['kerchief', 'shirt'], ['bow', 'silk'], ['buttons', 'horn']]) add(body, B[n], M[m]);
  await rest();

  /* الذراعان: الكم ينثني عند الكوع، والكف وكم القميص يتبعان الساعد */
  const arm = (A, sleeve, cuff, hand, extra) => {
    const root0 = new THREE.Bone(), fore = new THREE.Bone(); fore.position.set(...A.E); body.add(root0, fore);
    const P = sleeve.attributes.position, n = P.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
    for (let i = 0; i < n; i++){ const w = smooth(-6, 7, A.loc(P.getX(i), P.getY(i), P.getZ(i))[1]); I[i * 4 + 1] = 1; W[i * 4] = 1 - w; W[i * 4 + 1] = w; }
    sleeve.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); sleeve.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    const m = new THREE.SkinnedMesh(sleeve, M.suit); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; body.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton([root0, fore]));
    const f = new THREE.Group(); f.quaternion.copy(A.quat); fore.add(f); add(f, cuff, M.shirt);
    const h = new THREE.Group(); h.position.y = 25; f.add(h); add(h, hand, M.skin); if (extra) extra(h); return { fore, h, A };
  };
  const right = arm(armR, B.armR, B.cuffR, B.handR);
  const left = arm(armL, B.armL, B.cuffL, B.handL, h => {        // ديوانه على راحة يده
    h.rotation.x = -.2; const b = new THREE.Group(); b.position.set(.4, 7.9, 3.35); b.rotation.set(-.1, 0, .06); h.add(b);
    const face = std({ map: canvasTex(light ? 384 : 640, light ? 544 : 906, cover), roughness: .5, envMap: env, envMapIntensity: .45 }), plain = std({ color: '#17324a', roughness: .55 });
    const edge = std({ map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#d9c79c'; g.fillRect(0, 0, w, h); const Q = rng(4); for (let y = 0; y < h; y += 2){ g.fillStyle = `rgba(90,60,25,${.1 + Q() * .3})`; g.fillRect(0, y, w, 1); } }), roughness: .95 });
    for (const s of [-1, 1]) add(b, new THREE.BoxGeometry(12, 17, .36), [plain, plain, plain, plain, face, face]).position.z = s * 1.1;
    add(b, new THREE.BoxGeometry(11.3, 16.4, 1.9), edge).position.x = .15; add(b, new THREE.BoxGeometry(.4, 17, 2.56), plain).position.x = -5.95;
  });
  await rest();

  /* الرأس */
  const head = new THREE.Group(); head.position.set(...HEAD); root.add(head);
  const morph = [add(head, morphFrom(B.head, B.head.userData.base), M.face), add(head, addMorphs(B.beard, MORPHS), M.beard)]; await rest();
  const strands = add(head, addMorphs(B.strands, MORPHS), M.hair, false); morph.push(strands); await rest();
  const eyes = makeEyes({ add, R, env, poreT, hairM: M.hair, lidColor: '#a8765a' }, head, new THREE.Color('#17130f')); shapeLids(eyes, [.33, .17, .1]); progress(1);

  const lite = () => strands.geometry.setDrawRange(0, 24 * (BROWS + MOUSTACHE) + 36 * 6000);
  return { root, update: animate({ root, body, head, morph, eyes, right, left, R, ph: 113, lidRest: -.12 }), lite, parts: { body, head, right, left, hang: { strands } } };
}
