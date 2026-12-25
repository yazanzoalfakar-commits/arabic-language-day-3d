# بعد خبز hall-5-eras: غطاء الجمل ملاصق لجسمه فيخرج بعض وجوهه أسود. هذا يعيد لونه من المادة نفسها. التشغيل: python blender/vr/camel.py
import bpy, json, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw
A='site/vr/assets/'
b=open(A+'hall-5-eras.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
nd=next(x for x in j['nodes'] if x.get('name')=='bay0'); p=j['meshes'][nd['mesh']]['primitives'][0]; print(p['attributes'], {k:v for k,v in nd.items() if k!='mesh'})
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; dt={5126:'f4',5123:'u2',5125:'u4'}[a['componentType']]; return np.frombuffer(B,dt,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
P=acc(p['attributes']['POSITION']); U=acc(p['attributes']['TEXCOORD_0']); I=acc(p['indices']).reshape(-1,3)
P=np.stack([P[:,0],-P[:,2],P[:,1]],1)
bpy.ops.wm.open_mainfile(filepath='blender/hall-5-eras.blend')
im=Image.open(A+'hall-5-eras-baysa.webp').convert('RGB'); W,H=im.size; px=np.asarray(im).astype(float)
dg=bpy.context.evaluated_depsgraph_get(); todo=[]
for nm in ('جمل','جمل.001'):
    o=bpy.data.objects[nm]; me=o.evaluated_get(dg).to_mesh(); M=o.matrix_world; V=[M@v.co for v in me.vertices]; F=[list(q.vertices) for q in me.polygons]; t=BVHTree.FromPolygons(V,F); mats=[s.material for s in o.material_slots]; col=[]
    for m in mats:
        q=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value; col.append((m.name,np.array(q[:3])))
    print(nm,col); st={}
    for tri in I:
        c=P[tri].mean(0); N=np.cross(P[tri[1]]-P[tri[0]],P[tri[2]]-P[tri[0]]); 
        h=t.find_nearest(Vector(c),.02)
        if h[0] is None: continue
        a=np.linalg.norm(N)/2; nn=N/max(2*a,1e-12)
        if abs(np.dot(nn,h[1]))<.7: continue
        k=me.polygons[h[2]].material_index; uv=U[tri]*[W,H]; w=np.random.default_rng(1).dirichlet((1,1,1),40)@uv; s=px[np.clip(w[:,1].astype(int),0,H-1),np.clip(w[:,0].astype(int),0,W-1)]; st.setdefault(k,[]).append((a,s.mean(0),np.median(s.mean(1)),(s.mean(1)<12).mean(),uv,nn))
    LIFT={'خرج':(116,17,12),'خرج فاتح':(158,100,55),'وبر':(136,55,22),'ثوب.001':(150,110,88)}
    for k,v in st.items():
        if mats[k].name not in LIFT: continue
        for a,mean,med,dk,uv,nn in v:
            if dk<.12: continue
            sh=.62+.20*max(nn[2],0)+.30*max(-nn[1],0)-.18*max(-nn[2],0); m=Image.new('L',(W,H),0) if False else None
            x0,y0=np.floor(uv.min(0)).astype(int)-3; x1,y1=np.ceil(uv.max(0)).astype(int)+4; x0,y0=max(x0,0),max(y0,0); m=Image.new('L',(x1-x0,y1-y0),0); d=ImageDraw.Draw(m); q=[tuple(e-[x0,y0]) for e in uv]; d.polygon(q,fill=255); d.line(q+[q[0]],fill=255,width=3); g=np.asarray(m)[:H-y0,:W-x0]>0
            R=px[y0:y0+g.shape[0],x0:x0+g.shape[1]]; R[g]=np.maximum(R[g],np.array(LIFT[mats[k].name])*sh); todo.append(1)
print(len(todo),'مثلثًا'); Image.fromarray(px.clip(0,255).astype('u1')).save(A+'hall-5-eras-baysa.webp',quality=93,method=5)
