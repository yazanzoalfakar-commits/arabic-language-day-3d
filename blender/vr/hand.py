# يد الزائر في النظارة: تُنحت من معادلات مسافة، ثم تُربط بمفاصل WebXR الخمسة والعشرين. تُصدَّر اليمنى، واليسرى مرآتها في الموقع
# blender -b --factory-startup --python hand.py -- <hand.bin> <hand.json> [معاينة.png]
import bpy, bmesh, sys, json, math, struct, numpy as np
import openvdb as vdb
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]
# الكف إلى أسفل، والأصابع نحو -ع، والإبهام نحو -س. بالمتر، والمعصم في الأصل
J={'wrist':(0,0,0),
 'thumb':[(-.021,-.010,-.024),(-.045,-.019,-.057),(-.063,-.025,-.086),(-.076,-.029,-.112)],
 'index':[(-.016,.000,-.030),(-.0265,.004,-.093),(-.0300,.0025,-.134),(-.0320,.000,-.158),(-.0330,-.003,-.180)],
 'middle':[(-.004,.002,-.030),(-.0045,.006,-.097),(-.0045,.0045,-.143),(-.0045,.002,-.171),(-.0045,-.001,-.195)],
 'ring':[(.009,.001,-.030),(.0165,.003,-.091),(.0195,.0015,-.133),(.0210,-.001,-.159),(.0220,-.004,-.182)],
 'pinky':[(.020,-.002,-.028),(.0345,-.003,-.081),(.0405,-.005,-.113),(.0440,-.007,-.132),(.0465,-.010,-.152)]}
RAD={'thumb':[.0165,.0128,.0112,.0088],'index':[.0125,.0104,.0091,.0082,.0066],'middle':[.0130,.0106,.0093,.0084,.0067],'ring':[.0125,.0099,.0087,.0079,.0063],'pinky':[.0118,.0087,.0075,.0068,.0054]}
F=list(RAD); h=.00085
lo=np.array([-.100,-.050,-.212]); hi=np.array([.072,.034,.062]); N=np.ceil((hi-lo)/h).astype(int)
X,Y,Z=np.meshgrid(*[lo[i]+h*np.arange(N[i]) for i in range(3)],indexing='ij'); P=np.stack([X,Y,Z],-1).astype('f4')
def smin(a,b,k): t=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-t)+a*t-k*t*(1-t)
def cap(p,a,b,ra,rb,flat=1.0):
    """كبسولة يتغير نصف قطرها، مفلطحة قليلًا من فوق إلى تحت"""
    a,b=np.array(a,'f4'),np.array(b,'f4'); d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); q=p-a-t[...,None]*d; q=q*np.array([1,1/flat,1],'f4'); return (np.linalg.norm(q,axis=-1)-(ra+(rb-ra)*t))*min(1,flat)
def ell(p,c,r): q=(p-np.array(c,'f4'))/np.array(r,'f4'); l=np.linalg.norm(q,axis=-1); return (l-1)*min(r)*np.clip(l,.6,1.4)
def frame(a,b,up):
    d=np.array(b,float)-np.array(a,float); L=np.linalg.norm(d); d/=L; u=np.array(up,float); u-=d*(u@d); u/=np.linalg.norm(u); return d,u,np.cross(d,u),L
UP={k:(0,1,0) for k in F}; UP['thumb']=(-.62,.76,-.10)
fing={}
for k in F:
    p,r=J[k],RAD[k]; s0=0 if k=='thumb' else 1; d=None
    for i in range(s0,len(p)-1):
        c=cap(P,p[i],p[i+1],r[i],r[i+1],.93); d=c if d is None else smin(d,c,.0035)
    # براجم بارزة من فوق، ولبّ لحمي تحت كل سلامى
    for i in range(s0,len(p)-1):
        dd,u,s,L=frame(p[i],p[i+1],UP[k]); a=np.array(p[i])
        if i>s0: d=smin(d,ell(P,a+u*r[i]*.30,(r[i]*.80,r[i]*.80,r[i]*1.10)),.005)
        d=smin(d,ell(P,a+dd*L*.52-u*r[i]*.30,(r[i]*.84,r[i]*.82,L*.46)),.006)
    fing[k]=d
# الكف: عظامه الأربعة، ثم لحمه، ثم ألية الإبهام وضرة الخنصر
palm=None
for k in F[1:]: c=cap(P,J[k][0],J[k][1],.0135 if k!='pinky' else .0120,RAD[k][1]*1.12,.86); palm=c if palm is None else smin(palm,c,.016)
palm=smin(palm,ell(P,(.003,-.0055,-.052),(.036,.0125,.046)),.014); palm=smin(palm,ell(P,(-.026,-.013,-.036),(.0165,.0145,.030)),.014); palm=smin(palm,ell(P,(.024,-.010,-.034),(.0135,.0125,.031)),.012); palm=smin(palm,cap(P,(0,-.002,-.018),(0,-.002,.062),.0250,.0262,.74),.020)
palm=-smin(-palm,ell(P,(.002,-.0305,-.056),(.022,.0095,.032)),.010)                    # تقعّر وسط الكف
D=palm
for k in F[1:]: D=np.minimum(D,smin(palm,fing[k],.0105))
D=smin(D,fing['thumb'],.0125)
# غشاء رقيق بين أصول الأصابع
for a,b in zip(F[1:],F[2:]): m=(np.array(J[a][1])+np.array(J[b][1]))/2+np.array([0,-.004,-.006]); D=smin(D,ell(P,m,(.0085,.0050,.0075)),.007)
# أوتار ظهر اليد وعروقه، وثنيات الكف والأصابع
for k in F[1:]:
    a,b=np.array(J[k][0],float)+[0,.0125,0],np.array(J[k][1],float)+[0,RAD[k][1]*.95,0]; D=smin(D,cap(P,a+(b-a)*.25,b,.0010,.0019),.0065)
def groove(path,w,dep):
    global D
    q=np.full(D.shape,9.,'f4')
    for a,b in zip(path,path[1:]): q=np.minimum(q,cap(P,a,b,0,0))
    D=D+dep*np.exp(-(q/w)**2)
groove([(-.0355,-.0165,-.074),(-.020,-.020,-.072),(-.006,-.0215,-.063),(.004,-.0215,-.045),(.004,-.0195,-.026)],.0013,.0011)
groove([(-.034,-.016,-.076),(-.012,-.020,-.071),(.014,-.0205,-.058),(.030,-.019,-.045)],.0013,.0010); groove([(-.013,-.0165,-.088),(.002,-.019,-.079),(.020,-.0195,-.069),(.040,-.015,-.066)],.0013,.0010)
for k in F:
    p,r=J[k],RAD[k]
    for i in range(1 if k=='thumb' else 2,len(p)-1):
        dd,u,s,L=frame(p[i],p[i+1],UP[k]); a=np.array(p[i],float)
        for o,dep in ((-.0010,.00075),(.0012,.00055)): c=a+dd*o; groove([c-u*r[i]*.55-s*r[i]*.95,c-u*r[i]*1.02,c-u*r[i]*.55+s*r[i]*.95],.0009,dep)
        for o in (-.0032,-.0010,.0014,.0036): c=a+dd*o; groove([c+u*r[i]*.80-s*r[i]*.60,c+u*r[i]*1.22,c+u*r[i]*.80+s*r[i]*.60],.00075,.00042)
# الأظافر: صفيحة مقوّسة فوق السلامى الأخيرة، حولها ثنية جلد
nail=np.zeros(D.shape,'f4')
for k in F:
    p,r=J[k],RAD[k]; dd,u,s,L=frame(p[-2],p[-1],UP[k]); R=r[-1]*1.10; c=np.array(p[-1],float)-dd*.0024; q=P-c.astype('f4'); a=q@dd.astype('f4'); b=q@s.astype('f4'); t=q@u.astype('f4'); W=R*(.86 if k!='thumb' else .95); Lh=.0084 if k=='thumb' else .0070
    e=(np.abs(a)/Lh)**3.2+(np.abs(b)/W)**3.2; on=(t>0)
    rim=np.exp(-((e-1.12)/.34)**2)*on; D=D+(.00055*rim*(np.abs(t)<R*1.6)); top=np.where(on,np.clip(1-e,0,1),0); nail=np.maximum(nail,(top>.02)*on*np.clip((1.02-e)*8,0,1)); D=D-.00030*np.clip((1-e)*3,0,1)*on
g=vdb.FloatGrid(1.0); g.copyFromArray(D.astype('f4')); pts,tri,quad=g.convertToPolygons(0.0,0.0)
pts=pts*h+lo; me=bpy.data.meshes.new('يد'); me.from_pydata(pts.tolist(),[],[tuple(q) for q in quad.tolist()]+[tuple(q) for q in tri.tolist()]); o=bpy.data.objects.new('يد',me); bpy.context.scene.collection.objects.link(o)
bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,.052),plane_no=(0,0,1),clear_outer=True); 
isl=[]; seen=set()
for v in bm.verts:
    if v in seen: continue
    st=[v]; seen.add(v); c=[]
    while st:
        q=st.pop(); c.append(q)
        for e in q.link_edges:
            w=e.other_vert(q)
            if w not in seen: seen.add(w); st.append(w)
    isl.append(c)
isl.sort(key=len); bmesh.ops.delete(bm,geom=[v for c in isl[:-1] for v in c],context='VERTS'); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
bpy.context.view_layer.objects.active=o; o.select_set(True); s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=2; d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,9200/ (len(me.polygons)*2)); bpy.ops.object.modifier_apply(modifier='s')
hi_n=None; bpy.ops.object.modifier_apply(modifier='d'); me=o.data; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
V=np.empty(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); T=np.empty(len(me.polygons)*3,'i'); me.polygons.foreach_get('vertices',T); T=T.reshape(-1,3)
def samp(G,p):
    q=(p-lo)/h; q=np.clip(q,0,np.array(G.shape)-1.001); i=q.astype(int); f=q-i; r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): r=r+G[i[:,0]+a,i[:,1]+b,i[:,2]+c]*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c,f[:,2],1-f[:,2])
    return r
e=h*1.3; Nn=np.stack([samp(D,V+np.eye(3)[i]*e)-samp(D,V-np.eye(3)[i]*e) for i in range(3)],-1); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)
# تجويف الثنيات: كم يهبط السطح عن جاره. وأوزان المفاصل
wide=.0034; hol=np.zeros(len(V))
for dv in ([1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]): hol+=samp(D,V+np.array(dv)*wide+Nn*wide*.55)
hol=np.clip(1-hol/6/(wide*.55*1.02),-.5,1)
names=['wrist']; seg=[]; par=[]
for k in F:
    for i in range(len(J[k])): names.append(f'{k}{i}')
def pos(n): return np.array(J['wrist'] if n=='wrist' else J[n[:-1]][int(n[-1])],float)
wt=np.zeros((len(V),len(names))); dist=np.stack([samp(fing[k],V) for k in F],1); pd=samp(palm,V)
for fi,k in enumerate(F):
    p=[np.array(q,float) for q in J[k]]; s0=0 if k=='thumb' else 1
    # مدى انتماء النقطة إلى هذا الإصبع لا إلى الكف
    ax=p[s0+1]-p[s0]; ax/=np.linalg.norm(ax); along=(V-p[s0])@ax; other=np.min(np.delete(dist,fi,1),1); mine=dist[:,fi]
    own=np.clip((other-mine)/.004+.5,0,1)*(1/(1+np.exp(-(along-(.004 if k!='thumb' else .006))/.0042)))
    left=own.copy()
    for i in range(s0,len(p)-1):
        nx=(V-p[i+1])@((p[min(i+2,len(p)-1)]-p[i])/np.linalg.norm(p[min(i+2,len(p)-1)]-p[i])) if i+1<len(p)-1 else np.full(len(V),-1.); go=1/(1+np.exp(-nx/.0026)) if i+1<len(p)-1 else np.zeros(len(V)); wt[:,names.index(f'{k}{i}')]+=left*(1-go); left=left*go
rest=np.clip(1-wt.sum(1),0,1); meta=np.stack([1/(np.linalg.norm(V-np.clip(((V-np.array(J[k][0]))@(np.array(J[k][1])-np.array(J[k][0])))/np.sum((np.array(J[k][1])-np.array(J[k][0]))**2),0,1)[:,None]*(np.array(J[k][1])-np.array(J[k][0]))-np.array(J[k][0]),axis=1)+.004)**3 for k in F[1:]],1); meta/=meta.sum(1,keepdims=True); wr=1/(1+np.exp(-(V[:,2]+.012)/.006))
wt[:,0]+=rest*wr
for i,k in enumerate(F[1:]): wt[:,names.index(f'{k}0')]+=rest*(1-wr)*meta[:,i]
top=np.argsort(-wt,1)[:,:4]; w4=np.take_along_axis(wt,top,1); w4/=w4.sum(1,keepdims=True)
# اللون: باطن الكف أفتح، والبراجم وأطراف الأصابع أدفأ، والثنيات أغمق، والأظافر وردية لامعة
nl=samp(nail,V); tipd=np.min([np.linalg.norm(V-np.array(J[k][-1]),axis=1) for k in F],0); kn=np.min([np.linalg.norm(V-np.array(J[k][i])-np.array(UP[k])*RAD[k][i]*.8,axis=1) for k in F for i in range(1,len(J[k])-1)],0)
under=np.clip(-Nn[:,1]*.9+.1,0,1); back=np.array([.790,.560,.425]); pal=np.array([.890,.670,.555]); c=back+(pal-back)*under[:,None]; red=np.clip(np.exp(-(tipd/.013)**2)*.55+np.exp(-(kn/.0085)**2)*.50,0,1)[:,None]; c=c*(1-red*np.array([.0,.14,.15])); c*=1-np.clip(hol,0,1)[:,None]*np.array([.42,.55,.62])*.9
nc=np.array([.925,.725,.655]); c=c*(1-nl[:,None])+nc*nl[:,None]
q=lambda a,s,t: np.clip(np.round(a*s),-32767,32767).astype(t)
buf=b''; off={}
def add(n,a):
    global buf
    while len(buf)%4: buf+=b'\0'
    off[n]=[len(buf),a.size]; buf+=a.tobytes()
add('p',q(V,32767/.25,'<i2')); add('n',q(Nn,127,'i1')); add('c',np.clip(np.dstack([c,nl[:,None]*1.0])[0] if False else np.concatenate([c,nl[:,None]],1)*255,0,255).astype('u1')); add('ji',top.astype('u1')); add('jw',np.round(w4*255).astype('u1')); add('i',T.astype('<u2'))
open(A[0],'wb').write(buf); json.dump(dict(n=len(V),t=len(T),off=off,scale=.25,names=names,pos=[[round(float(x),5) for x in pos(n)] for n in names],up=UP),open(A[1],'w'),separators=(',',':')); print('HAND',len(V),'verts',len(T),'tris',len(buf)//1024,'KB')
if len(A)>2:                                             # معاينة
    at=me.color_attributes.new('c','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([c**2.2,np.ones((len(V),1))],1).astype('f').ravel()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); m=bpy.data.materials.new('m'); m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); a=m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name='c'; m.node_tree.links.new(a.outputs[0],b.inputs[0]); b.inputs['Roughness'].default_value=.45; b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Scale'].default_value=.004; me.materials.append(m)
    S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=24; _p=bpy.context.preferences.addons['cycles'].preferences; _p.compute_device_type='CUDA'; _p.refresh_devices()
    for _d in _p.devices: _d.use=_d.type=='CUDA'
    S.cycles.device='GPU'; S.cycles.use_denoising=True; S.render.resolution_x,S.render.resolution_y=700,760; w=bpy.data.worlds.new('w'); w.use_nodes=True; S.world=w; next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.42,.46,.55,1); cam=bpy.data.cameras.new('c'); cam.lens=70; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; l=bpy.data.lights.new('l','AREA'); l.energy=1.6; l.size=.25; lo_=bpy.data.objects.new('l',l); S.collection.objects.link(lo_)
    for i,(p,up) in enumerate((((-.05,.52,-.02),1),((.06,-.52,-.03),-1),((-.42,.24,-.30),1))):
        p=Vector(p); t=Vector((-.008,0,-.085)); co.location=p; co.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); f=(t-p).normalized(); import mathutils; r=f.cross(Vector((0,0,-1))).normalized(); u=r.cross(f); co.matrix_world=mathutils.Matrix((( r.x,u.x,-f.x,p.x),(r.y,u.y,-f.y,p.y),(r.z,u.z,-f.z,p.z),(0,0,0,1))); lo_.location=p+Vector((-.25,.12*up,-.1)); lo_.rotation_euler=(t-lo_.location).to_track_quat('-Z','Y').to_euler(); S.render.filepath=A[2].replace('.png',f'{i}.png'); bpy.ops.render.render(write_still=True)
