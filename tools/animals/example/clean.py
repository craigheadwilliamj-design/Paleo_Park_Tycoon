from PIL import Image
import numpy as np, math, collections, os, sys
S=os.environ['OUT'].rstrip('/')+'/'; D='art/source/scelidosaurus/'
st=Image.open(D+'stand.png').convert('RGBA'); W,H=st.size; FLOOR=102; dark=(36,26,22); BLK=(12,8,10); GLC=(240,226,208)
N4=((1,0),(-1,0),(0,1),(0,-1)); N8=N4+((1,1),(1,-1),(-1,1),(-1,-1)); lum=lambda c:.3*c[0]+.59*c[1]+.11*c[2]
def pix(im):
    q=im.load(); return {(x,y):q[x,y][:3] for y in range(H) for x in range(W) if q[x,y][3]>127}
DR=pix(st); E0=next(p for p,c in DR.items() if c==GLC)
OLV=min((c for c in DR.values() if c not in(dark,BLK) and 40<lum(c)),key=lum); MOUTH=[(126,64,54),(92,42,38),(58,24,22)]
pal=sorted({c for c in DR.values() if c!=GLC},key=lum); cache={}
def nc(c,extra=()):
    if extra and not(c[0]>70 and c[0]>1.9*c[1]): extra=()
    if extra: return extra[0]
    if (c,extra) not in cache: cache[c,extra]=min(pal+list(extra),key=lambda k:sum((u-v)**2 for u,v in zip(k,c)))
    return cache[c,extra]
def raw(n,s,i): o=Image.new('RGBA',(W,H)); o.alpha_composite(Image.open(f'{S}rawsc/{n}-s{s}-{i}.png').convert('RGBA'),(32,0)); return o
def largest(g):
    left=set(g);big=set()
    while left:
        s=[left.pop()];c=set(s)
        while s:
            x,y=s.pop()
            for a,b in N8:
                p=(x+a,y+b)
                if p in left: left.remove(p);c.add(p);s.append(p)
        if len(c)>len(big): big=c
    return {p:g[p] for p in big}
LB={y:240 for y in range(48,74)}
HM={(x,y) for y,l in LB.items() for x in range(l,W)}
OLV=(50,51,47)
HEADT=[(x-E0[0],y-E0[1],c) for (x,y),c in DR.items() if (x,y) in HM]
def fit(g,prev,angs,rad):
    A=np.full((H+80,W+80,3),999.)
    for (x,y),c in g.items(): A[y+40,x+40]=c
    C=np.array([c for *_,c in HEADT],float); best=None
    for a in angs:
        co,si=math.cos(math.radians(a)),math.sin(math.radians(a))
        U=np.array([round(co*u-si*v) for u,v,_ in HEADT]); V=np.array([round(si*u+co*v) for u,v,_ in HEADT])
        for ex in range(prev[0]-rad,prev[0]+rad+1):
            for ey in range(prev[1]-rad,prev[1]+rad+1):
                yy,xx=ey+V+40,ex+U+40
                if yy.min()<0 or xx.min()<0 or yy.max()>=H+80 or xx.max()>=W+80: continue
                e=np.minimum(((A[yy,xx]-C)**2).sum(1),12000).mean()
                if best is None or e<best[0]: best=(e,a,ex,ey)
    return best
def base(im,extra=(),low=False):
    r=largest({p:c for p,c in pix(im).items() if p[1]<FLOOR+(5 if low and p[0]>222 else 0)})
    for _ in range(2):
        for p in [p for p in r if sum((p[0]+u,p[1]+v) in r for u,v in N8)<=2]: del r[p]
    return {p:nc(c,extra) for p,c in largest(r).items()}
def finish(g):
    g=largest(g)
    for p in sorted(g,key=lambda p:-p[1]):         # drips and whiskers
        if p in g and sum((p[0]+a,p[1]+b) in g for a,b in N4)<=1 and sum((p[0]+a,p[1]+b) in g for a,b in N8)<=2: del g[p]
    for p,c in list(g.items()):                    # lone specks much lighter than everything round them
        nb=[g.get((p[0]+a,p[1]+b)) for a,b in N8]
        if None in nb or c in (BLK,GLC) or BLK in nb or lum(c)>120: continue
        if all(abs(lum(c)-lum(k))>38 for k in nb): g[p]=collections.Counter(nb).most_common(1)[0][0]
    for p in [p for p in g if any((p[0]+u,p[1]+v) not in g for u,v in N4)]: g[p]=dark
    edge={p for p in g if any((p[0]+u,p[1]+v) not in g for u,v in N4)}; seen=set()
    for q in [p for p,c in g.items() if c==dark and p not in edge]:       # reddish specks inside the gray back
        if q in seen: continue
        c=[q]; seen.add(q)
        for x,y in c:
            for u,v in N8:
                r=(x+u,y+v)
                if r not in seen and r not in edge and g.get(r)==dark: seen.add(r); c.append(r)
        nb=[g[x+u,y+v] for x,y in c for u,v in N4 if g[x+u,y+v]!=dark]
        if len(c)<8 and nb and sum(map(lum,nb))/len(nb)<75 and BLK not in nb:
            for r in c: g[r]=OLV
    o=Image.new('RGBA',(W,H))
    for p,c in g.items(): o.putpixel(p,c+(255,))
    return o
LB_MAX=0
def layhead(g,ex,ey):
    dx,dy=ex-E0[0],ey-E0[1]; R=lambda x,y: (x,y) in HM or x>=249 and y<=LB_MAX
    for p in [p for p in g if R(p[0]-dx,p[1]-dy)]:
        if (p[0]-dx,p[1]-dy) not in DR: del g[p]
    for (x,y),c in DR.items():
        if R(x,y): g[x+dx,y+dy]=c
def eye(g,ex,ey):
    for a in range(-3,4):
        for b in range(-3,4):
            p=(ex+a,ey+b)
            if p in g and g[p]==BLK or p in g and abs(a)<=1 and 0<=b<=1: g[p]=BLK if abs(a)<=1 and -1<=b<=2 else g[p]
    g[ex,ey]=GLC
def sheet(fr,name,cols=4,k=3,box=None):
    if box: fr=[f.crop(box) for f in fr]
    w,h=fr[0].size; c=Image.new('RGBA',(w*cols,h*((len(fr)+cols-1)//cols)),(125,140,88,255))
    for j,o in enumerate(fr): c.alpha_composite(o,(j%cols*w,j//cols*h))
    c.resize((c.width*k,c.height*k),0).save(S+name)
def save(n,fr):
    for i,o in enumerate(fr): o.save(D+f'{n}-{i}.png')
