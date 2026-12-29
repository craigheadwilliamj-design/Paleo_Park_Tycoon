"""The UI's icons: art/ui/icons.png, one row of 12 x 12 cells in the order below, which src/view/icons.js repeats
(ICONS). Each is 10 x 10 letters (PAL), and the dark outline is added around it. Run from the repo root:
python3 tools/sprites/icons.py. Add new ones at the end, here and in icons.js."""
from PIL import Image

PAL = {"y": "#f2c14e", "Y": "#c98a2b", "w": "#fff6df", "r": "#d9553f", "R": "#a33a2c", "b": "#5bb5d6", "B": "#3585ab", "g": "#7cb75a", "G": "#4c8540", "n": "#a8693c", "N": "#754325", "s": "#e8b88a", "k": "#2a1d16", "o": "#e88b3a", "m": "#b9c0b4", "M": "#7f8a80", "p": "#9b6bb5"}
OUTLINE = "#2a1d16"

ICONS = {
    "ask": """
...wwww...
..ww..ww..
..ww..ww..
......ww..
.....ww...
....ww....
....ww....
..........
....ww....
....ww....""",
    "check": """
..........
........gg
.......ggg
......ggg.
gg...ggg..
ggg.ggg...
.ggggg....
..ggg.....
...G......
..........""",
    "lock": """
...mmmm...
..mm..mm..
..m....m..
..m....m..
.yyyyyyyy.
.yyyyyyyY.
.yyykkyyY.
.yyykkyyY.
.yyyyyyyY.
.YYYYYYYY.""",
    "dna": """
......bb.p
.....b.wpp
....pbwp.b
....pp.bbb
...wpbbb..
..bbbpw...
bbb.pp....
b.pwbp....
ppw.b.....
p.bb......""",
    "ticket": """
..........
oooooooooo
owwwwwwwwo
owwwoowwwo
.owoooowo.
.owoooowo.
owwwoowwwo
owwwwwwwwo
YYYYYYYYYY
..........""",
    "drone": """
mmm....mmm
.m......m.
.mm....mm.
..mmmmmm..
.mmwbbwmM.
.mmwbbwmM.
..MMMMMM..
..M....M..
.MM....MM.
..........""",
    "path": """
...YwwY...
...YwwY...
....YwwY..
.....YwwY.
.....YwwY.
....YwwwY.
..YwwwwY..
.YwwwwY...
YwwwwY....
YwwwwY....""",
    "coin": """
...yyyy...
.yywwyyyy.
.ywyyyyyY.
ywyyYYyyyY
ywyYyyyyyY
yyyyYYyyyY
yyyyyyYyyY
.yyYYYyyY.
.yyyyyyYY.
...YYYY...""",
    "star": """
....yy....
....yy....
...ywyy...
yyyywyyyyy
.yywyyyyY.
..yyyyyY..
..yyyyyY..
.yyyYYyyY.
.yyY..YyY.
.Y......Y.""",
    "guest": """
...nnnn...
..nnnnnn..
..nssssn..
..skssks..
..ssssss..
...ssss...
.bbbbbbbb.
.bbbbbbBB.
.sbbbbBBs.
..bbbbBB..""",
    "sun": """
....yy....
.y......y.
...yyyy...
..ywwyyy..
y.ywyyyy.y
y.yyyyyY.y
..yyyyYY..
...yYYY...
.y......y.
....yy....""",
    "meat": """
.....rrr..
...rrrrrr.
..rrwwrrrR
.rrrwwrrrR
.rrrrrrrRR
.rrrrrrRR.
..RrrRRR..
.w.RRR....
www.......
.ww.......""",
    "drop": """
....bb....
....bb....
...bbbb...
...bwbb...
..bwbbbb..
..bwbbbB..
.bbbbbbBB.
.bbbbbBBB.
..bbBBBB..
...BBBB...""",
    "ball": """
...oooo...
..owwoow..
.owwooowo.
.owooowoo.
oooowwoooY
wwwwoowwwY
ooowoooooY
.oowoooYY.
..owoYYY..
...YYYY...""",
    "heart": """
.rrr..rrr.
rwwrrrrrrr
rwrrrrrrrR
rrrrrrrrrR
rrrrrrrrRR
.rrrrrrRR.
..rrrrRR..
...rrRR...
....RR....
..........""",
    "happy": """
...gggg...
.gggggggg.
.gggggggg.
ggkggggkgG
ggkggggkgG
gggggggggG
ggkggggkgG
.ggkkkkgG.
.ggggggGG.
...GGGG...""",
    "meh": """
...yyyy...
.yyyyyyyy.
.yyyyyyyy.
yykyyyykyY
yykyyyykyY
yyyyyyyyyY
yyyyyyyyyY
.ykkkkkkY.
.yyyyyyYY.
...YYYY...""",
    "bell": """
....yy....
...yyyy...
..ywyyyy..
..ywyyyY..
..ywyyyY..
..yyyyyY..
.yyyyyyyY.
yyyyyyyyYY
YYYYYYYYYY
...kYYk...""",
    "hammer": """
..mmmmmm..
.mwmmmmMM.
.mmmmmmMM.
..MMnnMM..
....nN....
....nN....
....nN....
....nN....
....nN....
....NN....""",
    "flask": """
...wwww...
....ww....
....ww....
....ww....
...w..w...
..w.pp.w..
..wppppw..
.wpppwppw.
.wppppppw.
..wwwwww..""",
    "move": """
....ww....
...wwww...
....ww....
.w..ww..w.
wwwwwwwwww
wwwwwwwwww
.w..ww..w.
....ww....
...wwww...
....ww....""",
    "crate": """
nnnnnnnnnn
nNNNNNNNNn
nNnnnnnNNn
nNNnnnNnNn
nNnNnNnnNn
nNnnNnnnNn
nNnNnNnnNn
nNNNNNNNNn
nnnnnnnnnn
NNNNNNNNNN""",
    "dozer": """
...ooo....
...o.oo...
...o..o...
m..oooooo.
m.oooooooo
m.ooooooYY
mmYYYYYYYY
m.kkkkkkkk
.kMkMkMkMk
..kkkkkkkk""",
    "fence": """
.nn....nn.
.nn....nn.
nnnnnnnnnn
NNNNNNNNNN
.nN....nN.
.nN....nN.
nnnnnnnnnn
NNNNNNNNNN
.nN....nN.
.nN....nN.""",
    "paw": """
...nn.nn..
...nn.nn..
.n.nn.nn.n
nn.......n
n..nnnn.nn
..nnnnnn..
.nnnnnnnn.
.nnnnnnnn.
..nnn.nn..
..........""",
    "leaf": """
.......ggg
....gggggg
..gggwgggG
.gggwggggG
.ggwgggGG.
gggwggGGG.
ggwggGGG..
gwGGGG....
.N........
N.........""",
    "info": """
....ww....
....ww....
..........
...www....
....ww....
....ww....
....ww....
....ww....
...wwww...
..........""",
    "gear": """
....mm....
.mm.mm.mm.
.mmmmmmmM.
..mm..mM..
mmm....mMM
mmm....mMM
..mm..mM..
.mmmmmmMM.
.mM.MM.MM.
....MM....""",
    "plus": """
..........
....ww....
....ww....
....ww....
.wwwwwwww.
.wwwwwwww.
....ww....
....ww....
....ww....
..........""",
    "minus": """
..........
..........
..........
..........
.wwwwwwww.
.wwwwwwww.
..........
..........
..........
..........""",
    "alert": """
...rrrr...
...rrrr...
...rrrr...
...rrrr...
...rrrr...
...rrrr...
..........
...rrrr...
...rrrr...
..........""",
    "health": """
...gggg...
...gggg...
...gggg...
gggggggggg
gggggggggG
gggggggggG
GGGgggGGGG
...gggG...
...gggG...
...GGGG...""",
    "moon": """
...wwww...
..www.....
.www......
www.......
www.......
wwww....w.
wwwww..ww.
.wwwwwwww.
..wwwwww..
....ww....""",
    "pencil": """
.......rr.
......rrrr
.....mmrrr
....yymmr.
...yyyym..
..yyyyY...
.yyyyY....
.syyY.....
.ssY......
kk........""",
    "toilet": """
bbb.......
bbb.......
bbb.......
bbb.......
bwwwwwwww.
bwwwwwwwm.
.wwwwwwm..
..wwwmm...
..wwwm....
.wwwwmm...""",
    "seat": """
..........
..........
.nn....nn.
.nnnnnnnn.
.nnnnnnnn.
.nNNNNNNn.
nnnnnnnnnn
NNNNNNNNNN
.NN....NN.
.NN....NN.""",
    "bag": """
..yy..yy..
.y..yy..y.
..yyyyyy..
rrrryyrrrr
rrrryyrrrR
RRRRYYRRRR
.rrryyrrR.
.rrryyrrR.
.rrryyrrR.
.RRRYYRRR.""",
    "sad": """
..rrrrrr..
.rrrrrrrr.
rrrrrrrrrr
rrkrrrrkrr
rrkrrrrkrr
rrrrrrrrrr
rrrkkkkrrr
rrkrrrrkrR
.rrrrrrrR.
..RRRRRR..""",
    "rain": """
..wwww....
.wwwwwww..
wwwwwwwwww
wwwwwwwwww
mmmmmmmmmm
..........
.b..b..b..
.b..b..b..
...b..b..b
...b..b..b""",
    "snow": """
..wwww....
.wwwwwww..
wwwwwwwwww
wwwwwwwwww
mmmmmmmmmm
..........
.w...w...w
...w...w..
.w...w...w
...w...w..""",
    "fog": """
..........
..wwwwww..
..........
wwwwwwwww.
..........
.mmmmmmmmm
..........
wwwwwwww..
..........
..mmmmmm..""",
    "storm": """
..mmmm....
.mmmmmmm..
mmmmmmmmmm
mmmmmmmmmm
...yyy....
b.yyy..b..
b.yyyy.b..
....yy...b
.b.yy....b
.b.y......""",
    "fish": """
..........
....BB....
...bbbb..b
.bbbbbbbbb
bkbbwbwbB.
bbbwbwbbB.
.wwwwwbbbb
...wwww..B
....BB....
..........""",
    "thermo": """
....ww....
...w..w...
...w..w...
...w..w...
...w..w...
...w..w...
...wrrw...
..wrrrrw..
..wrrrrR..
...wwRR...""",
}


def rgba(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


sheet = Image.new("RGBA", (12 * len(ICONS), 12))
for n, art in enumerate(ICONS.values()):
    px = {(x + 1, y + 1): c for y, row in enumerate(art.strip("\n").split("\n")) for x, c in enumerate(row) if c != "."}
    for (x, y) in px:
        for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            if (x + dx, y + dy) not in px:
                sheet.putpixel((n * 12 + x + dx, y + dy), rgba(OUTLINE))
    for (x, y), c in px.items():
        sheet.putpixel((n * 12 + x, y), rgba(PAL[c]))
sheet.save("art/ui/icons.png", optimize=True)
print(len(ICONS), "icons:", " ".join(ICONS))
