# عبر العصور: يوم في عمر اللغة. ثمانية أبواب، وراء كل باب مشهد مجسم من عصره، وسماؤه تتقدم من الفجر إلى الليل. وفي الوسط شجرة أوراقها حروف.
# البناء خطوات (step) تُشغّل واحدة بعد واحدة في نافذة بلندر المفتوحة، أو كلها معًا (build) عند الخبز.
import bpy, os, math, random, json
import numpy as np
from mathutils import Matrix, Vector
pi = math.pi; R = 10.0; N = 8; OW = 1.8                              # نصف قطر القاعة، وعدد العصور، ونصف عرض الباب
SKY = [('#2a1d4a', '#8a4a78', '#f0a070'), ('#5b6fb8', '#f3b48a', '#ffe0a8'), ('#5fa0dc', '#a9d2f0', '#fbeccb'), ('#2f86d8', '#8cc8f2', '#f6f0d8'), ('#3f78c4', '#9fc0e0', '#ffd9a0'), ('#4a2c5e', '#d8583a', '#ffb347'), ('#1d2450', '#5a4a86', '#e09a6a'), ('#050a24', '#101c52', '#2b4aa8')]
class E: pass
def begin(ROOT_, g=None):
    T = os.path.join(ROOT_, 'tools'); e = E(); e.root = ROOT_
    if g is None: g = {'bpy': bpy, 'ROOT': os.path.join(T, 'blender-live'), '__name__': 'kit'}
    exec(open(os.path.join(T, 'work', 'mus', 'kit.py'), encoding='utf-8').read(), g); exec(f'start({N},{N},{R})', g); src = open(os.path.join(T, 'work', 'mus', 'h3.py'), encoding='utf-8').read(); exec(src[src.index('def lob('):src.index('def cyp(')], g)
    e.g = g; e.h = g['BW'] / 2; e.S = bpy.context.scene; e.J = json.load(open(os.path.join(T, 'work', 'names.json'))); rough, picmat, mat = g['rough'], g['picmat'], g['mat']; e.rnd = random.Random(21)
    e.gold = mat('ذهب', '#d79a3c', .26, 1); e.brass = mat('نحاس', '#a9793a', .33, 1); e.lampg = mat('ضوء', '#ffd9a0', .4, 0, '#ffb060', 14); e.glow = mat('حروف مضيئة', '#ffe2ae', .4, 0, '#ffb65c', 3.2); e.title = mat('عنوان', '#f2c67a', .3, .6, '#ffb65c', 1.1)
    e.wall = rough('جدار ليلي', '#2a3a80', '#1b2658', .8, .01, 0, .6); e.trim = rough('رخام كحلي', '#33448a', '#222f66', 1.2, .006, 0, .35); e.gir = picmat('نقش ليلي', 'mus-girih.png', (1 / 1.6, 0, 1 / 1.6, 0), '#1c2960', '#3c52a4', .4, 0, .012, 2); e.back = mat('لوح', '#0b1130', .5)
    e.moon = mat('قرص القمر', '#fff3d8', .6, 0, '#ffedc8', 5); e.moond = mat('ظل القمر', '#2a3566', .9, 0, '#33407c', .4); e.river = mat('نهر النور', '#9fc4ff', .3, 0, '#7fb0ff', 2.6); e.riverg = mat('نهر ذهبي', '#ffdc9a', .3, 0, '#ffb65c', 2.6)
    e.sand = rough('رمل المشهد', '#d0a06a', '#b07f4c', 1.6, .03, 0, .95); e.stone = rough('حجر المشهد', '#d8b98a', '#b08d5c', 1.3, .02, 0, .85); e.white = rough('رخام أبيض', '#efe6d6', '#cfc2aa', .8, .004, 0, .3); e.wood = rough('خشب', '#6a4022', '#432610', 1.4, .015, 0, .55, (1, 1, 7)); e.leafm = mat('ورق أخضر', '#3f6b34', .8); e.water = mat('ماء', '#1b5a78', .06); e.paper = mat('ورق', '#efe3c4', .9)
    return e
def sky(e, n, c):
    m = bpy.data.materials.get(n) or e.g['mat'](n, '#000000', 1); nt, b, Nn, L = e.g['nodes'](m); tc = Nn('NewGeometry'); s = Nn('SeparateXYZ'); L(tc.outputs['Position'], s.inputs[0]); mr = Nn('MapRange'); mr.inputs[1].default_value = .2; mr.inputs[2].default_value = 5.6; L(s.outputs[2], mr.inputs[0]); r = Nn('ValToRGB'); L(mr.outputs[0], r.inputs[0]); el = r.color_ramp.elements; el[0].color = (*e.g['rgb'](c[2]), 1); el[1].color = (*e.g['rgb'](c[0]), 1); k = el.new(.42); k.color = (*e.g['rgb'](c[1]), 1); L(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0; return m
def mv(o, x=0, y=0, z=0): o.location.x += x; o.location.y += y; o.location.z += z; return o

# ───── الباب: إطار ذهبي ضخم بشكل عقد عصره، وعلى جانبيه لوحان: النص يمينًا والصور يسارًا ─────
def hole(e, v):
    w = 2 * OW; arch, lob = e.g['arch'], e.g['lob']
    if v == 0: return [(OW, 0), (OW + .12, 1.4), (OW, 3.0), (OW - .5, 3.95), (.5, 4.42), (-.45, 4.35), (-OW + .4, 3.8), (-OW - .02, 2.8), (-OW - .1, 1.2), (-OW, 0)]
    if v == 1: return [(OW, 0), (OW, 3.9), (OW - .25, 4.1), (-OW + .25, 4.1), (-OW, 3.9), (-OW, 0)]
    if v == 2: r = OW - .07; a = -.36; return [(OW - .3, 0), (OW - .3, 2.0)] + [(r * math.cos(t), 2.62 + r * math.sin(t)) for t in np.linspace(a, pi - a, 34)] + [(-OW + .3, 2.0), (-OW + .3, 0)]
    if v == 4: return [(OW - .12, 0)] + [(x * .93, 2.6 + (z - 2.6) * .76) for x, z in lob(0, w, 2.6, 11, .82)] + [(-OW + .12, 0)]
    if v == 6: return [(OW, 0), (OW, 2.65)] + [(OW * math.cos(t), 2.65 + OW * math.sin(t)) for t in np.linspace(.06, pi - .06, 26)] + [(-OW, 2.65), (-OW, 0)]
    if v == 7: return [(OW, 0), (OW, 3.2), (.6, 4.5), (-OW, 3.7), (-OW, 0)]
    return arch(0, w, 2.55 if v == 3 else 2.75, 4.45, 24)
def step_bay(e, v):
    g, h = e.g, e.h; box, flat, poly, lathe, wall, lampL, spotL = (g[k] for k in ('box', 'flat', 'poly', 'lathe', 'wall', 'lampL', 'spotL')); c = g['bay']((N - v) % N); H = hole(e, v)
    wall('جدار', [(-h, 0), (h, 0), (h, 8.4), (-h, 8.4)], [H], e.wall, c, .7, R, .02)
    def out(P, k): cx, cz = 0, 2.0; r = []; n = len(P); return [(x + (k if x > 0 else -k) * (1 if z < 2.5 else abs(math.cos(math.atan2(z - 2.5, abs(x) + 1e-3)))), z + (0 if z < 2.5 else k * math.sin(math.atan2(z - 2.5, abs(x) + 1e-3)))) for x, z in P]
    if v in (2, 4):                                                  # الحدوي والمفصص إطارهما الخارجي عقد أملس
        cz, rz = (2.62, OW - .02) if v == 2 else (2.6, OW + .1); S4 = [(OW, 0), (OW, cz)] + [(OW * math.cos(t), cz + rz * math.sin(t)) for t in np.linspace(.06, pi - .06, 30)] + [(-OW, cz), (-OW, 0)]; mv(flat('حشوة العقد', [S4, H[::-1]], e.white, c, depth=.22, bevel=.0), 0, R - .06); H = S4
    for a, b, m, dy, dep in ((0, .1, e.gold, -.14, .34), (.1, .3, e.trim, -.08, .24), (.3, .36, e.gold, -.12, .28)): mv(flat('إطار الباب', [out(H, b), (H if a == 0 else out(H, a))[::-1]], m, c, depth=dep, bevel=.015), 0, R + dy)
    for s in (-1, 1):                                                # لوحان جانبيان غائران
        x = s * 3.02; box('لوح جانبي', x, R - .03, .72, 1.66, .05, 2.86, e.back, c, 0, .01)
        for zz in (.66, 3.56): box('حد لوح', x, R - .06, zz, 1.8, .1, .07, e.gold, c, 0, .012)
        for q in (-1, 1): box('حد لوح', x + q * .865, R - .06, .66, .07, .1, 2.97, e.gold, c, 0, .012)
        spotL((x, R - 1.7, 5.2), (x, R, 2.2), 260, 74, cl=(1, .8, .56), c=c); poly('نقش', s * 2.2 if s > 0 else -h, h if s > 0 else -2.2, 3.95, 5.0, R - .03, e.gir, c)
        lathe('عمود ركن', [(.3, 0), (.3, .22), (.2, .34), (.19, 5.0), (.24, 5.1), (.34, 5.5), (.36, 5.62)], e.trim, c, 18, (s * h, R - .12, 0), True, .08, 16); lathe('طوق', [(.205, 1.2), (.225, 1.23), (.205, 1.26)], e.gold, c, 18, (s * h, R - .12, 0)); lathe('طوق', [(.205, 4.4), (.225, 4.43), (.205, 4.46)], e.gold, c, 18, (s * h, R - .12, 0))
    box('إفريز', 0, R - .16, 5.62, 2 * h, .56, .16, e.trim, c, 0, .03); box('خيط ذهب', 0, R - .43, 5.67, 2 * h, .03, .05, e.gold, c, 0, .006)
    # الاسم بحروف ذهبية مجسمة، وفوقه قمر العصر
    zmin = 5.0; o = flat('اسم العصر', [l[::2] if len(l) > 30 else l for l in e.J['names'][v]], e.title, c, depth=.1, bevel=.012, res=1); mv(o, 0, R - .3, 5.86); spotL((0, R - 2.0, 5.2), (0, R - .2, 6.2), 90, 80, c=c)
    k = (v + 1) / N; r = .46; zc = 7.3; ring = lambda q: [(q * math.cos(t), q * math.sin(t)) for t in np.linspace(0, 2 * pi, 44, endpoint=False)]; q = 1 - 2 * k; lune = [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(-pi / 2, pi / 2, 25)] + [(q * r * math.cos(t), r * math.sin(t)) for t in np.linspace(pi / 2, -pi / 2, 25)][1:-1]
    for nm, l, m, d, y in (('ظل القمر', [ring(r)], e.moond, .05, -.2), ('قرص القمر', [lune] if k < 1 else [ring(r)], e.moon, .06, -.24), ('طوق القمر', [ring(r * 1.2), ring(r * 1.09)[::-1]], e.gold, .07, -.22)): mv(flat(nm, l, m, c, depth=d, bevel=.0 if nm != 'طوق القمر' else .01), 0, R + y, zc)
    lampL(0, R - .9, 7.3, 16, (1, .86, .62), r=.3, c=c); lampL(0, R - 1.6, 1.0, 26, (1, .8, .58), r=.5, c=c)
    # صندوق المشهد: أرض وسماء منحنية
    n = 24; D_ = 4.6; P = [(3.3 * math.sin(a), R + .7 + D_ * math.cos(a) ** .7 if math.cos(a) > 0 else R + .7) for a in np.linspace(-pi / 2, pi / 2, n + 1)]; V = [(x, y, z) for x, y in P for z in (-.05, 5.9)]
    g['mesh']('سماء المشهد', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], sky(e, f'سماء {v}', SKY[v]), c, True); g['mesh']('سقف المشهد', [(x, y, 5.9) for x, y in P], [tuple(range(n + 1))], sky(e, f'سماء {v}', SKY[v]), c)
    SCENES[v](e, c); return e
def ground(e, c, m, f=None, z=.03):
    n = 26; V = [(-3.3 + 6.6 * i / n, R + .06 + 5.2 * j / 14, (0 if f else z) + (f(-3.3 + 6.6 * i / n, 5.2 * j / 14) if f else 0)) for j in range(15) for i in range(n + 1)]; return e.g['mesh']('أرض المشهد', V, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(14) for i in range(n)], m, c, True)
def crag(e, c, x, y, w, d, hh, m, seed):
    """كتلة صخر بطبقات ونتوءات بدل الصندوق الأملس"""
    rn = random.Random(seed); n = 15; K = 9; V = []; j0 = [rn.uniform(.8, 1.08) for _ in range(n)]
    for k in range(K + 1):
        t = k / K; s = (1 - .3 * t ** 1.6) * (1 + .05 * (-1) ** k)
        for i in range(n): a = 2 * pi * i / n; q = s * j0[i] * rn.uniform(.93, 1.05) / max(abs(math.cos(a)), abs(math.sin(a)), .78) ** .8; V.append((x + w / 2 * q * math.cos(a), y + d / 2 * q * math.sin(a), hh * t * (1 + .07 * math.sin(i * 1.9 + seed) * (t > .85))))
    F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(K) for i in range(n)] + [tuple(K * n + i for i in range(n))]; return e.g['mesh']('جبل', V, F, m, c)
def palm(e, c, x, y, z, hh, s=1, seed=1):
    rn = random.Random(seed); g = e.g; g['lathe']('جذع', [((.09 - .035 * i / 12) * s * (1.12 if i % 2 else .95), hh * i / 12) for i in range(13)], e.wood, c, 8, (x, y, z)); V = []; F = []
    for f in range(13):
        a = f * 2.399; d = Vector((math.cos(a), math.sin(a), 0)); sd = Vector((-math.sin(a), math.cos(a), 0)); up = .9 - 1.2 * f / 13; p = Vector((x, y, z + hh)); b = len(V)
        for i in range(8): t = i / 7; w = .13 * s * math.sin(pi * min(1, t * .9 + .1)); V += [tuple(p - sd * w + Vector((0, 0, -.05 * s))), tuple(p), tuple(p + sd * w + Vector((0, 0, -.05 * s)))]; p = p + (d * math.cos(up) + Vector((0, 0, math.sin(up)))) * .15 * s; up -= .27
        F += [(b + 3 * i + j, b + 3 * i + 3 + j, b + 3 * i + 4 + j, b + 3 * i + 1 + j) for i in range(7) for j in (0, 1)]
    g['mesh']('سعف', V, F, e.leafm, c, True)
def lampio(e, c, x, y, z, en, s=.8): g = e.g; g['lathe']('فانوس', [(.001, 0), (.1 * s, .01), (.11 * s, .05 * s), (.08 * s, .07 * s)], e.brass, c, 8, (x, y, z)); g['lathe']('زجاج', [(.08 * s, .07 * s), (.11 * s, .2 * s), (.08 * s, .33 * s)], e.lampg, c, 8, (x, y, z)); g['lathe']('غطاء', [(.115 * s, .33 * s), (.05 * s, .45 * s), (.001, .52 * s)], e.brass, c, 8, (x, y, z)); g['lampL'](x, y - .15, z + .25 * s, en, r=.08, c=c)
def sunL(e, c, x, y, z, tx, ty, tz, en, cl): e.g['areaL']((x, y, z), (tx, ty, tz), en * 1.2, 1.6, 1.6, cl, c, 'نور المشهد')
def camel(e, c, x, y, z, s, rot, rider=True):
    D = bpy.data
    if not hasattr(e, 'cam'):
        with D.libraries.load(os.path.join(e.root, 'blender', 'building.blend')) as (a, t): t.objects = [o for o in a.objects if o.startswith('قافلة')][:5]
        e.cam = {}
        for o in t.objects: e.cam.setdefault('rider' in o.data.name, o.data)
    me = e.cam.get(rider) or next(iter(e.cam.values())); o = D.objects.new('جمل', me); o.location = (x, y, z); o.scale = [s] * 3; o.rotation_euler.z = rot; e.g['put'](o, c); m = o.modifiers.new('خف', 'DECIMATE'); m.ratio = .16; return o

def s_jahili(e, c):                                                  # فجر الصحراء: واجهة منحوتة في الجبل، ونار، وقافلة
    g = e.g; box = g['box']; f = lambda x, y: .02 + min(1, max(0, y - .7) / 1.2) * max(0, .12 + .14 * math.sin(x * 1.3 + y) + .08 * math.sin(y * 2.1) + .05 * y); ground(e, c, e.sand, f); rk = g['rough']('صخر الجبل', '#b8734a', '#7f4a2c', 1.1, .06, .1); rn = e.rnd
    y0 = R + 4.0; crag(e, c, 1.1, y0 + .62, 2.9, 1.2, 4.0, rk, 3); crag(e, c, -.75, y0 + .75, 1.7, .9, 2.2, rk, 5); crag(e, c, 2.6, y0 + .1, 1.3, 1.3, 2.9, rk, 8); crag(e, c, -2.4, y0 + .5, 1.6, .7, 1.4, rk, 11)
    fc = g['rough']('واجهة منحوتة', '#d8965e', '#b06f42', 1.2, .02, 0); box('واجهة', 1.05, y0 - .12, .1, 1.7, .16, 2.7, fc, c, 0, .02); box('باب منحوت', 1.05, y0 - .2, .1, .5, .1, 1.05, e.back, c, 0, .01)
    for s in (-1, 1): box('عمود منحوت', 1.05 + s * .62, y0 - .24, .1, .2, .14, 1.75, fc, c, 0, .02); box('عمود باب', 1.05 + s * .32, y0 - .25, .1, .1, .1, 1.15, fc, c, 0, .01); [box('مدرج منحوت', 1.05 + s * (.72 - .14 * i), y0 - .22, 2.25 + .13 * i, .15, .14, .14, fc, c, 0, .01) for i in range(5)]
    box('إفريز منحوت', 1.05, y0 - .27, 1.85, 1.62, .18, .12, fc, c, 0, .02); box('إفريز منحوت', 1.05, y0 - .27, 2.12, 1.7, .18, .1, fc, c, 0, .02)
    for i in range(9): a = i * 2 * pi / 9; g['lathe']('حجر نار', [(.001, 0), (.09, .02), (.07, .12), (.001, .14)], rk, c, 6, (-.75 + .3 * math.cos(a), R + 1.5 + .3 * math.sin(a), f(-.75, 1.4)))
    fl = g['mat']('لهب', '#000000', 1, 0, '#ff8a26', 6)
    for i, (dx, hh) in enumerate(((0, .62), (.1, .42), (-.1, .46), (.02, .34))): g['lathe']('لهب', [(.001, 0), (.09, .08), (.07, hh * .5), (.025, hh * .8), (.001, hh)], fl, c, 8, (-.75 + dx, R + 1.5 + dx * .6, f(-.75, 1.4) + .04))
    g['lampL'](-.75, R + 1.35, .75, 70, (1, .5, .18), .2, c); camel(e, c, -1.7, R + 3.3, f(-1.7, 3.2) - .02, .62, .2); camel(e, c, -.55, R + 4.2, f(-.5, 4.1) - .02, .55, .25, False); palm(e, c, -2.4, R + 2.3, 0, 2.7, 1.2, 3); palm(e, c, 2.35, R + 1.9, 0, 1.9, 1.0, 8); sunL(e, c, -2.6, R + 1.0, 4.6, .6, R + 4, 1.2, 160, (1, .62, .42))
def s_islam(e, c):                                                   # شروق على بيوت طين ونخل، ومصحف على رحل
    g = e.g; box = g['box']; ground(e, c, e.sand, lambda x, y: .035 + .03 * math.sin(3 * x + 2 * y)); mud = g['rough']('طين المشهد', '#c99a68', '#a3764a', 1.8, .03, 0, .95)
    for x, y, w, d, hh in ((-1.9, 3.4, 1.5, 1.2, 2.0), (-.7, 4.2, 1.3, 1.0, 1.5), (1.9, 3.7, 1.6, 1.2, 2.3), (.6, 4.7, 1.2, .8, 1.9)):
        box('بيت طين', x, R + y, 0, w, d, hh, mud, c, 0, .05); [box('شرفة طين', x - w / 2 + .12 + i * (w - .24) / 3, R + y - d / 2 + .06, hh, .16, .12, .16, mud, c, 0, .03) for i in range(4)]; box('باب خشب', x + .1, R + y - d / 2 - .01, 0, .4, .05, .95, e.wood, c, 0, .01); [box('خشبة سقف', x - w / 2 + .2 + i * (w - .4) / 4, R + y - d / 2 - .1, hh - .22, .06, .24, .06, e.wood, c, 0, .01) for i in range(5)]
    for x, y, hh, k in ((-2.6, 2.2, 3.2, 2), (2.55, 2.4, 2.8, 5), (.05, 3.6, 3.4, 9), (1.1, 3.1, 2.4, 11)): palm(e, c, x, R + y, 0, hh, 1.25, k)
    for s in (-1, 1): o = box('رحل', s * .21, R + 1.35, .2, .035, .46, .8, e.wood, c, 0, .01); o.rotation_euler.y = -s * .6
    box('قاعدة رحل', 0, R + 1.35, 0, 1.0, .8, .22, mud, c, 0, .04)
    V = []; k = 10
    for s in (-1, 1):
        for i in range(k + 1): t = i / k; V += [(s * t * .42, R + 1.12, .9 + .1 * math.sin(pi * min(1, t * 1.1)) + .1 * t), (s * t * .42, R + 1.58, 1.0 + .1 * math.sin(pi * min(1, t * 1.1)) + .1 * t)]
    g['mesh']('مصحف مفتوح', V, [(b + 2 * i, b + 2 * i + 2, b + 2 * i + 3, b + 2 * i + 1) for b in (0, 2 * (k + 1)) for i in range(k)], g['mat']('صفحات مضيئة', '#fff4d6', .8, 0, '#ffe3a6', 1.3), c, True); g['lampL'](0, R + 1.3, 1.5, 22, (1, .85, .6), .15, c); sunL(e, c, 1.8, R + 1.0, 4.8, -.6, R + 4, .8, 260, (1, .8, .55))
def s_umayyad(e, c):                                                 # صباح القدس: قبة الصخرة
    g = e.g; box, lathe = g['box'], g['lathe']; ground(e, c, e.stone); tile = g['picmat']('قاشاني', 'mus-girih.png', (1 / .5, 0, 1 / .5, 0), '#1560a0', '#e8d9a6', .3, 0, .004, 2); y0 = R + 3.7
    for i in range(3): lathe('درج الصخرة', [(2.1 - .16 * i, 0), (2.1 - .16 * i, .12), (1.62 - .16 * i, .12)], e.white, c, 8, (0, y0, .12 * i), False)
    for r, z0, z1, m, n in ((1.5, .36, 1.0, e.white, 8), (1.5, 1.0, 1.85, tile, 8), (1.56, 1.85, 1.95, e.gold, 8), (.88, 1.9, 2.5, tile, 24), (.93, 2.5, 2.58, e.gold, 24)): lathe('جدار الصخرة', [(r, z0), (r, z1), (.001, z1)], m, c, n, (0, y0, 0), n > 8)
    lathe('قبة الصخرة', [(.9 * math.cos(t) * (1 + .06 * math.sin(2 * t)), 2.58 + 1.12 * math.sin(t)) for t in np.linspace(0, pi / 2, 18)] , e.gold, c, 36, (0, y0, 0)); lathe('هلال القبة', [(.001, 3.68), (.03, 3.7), (.012, 3.8), (.03, 3.86), (.001, 4.0)], e.gold, c, 8, (0, y0, 0))
    for i in range(8):
        a = i * pi / 4 + pi / 8; nx, ny = math.cos(a), math.sin(a)
        if ny < .2: 
            for d in (-.32, 0, .32): o = box('نافذة', 1.395 * nx - d * ny, y0 + 1.395 * ny + d * nx, 1.12, .18, .05, .56, e.back, c, a + pi / 2, .02)
            box('باب الصخرة', 1.4 * nx, y0 + 1.4 * ny, .36, .36, .06, .6, e.wood, c, a + pi / 2, .02)
    for x, y, hh in ((-2.3, 2.3, 2.3), (2.35, 2.4, 2.6), (-2.7, 3.6, 1.9), (2.7, 3.7, 2.0)): lathe('سرو', [(.04, 0), (.05, .25), (.26, .5), (.22, hh * .55), (.001, hh)], e.leafm, c, 10, (x, R + y, 0))
    for s in (-1, 1): [lathe('عمود رواق', [(.09, 0), (.09, .08), (.06, .14), (.055, 1.4), (.1, 1.55)], e.white, c, 10, (s * (1.1 + .42 * i), R + 1.45, 0)) for i in range(3)]; box('عتبة رواق', s * 1.52, R + 1.45, 1.55, 1.15, .22, .14, e.white, c, 0, .02)
    sunL(e, c, -2.4, R + .9, 5.0, .4, y0, 1.6, 420, (1, .95, .84))
def s_abbasid(e, c):                                                 # ظهر بغداد: بيت الحكمة
    g = e.g; box, lathe, flat = g['box'], g['lathe'], g['flat']; rn = random.Random(5); ground(e, c, g['picmat']('أرض بغداد', 'mus-girih.png', (1 / 1.2, 0, 1 / 1.2, 0), '#c49a5e', '#1c6a72', .3, 0, 0, 1)); lea = [g['mat']('جلد%d' % i, q, .55) for i, q in enumerate(('#7a2f1e', '#8a6530', '#2f5a48', '#24406e', '#a07a48', '#5a2028'))]
    for s in (-1, 1):                                                # خزائن كتب تتراجع نحو العمق
        for j in range(3):
            y = R + 1.5 + j * 1.15; x = s * (2.35 - j * .22); box('خزانة', x + s * .2, y, 0, .5, 1.05, 3.6, e.wood, c, 0, .02)
            for k in range(6):
                z = .14 + k * .57; q = -.46; box('رف', x - s * .06, y, z - .04, .2, 1.0, .04, e.wood, c, 0, .005)
                while q < .42: w = rn.uniform(.05, .1); hh = rn.uniform(.3, .46); box('كتاب', x - s * .07, y + q + w / 2, z, .16, w, hh, rn.choice(lea), c, 0, 0); q += w + (.12 if rn.random() < .12 else .006)
    y = R + 4.75; w_ = e.g['arch'](0, 1.7, 1.9, 3.0, 14, .5); br = g['rough']('آجر المشهد', '#c08048', '#955c30', 2.6, .02, 0, .85, (1, 1, 5)); o = flat('جدار بغداد', [[(-2.4, 0), (2.4, 0), (2.4, 4.3), (-2.4, 4.3)], w_[::-1]], br, c, depth=.2, bevel=.01); mv(o, 0, y); o = flat('إطار بغداد', [e.g['arch'](0, 1.7, 1.9, 3.0, 14, .5, .14), w_[::-1]], e.gold, c, depth=.1, bevel=.01); mv(o, 0, y - .1)
    for x, s in ((-.5, .62), (.12, .95), (.66, .55)): lathe('قبة بغداد', [(.34 * s, .0), (.34 * s, .75 + .5 * s), (.38 * s, .77 + .5 * s), (.38 * s, .82 + .5 * s)] + [(.4 * s * math.cos(t) * (1 + .12 * math.sin(2 * t)) + .001, .86 + .5 * s + .56 * s * math.sin(t)) for t in np.linspace(0, pi / 2, 12)], g['mat']('فيروز', '#2a9aa0', .3), c, 20, (x, y + .42, 0)); lathe('هلال قبة', [(.001, .82 + 1.04 * s), (.02, .86 + 1.04 * s), (.001, 1.02 + 1.04 * s)], e.gold, c, 6, (x, y + .42, 0))
    box('طاولة', 0, R + 1.75, .62, 1.7, .72, .07, e.wood, c, 0, .02); [box('رجل طاولة', q * .74, R + 1.75 + t * .27, 0, .08, .08, .62, e.wood, c, 0, .01) for q in (-1, 1) for t in (-1, 1)]
    for s in (-1, 1): o = box('كتاب مفتوح', s * .17 - .3, R + 1.6, .71, .34, .44, .03, e.paper, c, 0, .008); o.rotation_euler.y = -s * .12
    q = lathe('أسطرلاب', [(.001, -.012), (.17, -.012), (.185, 0), (.17, .012), (.001, .012)], e.gold, c, 32, (.45, R + 1.85, .9)); q.rotation_euler = (pi / 2 - .25, 0, .2); lathe('محبرة', [(.001, 0), (.06, 0), (.07, .05), (.03, .09), (.03, .12)], e.brass, c, 12, (.1, R + 1.7, .69)); lampio(e, c, -.68, R + 1.85, .69, 16, .7); lampio(e, c, 0, R + 2.6, 3.2, 60, 1.3); sunL(e, c, 0, R + 5.2, 4.6, 0, R + 1.6, .6, 260, (1, .93, .78)); g['lampL'](0, R + 1.0, 2.6, 40, (1, .85, .62), .4, c)
def s_andalus(e, c):                                                 # عصر الأندلس: فناء وبركة ونافورة
    g = e.g; box, lathe, flat = g['box'], g['lathe'], g['flat']; ground(e, c, e.white); lace = g['picmat']('جص الحمراء', 'mus-lace.png', (1 / .8, 0, 1 / .8, 0), '#a84a2c', '#f6e8cc', .7, 0, .03, 1); y = R + 4.1
    for i in (-1, 0, 1):                                             # رواق من ثلاثة عقود
        L_ = [(x, 1.75 + (z - 1.75) * .8) for x, z in e.g['lob'](0, 1.42, 1.75, 7, .82)]; o = flat('عقد الفناء', [[(.88, 1.75), (.88, 3.6), (-.88, 3.6), (-.88, 1.75)] + L_[::-1]], lace, c, depth=.16, bevel=.0); mv(o, i * 1.76, y)
    for i in range(4): [lathe('عمود الفناء', [(.09, 0), (.09, .07), (.05, .13), (.045, 1.45), (.08, 1.62), (.1, 1.76)], e.white, c, 12, (-2.64 + i * 1.76 + d, y, 0)) for d in (-.08, .08)]
    tl = g['picmat']('قرميد', 'mus-lace.png', (1 / .3, 0, 1 / .3, 0), '#9a4a2a', '#c06a3c', .8, 0, .02, 1); o = box('سقف قرميد', 0, y - .1, 3.6, 5.6, .7, .14, tl, c, 0, .03); o.rotation_euler.x = .22; og = g['rough']('جدار مغرة', '#d9925c', '#b8703e', 1.2, .01); box('جدار الفناء', 0, y + .5, 0, 4.4, .1, 3.7, og, c, 0, .01); [(lambda o: None)(box('جناح جدار', s * 2.5, R + 3.95, 0, 1.55, .1, 2.9, og, c, -s * 1.05, .01)) for s in (-1, 1)]; [box('جناح جدار', s * 2.9, R + 2.0, 0, .1, 2.7, 2.9, og, c, 0, .01) for s in (-1, 1)]
    box('حافة بركة', 0, R + 2.0, 0, 1.15, 2.7, .09, e.white, c, 0, .02); box('ماء بركة', 0, R + 2.0, .06, .95, 2.5, .045, e.water, c, 0, 0)
    lathe('نافورة', [(.001, 0), (.2, 0), (.2, .1), (.07, .2), (.06, .62), (.46, .82), (.5, .9), (.42, .88), (.001, .82)], e.white, c, 24, (0, R + 2.7, .08)); lathe('ماء نافورة', [(.001, .955), (.43, .955)], e.water, c, 24, (0, R + 2.7, 0)); wj = g['mat']('ماء متدفق', '#dff2ff', .2, 0, '#bfe2ff', .7); lathe('نافر', [(.012, .95), (.02, 1.35), (.001, 1.5)], wj, c, 8, (0, R + 2.7, 0))
    for s in (-1, 1):
        for yy in (1.35, 2.7): 
            lathe('أصيص', [(.001, 0), (.15, 0), (.2, .28), (.22, .3), (.17, .3), (.001, .26)], g['mat']('فخار', '#b5623a', .8), c, 14, (s * 1.35, R + yy, 0)); lathe('جذع شجرة', [(.03, .25), (.025, .8)], e.wood, c, 6, (s * 1.35, R + yy, 0)); lathe('شجرة نارنج', [(.36 * math.sin(pi * i / 8) + .001, 1.1 - .36 * math.cos(pi * i / 8)) for i in range(9)], e.leafm, c, 12, (s * 1.35, R + yy, 0)); [lathe('نارنج', [(.045 * math.sin(pi * i / 5) + .0005, -.045 * math.cos(pi * i / 5)) for i in range(6)], g['mat']('برتقال', '#f08a1e', .5), c, 7, (s * 1.35 + .35 * math.cos(k * 2.4) * .95, R + yy - .1 - .28 * abs(math.sin(k * 2.4)), .95 + .09 * k)) for k in range(5)]
        lathe('سرو', [(.04, 0), (.05, .3), (.24, .5), (.2, 1.9), (.001, 3.3)], e.leafm, c, 10, (s * 2.7, R + 2.6, 0))
    sunL(e, c, 2.4, R + .9, 5.0, -.4, R + 3.6, .8, 380, (1, .84, .6)); lampio(e, c, 0, y - .1, 2.4, 18, .8)
def s_mamluk(e, c):                                                  # غروب القاهرة: مآذن وقباب
    g = e.g; box, lathe = g['box'], g['lathe']; ground(e, c, e.stone); ab = g['rough']('أبلق فاتح', '#e2bd84', '#c09a62', .9, .01); ad = g['rough']('أبلق داكن', '#8a3826', '#642318', .9, .01)
    def minaret(x, y, s, m=ab):
        lathe('مئذنة', [(.3 * s, 0), (.3 * s, 1.7 * s), (.42 * s, 1.85 * s), (.42 * s, 1.95 * s), (.2 * s, 1.97 * s)], m, c, 4, (x, y, 0), False); lathe('مئذنة', [(.22 * s, 1.95 * s), (.22 * s, 2.75 * s), (.34 * s, 2.88 * s), (.34 * s, 2.96 * s), (.15 * s, 2.98 * s)], m, c, 8, (x, y, 0), False); lathe('مئذنة', [(.13 * s, 2.96 * s), (.12 * s, 3.4 * s), (.2 * s, 3.5 * s), (.06 * s, 3.55 * s), (.14 * s, 3.72 * s), (.1 * s, 3.9 * s), (.02 * s, 4.05 * s), (.001, 4.25 * s)], m, c, 14, (x, y, 0)); lathe('حزام', [(.305 * s, .9 * s), (.32 * s, .92 * s), (.32 * s, 1.0 * s), (.305 * s, 1.02 * s)], ad, c, 4, (x, y, 0), False)
    def domed(x, y, w, hh, s):
        for i in range(int(hh / .16)): box('مدماك قبة', x, y, i * .16, w, w * .8, .16, ad if i % 2 else ab, c, 0, 0)
        lathe('قبة مضلعة', [(w * .36, hh), (w * .36, hh + .3 * s), (w * .4, hh + .5 * s), (w * .36, hh + .85 * s), (w * .18, hh + 1.2 * s), (.001, hh + 1.38 * s)], ab, c, 32, (x, y, 0), True, .06, 32); lathe('رمح قبة', [(.001, hh + 1.3 * s), (.03, hh + 1.42 * s), (.01, hh + 1.6 * s), (.001, hh + 1.75 * s)], e.gold, c, 8, (x, y, 0))
    minaret(-1.45, R + 2.6, 1.02); minaret(1.75, R + 3.4, .98); minaret(.35, R + 4.7, .8, e.stone); domed(-.2, R + 3.4, 1.5, 1.5, 1.0); domed(2.3, R + 2.4, 1.0, 1.1, .8); domed(-2.4, R + 3.6, 1.2, 1.4, .8)
    for i in range(7): x = -2.8 + i * .95; box('بيت القاهرة', x, R + 4.6, 0, .85, .5, 1.1 + .35 * math.sin(i * 2.1), e.stone, c, 0, .02); box('شباك مضيء', x + .1, R + 4.33, .7, .14, .04, .22, e.lampg, c, 0, 0)
    for s in (-1, 1): box('دكان', s * 1.5, R + 1.35, 0, .9, .6, 1.0, e.wood, c, 0, .02); o = box('مظلة', s * 1.5, R + .98, 1.05, 1.1, .7, .035, g['mat']('قماش مظلة%d' % s, '#b8402a' if s > 0 else '#1f6a80', .9), c, 0, .01); o.rotation_euler.x = .3; lampio(e, c, s * 1.0, R + 1.0, .75, 12, .7)
    sunL(e, c, -.3, R + 1.0, 4.4, .2, R + 3.6, 1.6, 240, (1, .58, .3)); g['lampL'](.2, R + 4.95, 1.6, 60, (1, .5, .2), .4, c)
def s_nahda(e, c):                                                   # المطبعة: آلة حديد وصحف معلقة
    g = e.g; box, lathe = g['box'], g['lathe']; ground(e, c, e.wood); iron = g['mat']('حديد', '#2b2f3a', .4, .8); cr = g['rough']('جدار النهضة', '#c9a77c', '#a88458', 1.0, .01); y = R + 4.6
    box('جدار مطبعة', 0, y, 0, 4.4, .2, 5.6, cr, c, 0, .01); [(lambda o: None)(box('جناح جدار', s * 2.5, R + 3.95, 0, 1.55, .1, 5.6, cr, c, -s * 1.05, .01)) for s in (-1, 1)]; [box('جناح جدار', s * 2.9, R + 2.0, 0, .1, 2.7, 5.6, cr, c, 0, .01) for s in (-1, 1)]; box('شباك مطبعة', 0, y - .12, 1.7, 1.6, .06, 1.9, g['mat']('زجاج الغسق', '#e8a878', .3, 0, '#f0a878', 1.3), c, 0, .01); [box('ضلع شباك', q, y - .17, 1.7, .05, .05, 1.9, e.wood, c, 0, .005) for q in (-.8, -.27, .27, .8)]; [box('ضلع شباك', 0, y - .17, z, 1.65, .05, .05, e.wood, c, 0, .005) for z in (1.68, 2.62, 3.58)]
    Y = R + 2.3                                                       # مطبعة يدوية
    for s in (-1, 1): box('قائم مطبعة', s * .56, Y, 0, .17, .3, 2.35, iron, c, 0, .02); lathe('كرة مطبعة', [(.001, 2.35), (.1, 2.38), (.12, 2.48), (.06, 2.58), (.001, 2.62)], e.gold, c, 12, (s * .56, Y, 0))
    box('تاج مطبعة', 0, Y, 2.1, 1.3, .34, .22, iron, c, 0, .04); lathe('لولب مطبعة', [(.08, 1.35)] + [(.08 + .025 * (i % 2), 1.35 + i * .05) for i in range(15)] + [(.06, 2.1)], e.brass, c, 14, (0, Y, 0)); box('كابس', 0, Y, 1.2, .8, .62, .12, iron, c, 0, .02); box('سرير مطبعة', 0, Y - .25, .82, .92, 1.5, .1, iron, c, 0, .02); box('ورقة مطبعة', 0, Y - .5, .925, .62, .8, .012, e.paper, c, 0, 0); o = box('ذراع مطبعة', .55, Y - .3, 1.62, .95, .05, .05, e.wood, c, -.35, .01); box('قاعدة مطبعة', 0, Y, 0, 1.4, .6, .14, iron, c, 0, .02); q = lathe('عجلة', [(.24, -.02), (.28, -.02), (.28, .02), (.24, .02), (.24, -.02)], iron, c, 24, (.78, Y - .5, .85)); q.rotation_euler = (0, pi / 2, 0)
    news = g['mat']('جريدة', '#f3ead2', .9); ink = g['mat']('حبر', '#3a3632', .9)
    for i in range(7):                                                # صحف على حبل
        x = -2.4 + i * .8; z = 3.35 - .16 * math.sin(pi * (i + .5) / 7) * 1.6; yy = R + 1.7 + .12 * (i % 2); box('صحيفة', x, yy, z - .8, .56, .012, .78, news, c, .06 * math.sin(i * 3), 0); [box('سطر', x + (.12 if k % 2 else -.12), yy - .012, z - .22 - .085 * (k // 2) - (.0 if k else -.02), .2, .004, .03, ink, c, .06 * math.sin(i * 3), 0) for k in range(12)]; box('ترويسة', x, yy - .012, z - .13, .44, .004, .07, ink, c, .06 * math.sin(i * 3), 0)
    for s in (-1, 1):
        box('خزانة حروف', s * 2.3, R + 3.2, 0, .8, 1.0, 1.25, e.wood, c, 0, .02); [box('درج حروف', s * 1.89, R + 3.2, .12 + k * .27, .03, .86, .22, e.brass if k % 2 else e.wood, c, 0, .01) for k in range(4)]; [box('رزمة', s * 2.25, R + 2.95 + .36 * k, 1.25, .44, .3, .16 + .1 * k, news, c, .1 * k, .01) for k in range(2)]
    lathe('سلك مصباح', [(.008, 3.1), (.008, 5.4)], iron, c, 5, (0, R + 2.0, 0)); lathe('غطاء مصباح', [(.05, 3.12), (.3, 2.9), (.31, 2.88), (.04, 3.08)], e.gold, c, 20, (0, R + 2.0, 0)); lathe('لمبة', [(.001, 2.8), (.06, 2.85), (.05, 2.95), (.001, 3.0)], e.lampg, c, 10, (0, R + 2.0, 0)); g['lampL'](0, R + 1.85, 2.72, 100, (1, .8, .52), .1, c); sunL(e, c, 0, R + .9, 4.4, 0, R + 3.4, 1.4, 160, (1, .82, .62)); g['lampL'](0, R + 3.6, 3.4, 45, (1, .78, .5), .3, c)
def s_modern(e, c):                                                  # ليل المدينة: أبراج، وكرة أرضية من نور، وحروف في الهواء
    g = e.g; box, lathe, flat = g['box'], g['lathe'], g['flat']; ground(e, c, g['mat']('أسفلت لامع', '#0c1430', .12)); rn = random.Random(9)
    win = g['mat']('أبراج', '#101c40', .2, .3); nt, b, Nn, L = g['nodes'](win); tc = Nn('TexCoord'); sp = Nn('SeparateXYZ'); L(tc.outputs['Object'], sp.inputs[0]); ad = Nn('Math'); ad.operation = 'ADD'; L(sp.outputs[0], ad.inputs[0]); L(sp.outputs[1], ad.inputs[1]); cb = Nn('CombineXYZ'); L(ad.outputs[0], cb.inputs[0]); L(sp.outputs[2], cb.inputs[1]); br = Nn('TexBrick'); br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = .135; br.inputs['Row Height'].default_value = .19; br.inputs['Mortar Size'].default_value = .034; br.inputs['Color1'].default_value = (.9, .75, .4, 1); br.inputs['Color2'].default_value = (.01, .03, .1, 1); br.inputs['Mortar'].default_value = (.004, .01, .03, 1); br.inputs['Bias'].default_value = .1; L(cb.outputs[0], br.inputs['Vector']); L(br.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.6
    for i in range(13): x = -2.9 + i * .48; hh = 1.6 + 2.6 * abs(math.sin(i * 1.7 + .6)); box('برج', x, R + 4.2 + .5 * (i % 2), 0, .4, .4, hh, win, c, 0, 0)
    V = lathe('برج مدبب', [(.26, 0), (.22, 1.6), (.13, 3.1), (.03, 4.3), (.001, 4.9)], win, c, 10, (1.15, R + 3.9, 0)); lathe('برج مدبب', [(.3, 0), (.34, 1.2), (.12, 2.9), (.001, 3.3)], win, c, 14, (-1.5, R + 3.7, 0))
    neon = g['mat']('خط ضوء', '#bfe0ff', .4, 0, '#5fa4ff', 6); q = (0, R + 2.2, 1.75); lathe('كرة أرضية', [(.62 * math.sin(pi * i / 18) + .0005, -.62 * math.cos(pi * i / 18)) for i in range(19)], g['mat']('محيط مضيء', '#0c2a78', .25, 0, '#1a4ac8', .9), c, 32, q)
    for i in range(6): o = lathe('خط طول', [(.632, -.006), (.642, 0), (.632, .006)], neon, c, 40, q); o.rotation_euler = (pi / 2, 0, i * pi / 6)
    for z in (-.35, 0, .35): r = math.sqrt(.64 ** 2 - z * z); lathe('خط عرض', [(r - .003, z - .006), (r + .008, z), (r - .003, z + .006)], neon, c, 40, q)
    lathe('قاعدة كرة', [(.001, 0), (.7, 0), (.7, .06), (.3, .1), (.12, .5), (.1, 1.12), (.001, 1.12)], g['mat']('معدن فاتح', '#8fa4d8', .3, .8), c, 28, (0, R + 2.2, 0)); lt = e.J['letters']
    for i in range(16): a = i * 2.399; r = 1.05 + .35 * (i % 3); l = lt[(i * 5) % 28]; s = .2 + .06 * (i % 3); o = flat('حرف طائر', [[(x * s, z * s) for x, z in q2] for q2 in l], neon if i % 2 else e.glow, c, depth=.03, bevel=.0); mv(o, r * math.cos(a) * 1.35, R + 2.2 + .5 * math.sin(a), 1.1 + 2.0 * ((i * 7) % 16) / 16)
    for s in (-1, 1): box('شريط أرض', s * 1.1, R + 2.6, .004, .05, 4.4, .01, neon, c, 0, 0)
    g['lampL'](0, R + 1.6, 1.8, 50, (.5, .7, 1), .3, c); sunL(e, c, 0, R + .9, 4.6, 0, R + 4, 1.6, 90, (.6, .75, 1))
SCENES = [s_jahili, s_islam, s_umayyad, s_abbasid, s_andalus, s_mamluk, s_nahda, s_modern]

# ───── أنهار النور على الأرض: من جذور الشجرة إلى كل باب ─────
def river(v, t): a = v * 2 * pi / N; r = 1.5 + 8.2 * t; b = a + .3 * math.sin(pi * 2 * t) * (1 - t) ; return r * math.sin(-b), r * math.cos(-b)
def step_floor(e):
    g = e.g; fl = g['picmat']('أرض', 'mus-girih.png', (1 / 4.6, .5, 1 / 4.6, .5), '#0e1540', '#24357c', .12, 0, 0, 1); g['disc']('أرض', .01, R + .72, 0, fl, seg=64); g['disc']('حلقة', 1.95, 2.02, .006, e.gold, 'center', 64); g['disc']('حلقة', 5.2, 5.25, .006, e.gold, 'center', 96); g['disc']('حلقة', 5.35, 5.37, .006, e.gold, 'center', 96)
    for v in range(N):
        n = 30; V = []; W = []
        for i in range(n + 1):
            t = i / n; x, y = river(v, t); x2, y2 = river(v, min(1, t + .01)); x1, y1 = river(v, max(0, t - .01)); d = Vector((x2 - x1, y2 - y1, 0)).normalized(); s = Vector((-d.y, d.x, 0)); w = .09 + .13 * t; V += [tuple(Vector((x, y, .008)) + s * w), tuple(Vector((x, y, .008)) - s * w)]; W += [tuple(Vector((x, y, .007)) + s * (w + .035)), tuple(Vector((x, y, .007)) - s * (w + .035))]
        F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; g['mesh']('نهر', V, F, e.river if v % 2 else e.riverg, 'center'); g['mesh']('ضفة', W, F, e.gold, 'center')
# ───── شجرة الحروف ─────
def tubes(e, n, P, rad, m, c, k=8):
    V = []; F = []; N_ = len(P)
    for i, p in enumerate(P):
        d = (P[min(N_ - 1, i + 1)] - P[max(0, i - 1)]).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); r = rad(i / (N_ - 1)); V += [tuple(p + a * r * math.cos(2 * pi * j / k) + b * r * math.sin(2 * pi * j / k)) for j in range(k)]
    F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(N_ - 1) for j in range(k)]; return e.g['mesh'](n, V, F, m, c, True)
def step_tree(e):
    g = e.g; rn = random.Random(4); C = 'center'; bark = g['rough']('لحاء ذهبي', '#d9952f', '#8f5a18', 2.2, .02, .75, .36, (1, 1, 5)); e.tips = []
    g['lathe']('حوض الشجرة', [(.001, 0), (1.5, 0), (1.5, .1), (1.36, .16), (1.32, .34), (1.42, .38), (1.42, .44), (1.2, .44), (1.16, .24), (.001, .24)], e.trim, C, 48); g['lathe']('حد الحوض', [(1.425, .36), (1.45, .4), (1.425, .44)], e.gold, C, 48)
    for v in range(N):                                                # ثمانية جذوع ملتفة، لكل عصر جذع
        a0 = v * 2 * pi / N; P = []
        for i in range(34): t = i / 33; a = a0 + 2.4 * t ** 1.1 ; r = (1.12 * (1 - t) ** 2.2 + .2) if t < .62 else .2 + 0 * t; P.append(Vector((r * math.sin(-a), r * math.cos(-a), .3 + 4.6 * t)))
        a1 = a0 + 2.4 + .2; top = P[-1]; tubes(e, 'جذع الحروف', P, lambda t: .15 - .055 * t, bark, C, 9)
        for q in range(3):                                            # أغصان إلى الخارج ثم تتدلى
            a2 = a1 + (q - 1) * .26 + rn.uniform(-.08, .08); L_ = (4.6, 5.0, 3.1)[q] ; z = (1.15, 1.9, 2.7)[q]; B = []
            for i in range(15): t = i / 14; r = .2 + L_ * t; B.append(Vector((r * math.sin(-a2 + .12 * math.sin(3 * t)), r * math.cos(-a2 + .12 * math.sin(3 * t)), top.z + z * math.sin(t * 2.45) * .95 + .06 * math.sin(9 * t + v))))
            tubes(e, 'غصن', B, lambda t: .105 * (1 - t) + .016, bark, C, 6); e.tips += [(B[i], a2) for i in range(5, 15)]
            for i in (4, 6, 8, 10, 12):
                p = B[i]; a3 = a2 + rn.choice((-1, 1)) * rn.uniform(.5, .9); T = [p + Vector((math.sin(-a3), math.cos(-a3), .3)) * (.19 * j) - Vector((0, 0, .022 * j * j)) for j in range(6)]; tubes(e, 'فرع', T, lambda t: .026 * (1 - t) + .007, bark, C, 5); e.tips += [(q2, a3) for q2 in T[2:]]
def step_letters(e):
    g = e.g; rn = random.Random(7); lt = e.J['letters']; C = 'center'; mats = (e.glow, e.gold, g['mat']('حروف بيضاء', '#fff6e0', .4, 0, '#ffe9c4', 2.4)); cache = {}
    def letter(i, m):
        if (i, m.name) not in cache:
            q = lt[i]; zmax = max(z for l in q for _, z in l); o = g['flat']('ورقة', [[(x * .24, (z - zmax) * .24) for x, z in l[::2]] if len(l) > 26 else [(x * .24, (z - zmax) * .24) for x, z in l] for l in q], m, C, depth=.02, bevel=0); cache[(i, m.name)] = o.data; bpy.data.objects.remove(o)
        return cache[(i, m.name)]
    n = 0; e.place = []; idx = {m.name: i for i, m in enumerate(mats)}
    for p, a in e.tips:
        for k in range(1 if rn.random() < .86 else 2):
            d = rn.uniform(.08, .55); q = Vector((p.x + rn.uniform(-.12, .12), p.y + rn.uniform(-.12, .12), p.z - d)); li = rn.randrange(28); lm = rn.choices(mats, (5, 3, 3))[0]; o = bpy.data.objects.new('ورقة', letter(li, lm)); o.location = q; o.rotation_euler = (pi / 2, 0, math.atan2(q.x, -q.y) + rn.uniform(-.5, .5)); s = rn.uniform(.75, 1.35); o.scale = (s, s, s); g['put'](o, C); e.place.append([li, idx[lm.name], *(round(v, 3) for v in (q.x, q.y, q.z, o.rotation_euler.z, s * .24, d))]); g['lathe']('خيط', [(.0035, 0), (.0035, d)], e.gold, C, 3, tuple(q), False); n += 1
    for z, r, en in ((5.6, .1, 90), (6.6, 2.2, 0)): g['lampL'](0, 0, z, 150, (1, .76, .46), .5, C) if r < 1 else [g['lampL'](r * math.cos(i * pi / 2 + .4), r * math.sin(i * pi / 2 + .4), z, 45, (1, .78, .5), .4, C) for i in range(4)]
    g['lampL'](0, 0, .7, 40, (1, .8, .5), .5, C); return n
def export_letters(e):
    """الحروف لا تُخبز: يرسمها الموقع حيّة لتتمايل وتلمع. هنا شكل كل حرف مثلثاتٍ ومكان كل ورقة"""
    out = []
    for l in e.J['letters']:
        zmax = max(z for q in l for _, z in q); cu = bpy.data.curves.new('ح', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        for q in l:
            q = q[::2] if len(q) > 26 else q; sp = cu.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
            for a, (x, z) in zip(sp.points, q): a.co = (x, z - zmax, 0, 1)
        o = bpy.data.objects.new('ح', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); out.append(dict(p=[round(c, 3) for v in me.vertices for c in v.co[:2]], i=[i for t in me.loop_triangles for i in t.vertices])); o.to_mesh_clear; bpy.data.objects.remove(o)
    json.dump(dict(letters=out, leaves=e.place), open(os.path.join(e.root, 'site', 'vr', 'assets', 'hall-5-eras.json'), 'w'), separators=(',', ':')); print('letters', sum(len(out[l[0]]['i']) // 3 for l in e.place), 'tris', len(e.place))
def step_dome(e):
    g = e.g; import rooms; g['dome']('قبة', [((R + .1) * math.cos(t), 8.4 + 4.4 * math.sin(t)) for t in np.linspace(0, pi / 2 - .004, 22)], rooms.stars(g, 'قبة', '#0c1646', '#ffe3a8', 1.7, .07), seg=64); g['disc']('حلقة القبة', R - .25, R + .4, 8.38, e.trim, 'room', 64)
    g['areaL']((0, 0, 12.0), (0, 0, 0), 260, 5, 5, (.5, .62, 1), 'sky'); g['world']('#0a1236', '#18255e', .22)
def step_join(e): e.g['ring_up']()
def build(ROOT_):
    e = begin(ROOT_)
    for v in range(N): step_bay(e, v)
    step_join(e); step_floor(e); step_tree(e); step_letters(e); export_letters(e); step_dome(e); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT_, 'blender', 'vr', 'hall-5-eras.blend'), compress=True)
