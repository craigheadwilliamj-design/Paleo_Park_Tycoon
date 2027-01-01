"""Packs the game's many small pictures into few files, because the preview holds at most 512. Run it after changing, adding or removing
anything in art/animals, art/buildings, art/plants or art/rocks (those stay the originals; the game and the preview use the sheets):

  python3 tools/sprites/sheets.py           writes art/sheets/*.png and src/view/sheets.js
  python3 tools/sprites/sheets.py --check   compares every picture and frame in the sheets with its original, pixel by pixel

buildings.png, nature.png (plants and rocks) and stands.png (every animal standing) load at boot. Each animal's other clips share
art/sheets/<name>.png: a grid of its frames, cut to the smallest box that holds all of them, so only animals in the park load theirs.
A test fails when the sheets are older than the originals (MADE_FROM).
"""
import glob,hashlib,json,os,sys
from PIL import Image,ImageChops
OUT="art/sheets"; INDEX="src/view/sheets.js"; WIDE=1024
PAD=2   # clear px kept round an animal: one drawn smaller than its pixels blends its edges with them
LONG=8192  # some phones can't load a picture wider than this: an animal that would pass it has its clips wrapped over several rows
GRID=4  # and cut on multiples of this: shrinking averages pixels in pairs, so an odd shift would pair them differently
listed=lambda d:sorted(p.replace(os.sep,"/") for p in glob.glob(f"art/{d}/*.png"))
load=lambda p:Image.open(p).convert("RGBA")
def clear(a):   # see-through pixels all alike, so they compare and compress
    o=Image.new("RGBA",a.size); o.paste(a,(0,0),a.getchannel("A").point(lambda v:255*(v>0))); return o
def same(a,b): return a.size==b.size and ImageChops.difference(clear(a),clear(b)).getbbox(alpha_only=False) is None
def save(im,path):   # with a palette when that loses nothing
    im=clear(im); p=im.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    (p if same(p.convert("RGBA"),im) else im).save(path,optimize=True)
def shelves(paths,name,cuts):   # tallest first, left to right in rows
    ims={p:load(p) for p in paths}; x=y=row=0; at={}
    for p in sorted(paths,key=lambda p:(-ims[p].height,p)):
        w,h=ims[p].size
        if x+w>WIDE: x=0;y+=row;row=0
        at[p]=(x,y);x+=w;row=max(row,h)
    s=Image.new("RGBA",(WIDE,y+row))
    for p,(x,y) in at.items(): s.paste(ims[p],(x,y)); cuts[p]=[name,x,y,*ims[p].size]
    save(s,f"{OUT}/{name}.png")
def grid(runs,cols):   # clips laid end to end in rows of cols frames: the longest first, each in the first row with room
    room=[];at={}
    for k,n in sorted(runs.items(),key=lambda r:(-r[1],r[0])):
        r=next((i for i,left in enumerate(room) if left>=n),None)
        if r is None: r=len(room);room.append(cols)
        at[k]=(cols-room[r],r);room[r]-=n
    return at,len(room)
def animal(name,clips):
    W,H=Image.open(f"art/animals/{name}-stand-east.png").size; strips={k:load(p) for k,p in clips.items()}
    for k,s in strips.items(): assert s.height==H and s.width%W==0,f"{name} {k} isn't in frames of {W} x {H}"
    boxes=[s.crop((x,0,x+W,H)).getchannel("A").getbbox() for s in strips.values() for x in range(0,s.width,W)]; boxes=[b for b in boxes if b]
    l,t,r,b=min(b[0] for b in boxes),min(b[1] for b in boxes),max(b[2] for b in boxes),max(b[3] for b in boxes)
    l,t=(max(0,v-PAD)//GRID*GRID for v in(l,t)); w,h=(-(-(v+PAD)//GRID)*GRID for v in(r-l,b-t)); r,b=l+w,t+h
    runs={k:s.width//W for k,s in strips.items()}; most=max(runs.values())
    cols=min(range(most,2*most+1),key=lambda c:(c*grid(runs,c)[1],c)); at,rows=grid(runs,cols); wrap=0
    if cols*w>LONG:
        cols=wrap=min(most,LONG//w); at,rows={},0
        for k,n in runs.items(): at[k]=(0,rows); rows+=-(-n//wrap)
    s=Image.new("RGBA",(cols*w,rows*h))
    for k,(c,row) in at.items():
        for n in range(runs[k]): s.paste(strips[k].crop((n*W+l,t,n*W+r,b)),((n%wrap*w,(row+n//wrap)*h) if wrap else ((c+n)*w,row*h)))
    save(s,f"{OUT}/{name}.png")
    return {"box":[l,t,w,h],**{k:[c*w,row*h]+([wrap] if wrap else []) for k,(c,row) in sorted(at.items())}}
def sources(): return sorted(sum((listed(d) for d in("animals","buildings","plants","rocks")),[]))
def made_from():
    h=hashlib.sha256()
    for p in sources(): h.update(p.encode()+b"\n"+open(p,"rb").read())
    return h.hexdigest()
def animals():
    out={}
    for p in listed("animals"):
        name,clip,_=os.path.basename(p)[:-4].rsplit("-",2)
        out.setdefault(name,{})[clip]=p
    return out
def build():
    os.makedirs(OUT,exist_ok=True); [os.remove(p) for p in glob.glob(f"{OUT}/*.png")]
    cuts={}; all_=animals()
    shelves(listed("buildings"),"buildings",cuts); shelves(listed("plants")+listed("rocks"),"nature",cuts); shelves([c["stand"] for c in all_.values()],"stands",cuts)
    clips={n:animal(n,{k:p for k,p in c.items() if k!="stand"}) for n,c in all_.items()}
    line=lambda d:"".join(f"  {json.dumps(k)}: {json.dumps(v)},\n" for k,v in sorted(d.items()))
    open(INDEX,"w").write("// Where every picture sits in art/sheets/. Written by tools/sprites/sheets.py: never by hand.\n"
        f'export const MADE_FROM = "{made_from()}";\n// A picture: [its sheet, x, y, width, height].\nexport const CUTS = {{\n{line(cuts)}}};\n'
        f"// An animal's own sheet: box, the part of its whole frame that is kept [x, y, width, height], and where each clip's first frame is (then, if its clips wrap, how many frames a row).\nexport const CLIPS = {{\n{line(clips)}}};\n")
def check():
    t=open(INDEX).read(); part=lambda n:json.loads(t.split(f"export const {n} = ")[1].split(";\n")[0].replace(",\n}","\n}"))
    cuts,clips,bad,n=part("CUTS"),part("CLIPS"),[],0; sheet={}
    for p,(s,x,y,w,h) in cuts.items():
        sheet.setdefault(s,load(f"{OUT}/{s}.png")); n+=1
        if not same(sheet[s].crop((x,y,x+w,y+h)),load(p)): bad.append(p)
    for name,c in animals().items():
        s=load(f"{OUT}/{name}.png"); W,H=Image.open(c["stand"]).size; l,t0,w,h=clips[name]["box"]
        for k,p in c.items():
            if k=="stand": continue
            a=load(p); x,y,*wrap=clips[name][k]; wrap=wrap[0] if wrap else 10**6
            for f in range(a.width//W):
                o=Image.new("RGBA",(W,H)); o.paste(s.crop((x+f%wrap*w,y+f//wrap*h,x+f%wrap*w+w,y+f//wrap*h+h)),(l,t0)); n+=1
                if not same(o,a.crop((f*W,0,f*W+W,H))): bad.append(f"{p} frame {f}")
    missing=[p for p in sources() if p not in cuts and p.rsplit("/",1)[1].rsplit("-",2)[0] not in clips]
    print(f"{n} pictures and frames checked, {len(bad)} differ, {len(missing)} missing",*bad[:9],*missing[:9]); return bad or missing
if __name__=="__main__":
    if "--check" in sys.argv: sys.exit(1 if check() else 0)
    build(); s=glob.glob(f"{OUT}/*.png"); print(f"{len(sources())} pictures in {len(s)} sheets, {sum(map(os.path.getsize,s))/1e6:.2f} MB (were {sum(map(os.path.getsize,sources()))/1e6:.2f})")
