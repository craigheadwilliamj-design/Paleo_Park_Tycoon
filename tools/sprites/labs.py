"""The three labs' fronts, backs and sides, drawn by rule on buildings.py's timber, stone, roof and sign: Research is a
greenhouse, Time Travel a control center (glazed timber hall, two white wings), Genetics a white clean lab. Fronts and backs are
112 x 108 (7 x 5 tiles, taller for the roof); sides are 80 x 128, front to the left. Run: python3 tools/sprites/labs.py"""
import math, os, random
import buildings as B
from buildings import *
B.FONT.update({"H":["#..#","#..#","#..#","####","#..#","#..#","#..#"],"V":["#...#","#...#","#...#","#...#",".#.#.",".#.#.","..#.."]," ":["..."]*7})
RED=[hx(c) for c in("#5a2228","#7c323a","#9c464c","#b8605f")]
TIN=[hx(c) for c in("#1f4a50","#2f666a","#458486","#64a09c")]
WHITE=[hx(c) for c in("#9aa4a6","#c0c8c8","#dfe4e0","#f6f7f0")]
GLS=[hx(c) for c in("#4f8a8c","#7ab8b4","#a4d6cc","#d8f2e8")]
BARK=[hx(c) for c in("#4a4636","#6a6248","#857a5a","#9c9070")]
W,HH=112,108
GY=HH-1                 # the ground line of the sprite being drawn
def new(w=W,h=HH):
    global GY
    GY=h-1; return Art(Image.new("RGBA",(w,h)))
def gable(a,cx,half,ya,ye,th=11,ramp=ROOF,fill=True):
    for dx in range(-half,half+1):
        yt=round(ya+(ye-ya)*abs(dx)/half)
        if fill:
            for y in range(yt+th,ye+th+1): a.put(cx+dx,y,CREAM[2] if abs(dx)<half-3 else OL)
        for k in range(th+1):
            c=ramp[0] if k in(0,th) or abs(dx)==half or k in(4,8) and (dx//5)%4 else ramp[3 if dx<0 else 2]
            if k==1 and dx<0: c=ramp[4]
            a.put(cx+dx,yt+k,c)
    if fill:
        for dx in range(-half+3,half-2):      # barge boards and a tie beam
            yt=round(ya+(ye-ya)*abs(dx)/half)+th
            for k in range(1,4): a.put(cx+dx,yt+k,WOOD[1 if k==1 else 2] if k<3 else OL)
        for x in range(cx-half+3,cx+half-2):
            for k in range(5): a.put(x,ye+th-2+k,OL if k in(0,4) else WOOD[3 if k==1 else 2])
        for y in range(ya+th+3,ye+th-2):
            for i in range(-2,3): a.put(cx+i,y,OL if abs(i)==2 else WOOD[3 if i==-1 else 2])
    for k in range(th+2):
        for i in range(-2,3): a.put(cx+i,ya-1+k,ramp[0] if abs(i)==2 or k in(0,th+1) else ramp[4 if i<1 else 3])
def post(a,x,y0):
    y1=GY
    for y in range(y0,y1+1):
        for i in range(6): a.put(x+i,y,OL if i in(0,5) else WOOD[3 if i==1 else 2 if i<4 else 1])
    m=y0+10
    for y in(m,m+1,m+3,m+4):
        for i in range(-1,7): a.put(x+i,y,OL if i in(-1,6) else CREAM[3 if i<3 else 1])
    a.box(x-2,y1-5,x+7,y1,CREAM[2])
    for i in range(-1,7): a.put(x+i,y1-1,CREAM[0]); a.put(x+i,y1-4,CREAM[3])
def board2(a,t,cx,cy,ink=hx("#3a5a34")):
    n=sum(FONT_W(c)+1 for c in t)-1; x0=cx-(n+8)//2; x1=x0+n+7
    a.box(x0,cy,x1,cy+12,CREAM[2])
    for x in range(x0+1,x1): a.put(x,cy+1,CREAM[3]); a.put(x,cy+11,CREAM[1])
    x=x0+4
    for ch in t:
        for y,row in enumerate(FONT[ch]):
            for i,q in enumerate(row):
                if q=="#": a.put(x+i,cy+3+y,ink)
        x+=FONT_W(ch)+1
def doors(a,cx,y0,w=9,ramp=None,frame=CREAM):
    ramp=ramp or [hx("#3a241a"),hx("#50342a"),hx("#664436"),hx("#785244")]
    a.box(cx-w-2,y0-2,cx+w+2,GY,frame[2]); a.box(cx-w,y0,cx+w,GY,OL)
    a.planks(cx-w+1,y0+1,cx-1,GY-1,ramp,w=4,shade=1); a.planks(cx+1,y0+1,cx+w-1,GY-1,ramp,w=4,shade=1)
    for s in(-1,1):
        for y in range(y0+4,y0+12):
            for x in range(3,w-2): a.put(cx+s*x,y,hx("#f0cc78") if y>y0+4 else hx("#fff0b8"))
        for y in(y0+16,y0+17): a.put(cx+s*2,y,BRONZE[3])
def shape(a,x0,x1,y0,y1,inside,f,ol=OL):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if inside(x,y): a.put(x,y,ol if not all(inside(x+i,y+j) for i,j in((1,0),(-1,0),(0,1),(0,-1))) else f(x,y))
def disc(a,cx,cy,r,f,ol=OL):
    q=r-.4; shape(a,int(cx-r-1),int(cx+r+1),int(cy-r-1),int(cy+r+1),lambda x,y:math.hypot(x-cx,y-cy)<=q,lambda x,y:f(x-cx,y-cy,math.hypot(x-cx,y-cy)),ol)
def panels(a,x0,x1,y0,y1,stripe=True):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            k=(x-x0)%18; a.put(x,y,WHITE[1] if k==17 else WHITE[3] if k==0 else WHITE[2] if y>y0+2 else WHITE[0])
    if stripe:
        for x in range(x0,x1+1):
            for k in range(4): a.put(x,y0+5+k,TIN[2] if k<3 else TIN[1])
def plinth(a,x0,x1,h=9):
    footing(a,x0,x1,GY-h-3,GY-4)
    for x in range(x0,x1+1):
        for k in range(4): a.put(x,GY-3+k,OL if k in(0,3) else CREAM[2 if k==1 else 0])
    for y in range(GY-h-3,GY+1): a.put(x0,y,OL); a.put(x1,y,OL)
def slab(a,x0,x1,y,h=9):              # a low roof: green shingles over a timber fascia
    a.box(x0,y,x1,y+h+4,WOOD[2])
    for x in range(x0+1,x1):
        for k in range(1,h): a.put(x,y+k,ROOF[4] if k==1 else ROOF[0] if k==h-1 or k==5 else ROOF[3 if k<5 else 2])
        a.put(x,y+h,WOOD[3]); a.put(x,y+h+3,WOOD[1])
def pane(x,y,lit=False):
    return (GLS[3] if (x+y)%31<5 else GLS[2]) if not lit else (hx("#e8f4e4") if (x+y)%31<4 else hx("#bcdcd0"))
def glass(a,x0,y0,x1,y1,step=0,frame=WHITE,f=pane):
    a.box(x0,y0,x1,y1,frame[2]); a.box(x0+1,y0+1,x1-1,y1-1,OL)
    for y in range(y0+2,y1-1):
        for x in range(x0+2,x1-1): a.put(x,y,OL if step and (x-x0)%step==0 else f(x,y))
def gdoors(a,cx,y0,w=9):
    a.box(cx-w-2,y0-2,cx+w+2,GY,WHITE[2]); a.box(cx-w,y0,cx+w,GY,OL)
    for y in range(y0+1,GY):
        for x in range(cx-w+1,cx+w): a.put(x,y,OL if x==cx else pane(x,y))
    for x in(cx-3,cx+3):
        for y in range(GY-17,GY-10): a.put(x,y,WHITE[3] if y<GY-11 else WHITE[0])
def screens(a,x0,y0,n):               # a wall of plain monitors
    for k in range(n):
        x=x0+k*11; a.box(x,y0,x+9,y0+7,hx("#24383c"))
        for i in range(1,9): a.put(x+i,y0+5-((i*(k+3))%4),TIN[3])

# ---------- Research Lab: a greenhouse ----------
def plant(a,cx,y0,h,c,x0,x1):           # a young conifer behind the glass
    for k in range(h):
        y=y0-k; a.put(cx,y,c[0])
        if k>4:
            for i in range(1,round((h-k)*.35+2)*(k%3!=0)+1):
                for q,v in((cx-i,c[1]),(cx+i,c[0])):
                    if x0<q<x1: a.put(q,min(y0-1,y+i//2),v)
GREENS=((LEAF[0],LEAF[1]),(hx("#2f6a4a"),hx("#4f9a64")))
def glasshouse(plants,seed,bars):
    a=new(); R=random.Random(seed)
    a.planks(6,66,105,94,GLS,w=99,shade=0); footing(a,6,105,92,103)
    for y in range(62,92):
        for x in range(6,106): a.put(x,y,OL if x in(6,105) else GLS[2] if (x+y)%17>3 else GLS[3])
    for cx in plants: plant(a,cx,91,R.randint(12,25),R.choice(GREENS),7,104)
    for y in range(20,62):       # glass roof
        t=(y-20)/41; l=round(1+20*(1-t)); r=round(110-20*(1-t))
        for x in range(l,r+1):
            bar=any(x==round(56+k*(r-l)/8) for k in range(-3,4)) or (y-20)%14==0 or y>58
            a.put(x,y,OL if x in(l,r) or y in(20,61) else WHITE[3 if y<58 else 2] if bar else GLS[3] if (x+y*2)%46<9 else GLS[2] if y<40 else GLS[1])
    for x in bars:
        for y in range(62,92):
            for i in range(4): a.put(x+i,y,OL if i in(0,3) else WHITE[3])
    for x in range(4,108):
        for k in range(4): a.put(x,GY-3+k,OL if k in(0,3) else CREAM[2 if k==1 else 0])
        a.put(x,91,OL)
    for y in range(91,GY-3): a.put(6,y,OL); a.put(105,y,OL)
    return a
def research():
    a=glasshouse(list(range(14,40,6))+list(range(74,100,6)),4,(6,21,87,102))
    a.planks(38,62,73,102,BARK); gable(a,56,25,32,50,9); post(a,37,64); post(a,69,64); doors(a,56,GY-30,8); board2(a,"RESEARCH",56,52); return a
def research_back():
    a=glasshouse(range(14,102,7),9,(6,21,38,54,70,87,102))
    a.box(16,88,27,GY,WOOD[2])                                  # a rain barrel under a downpipe
    for y in range(89,GY): a.put(17,y,WOOD[3]); a.put(26,y,WOOD[1]); a.put(21,y,WOOD[1])
    for y in(91,102): [a.put(x,y,IRON) for x in range(17,27)]
    for y in range(62,88): a.put(22,y,OL); a.put(23,y,WHITE[1]); a.put(24,y,OL)
    a.box(74,92,97,95,WOOD[3])                                  # a potting bench
    for x in(75,95): [a.put(x+i,y,OL if i else WOOD[2]) for i in(0,1) for y in range(95,GY)]
    for x,c in((76,hx("#f0cc58")),(84,hx("#e88a9c")),(92,hx("#f0cc58"))):
        a.box(x-1,88,x+3,92,hx("#b8643c")); a.rows([".ooo.","oFcFo","occco","oFcco",".oco."],x-1,83,{"o":OL,"c":LEAF[2] if len(LEAF)>2 else LEAF[1],"F":c})
    return a
def research_side():
    a=new(80,128); R=random.Random(6)
    for y in range(82,112):
        for x in range(8,77): a.put(x,y,OL if x in(8,76) else GLS[2] if (x+y)%17>3 else GLS[3])
    for cx in range(20,74,7): plant(a,cx,111,R.randint(12,25),R.choice(GREENS),9,75)
    footing(a,8,76,112,123)
    for x in range(6,79):
        for k in range(4): a.put(x,GY-3+k,OL if k in(0,3) else CREAM[2 if k==1 else 0])
    for x in range(8,77): a.put(x,111,OL)
    for y in range(111,GY-3): a.put(8,y,OL); a.put(76,y,OL)
    for y in range(14,82):                                      # the hipped glass roof from its end: ridge running away up the picture
        t=(y-14)/67; l=round(3+13*(1-t)); r=round(79-13*(1-t)); hip=(y-48)/33*38 if y>48 else -1
        for x in range(l,r+1):
            dx=x-41; end=abs(dx)<hip; edge=abs(abs(dx)-hip)<1 or y<=48 and dx==0
            bar=(y-14)%14==0 or y>78 or end and dx in(-19,0,19) or not end and abs(dx)==19
            lit=GLS[3] if (x+y*2)%46<9 else GLS[2] if end or dx<0 else GLS[1]
            a.put(x,y,OL if x in(l,r) or y in(14,81) else WHITE[3 if y<78 else 2] if bar or edge else lit)
    for x in(8,30,52,73):
        for y in range(82,111):
            for i in range(4): a.put(x+i,y,OL if i in(0,3) else WHITE[3])
    a.planks(6,82,16,GY-4,BARK)                                 # the porch, end on
    for y in range(82,GY): a.put(16,y,OL)
    for y in range(66,86):
        for x in range(0,20): a.put(x,y,ROOF[0] if x in(0,19) or y in(66,85) or (y-66)%6==5 else ROOF[4 if (y-66)%6==0 else 3])
    for x in range(1,20): a.put(x,86,OL if x in(1,19) else WOOD[2]); a.put(x,87,OL)
    post(a,3,88); return a

# ---------- Time Travel Lab: a control center, a glazed timber hall between two white wings ----------
def wings(a):
    for x0,x1 in((5,32),(79,106)):
        panels(a,x0,x1,66,95); plinth(a,x0,x1)
        for y in range(66,GY): a.put(x0,y,OL); a.put(x1,y,OL)
    slab(a,1,36,55); slab(a,75,110,55)
    glass(a,9,77,21,90,4); glass(a,90,77,102,90,4)
def timetravel():
    a=new(); wings(a)
    lit=lambda x,y:pane(x,y,True)
    for y in range(28,GY):                                     # the glazed front, right up into the gable
        for x in range(28,84):
            if y>28+(28*abs(x-56)/34): a.put(x,y,OL if (x-56)%11==0 or y in(62,) else lit(x,y))
    for x0 in(34,68): screens(a,x0,76,1); a.box(x0-1,86,x0+10,88,WOOD[3]); [a.put(x0+q,y,OL) for q in(0,9) for y in range(89,GY-8)]
    footing(a,30,82,GY-9,GY-4); [a.put(x,GY-3+k,OL if k in(0,3) else CREAM[2 if k==1 else 0]) for x in range(28,85) for k in range(4)]
    gable(a,56,34,18,46,10,fill=False)
    for dx in range(-30,31):
        for k in range(4): a.put(56+dx,29+round(28*abs(dx)/34)+k,OL if k==3 else WOOD[2])
    gdoors(a,56,GY-30,8); post(a,26,56); post(a,81,56); board2(a,"TIME TRAVEL",56,58,TIN[0]); return a
def timetravel_back():
    a=new(); wings(a); panels(a,28,84,56,95,False); plinth(a,28,84)
    gable(a,56,34,18,46,10)
    glass(a,36,62,76,72,8)
    steel_door(a,37,50,GY-28,TIN)
    a.box(57,86,77,GY-2,WHITE[1]); disc(a,67,95,7,lambda x,y,d:OL if d<1.5 or abs(x)==abs(y) else WHITE[0])       # a cooling unit
    post(a,26,56); post(a,81,56); return a
def timetravel_side():
    a=new(80,128)
    for y in range(14,60):                                      # the hall's near roof slope, above the wing
        for x in range(1,79): a.put(x,y,ROOF[0] if x in(1,78) or y in(14,59) or (y-14)%6==5 else ROOF[4 if (y-14)%6==0 else 3 if y<40 else 2])
    for x in range(2,78): a.put(x,60,WOOD[2]); a.put(x,61,OL)
    for y in range(62,72):                                      # a strip of high windows between the two roofs
        for x in range(6,75): a.put(x,y,OL if x in(6,74) or (x-6)%10==0 else pane(x,y,True))
    panels(a,8,75,86,115); plinth(a,8,75)
    for y in range(86,GY): a.put(8,y,OL); a.put(75,y,OL)
    slab(a,5,79,72,12)
    glass(a,19,97,38,110,6); glass(a,47,97,66,110,6)
    post(a,1,62); return a

# ---------- Genetics Lab: a white clean lab ----------
def clean(w,h,top,deck,vents):          # a rounded white box: its flat roof from top to deck, one red stripe, a dark kick strip
    a=new(w,h); x1=w-3
    def box(x,y):
        c=min(x-2,x1-x); return c>=0 and top<=y<=GY and (y>=top+10 or c>=10 or math.hypot(10-c,top+10-y)<=10.3)
    shape(a,0,w-1,top-2,GY,box,lambda x,y:WHITE[2] if y<deck else WHITE[1 if (x-2)%27==0 else 3 if (x-2)%27==1 else 2])
    for x in range(3,x1):
        a.put(x,deck,WHITE[0]); a.put(x,deck+1,OL)
        for k in range(5): a.put(x,deck+5+k,RED[2] if k<4 else RED[1])
        for k in range(5): a.put(x,GY-5+k,hx("#5c6468") if k else OL)
    for x0,y0,n in vents:
        a.box(x0,y0-n,x0+8,y0+8,WHITE[1]); [a.put(x0+2+i,y,WHITE[0]) for y in range(y0+2-n,y0+6,3) for i in range(5)]
    return a
def tank(a,cx,cy):                      # a round window onto a growth tank
    disc(a,cx,cy,14,lambda x,y,d:WHITE[1] if d>11.5 else OL if d>10.5 else hx("#c8ffc0") if d<4 else hx("#7fe08a") if (x*x+(y+3)**2)<70 else hx("#46a868"))
    a.rows([".......ooo..","......oWooo.","......ooooo.","......ooo...","o....oooo...","oo..oooooo..","ooooooooo.o.",".oooooooo...","..oooooo....","...oo.oo....","...o..o.....","...oo.oo...."],cx-6,cy-6,{"o":hx("#22583a"),"W":hx("#e8ffe0")})
    for i,j in((-6,2),(5,-6),(6,4)): a.put(cx+i,cy+j,hx("#e8ffe0"))
def genetics():
    a=clean(W,HH,28,48,((14,30,12),(24,30,9),(88,30,14)))
    for cx in(19,93): tank(a,cx,78)
    a.box(38,72,74,GY,WHITE[2]); a.box(41,75,71,GY,OL)
    for y in range(76,GY):
        for x in range(42,71): a.put(x,y,OL if x in(56,) else hx("#8fd0c8") if (x+y)%19>4 else hx("#d0f2ec"))
    for x in(53,59): [a.put(x,y,WHITE[3]) for y in range(88,95)]
    board2(a,"GENETICS",56,59,hx("#9c464c")); return a
def steel_door(a,x0,x1,y0,c):
    a.box(x0-2,y0-2,x1+2,GY,WHITE[1]); a.box(x0,y0,x1,GY,c[2])
    for y in range(y0+1,GY): a.put(x0+1,y,c[3])
    a.box(x0+3,y0+4,x1-3,y0+11,GLS[2]); [a.put(x1-2-i,y0+17,WHITE[3]) for i in(0,1)]
def genetics_back():
    a=clean(W,HH,28,48,((15,30,14),(79,30,9),(89,30,12)))
    steel_door(a,49,62,GY-29,RED); glass(a,14,65,36,75,7)
    a.box(74,66,100,82,WHITE[1]); [a.put(x,y,WHITE[0]) for y in(69,72,75,78) for x in range(77,98)]      # the air handling
    for x,c in((15,"#7fb8a0"),(23,"#d8a860"),(31,"#7fb8a0")):       # gas bottles against the wall
        a.box(x,86,x+6,GY,hx(c)); a.box(x+2,83,x+4,86,IRON); [a.put(x+1,y,CREAM[3]) for y in range(88,GY-2)]
    [a.put(x,95,IRON) for x in range(14,39)]; return a
def genetics_side():
    a=clean(80,128,14,68,((14,22,10),(52,34,12),(63,34,9)))
    a.box(24,30,44,52,WHITE[1]); [a.put(x,y,WHITE[0]) for y in range(34,50,4) for x in range(27,42)]     # a plant deck on the roof
    a.box(0,79,3,91,CREAM[2])        # the sign, end on
    tank(a,25,99); glass(a,46,88,71,101,8); return a


if __name__ == "__main__":
    for f in (research, timetravel, genetics, research_back, timetravel_back, genetics_back, research_side, timetravel_side, genetics_side):
        f().im.save(os.path.join(DIR, "buildings", f.__name__.replace("_", "-") + ".png"))
