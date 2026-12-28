"""Turns a big picture of a plant drawn in chunky fake pixels (transparent background) into real game pixels.

    python3 tools/sprites/shrink_art.py big.png art/plants/kapok.png 200 [from to extra] [--colours 16] [--rare 3] [--left 8] [--line] [--leaf 112] [--bark 24,.72,.92]

200 is the height it comes out at. from, to, extra: stretch the rows from..to of the cropped big picture by
that many rows first, for a longer trunk (the Kapok: 560 800 168). Costs nothing: no PixelLab. Run sheets.py after.
Each game pixel is the main colour of its cell, out of 28 (or --colours: 16 turns smooth shading into flat blocks) from the solid inside, so nothing blurs and the
fringe round the edge gives no colours. --rare 3 adds 3 more for small patches those miss, such as a flower.
--left 8 is for a plant that leans off its trunk: the trunk goes 8 px left of the middle, on the left tile of two. The foot ends up in the middle of the picture.
--line closes the outline all the way round, one pixel thick, for small plants whose bright edges ran into the ground. A number does only the top part: --line .55 for the Pampas Grass, whose thin leaves turned into black squiggles.
--leaf 112 turns the leaf greens to that hue (the Oak's olive is 71, deep green 112, minty 128) and leaves flowers and bark alone.
--bark 24,.72,.92 does the same for red-brown bark: a hue, then how much of its colour and brightness to keep (the Oak's warm brown; 28,.5,1.02 is the Magnolia's).
Two more numbers say how colourful bark is before, .36 to 1 unless given: 36,.4,1,.12,.55 finds a dull trunk and skips the Ginkgo's brown-gold leaves.
A last one says how far down a patch must reach, .42 unless given: 20,.42,.72,.36,1,.2 gets the Redbud's top branches, cut off from the trunk by a clump. One more is how light bark can be, .78 unless given: 34,.45,.98,.08,.5,.1,1.01 for the Kapok's pale trunk.
"""
import colorsys,sys
from collections import deque
import numpy as np
from PIL import Image
N=28
if "--colours" in sys.argv: i=sys.argv.index("--colours");N=int(sys.argv[i+1]);del sys.argv[i:i+2]
LEAF=0;BARK=None
if "--bark" in sys.argv: i=sys.argv.index("--bark");BARK=[float(v) for v in sys.argv[i+1].split(",")];del sys.argv[i:i+2]
if "--leaf" in sys.argv: i=sys.argv.index("--leaf");LEAF=int(sys.argv[i+1]);del sys.argv[i:i+2]
RARE=0;LEFT=0;LINE="--line" in sys.argv
if LINE:
    i=sys.argv.index("--line");LINE=1.;n=1
    if i+1<len(sys.argv) and sys.argv[i+1][0] in ".01": LINE=float(sys.argv[i+1]);n=2
    del sys.argv[i:i+n]
if "--left" in sys.argv: i=sys.argv.index("--left");LEFT=int(sys.argv[i+1]);del sys.argv[i:i+2]
if "--rare" in sys.argv: i=sys.argv.index("--rare");RARE=int(sys.argv[i+1]);del sys.argv[i:i+2]
SRC,OUT,HIGH=sys.argv[1],sys.argv[2],int(sys.argv[3])
src=Image.open(SRC).convert("RGBA")
r=np.asarray(src)
A=r[...,3]>=128;ys,xs=np.where(A)
r=r[ys.min():ys.max()+1,xs.min():xs.max()+1];A=r[...,3]>=128
# palette from the solid inside, so the fringe gives no colours
rgb=r[...,:3].copy();solid=A.copy()
for _ in range(6):
    solid[1:-1,1:-1]&=solid[:-2,1:-1]&solid[2:,1:-1]&solid[1:-1,:-2]&solid[1:-1,2:]
px=rgb[solid][::7];im=Image.fromarray(px[:len(px)//200*200].reshape(-1,200,3)).quantize(N,Image.Quantize.MEDIANCUT,kmeans=3)
pal=np.array(im.getpalette()[:N*3]).reshape(-1,3).astype(int)
for _ in range(RARE):   # the colour worst served by the palette, if enough of the picture is near it
    q=px[::3].astype(int);far=((q[:,None]-pal[None])**2).sum(2).min(1);near=None
    for i in np.argsort(-far)[:400:20]:
        n=((q-q[i])**2).sum(1)<30**2
        if n.mean()>.0004:near=n;break
    if near is None:break
    pal=np.vstack([pal,np.median(q[near],0).astype(int)])
lab=np.empty(A.shape,int)
for y in range(len(rgb)): lab[y]=((rgb[y][:,None].astype(int)-pal[None])**2*np.array([2,4,3])).sum(2).argmin(1)
def make(H):
    W=round(r.shape[1]*H/r.shape[0]);W+=W%2;o=np.zeros((H,W,4),np.uint8)
    Y=np.linspace(0,r.shape[0],H+1);X=np.linspace(0,r.shape[1],W+1)
    for j in range(H):
        for i in range(W):
            y0,y1,x0,x1=int(Y[j]),int(Y[j+1]),int(X[i]),int(X[i+1]);a=A[y0:y1,x0:x1]
            if a.mean()<.5:continue
            my,mx=(y1-y0)//5,(x1-x0)//5;l=lab[y0+my:y1-my,x0+mx:x1-mx][a[my:y1-y0-my,mx:x1-x0-mx]]
            if not len(l):l=lab[y0:y1,x0:x1][a]
            o[j,i]=(*pal[np.bincount(l).argmax()],255)
    on=o[...,3]>0;seen=np.zeros_like(on)      # drop specks
    for j,i in zip(*np.where(on)):
        if seen[j,i]:continue
        q=deque([(j,i)]);seen[j,i]=1;c=[]
        while q:
            y,x=q.popleft();c.append((y,x))
            for dy in(-1,0,1):
                for dx in(-1,0,1):
                    v,u=y+dy,x+dx
                    if 0<=v<H and 0<=u<W and on[v,u] and not seen[v,u]:seen[v,u]=1;q.append((v,u))
        if len(c)<12:
            for y,x in c:o[y,x]=0
    on=o[...,3]>0;p=np.pad(on,1);edge=on&~(p[:-2,1:-1]&p[2:,1:-1]&p[1:-1,:-2]&p[1:-1,2:])
    q=np.pad(on&~edge,1);thick=np.zeros_like(on)
    for dy in(0,1,2):
        for dx in(0,1,2): thick|=q[dy:dy+H,dx:dx+W]
    edge&=thick
    lum=o[...,:3].astype(int)@[2,5,1]//8;o[edge&(lum<140)]=(14,16,14,255)
    return Image.fromarray(o)
if len(sys.argv)>4:
    y0,y1,more=map(int,sys.argv[4:7]);idx=np.r_[0:y0,np.linspace(y0,y1,y1-y0+more).astype(int),y1:r.shape[0]]
    r=r[idx];A=A[idx];lab=lab[idx]
def foot(on):   # the columns of what stands on the bottom row; something hanging beside it doesn't count
    got=np.zeros_like(on);got[-1]=on[-1]
    while True:
        p=np.pad(got,1);new=on&(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]|got)
        if (new==got).all():return np.where(got.any(0))[0]
        got=new
def line(im):   # every outer pixel becomes the line, then bits of line with nothing beside them go; a stem too thin for that keeps its colour and gets its line outside
    beside=lambda m:(lambda p:p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])(np.pad(m,1));K=(14,16,14,255)
    a=np.pad(np.asarray(im),((1,0),(1,1),(0,0)));dark=lambda:a[...,:3].astype(int).sum(2)<135;was=a.copy()
    on=a[...,3]>0;edge=on&beside(~on);core=on&~edge
    thin=edge&~dark()&~beside(core)&~beside(beside(core)&edge)
    a[edge&~thin]=K;a[edge&~thin&~beside(core|thin)]=0
    on=a[...,3]>0;a[~on&beside(on&~dark())]=K;y=round(a.shape[0]*LINE);a[y:]=was[y:]
    return Image.fromarray(a)
def leaf(im,to):
    a=np.asarray(im).copy();on=a[...,3]>0;hs={tuple(c):colorsys.rgb_to_hsv(*(c/255)) for c in np.unique(a[on][:,:3],axis=0)}
    at={c:on&(a[...,:3]==c).all(2) for c,(h,s,v) in hs.items() if 50<h*360<170 and s>.25};mid=sum(hs[c][0]*360*m.sum() for c,m in at.items())/sum(m.sum() for m in at.values())
    for c,m in at.items(): h,s,v=hs[c];a[m,:3]=[round(x*255) for x in colorsys.hsv_to_rgb((h*360+to-mid)/360,s*.92,v*.95)]
    return Image.fromarray(a)
def bark(im,hue,sat,val,lo=.36,hi=1,top=.42,light=.78):   # only big joined-up patches that reach the lower part, so flower centres keep their colour
    a=np.asarray(im).copy();H,W=a.shape[:2];hs=np.array([[colorsys.rgb_to_hsv(*(p/255)) for p in r] for r in a[...,:3]]);h=hs[...,0]*360
    m=(a[...,3]>0)&((h<32)|(h>345))&(hs[...,1]>lo)&(hs[...,1]<=hi)&((hs[...,2]<light)|(h<20)&(hs[...,1]>.55))&(hs[...,2]>.12)
    for y,x in zip(*np.where(m)):
        if not m[y,x]:continue
        q=deque([(y,x)]);m[y,x]=0;c=[]
        while q:
            v,u=q.popleft();c.append((v,u))
            for p,o in((v+1,u),(v-1,u),(v,u+1),(v,u-1)):
                if 0<=p<H and 0<=o<W and m[p,o]:m[p,o]=0;q.append((p,o))
        if len(c)>=14 and max(c)[0]>H*top:
            for v,u in c:a[v,u,:3]=[round(k*255) for k in colorsys.hsv_to_rgb(hue/360,min(1,hs[v,u,1]*sat),min(1,hs[v,u,2]*val))]
    return Image.fromarray(a)
t=make(HIGH);t=line(t) if LINE else t;t=leaf(t,LEAF) if LEAF else t;t=bark(t,*BARK) if BARK else t;t=t.crop(t.getbbox());f=foot(np.asarray(t)[-1 if LEFT else -15:,:,3]>0);d=int(t.width-(f.min()+f.max()+1))-2*LEFT
o=Image.new("RGBA",(t.width+abs(d)+(t.width+abs(d))%2,t.height));o.paste(t,(max(d,0),0));o.save(OUT)
print(OUT,o.size,"foot",f.max()-f.min()+1,"px wide,",len(t.getcolors())-1,"colours")
