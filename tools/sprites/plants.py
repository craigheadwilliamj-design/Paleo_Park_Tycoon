"""Plants and rocks from PixelLab's generate-with-style-v2, with our own animals and food shed as the style reference, then cleaned of
stray pixels. Writes <plant>-<seed>-<n>.png into the out folder; the ones the user picked are in art/plants/ and art/rocks/, padded so the trunk is centred.
Needs the cloud environment's PixelLab access (AGENTS.md). Run from the repo root:

  python3 tools/sprites/plants.py <plant> <seed> <out folder>
  python3 tools/sprites/plants.py <bush> <seed> <out folder> <old picture>   redraws a bush at its SMALL size, from its big picture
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
"scaletree":(128,"A prehistoric scale tree, Lepidodendron: a thick towering trunk covered in chunky diamond-shaped scales with flaring roots, forking at the top into a few fat branches that each end in a big shaggy pom-pom of grassy leaves, with a few hanging brown cones."),
"archaeopteris":(128,"Archaeopteris, one of the first trees: a straight stout woody trunk with flaring roots and spreading branches carrying big flat drooping sprays of fern-like blue-green leaves, layered in thick rounded clumps like a ferny Christmas tree."),
"glossopteris":(112,"A prehistoric Glossopteris tree: a stout trunk and a full rounded crown of big thick tongue-shaped leaves in whorls, in autumn gold, orange and russet with some olive green."),
"williamsonia":(96,"A prehistoric Williamsonia: a slim, slightly bent trunk covered in chunky diamond leaf scars, forking once near the top, each fork with a crown of stiff arching palm-like fronds, and a few large cream and pink flower-like cones among them."),
"calamites":(128,"A prehistoric Calamites tree, a giant tree-sized horsetail: a tall thick jointed bamboo-like green trunk with bold rings and vertical ribs, and at every joint a whorl of upswept branches with fluffy star-shaped tufts of needles, smaller toward the pointed top."),
"ginkgo":(112,"A ginkgo tree in full autumn gold: a stout grey-brown trunk with a few upswept branches and big puffy rounded clumps of bright yellow fan-shaped leaves."),
"magnolia":(96,"A magnolia tree: a short stout trunk, a rounded crown of thick glossy dark green leaves, and many big creamy white and pale pink cup-shaped blossoms."),
"baldcypress":(128,"A swamp bald cypress tree: a trunk with a hugely swollen, fluted, flaring base, several knobbly wooden knees rising around it, feathery soft green foliage in flat layered clumps, and grey-green moss hanging from the branches."),
"welwitschia":(64,"A Welwitschia desert plant: a low, wide, sprawling heap of long, thick, tattered, curling strap-like grey-green leaves with dry tan tips spilling out from a short woody crown, with a few small reddish cones in the middle."),
"acacia":(128,"An umbrella thorn acacia, the African savanna tree: a forked, leaning brown trunk opening into a wide, flat-topped umbrella of dense olive green foliage in a few broad layered clumps. Much wider than tall."),
"oak":(128,"A grand old oak tree: a short, very thick gnarled trunk with flaring roots, a few heavy twisting limbs, and a broad domed crown of big billowing rounded clumps of rich green leaves."),
"blackspruce":(112,"A black spruce of the northern bog: a tall, very narrow, slightly crooked spire of short drooping branches with dark blue-green needles, scruffy and uneven, bare grey twigs near the bottom, and a dense club-shaped tuft with small dark purple cones at the very top."),
"creosote":(64,"A creosote bush of the desert: a wide, airy, rounded shrub of many thin grey stems fanning out from the base, with small clumps of olive green waxy leaves toward the tips, dotted with small bright yellow flowers and white fuzzy seed balls."),
"saguaro":(112,"A saguaro cactus: a tall, thick, ribbed green column with a rounded top, three plump upturned arms at different heights, rows of pale spines along the ribs, and a few white flowers on the tips."),
"sequoia":(224,"A giant sequoia, towering and much taller than wide, with a complete rounded crown and clear empty space above its top: an enormous, very thick, straight cinnamon-red trunk with deep furrowed bark and a broad flaring base, bare for its lower half, and a comparatively small, rounded, irregular crown of chunky dark green foliage clumps near the top."),
"reeds":(64,"A dense stand of common reeds, Phragmites: many tall slender upright green stems with long narrow blades bending to one side, topped with feathery, drooping, silky purple-brown and tan plumes at different heights. No cattail heads, no pot, no water, no soil."),
"cattails":(64,"A clump of cattails, bulrushes: several tall straight stalks at different heights, each topped with a plump velvety brown sausage-shaped seed head with a thin spike above it, among long upright flat green sword-like leaves. No pot, no water, no soil."),
"lilypads":(64,"A group of water lily pads lying flat, seen from above at a slight tilt: five or six round, glossy green pads of different sizes, each with a V-shaped notch and a lighter rim, a little overlapping, with one big open pink and white water lily flower with a yellow center and one closed bud. Low and wide. No water, no stems showing.")}
CR=" Bold, instantly readable silhouette, bulging three-dimensional masses with broad flat lit faces and deep shadowed cracks, seen slightly from above, wide and firmly planted, with a flat base. One rock formation, whole, centered. No grass, no water."
ROCKS={"boulder":(96,"A big weathered granite boulder, cool light grey with darker speckles, broad and rounded with a few chunky flat facets and one deep crack, with two smaller boulders leaning against it."),
"mossyrock":(96,"A pile of three or four big dark grey boulders of different sizes stacked together, thick bright green moss draped over their tops, and a couple of tiny ferns growing in the gaps."),
"ledge":(128,"A low, wide desert sandstone outcrop: stepped, stacked horizontal layers in bands of red, orange and cream, overhanging ledges, crumbling square corners, and a few fallen blocks at its foot. Much wider than tall."),
"arch":(128,"A natural desert sandstone arch: one thick, chunky span of banded red-orange rock with a big open hole through the middle that you can see through, standing on two broad uneven feet."),
"basalt":(96,"A cluster of dark blue-grey basalt columns like the Giant's Causeway: many tightly packed six-sided stone prisms with flat hexagonal tops at stepped heights, like a staircase, low at the front and sides and higher at the back. Wider than tall."),
"basking":(96,"A basking rock: one very wide, low, smooth, flat-topped slab of warm tan stone, big enough for a reptile to lie on, resting on two smaller stones, with a sunlit top and a dark gap beneath. Much wider than tall."),
"snowrock":(96,"A group of big angular blue-grey boulders in the arctic, with thick rounded caps of white snow on top and a few pale blue icicles hanging from the edges."),
"fossilrock":(64,"A broken slab of pale tan and grey rock, split open to show one large spiral ammonite fossil in relief on its flat front face, with a few smaller chips of rock at its foot.")}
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
        if s and (white and sum(min(v)>195 for v in s)<4 or min(dist(c,v) for v in s)>150): px[q]=Counter([v for v in s if min(v)<=195] or s).most_common(1)[0][0]; n["odd"]+=1
    for y in range(1,H-1):      # pinholes
        for x in range(1,W-1):
            if (x,y) not in px and all((x+i,y+j) in px for i,j in((1,0),(-1,0),(0,1),(0,-1))): px[x,y]=min(around((x,y)),key=sum); n["holes"]+=1
    o=Image.new("RGBA",(W,H)); d=o.load()
    for q,c in px.items(): d[q]=c+(255,)
    return o.crop(o.getbbox()),dict(n)
# The bushes came out as wide as trees at 64 px, and the everyday rocks twice a person's height, so they're redrawn small (a person is 28 px tall): canvas, and the most it may be wide and tall.
SMALL={"cycad":(32,32,27),"cattails":(40,30,38),"reeds":(40,30,38),"lilypads":(32,30,24),"horsetail":(40,30,38),"creosote":(32,32,30),"welwitschia":(48,44,25),
  "boulder":(48,46,38),"mossyrock":(48,46,42),"snowrock":(48,46,36),"fossilrock":(40,34,30),"basking":(48,48,24)}
CS=" Drawn small: few, big, simple shapes with clean readable pixels, a dark outline, filling the picture."
def shrink(path,size,w,h):   # the big picture made small in its own colors: too mushy to use, but a good reference
    a=Image.open(path).convert("RGBA");a=a.crop(a.getbbox());k=min(w/a.width,h/a.height);pal=[c[:3] for n,c in a.getcolors(9999) if c[3]>128 and n>5]
    s=a.resize((round(a.width*k),round(a.height*k)),Image.BOX);q=s.load()
    for y in range(s.height):
        for x in range(s.width): c=q[x,y];q[x,y]=min(pal,key=lambda v:sum((i-j)**2 for i,j in zip(v,c)))+(255,) if c[3]>110 else (0,0,0,0)
    o=Image.new("RGBA",(size,size));o.paste(s,((size-s.width)//2,size-s.height));return {"image":b64(o),"width":size,"height":size}
def main(name,seed,out,old=None):
    size,d=(P.get(name) or ROCKS[name]); refs=[shrink(old,*SMALL[name])] if old else [style(p,size) for p in REF]
    j=req("POST","/generate-with-style-v2",{"style_images":refs,"description":d+(CR if name in ROCKS else "" if old else C)+(CS if old else ""),"style_description":SD,"seed":seed,"no_background":True})["background_job_id"]
    for _ in range(90):
        time.sleep(6); r=req("GET",f"/background-jobs/{j}")
        if r["status"] not in("processing","pending","queued"): break
    if r["status"]!="completed": raise SystemExit(json.dumps(r)[:400])
    for i,im in enumerate(r["last_response"]["images"]):
        a=im.get("base64") if isinstance(im,dict) else im
        clean(Image.open(io.BytesIO(base64.b64decode(a.split(",")[-1]))))[0].save(f"{out}/{name}-{seed}-{i}.png")
if __name__=="__main__": main(sys.argv[1],int(sys.argv[2]),*sys.argv[3:])
