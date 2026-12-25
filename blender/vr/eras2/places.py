# إعداد السينما وعبر العصور وغرفة الشكر. bake.py يقرأ منه
import math, os, json, bpy
import numpy as np
from mathutils import Matrix
TAU = math.tau

def disc_views(R, lo=1.05, hi=2.45):
    """مواقف عشوائية داخل القاعة، ومعها صورتها في مرآة الأرض"""
    def f(r, n):
        A, M = [(0, 0, 2)], []
        for i in range(n):
            a, d = r.random() * TAU, R * math.sqrt(r.random()); z = r.uniform(lo, hi); (A if i % 3 else M).append((d * math.cos(a), d * math.sin(a), z if i % 3 else -z))
        return A, M
    return f

C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))                # محاور بلندر إلى محاور المتصفح
def web(m): q = C @ m @ C.inverted(); return [round(q[r][c], 4) for c in range(4) for r in range(4)]
def boxes(zones, up, flip=None, lo=1.0):
    """مواقف داخل مستطيلات [س٠، س١، ص٠، ص١] فوق أرض ارتفاعها up(x, y)، ومرآة عند flip"""
    def f(r, n):
        A, M = [], []
        for i in range(n):
            x0, x1, y0, y1 = zones[i % len(zones)]; x, y = r.uniform(x0, x1), r.uniform(y0, y1); z = up(x, y) + r.uniform(lo, 2.6)
            if flip is not None and i % 4 == 0: M.append((x, y, 2 * flip - z))
            else: A.append((x, y, z))
        return A, M
    return f
def asinh(c, s, far): k = math.asinh(far / s); return lambda x: np.clip(.5 + .5 * np.arcsinh((x - c) / s) / k, .001, .999)

def emission(only=None, power=1):
    """يشعل الشاشة وحدها، أو يطفئها ويترك المصابيح"""
    old = []
    for m in bpy.data.materials:
        for n in (m.node_tree.nodes if m.node_tree else []):
            if n.type != 'BSDF_PRINCIPLED': continue
            e = n.inputs['Emission Strength']
            if (m.name == 'شاشة') != (only == 'شاشة'):
                for l in list(e.links): old.append((m, l.from_socket, e, None)); m.node_tree.links.remove(l)
                old.append((m, None, e, e.default_value)); e.default_value = 0
    L = [o for o in bpy.data.objects if o.type == 'LIGHT' and not o.hide_render] if only == 'شاشة' else []
    for o in L: o.hide_render = True
    W = [n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND']; ws = [n.inputs[1].default_value for n in W]
    if only == 'شاشة':
        for n in W: n.inputs[1].default_value = 0
    def undo():
        for m, src, e, v in reversed(old):
            if v is not None: e.default_value = v
            else: m.node_tree.links.new(src, e)
        for o in L: o.hide_render = False
        for n, v in zip(W, ws): n.inputs[1].default_value = v
    return undo

def instances(rule):
    """الأجسام المكررة (نخيل وجمال ومقاعد): تُخبز واحدة من كل نوع، وتُحفظ مواضع البقية"""
    extra = {}; first = {}
    def g(n, ob, par, mw):
        k = rule(n, ob, par)
        if not k: return None
        name, pick, m = k; m = m or mw; L = extra.setdefault(name, []); key = tuple(round(v, 3) for r in m for v in r)
        if key not in first.setdefault(name, {}): first[name][key] = len(L); L.append(web(m))
        return (name, m.inverted()) if first[name][key] == pick else None
    return g, extra

def spec(K, N, room, views, atlases, grade, **kw):
    step = math.tau / N
    def group(n, ob, par, mw):
        if par is not None and par.name.startswith('قوس'):
            i = round(-par.rotation_euler.z / step) % N; return (f'bay{i}', Matrix.Rotation(i * step, 4, 'Z')) if i < K else None
        return room.get(n, ('center', None))
    return dict(group=group, ring=(K, N), views=views, atlases=atlases, grade=grade, **kw)

ERAS_NB = ('خزانة', 'رف', 'كتاب', 'مدماك قبة', 'برج', 'سطر', 'صحيفة', 'ترويسة', 'درج حروف', 'شرفة طين', 'خشبة سقف', 'مدرج منحوت', 'ضلع شباك', 'خيط ذهب', 'حد لوح')
ERAS_DEC = {}
R0, SEC = ('room', None), ('sector', None)
def A(*n, **k): return dict(of=list(n), **k)
PLACES = {
}

# ───── دور السينما الثلاث ومدخلها ─────
ROWS = [(7.3, .05), (5.7, .5), (4.05, 1.0), (2.4, 1.55), (.75, 2.1), (-1.2, 2.5)]
# نقوش كل دار: الصورة وإحداثياتها ولوناها. نقش جديد في بلندر يُضاف هنا بآخر القائمة، وإلا بدا لونًا سادة
PM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cine-patterns.json'), encoding='utf-8'))
def _kind(ob, extra, pm):
    """المعدن وحده، وكل نقش من لونين وحده، فيصنعهما الموقع حيّين"""
    m = ob.active_material; 
    if m is None: return 'rest'
    if m.name in pm: k = 'pat' + str(list(pm).index(m.name)); extra.setdefault('pats', {})[k] = pm[m.name]; return k
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
    return 'metal' if b and b.inputs['Metallic'].default_value > .5 else 'rest'
def _hall(name, nob, res=4096, dec={}):
    inst, extra = instances(lambda n, ob, par: ('seat', 14, par.matrix_world.copy()) if par is not None and par.name.startswith('مقعد') else None)
    def g(n, ob, par, mw):
        if par is not None and par.name.startswith('مقعد'): return inst(n, ob, par, mw)
        if n == 'الشاشة': return ('screen', None)
        return ('floor' if n == 'أرض' else _kind(ob, extra, PM[name]), None)
    def up(x, y): r = math.hypot(x, 22 - y); return next((z for q, z in ROWS if 22 - q - .75 <= r < 22 - q + 1.05), -.4 if r < 14 else 2.5)
    PLACES[name] = dict(group=g, extra=extra, plain=('screen',), hdr=True, split=True, normals=True, whole=('floor',), block=('floor',), nobevel=nob, decimate=dec, grade={}, views=boxes([(-8, 8, -3.2, -1), (-7, 7, -1, 8), (-7, 7, 0, 8.2), (-3, 3, 5, 8.2)], up), passes={'-lamp': lambda: emission(None), '-screen': lambda: emission('شاشة')},
        atlases={'rest': dict(of=['rest'], res=res, spp=16, light=1536), 'fx': dict(of=['pat*', 'metal'], res=4096, spp=16, light=2048, nocolor=True), 'floor': dict(of=['floor'], res=1024, spp=48, light=512, nocolor=True, uv=lambda x, y: (x / 30 + .5, (y - 5) / 30 + .5)), 'seat': dict(of=['seat'], res=2048, spp=32, light=512)})
_hall('cine-muwashah', ('تاج المقعد', 'إطار المقعد', 'نجمة الجنب', 'جنب', 'ذراع', 'إطار الرواق', 'شرفة الدار', 'شمس الركن', 'جدار الرواق', 'إطار العقد', 'زهرة'))
_hall('cine-nuniyya', ('إطار القلب', 'قلب المقعد', 'وسادة ذراع', 'ذراع', 'رجل', 'سطر الرسالة', 'خيط الرسالة', 'بتلة', 'ورق', 'ورد', 'نجم'))
_hall('cine-antarah', ('رمانة القتب', 'مسند', 'قاعدة', 'فروة', 'خصلة', 'حجر النار'))
_fx = {}
PLACES['cine-foyer'] = dict(extra=_fx, hdr=True, split=True, normals=True, whole=('floor',), block=('floor',), group=lambda n, ob, par, mw: ('floor' if n == 'أرض' else _kind(ob, _fx, PM['cine-foyer']), None), nobevel=('عارضة السقف', 'حد اللوحة', 'لوحة العرض', 'إطار الملصق', 'تذاكر'), views=boxes([(-7, 7, -5, 5.4), (-5, 5, -5, 5)], lambda x, y: 0), grade={}, passes={'-lamp': None}, atlases={'rest': dict(of=['rest'], res=4096, spp=20, light=2048), 'fx': dict(of=['pat*', 'metal'], res=4096, spp=20, light=2048, nocolor=True), 'floor': dict(of=['floor'], res=1024, spp=64, light=1024, nocolor=True, uv=lambda x, y: (x / 18 + .5, y / 18 + .5))})

# ───── عبر العصور وغرفة الشكر: المعدن والرخام والنقش والأرض منفصلة، فيصنعها الموقع حية ─────
def _metal(ob):
    m = ob.active_material; b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None
    return bool(b) and b.inputs['Metallic'].default_value > .5
_tx = {}
def _thanks(n, ob, par, mw):
    if n == 'أرض': return ('floor', None)
    if n == 'ماء البركة': return None
    if n == 'قبة': return R0
    m = ob.active_material.name if ob.active_material else ''; xf = None; pre = 'cen'
    if par is not None and par.name.startswith('قوس'):
        i = round(-par.rotation_euler.z / (TAU / 6)) % 6
        if i: return None
        pre = 'bay'
    pm = PM['hall-8-thanks']
    if m in pm: k = pre + 'pat' + str(list(pm).index(m)); _tx.setdefault('pats', {})[k] = pm[m]; return k, xf
    return pre + ('stone' if m == 'رخام' else 'metal' if _metal(ob) else 'rest'), xf
PLACES['hall-8-thanks'] = dict(group=_thanks, extra=_tx, hdr=True, split=True, normals=True, whole=('floor',), block=('floor',), views=disc_views(5.2), grade=dict(sky=.55, lamp=1.55, tint=(.85, .92, 1.1)), passes={'-lamp': None},
    atlases={'rest': A('bayrest', 'cenrest', res=2048, spp=48, light=1024), 'fx': A('baypat*', 'cenpat*', 'baymetal', 'cenmetal', 'baystone', 'censtone', res=4096, spp=48, light=2048, nocolor=True), 'room': A('room', res=2048, spp=32, light=512, uv='polar'), 'floor': A('floor', res=2048, spp=96, light=1024, nocolor=True, uv=lambda x, y: (x / 14 + .5, y / 14 + .5))})

def _eras(n, ob, par, mw):
    if n == 'أرض': return ('floor', None)
    if n in ('نهر', 'ضفة', 'ورقة', 'خيط'): return ('skip', None)
    if par is not None and par.name.startswith('قوس'): i = round(-par.rotation_euler.z / (TAU / 8)) % 8; return (f'bay{i}' + ('m' if _metal(ob) else ''), Matrix.Rotation(i * TAU / 8, 4, 'Z'))
    if n in ('قبة', 'حلقة القبة'): return R0
    return ('centerm' if _metal(ob) or (ob.active_material and ob.active_material.name == 'لحاء ذهبي') else 'center', None)
PLACES['hall-5-eras'] = dict(group=_eras, normals=True, whole=('floor',), block=('floor',), views=disc_views(8.3), lights=True, nobevel=ERAS_NB, decimate=ERAS_DEC, boost={'سماء المشهد': .35, 'سقف المشهد': .2, 'جدار': .8, 'لوح جانبي': .4, 'اسم العصر': 1.3, 'برج': 3, 'برج مدبب': 2, 'نافذة': 1.5, 'إطار الباب': 1.4}, grade=dict(sky=1.0, lamp=1.0, tint=(.85, .92, 1.1), exp=1.25, sat=1.0),
    atlases={'baysa': A('bay0', 'bay1', 'bay2', 'bay3', 'bay0m', 'bay1m', 'bay2m', 'bay3m', res=4096, spp=32), 'baysb': A('bay4', 'bay5', 'bay6', 'bay7', 'bay4m', 'bay5m', 'bay6m', 'bay7m', res=4096, spp=32), 'room': A('room', res=2048, spp=32, uv='polar'), 'center': A('center', 'centerm', res=2048, spp=64), 'floor': A('floor', res=2048, spp=64, light=1024, nocolor=True, split=True, hdr=True, uv=lambda x, y: (x / 22 + .5, y / 22 + .5))})
