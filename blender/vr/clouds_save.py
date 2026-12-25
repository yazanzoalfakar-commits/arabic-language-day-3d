# python clouds_save.py <ملف.npy> <clouds.webp>: يمد لون الحافة في الفراغ ثم يحفظ
import numpy as np,sys,os
from PIL import Image,ImageFilter
a=np.load(sys.argv[1]).astype(np.float32)/255; c,al=a[...,:3],a[...,3:]
def im(x,r): return np.stack([np.asarray(Image.fromarray((x[...,k]*255).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255 for k in range(x.shape[2])],-1)
w=np.clip(al*4,0,1); fill=np.array([.93,.94,.96],np.float32)*np.ones_like(c)
for r in (24,6): n=im(w,r); fill=np.where(n>.03,(im(c*w,r)/np.maximum(n,1e-3)).clip(0,1),fill)
c=c*w+fill*(1-w); Image.fromarray((np.concatenate([c,al],-1)*255+.5).clip(0,255).astype(np.uint8)).save(sys.argv[2],quality=86,alpha_quality=92,method=4)
print(os.path.getsize(sys.argv[2])//1024,'KB','edge',float(np.abs(a[:,0]-a[:,-1]).mean()))
