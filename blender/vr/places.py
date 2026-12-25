import math, numpy as np
import court2
def asinh(c,s,far): k=math.asinh(far/s); return lambda x: np.clip(.5+.5*np.arcsinh((x-c)/s)/k,.001,.999)
def views(r,n):
    A,M=[(0,0,1.62)],[]
    for i in range(n):
        a,d=r.random()*math.tau,2.25*math.sqrt(r.random()); z=r.uniform(1.05,2.3); (M if i%3==0 else A).append((d*math.cos(a),d*math.sin(a),2*court2.WZ-z if i%3==0 else z))
    return A,M
PLACES={'court2':dict(build=lambda R:court2.build(R),group=lambda n,ob,par,mw:(ob.get('grp','near'),None),views=views,whole=('land',),grade=dict(sky=1,lamp=1,tint=(1,1,1),exp=1.0,sat=1.04),
    boost={'بلاطة':1.5,'ممر':1.4},atlases={'near':dict(of=['near','path'],res=4096,spp=48),'gates':dict(of=['gates'],res=4096,spp=40),'rock':dict(of=['rock'],res=4096,spp=32,q=82),'land':dict(of=['land'],res=4096,spp=32,q=82,uv=lambda x,y,u=asinh(0,5,430),v=asinh(0,5,430):(u(x),v(y))),'reed':dict(of=['reed'],res=512,spp=48,detail=False)})}
import achieve as A6
def views6(r,n):
    A,M=[(0,-5,1.62)],[]
    for i in range(n):
        a,d=r.random()*math.tau,1.9+5.7*math.sqrt(r.random()); z=r.uniform(1.0,2.1); (M if i%4==0 else A).append((d*math.cos(a),d*math.sin(a),-z if i%4==0 else z))
    for i in range(26): a=r.uniform(-.16,.16); d=r.uniform(6.6,8.0); A.append((-d*math.sin(a),d*math.cos(a),r.uniform(1.1,2.1)))      # قريبًا من القوس الأول، فهو المخبوز
    for i in range(48): k=(i%8)*A6.ST+r.uniform(-.14,.14); d=r.uniform(6.6,7.9); A.append((-d*math.sin(k),d*math.cos(k),r.uniform(1.1,2.1)))
    return A,M
_g6=dict(sky=1,lamp=1,tint=(1,1,1),exp=1.25,sat=1.06)
PLACES['hall-6-dome']=dict(force={'bay':lambda p:p.center.z>5.40 or (abs(p.center.x)<1.75 and p.center.y<A6.AP-.0005)},build=lambda R:A6.build(R,False),group=lambda n,ob,par,mw:(ob.get('grp','skip'),None),views=views6,whole=('floor',),grade=_g6,atlases={'bays':dict(of=['bay'],res=4096,spp=72),'center':dict(of=['center','plinth'],res=2048,spp=64),'dome':dict(of=['dome'],res=1024,spp=96,detail=False,uv='polar'),'floor':dict(of=['floor'],res=1024,spp=96,detail=False,uv=lambda x,y:(x/18.6+.5,y/18.6+.5))})
PLACES['hall-6-props']=dict(build=lambda R:A6.build(R,True),group=lambda n,ob,par,mw:((lambda g:g if g.startswith('prop') or g=='rete' else 'skip')(ob.get('grp','skip')),None),views=views6,grade=_g6,atlases={'props':dict(of=['prop*','rete'],res=4096,spp=72)})
