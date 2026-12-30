"""The sheet of the mammoth slamming a person (src/view/slam.js), all from frames it already has.

  python3 tools/sprites/slam.py

The game draws the trunk itself while it swings, so the first row of art/effects/mammoth-slam.png is the mammoth with the trunk below its tusks cut
away (POSE), the second the near tusk alone, to go in front of the trunk, and the third whole frames, for the reach and the end (WHOLE).
"""
import os
from PIL import Image

ART = os.path.join(os.path.dirname(__file__), "..", "..", "art")
W, H = 192, 104


def strip(k):
    im = Image.open(os.path.join(ART, "animals", f"mammoth-{k}-east.png")).convert("RGBA")
    return [im.crop((i * W, 0, i * W + W, H)) for i in range(im.width // W)]


A, E, ST = strip("attack"), strip("eat"), strip("stand")[0]
# Each pose's frame, and corners from which everything right and down is old trunk (from 92, 8 in the frame).
POSE = {"stand": (ST, [(23, 58)]), "a2": (A[2], [(23, 62)]), "a4": (A[4], [(23, 74)]), "a7": (A[7], [(44, 44), (37, 57)]), "a8": (A[8], [(43, 44), (37, 57)]), "a10": (A[10], [(39, 50)])}
WHOLE = [ST, E[1], E[2], E[3], E[4], E[5], E[6], E[14], E[15]]
cream = lambda p: p[3] > 127 and p[0] > 200 and p[1] > 150
# The far tusk in each, traced by hand: it stays behind the trunk.
FAR={"stand":[(134,66),(135,68),(136,69),(141,69),(141,68),(143,68),(144,67),(145,66),(146,65),(148,65),(148,56),(146,51),(143,49),(138,48),(138,64)],
"a2":[(130,70),(131,74),(138,74),(139,73),(141,72),(142,71),(144,71),(144,61),(143,58),(140,55),(135,54),(135,68)],
"a4":[(126,75),(126,80),(131,80),(131,78),(133,78),(133,74),(136,74),(136,64),(133,61),(131,61),(131,74)],
"a7":[(149,43),(151,44),(153,43),(155,42),(156,41),(156,40),(157,38),(157,37),(158,35),(158,30),(155,27),(152,25),(142,25),(142,29),(149,31),(152,36),(152,41)],
"a8":[(148,43),(149,45),(151,44),(153,43),(154,42),(155,40),(156,38),(156,31),(153,27),(151,25),(141,25),(141,29),(148,31),(151,36),(151,42)],
"a10":[(147,48),(148,49.5),(151,49),(152,48),(153,47),(154,46),(154.5,45),(155,43),(156,41),(156,38),(153,35),(150,31),(142,31),(142,34),(148,36),(150,40),(150,46)]}


def within(P,x,y):
    c=False
    for (a,b),(d,e) in zip(P,P[1:]+P[:1]):
        if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a: c=not c
    return c


def cut(f,rects,far):
    body=f.copy(); b=body.load(); top=Image.new("RGBA",f.size); t=top.load(); p=f.load()
    keep=set()
    for y in range(f.height):
        for x in range(92,f.width):
            if cream(p[x,y]) and y<84:
                for du in(-1,0,1):
                    for dv in(-1,0,1):
                        n=(x+du,y+dv)
                        if 0<=n[0]<f.width and 0<=n[1]<f.height and p[n][3]>127 and (cream(p[n]) or sum(p[n][:3])<190): keep.add(n)
    left=set(keep)
    while left:
        q=[left.pop()]
        for u,v in q:
            for du in(-1,0,1):
                for dv in(-1,0,1):
                    if (u+du,v+dv) in left: left.discard((u+du,v+dv)); q.append((u+du,v+dv))
        if len(q)<30: keep-=set(q)
    for n in keep:
        if not within(far,n[0]+.5,n[1]+.5): t[n]=p[n]
    for y in range(f.height):
        for x in range(f.width):
            if (x,y) not in keep and any(x>=92+a and y>=8+c for a,c in rects): b[x,y]=(0,0,0,0)
    seen=set()
    for y in range(f.height):
        for x in range(f.width):
            if b[x,y][3]>127 and (x,y) not in seen:
                q=[(x,y)]; seen.add((x,y))
                for u,v in q:
                    for n in((u+1,v),(u-1,v),(u,v+1),(u,v-1)):
                        if 0<=n[0]<f.width and 0<=n[1]<f.height and n not in seen and b[n][3]>127: seen.add(n); q.append(n)
                if len(q)<60 and not any(n in keep for n in q):
                    for n in q: b[n]=(0,0,0,0)
    return body,top


sheet = Image.new("RGBA", (W * len(WHOLE), H * 3))
for i, (k, (f, rects)) in enumerate(POSE.items()):
    body, tusk = cut(f, rects, FAR[k])
    sheet.paste(body, (i * W, 0)); sheet.paste(tusk, (i * W, H))
for i, f in enumerate(WHOLE):
    sheet.paste(f, (i * W, 2 * H))
sheet.save(os.path.join(ART, "effects", "mammoth-slam.png"), optimize=True)
print("mammoth-slam.png", sheet.size)
