# غدير الشعراء: جزيرة حجر في وسط غدير، وأربع صخور رملية منحوتة، لكل شاعر صخرة تحكي عالمه. y إلى الأمام (باب المتنبي)
import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Vector, Matrix, noise as mn
pi=math.pi; HERE=os.path.dirname(os.path.abspath(__file__)); PIC=os.path.dirname(HERE)
D=bpy.data; WZ=-.025; R=random.Random(5)
def lin(h): h=h.lstrip('#'); return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (0,2,4)]
M={}
def mat(n,c,rough=.8,metal=0,emit=0,ec=None):
    if n in M: return M[n]
    m=D.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin(c),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*lin(ec or c),1); b.inputs['Emission Strength'].default_value=emit
    M[n]=m; return m
def stone(n,cs,scale=1.0,band=2.2,bump=.03,rough=.92,wob=.5):
    """حجر رملي: طبقات أفقية متموجة، وبقع، وحبيبات"""
    if n in M: return M[n]
    m=mat(n,cs[0],rough); nt=m.node_tree; N=lambda t,**k:(lambda q:[setattr(q,a,b) for a,b in k.items()] and q or q)(nt.nodes.new('ShaderNode'+t)); L=nt.links.new; b=nt.nodes['Principled BSDF']; tc=N('TexCoord'); sp=N('SeparateXYZ'); L(tc.outputs['Object'],sp.inputs[0])
    big=N('TexNoise'); big.inputs['Scale'].default_value=.55*scale; big.inputs['Detail'].default_value=6; L(tc.outputs['Object'],big.inputs['Vector'])
    a=N('Math',operation='MULTIPLY_ADD'); L(big.outputs[0],a.inputs[0]); a.inputs[1].default_value=wob; L(sp.outputs[2],a.inputs[2])
    cv=N('CombineXYZ'); mz=N('Math',operation='MULTIPLY'); L(a.outputs[0],mz.inputs[0]); mz.inputs[1].default_value=band; L(mz.outputs[0],cv.inputs[2])
    st=N('TexNoise'); st.inputs['Scale'].default_value=1.7; st.inputs['Detail'].default_value=7; st.inputs['Roughness'].default_value=.62; L(cv.outputs[0],st.inputs['Vector'])
    r=N('ValToRGB'); L(st.outputs[0],r.inputs[0]); e=r.color_ramp.elements; e[0].position=.30; e[0].color=(*lin(cs[1]),1); e[1].position=.72; e[1].color=(*lin(cs[2]),1); q=e.new(.5); q.color=(*lin(cs[0]),1)
    mu=N('TexNoise'); mu.inputs['Scale'].default_value=2.6*scale; mu.inputs['Detail'].default_value=9; L(tc.outputs['Object'],mu.inputs['Vector']); mr=N('MapRange'); L(mu.outputs[0],mr.inputs[0]); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.72; mr.inputs[4].default_value=1.18
    mx=N('Mix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1; L(r.outputs[0],mx.inputs[6]); L(mr.outputs[0],mx.inputs[7]); L(mx.outputs[2],b.inputs['Base Color'])
    fi=N('TexNoise'); fi.inputs['Scale'].default_value=14*scale; fi.inputs['Detail'].default_value=8; L(tc.outputs['Object'],fi.inputs['Vector']); ad=N('Math',operation='MULTIPLY_ADD'); L(st.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=1.6; L(fi.outputs[0],ad.inputs[2])
    bu=N('Bump'); bu.inputs['Distance'].default_value=bump; bu.inputs['Strength'].default_value=.8; L(ad.outputs[0],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal']); return m
def pic(n,f,sx,sz,c1,c2,ax=2,rough=.7):
    if n in M: return M[n]
    m=mat(n,c1,rough); nt=m.node_tree; N=nt.nodes.new; L=nt.links.new; tc=N('ShaderNodeUVMap'); tc.uv_map='UVMap'; t=N('ShaderNodeTexImage'); t.image=D.images.load(os.path.join(PIC,f),check_existing=True); t.image.colorspace_settings.name='Non-Color'
    mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sx,sz,1); L(tc.outputs['UV'],mp.inputs[0]); L(mp.outputs[0],t.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*lin(c1),1); mx.inputs[7].default_value=(*lin(c2),1); L(t.outputs[0],mx.inputs[0]); L(mx.outputs[2],nt.nodes['Principled BSDF'].inputs['Base Color']); return m
class G:                                   # موضع النحت الحالي: كل ما يُبنى يُدار إلى جهة شاعره
    x=Matrix.Identity(4); grp='near'
def obj(n,V,F,m,smooth=False,uv=None,x=None):
    me=D.meshes.new(n); me.from_pydata([tuple((x or G.x)@Vector(v)) for v in V],[],F); me.materials.append(m)
    if uv:
        u=me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            for li,vi in zip(p.loop_indices,p.vertices): u.data[li].uv=uv[vi]
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=D.objects.new(n,me); o['grp']=G.grp; bpy.context.scene.collection.objects.link(o); return o
def bevel(o,w=.012,s=2):
    m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=s; m.limit_method='ANGLE'; m.angle_limit=.6; return o
def box(n,x0,x1,y0,y1,z0,z1,m,bv=.012):
    V=[(x,y,z) for z in (z0,z1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]; o=obj(n,V,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m); return bevel(o,bv) if bv else o
def lathe(n,P,m,at=(0,0,0),k=14,smooth=True):
    V=[];F=[]
    for r,z in P: V+=[(at[0]+r*math.cos(2*pi*i/k),at[1]+r*math.sin(2*pi*i/k),at[2]+z) for i in range(k)]
    for j in range(len(P)-1): F+=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for i in range(k)]
    F.append(tuple(range(k))[::-1]); F.append(tuple((len(P)-1)*k+i for i in range(k))); return obj(n,V,F,m,smooth)
def extr(n,outer,holes,y0,y1,m,bv=.02):
    """شكل مرسوم على الواجهة (x,z) وله عمق"""
    cu=D.curves.new(n,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
    for P in [outer]+holes:
        s=cu.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=True
        for q,(x,z) in zip(s.points,P): q.co=(x,z,0,1)
    cu.extrude=(y1-y0)/2; t=D.objects.new('t',cu); bpy.context.scene.collection.objects.link(t); dg=bpy.context.evaluated_depsgraph_get(); me=D.meshes.new_from_object(t.evaluated_get(dg)); D.objects.remove(t)
    me.transform(G.x@Matrix.Translation((0,(y0+y1)/2,0))@Matrix.Rotation(pi/2,4,'X')); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(m); o=D.objects.new(n,me); o['grp']=G.grp; bpy.context.scene.collection.objects.link(o); return bevel(o,bv,2) if bv else o
def arch(w,spring,d=0,z0=0,n=14):
    """عقد مدبب نصف عرضه w، موسّع بمقدار d"""
    r=w*1.35; cx=w-r; a1=math.acos(-cx/r); rr=r+d; P=[(w+d,z0)]+[(cx+rr*math.cos(a1*i/n*1.0),spring+rr*math.sin(a1*i/n)) for i in range(n+1)]; P=[p for p in P if p[0]>=0]; top=(0,spring+math.sqrt(max(rr*rr-cx*cx,0))); P[-1]=top; return P+[(-x,z) for x,z in P[-2::-1]]
def tube(n,P,r,m,k=6):
    P=[Vector(p) for p in P]; V=[]
    for i,p in enumerate(P):
        d=(P[min(len(P)-1,i+1)]-P[max(0,i-1)]).normalized(); a=d.orthogonal().normalized(); b=d.cross(a); q=r(i/(len(P)-1)) if callable(r) else r; V+=[tuple(p+a*q*math.cos(2*pi*j/k)+b*q*math.sin(2*pi*j/k)) for j in range(k)]
    F=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(P)-1) for j in range(k)]; F+=[tuple(range(k))[::-1],tuple((len(P)-1)*k+j for j in range(k))]; return obj(n,V,F,m,True)
def grid(n,f,nu,nv,m,uv=True,smooth=True):
    V=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; k=nu+1; return obj(n,V,[(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(nv) for i in range(nu)],m,smooth,[(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)] if uv else None)
def lamp(x,y,z,e,c=(1,.52,.2),r=.09,name='نور'):
    l=D.lights.new(name,'POINT'); l.energy=e; l.color=c; l.shadow_soft_size=r; o=D.objects.new(name,l); o.location=G.x@Vector((x,y,z)); bpy.context.scene.collection.objects.link(o)
def spot(p,t,e,ang,c=(1,.6,.3),r=.1):
    l=D.lights.new('كشاف','SPOT'); l.energy=e; l.color=c; l.spot_size=math.radians(ang); l.spot_blend=.9; l.shadow_soft_size=r; o=D.objects.new('كشاف',l); p=G.x@Vector(p); t=G.x@Vector(t); o.location=p; o.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
fb=lambda p,o=4: sum(mn.noise(Vector(p)*2**i)/2**i for i in range(o))
def lantern(x,y,z,s=1,e=9):
    br=mat('نحاس','#8a5a24',.35,1); lathe('قاعدة',[(.10*s,0),(.12*s,.03*s),(.07*s,.07*s)],br,(x,y,z),8,False); lathe('زجاج',[(.065*s,.07*s),(.092*s,.17*s),(.07*s,.31*s)],mat('ضوء','#ffd8a0',.4,0,14,'#ffab52'),(x,y,z),8); lathe('غطاء',[(.11*s,.30*s),(.05*s,.42*s),(.015*s,.47*s),(.022*s,.50*s),(.002,.53*s)],br,(x,y,z),8,False)
    for i in range(4): a=pi/4+i*pi/2; tube('ضلع',[(x+.075*s*math.cos(a),y+.075*s*math.sin(a),z+.06*s),(x+.105*s*math.cos(a),y+.105*s*math.sin(a),z+.18*s),(x+.08*s*math.cos(a),y+.08*s*math.sin(a),z+.31*s)],.006*s,br,4)
    if e: lamp(x,y,z+.62*s,e*.5,r=.06); lamp(x+.0,y,z+.2*s,e*.5,r=.12*s)

# ═════════ الأرض ═════════
ROT=[0,-pi/2,pi,pi/2]
def near_way(x,y):                          # البعد عن أقرب ممر
    return min(abs(x) if abs(y)>abs(x) else 9,abs(y) if abs(x)>=abs(y) else 9)
def ground(x,y):
    r=math.hypot(x,y); a=math.atan2(y,x); sh=6.5+.45*mn.noise(Vector((math.cos(a)*2.1,math.sin(a)*2.1,3)))+.22*mn.noise(Vector((math.cos(a)*6,math.sin(a)*6,8)))
    fire=math.exp(-((a-pi/4+pi)%(2*pi)-pi)**2/.085); cove=math.exp(-((a-3*pi/4+pi)%(2*pi)-pi)**2/.09); sh+=-1.75*fire+1.25*cove
    t=min(1,max(0,(r-sh+.55)/1.3)); z=-.62+.70*t*t*(3-2*t); z+=.05*fb((x*.8,y*.8,1))*t*(1-fire*.9)
    f=min(1,max(0,(r-11)/26)); f=f*f*(3-2*f); du=0
    if f>0:
        q=mn.noise(Vector((x*.021+3,y*.021,0)))*1.0; s=(x*.052+y*.034+q*2.2)%1.0; ridge=(s/.68 if s<.68 else (1-s)/.32); du=f*(1.0+7.5*ridge**1.35*(.55+.6*mn.noise(Vector((x*.012,y*.012,5))))+r*.012)
        w=near_way(x,y); du*=1-.72*math.exp(-(w/(3+r*.16))**2)*(1 if r<90 else .3)
    return z+max(0,du)
def land():
    G.x=Matrix.Identity(4); G.grp='land'; sand=stone('رمل',('#c98f5c','#b97c4b','#dba673'),.5,.0,.012,.95,0); nt=sand.node_tree; b=nt.nodes['Principled BSDF']          # تموجات الريح
    N=nt.nodes.new; L=nt.links.new; tc=N('ShaderNodeTexCoord'); w=N('ShaderNodeTexWave'); w.inputs['Scale'].default_value=2.1; w.inputs['Distortion'].default_value=5.5; w.inputs['Detail'].default_value=3; w.inputs['Detail Scale'].default_value=.7; mp=N('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,.6); L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],w.inputs[0]); bu=N('ShaderNodeBump'); bu.inputs['Distance'].default_value=.045; bu.inputs['Strength'].default_value=.55; L(w.outputs[1],bu.inputs['Height']); L(bu.outputs[0],b.inputs['Normal'])
    RR=[4.2+i*.22 for i in range(24)]; q=RR[-1]
    while q<420: q*=1.075; RR.append(q)
    K=168; V=[]; 
    for r in RR:
        for i in range(K): a=2*pi*i/K; x,y=r*math.cos(a),r*math.sin(a); V.append((x,y,ground(x,y)))
    F=[(j*K+i,(j+1)*K+i,(j+1)*K+(i+1)%K,j*K+(i+1)%K) for j in range(len(RR)-1) for i in range(K)]; obj('رمال',V,F,sand,True)
SAND=('#c4824f','#94552f','#dfa671')
def rock(cx,cy,r,h,seed,m=None,lean=0,nu=60,nv=44,sq=1.0,z0=None):
    """صخرة نحتتها الريح: طبقات تبرز وتغور، وقمة مستديرة"""
    m=m or stone('صخر',SAND,.8,2.0,.05); rr=[mn.noise(Vector((seed*3.1,k*.9,7))) for k in range(60)]
    def f(u,v):
        a=2*pi*u; t=v; z=h*(1-(1-t)**1.6) if t<1 else h; c,s=math.cos(a),math.sin(a); prof=(1-max(0,(t-.62)/.38)**2.4)**.5 if t>.62 else 1+.18*(1-t/.62)**2
        lay=z*2.6; k=int(lay); fr=lay-k; fr=min(1,max(0,(fr-.55)/.45)); e=rr[k%60]*(1-fr)+rr[(k+1)%60]*fr; ck=abs(mn.noise(Vector((c*2.3*r+seed*2,s*2.3*r,z*.16)))); ck=max(0,1-ck/.10)*.24+max(0,1-abs(mn.noise(Vector((c*5*r+seed,s*5*r,z*.5+3))))/.08)*.07; n=fb((c*1.1*r*.5+seed,s*1.1*r*.5,z*.35),4); q=r*prof*(1+.30*n)+(.30*e+.05*fb((c*4*r+seed,s*4*r,z*2.4),3)-ck)*min(1,r)*(1-t**6); q=max(.02,q) if t<1 else .0
        return (cx+c*q*sq+lean*z,cy+s*q,(ground(cx,cy)-.5 if z0 is None else z0)+z)
    return grid('صخرة',f,nu,nv,m,False)

# ═════════ الجزيرة والممرات ═════════
def island():
    G.x=Matrix.Identity(4); G.grp='near'; st=[stone(f'بلاط{i}',c,1.3,1.4,.012,.72,1.2) for i,c in enumerate((('#cfa77c','#b88d62','#e2c39a'),('#c39a70','#a67c55','#d9b68c'),('#d9b78e','#c19a6f','#ead0a8')))]; dark=stone('حجر داكن',('#6d4a33','#523524','#86603f'),1.2,1.5,.02,.8); br=mat('نحاس مصقول','#c08a3c',.28,1)
    def wedge(r0,r1,a0,a1,z,m,n=7):
        V=[]; 
        for zz in (z-.16,z):
            for r in (r0,r1): V+=[(r*math.cos(a0+(a1-a0)*i/n),r*math.sin(a0+(a1-a0)*i/n),zz) for i in range(n+1)]
        k=n+1; F=[]
        for i in range(n): F+=[(2*k+i,3*k+i,3*k+i+1,2*k+i+1),(i,2*k+i,2*k+i+1,i+1),(k+i,k+i+1,3*k+i+1,3*k+i)]
        F+=[(0,k,3*k,2*k),(n,2*k+n,3*k+n,k+n)]; bevel(obj('بلاطة',V,F,m),.010,2)
    lathe('قاعدة الجزيرة',[(2.40,-.9),(2.46,-.30),(2.50,-.10),(2.47,-.03),(2.3,-.028)],dark,(0,0,0),72)
    for r0,r1,k,ph in ((.60,1.20,8,.2),(1.30,1.86,14,0),(1.885,2.52,20,.12)):
        for i in range(k): g=.008/r0; a=ph+2*pi*i/k; wedge(r0+.004,r1-.004,a+g,a+2*pi/k-g,R.uniform(-.004,.003),R.choice(st),5)
    lathe('حلقة نحاس',[(1.205,-.02),(1.205,.002),(1.295,.002),(1.295,-.02)],br,(0,0,0),72,False); lathe('حلقة نحاس',[(.555,-.02),(.555,.002),(.597,.002),(.597,-.02)],br,(0,0,0),48,False)
    lathe('قرص',[(.55,-.05),(.55,-.001),(.001,-.001)],stone('رخام داكن',('#24434a','#17323a','#3a6468'),1.5,1.2,.004,.35),(0,0,0),48,False)
    for i in range(16):                    # نجمة نحاس من ثمانية رؤوس
        a=2*pi*i/16; 
        if i%2==0: b=a+pi/16*2; V=[(0,0,.0025),(.27*math.cos(a-pi/8),.27*math.sin(a-pi/8),.0025),(.50*math.cos(a),.50*math.sin(a),.0025),(.27*math.cos(a+pi/8),.27*math.sin(a+pi/8),.0025)]; c=.86; obj('نجمة',[V[1],V[2],V[3],(V[3][0]*c,V[3][1]*c,.0025),(V[2][0]*c,V[2][1]*c,.0025),(V[1][0]*c,V[1][1]*c,.0025)],[(0,1,4,5),(1,2,3,4)],br)
    for q in ROT:
        G.x=Matrix.Rotation(q,4,'Z'); G.grp='path'; y=2.56
        while y<6.9: d=R.uniform(.50,.62); z=R.uniform(-.006,.002); s=R.uniform(-.03,.03); m=R.choice(st); j=R.uniform(-.2,.2); box('ممر',-.80+s,j-.006,y,y+d-.014,-.22-.055,z-.055,m,.014); box('ممر',j+.006,.80+s,y,y+d-.014,-.22-.055,z-.055+R.uniform(-.003,.003),R.choice(st),.014); y+=d
        G.grp='near'
        for s in (-1,1):
            for y in (3.35,5.95): box('حجر الفانوس',s*.98-.14,s*.98+.14,y-.14,y+.14,-.9,.05,dark,.02); lantern(s*.98,y,.05,1.0,16)
    G.x=Matrix.Rotation(-3*pi/4,4,'Z')          # منصة باب العودة
    for i in range(3):
        for j in range(3): box('منصة',-1.35+i*.9+.006,-.45+i*.9-.006,2.2+j*.62+.006,2.82+j*.62-.006,-.22,R.uniform(-.006,.0),R.choice(st),.014)
    box('جسم المنصة',-1.28,1.28,2.2,4.02,-.9,-.19,dark,0)

# ═════════ بوابات الشعراء ═════════
def crag(x0,x1,h,y,seed,m):                 # كتف الصخرة الطبيعية حول النحت
    for s,(a,b) in ((-1,(x0,x1)),(1,(x0,x1))):
        rock_at=(s*(a+b)/2,y+.7); p=G.x@Vector((rock_at[0],rock_at[1],0)); g=G.x; G.x=Matrix.Identity(4); rock(p.x,p.y,(b-a)/2*1.12,h*(1 if s<0 else .86),seed+s,m,0,56,44); G.x=g
def facade(i,cs,H=5.4,W=2.55,sp=2.15,w=1.06,crown=None):
    """وجه منحوت: كتلة فيها عقد، وأطر متراجعة، وأفاريز"""
    G.x=Matrix.Rotation(ROT[i],4,'Z'); G.grp='gates'; m=stone(f'واجهة{i}',cs,1.0,1.7,.022,.88,.35); y=7.05
    T=H-1.0; ed=[(W,0),(W-.05,1.6),(W-.10,H*.7),(W-.13,T)]; extr('وجه',ed+[(-a,b) for a,b in ed[::-1]],[arch(w,sp,0,-.02)],y,y+1.9,m,.03)
    for d0,d1,p in ((.02,.15,.10),(.19,.27,.055)): extr('إطار العقد',arch(w,sp,d1,0),[arch(w,sp,d0,-.01)],y-p,y+.05,m,.018)
    for s in (-1,1):                          # عمودان بتاجين نبطيين
        x=s*(W-.52); box('قاعدة عمود',x-.27,x+.27,y-.24,y+.05,0,.26,m,.02); box('عمود',x-.20,x+.20,y-.17,y+.05,.26,H-1.62,m,.03)
        for k,(e,z,hh) in enumerate(((.21,0,.07),(.26,.07,.09),(.34,.16,.12),(.29,.28,.05))): box('تاج',x-e,x+e,y-.17-(e-.2),y+.05,H-1.62+z,H-1.62+z+hh,m,.015)
    z=H-1.28
    for e,p,hh in ((0,.20,.10),(.05,.29,.09),(.10,.36,.07)): box('إفريز',-W-e+.04,W+e-.04,y-p,y+.05,z,z+hh,m,.015); z+=hh+.004
    box('عتبة',-w-.35,w+.35,y-.12,y+2.0,-.3,.0,m,.02); return m,y,H,W
def merlons(m,y,z,W,n,s=1.0):
    d=2*W/n
    for k in range(n):
        x=-W+d*(k+.5)
        for j in range(3): e=d*(.44-.13*j)*s; box('شرفة',x-e,x+e,y,y+.42,z+j*.17*s,z+(j+1)*.17*s+.002,m,.012)
def gate_mutanabbi():
    m,y,H,W=facade(0,('#b97a4a','#8d512d','#d39a67'),5.75); iron=mat('حديد','#6f7480',.35,1); wood=stone('خشب',('#5b3a20','#3d2513','#7a5230'),3,.6,.006,.7); br=mat('نحاس','#8a5a24',.35,1); red=mat('أحمر','#8c1a20',.8)
    merlons(m,y-.24,H-1.02,W+.02,7,1.15); merlons(m,y+1.3,H-1.02,W+.02,7,1.15); crag(2.2,4.6,6.1,y,11,m)
    for s in (-1,1):
        for k in range(3): x=s*(1.86+.13*k); tube('رمح',[(x+s*.05,y-.36-.05*k,.0),(x-s*.10,y-.20,3.0-.12*k)],.016,wood,6); tube('سنان',[(x-s*.10,y-.20,3.0-.12*k),(x-s*.108,y-.19,3.12-.12*k),(x-s*.115,y-.185,3.28-.12*k)],lambda t:.034*(1-t)+.001 if t>.3 else .02,iron,6)
        o=lathe('ترس',[(.001,.10),(.07,.095),(.09,.06),(.30,.03),(.36,0),(.35,-.015),(.001,-.01)],br,(0,0,0),24); o.data.transform(G.x@Matrix.Translation((s*2.0,y-.46,.52))@Matrix.Rotation(1.25,4,'X')@G.x.inverted())
        o=lathe('حد الترس',[(.33,.02),(.37,.02),(.375,-.012),(.34,-.02)],iron,(0,0,0),24); o.data.transform(G.x@Matrix.Translation((s*2.0,y-.46,.52))@Matrix.Rotation(1.25,4,'X')@G.x.inverted())
        grid('راية',lambda u,v,s=s:(s*(W-.52)+(u-.5)*.34,y-.40-.03*math.sin(v*5+u*3),H-1.42-1.75*v-(.18*(1-abs(2*u-1)) if v>.99 else 0)),6,12,pic('راية مطرزة','mus-girih.png',1,4,'#7c141b','#d9a441'))
        spot((s*1.9,y-1.5,.1),(s*1.7,y,3.6),150,70)
    lamp(0,y+.9,2.7,60); spot((0,y+3,.4),(0,y+1,2.6),40,90)
def gate_imru():
    m,y,H,W=facade(1,('#a9673f','#7d4426','#c98d5c'),5.55,2.35,1.95,1.02); crag(2.05,4.9,5.4,y,23,m); g0=G.x; q0=[g0@Vector((dx,y+.9,0)) for dx in (-1.2,.35,1.5)]; G.x=Matrix.Identity(4); [rock(a.x,a.y,rr,hh,sd,m,0,40,20,1,H-1.35) for a,rr,hh,sd in zip(q0,(1.25,1.35,1.0),(1.15,1.55,.9),(61,64,67))]; G.x=g0; wood=stone('خشب',('#5b3a20','#3d2513','#7a5230'),3,.6,.006,.7); hair=stone('شعر أسود',('#2b221c','#191310','#3d3129'),3,5,.01,.97); sadu=pic('سدو','sadu.png',6,1,'#4c0f15','#efe0bf'); rope=mat('حبل','#b89a6a',.9)
    def roof(u,v): x=(u-.5)*6.2; yy=y-.05-2.25*v; e=abs(2*u-1); return (x,yy,3.62-.95*v**1.2-.34*math.sin(pi*v)-.55*e*e*v-.20*math.sin(pi*min(1,abs(math.sin(u*pi*2))))*v)
    grid('بيت الشعر',roof,40,14,hair); grid('حاشية',lambda u,v:(lambda p:(p[0],p[1]-.02,p[2]-.26*v))(roof(u,1)),40,1,sadu)
    for u in (.04,.34,.66,.96):
        x,yy,z=roof(u,1); tube('عمود البيت',[(x,yy+.03,-.5 if abs(x)>1 else 0),(x,yy+.03,z+.04)],.04,wood,8); s=1 if u>.5 else -1; abs(u-.5)>.3 and tube('طنب',[(x,yy,z),(x+s*.5,yy-.55,z*.5-.1),(x+s*1.0,yy-1.1,-.25)],.010,rope,5)
    for s in (-1,1):                             # أطلال: حجارة دار دارسة
        for k in range(9): a=R.uniform(0,1); q=R.uniform(.10,.24); x=s*(1.7+a*1.6); yy=y-.75+R.uniform(-.3,.5); box('طلل',x-q,x+q,yy-q*.7,yy+q*.7,-.1,q*R.uniform(.5,1.4),m,.03)
        lantern(s*.62,y-1.7,2.02 if False else .0,.9,10); spot((s*1.6,y-2.6,.3),(s*1.2,y,2.4),110,80)
    lamp(0,y-.9,2.35,46); lamp(0,y+.9,2.4,45)
def gate_nuwas():
    m,y,H,W=facade(2,('#cba071','#a87c50','#e3c093'),5.75,2.5,2.1,1.08); crag(2.2,4.7,5.0,y,37,stone('صخر',SAND,.8,2.0,.05)); tile=pic('زليج فيروزي','zellige.png',10,1,'#0d6f74','#f0e3c0',2,.25); teal=stone('قاشاني',('#12787a','#0b5a60','#2c9a94'),2,3,.004,.22); gold=mat('ذهب','#d19a3e',.25,1); leaf=stone('ورق',('#3d6a30','#28491f','#5f8b41'),4,4,.01,.8)
    P0,P1=arch(1.08,2.1,.30,0),arch(1.08,2.1,.52,0); n=len(P0); V=[(a,y-.07,b) for a,b in P0]+[(a,y-.07,b) for a,b in P1]; obj('زليج العقد',V,[(k,k+1,n+k+1,n+k) for k in range(n-1)],tile,False,[(k/(n-1),0) for k in range(n)]+[(k/(n-1),1) for k in range(n)])
    obj('زليج الإفريز',[(-W+.8,y-.02,H-1.52),(W-.8,y-.02,H-1.52),(W-.8,y-.02,H-1.32),(-W+.8,y-.02,H-1.32)],[(0,1,2,3)],tile,False,[(0,0),(1,0),(1,1),(0,1)])
    lathe('رقبة القبة',[(1.15,0),(1.15,.35),(1.22,.40),(1.22,.46)],m,(0,y+.95,H-1.02),40); lathe('قبة',[(1.16,.46),(1.24,.75),(1.16,1.12),(.92,1.48),(.55,1.76),(.18,1.95),(.04,2.05)],teal,(0,y+.95,H-1.02),48); [lathe('قبيبة',[(.30,0),(.30,.10),(.33,.12),(.35,.26),(.27,.46),(.10,.60),(.015,.66),(.02,.78),(.002,.86)],teal,(sx*(W-.40),y+.12,H-1.02),24) for sx in (-1,1)]; lathe('هلال',[(.03,2.0),(.07,2.12),(.02,2.2),(.05,2.28),(.004,2.45)],gold,(0,y+.95,H-1.02),12)
    for s in (-1,1):
        lathe('أصيص',[(.18,0),(.27,.25),(.30,.42),(.33,.46),(.27,.47),(.24,.40)],teal,(s*1.95,y-.62,0),20); tube('جذع نارنج',[(s*1.95,y-.62,.35),(s*1.93,y-.60,.95)],.035,stone('خشب',('#5b3a20','#3d2513','#7a5230'),3,.6,.006,.7),6)
        def leafs(u,v,s=s): a=2*pi*u; t=pi*v; q=.42*(1+.22*fb((math.cos(a)*2+s,math.sin(a)*2,t*2),3)); return (s*1.93+q*math.sin(t)*math.cos(a),y-.60+q*math.sin(t)*math.sin(a),1.28+q*math.cos(t))
        grid('نارنج',leafs,20,14,leaf,False)
        for k in range(9): a,b=R.uniform(0,6.28),R.uniform(.6,2.3); lathe('ثمرة',[(.002,-.045),(.045,0),(.002,.045)],mat('برتقال','#e07a1c',.5),(s*1.93+.42*math.sin(b)*math.cos(a),y-.60+.42*math.sin(b)*math.sin(a),1.28+.42*math.cos(b)),8)
        spot((s*1.7,y-1.6,.1),(s*1.6,y,3.4),120,75)
    lamp(0,y+.9,2.8,60)
def gate_shawqi():
    m,y,H,W=facade(3,('#d2ad7f','#b78e60','#e8cba0'),5.95,2.6,2.2,1.08); crag(2.3,4.8,5.6,y,51,stone('صخر',SAND,.8,2.0,.05)); red=stone('أبلق',('#8f4a31','#743823','#a96245'),1.5,2,.01,.85); wood=stone('خشب مشربية',('#6a4022','#4a2a14','#8a5a34'),4,1,.005,.6); glow=mat('ضوء المشربية','#ffc070',.5,0,3.2,'#ff9a45')
    A0,A1=arch(1.08,2.2,.02,0,18),arch(1.08,2.2,.30,0,18)                          # صنج العقد: أحمر وعاجي
    for k in range(0,len(A0)-1,2):
        a,b,c,d=A0[k],A0[k+1],A1[k+1],A1[k]; V=[(p[0],yy,p[1]) for yy in (y-.13,y+.02) for p in (a,b,c,d)]; bevel(obj('صنجة',V,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],red),.008,1)
    for k in range(5): z=.45+k*.62; [box('أبلق',s*(W-.02)-(.0 if s<0 else .0)-.10,s*(W-.02)+.10,y-.03,y+1.2,z,z+.31,red,.012) for s in (-1,1)]
    for s in (-1,1):                              # مشربيتان بارزتان
        x=s*1.62; z=3.0 if False else 2.55; box('كابولي',x-.30,x+.30,y-.42,y,z-.12,z,wood,.015); box('سقف مشربية',x-.34,x+.34,y-.46,y,z+1.02,z+1.12,wood,.015); box('ضوء',x-.24,x+.24,y-.30,y-.27,z+.04,z+.98,glow,0)
        for k in range(8): q=x-.27+.54*k/7; box('قائم',q-.009,q+.009,y-.405,y-.38,z,z+1.02,wood,0)
        for k in range(13): q=z+.02+1.0*k/12; box('عارضة',x-.28,x+.28,y-.40,y-.385,q-.009,q+.009,wood,0)
        for xx in (x-.29,x+.29): box('ركن',xx-.02,xx+.02,y-.42,y,z,z+1.04,wood,.006)
        px=s*2.05; tube('عمود الغاز',[(px,y-1.0,0),(px,y-1.0,2.15)],lambda t:.045-.018*t,mat('حديد أسود','#1d2024',.4,1),8); lathe('قاعدة الغاز',[(.13,0),(.14,.06),(.08,.14),(.06,.30)],mat('حديد أسود','#1d2024',.4,1),(px,y-1.0,0),12); lantern(px,y-1.0,2.15,.95,22); spot((s*1.6,y-1.7,.1),(s*1.5,y,3.6),110,75)
    for k in range(4): box('درجة علوية',-W+.10+k*.52,W-.10-k*.52,y-.05,y+1.0,H-1.0+k*.26,H-1.0+(k+1)*.26,m if k%2 else red,.02)
    lamp(0,y+.9,2.9,60)

# ═════════ حول الغدير ═════════
def shore():
    G.x=Matrix.Rotation(-pi/4,4,'Z'); G.grp='near'; dk=stone('حجر داكن',('#6d4a33','#523524','#86603f'),1.2,1.5,.02,.8); wood=stone('خشب',('#5b3a20','#3d2513','#7a5230'),3,.6,.006,.7); red=stone('وسادة',('#8e1f22','#6a1216','#a83a34'),3,5,.006,.95); br=mat('نحاس مصقول','#c08a3c',.28,1); cy=5.8; gz=ground(4.1,4.1)
    for k in range(11): a=2*pi*k/11; q=R.uniform(.09,.13); lathe('حجر النار',[(.7*q,-.04),(q,q*.4),(.7*q,q*1.1),(.1*q,q*1.35)],dk,(.46*math.cos(a),cy+.46*math.sin(a),gz-.02),7,True)
    for k in range(6): a=2*pi*k/6+.3; tube('حطب',[(.36*math.cos(a),cy+.36*math.sin(a),gz+.03),(.03*math.cos(a),cy+.03*math.sin(a),gz+.30)],.035,mat('فحم','#1a1210',.95),7)
    lathe('جمر',[(.26,0),(.20,.07),(.001,.09)],mat('جمر','#ff7a2a',.9,0,9,'#ff5a14'),(0,cy,gz-.01),12); lamp(0,cy-.1,gz+.55,150,(1,.42,.12),.22); lamp(0,cy,gz+1.3,60,(1,.45,.15),.3)
    rug=pic('سدو أرض','sadu.png',1.4,3,'#5a1218','#efe0bf')
    for s in (-1,1):
        grid('بساط',lambda u,v,s=s:(lambda x,yy:(x,yy,ground(*(G.x@Vector((x,yy,0)))[:2])+.030+.006*math.sin(v*9)))(s*(.95+1.05*u),cy-.55+2.3*v),8,16,rug)
        for k in range(3): x=s*2.12; yy=cy-.25+k*.72; o=box('مسند',-.17,.17,-.32,.32,0,.30,red,.08); o.data.transform(G.x@Matrix.Translation((x,yy,ground(*(G.x@Vector((x,yy,0)))[:2])+.02))@Matrix.Rotation(R.uniform(-.12,.12),4,'Z')@G.x.inverted()); [setattr(q,'segments',4) for q in o.modifiers]
    lathe('دلة',[(.075,0),(.095,.05),(.05,.15),(.045,.19),(.075,.25),(.07,.26),(.02,.33),(.004,.37)],br,(-.62,cy-.42,gz+.02),14); tube('بلبلة',[(-.56,cy-.45,gz+.20),(-.48,cy-.49,gz+.25),(-.43,cy-.52,gz+.235)],.012,br,5)
    lathe('صينية',[(.26,.0),(.28,.03),(.27,.035),(.001,.012)],br,(.66,cy-.42,gz+.03),24)
    for k in range(4): a=k*1.57; lathe('فنجان',[(.02,0),(.034,.045),(.03,.045),(.015,.01)],mat('خزف','#f3ead8',.3),(.66+.13*math.cos(a),cy-.42+.13*math.sin(a),gz+.045),10)
    # الصخور بين البوابات، ومن بينها تُرى الكثبان
    G.x=Matrix.Identity(4); G.grp='rock'
    for a,r,q,h,s in ((45,11.6,1.9,4.2,2),(33,13.5,2.4,6.4,3),(60,14.4,2.0,3.4,4),(135,12.8,2.3,5.6,6),(121,14.5,1.6,3.0,7),(150,13.0,1.5,2.6,8),(225,9.3,1.9,4.7,9),(212,10.8,1.8,3.4,10),(240,10.6,1.5,2.9,12),(-45,13.0,2.5,6.2,13),(-60,14.0,1.8,3.6,14),(-30,14.6,1.7,3.0,15)):
        t=math.radians(a); rock(r*math.cos(t),r*math.sin(t),q,h,s)
    for a,r,q,h,s in ((20,74,11,24,31),(75,95,15,30,32),(108,82,9,20,33),(160,90,17,26,34),(196,70,8,17,35),(250,100,18,34,36),(292,84,10,22,37),(335,92,14,28,38)):
        t=math.radians(a); rock(r*math.cos(t),r*math.sin(t),q,h,s,None,0,26,16)
    for k in range(46):                          # حصى الشاطئ
        a=R.uniform(0,2*pi); r=R.uniform(6.4,8.6); x,y=r*math.cos(a),r*math.sin(a)
        if near_way(x,y)<1.25: continue
        q=R.uniform(.07,.30); s=R.uniform(0,99); z0=ground(x,y)
        grid('حصاة',lambda u,v:(lambda A,T:(lambda f:(x+q*f*math.sin(T)*math.cos(A),y+q*f*.8*math.sin(T)*math.sin(A),z0+q*.55*f*math.cos(T)))(1+.25*fb((math.cos(A)+s,math.sin(A),T),3)))(2*pi*u,pi*v),10,7,stone('صخر',SAND,.8,2.0,.05),False)
    G.grp='reed'; rd=stone('قصب',('#6f7a3a','#4b5a26','#9a9550'),4,3,.004,.8)
    for ca,cr,n in ((118,7.1,34),(152,7.0,30),(204,6.7,34),(236,6.6,30),(-20,6.9,16),(72,6.9,16),(20,7.0,14)):
        for k in range(n):
            a=math.radians(ca)+R.gauss(0,.045); r=cr+R.gauss(0,.22); x,y=r*math.cos(a),r*math.sin(a)
            if near_way(x,y)<1.0: continue
            h=R.uniform(.7,1.7); t=R.uniform(0,6.28); b=R.uniform(.05,.35)*h; w=.014; z=ground(x,y)-.05; dx,dy=math.cos(t),math.sin(t); V=[]
            for j in range(4): u=j/3; c=(x+dx*b*u*u,y+dy*b*u*u,z+h*u*(1-.15*u*b)); e=w*(1-u*.92); V+=[(c[0]-dy*e,c[1]+dx*e,c[2]),(c[0]+dy*e,c[1]-dx*e,c[2])]
            obj('قصبة',V,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(3)],rd,True)

def sky():
    S=bpy.context.scene; w=D.worlds.new('W'); S.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); N=lambda t:nt.nodes.new('ShaderNode'+t); L=nt.links.new; g=N('TexCoord'); q=N('SeparateXYZ'); L(g.outputs['Generated'],q.inputs[0]); r=N('ValToRGB'); L(q.outputs[2],r.inputs[0]); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.34,.17,.14,1); e[1].position=1; e[1].color=(.018,.035,.115,1)
    for p,c in ((.10,(.26,.13,.18)),(.28,(.085,.075,.20)),(.55,(.03,.05,.16))): k=e.new(p); k.color=(*c,1)
    d=N('VectorMath'); d.operation='DOT_PRODUCT'; L(g.outputs['Generated'],d.inputs[0]); d.inputs[1].default_value=Vector((.70,.70,.06)).normalized(); mr=N('MapRange'); L(d.outputs['Value'],mr.inputs[0]); mr.inputs[1].default_value=.35; mr.inputs[2].default_value=1; pw=N('Math'); pw.operation='POWER'; L(mr.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=2.6
    ad=N('Mix'); ad.data_type='RGBA'; ad.blend_type='ADD'; L(pw.outputs[0],ad.inputs[0]); L(r.outputs[0],ad.inputs[6]); ad.inputs[7].default_value=(1.5,.52,.16,1); b=N('Background'); b.inputs[1].default_value=.9; L(ad.outputs[2],b.inputs[0]); o=N('OutputWorld'); L(b.outputs[0],o.inputs[0])
    for d,e,c,an in (((.7,.7,.13),1.5,(1,.46,.20),14),((-.786,-.42,.453),.42,(.50,.66,1),2)):
        l=D.lights.new('قمر','SUN'); l.energy=e; l.color=c; l.angle=math.radians(an); o=D.objects.new('قمر',l); o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); S.collection.objects.link(o)

def build(root=None):
    bpy.ops.wm.read_homefile(use_empty=True); M.clear(); R.seed(5); sky(); land(); island(); gate_mutanabbi(); gate_imru(); gate_nuwas(); gate_shawqi(); shore()
