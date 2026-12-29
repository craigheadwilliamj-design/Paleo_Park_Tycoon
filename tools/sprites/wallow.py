"""Makes the Giant Mud Wallow's picture out of the user's own drawing of the Mud Wallow, larger but in the same one-pixel grain.

    python3 tools/sprites/wallow.py     writes art/rocks/wallow-giant.png (run sheets.py after)

The drawing is doubled three times with its corners rounded off (Scale2x), so its edges stay clean, and each pixel of the new picture is the
main colour of the patch it covers. The outline comes out fat that way, so it's thinned back to one pixel.
"""
from collections import Counter
from PIL import Image
SRC,OUT,SIZE="art/rocks/wallow.png","art/rocks/wallow-giant.png",(284,92)
INK=(52,20,12,255); CLEAR=(0,0,0,0)
def double(g):
    h,w=len(g),len(g[0]); o=[[None]*(2*w) for _ in range(2*h)]
    for y in range(h):
        for x in range(w):
            p=g[y][x];a=g[max(0,y-1)][x];d=g[min(h-1,y+1)][x];c=g[y][max(0,x-1)];b=g[y][min(w-1,x+1)]
            o[2*y][2*x]=a if c==a and c!=d and a!=b else p
            o[2*y][2*x+1]=b if a==b and a!=c and b!=d else p
            o[2*y+1][2*x]=c if d==c and d!=b and c!=a else p
            o[2*y+1][2*x+1]=d if b==d and b!=a and d!=c else p
    return o
im=Image.open(SRC).convert("RGBA"); g=[[im.getpixel((x,y)) if im.getpixel((x,y))[3] else CLEAR for x in range(im.width)] for y in range(im.height)]
for _ in range(3): g=double(g)
W,H=SIZE; h,w=len(g),len(g[0])
o=[[Counter(g[v][u] for v in range(y*h//H,(y+1)*h//H) for u in range(x*w//W,(x+1)*w//W)).most_common(1)[0][0] for x in range(W)] for y in range(H)]
near=lambda x,y:[(x+i,y+j) for i,j in((1,0),(-1,0),(0,1),(0,-1))]
at=lambda x,y:o[y][x] if 0<=x<W and 0<=y<H else CLEAR
edge={(x,y) for y in range(H) for x in range(W) if at(x,y)[3] and any(not at(*n)[3] for n in near(x,y))}
fat={(x,y) for y in range(H) for x in range(W) if at(x,y)[3] and max(at(x,y)[:3])<66 and (x,y) not in edge and min(abs(x-u)+abs(y-v) for u,v in edge)<7}
while fat:   # what's behind the outline: the rim beside it, a ring at a time
    new={p:Counter(c for n in near(*p) if n not in fat and n not in edge and (c:=at(*n))[3]) for p in fat}; new={p:c.most_common(1)[0][0] for p,c in new.items() if c}
    if not new: break
    for (x,y),c in new.items(): o[y][x]=c
    fat-=new.keys()
for x,y in edge: o[y][x]=INK
im=Image.new("RGBA",SIZE); im.putdata([c for r in o for c in r]); im.save(OUT)
