# python bake.py <عرض> <بذرة> <ملف>
import sys,os,base64,time,numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
W=int(sys.argv[1]); H=W//4; seed=float(sys.argv[2]); out=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']); g=b.new_page(); g.on('pageerror',lambda e:print('PE',str(e)[:900])); g.goto('file:///'+os.path.abspath(os.path.join(os.path.dirname(__file__),'clouds.html')).replace('\\','/')); t=time.time()
    d=g.evaluate("([w,h,s])=>run(w,h,s)",[W,H,seed]); print(g.evaluate("(()=>{const g=document.getElementById('c').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()")[:60],round(time.time()-t,1),'s'); b.close()
a=np.frombuffer(base64.b64decode(d),np.uint8).reshape(H,W,4); np.save(out+'.npy',a)
# معاينة: السماء من مكان البداية
y,x=np.mgrid[0:620,0:1100]; f=1.35; yaw,pi=.16,.30; vx=(x-550)/310/f*1.0; vy=(310-y)/310/f; import math
v=np.stack([vx,vy,-np.ones_like(vx)],-1); v/=np.linalg.norm(v,axis=-1,keepdims=True); cy,sy=math.cos(pi),math.sin(pi); vY=v[...,1]*cy-v[...,2]*sy; vZ=v[...,1]*sy+v[...,2]*cy; c,s=math.cos(yaw),math.sin(yaw); X=v[...,0]*c+vZ*s; Z=-v[...,0]*s+vZ*c
u=((np.arctan2(X,Z)/2/np.pi+.5)%1*W).astype(int)%W; w=(np.sqrt(np.clip(vY,0,1))*H).astype(int).clip(0,H-1); q=a[w,u].astype(float)/255; e=np.clip(vY,0,1)[...,None]**.5; sky=np.array([.86,.87,.84])*(1-e)+np.array([.30,.49,.68])*e; im=sky*(1-q[...,3:])+q[...,:3]*q[...,3:]; im[vY<0]=.4
Image.fromarray((im*255).clip(0,255).astype(np.uint8)).save(out+'.png')
