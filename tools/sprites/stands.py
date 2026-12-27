"""The concession stands: the user's stand picture snapped to game pixels (art/source/stand/base.png, lanterns redrawn),
with each stand's awning color and a big topper on the roof peak. Front, back and side (the front end on the left).

  python3 tools/sprites/stands.py
"""
import os, sys
from PIL import Image
from carts import CLEAR, DEEP, EDGE, HI, LOW, OL, PANEL, RED, RED2, ROOF, ROOT, SEAM, WOOD, hx, topper

W, H, UP = 63, 53, 19      # the stand, and the room above it for a topper
IRON = hx("#4a4440")


def lamps(im,xs):
    p=im.load()
    for x0 in xs:
        for j,l in enumerate(["..o..",".oio.","oiiio","oyYyo","oyWyo","oyYyo","oiiio",".ooo."]):
            for i,c in enumerate(l):
                if c!=".": p[x0+i,26+j]={"o":OL,"i":IRON,"y":hx("#ffb000"),"Y":hx("#ffe060"),"W":hx("#fff8c8")}[c]
    return im


def wall(p,x0,x1,y0,y1):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): p[x,y]=OL if x in(x0,x1) else DEEP if (x-x0)%5==0 or y==y0 else PANEL if y<y1-2 else LOW


def stand_back(b):
    im=b.copy();p=im.load();wall(p,7,55,19,47)
    for x in range(7,56): p[x,18]=OL;p[x,48]=OL
    for x in range(7): 
        for y in range(18,26):
            if p[x,y] in(RED,RED2):p[x,y]=WOOD
    for y in range(25,49):     # the staff door
        for x in range(23,40): p[x,y]=OL if x in(23,39) or y==25 else HI if y==26 else WOOD if x in(24,38) or y in(27,36,47) else LOW
    p[36,38]=p[36,39]=EDGE
    for y in range(29,35):
        for x in range(27,36): p[x,y]=OL if x in(27,35) or y in(29,34) else SEAM if y%2 else ROOF
    for a in(12,44):
        for y in range(29,36):
            for x in range(a,a+7): p[x,y]=OL if x in(a,a+6) or y in(29,35) else SEAM if y%2 else ROOF
    return im


def stand_side(b):       # the front end on the left
    im=Image.new('RGBA',(W,H));p=im.load();q=b.load()
    wall(p,6,56,22,47)
    for y in range(48,53):
        for x in range(3,60): p[x,y]=q[x,y] if 9<x<53 else OL
    for x in range(6,57): p[x,48]=OL
    for a in(6,51):      # corner posts on their blocks
        for y in range(22,48):
            for i in range(6): p[a+i,y]=OL if i in(0,5) else HI if i==1 and y<30 else WOOD if i<4 else LOW
        for y in range(47,53):
            for i in range(-3,9):
                if 3<=a+i<60: p[a+i,y]=OL if i in(-3,8) or y in(47,52) else HI if y==48 else WOOD
    for y in range(26,42):      # a wide window at the front end
        for x in range(13,37): p[x,y]=OL if x in(13,36) or y in(26,41) else CLEAR
    for x in range(12,38): p[x,42]=EDGE;p[x,43]=LOW;p[x,44]=OL
    for y in range(30,37):       # shutter vent behind
        for x in range(41,49): p[x,y]=OL if x in(41,48) or y in(30,36) else SEAM if y%2 else ROOF
    for x in range(4,7): p[x,41]=OL;p[x,42]=EDGE;p[x,43]=LOW;p[x,44]=OL    # the counter's end
    p[3,42]=p[3,43]=OL
    for y in range(2,25):      # the roof's slope
        ins=max(0,6-(y-2)*6//20)
        for x in range(ins,W-ins):
            p[x,y]=OL if x in(ins,W-ins-1) or y in(2,24) else hx("#728a48") if y<5 else SEAM if y==5 or y>=22 or (x-31)%7==0 else ROOF
    for k,y in enumerate(range(25,31)):       # the awning end on
        for x in range(max(1,5-k),7): p[x,y]=RED if k<3 else RED2
        p[max(0,4-k),y]=OL
    for x in range(0,7): p[x,31]=OL
    return im


# name|awning color|topper colors, then the topper (outlined like the carts').
STANDS = '''
burger|#d32426|b=#d8913c,B=#f2b45c,H=#ffd28c,s=#fff2cc,g=#4c9a3c,G=#7cc850,c=#ffc832,m=#6b3420,M=#8c4a2c,t=#dc3c2c,d=#a8642c
.....HHHHHHHH.....
...HHHsHHHHBBBb...
..HHsHHHsHHBsBBb..
.HHHHHsHHHHHBBBBb.
.HHsHHHHHsHHBsBBb.
HHHHHHHHHHHBBBBBbb
GGgGGGgGGGgGGgGGgg
.gGGggGGGggGGggGg.
tttttttttttttttttt
cccccccccccccccccc
MMcMMMMMcccMMMMcmm
MMMMMMMMMcMMMMmmmm
.mmmmmmmmmmmmmmmm.
BBBBBBBBBBBBBBBbbb
.BBBBBBBBBBBBbbbb.
..dddddddddddddd..
;
pizza|#3c9a50|b=#c87830,B=#eaa850,H=#fcd088,y=#ffd44c,Y=#ffe888,r=#d8382c,R=#f06048,d=#a82420,g=#4c9a3c,o=#e8a830
..HHHHHHBBBBBBBb..
.HHHBBBBBBBBBBbbb.
HHBBbbbbbbbbbbbbbb
bbYYYYyyyyyyyyyobb
.YYYRRryyyyyRRryo.
.YYRrrrryygyrrrdo.
..YrrrrdyyyyrrdyoX
..YYrrdyyyyyyyyo..
...YyyyygyRRryo...
...YYyyyyRrrrro...
....YyyyyrrrrdX...
....YyRRyyrrdo....
.....YrrryyyoX....
.....YyrdyyoX.....
......YyyyoX......
......YyyoX.......
.......Yyo........
........y.........
;
taco|#2ca49c|s=#f0b040,S=#ffd070,H=#ffe49c,d=#c88428,g=#4c9a3c,G=#84cc50,r=#dc3c2c,R=#f46850,w=#fff6dc,m=#7c4024,c=#ffc832
.......GG.wGG.......
....GGRRGcGGGRRG....
...GRrGgccGgGRrGgG..
..cGgGGmmGGgRRGgGGc.
.GGmGHHHHHHHHHGcGgG.
.RGHHHSSSSSSSSHHmRr.
GgHHSSSSsSSSSSSSHGgG
cHHSSsSSSSSSsSSSSHmc
GHSSSSSSSsSSSSSSSsGg
HSSSsSSSSSSSSSsSSsss
HSSSSSSsSSSSSSSSssss
HSSSSSSSSSSsSSSsssss
SSsSSSSSSSSSSSssssdd
.dssssssssssssssddd.
;
fries|#f0b428|y=#ffd84c,Y=#ffee94,o=#dc9c2c,r=#d32426,R=#ee4c3c,d=#a01517,w=#fff2d4
......Yy....Yy....
..Yy..Yy.Yy.Yy.Yy.
..Yo.YYo.Yo.Yo.Yo.
YyYoYyYoYYoYYoYyYo
YoYoYoYoYyoYyoYoYo
YoYoYoYoYooYooYoYo
YoYoYoYoYoYYoYoYoo
RRoYoYoYoYoYoYoYrr
RRRrYoYoYoYoYorrrd
.RRrrrrrrrrrrrrrd.
.RRrrrwwwwwwrrrrd.
.RRrrwwwwwwwwrrrd.
.RRrrwwwwwwwwrrrd.
..RRrrwwwwwwrrrd..
..RRrrrrrrrrrrrd..
..RRrrrrrrrrrrrd..
...dddddddddddd...
;
smoothie|#e0548c|s=#ffffff,S=#d8385c,p=#f0689c,P=#ff9cc0,o=#ffa838,O=#ffc870,g=#4c9a3c,G=#84cc50,w=#fff4e4,c=#e4eef4,C=#ffffff,d=#c84478,r=#dc2c3c,R=#f8685c
...........ssS
..........sS..
..rr.....Ss...
.gRrrg...sS...
.GgggG..Ss....
.RrrrrwwsSww..
.rrrrwwwwwwwc.
..rCCCCCCCCCCC
..CCCCCCCCCCCc
...PPPPpppppd.
...PPPpppppdd.
...PPPPppppd..
...PPPpppppd..
...OOPPpppoo..
....OOOPpooo..
....OOOoooo...
....OOOoooo...
.....OOooo....
;
coffee|#7a4a2c|w=#ffffff,W=#e4d8c8,l=#5c3a26,L=#7c5438,k=#c08850,K=#d8a468,d=#9c6838,b=#4a2a1c,B=#8c5a38,s=#f4f4f0
...LLLLLLLLll....
...LLLLLLLLll....
.LLLLLLLLLLLLlll.
.LLLLLLLLLLLllll.
..wwwwwwwwwwWWW..
..wwwwwwwwwwWWW..
..KKKKKKKKkkkkd..
..KKKKbbbKkkkkd..
..KKKbBbbbkkkkd..
..KKKbbBbbkkkkd..
...KKbbbBbkkkd...
...KKKbbbkkkkd...
...KKKKKkkkkkd...
...wwwwwwwwWWW...
...wwwwwwwwWWW...
...wwwwwwwwWWW...
....wwwwwwWWW....
;
plush|#8a5a9c|t=#58b45c,T=#8cdc80,s=#d4f0a8,d=#3c8848,e=#1c1512,w=#ffffff,r=#f0709c,R=#c84878
...TTTt.............
..TTTTTt............
..TeTTTt............
..TTTTrt............
..TTTTtt............
...sTTt.............
...sTtt.............
...sTTt..d..d.......
...sTTtddTTdTTd.....
..rrrrrrTTTTTTTtd...
.rrRrrRrTTTTTTTTttd.
...sTTTTTTTTTTTTtttd
...ssTTTTTTTTTTttttt
...ssssTTTTTTttttdd.
...tTTsssssssttTtd..
...tTTt.......tTTt..
...tTTt.......tTTt..
...ssst.......ssst..
;
hats|#e08428|k=#4a86c8,K=#34639c,L=#78b0e4,y=#f6d24c,Y=#d8a030,e=#1c1512,w=#fff6e4
......yy...yy.......
.....yyYY.yyYY......
..yy.yyYYyyYYY.yy...
.yyYYLLLLLLLLkyyYY..
..yLLLLLLkkkkkkkYY..
..LLLLLkkkkkkkkkk...
.LLLLkkkkkkkwwwkkk..
.LLLkkkkkkkkwewkkkk.
LLLkkkkkkkkkwwwkkkkk
LLkkkkkkkkkkkkkkkkkk
kkkkkkkkkkkkkkkkkKKK
KKKKKKKKKKwwKwwKwwKK
KKKKKKKKKKwKKwKKwKKK
.KKKKKKKKK..........
'''


def main(out):
    base = Image.open(os.path.join(ROOT, "source", "stand", "base.png")).convert("RGBA")
    views = {"": lamps(base.copy(), (5, 53)), "-back": stand_back(base), "-side": stand_side(base)}
    minders = Image.open(os.path.join(ROOT, "people", "vendors.png")).convert("RGBA")
    for n, part in enumerate(STANDS.strip().split(";\n")):
        first, *rows = part.strip("\n").split("\n"); name, color, key = first.split("|")
        top = topper(rows, dict(k.split("=") for k in key.split(","))); c = hx(color); d = tuple(int(k * .74) for k in c[:3]) + (255,)
        for suffix, v in views.items():
            v = v.copy(); p = v.load()
            for y in range(18, 32):      # the awning
                for x in range(W): p[x, y] = c if p[x, y] == RED else d if p[x, y] == RED2 else p[x, y]
            im = Image.new("RGBA", (W, H + UP)); im.alpha_composite(v, (0, UP))
            im.alpha_composite(top, ((W - top.width) // 2, max(0, UP + (5 if suffix == "-side" else 3) - top.height)))
            im.save(os.path.join(out, f"stand-{name}{suffix}.png"))
            if not suffix:      # its picture on the menu and its page, with two people in it
                card = Image.new("RGBA", im.size)
                for k, x in ((n, 9), (n + 3, 29)): card.alpha_composite(minders.crop((24, k % 10 * 36, 48, k % 10 * 36 + 21)), (x, UP + 20))
                card.alpha_composite(im); card.save(os.path.join(out, f"stand-{name}-card.png"))


if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "buildings"))
