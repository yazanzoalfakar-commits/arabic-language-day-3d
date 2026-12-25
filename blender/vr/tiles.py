# نقوش الزليج والجص لغرفة الإنجازات: صور تتكرر بلا وصل
import math,os,random
from PIL import Image,ImageDraw,ImageFilter
H=os.path.dirname(os.path.abspath(__file__)); N=1024; U=N/128
def hexc(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def zel(name,a,b,c,w,y,gr='#e9dcc0',seed=1):
    im=Image.new('RGB',(N,N),hexc(gr)); d=ImageDraw.Draw(im); r=random.Random(seed); memo={}
    def poly(p,col,key):
        v=memo.setdefault(key,.86+.28*r.random()); cx=sum(q[0] for q in p)/len(p); cy=sum(q[1] for q in p)/len(p); P=[]
        for x,z in p: l=math.hypot(cx-x,cy-z) or 1; k=1.1/l; P.append(((x+(cx-x)*k)*U,(z+(cy-z)*k)*U))
        d.polygon(P,tuple(min(255,int(q*v)) for q in hexc(col)))
    R=64
    for ox in (-1,0,1):
        for oy in (-1,0,1):
            X,Y=64+ox*128,64+oy*128; tip=[(X+math.sin(k*math.pi/4)*R*.8,Y-math.cos(k*math.pi/4)*R*.8) for k in range(8)]; dip=[(X+math.sin((k+.5)*math.pi/4)*R*.5,Y-math.cos((k+.5)*math.pi/4)*R*.5) for k in range(8)]
            out=[]
            for k in range(8): t=(k+.5)*math.pi/4; m=max(abs(math.sin(t)),abs(math.cos(t))); out.append((X+math.sin(t)/m*R,Y-math.cos(t)/m*R))
            for k in range(8):
                n=(k+7)%8; poly([dip[n],tip[k],dip[k],(X+(dip[n][0]+dip[k][0]-2*X)*.3,Y+(dip[n][1]+dip[k][1]-2*Y)*.3)],a if k%2 else b,('s',k))
                if k%2: poly([tip[k],dip[n],out[n],(X+math.copysign(R,tip[k][0]-X),Y+math.copysign(R,tip[k][1]-Y)),out[k],dip[k]],c,('c',k))
                else: poly([tip[k],dip[n],out[n],(X+math.sin(k*math.pi/4)*R,Y-math.cos(k*math.pi/4)*R),out[k],dip[k]],w,('w',k))
            star=lambda r0,r1,o=0:[(X+math.sin(i*math.pi/8+o)*(r1 if i%2 else r0),Y-math.cos(i*math.pi/8+o)*(r1 if i%2 else r0)) for i in range(16)]
            poly(star(R*.36,R*.24),y,'y'); poly(star(R*.17,R*.12,.39),w,'z')
    im.save(os.path.join(H,name))
if __name__=='__main__':
    zel('zel_teal.png','#0a4a50','#0f2a5c','#13605e','#e4d6b8','#b57f2c','#cdbb95'); zel('zel_lapis.png','#0c1f58','#0a1642','#123274','#13286a','#b98132','#8f6a2c',2); zel('zel_niche.png','#0c1f58','#0b1b4c','#0f2662','#0d2159','#2f3f7a','#1c2e6c',3)
