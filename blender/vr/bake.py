# خبز أي مكان من متحف الضاد للنظارة: خطوة واحدة من ملف بلندر الأصلي إلى GLB بخامات غير مضاءة وصور WebP.
#
#   python3 bake.py hall-4-scripts                  (بمكتبة bpy)
#   blender -b --python bake.py -- hall-4-scripts   (ببرنامج بلندر نفسه)
#   خيارات:  spp=64  res=4096  quick=1 (تجربة سريعة بدقة منخفضة)
#
# ما يفعله: يفتح الملف الأصلي للقراءة فقط، ويجعل النسخ حقيقية، ويخفف المثلثات، ويجمع كل مجموعة في جسم واحد،
# ويترك الوجوه التي لا يراها الزائر بلا مساحة على الصورة (تبقى لحجب النور ثم تُحذف عند التصدير)،
# ثم يخبز Combined بـCycles، ويطبّق معادلة ألوان الموقع نفسها (stage.js)، ويصدّر إلى site/vr/assets.
import bpy, bmesh, sys, os, math, json, random, time
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)          # يحتاج cv2 مع بايثون بلندر
from places import PLACES
OUT = os.path.join(ROOT, 'site', 'vr', 'assets')

_p = bpy.context.preferences.addons['cycles'].preferences; _p.compute_device_type = 'CUDA'; _p.refresh_devices()
for _d in _p.devices: _d.use = _d.type == 'CUDA'
def log(*a): print(f'[{time.time() - T0:7.1f}s]', *a, flush=True)
T0 = time.time()

def base(o): return o.name.split('.')[0]

def simplify(cfg):
    """تخفيف الأجسام الكثيفة قبل الخبز"""
    done = set()
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'CURVE'): continue
        n = base(o)
        if n in cfg.get('drop', ()): o.hide_render = True; o.hide_viewport = True; continue
        if n in cfg.get('nobevel', ()):
            for m in o.modifiers:
                if m.type in ('BEVEL', 'SUBSURF'): m.show_viewport = m.show_render = False
        lim = cfg.get('subsurf')
        if lim is not None:
            for m in o.modifiers:
                if m.type == 'SUBSURF': m.levels = min(m.levels, lim); m.render_levels = m.levels
        k = next((v for p, v in cfg.get('decimate', {}).items() if n == p or (p.endswith('*') and n.startswith(p[:-1]))), None)
        if k and o.type == 'MESH':
            m = o.modifiers.new('خف', 'DECIMATE'); m.ratio = k
        if o.type == 'CURVE' and n in cfg.get('curve', {}):
            r, b = cfg['curve'][n]; o.data.resolution_u = r; o.data.render_resolution_u = 0; o.data.bevel_resolution = b

def real(inst, dg, V, boost={}):
    """نسخة حقيقية من جسم أو نسخة مكررة، وتُحفظ إحداثياتها الأصلية لأن الخامات الإجرائية تعتمد عليها"""
    ob = inst.object; me = bpy.data.meshes.new_from_object(ob, preserve_all_data_layers=True, depsgraph=dg)
    if not me or not me.polygons: return None
    co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co)
    for a in [a.name for a in me.attributes if a.name in ('oco', 'gen')]: me.attributes.remove(me.attributes[a])
    me.attributes.new('oco', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', co)
    c = co.reshape(-1, 3); lo, hi = c.min(0), c.max(0); g = (c - lo) / np.maximum(hi - lo, 1e-6)
    me.attributes.new('gen', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', g.ravel().astype('f'))
    m = inst.matrix_world.copy(); me.transform(m)
    # القريب من الزائر يأخذ مساحة أكبر على الصورة، والبعيد أقل
    q = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', q); q = q.reshape(-1, 3); d = min(float(np.sqrt(((q - np.array(v, 'f')) ** 2).sum(1)).min()) for v in V[0][:40]); w = min(1.25, max(.12, 3 / max(d, .5))) * boost.get(base(ob.original), 1)
    me.attributes.new('وزن', 'FLOAT', 'FACE').data.foreach_set('value', np.full(len(me.polygons), w, 'f'))
    if m.determinant() < 0: me.flip_normals()
    o = bpy.data.objects.new(ob.original.name.split('.')[0], me); return o

def join(objs, name):
    objs = [o for o in objs if o]
    for o in objs: bpy.context.scene.collection.objects.link(o)
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = objs[0]; o.name = name; o.data.name = name; o.select_set(False); return o

def wedges(o, K, N):
    """الأشكال المستديرة (حواف وأفاريز) تُقص مع حدود الأقواس، فتُخبز مع قوسها وتُنسخ معه"""
    step = math.tau / N; out = {}
    for i in range(N):
        bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(Matrix.Rotation(i * step, 4, 'Z'))
        for s in (1, -1):
            n = Vector((s * math.cos(step / 2), -math.sin(step / 2), 0)); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=n, clear_outer=True, dist=1e-5)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < 0], context='FACES')
        bm.transform(Matrix.Rotation(-i * step, 4, 'Z')); me = bpy.data.meshes.new('قطعة'); 
        for m in o.data.materials: me.materials.append(m)
        bm.to_mesh(me); bm.free(); q = bpy.data.objects.new('قطعة', me)
        if i < K: out[f'bay{i}'] = q
        else: bpy.context.scene.collection.objects.link(q)
    bpy.data.objects.remove(o); return out

def rewire():
    """الخامات تقرأ إحداثيات الجسم الأصلي المحفوظة بدل إحداثيات الجسم المدموج"""
    for m in bpy.data.materials:
        nt = m.node_tree
        if not nt: continue
        for n in [n for n in nt.nodes if n.type == 'TEX_COORD']:
            for sock, attr in (('Object', 'oco'), ('Generated', 'gen')):
                L = [l for l in nt.links if l.from_node == n and l.from_socket.name == sock]
                if not L or (sock == 'Object' and n.object): continue
                a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = attr
                for l in L: nt.links.new(a.outputs['Vector'], l.to_socket)

def relight(cfg):
    """يضبط قوة نور القمر والمصابيح كما في الموقع حتى تكفي خبزة واحدة"""
    g = cfg['grade']; sky, lamp, tint = g.get('sky', 1), g.get('lamp', 1), g.get('tint', (1, 1, 1))
    for l in {o.data for o in bpy.data.objects if o.type == 'LIGHT' and o.name.startswith('قمر')}:
        l.energy *= sky; l.color = [c * t for c, t in zip(l.color, tint)]
    for l in {o.data for o in bpy.data.objects if o.type == 'LIGHT' and not o.name.startswith('قمر')}: l.energy *= lamp
    if cfg.get('hdr'): return
    for m in bpy.data.materials:
        for n in (m.node_tree.nodes if m.node_tree else []):
            if n.type == 'BSDF_PRINCIPLED' and not n.inputs['Emission Strength'].is_linked and n.inputs['Emission Strength'].default_value > 0: n.inputs['Emission Strength'].default_value *= lamp
    w = bpy.context.scene.world; nt = w.node_tree
    for n in [n for n in nt.nodes if n.type == 'BACKGROUND']:
        n.inputs['Strength'].default_value *= sky; src = n.inputs['Color'].links[0].from_socket if n.inputs['Color'].is_linked else None
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*tint, 1)
        if src: nt.links.new(src, mx.inputs[6])
        else: mx.inputs[6].default_value = n.inputs['Color'].default_value
        nt.links.new(mx.outputs[2], n.inputs['Color'])

def views(cfg, n=150):
    """مواقف الزائر الممكنة، ومعها صورتها في مرآة الأرض أو الماء"""
    r = random.Random(3); A, M = cfg['views'](r, n); return [Vector(v) for v in A], [Vector(v) for v in M]

def visible(targets, V, block=()):
    """لكل وجه: هل يراه الزائر من أي موقف؟ ويقلب الوجه نحوه إن كان معكوسًا"""
    P = []; F = []; off = 0; A, M = V; V = A + M      # المواقف الحقيقية أولًا
    for o in targets:
        me = o.data; P += [v.co.copy() for v in me.vertices]; F += [[i + off for i in p.vertices] for p in me.polygons]; off += len(me.vertices)
    for o in block: P += [v.co.copy() for v in o.data.vertices]; F += [[i + off for i in p.vertices] for p in o.data.polygons]; off += len(o.data.vertices)      # أرض تحجب ما تحتها
    tree = BVHTree.FromPolygons(P, F, epsilon=0); res = {}
    for o in targets:
        me = o.data; keep = np.zeros(len(me.polygons), bool); flip = []; rnd = random.Random(1)
        for p in me.polygons:
            c, nrm = p.center, p.normal; W = [me.vertices[i].co for i in p.vertices]; pts = [c] + [c.lerp(w, .82) for w in W[:6]]; ok = 0; start = rnd.randrange(len(A))
            def see(q0, v, eps=.004):
                s = nrm.dot(v - c)
                if abs(s) < 1e-4: return 0
                q = q0 + nrm * (eps if s > 0 else -eps); d = v - q; L = d.length; return 0 if tree.ray_cast(q, d / L, L - .02)[0] is not None else 1 if s > 0 else -1
            for k in range(len(A)):
                ok = see(pts[k % len(pts)], A[(start + k) % len(A)])
                if ok: break
            if not ok and p.area > .02:                    # الوجه الكبير قد لا يظهر منه إلا شريط: يُفحص من نقاط كثيرة
                for j in range(min(500, 8 + int(p.area * 45))):
                    r = [-math.log(rnd.random() + 1e-9) for _ in W]; t = sum(r); q = sum((w * (x / t) for w, x in zip(W, r)), Vector())
                    for k in range(14):
                        ok = see(q, A[(start + j * 14 + k) % len(A)])
                        if ok: break
                    if ok: break
            if not ok and p.area > 2e-4:                   # وجه غير مستوٍ يحجب نفسه، أو شريحة رفيعة يغطي وسطها غيرها
                for j in range(48 if p.area > .02 else 10):
                    r = [-math.log(rnd.random() + 1e-9) for _ in W]; t = sum(r); q = sum((w * (x / t) for w, x in zip(W, r)), Vector())
                    for k in range(6):
                        ok = see(q, A[(start + j * 6 + k) % len(A)], .035 if j % 2 else .006)
                        if ok: break
                    if ok: break
            for k in range(len(M) if not ok else 0):       # ما لا يُرى إلا في المرآة
                ok = see(pts[k % len(pts)], M[k])
                if ok: break
            keep[p.index] = ok != 0
            if ok < 0: flip.append(p.index)
        if flip:
            bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(bm, faces=[bm.faces[i] for i in flip]); bm.to_mesh(me); bm.free()
        res[o.name] = keep; log(f'{o.name}: {len(me.polygons)} وجه، يُرى منها {int(keep.sum())}، وقُلب {len(flip)}')
    return res

def unwrap(group, keep, margin, res):
    """فرد UV للوجوه المرئية فقط، والأجسام التي في صورة واحدة تُرص معًا"""
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in group:
        me = o.data
        for u in list(me.uv_layers)[:]:
            if u.name == 'خبز': me.uv_layers.remove(u)
        u = me.uv_layers.new(name='خبز'); me.uv_layers.active = u; u.active_render = False; o.select_set(True)
        k = keep[o.name]; me.polygons.foreach_set('select', k); me.polygons.foreach_set('hide', ~k)
    bpy.context.view_layer.objects.active = group[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=.4, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in group:
        me = o.data; u = me.uv_layers['خبز']; a = np.empty(len(me.loops) * 2, 'f'); u.data.foreach_get('uv', a); w = np.empty(len(me.polygons), 'f'); me.attributes['وزن'].data.foreach_get('value', w); tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot); u.data.foreach_set('uv', (a.reshape(-1, 2) * np.repeat(w, tot)[:, None]).ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=margin / res, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in group:                                        # المخفي يُجمع في نقطة خارج الصورة: يحجب النور ولا يأخذ مساحة
        me = o.data; u = me.uv_layers['خبز']; a = np.empty(len(me.loops) * 2, 'f'); u.data.foreach_get('uv', a); a = a.reshape(-1, 2); tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot); a[~np.repeat(keep[o.name], tot)] = -1
        u.data.foreach_set('uv', a.ravel()); me.polygons.foreach_set('hide', np.zeros(len(me.polygons), bool)); o.select_set(False)

def bake(group, name, res, spp, cfg, albedo=False):
    """الأجسام الكثيرة في صورة واحدة تُخبز جسمًا واحدًا مؤقتًا: بلندر يعيد تجهيز المشهد كله لكل جسم"""
    if len(group) <= 4: return bake_one(group, name, res, spp, cfg, albedo)
    L = []
    for o in group: q = o.copy(); q.data = o.data.copy(); L.append(q); o.hide_render = True
    j = join(L, 'مؤقت'); u = j.data.uv_layers; u.active = u['خبز']; r = bake_one([j], name, res, spp, cfg, albedo); me = j.data; bpy.data.objects.remove(j); bpy.data.meshes.remove(me)
    for o in group: o.hide_render = False
    return r
def bake_one(group, name, res, spp, cfg, albedo=False):
    S = bpy.context.scene; S.render.threads_mode = 'FIXED'; S.render.threads = 13; S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'GPU'; c.samples = spp; c.use_adaptive_sampling = False; c.use_denoising = False
    c.max_bounces = 6; c.diffuse_bounces = 4; c.glossy_bounces = 2; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 30; c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = 1
    im = bpy.data.images.new(name, res, res, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
    for o in group:
        for s in o.material_slots:
            nt = s.material.node_tree
            for n in [n for n in nt.nodes if n.name == 'هدف']: nt.nodes.remove(n)
            t = nt.nodes.new('ShaderNodeTexImage'); t.name = 'هدف'; t.image = im; nt.nodes.active = t
        o.select_set(True)
    b = S.render.bake; b.use_clear = False; b.margin = 0; b.target = 'IMAGE_TEXTURES'; b.view_from = cfg.get('view_from', 'ABOVE_SURFACE'); b.use_selected_to_active = False
    bpy.context.view_layer.objects.active = group[0]; t = time.time()
    if albedo: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, uv_layer='خبز')
    else: bpy.ops.object.bake(type='COMBINED', uv_layer='خبز')
    log(f'خُبز {"لون" if albedo else "نور"} {name} بدقة {res} و{spp} عينة في {time.time() - t:.0f} ثانية')
    for o in group: o.select_set(False)
    a = np.empty(res * res * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(res, res, 4); bpy.data.images.remove(im); return a[..., :3].copy(), a[..., 3] > .5

def spread(a, mask):
    """يملأ ما بين القطع بلون أقرب نقطة مخبوزة، فلا تظهر خطوط سوداء عند الحواف. (حافة بلندر نفسه تكتب فوق القطع المجاورة حين تُخبز أجسام كثيرة في صورة واحدة)"""
    import cv2
    bad = ~mask | ~np.isfinite(a).all(2); a = np.nan_to_num(a); _, lab = cv2.distanceTransformWithLabels(bad.astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.nonzero(~bad); at = np.zeros(lab.max() + 1, 'i8'); at[lab[ys, xs]] = np.arange(len(ys)); k = at[lab]; return a[ys[k], xs[k]]

def soften(a, mask):
    """قبل إزالة التشويش: ما بين القطع يُملأ بمتوسط ناعم مما حوله، وإلا ظن المزيل أن التشويش تفاصيل"""
    import cv2
    out = np.nan_to_num(a) * mask[..., None]; m = mask.astype('f'); fill = np.zeros_like(out); done = np.zeros(m.shape, bool); num, den = out.copy(), m.copy()
    for s in (1.5, 4, 12, 40):
        n = cv2.GaussianBlur(num, (0, 0), s); d = cv2.GaussianBlur(den, (0, 0), s); ok = (d > .02) & ~done; fill[ok] = n[ok] / d[ok][:, None]; done |= ok
    out[~mask] = fill[~mask]; return out

def denoise(a):
    """مزيل التشويش OpenImageDenoise عبر منسّق بلندر"""
    h, w, _ = a.shape; S = bpy.data.scenes.new('dn'); S.render.engine = 'CYCLES'; S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100
    im = bpy.data.images.new('dn', w, h, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(np.dstack([a, np.ones((h, w), 'f')]).astype('f').ravel()); im.update()
    p = os.path.join(HERE,'dn_in.exr'); im.filepath_raw = p; im.file_format = 'OPEN_EXR'; im.save(); im2 = bpy.data.images.load(p, check_existing=False)
    g = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); S.compositing_node_group = g
    i = g.nodes.new('CompositorNodeImage'); i.image = im2; d = g.nodes.new('CompositorNodeDenoise'); o = g.nodes.new('NodeGroupOutput'); g.links.new(i.outputs[0], d.inputs[0]); g.links.new(d.outputs[0], o.inputs[0])
    cam = bpy.data.objects.new('dn', bpy.data.cameras.new('dn')); S.collection.objects.link(cam); S.camera = cam; S.cycles.samples = 1; S.render.use_compositing = True
    S.view_settings.view_transform = 'Raw'; s = S.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_depth = '32'; S.render.filepath = os.path.join(HERE,'dn_out.exr'); bpy.ops.render.render(write_still=True, scene='dn')
    r = bpy.data.images.load(os.path.join(HERE,'dn_out.exr'), check_existing=False); q = np.empty(w * h * 4, 'f'); r.pixels.foreach_get(q); out = q.reshape(h, w, 4)[..., :3].copy()
    for x in (im, im2, r): bpy.data.images.remove(x)
    bpy.data.scenes.remove(S); bpy.data.node_groups.remove(g); return out

def sharpen(light, color):
    """النور يُخبز بنصف الدقة لأنه ناعم، وتفاصيل الخامة (العروق والنقوش) تُخبز بالدقة الكاملة ثم تُركّب عليه"""
    import cv2
    H = color.shape[0]; h = light.shape[0]; up = cv2.resize(light, (H, H), interpolation=cv2.INTER_CUBIC); low = cv2.resize(cv2.resize(color, (h, h), interpolation=cv2.INTER_AREA), (H, H), interpolation=cv2.INTER_CUBIC)
    e = .015; return np.maximum(up, 0) * np.clip((color + e) / (np.maximum(low, 0) + e), .45, 2.2)

def grade(a, g):
    """معادلة الألوان نفسها التي في fragmentShader بالموقع، فتطابق القاعةُ صورتَها"""
    l = a @ np.array([.28, .52, .2], 'f'); s = g.get('sat', .82); c = np.maximum(l[..., None] * (1 - s) + a * s, 0) * g.get('exp', 1)
    c = np.clip(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0, 1); return np.power(c, 1 / 2.2)

def encode(a):
    """مدى ضوئي واسع في صورة عادية، كصور الموقع: يفكّه dec في المتصفح"""
    a = np.maximum(a, 0); return np.power(a / (1 + a), 1 / 2.2)

def warp(group, keep, f):
    """للرمال الممتدة: صورة واحدة من فوق، دقتها أعلى قرب الزائر"""
    for o in group:
        me = o.data; V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); uv = np.stack(f(V[:, 0], V[:, 1]), 1)
        u = me.uv_layers.get('خبز') or me.uv_layers.new(name='خبز'); me.uv_layers.active = u; idx = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', idx); q = uv[idx]; tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot); q[~np.repeat(keep[o.name], tot)] = -1; u.data.foreach_set('uv', q.astype('f').ravel())

def save_webp(a, path, q=88):
    import cv2
    ok, b = cv2.imencode('.webp', (np.clip(a[::-1, :, ::-1], 0, 1) * 255 + .5).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, q]); b.tofile(path); log('حُفظت', os.path.basename(path), f'{len(b) // 1024}KB')

def finish(o, keep, xf, img, pat=None, sharp=False):
    """يحذف المخفي، ويبقي UV واحدًا وخامة غير مضاءة واحدة"""
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.flatnonzero(~keep)], context='FACES')
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for u in [u.name for u in me.uv_layers if u.name != 'خبز']: me.uv_layers.remove(me.uv_layers[u])
    if pat:                                                # إحداثيات النقش: يرسمه الموقع حيًا بدل أن يُطبع في صورة
        k = pat['uv']; co = np.empty(len(me.vertices) * 3, 'f'); me.attributes['oco'].data.foreach_get('vector', co); co = co.reshape(-1, 3); vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi); q = co[vi]; me.uv_layers.new(name='نقش').data.foreach_set('uv', np.stack([q[:, 0] * k[0] + k[1], q[:, pat['ax']] * k[2] + k[3]], 1).ravel().astype('f')); me.uv_layers.active = me.uv_layers['خبز']
    for a in [a.name for a in me.attributes if not a.is_internal and not a.is_required and a.name not in ('خبز', 'نقش')]:
        try: me.attributes.remove(me.attributes[a])
        except Exception: pass
    me.materials.clear(); me.materials.append(img); me.polygons.foreach_set('material_index', np.zeros(len(me.polygons), 'i')); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); 
    if 'خبز' in me.uv_layers: me.uv_layers['خبز'].name = 'UVMap'
    if sharp: me.set_sharp_from_angle(angle=.62)
    if xf: me.transform(xf)
    me.update(); return len(me.polygons)

def run(place, spp=None, res=None, quick=False):
    cfg = PLACES[place]; os.makedirs(OUT, exist_ok=True)
    if cfg.get('build'): cfg['build'](ROOT)
    else: bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'blender', cfg.get('file', place) + '.blend'), load_ui=False)
    S = bpy.context.scene; bpy.context.preferences.edit.use_global_undo = False
    if cfg.get('prepare'): cfg['prepare']()
    V = views(cfg); simplify(cfg); relight(cfg); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    # جمع الأجسام في مجموعات
    parts = {}; xfs = {}; used = set(); hide = set()
    lit = [(i.object.name, i.object.original.data, i.matrix_world.copy()) for i in dg.object_instances if i.is_instance and i.object.type == 'LIGHT'] if cfg.get('lights') else []
    for inst in dg.object_instances:
        ob = inst.object
        if ob.type != 'MESH' or ob.original.hide_render: continue          # المنحنيات تظهر هنا مرتين: منحنى ومجسّم. يكفي المجسّم
        par = inst.parent.original if inst.is_instance and inst.parent else None; r = cfg['group'](base(ob.original), ob.original, par, inst.matrix_world)
        if r is None: continue
        name, xf = r
        if name == 'skip': continue
        o = real(inst, dg, V, cfg.get('boost', {}))
        if o: parts.setdefault(name, []).append(o); xfs[name] = xf; hide.add((par or ob.original).name)
    for n in hide: bpy.data.objects[n].hide_render = True; bpy.data.objects[n].hide_viewport = True
    for n, d, m in lit: l = bpy.data.objects.new(n, d); l.matrix_world = m; S.collection.objects.link(l)        # أنوار الأقواس تختفي مع نسخها، فتُعاد حقيقية
    if lit: log('أنوار الأقواس', len(lit))
    if 'sector' in parts:
        for n, q in wedges(join(parts.pop('sector'), 'sector'), *cfg['ring']).items(): parts[n].append(q)
    T = {n: join(l, n) for n, l in parts.items()}; plain = [n for n in T if n in cfg.get('plain', ())]; log('المجموعات', {n: len(o.data.polygons) for n, o in T.items()}); rewire()
    if cfg.get('camera'): 
        if not S.camera: c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c); S.camera = c
        S.camera.location = cfg['camera']
    if cfg.get('ready'): cfg['ready']()
    whole = [n for n in T if n in cfg.get('whole', ())]; keep = visible([o for n, o in T.items() if n not in plain + whole], V, [T[n] for n in cfg.get('block', ()) if n in T])
    for n in whole:                                        # الرمال تبقى كلها ووجهها إلى أعلى
        bm = bmesh.new(); bm.from_mesh(T[n].data); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.z < 0]); bm.to_mesh(T[n].data); bm.free(); keep[n] = np.ones(len(T[n].data.polygons), bool)
    for n in plain: keep[n] = np.ones(len(T[n].data.polygons), bool)
    for n, f in cfg.get('force', {}).items(): keep[n] |= np.array([f(p) for p in T[n].data.polygons])      # وجوه كبيرة قد تفوت الفحص العشوائي
    for n, f in cfg.get('cut', {}).items(): keep[n] &= np.array([f(max((T[n].data.vertices[i].co for i in p.vertices), key=lambda c: c.z)) for p in T[n].data.polygons])
    info = {'place': place, 'textures': {}, 'triangles': {}}; mats = {}
    for atlas, a in cfg['atlases'].items():
        g = [T[n] for n in T if any(n == p or (p.endswith('*') and n.startswith(p[:-1])) for p in a['of'])]
        if not g: continue
        R = (res or a['res']) // (4 if quick else 1); n = 16 if quick else spp or a.get('spp', 64); margin = max(2, R // 1024 + 1)
        if a.get('uv') == 'polar': polar(g, keep)
        elif a.get('uv'): warp(g, keep, a['uv'])
        else: unwrap(g, keep, margin, R)
        color = spread(*bake(g, atlas, R, 1 if quick else 2, cfg, True)) if a.get('detail', True) else None
        if cfg.get('split'):                                   # اللون في صورة، وكل نور في صورة أصغر: يضربهما الموقع. ما لا لون منتشر له (المعدن والمضيء) يقوم على .08
            import cv2; h = a.get('light', R // 4); f = f'{place}-{atlas}-color.webp'
            if not a.get('nocolor'): save_webp(np.power(np.clip(color, 0, 1), 1 / 2.2), os.path.join(OUT, f), a.get('q', 84)); info['textures'][atlas + '-color'] = [f, R]
        for suffix, setup in cfg.get('passes', {'': None}).items():
            undo = setup() if setup else None; raw, mask = bake(g, atlas + suffix, R // 2 if color is not None else R, n, cfg); clean = spread(denoise(soften(raw, mask)), mask)
            if cfg.get('split'): b = clean.shape[0]; low = cv2.resize(color, (b, b), interpolation=cv2.INTER_AREA); clean = np.maximum(cv2.resize(np.maximum(clean, 0) / (np.maximum(low, 0) + .08), (h, h), interpolation=cv2.INTER_AREA), 0).astype('f')
            elif color is not None: clean = sharpen(clean, color)
            if undo: undo()
            f = f'{place}-{atlas}{suffix}.webp'; save_webp(encode(clean) if cfg.get('hdr') else grade(clean, cfg['grade']), os.path.join(OUT, f), a.get('q', 86)); info['textures'][atlas + suffix] = [f, R]
        m = bpy.data.materials.new(atlas); m.use_nodes = True
        for o in g: mats[o.name] = m
    for n in plain: mats[n] = bpy.data.materials.new(n)
    for n, o in T.items(): info['triangles'][n] = finish(o, keep[n], xfs[n], mats[n], cfg.get('extra', {}).get('pats', {}).get(n), bool(cfg.get('normals')))
    for o in list(bpy.data.objects):
        if o.name not in T: bpy.data.objects.remove(o)
    bpy.context.view_layer.update()
    for o in T.values(): o.select_set(True)
    glb = os.path.join(OUT, place + '.glb'); bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True, export_normals=bool(cfg.get('normals')), export_materials='EXPORT', export_image_format='NONE', export_apply=False, export_animations=False)
    if cfg.get('extra'): json.dump(cfg['extra'], open(os.path.join(OUT, place + '.json'), 'w'), separators=(',', ':'))
    info['total'] = sum(info['triangles'].values()); log(json.dumps(info, ensure_ascii=False), f'{os.path.getsize(glb) // 1024}KB')
    json.dump(info, open(os.path.join(HERE, 'out-' + place + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if not quick: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, place + '-vr.blend'), compress=True, copy=True)

def polar(group, keep):
    """للقبة: صورة واحدة كأننا ننظر إليها من تحت، بلا خطوط وصل"""
    for o in group:
        me = o.data; V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); r = np.hypot(V[:, 0], V[:, 1]); z = V[:, 2]
        prof = sorted({(round(float(a), 2), round(float(b), 2)) for a, b in zip(r, z)}, key=lambda q: (-q[1], q[0])); L = {}; d = 0; last = prof[0]     # طول المقطع من القمة إلى الحافة
        L[last] = max(.05, last[0])
        d = L[last]
        for q in prof[1:]: d += math.dist(q, last); L[q] = d; last = q
        R = np.array([L[(round(float(a), 2), round(float(b), 2))] for a, b in zip(r, z)]) / d * .497; A = np.arctan2(V[:, 1], V[:, 0]); uv = np.c_[.5 + R * np.cos(A), .5 + R * np.sin(A)]
        for u in list(me.uv_layers):
            if u.name == 'خبز': me.uv_layers.remove(u)
        u = me.uv_layers.new(name='خبز'); me.uv_layers.active = u; idx = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', idx); q = uv[idx]; tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot); q[~np.repeat(keep[o.name], tot)] = -1; u.data.foreach_set('uv', q.astype('f').ravel())

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; kv = dict(x.split('=') for x in a if '=' in x)
    for p in [x for x in a if '=' not in x]: run(p, int(kv['spp']) if 'spp' in kv else None, int(kv['res']) if 'res' in kv else None, kv.get('quick') == '1')
