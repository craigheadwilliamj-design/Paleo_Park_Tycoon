"""Draft fronts for the three labs, three options each (r1-r3, t1-t3, g1-g3), for the user to pick from. The picks move into
buildings.py with their backs and sides, and this file goes away. Run: python3 tools/sprites/lab_options.py <out folder>"""
import sys, os, math, random
import buildings as B
from buildings import *
B.FONT.update({"H":["#..#","#..#","#..#","####","#..#","#..#","#..#"],"V":["#...#","#...#","#...#","#...#",".#.#.",".#.#.","..#.."]," ":["..."]*7})
W,HH,GY=112,108,107
TEAL=[hx(c) for c in("#0f3f4a","#1a6d78","#2fa8ac","#6fdcd2","#d6fff4")]
AMB=[hx(c) for c in("#7a4a1c","#c07c2c","#f0b848","#ffe08a","#fff6cc")]
RED=[hx(c) for c in("#5a2228","#7c323a","#9c464c","#b8605f")]; BLUEP=[hx(c) for c in("#2f3a5c","#435078","#5a6894","#7482ac")]; TIN=[hx(c) for c in("#1f4a50","#2f666a","#458486","#64a09c")]
COP=[hx(c) for c in("#2c5a50","#3f7a6a","#5a9c86","#7fbda2","#b4dcc4")]; WHITE=[hx(c) for c in("#9aa4a6","#c0c8c8","#dfe4e0","#f6f7f0")]; GLS=[hx(c) for c in("#4f8a8c","#7ab8b4","#a4d6cc","#d8f2e8")]
new=lambda:Art(Image.new("RGBA",(W,HH)))
def roof(a,x0,x1,y0,y1,slant=9,ramp=ROOF):
    for y in range(y0,y1+1):
        t=(y-y0)/(y1-y0); l=round(x0+slant*(1-t)); r=round(x1-slant*(1-t)); k=(y-y0)%6
        for x in range(l,r+1):
            a.put(x,y,ramp[0] if x in(l,r) or y in(y0,y1) or k==5 else ramp[4] if k==0 else ramp[3] if k<3 else ramp[2])
    for x in range(x0,x1+1):
        if (x-x0)%4<2: a.put(x,y1+1,ramp[0])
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
def post(a,x,y0,y1=GY):
    for y in range(y0,y1+1):
        for i in range(6): a.put(x+i,y,OL if i in(0,5) else WOOD[3 if i==1 else 2 if i<4 else 1])
    m=y0+10
    for y in(m,m+1,m+3,m+4):
        for i in range(-1,7): a.put(x+i,y,OL if i in(-1,6) else CREAM[3 if i<3 else 1])
    a.box(x-2,y1-5,x+7,y1,CREAM[2])
    for i in range(-1,7): a.put(x+i,y1-1,CREAM[0]); a.put(x+i,y1-4,CREAM[3])
def wall(a,x0,x1,y0,ramp,posts=True,foot=9):
    a.planks(x0,y0,x1,GY-foot-4,ramp); footing(a,x0,x1,GY-foot-3,GY-4)
    for x in range(x0,x1+1):
        for k in range(4): a.put(x,GY-3+k,OL if k in(0,3) else CREAM[2 if k==1 else 0])
    for x in range(x0,x1+1): a.put(x,y0-1,OL)
    if posts: post(a,x0-1,y0-2); post(a,x1-4,y0-2)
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
def win(a,x0,y0,x1,y1,glass=hx("#2a2430"),frame=CREAM):
    a.box(x0,y0,x1,y1,frame[2]); a.box(x0+2,y0+2,x1-2,y1-2,glass)
    for x in range(x0+1,x1): a.put(x,y0+1,frame[3]); 
def doors(a,cx,y0=GY-30,w=9,ramp=None,frame=CREAM):
    ramp=ramp or [hx("#3a241a"),hx("#50342a"),hx("#664436"),hx("#785244")]
    a.box(cx-w-2,y0-2,cx+w+2,GY,frame[2]); a.box(cx-w,y0,cx+w,GY,OL)
    a.planks(cx-w+1,y0+1,cx-1,GY-1,ramp,w=4,shade=1); a.planks(cx+1,y0+1,cx+w-1,GY-1,ramp,w=4,shade=1)
    for s in(-1,1):
        for y in range(y0+4,y0+12):
            for x in range(3,w-2): a.put(cx+s*x,y,hx("#f0cc78") if y>y0+4 else hx("#fff0b8"))
        for y in(y0+16,y0+17): a.put(cx+s*2,y,BRONZE[3])
def disc(a,cx,cy,r,f,ol=OL):
    q=r-.4; shape(a,int(cx-r-1),int(cx+r+1),int(cy-r-1),int(cy+r+1),lambda x,y:math.hypot(x-cx,y-cy)<=q,lambda x,y:f(x-cx,y-cy,math.hypot(x-cx,y-cy)),ol)
def shape(a,x0,x1,y0,y1,inside,f,ol=OL):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if inside(x,y): a.put(x,y,ol if not all(inside(x+i,y+j) for i,j in((1,0),(-1,0),(0,1),(0,-1))) else f(x,y))
def swirl(x,y,d,r):
    v=math.sin(math.atan2(y,x)*3+d*.42); q=1-d/r
    return TEAL[4] if q>.82 else TEAL[3] if v>.45 or q>.66 else TEAL[2] if v>-.35 else TEAL[1]
def shelf(a,x0,y0,x1,y1,seed):       # books and jars behind a lit window
    R=random.Random(seed); win(a,x0,y0,x1,y1,AMB[2])
    for yy in range(y0+3,y1-2):
        for x in range(x0+3,x1-2): a.put(x,yy,AMB[3] if yy<y0+6 else AMB[2])
    m=(y0+y1)//2+1
    for by in(m,y1-3):
        x=x0+3
        while x<x1-3:
            h=R.choice((4,5,6)); c=hx(R.choice(("#8c3a32","#3f6f8a","#4f7a44","#6b4060","#5a4128")))
            if R.random()<.2: x+=2; continue
            for k in range(1,h): a.put(x,by-k,c)
            a.put(x,by-h,tuple(min(255,v+50) for v in c)); x+=1
        for x in range(x0+3,x1-2): a.put(x,by,WOOD[0])
BR={"o":OL,"B":BRONZE[2],"b":BRONZE[1],"h":BRONZE[3]}
# --- research
def r1():
    a=new(); wall(a,6,105,64,[hx(c) for c in("#4a4636","#6a6248","#857a5a","#9c9070")]); roof(a,1,110,26,63,12)
    a.box(86,14,96,36,STONE[2]); footing(a,87,95,17,35); a.box(84,12,98,16,STONE[3])
    shelf(a,12,71,31,89,3); shelf(a,80,71,99,89,8)
    a.planks(38,62,73,94,[hx(c) for c in("#4a4636","#6a6248","#857a5a","#9c9070")]); footing(a,38,73,95,103)
    gable(a,56,29,18,46); post(a,33,58); post(a,73,58); doors(a,56); board2(a,"RESEARCH",56,46)
    a.rows([".oooo...","ohhBBo..","ohoooBo.","oBo.oBo.","oBoooBo.",".oBBbo..","..ooobo.",".....obo","......oo"],52,9,BR); return a
def r2():
    a=new(); P=[hx(c) for c in("#4a4636","#6a6248","#857a5a","#9c9070")]
    wall(a,6,105,70,P); roof(a,1,110,46,69,8); shelf(a,11,75,25,90,3); shelf(a,87,75,101,90,8)
    for y in range(44,GY+1):
        for x in range(28,85):
            e=x in(28,84) or y==GY; r=(y-44)//6; q=(x+(r%2)*5)%10; v=0 if q==9 or (y-44)%6==5 else 3 if (y-44)%6==0 else 2
            v=max(0,v-(1 if x>74 else 0)); a.put(x,y,OL if e else STONE[min(4,v+(1 if x<38 and v else 0))])
    D=lambda x,y:math.hypot((x-56)/32,(y-44)/34)
    def dome(x,y):
        t=math.sqrt(max(.01,1-((y-44)/34)**2)); u=(x-56)/32/t; seam=any(abs(u-k)*32*t<.6 for k in(-.75,-.42,.42,.75))
        l=math.hypot((x-44)/20,(y-28)/16); return COP[1] if seam else COP[4 if l<.62 else 3 if l<1.35 else 2]
    shape(a,24,88,8,46,lambda x,y:D(x,y)<=.988,dome)
    a.box(23,42,89,48,COP[2]); 
    for x in range(24,89): a.put(x,43,COP[4]); a.put(x,47,COP[0])
    for y in range(12,42):
        for x in range(57,70):
            if math.hypot((x-56)/32,(y-44)/34)<.95: a.put(x,y,OL if x in(57,69) else hx("#141c30"))
    dx,dy=.485,-.875             # telescope: along (dx,dy) from its foot
    def tube(l0,l1,w): return lambda x,y:(lambda p,q:l0<=p<=l1 and abs(q)<=w)((x-61)*dx+(y-37)*dy,(x-61)*-dy+(y-37)*dx)
    sh=lambda x,y:BRONZE[(lambda q:3 if q<-1 else 2 if q<1.6 else 1)((x-61)*-dy+(y-37)*dx)]
    shape(a,50,95,0,41,tube(0,22,3.2),sh); shape(a,50,95,0,41,tube(16,33,4.2),sh); shape(a,50,95,0,41,tube(31,36,5.4),sh)
    doors(a,56); board2(a,"RESEARCH",56,55); return a
def r3():
    a=new(); R=random.Random(4)
    a.planks(6,66,105,94,GLS,w=99,shade=0); footing(a,6,105,92,103)
    for y in range(62,92):
        for x in range(6,106): a.put(x,y,OL if x in(6,105) else GLS[2] if (x+y)%17>3 else GLS[3])
    for cx in list(range(14,40,6))+list(range(74,100,6)):       # the planting inside
        h=R.randint(12,25); c=R.choice(((LEAF[0],LEAF[1]),(hx("#2f6a4a"),hx("#4f9a64"))))
        for k in range(h):
            y=91-k; a.put(cx,y,c[0])
            if k>4:
                w=round((h-k)*.35+2)*(k%3!=0)
                for i in range(1,w+1):
                        for q,v in((cx-i,c[1]),(cx+i,c[0])):
                            if 7<q<104: a.put(q,min(90,y+i//2),v)
    for y in range(20,62):       # glass roof
        t=(y-20)/41; l=round(1+20*(1-t)); r=round(110-20*(1-t))
        for x in range(l,r+1):
            bar=any(x==round(56+k*(r-l)/8) for k in range(-3,4)) or (y-20)%14==0 or y>58
            a.put(x,y,OL if x in(l,r) or y in(20,61) else WHITE[3 if y<58 else 2] if bar else GLS[3] if (x+y*2)%46<9 else GLS[2] if y<40 else GLS[1])
    for x in(6,21,87,102):
        for y in range(62,92):
            for i in range(4): a.put(x+i,y,OL if i in(0,3) else WHITE[3])
    for x in range(4,108):
        for k in range(4): a.put(x,GY-3+k,OL if k in(0,3) else CREAM[2 if k==1 else 0])
        a.put(x,91,OL)
    for y in range(91,GY-3): a.put(6,y,OL); a.put(105,y,OL)
    a.planks(38,62,73,102,[hx(c) for c in("#4a4636","#6a6248","#857a5a","#9c9070")]); gable(a,56,25,32,50,9); post(a,37,64); post(a,69,64); doors(a,56,w=8); board2(a,"RESEARCH",56,52); return a
# --- time travel
def hut(a,x0,x1,ramp,y=68):
    wall(a,x0+4,x1-4,y,ramp,True); roof(a,x0,x1,y-26,y-1,6)
# Modern park architecture (timber, stone, glass, green roofs) with white facility panels and one teal stripe. No portals,
# clocks or gears: the user found those too kooky.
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
def stone(a,x0,x1,y0):
    for y in range(y0,GY+1):
        for x in range(x0,x1+1):
            r=(y-y0)//6; q=(x-x0+(r%2)*5)%10; v=0 if q==9 or (y-y0)%6==5 else 3 if (y-y0)%6==0 else 2
            a.put(x,y,OL if x in(x0,x1) or y in(y0,GY) else STONE[v])
def mast(a,x,y0,y1):
    for y in range(y0,y1+1): a.put(x-1,y,OL); a.put(x,y,WHITE[1]); a.put(x+1,y,OL)
    for y in range(y0+5,y1-3,8): [a.put(x+i,y,OL) for i in range(-5,6)]; [a.put(x+i,y-1,OL) for i in(-5,5)]
    a.box(x-1,y0-2,x+1,y0,hx("#d8584a"))
DRONE=["ooooooo.........ooooooo","oSSSSSo.........oSSSSSo","ooooooo.........ooooooo","...oo...ooooooo...oo...","...oo.ooWWWWWWWoo.oo...","...ooooWWWWWWWWWoooo...","...oSSoWoooooooWoSSo...","....oooWoTTTTToWooo....","......owoooooowo.......",".......owwwwwwo........","......o.oooooo.o.......",".....o..........o......"]
DK={"o":OL,"S":WHITE[1],"W":WHITE[3],"w":WHITE[1],"T":TIN[2]}
def screens(a,x0,y0,n):               # a wall of plain monitors
    for k in range(n):
        x=x0+k*11; a.box(x,y0,x+9,y0+7,hx("#24383c"))
        for i in range(1,9): a.put(x+i,y0+5-((i*(k+3))%4),TIN[3])
def t1():      # operations station: a stone core, a long low roof, ribbon windows, a radio mast
    a=new(); mast(a,22,8,40)
    a.box(84,39,100,49,WHITE[1]); [a.put(x,40,WHITE[3]) for x in range(85,100)]      # an air handler
    for y in(43,45,47): [a.put(x,y,STONE[0]) for x in range(87,98)]
    panels(a,36,105,62,95); plinth(a,36,105)
    for y in range(62,GY): a.put(105,y,OL)
    stone(a,7,37,40); slab(a,3,41,33,7); slab(a,34,110,49)
    glass(a,80,74,101,88,7); glass(a,13,58,31,72,6)
    a.box(14,82,30,95,WHITE[2]); a.box(16,84,28,93,TIN[2])      # a plain facility plaque
    for y,l in((86,9),(88,7),(90,10)): [a.put(18+i,y,WHITE[3]) for i in range(l)]
    gdoors(a,58,GY-30); post(a,40,63); post(a,71,63); board2(a,"TIME TRAVEL",73,48,TIN[0]); return a
def t2():      # drone depot: a timber gable over white panels, a bay with a drone on its pad, and a staff door
    a=new(); panels(a,6,105,58,95); plinth(a,6,105)
    for y in range(58,GY): a.put(6,y,OL); a.put(105,y,OL)
    gable(a,56,54,24,48,11)
    a.box(37,66,97,GY,WHITE[1]); a.box(39,68,95,GY,OL)          # the bay, its shutter rolled up
    for y in range(69,GY):
        for x in range(40,95): a.put(x,y,WHITE[3 if (y-69)%3==0 else 1 if (y-69)%3==1 else 0] if y<76 else OL if y==76 else hx("#38484a") if y<96 else hx("#4c5a5c"))
    screens(a,42,79,2); a.box(82,79,92,95,WOOD[1])
    for y in(84,90): [a.put(x,y,OL) for x in range(82,93)]
    for x in range(46,86): a.put(x,103,CREAM[3] if x%6<3 else OL)
    a.box(50,99,82,102,WHITE[1]); a.rows(DRONE,55,87,DK)
    a.box(12,GY-30,30,GY,WHITE[1]); a.box(14,GY-28,28,GY,TIN[2]); glass(a,17,GY-25,25,GY-15)
    for x in(25,26): a.put(x,GY-11,WHITE[3])
    post(a,5,60); post(a,101,60); board2(a,"TIME TRAVEL",56,46,TIN[0]); return a
def t3():      # control centre: a glazed timber hall between two white wings, screens and desks inside
    a=new()
    for x0,x1 in((5,32),(79,106)):
        panels(a,x0,x1,66,95); plinth(a,x0,x1)
        for y in range(66,GY): a.put(x0,y,OL); a.put(x1,y,OL)
    slab(a,1,36,55); slab(a,75,110,55)
    glass(a,9,77,21,90,4); glass(a,90,77,102,90,4)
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
# --- genetics
def egg(a,cx,by,w,h,c=CREAM,glow=True):
    for y in range(h):
        t=(y+.5)/h; r=w/2*math.sqrt(max(0,1-abs((t-.6)/(.6 if t<.6 else .42))**1.65))
        for x in range(-math.ceil(r),math.ceil(r)+1):
            if abs(x)<=r: a.put(cx+x,by-h+1+y,OL if abs(x)>r-1 or y in(0,h-1) else c[3] if x<-r*.1 and t<.65 else c[2] if x<r*.45 else c[1])
    for i,j in((-1,.35),(1,.55),(0,.75)): a.put(cx+round(i*w*.18),by-h+round(h*j),hx("#a8785a"))
def g1():
    a=new(); wall(a,6,105,64,RED); roof(a,1,110,32,63,12)
    a.planks(20,56,91,95,RED); footing(a,20,91,96,103); gable(a,56,44,16,46,12); post(a,17,58); post(a,89,58)
    for x0 in(24,68):            # an incubator each side of the door
        a.box(x0,65,x0+20,94,CREAM[2]); a.box(x0+2,67,x0+18,92,AMB[1]); cx=x0+10
        for y in range(68,92):
            for x in range(x0+3,x0+18): d=math.hypot(x-cx,y-80); a.put(x,y,AMB[4] if d<8.5 else AMB[3] if d<11 else AMB[2])
        a.box(x0+3,88,x0+17,91,IRON); egg(a,cx,89,12,16); a.rows(["orrro","orrro",".ooo."],cx-2,68,{"o":IRON,"r":hx("#ff8a5a")})
    doors(a,56,GY-31,8,RED); board2(a,"GENETICS",56,47,hx("#7c323a")); egg(a,56,17,12,15,BRONZE); return a
def g2():
    a=new(); wall(a,6,105,70,RED); roof(a,1,110,44,69,8)
    for x in(12,82): win(a,x,76,x+17,91,hx("#24303c")); [a.box(x+3+k*4,79,x+6+k*4,88,(hx("#8fe08a"),hx("#f08a7a"),hx("#8ac8f0"))[k]) for k in range(3)]
    a.box(32,64,80,GY,WOOD[2]); a.planks(37,65,75,95,RED); footing(a,37,75,96,104); [a.put(x,GY-2+k,OL if k==2 else CREAM[2 if k==0 else 0]) for x in range(37,76) for k in range(3)]; post(a,32,62); post(a,75,62)
    for y in range(8,62):        # the glass column
        for x in range(-15,16): a.put(56+x,y,OL if abs(x)==15 else hx("#d6f4f0") if x in(-12,-11) else hx("#1d3f4c") if abs(x)<11 else hx("#5fa0a4"))
    for y in range(9,62):
        p=(y-9)*math.pi/13; x1,x2=9*math.sin(p),-9*math.sin(p)
        if (y-9)%4==1 and abs(x1)>2:
            for x in range(round(min(x1,x2)),round(max(x1,x2))+1): a.put(56+x,y,hx("#f0cc78") if x<0 else hx("#8fe0a0"))
        for x,c,f in sorted(((x1,(hx("#ff7a6a"),hx("#b84440")),math.cos(p)),(x2,(CREAM[3],CREAM[0]),-math.cos(p))),key=lambda q:q[2]):
            for i in(-1,0,1): a.put(56+round(x)+i,y,c[0] if f>0 else c[1])
    for y0,w in((2,18),(60,20)):
        a.box(56-w,y0,56+w,y0+7,WHITE[1]); [a.put(x,y0+1,WHITE[3]) for x in range(57-w,56+w)]; [a.put(x,y0+6,WHITE[0]) for x in range(57-w,56+w)]
    doors(a,56,GY-24,8,RED); board2(a,"GENETICS",56,66,hx("#7c323a")); return a
def g3():
    a=new()
    def box(x,y):
        c=min(x-2,109-x); return c>=0 and 28<=y<=GY and (y>=38 or c>=10 or math.hypot(10-c,38-y)<=10.3)
    shape(a,0,W-1,26,GY,box,lambda x,y:WHITE[2] if y<48 else WHITE[1 if (x-2)%27==0 else 3 if (x-2)%27==1 else 2])
    for x in range(3,109):
        a.put(x,48,WHITE[0]); a.put(x,49,OL)
        for k in range(5): a.put(x,53+k,RED[2] if k<4 else RED[1])
        for k in range(5): a.put(x,GY-5+k,hx("#5c6468") if k else OL)
    for x0,h in((14,12),(24,9),(88,14)): a.box(x0,30-h,x0+8,38,WHITE[1]); [a.put(x0+2+i,y,WHITE[0]) for y in range(32-h,36,3) for i in range(5)]
    for cx in(19,93):            # round windows onto the growth tanks
        disc(a,cx,78,14,lambda x,y,d:WHITE[1] if d>11.5 else OL if d>10.5 else hx("#c8ffc0") if d<4 else hx("#7fe08a") if (x*x+(y+3)**2)<70 else hx("#46a868"))
        a.rows([".......ooo..","......oWooo.","......ooooo.","......ooo...","o....oooo...","oo..oooooo..","ooooooooo.o.",".oooooooo...","..oooooo....","...oo.oo....","...o..o.....","...oo.oo...."],cx-6,72,{"o":hx("#22583a"),"W":hx("#e8ffe0")})
        for i,j in((-6,2),(5,-6),(6,4)): a.put(cx+i,78+j,hx("#e8ffe0"))
    a.box(38,72,74,GY,WHITE[2]); a.box(41,75,71,GY,OL)
    for y in range(76,GY):
        for x in range(42,71): a.put(x,y,OL if x in(56,) else hx("#8fd0c8") if (x+y)%19>4 else hx("#d0f2ec"))
    for x in(53,59): [a.put(x,y,WHITE[3]) for y in range(88,95)]
    board2(a,"GENETICS",56,59,hx("#9c464c")); return a
if __name__=="__main__":
    OUT = sys.argv[1]
    o=Image.new("RGB",(W*5*3,HH*5*3),"#7b8a57")
    for j,row in enumerate(((r1,r2,r3),(t1,t2,t3),(g1,g2,g3))):
        for i,f in enumerate(row):
            im=f().im; im.save(os.path.join(OUT, f.__name__ + ".png")); q=im.resize((W*5,HH*5),0); o.paste(q,(i*W*5,j*HH*5),q)
    o.save(os.path.join(OUT, "sheet.png"))
