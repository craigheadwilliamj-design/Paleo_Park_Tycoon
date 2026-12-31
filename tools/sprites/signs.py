"""Information Boards and Park Maps in the benches' timber (rest.py). A board is a low slanted panel on a log post; a map stands
under a small green roof. Each faces us, away and west (the game mirrors that one for east).

  python3 tools/sprites/signs.py    then run sheets.py
"""
from carts import CREAM, CREAM2, DEEP, HI, LOW, OL, PANEL, ROOF, SEAM, STONE, STONE2, WOOD, hx
from rest import Pic, ROOF_HI

INK, SKY, WATER, GRASS, GRASS2, SAND, RED = map(hx, ("#4f6f45", "#cfe3d4", "#5fa8c8", "#8fb866", "#6f9a4e", "#e8c98a", "#d8483a"))
DINO = ["..........kk..", ".........kkkk.", ".........kk...", "k.......kk....", ".kk.kkkkkk....", "..kkkkkkk.....", "...kkkkkk.....", "...k.k.k.k...."]

def paint(a, x, y, rows, col):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c in col: a.p[x + i, y + j] = col[c]
def leg(a, x, top, bottom, w=3):   # a log with a stone foot
    a.box(x, top, x + w, bottom, WOOD)
    for y in range(top + 1, bottom): a.p[x + 1, y] = HI; a.p[x + w - 1, y] = LOW
    a.box(x, bottom - 3, x + w, bottom, STONE); a.p[x + w - 1, bottom - 1] = STONE2

def board():
    a = Pic(20, 24); leg(a, 8, 14, 23)      # facing us: the panel leans back
    a.box(0, 0, 19, 16, WOOD); a.bar(1, 18, 1, HI); a.bar(1, 18, 15, LOW)
    a.box(2, 2, 17, 13, CREAM, DEEP); a.box(3, 3, 16, 10, SKY, None); a.bar(3, 16, 10, GRASS); paint(a, 3, 2, DINO, {"k": INK})
    a.bar(4, 14, 12, CREAM2); a.bar(4, 7, 12, PANEL); a.bar(9, 13, 12, PANEL)
    a.save("infoboard")
    a = Pic(20, 24); a.box(0, 0, 19, 13, PANEL); a.bar(1, 18, 1, HI)      # from behind: planks and a brace
    for x in (6, 12): 
        for y in range(2, 13): a.p[x, y] = DEEP
    a.box(2, 5, 17, 8, WOOD); a.bar(3, 16, 6, HI); leg(a, 8, 3, 23)
    a.save("infoboard-back")
    a = Pic(16, 24); leg(a, 7, 6, 23)      # facing west: a thin slope, high at the back
    for x in range(1, 15):
        y = 11 - (x - 1) * 9 // 13
        for k, c in enumerate((OL, CREAM, WOOD, LOW, OL)): a.p[x, y + k] = OL if x in (1, 14) else c
    a.save("infoboard-side")

def roof(a, x0, x1, top):   # a low ridge, shingled
    mid = (x0 + x1) / 2; n = 9
    for y in range(n):
        h = min((x1 - x0) / 2, (x1 - x0) / 2 - 7 + y * 1.4)
        l, r = round(mid - h), round(mid + h)
        for x in range(l, r + 1): a.p[x, top + y] = OL if x in (l, r) or y in (0, n - 1) else ROOF_HI if y == 1 else SEAM if y == 4 or x % 5 == (1 if y > 4 else 3) else ROOF

def chart(a, x0, y0):   # 24 x 17: pens, a pond, the paths between them and where you are
    a.box(x0, y0, x0 + 23, y0 + 16, GRASS, None)
    for bx, by, w, h, c in ((1, 1, 8, 5, GRASS2), (13, 1, 9, 6, SAND), (1, 9, 6, 6, WATER), (15, 10, 7, 5, GRASS2)): a.box(x0 + bx, y0 + by, x0 + bx + w - 1, y0 + by + h - 1, c, None)
    for y in range(17): a.p[x0 + 10, y0 + y] = a.p[x0 + 11, y0 + y] = CREAM
    for y in (7, 8): a.bar(x0, x0 + 23, y0 + y, CREAM)
    a.box(x0 + 9, y0 + 11, x0 + 12, y0 + 14, RED, None); a.p[x0 + 9, y0 + 11] = a.p[x0 + 12, y0 + 11] = a.p[x0 + 9, y0 + 14] = a.p[x0 + 12, y0 + 14] = CREAM
    paint(a, x0 + 3, y0 + 2, ["kk..", "kkkk", "k.k."], {"k": INK}); paint(a, x0 + 16, y0 + 2, [".k..", "kkk.", "k.kk"], {"k": DEEP}); a.bar(x0 + 2, x0 + 3, y0 + 11, SKY); a.bar(x0 + 4, x0 + 5, y0 + 13, SKY)

def parkmap():
    for name, front in (("parkmap", True), ("parkmap-back", False)):
        a = Pic(36, 42)
        for x in (2, 29): leg(a, x, 5, 41, 4)
        a.box(5, 9, 30, 31, WOOD); a.bar(6, 29, 30, LOW)
        if front: chart(a, 6, 11)
        else:
            for y in (14, 19, 24): a.bar(6, 29, y, DEEP); a.bar(6, 29, y + 1, HI)
            a.box(16, 9, 19, 31, PANEL)
        roof(a, 0, 35, 0); a.save(name)
    a = Pic(16, 48)      # facing west: end on, a post at each end of the board
    leg(a, 6, 6, 32, 4); a.box(5, 12, 9, 40, WOOD)
    for y in range(13, 40): a.p[6, y] = CREAM; a.p[8, y] = LOW
    leg(a, 6, 18, 47, 4)
    a.box(1, 0, 14, 25, ROOF)      # the roof from its end: one slope toward us each side of the ridge
    for y in range(1, 25):
        a.p[7, y] = a.p[8, y] = ROOF_HI
        if y % 5 == 0:
            for x in (2, 3, 4, 5, 6, 9, 10, 11, 12, 13): a.p[x, y] = SEAM
    a.bar(2, 13, 24, SEAM)
    a.save("parkmap-side")

if __name__ == "__main__": board(); parkmap()
