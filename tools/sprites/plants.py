"""Plants from PixelLab's generate-with-style-v2, with our own animals and food shed as the style reference, then cleaned of
stray pixels. Writes <plant>-<seed>-<n>.png into the out folder; the five the user picked are in art/plants/, padded so the trunk is centred.
Needs the cloud environment's PixelLab access (AGENTS.md). Run from the repo root:

  python3 tools/sprites/plants.py <plant> <seed> <out folder>
"""
import base64,io,json,time,urllib.request,urllib.error,sys
from collections import Counter
from PIL import Image
API="https://api.pixellab.ai/v2"
def req(m,p,b=None):
    r=urllib.request.Request(API+p,method=m,data=json.dumps(b).encode() if b else None,headers={"Content-Type":"application/json","Authorization":"Bearer x"})
    try: return json.load(urllib.request.urlopen(r,timeout=180))
    except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:600])
def b64(im):
    f=io.BytesIO();im.save(f,"PNG");return {"type":"base64","base64":base64.b64encode(f.getvalue()).decode(),"format":"png"}
def style(p,n):
    a=Image.open(p).convert("RGBA");a=a.crop(a.getbbox());a=a.crop((max(0,(a.width-n)//2),max(0,a.height-n),max(0,(a.width-n)//2)+min(n,a.width),a.height));o=Image.new("RGBA",(n,n));o.paste(a,((n-a.width)//2,n-a.height));return {"image":b64(o),"width":n,"height":n}
REF=["art/animals/dimetrodon-stand-east.png","art/animals/cotylorhynchus-stand-east.png","art/animals/arthropleura-stand-east.png","art/buildings/shed.png"]
SD="Charming chunky pixel art game sprite, thick rounded volumes, strong light from the top left and deep cool shadow underneath, dark near-black outline, four or five shades per material with hue shifting, clean clusters of pixels, no dithering, no ground, no shadow on the ground"
C=" Playful storybook proportions with a bold, instantly readable silhouette, bulging three-dimensional masses overlapping in front of and behind each other, seen slightly from above. A single plant, whole, centered."
P={"horsetail":(64,"A bushy clump of giant prehistoric horsetails growing from one round grassy tuft at the base: several fat jointed green stalks at different heights, each like a stack of fluffy bottle-brush rings of soft arching needles that get smaller toward the top, two of them ending in a plump tan cone. The whole base is visible, with empty space below it."),
"cycad":(64,"A squat prehistoric cycad: a short fat barrel trunk like a pineapple, a big fountain of thick arching glossy fronds bursting out all around, some coming toward the viewer, and one large orange cone in the middle."),
"treefern":(96,"A prehistoric tree fern: a stout curved shaggy trunk and a big umbrella of thick, heavy, arching bright green fronds layered in front and behind, curled fiddleheads in the middle."),
"puzzle":(112,"A prehistoric monkey puzzle conifer: a stout trunk and stacked puffy tiers of thick upturned rope-like branches forming big rounded clumps of deep green foliage, a domed top, sunlit upper surfaces and dark gaps between the tiers."),
"scaletree":(128,"A prehistoric scale tree, Lepidodendron: a thick towering trunk covered in chunky diamond-shaped scales with flaring roots, forking at the top into a few fat branches that each end in a big shaggy pom-pom of grassy leaves, with a few hanging brown cones.")}
N8=[(i,j) for i in(-1,0,1) for j in(-1,0,1) if i or j]
def clean(a):
    a=a.convert("RGBA"); W,H=a.size; p=a.load(); n=Counter(); px={}
    for y in range(H):
        for x in range(W):
            if p[x,y][3]>=128: px[x,y]=p[x,y][:3]
            elif p[x,y][3]: n["half clear"]+=1
    seen=set()
    for q in list(px):          # loose specks
        if q in seen: continue
        st=[q]; seen.add(q); comp=[q]
        while st:
            x,y=st.pop()
            for i,j in N8:
                r=(x+i,y+j)
                if r in px and r not in seen: seen.add(r); st.append(r); comp.append(r)
        if len(comp)<20:
            for r in comp: del px[r]
            n["specks"]+=len(comp)
    def around(q): return [px[q[0]+i,q[1]+j] for i,j in N8 if (q[0]+i,q[1]+j) in px]
    dist=lambda a,b:sum(abs(u-v) for u,v in zip(a,b))
    for q in list(px):          # pixels nothing like anything around them
        s=around(q); c=px[q]; white=min(c)>195
        if s and (white and sum(min(v)>195 for v in s)<4 or min(dist(c,v) for v in s)>150): px[q]=Counter(v for v in s if min(v)<=195).most_common(1)[0][0]; n["odd"]+=1
    for y in range(1,H-1):      # pinholes
        for x in range(1,W-1):
            if (x,y) not in px and all((x+i,y+j) in px for i,j in((1,0),(-1,0),(0,1),(0,-1))): px[x,y]=min(around((x,y)),key=sum); n["holes"]+=1
    o=Image.new("RGBA",(W,H)); d=o.load()
    for q,c in px.items(): d[q]=c+(255,)
    return o.crop(o.getbbox()),dict(n)
def main(name,seed,out):
    size,d=P[name]; j=req("POST","/generate-with-style-v2",{"style_images":[style(p,size) for p in REF],"description":d+C,"style_description":SD,"seed":seed,"no_background":True})["background_job_id"]
    for _ in range(90):
        time.sleep(6); r=req("GET",f"/background-jobs/{j}")
        if r["status"] not in("processing","pending","queued"): break
    if r["status"]!="completed": raise SystemExit(json.dumps(r)[:400])
    for i,im in enumerate(r["last_response"]["images"]):
        a=im.get("base64") if isinstance(im,dict) else im
        clean(Image.open(io.BytesIO(base64.b64decode(a.split(",")[-1]))))[0].save(f"{out}/{name}-{seed}-{i}.png")
if __name__=="__main__": main(sys.argv[1],int(sys.argv[2]),sys.argv[3])
