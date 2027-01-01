"""Shrinks a chunky picture of a tiny plant by its colours alone and draws a new one-pixel outline round it,
for when shrink_art.py leaves the outline broken (Sea Holly).
  python3 tools/sprites/shrink_outline.py <picture> art/plants/<id>.png <height> <share of a pixel the colour must fill, .4 to .6> [--line 24201e] [--flat]
--line is the outline's colour; --flat trims nubs of one or two pixels off the foot."""
import sys,numpy as np
from PIL import Image
src,out,H,TH=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4])
r=np.asarray(Image.open(src).convert("RGBA")).astype(int);A=r[...,3]>=128
c=r[...,:3];line=A&(c.max(2)<75)&(c[...,2]-c[...,0]<30); fill=A&~line
ys,xs=np.where(fill);b=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1];c=c[b];fill=fill[b];line=line[b]
px=c[fill].astype(np.uint8)[::5];px=px[:len(px)//200*200].reshape(-1,200,3)
im=Image.fromarray(px).quantize(9,Image.Quantize.MEDIANCUT,kmeans=3);pal=np.array(im.getpalette()[:27]).reshape(-1,3).astype(int)
lab=((c[:,:,None]-pal)**2).sum(3).argmin(2);h=H-2
W=round(c.shape[1]*h/c.shape[0]);Y=np.linspace(0,c.shape[0],h+1).astype(int);X=np.linspace(0,c.shape[1],W+1).astype(int)
o=np.zeros((h+2,W+2,4),np.uint8);K=(*bytes.fromhex(sys.argv[sys.argv.index('--line')+1] if '--line' in sys.argv else '1e282a'),255)
for j in range(h):
    for i in range(W):
        s=np.s_[Y[j]:Y[j+1],X[i]:X[i+1]];f=fill[s]
        if f.mean()>TH:o[j+1,i+1]=(*pal[np.bincount(lab[s][f]).argmax()],255)
def sh(m,dy,dx):return np.roll(np.roll(m,dy,0),dx,1)
N=((1,0),(-1,0),(0,1),(0,-1))
on=o[...,3]>0
if '--flat' in sys.argv:
    for y in range(h,h-3,-1):                              # no nubs of one or two pixels hanging off the foot
        x=1
        while x<=W:
            n=0
            while x+n<=W and on[y,x+n]:n+=1
            if 0<n<3 and not on[y+1,x:x+n].any():on[y,x:x+n]=False
            x+=n+1
on&=sum(sh(on,*d).astype(int) for d in N)>0;o[~on]=0
e=~on&np.logical_or.reduce([sh(on,*d) for d in N]);o[e]=K
t=Image.fromarray(o);t=t.crop(t.getbbox());q=Image.new("RGBA",(t.width+t.width%2,t.height));q.paste(t);q.save(out)
