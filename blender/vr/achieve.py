# قبة العلوم (الإنجازات): تسعة أضلاع، ثمانية أقواس فيها الإنجازات مجسّمة، والتاسع باب. مقرنصات عاجية، وقبة لازورد نجومها فتحات نور. y إلى الأمام (القوس الأول)
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix
import court2 as C
from court2 import mat, lin, obj, box, lathe, extr, arch, tube, grid, bevel, spot, lamp, stone, G, M, D, pi
HERE=os.path.dirname(os.path.abspath(__file__)); FW=os.path.abspath(os.path.join(HERE,'..','..','..','fw'))
N=9; ST=2*pi/N; AP=8.6; HALF=AP*math.tan(ST/2); NW,NS=1.35,2.55; WT=5.0; CZ=5.5; T=7; DR,DZ=5.35,8.62; NC=7
R=random.Random(4)
def img(n,f,s,rough=.35,bump=0,ax='BOX',tint=None):
    """صورة نقش على وجوه الجسم من ثلاث جهات، بالمتر"""
    if n in M: return M[n]
    m=mat(n,'#ffffff',rough); nt=m.node_tree; W=nt.nodes.new; L=nt.links.new; b=nt.nodes['Principled BSDF']; tc=W('ShaderNodeTexCoord'); mp=W('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(s,s,s); L(tc.outputs['Object'],mp.inputs[0]); t=W('ShaderNodeTexImage'); t.image=D.images.load(os.path.join(HERE,f),check_existing=True); t.projection=ax; t.projection_blend=.05; L(mp.outputs[0],t.inputs[0]); L(t.outputs[0],b.inputs['Base Color'])
    if bump: g=W('ShaderNodeBump'); g.inputs['Distance'].default_value=bump; L(t.outputs[0],g.inputs['Height']); L(g.outputs[0],b.inputs['Normal'])
    return m
def plaster(n,c,rough=.75,v=.10,s=1.6):
    if n in M: return M[n]
    m=mat(n,c,rough); nt=m.node_tree; W=nt.nodes.new; L=nt.links.new; tc=W('ShaderNodeTexCoord'); q=W('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=s; q.inputs['Detail'].default_value=8; L(tc.outputs['Object'],q.inputs['Vector']); r=W('ShaderNodeMapRange'); L(q.outputs[0],r.inputs[0]); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=1-v; r.inputs[4].default_value=1+v*.6; x=W('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[6].default_value=(*lin(c),1); L(r.outputs[0],x.inputs[7]); L(x.outputs[2],nt.nodes['Principled BSDF'].inputs['Base Color']); return m
def marble(n,c,v,s=1.3,rough=.18):
    if n in M: return M[n]
    m=mat(n,c,rough); nt=m.node_tree; W=nt.nodes.new; L=nt.links.new; tc=W('ShaderNodeTexCoord'); q=W('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=s; q.inputs['Detail'].default_value=9; q.inputs['Distortion'].default_value=1.8; L(tc.outputs['Object'],q.inputs['Vector']); r=W('ShaderNodeValToRGB'); L(q.outputs[0],r.inputs[0]); e=r.color_ramp.elements; e[0].position=.40; e[0].color=(*lin(c),1); e[1].position=.62; e[1].color=(*lin(c),1); k=e.new(.505); k.color=(*lin(v),1); k=e.new(.47); k.color=(*lin(c),1); L(r.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']); return m
def mats():
    g=lambda:None; g.iv=plaster('جص','#efe2c8'); g.iv2=plaster('جص غامق','#d9c39c'); g.br=mat('نحاس','#e0a94f',.27,1); g.bd=mat('نحاس داكن','#7d5423',.38,1); g.zt=img('زليج فيروز','zel_teal.png',1/.20); g.zl=img('زليج لازورد','zel_lapis.png',1/.27); g.zn=img('زليج هادئ','zel_niche.png',1/.27); g.lp=plaster('لازورد','#0e1d55',.40,.25,3); g.tq=plaster('فيروز','#0d5a60',.52,.22,3); g.iv3=plaster('جص دافئ','#e3cda2'); g.gd=mat('ذهب مطفأ','#c79a4e',.42,.85); g.wm=marble('رخام','#e9e0d0','#b8a58a'); g.bm=marble('رخام أسود','#15151c','#8a6a3a',1.6,.14); g.wn=stone('جوز',('#5a3519','#3a2010','#6e4524'),2.2,4,.004,.4); return g
def ring(n,d0,d1,y0,y1,m,bv=.008,w=NW,s=NS):
    a,b=arch(w,s,d0,0,18),arch(w,s,d1,0,18)               # قطع قصيرة: كل قطعة جزيرة وحدها، فلا تضيع مساحة الصورة داخل القوس
    C1=[0,1]+list(range(5,len(a)-2,4))+[len(a)-2,len(a)-1]; C1=sorted(set(C1))
    if s>1.4:                                              # الساق المستقيمة نصفين
        for k in (0,len(a)-2):
            A0,A1,B0,B1=a[k],a[k+1],b[k],b[k+1]; mA,mB=((A0[0]+A1[0])/2,(A0[1]+A1[1])/2),((B0[0]+B1[0])/2,(B0[1]+B1[1])/2); extr(n,[A0,mA,mB,B0],[],y0,y1,m,0); extr(n,[mA,A1,B1,mB],[],y0,y1,m,0)
        C1=C1[1:-1]
    for i,j in zip(C1,C1[1:]): extr(n,a[i:j+1]+b[i:j+1][::-1],[],y0,y1,m,0)

def bay(m,first):
    """قطاع واحد من تسعة: الجدار والقوس والمحراب والركن والمقرنصات"""
    G.grp='bay'; H=HALF
    inn=arch(NW,NS,0,0,18)
    for x in (-1,1): extr('جدار',[(x*NW,0),(x*H,0),(x*H,NS),(x*NW,NS)],[],AP,AP+.32,m.iv,0); extr('جدار',[(x*1.70,NS),(x*H,NS),(x*H,WT),(x*1.70,WT)],[],AP,AP+.32,m.iv,0)
    up=[q for q in inn if q[1]>=NS-1e-6]
    for i in range(0,len(up)-1,4): c=up[i:i+5]; extr('جدار',c+[(max(-1.7,min(1.7,c[-1][0]*1.7/NW)),WT),(max(-1.7,min(1.7,c[0][0]*1.7/NW)),WT)],[],AP,AP+.32,m.iv,0)
    ring('إطار نحاس',0,.035,AP-.075,AP+.02,m.br); ring('إطار زليج',.035,.20,AP-.045,AP+.02,m.zt,.004); ring('إطار نحاس 2',.20,.225,AP-.07,AP+.02,m.br); ring('إطار جص',.225,.30,AP-.03,AP+.02,m.iv2)
    # إطار مستطيل حول القوس (الفيز)، وزخرفة ركنيه
    for x in (-1,1): box('فيز',x*1.70-.018,x*1.70+.018,AP-.05,AP+.01,0,4.72,m.br,.005)
    box('فيز',-1.72,1.72,AP-.05,AP+.01,4.70,4.736,m.br,.005)
    r0=arch(NW,NS,.30,NS,18); k=len(r0)-1
    for i in range(0,k,3): c=r0[i:i+4]; f=lambda q:max(-1.675,min(1.675,q[0]*1.675/r0[0][0])); extr('ركنا القوس',c+[(f(c[-1]),4.69),(f(c[0]),4.69)],[],AP-.012,AP+.02,m.zl,0)
    for x in (-1,1):                                     # شمسة في كل ركن
        V=[]; k=16
        for i in range(k*2): a=pi*i/k; q=.21 if i%2 else .30; V.append((x*1.27+q*math.sin(a),4.27+q*math.cos(a)))
        extr('شمسة',V,[],AP-.05,AP,m.br,.006); lathe_y(x*1.27,AP-.055,4.27,.12,.04,m.tq)
    # المحراب: نصف دائرة، وفوقه محارة بأضلاع
    dep=1.45; n=36
    def w_at(z): 
        if z<=NS: return NW
        r=NW*1.35; cx=NW-r; return max(.0,cx+math.sqrt(max(r*r-(z-NS)**2,0)))
    top=NS+math.sqrt((NW*1.35)**2-(NW-NW*1.35)**2)
    def f(u,v,z0,z1,rib):
        z=z0+(z1-z0)*v; s=w_at(z)/NW; a=pi*(1-u); q=1-(rib*abs(math.sin(a*9))**.7*min(1,v*5)); return (NW*s*math.cos(a)*q,AP+.30+dep*math.sin(a)*(s**.8 if s>0 else 0)*q,z)
    grid('محراب سفلي',lambda u,v:f(u,v,.12,1.10,0),n,2,m.zt); grid('محراب',lambda u,v:f(u,v,1.14,NS,0),n,4,m.zn); grid('محارة',lambda u,v:f(u,v,NS+.04,top,.075),72,14,m.tq)
    for z,h in ((1.10,.04),(NS,.04)): grid('خط محراب',lambda u,v:tuple(c*(.985 if i==0 else 1) - (.02 if i==1 else 0) for i,c in enumerate(f(u,v,z,z+h,0))),n,1,m.br)
    V=[(-NW,AP-.28,.12),(NW,AP-.28,.12)]+[f(i/n,0,.12,1,0) for i in range(n,-1,-1)]; obj('أرض المحراب',[(0,AP+.4,.12)]+V,[(0,i+1,i+2) for i in range(len(V)-1)]+[(0,len(V),1)],m.bm); box('عتبة',-NW-.12,NW+.12,AP-.34,AP-.02,0,.118,m.wm,.02)
    # ما بين القوس والركن: زليج أسفل، ولوح جص محفور أعلى تُعلّق عليه المخطوطة
    for x in (-1,1):
        a,b=sorted((x*1.735,x*(H-.16))); box('وزرة',a,b,AP-.03,AP+.01,.16,1.02,m.zt,.006); box('حد الوزرة',a,b,AP-.05,AP+.01,1.02,1.055,m.br,.006); box('نعل',a,b,AP-.06,AP+.01,0,.16,m.bm,.01)
        box('حد اللوح',a+.05,b-.05,AP-.022,AP+.01,3.10,3.125,m.br,.004); box('لوح علوي',a+.05,b-.05,AP-.018,AP+.01,3.2,4.66,m.zl,.006)
        for z in (3.18,4.66): box('حد اللوح',a+.05,b-.05,AP-.03,AP+.01,z,z+.022,m.br,.004)
    # عمود الركن: مزدوج نحيل بتاج متدرج
    for dx in (0,):
        x,y=-H,AP-.02; lathe('عمود',[(.19,0),(.19,.10),(.155,.14),(.17,.20),(.125,.26),(.112,.60),(.112,4.02),(.135,4.05),(.12,4.10),(.17,4.32),(.235,4.52),(.235,4.62),(.26,4.64),(.26,4.74)],m.wm,(x,y,0),20); 
        for z,q in ((.23,.150),(4.07,.140),(4.33,.182),(4.60,.250)): lathe('حلقة',[(q,z-.018),(q+.012,z),(q,z+.018)],m.br,(x,y,0),20)
    # الإفريز: مكان الكتابة، وفوقه بروز يخفي نورًا صاعدًا
    box('إفريز',-H,H,AP-.06,AP+.05,4.78,5.32,m.lp,0)
    for z in (4.74,5.32): box('حد الإفريز',-H,H,AP-.10,AP+.02,z,z+.04,m.br,.008)
    P=[(AP-.10,5.36),(AP-.22,5.42),(AP-.26,5.50),(AP-.26,5.56),(AP-.20,5.56),(AP-.17,5.47),(AP+.05,5.44)]; k=len(P); t=math.tan(ST/2); obj('كورنيش',[(s*q[0]*t,q[0],q[1]) for s in (-1,1) for q in P],[(i,i+1,k+i+1,k+i) for i in range(k-1)],m.iv)
    muqarnas(m)
def lathe_y(x,y,z,r,h,m):
    k=20; V=[(x+r*math.cos(2*pi*i/k),y,z+r*math.sin(2*pi*i/k)) for i in range(k)]+[(x,y-h,z)]; obj('قبة صغيرة',V,[(i,(i+1)%k,k) for i in range(k)],m,True)
def rad(a,t):
    """نصف القطر عند الصف t: من التساعي إلى الدائرة"""
    q=(a+ST/2)%ST-ST/2; poly=(AP-.05)/math.cos(q); f=min(1,t/3); base=AP-.05+(DR-(AP-.05))*(t/T); return poly*(base/(AP-.05))*(1-f)+base*(1+.03*(1-f))*f
def muqarnas(m):
    """ستة صفوف من الخلايا المتبادلة، كل خلية ربع قبة خلف عقد مدبب"""
    z0=5.46; dz=(DZ-z0)/T; da=ST/NC; S=6; K=4
    for t in range(T):
        off=.5*(t%2); mt=[m.iv,m.iv3,m.iv,m.iv3,m.iv,m.gd,m.lp][t]
        for j in range(NC):
            ac=(j+off+.5)*da-ST/2; A=lambda u:max(0,.93*(1-abs(u)**1.42)**.68); V=[]; F=[]
            pt=lambda u,q,z: (lambda a:(-q*math.sin(a),q*math.cos(a),z))(ac+u*da/2)
            for i in range(S+1):
                u=-1+2*i/S; a=ac+u*da/2; Ro,Ri=rad(a,t),rad(a,t+1)
                for k in range(K+1): w=k/K; V.append(pt(u,Ri+(Ro-Ri)*math.cos(w*pi/2)**.75,z0+dz*(t+A(u)*w)))
            for i in range(S):
                for k in range(K): q=i*(K+1)+k; F.append((q,q+K+1,q+K+2,q+1))
            obj('خلية',V,F,mt,True)
            V=[];E=[]
            for i in range(S+1):
                u=-1+2*i/S; Ri=rad(ac+u*da/2,t+1); V+=[pt(u,Ri,z0+dz*(t+A(u))),pt(u,Ri,z0+dz*(t+1))]; E.append(pt(u,Ri-.006,z0+dz*(t+A(u))))
            obj('عقد خلية',V,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(S)],m.iv3); tube('حد خلية',E,.0085,m.br,4)
def dome(m):
    G.grp='dome'; n=72; P=[(DR,DZ-.02),(DR+.0,DZ+.02),(DR-.05,DZ+.10),(DR-.05,DZ+.34),(DR,DZ+.40)]+[(DR*math.cos(a)**.86,DZ+.40+2.75*math.sin(a)) for a in [pi/2*i/14 for i in range(1,14)]]+[(.02,DZ+3.15)]
    V=[(r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n),z) for r,z in P for i in range(n)]; obj('قبة',V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(P)-1) for i in range(n)],m.lp,True)
    G.grp='floor'; n=72; V=[(0,0,0)]+[(9.3*math.cos(2*pi*i/n),9.3*math.sin(2*pi*i/n),0) for i in range(n)]; obj('أرض',V,[(0,i+1,(i+1)%n+1) for i in range(n)],mat('أرض','#cfc6b6',.3))
def plinth(m):
    G.grp='plinth'; y=AP+.52; lathe('قاعدة',[(.62,.12),(.62,.20),(.55,.24),(.47,.30),(.45,.36),(.45,.86),(.48,.92),(.56,.97),(.56,1.03),(.53,1.05)],m.bm,(0,y,0),32)
    for z,q in ((.33,.462),(.89,.468),(1.0,.566)): lathe('حلقة',[(q,z-.016),(q+.012,z),(q,z+.016)],m.br,(0,y,0),32)
def center(m):
    G.grp='center'; lathe('مصطبة',[(1.62,0),(1.62,.10),(1.56,.14),(1.34,.14),(1.34,.24),(1.28,.28),(.62,.28)],m.wm,(0,0,0),54); lathe('حلقة',[(1.345,.19),(1.36,.205),(1.345,.22)],m.br,(0,0,0),54); lathe('قلب',[(.60,.28),(.60,.34),(.44,.42),(.30,.50),(.16,.62),(.13,.80),(.19,.92),(.12,.98),(.05,1.06)],m.bm,(0,0,0),36)
    for z,q in ((.36,.60),(.91,.195)): lathe('حلقة',[(q,z-.02),(q+.014,z),(q,z+.02)],m.br,(0,0,0),36)
    for i in range(4):
        a=pi/4+i*pi/2; c,s=math.cos(a),math.sin(a); P=[(.40,.40),(.62,.62),(.95,.98),(1.22,1.50),(1.32,2.02),(1.30,2.42)]; Q=[]
        for k in range(17):
            u=k/16*(len(P)-1); i0=min(int(u),len(P)-2); f=u-i0; p=[P[max(0,min(len(P)-1,i0+d))] for d in (-1,0,1,2)]; cr=lambda e:.5*(2*p[1][e]+(-p[0][e]+p[2][e])*f+(2*p[0][e]-5*p[1][e]+4*p[2][e]-p[3][e])*f*f+(-p[0][e]+3*p[1][e]-3*p[2][e]+p[3][e])*f**3); Q.append((c*cr(0),s*cr(0),cr(1)))
        tube('ساق',Q,lambda t:.036-.012*t,m.br,8); lathe('كرة',[(.001,-.055),(.04,-.04),(.055,0),(.04,.04),(.001,.055)],m.br,Q[0],12)

# ───── الإنجازات الثمانية: كل واحد على قاعدته، z=1.05 ─────
Z=1.05
def glyph(t,size,ext,m,at,ang=0,font='majallab.ttf',tilt=0):
    cu=D.curves.new('حرف','FONT'); cu.body=t; cu.font=D.fonts.load('C:/Windows/Fonts/'+font,check_existing=True); cu.size=size; cu.extrude=ext; cu.bevel_depth=size*.012; cu.bevel_resolution=1; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=5; t0=D.objects.new('t',cu); bpy.context.scene.collection.objects.link(t0); dg=bpy.context.evaluated_depsgraph_get(); me=D.meshes.new_from_object(t0.evaluated_get(dg)); D.objects.remove(t0)
    co=[v.co for v in me.vertices]; cx=(min(v.x for v in co)+max(v.x for v in co))/2; cy=(min(v.y for v in co)+max(v.y for v in co))/2; me.transform(G.x@Matrix.Translation(at)@Matrix.Rotation(ang,4,'Z')@Matrix.Rotation(tilt,4,'Y')@Matrix.Rotation(pi/2,4,'X')@Matrix.Translation((-cx,-cy,0))); me.materials.clear(); me.materials.append(m); o=D.objects.new('حرف',me); o['grp']=G.grp; bpy.context.scene.collection.objects.link(o); return o
def s_math(m,y):
    # «الجبر»: مربع الخوارزمي المكتمل قاعدةً، والأرقام العشرة تصعد حول عمود من نور
    q=.15; gl=mat('زجاج أزرق','#1f57c8',.08); 
    box('س²',-.17,.17,y-.17,y+.17,Z,Z+.13,gl,.01)
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): a,b=(.17,.17+q) if dx>0 else (-.17-q,-.17) if dx<0 else (-.17,.17),0; X=a; Y=(y+.17,y+.17+q) if dy>0 else (y-.17-q,y-.17) if dy<0 else (y-.17,y+.17); box('١٠/٤ س',X[0]+.006,X[1]-.006,Y[0]+.006,Y[1]-.006,Z,Z+.10,m.br,.008)
    for sx in (-1,1):
        for sy in (-1,1): box('٢٥/٤',*sorted((sx*.176,sx*(.17+q-.006))),*sorted((y+sy*.176,y+sy*(.17+q-.006))),Z,Z+.07,m.wm,.008)
    tube('خيط نور',[(.36*math.sin(-1.45+k/40*5.4)*(1-.35*k/40)*1.0,y+.05-.16*math.cos(-1.45+k/40*5.4),Z+.13+.10*(k/40)+1.52*k/40) for k in range(41)],.008,mat('نور','#ffe2a8',.4,0,6,'#ffcf80'),6)
    for i,c in enumerate('٠١٢٣٤٥٦٧٨٩'): u=i/9; x=.36*math.sin(-1.45+u*5.4)*(1-.35*u); glyph(c,(.74-.22*u) if c!='٠' else .95,.022,m.br,(x,y-.16*math.cos(-1.45+u*5.4),Z+.36+i*.145),.28*math.cos(-1.45+u*5.4))
def s_medicine(m,y):
    bl=mat('خزف أزرق','#123f9c',.12); wh=mat('خزف أبيض','#f1ead9',.14)
    lathe('ألباريلو',[(.13,Z),(.145,Z+.04),(.115,Z+.12),(.105,Z+.30),(.118,Z+.47),(.145,Z+.54),(.10,Z+.58),(.10,Z+.63),(.125,Z+.65)],wh,(-.24,y+.12,0),28)
    for z,h in ((.07,.03),(.16,.05),(.27,.09),(.42,.05),(.525,.02)): r=.116 if .1<z<.5 else .14; lathe('نقش خزف',[(r-.004 if z!=.27 else .108,Z+z),(r+.004 if z!=.27 else .1125,Z+z+h/2),(r-.002 if z!=.27 else .110,Z+z+h)],bl,(-.24,y+.12,0),28)
    lathe('إنبيق',[(.15,Z+.10),(.21,Z+.16),(.235,Z+.27),(.19,Z+.38),(.09,Z+.46),(.055,Z+.56),(.06,Z+.62),(.12,Z+.68),(.13,Z+.76),(.08,Z+.84),(.015,Z+.88),(.03,Z+.92),(.002,Z+.96)],mat('زجاج فيروز','#1aa39a',.06),(.12,y+.12,0),30); lathe('حامل',[(.17,Z),(.19,Z+.02),(.155,Z+.05),(.15,Z+.12)],m.bd,(.12,y+.12,0),24)
    tube('أنبوب الإنبيق',[(.22,y+.12,Z+.74),(.34,y+.06,Z+.72),(.42,y-.02,Z+.58),(.44,y-.06,Z+.36)],lambda t:.026-.012*t,mat('زجاج فيروز','#1aa39a',.06),8); lathe('قارورة',[(.075,Z),(.095,Z+.05),(.085,Z+.13),(.03,Z+.19),(.028,Z+.30),(.042,Z+.32)],mat('زجاج عنبر','#c8641c',.06),(.43,y-.08,0),20)
    lathe('هاون',[(.10,Z),(.11,Z+.03),(.075,Z+.06),(.10,Z+.12),(.135,Z+.21),(.15,Z+.22),(.12,Z+.215),(.085,Z+.13)],m.br,(-.13,y-.26,0),26); tube('مدقة',[(-.13,y-.26,Z+.14),(-.04,y-.30,Z+.40)],lambda t:.024+.014*abs(2*t-1),m.br,8)
    for i in range(7):                                    # مروحة أدوات الزهراوي
        a=math.radians(-54+18*i); c=(0,y+.34,Z+.94); L=.52; p=lambda q,o=0:(c[0]+math.sin(a)*q+math.cos(a)*o,c[1],c[2]+math.cos(a)*q-math.sin(a)*o); tube('أداة',[p(.16),p(L)],.009,m.br,6)
        if i%3==0: tube('خطاف',[p(L),p(L+.06,.01),p(L+.10,.05),p(L+.07,.085),p(L+.03,.07)],lambda t:.010-.006*t,m.br,6)
        elif i%3==1: obj('مشرط',[p(L,-.014),p(L+.05,-.03),p(L+.17,.004),p(L+.05,.022),p(L,.014)]+[tuple(Vector(p(*q))-Vector((0,.012,0))) for q in ((L,-.014),(L+.05,-.03),(L+.17,.004),(L+.05,.022),(L,.014))],[(4,3,2,1,0),(5,6,7,8,9)]+[(k,(k+1)%5,(k+1)%5+5,k+5) for k in range(5)],m.br)
        else: lathe('مسبار',[(.001,-.035),(.026,-.018),(.032,0),(.026,.018),(.001,.035)],m.br,p(L+.03),12)
        lathe('مقبض',[(.001,-.03),(.018,-.02),(.022,0),(.018,.02),(.001,.03)],m.bd,p(.18),10)
    lathe('محور',[(.001,-.05),(.05,-.03),(.062,0),(.05,.03),(.001,.05)],m.br,(0,y+.34,Z+.94),16); tube('قائم',[(0,y+.34,Z),(0,y+.34,Z+.94)],.018,m.bd,8)
def disc(n,cx,y,cz,P,m,k=64):
    """قرص رأسي وجهه إلى الزائر: P = (نصف القطر، البروز نحو الزائر)"""
    V=[(cx+r*math.sin(2*pi*i/k),y-d,cz+r*math.cos(2*pi*i/k)) for r,d in P for i in range(k)]; F=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for j in range(len(P)-1) for i in range(k)]; F.append(tuple((len(P)-1)*k+i for i in range(k))); return obj(n,V,F,m)
def hoop(n,cx,y,cz,r,q,m,a0=0,a1=2*pi,k=56): return tube(n,[(cx+r*math.sin(a0+(a1-a0)*i/k),y,cz+r*math.cos(a0+(a1-a0)*i/k)) for i in range(k+1)],q,m,5)
RETE=(Z+.86,.0)
def s_astro(m,y):
    c=Z+.86; Ro=.60; disc('أم الإسطرلاب',0,y+.05,c,[(Ro,-.06),(Ro+.012,-.03),(Ro+.012,.035),(Ro,.05),(Ro-.075,.05),(Ro-.08,.012),(.02,.012)],m.br)
    for i in range(72): a=2*pi*i/72; r0=Ro-.012; r1=Ro-(.062 if i%6==0 else .036); w=.004 if i%6 else .007; q=lambda r,o:(math.sin(a)*r+math.cos(a)*o,y-.003,c+math.cos(a)*r-math.sin(a)*o); obj('درجة',[q(r0,-w),q(r0,w),q(r1,w),q(r1,-w)],[(0,1,2,3)],m.lp)
    phi=math.radians(33); Rq=.325; disc('صفيحة',0,y+.05,c,[(Ro-.082,.013),(.02,.0135)],m.lp)                         # خطوط الارتفاع بالإسقاط الحقيقي لعرض بغداد
    for h in range(0,90,10):
        h=math.radians(h); s=math.sin(h)+math.sin(phi); cy=Rq*math.cos(phi)/s; r=Rq*math.cos(h)/s; pts=[]
        for i in range(73):
            a=2*pi*i/72; X,Yv=r*math.sin(a),cy+r*math.cos(a)
            if math.hypot(X,Yv)<Ro-.085: pts.append((X,y+.036,c+Yv))
            elif len(pts)>1: tube('مقنطرة',pts,.0045,m.br,4); pts=[]
            else: pts=[]
        if len(pts)>1: tube('مقنطرة',pts,.0045,m.br,4)
    for r in (Rq,Rq*math.tan(math.radians(45-23.44/2)),): hoop('دائرة',0,y+.036,c,r,.0045,m.br)
    extr('كرسي',[(-.20,c+Ro-.03),(-.17,c+Ro+.06),(-.09,c+Ro+.09),(-.10,c+Ro+.15),(0,c+Ro+.24),(.10,c+Ro+.15),(.09,c+Ro+.09),(.17,c+Ro+.06),(.20,c+Ro-.03)],[],y-.01,y+.09,m.br,.012); hoop('عروة',0,y+.04,c+Ro+.31,.075,.016,m.br,k=24)
    box('مسند',-.30,.30,y-.12,y+.24,Z,Z+.05,m.wn,.012)
    for x in (-1,1): tube('حامل',[(x*.24,y+.06,Z+.04),(x*.40,y+.07,Z+.22),(x*.47,y+.07,Z+.48)],.022,m.bd,8)
    g=G.grp; G.grp='rete'; yy=y-.012; hoop('شبكة',0,yy,c,Ro-.10,.014,m.br); e=math.radians(23.44); r1=Rq/math.tan(math.radians(45+23.44/2)); r2=Rq*math.tan(math.radians(45+23.44/2)); hoop('فلك البروج',0,yy,c+(r2-r1)/2,(r1+r2)/2-.012,.018,m.br); hoop('حلقة قلب',0,yy,c,.10,.012,m.br,k=28)
    for a,r in ((20,.42),(65,.33),(110,.44),(150,.30),(200,.40),(245,.34),(290,.43),(330,.28),(355,.46),(80,.20),(180,.21)):
        a=math.radians(a); d=Vector((math.sin(a),0,math.cos(a))); s=Vector((math.cos(a),0,-math.sin(a))); o=Vector((0,yy,c)); q=lambda u,v:tuple(o+d*u+s*v); obj('شظية',[q(r-.085,-.022),q(r-.085,.022),q(r-.03,.028),q(r+.055,.012),q(r-.02,.0),q(r-.04,-.018)],[(0,1,2,3,4,5)],m.br); tube('ذراع',[q(.10,0),q(r-.08,0)],.008,m.br,5)
    disc('محور',0,yy-.005,c,[(.045,0),(.045,.03),(.02,.045)],m.br,20); G.grp=g
def s_optics(m,y):
    # تجربة ابن الهيثم: ضاد مضيئة، وأشعتها تمر من ثقب واحد فتنقلب على الستارة
    li=mat('ضاد مضيئة','#ffe0a0',.4,0,7,'#ffc266'); L=.47; c=Z+.66; W=math.radians(38); e=(math.cos(W),math.sin(W)); box('قاعدة التجربة',-.60,.60,y-.20,y+.20,Z,Z+.06,m.wn,.012)
    x0=G.x.copy(); G.x=x0@Matrix.Translation((-.02,y,0))@Matrix.Rotation(math.radians(30),4,'Z')@Matrix.Translation((.02,-y,0)); disc_x(-.02,y,c,.36,.06,m); tube('قائم',[(-.02,y,Z+.05),(-.02,y,c-.34)],.016,m.br,8); G.x=x0
    glyph('ض',.62,.014,li,(-L,y,c),W); glyph('ض',.62,.006,mat('ضاد مقلوبة','#ffcf80',.4,0,2.0,'#e08f30'),(L-.006,y-.010,c),W,tilt=pi)
    q=.27; P=lambda u,v,o=.012:(L+u*e[0]-o*-e[1],y+u*e[1]+o*e[0],c+v); obj('ستارة',[P(-q,-q),P(q,-q),P(q,q),P(-q,q)],[(0,1,2,3)],mat('رق','#e6cf9c',.8))
    for a in ((-q,-q,q,-q),(q,-q,q,q),(q,q,-q,q),(-q,q,-q,-q)): tube('إطار',[P(a[0],a[1]),P(a[2],a[3])],.016,m.wn,6)
    for t in (-1,1): b=P(t*q*.8,-q); tube('قائم',[(b[0],b[1],Z+.05),b],.014,m.wn,6)
    tube('قائم',[(-L,y,Z+.05),(-L,y,c-.17)],.014,m.br,8); ry=mat('شعاع','#ffe9b8',.4,0,2.6,'#ffb84d')
    for dy,dz in ((.13,.12),(-.14,.10),(.15,-.08),(-.12,-.13),(0,.18),(.02,-.16)): tube('شعاع',[(-L+dy*e[0],y+dy*e[1],c+dz),(-.02,y,c),(L-dy*e[0]*.95,y-dy*e[1]*.95,c-dz*.95)],.0036,ry,5)
def disc_x(x,y,z,r,t,m):
    k=40; hr=.022; V=[];F=[]
    for q,o in ((hr,-t/2+.03),(r-.05,-t/2+.03),(r,-t/2),(r+.015,0),(r,t/2),(r-.05,t/2-.03),(hr,t/2-.03)): V+=[(x+o,y+q*math.cos(2*pi*i/k)*.42 if q>.1 else y+q*math.cos(2*pi*i/k),z+q*math.sin(2*pi*i/k)) for i in range(k)]
    n=7; F=[(j*k+i,j*k+(i+1)%k,((j+1)%n)*k+(i+1)%k,((j+1)%n)*k+i) for j in range(n) for i in range(k)]; obj('حاجز الثقب',V,F,m.lp); tube('إطار الثقب',[(x-t/2+.028,y+.034*math.cos(2*pi*i/20),z+.034*math.sin(2*pi*i/20)) for i in range(21)],.007,m.br,5)
    tube('إطار الحاجز',[(x-t/2,y+r*.42*math.cos(2*pi*i/40),z+r*math.sin(2*pi*i/40)) for i in range(41)],.010,m.br,5)
BK=['#7d1f22','#123f78','#0f5c50','#8a5a1c','#3b1f4f','#a8431f','#1f6d78','#5a1a2c']
def book(c,ax,up,w,h,t,k):
    """كتاب: جلد وورق ولسان مذهّب. ax اتجاه السماكة، up اتجاه الارتفاع"""
    ax=Vector(ax).normalized(); up=Vector(up).normalized(); f=ax.cross(up); c=Vector(c); lv=mat('جلد%d'%(k%8),BK[k%8],.5); pg=mat('ورق','#e8d6ac',.85); au=mat('نحاس','#e0a94f',.27,1)
    def bx(n,a,b,u0,u1,f0,f1,m): return obj(n,[tuple(c+ax*q[0]+up*q[1]+f*q[2]) for q in [(x,z,v) for v in (f0,f1) for x,z in ((a,u0),(b,u0),(b,u1),(a,u1))]],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    bx('ورق',-t/2+.008,t/2-.008,-h/2+.010,h/2-.010,-w/2+.012,w/2-.004,pg)
    for s in (-1,1): bevel(bx('جلد',*sorted((s*t/2,s*(t/2-.009))),-h/2,h/2,-w/2,w/2,lv),.003,1)
    bx('كعب',-t/2,t/2,-h/2,h/2,-w/2-.006,-w/2+.012,lv)
    for z in (-.32,.32): bx('حز',-t/2-.001,t/2+.001,z*h-.005,z*h+.005,-w/2-.0085,-w/2,au)
def s_translation(m,y):
    # جسر من كتب: كل كتاب حجر في العقد
    n=15; r=.45; cz=Z+.50
    for s in (-1,1):
        z=Z
        for k in range(5): t=[.10,.08,.11,.09,.12][k]; book((s*.45+R.uniform(-.015,.015),y+R.uniform(-.012,.012),z+t/2),(0,0,1),(1,0,0),.30,.24,t,k*3+(s>0)); z+=t
    for i in range(n): a=pi*(i+.5)/n; book((-(r)*math.cos(a),y,cz+r*math.sin(a)),(math.sin(a),0,math.cos(a)),(math.cos(a),0,-math.sin(a)),.27,.235,.092,i*5+1)
    # رق يوناني من جهة، وكتاب مفتوح من جهة، والنهر بينهما
    grid('نهر',lambda u,v:(-.33+.66*u,y-.30+.60*v,Z+.012+.010*math.sin(u*9+v*14)),14,14,mat('ماء النهر','#1a8f98',.08)); lathe_x('رق',-.10,.10,y-.05,Z+.985+.06,.048,mat('ورق','#e8d6ac',.85)); 
    for s in (-1,1): lathe_x('عود الرق',s*.10,s*.155,y-.05,Z+1.045,.020,m.br)
    lathe('مصباح',[(.03,Z+1.09),(.075,Z+1.11),(.09,Z+1.15),(.05,Z+1.19),(.02,Z+1.20)],m.br,(0,y+.05,0),16) if False else None
def lathe_x(n,x0,x1,y,z,r,m,k=16): V=[(x,y+r*math.cos(2*pi*i/k),z+r*math.sin(2*pi*i/k)) for x in (x0,x1) for i in range(k)]; obj(n,V,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(range(k)),tuple(range(k,2*k))],m,False)
def s_philosophy(m,y):
    # جزيرة حي بن يقظان: عقل وحيد يصل إلى النور
    lathe('بحر',[(.52,Z),(.53,Z+.03),(.50,Z+.05)],m.bd,(0,y,0),48); grid('ماء الجزيرة',lambda u,v:(.50*v*math.cos(2*pi*u),y+.50*v*math.sin(2*pi*u),Z+.05+.012*math.sin(v*22+3*math.sin(2*pi*u*3))),48,14,mat('ماء النهر','#1a8f98',.08)); sd=stone('صخرة',('#a9793f','#7a5128','#c99c5c'),3,6,.01)
    def isl(u,v): a=2*pi*u; f=1+.28*C.fb((math.cos(a)*1.3,math.sin(a)*1.3,v*2+3)); r=.34*(1-v)**.55*f; return (r*math.cos(a)*1.15-.05,y+r*math.sin(a)*.85,Z+.04+.34*v**1.25+.03*C.fb((a,v*3,1)))
    grid('جزيرة',isl,40,14,sd)
    top=Vector((-.10,y,Z+.34)); P=[top+Vector((.012*i+.0045*i*i,0,.092*i)) for i in range(9)]; tube('جذع',P,lambda t:.036-.014*t,mat('جذع','#5e3d22',.8),9); tip=P[-1]; gn=mat('سعف','#3f7a34',.55)
    for i in range(15):
        a=i*2.4; el=.9-.10*i; V=[]; L=.40; p=tip.copy(); e=el
        for k in range(7): u=k/6; w=.045*math.sin(pi*min(1,u*.95+.12)); d=Vector((math.cos(a),math.sin(a),0)); s=Vector((-math.sin(a),math.cos(a),0)); V+=[tuple(p-s*w-Vector((0,0,w*.5))),tuple(p),tuple(p+s*w-Vector((0,0,w*.5)))]; p=p+(d*math.cos(e)+Vector((0,0,math.sin(e))))*L/6; e-=.34
        obj('سعفة',V,[(3*k+j,3*k+j+1,3*k+j+4,3*k+j+3) for k in range(6) for j in (0,1)],gn,True)
    li=mat('نور العقل','#fff0c8',.4,0,14,'#ffd48a'); lathe('شمس العقل',[(.001,-.085),(.05,-.07),(.085,0),(.05,.07),(.001,.085)],li,(-.27,y-.02,Z+.86),20)
    for i in range(16): a=2*pi*i/16; r0,r1=.115,(.20 if i%2 else .26); tube('شعاع الشمس',[(-.27+r0*math.sin(a),y-.02,Z+.86+r0*math.cos(a)),(-.27+r1*math.sin(a),y-.02,Z+.86+r1*math.cos(a))],lambda t:.009-.006*t,m.br,5)
    tube('حامل الشمس',[(-.24,y+.02,Z+.10),(-.33,y+.05,Z+.36),(-.29,y+.03,Z+.60),(-.27,y,Z+.77)],.008,m.br,6)
    # قارب الغزالة: كوخ صغير وكتاب مفتوح على الشاطئ
    box('كتاب',.10,.24,y-.24,y-.14,Z+.14,Z+.155,mat('جلد0',BK[0],.5),.002); grid('صفحات',lambda u,v:(.105+.13*u,y-.235+.09*v,Z+.158+.020*abs(math.sin(2*pi*u))),14,2,mat('ورق','#e8d6ac',.85))
def s_geography(m,y):
    # قرص الإدريسي الفضي: خريطته كما رُسمت، والجنوب في الأعلى
    c=Z+.68; Ro=.56; sv=mat('فضة','#c9ccd2',.28,1); disc('قرص',0,y+.06,c,[(Ro+.05,-.05),(Ro+.065,-.01),(Ro+.05,.03),(Ro,.045),(Ro-.01,.02)],m.br); n='خريطة'
    if n not in M:
        t=mat(n,'#d8d4c8',.32,.55); nt=t.node_tree; W=nt.nodes.new; L=nt.links.new; uv=W('ShaderNodeUVMap'); uv.uv_map='UVMap'; im=W('ShaderNodeTexImage'); im.image=D.images.load(os.path.join(FW,'museum','photos','6074e0e9eb.webp'),check_existing=True); L(uv.outputs[0],im.inputs[0]); hs=W('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.75; hs.inputs['Value'].default_value=1.05; L(im.outputs[0],hs.inputs['Color']); b=nt.nodes['Principled BSDF']; L(hs.outputs[0],b.inputs['Base Color']); bw=W('ShaderNodeRGBToBW'); L(im.outputs[0],bw.inputs[0]); bu=W('ShaderNodeBump'); bu.inputs['Distance'].default_value=.004; L(bw.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal'])
    k=64; V=[(0,y+.035,c)]+[(Ro*math.sin(2*pi*i/k),y+.040,c+Ro*math.cos(2*pi*i/k)) for i in range(k)]; as_=453/1000; UV=[(.5,.5)]+[(.5+.5*math.sin(2*pi*i/k)*as_*1.0/1.0*.98,.5+.5*math.cos(2*pi*i/k)*.98) for i in range(k)]; obj('خريطة',V,[(0,(i+1)%k+1,i+1) for i in range(k)],M[n],False,UV)
    for i in range(36): a=2*pi*i/36; lathe_y(math.sin(a)*(Ro+.024),y+.022,c+math.cos(a)*(Ro+.024),.012,.010,sv)
    for x in (-1,1): tube('حامل',[(x*.20,y+.20,Z+.02),(x*.36,y+.10,Z+.16),(x*.46,y+.08,Z+.34)],.022,m.bd,8)
    box('مسند',-.34,.34,y-.05,y+.28,Z,Z+.045,m.wn,.012)
    # بوم عربي بشراع مثلث يعبر أمام القرص
    hx,hy,hz=-.17,y-.27,Z+.035
    def hull(u,v): x=-.30+.60*u; w=.075*math.sin(pi*min(1,u*.86+.10))**.7; a=pi*(v); sh=.05*(2*u-1)**2+.05*max(0,u-.8)*5*(u-.8); return (hx+x,hy+w*math.cos(a),hz+.105+sh-(.105)*math.sin(a)*(1-.35*(2*u-1)**4))
    grid('بدن السفينة',hull,22,10,m.wn); tube('حيزوم',[hull(1,.5),(hx+.38,hy,hz+.24)],.007,m.br,5); tube('صارية',[(hx+.03,hy,hz+.02),(hx+.07,hy,hz+.60)],.007,m.wn,6); tube('عارضة',[(hx+.31,hy,hz+.20),(hx-.24,hy,hz+.72)],.006,m.wn,6)
    A,B,E=Vector((hx+.31,hy,hz+.20)),Vector((hx-.24,hy,hz+.72)),Vector((hx-.25,hy-.02,hz+.17)); grid('شراع',lambda u,v:(lambda p:(p.x,p.y-.085*math.sin(pi*u)*math.sin(pi*min(1,v*1.1)),p.z))(A.lerp(B,u).lerp(E,v*.98)),14,12,mat('قماش','#f3e6c8',.9))
    grid('موج',lambda u,v:(-.42+.84*u,y-.40+.27*v,Z+.02+.016*math.sin(u*26+v*4)*math.sin(pi*v)),40,8,mat('ماء النهر','#1a8f98',.08))
def s_words(m,y):
    # دلّة تصبّ كلامًا: من القهوة خرجت coffee
    lathe('صينية',[(.50,Z),(.52,Z+.02),(.50,Z+.03),(.47,Z+.022)],m.br,(0,y,0),44); x=.10
    lathe('دلة',[(.15,Z+.03),(.165,Z+.05),(.13,Z+.07),(.175,Z+.16),(.185,Z+.24),(.15,Z+.35),(.085,Z+.45),(.075,Z+.53),(.105,Z+.60),(.115,Z+.63),(.10,Z+.65),(.075,Z+.70),(.03,Z+.78),(.012,Z+.81),(.030,Z+.845),(.012,Z+.88),(.004,Z+.96)],m.br,(x,y+.04,0),36)
    for z,q in ((.26,.186),(.45,.088),(.535,.080)): lathe('حلقة',[(q,Z+z-.010),(q+.009,Z+z),(q,Z+z+.010)],m.bd,(x,y+.04,0),36)
    o=Vector((x,y+.04,Z)); S=[(-.07,0,.44),(-.17,0,.50),(-.27,0,.60),(-.36,0,.635),(-.43,0,.615)]; V=[];F=[]
    for i,p in enumerate(S): w=[.055,.045,.034,.024,.010][i]; h=[.075,.060,.045,.028,.008][i]; V+=[tuple(o+Vector(p)+Vector((0,-w,h*.2))),tuple(o+Vector(p)+Vector((0,0,-h))),tuple(o+Vector(p)+Vector((0,w,h*.2)))]
    F=[(3*i+j,3*i+j+1,3*i+j+4,3*i+j+3) for i in range(4) for j in (0,1)]; obj('منقار',V,F,m.br,True); tube('يد',[tuple(o+Vector(p)) for p in ((.09,0,.58),(.20,0,.60),(.27,0,.50),(.26,0,.34),(.19,0,.22))],lambda t:.020-.006*t,m.br,8)
    wh=mat('خزف أبيض','#f1ead9',.14)
    for cx,cy in ((-.33,-.05),(-.18,-.24),(.33,-.20)): lathe('فنجان',[(.030,Z+.03),(.034,Z+.036),(.052,Z+.085),(.058,Z+.11),(.053,Z+.11),(.045,Z+.085),(.002,Z+.075)],wh,(cx,y+cy,0),22); lathe('قهوة',[(.049,Z+.092),(.001,Z+.093)],mat('قهوة','#2a1408',.15),(cx,y+cy,0),18)
    for i in range(26): a,q=R.uniform(0,6.28),R.uniform(.02,.12); c=(-.02+q*math.cos(a),y-.33+q*.5*math.sin(a),Z+.034+.012*(i%3)); lathe('حبة بن',[(.001,-.010),(.010,-.006),(.013,0),(.010,.006),(.001,.010)],mat('بن','#4a2410',.4),c,8)
    lathe('سكر',[(.10,Z+.03),(.085,Z+.10),(.05,Z+.22),(.012,Z+.28),(.001,Z+.285)],mat('سكر','#fbf6ea',.7),(.36,y+.16,0),24); 
SC=[s_math,s_medicine,s_astro,s_optics,s_translation,s_philosophy,s_geography,s_words]
def lights(props=False):
    S=bpy.context.scene; w=D.worlds.new('W'); S.world=w; w.use_nodes=True; b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); b.inputs[0].default_value=(.20,.30,.55,1); b.inputs[1].default_value=.12
    def area(p,t,e,c,sx,sy=None,shape='DISK'):
        l=D.lights.new('مساحة','AREA'); l.energy=e; l.color=c; l.shape=shape; l.size=sx
        if sy: l.size_y=sy
        o=D.objects.new('مساحة',l); p=G.x@Vector(p); t=G.x@Vector(t); o.location=p; o.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); return o
    G.x=Matrix.Identity(4); area((0,0,11.2),(0,0,0),620,(.92,.94,1),4.4)
    for i in range(N):
        G.x=Matrix.Rotation(i*ST,4,'Z'); o=area((0,AP-.21,5.52),(0,AP-1.0,7.6),95,(1,.62,.32),5.4,.05,'RECTANGLE'); spot((0,AP-1.5,5.0),(0,AP+.55,1.6),430,34,(1,.82,.58),.10); spot((0,AP-.0,4.05),(0,AP+.52,1.0),235,84,(1,.84,.62),.05); lamp(0,AP+1.45,.35,17,(1,.60,.28),.05); lamp(0,AP+.75,3.0,34,(1,.78,.50),.06)
        spot((2.2,AP-1.9,5.0),(2.32,AP,1.9),150,30,(1,.88,.70),.06); spot((-2.2,AP-1.9,5.0),(-2.32,AP,1.9),60,30,(1,.88,.70),.06)
def build(root=None,props=False):
    bpy.ops.wm.read_homefile(use_empty=True); M.clear(); R.seed(4); m=mats(); lights()
    G.x=Matrix.Identity(4); dome(m); center(m)
    for i in range(N):
        G.x=Matrix.Rotation(i*ST,4,'Z'); old=set(D.objects); bay(m,i==0)
        if i<8: plinth(m)
        if i:
            for o in set(D.objects)-old: o['grp']='skip'
        if props and i<8: G.grp='prop%d'%i; SC[i](m,AP+.52)
    G.x=Matrix.Identity(4)
