"""The user's picture -> a clean drawing at game size: background off, colors cut to a small palette, dark outline, eye redrawn.

  python3 tools/animals/snap.py picture.png --out /scratch/name --widths 100 200 --eye 1843 197

--eye is the eye's middle in the picture's own pixels (look at it up close first). Writes <out>-<width>.png. The head still needs
finishing by hand. See docs/animal-art.md.
"""
from PIL import Image
import argparse, collections
ap=argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--out',required=True); ap.add_argument('--widths',type=int,nargs='+',required=True); ap.add_argument('--eye',type=int,nargs=2)
arg=ap.parse_args(); a_eye=arg.eye; i=Image.open(arg.src).convert('RGBA'); W,H=i.size
f=Image.new('RGBA',i.size,(0,0,0,255)); f.alpha_composite(i); f=f.convert('RGB'); p=f.load(); q0=i.load(); im0=f.convert('RGBA')
corner=p[0,0] if q0[0,0][3]>200 else (0,0,0)                 # flood in from the edges: see-through, or close to the corner's color
out=bytearray(W*H); q=[(x,y) for x in range(W) for y in(0,H-1)]+[(x,y) for y in range(H) for x in(0,W-1)]
q=[(x,y) for x,y in q if q0[x,y][3]<200 or max(abs(u-v) for u,v in zip(p[x,y],corner))<17]
for x,y in q: out[y*W+x]=1
for x,y in q:
    for u,v in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
        if 0<=u<W and 0<=v<H and not out[v*W+u] and (q0[u,v][3]<200 or max(abs(m-n) for m,n in zip(p[u,v],corner))<17): out[v*W+u]=1; q.append((u,v))
im0.putalpha(Image.frombytes('L',(W,H),bytes(0 if v else 255 for v in out))); p=im0.load()
bg=bytearray(1 if p[x,y][3]<200 else 0 for y in range(H) for x in range(W))
lab=bytearray(W*H); comps=[]
for sy in range(0,H,2):
    for sx in range(0,W,2):
        if bg[sy*W+sx] or lab[sy*W+sx]: continue
        g=[(sx,sy)]; lab[sy*W+sx]=1
        for x,y in g:
            for a,b in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if 0<=a<W and 0<=b<H and not bg[b*W+a] and not lab[b*W+a]: lab[b*W+a]=1; g.append((a,b))
        comps.append(g)
comps.sort(key=len,reverse=True); print('pieces',[len(g) for g in comps[:5]]); best=comps[0]
bg=bytearray(b'\x01'*(W*H))
for x,y in best: bg[y*W+x]=0
X0,X1=min(x for x,y in best),max(x for x,y in best)+1; Y0,Y1=min(y for x,y in best),max(y for x,y in best)+1; print('bbox',X0,Y0,X1,Y1)
sam=[p[x,y][:3] for y in range(Y0,Y1,3) for x in range(X0,X1,3) if not bg[y*W+x]]
print('near white inside',sum(min(c)>235 for c in sam))
def quant(s,n):
    t=Image.new('RGB',(len(s),1)); t.putdata(s); z=t.quantize(n,method=Image.Quantize.MEDIANCUT,kmeans=4).getpalette(); return [tuple(z[i*3:i*3+3]) for i in range(n)]
lum=lambda c:.3*c[0]+.59*c[1]+.11*c[2]; dark=(36,26,22)
pal=quant([c for c in sam if min(c)<235 and lum(c)>44],22)+[dark]; print(sorted(pal,key=lum)); cache={}
def nc(c):
    k=tuple(v>>2 for v in c[:3])
    if k not in cache: cache[k]=min(pal,key=lambda a:sum((u-v)**2 for u,v in zip(a,c)))
    return cache[k]
N4=((1,0),(-1,0),(0,1),(0,-1)); N8=[(a,b) for a in(-1,0,1) for b in(-1,0,1) if a or b]
def snap(w):
    s=(X1-X0)/w; h=round((Y1-Y0)/s); im=Image.new('RGBA',(w,h)); o=im.load()
    for j in range(h):
        for i in range(w):
            c=collections.Counter(); n=0
            for y in range(int(Y0+j*s),min(H,int(Y0+(j+1)*s))):
                for x in range(int(X0+i*s),min(W,int(X0+(i+1)*s))):
                    n+=1
                    if not bg[y*W+x]: c[nc(p[x,y])]+=1
            k=sum(c.values())
            if k<n*.5: continue
            m=c.most_common(1)[0][0]; d=c.get(dark,0)
            if d>=k*.38: m=dark                        # keep thin lines
            elif m==dark: m=max((q for q in c if q!=dark),key=c.get)
            o[i,j]=m+(255,)
    for q in [(x,y) for y in range(h) for x in range(w) if o[x,y][3] and any(not(0<=x+a<w and 0<=y+b<h) or o[x+a,y+b][3]==0 for a,b in N4)]: o[q]=dark+(255,)
    out={q for q in ((x,y) for y in range(h) for x in range(w)) if o[q][3] and any(not(0<=q[0]+a<w and 0<=q[1]+b<h) or o[q[0]+a,q[1]+b][3]==0 for a,b in N4)}
    seen=set()                                             # specks of the outline's color inside the dark back
    for q in [(x,y) for y in range(h) for x in range(w) if o[x,y][:3]==dark and (x,y) not in out]:
        if q in seen: continue
        c=[q]; seen.add(q)
        for x,y in c:
            for a,b in N8:
                r=(x+a,y+b)
                if 0<=r[0]<w and 0<=r[1]<h and r not in seen and r not in out and o[r][3] and o[r][:3]==dark: seen.add(r); c.append(r)
        nb=[o[x+a,y+b][:3] for x,y in c for a,b in N4 if o[x+a,y+b][3] and o[x+a,y+b][:3]!=dark]
        if len(c)<8 and nb and sum(map(lum,nb))/len(nb)<75:
            for r in c: o[r]=min(pal[:-1],key=lum)+(255,)
    if a_eye:
        ex=round((a_eye[0]-X0)/s-.5); ey=round((a_eye[1]-Y0)/s-.5); K=(12,8,10,255)
        for u in(-1,0,1):
            for v in(-1,0,1): o[ex+u,ey+v]=K
        o[ex,ey-1]=(240,226,208,255); print('eye',ex,ey)
    print(w,'x',h); return im
for w in arg.widths: snap(w).save(f"{arg.out}-{w}.png"); print("saved",f"{arg.out}-{w}.png")
