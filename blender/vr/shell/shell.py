# صدفة البداية: مصراع محار مضلع (يُنسخ مقلوبًا للأعلى)، ولؤلؤة عليها ضاد ذهبية، ومرجان وحصى حولها.
# المقاس بالمتر، والمفصل عند الأصل، والفتحة نحو -ص (الزائر). blender -b --factory-startup --python shell.py -- preview|bake
import bpy, bmesh, math, random, json, os, sys
import numpy as np
from mathutils import Vector, Matrix, noise
HERE = os.path.dirname(os.path.abspath(__file__)); pi = math.pi
RIBS, NS, NT, R0, HGT, SPAN, THICK = 15, 30, 11, 1.0, .30, math.radians(74), .016

def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def point(s, k):
    """s: من المفصل (0) إلى الحافة (1). k: من -1 إلى 1 عبر المروحة. يعيد موضع سطح المصراع السفلي"""
    th = k * SPAN; rib = math.cos((k + 1) * .5 * RIBS * 2 * pi)                          # تاج الضلع = 1
    r = R0 * (1 - .10 * abs(k) ** 3.2) * (1 + .030 * rib * smooth(.75, 1, s)); q = s ** .93
    x, y = r * q * math.sin(th) * (1 + .06 * (1 - s)), -r * q * math.cos(th)
    d = HGT * (max(0, math.sin(pi * s ** .62)) ** .80) * (1 - .55 * abs(k) ** 2.6) * (.82 + .18 * (1 - s))    # انتفاخ المصراع، أعمقه قرب المفصل
    band = (.0030 * math.sin(s ** 1.35 * 58) + .0045 * max(0, math.sin(s ** 1.5 * 23 + .8)) ** 6) * smooth(.12, .4, s) + .006 * noise.noise(Vector((x * 5, y * 5, 3)))
    return Vector((x, y, -d - rib * (.004 + .024 * s ** 1.15) - band))

def valve():
    """سطحان: باطن من عرق اللؤلؤ، وظاهر خشن. uv: الباطن في النصف الأيسر والظاهر في الأيمن"""
    W = RIBS * NT; bm = bmesh.new(); uv = bm.loops.layers.uv.new('خبز'); G = {}
    for side in (0, 1):
        for i in range(NS + 1):
            for j in range(W + 1):
                s = .035 + .965 * (i / NS) ** .9; k = j / W * 2 - 1; p = point(s, k); t = THICK * (.35 + .65 * smooth(1.0, .8, s)) * (1 if side else 0)
                G[side, i, j] = bm.verts.new(p - Vector((0, 0, t)))
    def face(q, U):
        f = bm.faces.new(q); f.smooth = True
        for l, u in zip(f.loops, U): l[uv].uv = u
        return f
    U = lambda side, i, j: ((.01 + .48 * j / W) + .5 * side, .13 + .86 * i / NS)          # أسفل الصورة للمفصل
    for side in (0, 1):
        for i in range(NS):
            for j in range(W):
                c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; c = c if side == 0 else c[::-1]
                face([G[(side, *a)] for a in c], [U(side, *a) for a in c]).material_index = side
    ring = [(NS, j) for j in range(W + 1)] ; L = [(i, 0) for i in range(NS + 1)]; Rr = [(i, W) for i in range(NS, -1, -1)]; loop = L + ring[1:] + Rr[1:] + [(0, j) for j in range(W - 1, 0, -1)]
    for a, b in zip(loop, loop[1:] + loop[:1]): face([G[(0, *b)], G[(0, *a)], G[(1, *a)], G[(1, *b)]], [U(0, *b), U(0, *a), U(0, *a), U(0, *b)]).material_index = 0
    # الأذنان عند المفصل: جناح واحد متصل، ينتفخ في وسطه ويرقّ عند طرفيه
    n, m = 22, 5; H = {}
    for side in (0, 1):
        for a in range(n + 1):
            for b in range(m + 1):
                q = a / n * 2 - 1; e = 1 - abs(q) ** 2.4; x = .40 * q * (1 - .16 * (b / m)); y = .030 - (.20 * e ** .5 + .035) * b / m - .02 * abs(q); z = -.006 - (.052 * e + .008) * math.sin(pi * min(1, b / m * .72 + .06)) - .004 * math.cos(abs(q) * 16) * (b / m) - side * .011
                H[side, a, b] = bm.verts.new((x, y, z))
    for side in (0, 1):
        for a in range(n):
            for b in range(m): c = [(a, b), (a, b + 1), (a + 1, b + 1), (a + 1, b)]; c = c if side == 0 else c[::-1]; face([H[(side, *q)] for q in c], [(.02 + .46 * q[0] / n + .5 * side, .012 + .10 * q[1] / m) for q in c]).material_index = side
    rim = [(a, 0) for a in range(n)] + [(n, b) for b in range(m)] + [(a, m) for a in range(n, 0, -1)] + [(0, b) for b in range(m, 0, -1)]
    for p, q in zip(rim, rim[1:] + rim[:1]): face([H[(0, *p)], H[(0, *q)], H[(1, *q)], H[(1, *p)]], [(.75, .02)] * 4).material_index = 1
    me = bpy.data.meshes.new('SM_Shell_Valve'); bm.to_mesh(me); bm.free(); return me

def mat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); build(nt, b); return m
def ramp(nt, src, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1)
    nt.links.new(src, r.inputs[0]); return r.outputs[0]
def hexc(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5))
def mix(nt, a, b, f, mode='MIX'):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = mode
    for s, v in ((0, f), (6, a), (7, b)):
        if hasattr(v, 'links') or hasattr(v, 'is_output'): nt.links.new(v, m.inputs[s])
        else: m.inputs[s].default_value = v if s == 0 else (*v, 1)
    return m.outputs[2]
def noise_n(nt, scale, detail=4, vec=None, dist=0):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Distortion'].default_value = dist
    if vec: nt.links.new(vec, n.inputs['Vector'])
    return n.outputs[0]
def uvnode(nt, su, sv):
    u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'خبز'; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (su, sv, 1); nt.links.new(u.outputs[0], mp.inputs[0]); s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(u.outputs[0], s.inputs[0]); return mp.outputs[0], s.outputs[1]
def m_in(nt, b):                                                         # عرق اللؤلؤ: عاجي في الوسط، وردي وبنفسجي نحو الحافة
    v, s = uvnode(nt, 1, 1); g = ramp(nt, s, [(0, hexc('#d9a7a0')), (.18, hexc('#f3dccf')), (.55, hexc('#f7ecdf')), (.82, hexc('#efc9c4')), (.95, hexc('#c98fb0')), (1, hexc('#8d5f8f'))])
    v2, _ = uvnode(nt, 3, 26); w = noise_n(nt, 3.5, 5, v2, .6); c = mix(nt, g, hexc('#dfe9f2'), ramp(nt, w, [(.45, (0, 0, 0)), (.75, (.55, .55, .55))])); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .28
def m_out(nt, b):                                                        # الظاهر: أحزمة نمو مرجانية، وخطوط سنوية دقيقة، وكلس أبيض على تيجان الأضلاع
    v2, s = uvnode(nt, 26, 3); L = nt.links.new
    def op(kind, x, y, z=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = kind
        for k, v in enumerate((x, y, z)):
            if v is None: continue
            if hasattr(v, 'is_output'): L(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        return n.outputs[0]
    w = op('MULTIPLY_ADD', noise_n(nt, 3.2, 5, v2), .055, s); w = op('MULTIPLY_ADD', noise_n(nt, 3, 3), .05, w)
    g = ramp(nt, w, [(.12, hexc('#f3e3cd')), (.27, hexc('#e9a987')), (.36, hexc('#f7ead8')), (.50, hexc('#df7f66')), (.58, hexc('#f4d6bb')), (.71, hexc('#cf6a5e')), (.80, hexc('#f6e2cd')), (.93, hexc('#c9586a')), (1, hexc('#8e3c66'))])
    lines = op('MULTIPLY', op('POWER', op('ABSOLUTE', op('SINE', op('MULTIPLY', w, 62), 0), 0), 6), .55); c = mix(nt, g, hexc('#a8544a'), lines, 'MIX')
    c = mix(nt, c, hexc('#fffaf0'), ramp(nt, noise_n(nt, 42, 8), [(.53, (0, 0, 0)), (.74, (.42, .42, .42))])); c = mix(nt, c, hexc('#7b5a52'), ramp(nt, noise_n(nt, 95, 6), [(.60, (0, 0, 0)), (.74, (.55, .55, .55))])); L(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6

def pearl():
    """لؤلؤة نصف قطرها ١٧ سم، والضاد منحوتة على وجهها نحو الزائر"""
    r = .17; bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r); o = bpy.context.object; o.name = 'SM_Pearl'; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    q = json.load(open(os.path.join(HERE, 'dad.json'))); X = [p[0] for l in q for p in l]; Y = [p[1] for l in q for p in l]; cx, cy = (min(X) + max(X)) / 2, (min(Y) + max(Y)) / 2; k = .225 / max(max(X) - min(X), max(Y) - min(Y))
    cu = bpy.data.curves.new('d', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .005; cu.bevel_depth = .003; cu.bevel_resolution = 1
    for l in q:
        s = cu.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = True
        for a, (x, y) in zip(s.points, l): a.co = ((x - cx) * k, (y - cy) * k, 0, 1)
    t = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); [bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .022], cuts=1, use_grid_fill=False) and bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]) for _ in range(4)]; bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0003)
    for v in bm.verts:                                                      # يُلفّ المسطح على الكرة
        a, e, h = v.co.x / r, v.co.y / r, r + v.co.z + .0065; v.co = Vector((h * math.sin(a) * math.cos(e), -h * math.cos(a) * math.cos(e), h * math.sin(e)))
    for f in bm.faces: f.smooth = False
    bm.to_mesh(me); bm.free(); d = bpy.data.objects.new('SM_Pearl_Dad', me); me.name = 'SM_Pearl_Dad'; bpy.context.collection.objects.link(d)
    o.data.materials.append(mat('MAT_Pearl', lambda nt, b: (setattr(b.inputs['Base Color'], 'default_value', (.92, .86, .80, 1)), setattr(b.inputs['Roughness'], 'default_value', .18)))); d.data.materials.append(mat('MAT_Gold', lambda nt, b: (setattr(b.inputs['Base Color'], 'default_value', (.90, .58, .20, 1)), setattr(b.inputs['Metallic'], 'default_value', 1), setattr(b.inputs['Roughness'], 'default_value', .25))))
    return o, d

def coral(seed, color, h=.42, n=4):
    """شعبة مرجان: أغصان تتفرع، بمعدّل الجلد"""
    rnd = random.Random(seed); bm = bmesh.new(); lay = bm.verts.layers.skin.verify(); q = []
    def grow(v, d, l, r, k):
        for _ in range(2):
            d = (d + Vector((rnd.uniform(-.28, .28), rnd.uniform(-.28, .28), .10))).normalized(); w = bm.verts.new(v.co + d * l); bm.edges.new((v, w)); r *= .88; w[lay].radius = (r, r); v = w
        if k: [grow(v, (d + Vector((math.cos(a) * .75, math.sin(a) * .75, .2))).normalized(), l * .80, r * .80, k - 1) for a in (rnd.uniform(0, 6.28),) for a in (a, a + pi * rnd.uniform(.8, 1.2))]
    root = bm.verts.new((0, 0, -.02)); root[lay].radius = (.034, .034); root[lay].use_root = True; [grow(root, Vector((math.cos(a) * .55, math.sin(a) * .55, 1)).normalized(), h * .16, .026, 2) for a in np.linspace(0, 2 * pi, n, endpoint=False) + rnd.random()]
    me = bpy.data.meshes.new(f'SM_Coral_{seed}'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(me.name, me); bpy.context.collection.objects.link(o); sk = o.modifiers.new('sk', 'SKIN'); sk.use_smooth_shade = True; su = o.modifiers.new('su', 'SUBSURF'); su.levels = su.render_levels = 1; dc = o.modifiers.new('dc', 'DECIMATE'); dc.ratio = .55
    o.data.materials.append(mat(f'MAT_Coral_{seed}', lambda nt, b: (nt.links.new(ramp(nt, noise_n(nt, 26, 4), [(.35, tuple(c * .55 for c in hexc(color))), (.65, hexc(color))]), b.inputs['Base Color']), setattr(b.inputs['Roughness'], 'default_value', .7)))); return o
def stone(seed, r):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r); o = bpy.context.object; o.name = f'SM_Stone_{seed}'
    for v in o.data.vertices: v.co *= 1 + .28 * noise.noise(v.co * 2.2 / r + Vector((seed * 7, 0, 0))); v.co.z *= .62
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.materials.append(mat(f'MAT_Stone_{seed}', lambda nt, b: (nt.links.new(ramp(nt, noise_n(nt, 9, 6), [(.3, hexc('#4a4e5c')), (.7, hexc('#9a8f86'))]), b.inputs['Base Color']), setattr(b.inputs['Roughness'], 'default_value', .85)))); return o

def build():
    bpy.ops.wm.read_homefile(use_empty=True); C = {}
    me = valve(); me.materials.append(mat('MAT_Nacre', m_in)); me.materials.append(mat('MAT_Shell_Outer', m_out)); C['lower'] = lo = bpy.data.objects.new('SM_Valve_Lower', me); bpy.context.collection.objects.link(lo)
    C['upper'] = up = bpy.data.objects.new('SM_Valve_Upper', me); bpy.context.collection.objects.link(up)                    # المصراع نفسه مقلوبًا حول المفصل
    C['pearl'], C['dad'] = pearl()
    C['rest'] = [coral(3, '#e2604f'), coral(8, '#e8a23c', .34, 3), coral(14, '#b56bb0', .30, 5), stone(1, .22), stone(2, .13), stone(3, .16)]
    for o, (x, y, z, a) in zip(C['rest'], ((-1.02, .10, 0, .3), (.98, -.05, 0, 1.2), (.70, .42, 0, 2), (-.72, .38, .02, 0), (-1.28, -.35, .0, 1), (1.24, .34, .0, 2))): o.location = (x, y, z - .33); o.rotation_euler.z = a
    return C
def pose(C, ang):
    C['upper'].matrix_world = Matrix.Rotation(-ang, 4, 'X') @ Matrix.Diagonal((1, 1, -1, 1)); C['pearl'].location = C['dad'].location = (0, -.50, -.06)
def light(sun=2.2):
    W = bpy.data.worlds.new('w'); bpy.context.scene.world = W; W.use_nodes = True; bg = next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.42, .62, .85, 1); bg.inputs[1].default_value = .75
    l = bpy.data.lights.new('key', 'AREA'); l.energy = 90 * sun; l.size = 2.2; l.color = (1, .93, .82); o = bpy.data.objects.new('LGT_Key', l); o.location = (-1.1, -1.9, 2.9); o.rotation_euler = (Vector((0, -.45, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
def render(path, loc, tgt, lens=42, res=(820, 620), spp=32):
    S = bpy.context.scene; c = bpy.data.objects.get('CAM') or bpy.data.objects.new('CAM', bpy.data.cameras.new('CAM'))
    if c.name not in S.collection.objects: S.collection.objects.link(c)
    c.data.lens = lens; c.location = loc; c.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.camera = c; S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = res; S.view_settings.view_transform = 'AgX'; S.render.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; C = build()
    if a[0] == 'preview':
        light(); dg = bpy.context.evaluated_depsgraph_get(); tr = lambda o: sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).data.polygons); print('TRIS', {k: tr(v) if not isinstance(v, list) else [tr(x) for x in v] for k, v in C.items()})
        bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -.33)); bpy.context.object.data.materials.append(mat('MAT_Sand', lambda nt, b: setattr(b.inputs['Base Color'], 'default_value', (.50, .38, .25, 1))))
        for n, ang, loc, t in (('shut', math.radians(5), (.5, -2.9, .75), (0, -.4, 0)), ('open', math.radians(78), (.25, -2.6, .95), (0, -.35, .12)), ('near', math.radians(78), (0, -1.5, .22), (0, -.5, -.02))): pose(C, ang); render(os.path.join(a[1], n + '.png'), loc, t)
    if a[0] == 'bake':                                                   # لون الخامة × ظل التجاويف. اللمعة وعرق اللؤلؤ يحسبهما المتصفح
        out = a[1]; S = bpy.context.scene; S.render.engine = 'CYCLES'; light(); W = S.world; N = 2048; pose(C, 0); C['upper'].hide_render = True
        def snap(o, kind, spp, target):
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.cycles.samples = spp; S.render.bake.margin = 10; S.render.bake.target = target; S.render.bake.use_pass_direct = S.render.bake.use_pass_indirect = False; S.render.bake.use_pass_color = True; bpy.ops.object.bake(type=kind)
        lo = C['lower']; R = {}
        for kind, spp in (('DIFFUSE', 4), ('AO', 96)):
            im = bpy.data.images.new(kind, N, N, float_buffer=True); im.colorspace_settings.name = 'Non-Color' if kind == 'AO' else 'Linear Rec.709'
            for m in lo.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
            C['pearl'].hide_render = C['dad'].hide_render = True; snap(lo, kind, spp, 'IMAGE_TEXTURES'); q = np.empty(N * N * 4, 'f'); im.pixels.foreach_get(q); R[kind] = q.reshape(N, N, 4)[..., :3]
        c = np.clip(R['DIFFUSE'] * (.30 + .70 * np.clip(R['AO'], 0, 1) ** 1.25), 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
        im = bpy.data.images.new('out', N, N); im.pixels.foreach_set(np.dstack([c, np.ones((N, N), 'f')]).astype('f').ravel()); im.update(); im.file_format = 'WEBP'; im.save(filepath=os.path.join(out, 'sadafa.webp'), quality=92)
        # المرجان والحصى: لون في كل نقطة
        L = []; dg = bpy.context.evaluated_depsgraph_get()
        for o in C['rest']: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); k = bpy.data.objects.new(o.name + '_b', me); k.matrix_world = o.matrix_world; S.collection.objects.link(k); L.append(k); o.hide_render = True
        for k in L:
            z = []
            for kind, spp in (('DIFFUSE', 4), ('AO', 48)):
                at = k.data.color_attributes.new(kind, 'FLOAT_COLOR', 'POINT'); k.data.color_attributes.active_color = at; snap(k, kind, spp, 'VERTEX_COLORS'); at = k.data.color_attributes[kind]; q = np.empty(len(k.data.vertices) * 4, 'f'); at.data.foreach_get('color', q); z.append(q.reshape(-1, 4))
            for n in ('DIFFUSE', 'AO'): k.data.color_attributes.remove(k.data.color_attributes[n])
            at = k.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); z[0][:, :3] *= .35 + .65 * z[1][:, :3]; z[0][:, 3] = 1; at.data.foreach_set('color', z[0].ravel()); k.data.color_attributes.active_color = at; k.data.materials.clear()
        bpy.ops.object.select_all(action='DESELECT'); [k.select_set(True) for k in L]; bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); reef = bpy.context.object; reef.name = 'reef'; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for k, n in ((lo, 'valve'), (C['pearl'], 'pearl'), (C['dad'], 'dad')): k.location = (0, 0, 0); k.name = n; k.data.materials.clear()
        def vc(nt, b): q = nt.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'Color'; nt.links.new(q.outputs[0], b.inputs['Base Color'])      # المصدّر لا يكتب ألوان النقاط إلا إن استعملتها خامة
        reef.data.materials.append(mat('MAT_Reef', vc))
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'shell.blend'), compress=True, copy=True)
        bpy.ops.object.select_all(action='DESELECT'); [k.select_set(True) for k in (lo, C['pearl'], C['dad'], reef)]; f = os.path.join(out, 'sadafa.glb')
        bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_normals=True, export_texcoords=True, export_vertex_color='MATERIAL', export_materials='EXPORT', export_animations=False)
        print('BAKED', os.path.getsize(f) // 1024, 'KB', os.path.getsize(os.path.join(out, 'sadafa.webp')) // 1024, 'KB', {k.name: (len(k.data.vertices), sum(len(p.vertices) - 2 for p in k.data.polygons)) for k in (lo, C['pearl'], C['dad'], reef)})
