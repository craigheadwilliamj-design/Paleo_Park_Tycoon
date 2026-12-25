"""Animal shelters: timber, a rock den and thatch, each small, medium and large. Drawn by PixelLab like the plants (plants.py), the small
ones from our buildings and the bigger ones with the picked small one as the reference. The ones the user picked are in art/buildings/.
Each has a second picture, <name>-front.png: the same without its opening, which the renderer puts in front of whoever is inside.

  python3 tools/sprites/shelters.py draw <timber|rock|thatch>-<s|m|l> <seed> <out folder>   (needs PixelLab access, AGENTS.md)
  python3 tools/sprites/shelters.py cut     (writes every -front.png again; run it after replacing a picture)
"""
import sys
from PIL import Image,ImageDraw
import plants
ART="art/buildings/shelter-"
WHAT={"timber":"An open-fronted zoo animal shelter of heavy timber: a low, wide gabled roof of mossy green shingles with an exposed king post truss under the ridge, a long front beam, two log posts with diagonal braces standing on round grey footing stones. Tidy, official, understated park architecture.",
"rock":"A naturalistic zoo den of rock: two slim, short stacks of rounded grey-tan boulders at the far sides carrying one long, thick, flat overhanging stone slab as a roof, a very wide, low dark cave beneath, five times wider than either stack, a few ferns and patches of moss on top.",
"thatch":"An open-fronted animal shelter with a thick, shaggy golden thatched roof in three stepped layers, held up at each side by a stout twisted living tree trunk with roots, and a dark back wall of woven branches."}
SIZE={"s":(128,""),"m":(192," A bigger, wider version of the small shelter in the reference: the opening is very wide and fairly tall."),
"l":(240," A giant version, a huge hall tall and wide enough for a Tyrannosaurus rex to walk into: the opening is very wide and very tall, taller than the roof above it is thick.")}
END=" Seen straight on from the front and slightly from above, wider than tall, one single wide, dark, empty opening across nearly the whole front with nothing standing in it, only two thin supports at the far left and far right, a plain dim dark back wall. Flat base. One structure, whole, centered. A clear empty margin at the left and right: nothing touches the edges of the picture. No animals, no people, no text, no grass."
# The outline of each opening, in px of its picture. Thatch hangs into its own, so there only what's dark counts as open.
OPEN={"timber-s":[(14,48),(27,35),(91,35),(104,48),(104,61),(99,66),(99,74),(19,74),(19,66),(14,61)],
"rock-s":[(30,30),(84,30),(82,45),(80,62),(78,73),(37,73),(35,60),(34,45)],
"thatch-s":[(30,38),(90,38),(86,46),(97,58),(95,70),(90,82),(88,88),(33,88),(30,78),(28,66),(24,58),(34,48)],
"timber-m":[(13,67),(31,50),(161,50),(178,67),(178,88),(170,90),(170,103),(20,103),(20,90),(13,88)],
"rock-m":[(26,38),(155,38),(154,60),(155,72),(151,90),(31,90),(27,72),(27,60)],
"thatch-m":[(34,54),(140,54),(140,64),(150,78),(153,90),(148,108),(140,122),(33,122),(26,108),(20,88),(22,76),(34,66)],
"timber-l":[(22,117),(51,86),(187,86),(217,117),(217,181),(211,184),(211,201),(29,201),(29,184),(22,181)],
"rock-l":[(30,40),(210,40),(206,90),(204,115),(202,158),(38,158),(36,120),(32,90)],
"thatch-l":[(44,62),(190,62),(194,76),(204,88),(206,100),(200,122),(193,140),(42,140),(34,122),(29,100),(31,88),(40,76)]}
LINE=(12,9,8,255)
def draw(name,seed,out):
    kind,size=name.split("-"); px,more=SIZE[size]
    plants.REF=(["art/rocks/ledge.png"] if size=="s" else [ART+kind+"-s.png"])+["art/buildings/shed.png","art/animals/tyrannosaurus-stand-east.png" if size=="l" else "art/animals/cotylorhynchus-stand-east.png"]
    plants.C=more+END; plants.P={name:(px,WHAT[kind])}; plants.main(name,seed,out)
def cut():
    for name,shape in OPEN.items():
        im=Image.open(ART+name+".png").convert("RGBA"); w,h=im.size; p=im.load()
        for x in (0,w-1):   # a side that ran to the edge of the picture gets its outline back
            for y in range(h):
                if p[x,y][3]: p[x,y]=LINE
        im.save(ART+name+".png")
        hole=Image.new("1",(w,h)); ImageDraw.Draw(hole).polygon(shape,fill=1); o=hole.load()
        for y in range(h):
            for x in range(w):
                if o[x,y] and (not name.startswith("thatch") or max(p[x,y][:3])<84): p[x,y]=(0,0,0,0)
        im.save(ART+name+"-front.png")
if __name__=="__main__": draw(sys.argv[2],int(sys.argv[3]),sys.argv[4]) if sys.argv[1]=="draw" else cut()
