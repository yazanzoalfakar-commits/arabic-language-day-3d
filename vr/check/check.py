# فحص آلي لتجربة النظارة: يدخل كل مكان، ويعد المعروضات والمثلثات ونداءات الرسم، ويحاول عبور الجدران، ثم يجرب جلسة WebXR بمحاكٍ.
# التشغيل:  pip install playwright && playwright install chromium
#           python3 -m http.server 8000   (داخل مجلد site)   ثم   python3 vr/check/check.py http://localhost:8000
# لجلسة المحاكاة: npm i iwer ثم أضف مسار iwer.min.js بعد الرابط. المحاكي لا يثبت الأداء ولا الراحة على نظارة حقيقية.
import sys, json
MAX_TRI, MAX_CALLS = 300000, 150
WANT = {'gate': 0, 'lobby': 0, 'artifacts': 20, 'scholars': 16, 'poets': 13, 'scripts': 9, 'eras': 8, 'achievements': 8, 'cinema': 0, 'games': 0, 'thanks': 0, 'court': 4}
JS_PLACE = '''async () => {
  const M = museum, P = M.player, pl = M.place, r = { exhibits: pl.pieces ? pl.pieces.items.length : pl.stations ? pl.stations.length : pl.items ? pl.items.length : 0, loaded: pl.pieces ? pl.pieces.items.filter(i => i.loaded).length : null, tri: 0, calls: 0, doors: (pl.doors || []).length, lights: 0, boards: null, crossed: 0, tries: 0, far: 0 };
  M.root.traverse(o => { if (o.isLight && o.visible) r.lights++; });
  const frame = () => new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q))), s = pl.spawn, ok = (x, z) => pl.walk(x, z) !== null, spots = [[s.x, s.z]]; let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 4000 && spots.length < 5; i++){ const x = (R() * 2 - 1) * 9, z = (R() * 2 - 1) * (M.key === 'gate' ? 28 : 10); if (ok(x, z) && spots.every(p => Math.hypot(p[0] - x, p[1] - z) > 2.2) && (pl.doors || []).every(d => { const g = d.position; return Math.hypot(g.x - x, g.z - z) > 1.9; })) spots.push([x, z]); }
  for (const [x, z] of spots) for (let k = 0; k < 6; k++){ P.enter(pl, { x, z, yaw: k * Math.PI / 3, pitch: 0 }); await frame(); r.tri = Math.max(r.tri, M.stats.triangles); r.calls = Math.max(r.calls, M.stats.calls); if (M.busy) break; }
  // محاولة العبور: من كل موقف، في ٢٤ اتجاهًا، خطوات صغيرة كثيرة. بلا فتح الأبواب
  for (const [x, z] of spots) for (let k = 0; k < 24; k++){ P.enter(pl, { x, z, yaw: 0 }); const a = k * Math.PI / 12; for (let i = 0; i < 500; i++) P.move(Math.sin(a) * .06, Math.cos(a) * .06); P.headWorld(); r.tries++; r.far = Math.max(r.far, Math.hypot(P.head.x, P.head.z)); if (!ok(P.head.x, P.head.z)) r.crossed++; }
  if (pl.pieces){ let fit = 0; for (const it of pl.pieces.items){ pl.pieces.show(it); for (let i = 0; i < 12; i++) pl.pieces.update(.1, P.head); if (pl.pieces.complete && pl.pieces.shown === it) fit++; } r.boards = fit; }
  if (pl.complete) r.boards = pl.complete();
  P.enter(pl, s); return r; }'''
def flat(pg, base):
    out = {}; pg.goto(base + '/vr/#gate'); pg.wait_for_function('window.museum && museum.key && !museum.busy', timeout=180000); pg.evaluate('museum.enter(); museum.place.skip()'); first = None
    for k in WANT:
        if k != 'gate': pg.evaluate('k => museum.travel(k)', k); pg.wait_for_function('k => museum.key === k && !museum.busy', arg=k, timeout=180000)
        pg.evaluate('museum.player.freeze(true)'); pg.wait_for_timeout(1500)
        if WANT[k] and k != 'court':
            try: pg.wait_for_function('(museum.place.pieces || museum.place).items.every(i => i.loaded)', timeout=60000)
            except Exception: pass
        out[k] = pg.evaluate(JS_PLACE); out[k]['memory'] = pg.evaluate('({...museum.renderer.info.memory})')
    pg.evaluate('museum.travel("lobby")'); pg.wait_for_function('museum.key === "lobby" && !museum.busy', timeout=180000); pg.wait_for_timeout(500); out['again'] = pg.evaluate('({...museum.renderer.info.memory})'); return out
def judge(out, errs):
    bad = []
    for k, n in WANT.items():
        r = out[k]
        if r['exhibits'] != n: bad.append(f'{k}: المعروضات {r["exhibits"]} والمطلوب {n}')
        if r['tri'] > (MAX_TRI if k != 'court' else 1200000): bad.append(f'{k}: المثلثات {r["tri"]}')
        if r['calls'] > MAX_CALLS: bad.append(f'{k}: نداءات الرسم {r["calls"]}')
        if r['crossed']: bad.append(f'{k}: عبر الزائر الجدار {r["crossed"]} مرة')
        if r['lights'] and k != 'court': bad.append(f'{k}: أنوار حية {r["lights"]}')
        if r['boards'] is not None and r['boards'] != n: bad.append(f'{k}: لوحات لم يكتمل نصها {n - r["boards"]}')
    a, b = out['lobby']['memory'], out['again']
    if b['textures'] > a['textures'] + 6 or b['geometries'] > a['geometries'] + 6: bad.append(f'ذاكرة لم تُحرَّر: {a} ثم {b}')
    return bad + [f'سجل المتصفح: {e}' for e in errs]
JS_XR = '''async () => {
  const M = museum, P = M.player, D = window.xrDevice, out = {}, wait = ms => new Promise(r => setTimeout(r, ms)), ready = async k => { for (let i = 0; i < 900 && (M.key !== k || M.busy || P.veil > .05); i++) await wait(100); if (M.key !== k) throw new Error('لم يُفتح ' + k + ' بل ' + M.key); };
  const at = () => { P.headWorld(); return [P.head.x, P.head.y, P.head.z].map(v => +v.toFixed(2)); }, press = async (c, id, ms = 120) => { c.updateButtonValue(id, 1); await wait(ms); c.updateButtonValue(id, 0); await wait(ms); };
  await M.startXR(); await wait(1200); out.presenting = M.renderer.xr.isPresenting; let ended = 0; M.renderer.xr.getSession().addEventListener('end', () => ended++); await ready('gate'); out.start = at();
  const R = D.controllers.right, L = D.controllers.left, h = D.position; L.position.set(-.25, 1.2, -.3); R.position.set(.25, 1.25, -.35); R.quaternion.set(-.17, 0, 0, .985); L.quaternion.set(-.5, 0, 0, .866); await wait(400);
  let a = at(); await press(R, 'trigger'); await wait(900); out.teleport = [a, at()];
  a = at(); L.updateAxes('thumbstick', 0, -1); await wait(1500); L.updateAxes('thumbstick', 0, 0); await wait(200); out.stick = [a, at()];
  const y0 = P.rig.rotation.y; R.updateAxes('thumbstick', 1, 0); await wait(500); R.updateAxes('thumbstick', 0, 0); await wait(300); out.snap = +((P.rig.rotation.y - y0) * 180 / Math.PI).toFixed(1); R.updateAxes('thumbstick', -1, 0); await wait(500); R.updateAxes('thumbstick', 0, 0); await wait(300);
  // صعود الدرج بالعصا حتى الباب: يُفتح البهو والجلسة مستمرة
  L.updateAxes('thumbstick', 0, -1); for (let i = 0; i < 1500 && M.key === 'gate' && !M.busy; i++){ await wait(100); out.top = Math.max(out.top || 0, at()[1]); } L.updateAxes('thumbstick', 0, 0); await ready('lobby'); out.entered = [at(), ended];
  // دخول رأس الزائر في الجدار بحركته الحقيقية
  await M.travel('scripts'); await ready('scripts'); a = at(); const x0 = h.x, z0 = h.z; let worst = 0, dark = 0; for (let i = 0; i < 90; i++){ h.z -= .12; await wait(30); const p = at(); worst = Math.max(worst, Math.hypot(p[0], p[2])); } out.body = [a, at(), +worst.toFixed(2)]; h.x = x0; h.z = z0; await wait(300);
  out.path = []; for (const k of ['artifacts', 'scholars', 'poets', 'cinema', 'court', 'lobby']){ await M.travel(k); await ready(k); await wait(700); out.path.push([k, at()[1], Math.round(M.stats.triangles / 2), Math.round(M.stats.calls / 2), Math.round(M.took)]); if (k === 'cinema'){ const e = M.place.seats[70]; M.place.sit(e); await wait(1200); out.seat = [at(), !!P.seat]; } }
  // جالس: ترتفع عينه إلى مستوى اللوحات
  h.y = 1.12; await M.travel('scripts'); await ready('scripts'); await wait(600); out.sitting = at()[1]; h.y = 1.7; out.ended = ended; out.still = M.renderer.xr.isPresenting; return out; }'''
def xr(pg, base, iwer):
    pg.add_init_script(open(iwer, encoding='utf-8').read() + ';(()=>{const I=window.IWER||globalThis.IWER;const d=new I.XRDevice(I.metaQuest3,{stereoEnabled:true});d.installRuntime({forceInstall:true});window.xrDevice=d;d.position.set(0,1.7,0);})();'); pg.goto(base + '/vr/#gate'); pg.wait_for_function('window.museum && museum.key && !museum.busy', timeout=180000); return pg.evaluate(JS_XR)
if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']); errs = []
        pg = b.new_page(viewport={'width': 1280, 'height': 720}); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        out = flat(pg, sys.argv[1]); print(json.dumps(out, ensure_ascii=False, indent=1)); bad = judge(out, errs); print('\n'.join(bad) or 'كل شيء سليم')
        if len(sys.argv) > 2: print(json.dumps(xr(b.new_page(), sys.argv[1], sys.argv[2]), ensure_ascii=False, indent=1))
        sys.exit(bool(bad))
