"""Buildings drawn by rule to match the guest stands: the food shed and the park entrance.

  python3 tools/sprites/buildings.py

The shed (64 x 68, front, back and side) takes its timber frame and roof from the stands' own art (kiosk-back.png and
kiosk-side.png) and gets plank walls and barn doors. The entrance (80 x 88) is one view: it always stands at the map's
bottom edge facing in, so the camera sees its outside. Its archway is see-through, so guests show as they walk in.
"""
import math, os
from PIL import Image

DIR = os.path.join(os.path.dirname(__file__), "..", "..", "art")
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
OL = hx("#2b1b12")
WOOD = [hx(c) for c in ("#5c321a", "#7d4524", "#9c5a30", "#b87342")]      # the stands' orange timber, dark to light
PLANK = [hx(c) for c in ("#5a4128", "#7a5a38", "#94714a", "#a8855c")]
CREAM = [hx(c) for c in ("#b89a6c", "#d8bd8c", "#f3dca8", "#fff0c8")]
ROOF = [hx(c) for c in ("#1c2c1c", "#2f4a30", "#40603f", "#4f7350", "#5c8059")]
STONE = [hx(c) for c in ("#5b5650", "#7d776d", "#9c9587", "#b8b0a0", "#d0c9b8")]
PATH = [hx(c) for c in ("#b09a72", "#c8b48a")]      # the park's path color
DARK = hx("#241812"); IRON = hx("#3c3c44"); HAY = [hx("#b08a34"), hx("#d8b450"), hx("#efd27a")]; LEAF = [hx("#3f6f34"), hx("#68a04a")]; MEAT = [hx("#8c3a32"), hx("#c25a4a"), hx("#f0dcc0")]


class Art:
    def __init__(self, im): self.im = im; self.p = im.load()
    def put(self, x, y, c, a=255):
        if 0 <= x < self.im.width and 0 <= y < self.im.height: self.p[x, y] = tuple(c) + (a,)
    def box(self, x0, y0, x1, y1, fill, line=OL):      # inclusive corners, with an outline
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                edge = x in (x0, x1) or y in (y0, y1)
                if edge and line is None: self.put(x, y, fill)
                else: self.put(x, y, line if edge else fill)
    def rows(self, rows, x0, y0, key):
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch in key: self.put(x0 + x, y0 + y, key[ch])
    def planks(self, x0, y0, x1, y1, ramp=PLANK, w=5, shade=2):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                k = (x - x0) % w; b = (x - x0) // w
                v = 0 if k == w - 1 else 3 if k == 0 else 2
                if v and (y * 3 + b * 7) % 23 == 0: v = 1      # a nail or a knot
                if y < y0 + shade: v = max(0, v - 1)
                self.put(x, y, ramp[v])


def crate(a, x, y, w=9, h=8):
    a.box(x, y, x + w - 1, y + h - 1, PLANK[2]); 
    for i in range(1, w - 1): a.put(x + i, y + 1, PLANK[3]); a.put(x + i, y + h // 2, PLANK[0])


def sack(a, x, y):
    a.rows([".ooo.", "oCCco", ".oco.", "oCccBo"[:6], "CCccBo", "oCcBBo", ".oooo."], x, y, {"o": OL, "C": CREAM[2], "c": CREAM[1], "B": CREAM[0]})


def barn_door(a, x0, y0, x1, y1):
    a.planks(x0, y0, x1, y1, w=4, shade=0)
    n, m = x1 - x0, y1 - y0
    for k in range(m + 1):      # the brace
        x = x0 + round(n * k / m)
        a.put(x, y1 - k, CREAM[2]); a.put(min(x1, x + 1), y1 - k, CREAM[1])
    for y in range(y0, y1 + 1): a.put(x0, y, CREAM[2]); a.put(x1, y, CREAM[1])
    for x in range(x0, x1 + 1): a.put(x, y0, CREAM[2]); a.put(x, y1, CREAM[1])
    for y in range(y0, y1 + 1): a.put(x0 - 1, y, OL); a.put(x1 + 1, y, OL)


def shed():
    load = lambda n: Image.open(os.path.join(DIR, "buildings", n + ".png")).convert("RGBA")
    # Front: sliding barn doors half open on the stores.
    f = Art(load("kiosk-back")); f.planks(11, 40, 53, 60)
    f.box(22, 42, 42, 66, DARK)
    for x in range(23, 42): f.put(x, 43, (12, 8, 6)); f.put(x, 66, PLANK[1]); f.put(x, 65, PLANK[2])
    crate(f, 24, 56); crate(f, 33, 57, 8, 8); crate(f, 27, 49, 9, 8); sack(f, 36, 51)
    f.rows([".gG.g.", "gGgGgG"], 28, 47, {"g": LEAF[0], "G": LEAF[1]})
    for x in range(12, 53): f.put(x, 40, IRON); f.put(x, 41, OL)      # the rail
    barn_door(f, 13, 42, 21, 64); barn_door(f, 43, 42, 51, 64)
    for x in (15, 19, 45, 49): f.put(x, 41, IRON); f.put(x, 42, IRON)
    f.box(22, 26, 42, 37, CREAM[2])      # the sign: a leaf and a ham
    for x, y in ((22, 26), (42, 26), (22, 37), (42, 37)): f.put(x, y, WOOD[1])
    f.rows(["...gg", ".gGGg", "gGGgg", "gGgg.", "ggg..", "o...."], 25, 29, {"g": LEAF[0], "G": LEAF[1], "o": LEAF[0]})
    f.rows([".mmm...", "mMMMm..", "mMMMmw.", ".mmm.ww", "......w"], 33, 29, {"m": MEAT[0], "M": MEAT[1], "w": OL})
    # Back: planks and a shuttered hatch.
    b = Art(load("kiosk-back")); b.planks(11, 40, 53, 60)
    b.box(25, 43, 39, 54, CREAM[2]); b.planks(27, 45, 37, 52, w=6, shade=0)
    for x in range(27, 38): b.put(x, 48, PLANK[0])
    # Side: planks, a barred window, and feed stacked against the wall.
    s = Art(load("kiosk-side")); s.planks(11, 39, 53, 61)
    s.box(17, 43, 31, 53, CREAM[2]); s.box(19, 45, 29, 51, DARK)
    for x in (22, 26): 
        for y in range(46, 51): s.put(x, y, CREAM[1])
    for x, y in ((37, 58), (45, 58), (41, 51)):      # hay bales
        s.box(x, y, x + 8, y + 7, HAY[1])
        for i in range(1, 8): s.put(x + i, y + 1, HAY[2]); s.put(x + i, y + 6, HAY[0])
        for k in range(1, 7): s.put(x + 2, y + k, WOOD[1]); s.put(x + 6, y + k, WOOD[1])
    for n, a in (("shed", f), ("shed-back", b), ("shed-side", s)): a.im.save(os.path.join(DIR, "buildings", n + ".png"))


# ---------- guest stands ----------
# The same timber frame and roof with painted planks over a stone footing, a striped awning over the counter, a name board
# across the gable in the entrance's letters, and a bronze figure on the ridge. 12 px taller than the shed for the figure.
RISE = 12
PAINT = {"snack": [hx(c) for c in ("#7a3a26", "#a04f34", "#bd6444", "#cf7a58")], "gift": [hx(c) for c in ("#4c2c42", "#6b4060", "#835278", "#98678c")],
         "restroom": [hx(c) for c in ("#3c5468", "#527088", "#6a8ba4", "#83a2b8")]}
STRIPE = {"snack": (hx("#c8483c"), hx("#92302a")), "gift": (hx("#8a5a9c"), hx("#623c72"))}
BRONZE = [hx(c) for c in ("#6e4f22", "#8a672c", "#b98d42", "#e8c06a")]
FIGURE = {"snack": ["......oooo....", "....ooBBBBoo..", "...oBBBBBBBBo.", "...oBBBBBBBBo.", "...oBBBBBBBbo.", "...oBBBBBBbbo.", "..oobbBBbbbo..", ".oBBobbbbbo...", "oBBBoooooo....", "oBoBo.obbo....", ".o.o..obbo...."],
          "gift": ["....ooooo....", "..ooBBBBBoo..", ".oBBbbbbbBBo.", ".oBbBBBBBbBo.", "oBbBBbbbBBbBo", "oBbBbBBbBbBo.", "oBbBbbbBBbBo.", ".oBbBBBBbBBo.", ".oBBbbbbBBBBo", "..ooBBBBBBBBo", "....ooooooooo"]}


def lift(im):
    a = Image.new("RGBA", (im.width, im.height + RISE)); a.paste(im, (0, RISE)); return a


def footing(a, x0, x1, y0, y1):
    for y in range(y0, y1 + 1):
        r = (y - y0) // 4
        for x in range(x0, x1 + 1):
            q = (x - x0 + (r % 2) * 4) % 8; a.put(x, y, STONE[0 if q == 7 or (y - y0) % 4 == 3 else 3 if (y - y0) % 4 == 0 else 2])
    for x in range(x0, x1 + 1): a.put(x, y0 - 1, OL)


def board(a, text, cy, ink=hx("#3a5a34")):
    n = sum(FONT_W(c) + 1 for c in text) - 1; x0 = 32 - (n + 7) // 2; x1 = x0 + n + 6
    a.box(x0, cy, x1, cy + 12, CREAM[2])
    for x in range(x0 + 1, x1): a.put(x, cy + 1, CREAM[3]); a.put(x, cy + 11, CREAM[1])
    for x, y in ((x0, cy), (x1, cy), (x0, cy + 12), (x1, cy + 12)): a.put(x, y, WOOD[1])
    x = x0 + 4 - (1 if (n + 7) % 2 else 0)
    for ch in text:
        for y, row in enumerate(FONT[ch]):
            for i, q in enumerate(row):
                if q == "#": a.put(x + i, cy + 3 + y, ink)
        x += FONT_W(ch) + 1


def figure(a, kind, cx=32, dy=0):
    rows = FIGURE[kind]; x0 = cx - len(rows[0]) // 2
    a.rows(rows, x0, RISE + 2 + dy - len(rows), {"o": OL, "B": BRONZE[2], "b": BRONZE[1]})
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == "B" and (y == 0 or rows[y - 1][x] == "o"): a.put(x0 + x, RISE + 2 + dy - len(rows) + y, BRONZE[3])


def awning(a, kind, x0, x1, y0):
    lit, dark = STRIPE[kind]
    for x in range(x0, x1 + 1):
        band = ((x - x0) // 4) % 2; n = 7 if (x - x0) % 4 in (1, 2) else 6
        for k in range(n): a.put(x, y0 + k, (lit if k < 4 else dark) if band == 0 else (CREAM[3] if k < 4 else CREAM[1]))
        a.put(x, y0 + n, OL); a.put(x, y0 - 1, OL)
    for k in range(-1, 6): a.put(x0 - 1, y0 + k, OL); a.put(x1 + 1, y0 + k, OL)


GOODS = {"snack": [(".WrWr.", "WYYYYW", "rWrWrW", "rWrWrW", ".WrWr."), ("...G..", ".bbbb.", "bBBBBb", "GgGgGG", "mmmmmm", "bbbbbb"), ("..w", ".w.", "WWW", "RRR", "RRR", "WWW"), (".Y", "yY", "yY", "yY"), (".R", "rR", "rR", "rR")],
         "gift": [("...gg..", "...gGo.", "...ggg.", "g.ggG..", "ggggG..", ".ggGg..", ".g..g.."), (".www.", "wWWww", "wWoWw", "wWWWw", ".www."), ("P.PPP.P", "PPPPPPP", ".PPPPP.", ".PPWPP.", ".PPPPP."), (".cc.", "cCCc", "cCcc", "cccc", ".cc.")]}
GKEY = {"W": hx("#fff4dc"), "r": hx("#c8483c"), "R": hx("#d8584a"), "Y": hx("#f0cc58"), "y": hx("#c89a34"), "G": hx("#7cb858"), "g": hx("#559040"), "b": hx("#c88a48"), "B": hx("#e4ac64"), "m": hx("#6e3c28"),
        "w": hx("#c8bfa8"), "o": OL, "P": hx("#4f94b8"), "c": hx("#d0b48c"), "C": hx("#f3dca8")}


def counter(a, kind):
    a.box(12, 46, 51, 57, DARK)
    for x in range(13, 51): a.put(x, 50, (52, 36, 26))
    x = 14
    for g in GOODS[kind]:
        a.rows(g, x, 57 - len(g), GKEY); x += len(g[0]) + (2 if kind == "snack" else 4)
    if kind == "snack": a.rows(["bbbbbbbbbb"], 38, 56, GKEY); a.rows([".rRrRrR.", "BBBBBBBB"], 39, 54, GKEY)      # hot dogs on a tray
    a.box(10, 57, 53, 60, CREAM[2])
    for x in range(11, 53): a.put(x, 58, CREAM[3]); a.put(x, 59, CREAM[1])


def stand(kind, name):
    kb, ks = (lift(Image.open(os.path.join(DIR, "buildings", n + ".png")).convert("RGBA")) for n in ("kiosk-back", "kiosk-side")); R = RISE
    wall = PAINT[kind]
    def shell(im, y0=40):
        a = Art(im.copy()); a.planks(11, y0 + R, 53, 56 + R, wall); footing(a, 11, 53, 57 + R, 61 + R); return a
    f, b, s = shell(kb), shell(kb), shell(ks, 39)
    if kind == "restroom":
        for x0, who in ((14, "m"), (37, "w")):      # two plank doors with a figure on each
            f.box(x0 - 1, 40 + R, x0 + 13, 66 + R, CREAM[2]); f.planks(x0 + 1, 42 + R, x0 + 11, 65 + R, [hx("#3a241a"), hx("#50342a"), hx("#664436"), hx("#785244")], w=4, shade=0)
            for y in range(42 + R, 66 + R): f.put(x0, y, OL); f.put(x0 + 12, y, OL)
            for x in range(x0, x0 + 13): f.put(x, 41 + R, OL)
            f.rows(["..CC..", "..CC..", "......", "cCCCCc", "C.CC.C", "C.CC.C", "..CC..", ".C..C.", ".C..C."] if who == "m" else ["..CC..", "..CC..", "......", ".cCCc.", "C.CC.C", "C.CC.C", ".CCCC.", "CCCCCC", ".C..C."], x0 + 3, 45 + R, {"C": CREAM[3], "c": CREAM[1]})
            f.put(x0 + 10, 57 + R, BRONZE[3]); f.put(x0 + 10, 58 + R, BRONZE[2])
        f.box(30, 45 + R, 34, 51 + R, hx("#f0cc58")); f.put(32, 44 + R, OL); f.put(31, 46 + R, CREAM[3]); f.put(32, 52 + R, OL)      # a lantern between them
        board(f, "RESTROOMS", 26 + R)
        for x0 in (15, 37):
            b.box(x0, 43 + R, x0 + 12, 49 + R, CREAM[2]); b.box(x0 + 2, 45 + R, x0 + 10, 47 + R, hx("#b4d0d4"), None)
            for x in range(x0 + 2, x0 + 7): b.put(x, 45 + R, hx("#dcecec"))
        s.box(15, 42 + R, 29, 48 + R, CREAM[2]); s.box(17, 44 + R, 27, 46 + R, hx("#b4d0d4"), None)
        s.box(36, 53 + R, 48, 57 + R, STONE[3]); s.box(39, 57 + R, 45, 64 + R, STONE[2])      # a stone drinking fountain
        for x in range(38, 47): s.put(x, 54 + R, hx("#7cc4d8"))
        s.rows(["wW.", "W.w", "..w", "..w"], 41, 50 + R, {"w": hx("#a8dce8"), "W": hx("#e4f6f8")})
    else:
        c = Art(f.im); c.p = f.p; t = Image.new("RGBA", f.im.size); a = Art(t); counter(a, kind)
        f.im.alpha_composite(t.crop((0, 0, 64, 68)), (0, R)); f.p = f.im.load()
        awning(f, kind, 12, 51, 40 + R)
        board(f, {"snack": "SNACKS", "gift": "GIFTS"}[kind], 26 + R)
        for q in (f, b): figure(q, kind)
        figure(s, kind, 14)      # the front end of the ridge
        if kind == "snack":
            for q, x, d in ((f, 50, 0), (b, 10, 0), (s, 44, -8)):      # the kitchen flue
                q.box(x, 3 + R + d, x + 4, 14 + R + d, IRON); q.box(x - 1, 1 + R + d, x + 5, 4 + R + d, hx("#5a5a64"))
                for y in range(5 + R + d, 14 + R + d): q.put(x + 1, y, hx("#6c6c78"))
            b.box(24, 43 + R, 40, 50 + R, IRON)
            for x in range(25, 40):
                for y in (45, 47, 49): b.put(x, y + R, (18, 18, 22))
            crate(b, 14, 55 + R, 10, 9); crate(b, 25, 57 + R, 8, 7)
            s.box(16, 42 + R, 34, 56 + R, WOOD[1]); s.box(17, 43 + R, 33, 55 + R, hx("#2c3a34"), None)      # a chalk menu
            s.rows(["CCCC...ccccc", "............", "RRRRR...ccc.", "............", "YYYY...cccc.", "............", "CCCCCC..ccc.", "............", "GGGG...cccc."], 19, 45 + R, {"C": CREAM[3], "c": CREAM[1], "R": GKEY["R"], "Y": GKEY["Y"], "G": GKEY["G"]})
            s.box(40, 51 + R, 49, 64 + R, WOOD[2])      # a barrel
            for y in range(52 + R, 64 + R): s.put(41, y, WOOD[3]); s.put(48, y, WOOD[1]); s.put(44, y, WOOD[1])
            for x in range(40, 50):
                for y in (54, 61): s.put(x, y + R, IRON)
        else:
            for q, x0, x1 in ((b, 19, 45), (s, 16, 48)):      # a display window
                q.box(x0, 42 + R, x1, 55 + R, CREAM[2]); q.box(x0 + 2, 44 + R, x1 - 2, 53 + R, hx("#2a2032"))
                x = x0 + 5
                for g in (GOODS["gift"][0], GOODS["gift"][1]) + ((GOODS["gift"][2],) if q is s else ()): q.rows(g, x, 53 + R - len(g), GKEY); x += len(g[0]) + 2
                for k in range(3): q.put(x0 + 3 + k, 47 + R - k, hx("#9ab4c8"))
    for suffix, q in (("", f), ("-back", b), ("-side", s)): q.im.save(os.path.join(DIR, "buildings", name + suffix + ".png"))


# ---------- exhibit props and animal crates ----------
FEED = {"greens": ([".....l..l...", "..l.lL.Ll...", ".lLllLlLgLl.", ".gLlLgLllLgl", "lLgLlLlgLlLg", "lgLlLlgLlLll"], {"l": hx("#5f9a44"), "L": hx("#8cc460"), "g": hx("#3d6e34")}),
        "meat": (["......ww....", "...rrrwrr...", "..rRRrrRPr..", ".rRPRrRPRRrw", "rRRRrrrRRrww", "rrRrrRRrrRrr"], {"r": hx("#8e2f2c"), "R": hx("#c4504a"), "P": hx("#e8968a"), "w": hx("#fff0d8")}),
        "fish": ([".s....s.....", ".ssS..ss.s..", "..sSWsSSss..", ".sSSoSSWSSs.", "sSWSSsSSoWSs", "ssSSssSWSssS"], {"s": hx("#4a6f8a"), "S": hx("#7fa8c0"), "W": hx("#d4e6ea"), "o": hx("#1c2830")}),
        "bugs": (["....b...b...", "...bGb.bBb..", ".bbBb.bGbb..", ".bGBbbBBbGb.", "bBbbGBbbBBbb", "bbGBbbGBbbGb"], {"b": hx("#27243a"), "B": hx("#4c4a78"), "G": hx("#7f9fd0")})}


def feeders():
    """A plank trough on stone feet, 16 x 18 a frame: empty, then half and full of each food (greens, meat, fish, bugs)."""
    sheet = Image.new("RGBA", (16 * 9, 18))
    for n in range(9):
        a = Art(Image.new("RGBA", (16, 18)))
        for x0 in (1, 11): a.box(x0, 13, x0 + 3, 17, STONE[2]); a.put(x0 + 1, 14, STONE[4]); a.put(x0 + 2, 14, STONE[4])
        a.box(0, 5, 15, 15, WOOD[2])
        for x in range(1, 15): a.put(x, 6, WOOD[3]); a.put(x, 9, OL); a.put(x, 10, WOOD[3]); a.put(x, 12, WOOD[1]); a.put(x, 14, WOOD[1])
        for y in (7, 8):
            for x in range(2, 14): a.put(x, y, DARK if y == 7 else (74, 48, 32))
        for x in (3, 12):      # iron straps
            for y in range(10, 15): a.put(x, y, IRON)
        if n:
            rows, key = list(FEED.values())[(n - 1) // 2]
            a.rows(rows if n % 2 == 0 else rows[4:], 2, 3 if n % 2 == 0 else 7, key)
        sheet.paste(a.im, (16 * n, 0))
    sheet.save(os.path.join(DIR, "buildings", "feeder.png"))


def logs():
    """A fallen hollow log to scratch and nose at, two tiles long: lying across (32 x 19), and end on (16 x 40)."""
    BARK = [hx(c) for c in ("#3e2a1c", "#5a3e28", "#76543a", "#93704e")]; CUT = [hx(c) for c in ("#a8804c", "#d0a86c", "#ecd09a")]
    def end(a, cx, cy, rx, ry):      # the cut face: dark rim, pale wood, hollow heart
        d = lambda x, y: ((x - cx) / (rx + .4)) ** 2 + ((y - cy) / (ry + .4)) ** 2
        for y in range(cy - ry, cy + ry + 1):
            for x in range(cx - rx, cx + rx + 1):
                if d(x, y) > 1: continue
                rim = any(d(x + i, y + j) > 1 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                a.put(x, y, OL if rim else DARK if d(x, y) < .3 else CUT[2] if y < cy and d(x, y) > .45 else CUT[1] if d(x, y) > .45 else CUT[0])
    a = Art(Image.new("RGBA", (32, 19)))
    a.box(17, 0, 22, 6, BARK[2]); a.box(18, 0, 21, 1, CUT[1])      # a broken-off branch
    for y in range(4, 19):
        for x in range(4, 32):
            if x == 31 and y in (4, 5, 17, 18): continue
            e = y in (4, 18) or x == 31 or x == 30 and y in (4, 5, 17, 18)
            a.put(x, y, OL if e else BARK[3 if y < 8 else 2 if y < 12 else 1 if y < 16 else 0])
    for y, runs in ((7, ((12, 15), (24, 27))), (10, ((10, 12), (27, 29))), (12, ((13, 16),)), (14, ((10, 13), (25, 28))), (16, ((15, 20),))):
        for x0, x1 in runs:
            for x in range(x0, x1 + 1): a.put(x, y, BARK[0])
    for x in (18, 21, 24):      # claw marks
        for k in range(6): a.put(x - k // 2, 8 + k, CUT[1] if k < 4 else CUT[0])
    end(a, 5, 11, 5, 7)
    a.rows(["..gGg........gG..", ".gGGgGg....gGGgg.", "gg.gGg.g..g.gG.g.", "....g.........g.."], 9, 3, {"g": LEAF[0], "G": LEAF[1]})
    a.im.save(os.path.join(DIR, "buildings", "log.png"))
    a = Art(Image.new("RGBA", (16, 40)))
    for y in range(4, 33):
        for x in range(1, 15):
            if y == 4 and x in (1, 14): continue
            a.put(x, y, OL if x in (1, 14) or y == 4 else BARK[2 if x < 5 else 3 if x < 9 else 2 if x < 11 else 1])
    for x, ys in ((4, (9, 13)), (6, (18, 22)), (9, (7, 10)), (11, (14, 19)), (4, (24, 27)), (9, (23, 26))):
        for y in range(ys[0], ys[1] + 1): a.put(x, y, BARK[0])
    for y in (12, 15, 18):
        for k in range(4): a.put(6 + k, y + k // 2, CUT[1])
    end(a, 8, 33, 7, 6)
    a.rows([".gGg.", "gGGgg", ".gGGg", "..gG.", "...g."], 2, 5, {"g": LEAF[0], "G": LEAF[1]}); a.rows(["gG.", "GGg", "gGg", ".g."], 11, 20, {"g": LEAF[0], "G": LEAF[1]})
    a.im.save(os.path.join(DIR, "buildings", "log-side.png"))


CRATES = ((12, 12), (16, 15), (22, 20))      # width and height for tiny and small, medium, large and huge animals


def crates():
    """Transport crates in a sheet of 24 x 24 cells, standing on the bottom edge: slatted timber in steel corners, and below
    it the glass tanks for swimmers. Columns are the three sizes."""
    sheet = Image.new("RGBA", (72, 48)); T = [hx(c) for c in ("#1f4a50", "#2f666a", "#458486", "#64a09c")]
    for row in (0, 1):
        for i, (w, h) in enumerate(CRATES):
            a = Art(Image.new("RGBA", (24, 24))); x0 = 12 - w // 2; x1 = x0 + w - 1; y0 = 24 - h; lid = 3 + i
            a.box(x0, y0, x1, 23, WOOD[2])
            for y in range(y0 + 1, y0 + lid):      # the lid from above
                for x in range(x0 + 1, x1): a.put(x, y, WOOD[3] if y < y0 + lid - 1 else WOOD[1])
            for x in range(x0 + 1, x1): a.put(x, y0 + lid, OL)
            for y in range(y0 + lid + 1, 23):
                k = (y - y0 - lid - 1) % 3
                for x in range(x0 + 1, x1):
                    if row == 0: a.put(x, y, DARK if k == 2 and y < 22 else PLANK[3 if k == 0 else 2])
                    else: a.put(x, y, hx("#bfe6e4") if y == y0 + lid + 1 else hx("#8fd0dc") if (x + y) % 9 == 0 else hx("#4f9ab0") if y < 19 else hx("#3a7f98"))
            for x in (x0, x1 - 1):      # steel corner posts
                for y in range(y0 + lid + 1, 23): a.put(x, y, OL if x == x0 else IRON); a.put(x + 1, y, IRON if x == x0 else OL)
            if row == 0:                # a facility label
                lw, lh = ((4, 3), (6, 4), (8, 5))[i]; lx, ly = 12 - lw // 2, y0 + lid + 2 + i // 2
                for y in range(ly, ly + lh):
                    for x in range(lx, lx + lw): a.put(x, y, T[2] if y == ly else CREAM[3])
                for x in range(lx + 1, lx + lw - 1): a.put(x, ly + 2, OL)
            else:
                for x in range(x0 + 1, x1): a.put(x, 22, IRON)
                if i: a.put(x0 + 4, y0 + lid + 5, CREAM[3]); a.put(x0 + 5, y0 + lid + 7, hx("#d4f2f4"))
            sheet.paste(a.im, (24 * i, 24 * row))
    sheet.save(os.path.join(DIR, "buildings", "crates.png"))


def cart():
    """The flatbed that keepers push big crates on, 32 x 18 a cell: from the side with its handle at the left, four pictures of
    the wheels a quarter of a half turn apart, then from in front and from behind (the handle on the near side)."""
    sheet = Image.new("RGBA", (32 * 6, 18))
    for n in range(6):
        a = Art(Image.new("RGBA", (32, 18)))
        if n < 4:
            for k in range(9): a.put(3 + k // 4, 4 + k, IRON); a.put(4 + k // 4, 4 + k, OL)      # the handle
            for x in (0, 1, 2, 3): a.put(x, 3, OL); a.put(x, 4, IRON)
            a.box(4, 10, 31, 13, WOOD[2]); [a.put(x, 11, WOOD[3]) for x in range(5, 31)]
            for cx in (9, 26):
                for y in range(11, 18):
                    for x in range(cx - 3, cx + 4):
                        d = math.hypot(x - cx, y - 14)
                        if d <= 3.3: a.put(x, y, OL if d > 2.3 else hx("#5a5a64"))
                t = n * math.pi / 4      # the spoke
                for k in (-2, -1, 0, 1, 2): a.put(round(cx + k * math.cos(t) * .95), round(14 + k * math.sin(t) * .95), hx("#d4d4dc"))
        else:
            for x0 in (4, 25): a.box(x0, 11, x0 + 3, 17, IRON); [a.put(x0 + 1, y, hx("#6c6c78")) for y in (12, 13, 15, 16)]
            a.box(3, 9, 29, 13, WOOD[2]); [a.put(x, 10, WOOD[3]) for x in range(4, 29)]
            if n == 5:
                for y in range(4, 10): a.put(9, y, OL); a.put(23, y, OL)
                for x in range(9, 24): a.put(x, 4, IRON); a.put(x, 3, OL)
        sheet.paste(a.im, (32 * n, 0))
    sheet.save(os.path.join(DIR, "buildings", "cart.png"))


def bins():
    """A plank barrel on a stone foot under a shingled lid; the back and sides have no slot. 16 x 23."""
    for name, front in (("bin", True), ("bin-plain", False)):
        a = Art(Image.new("RGBA", (16, 23)))
        a.planks(2, 8, 13, 19, PLANK, w=3, shade=1)
        for y in range(8, 20): a.put(1, y, OL); a.put(14, y, OL)
        for y in (10, 17):
            for x in range(2, 14): a.put(x, y, IRON)
        a.box(1, 19, 14, 22, STONE[3])
        for x in range(2, 14): a.put(x, 21, STONE[1])
        for y in range(1, 8):
            h = round(3 + 4.6 * (y - 1) / 6)
            for x in range(-h, h): a.put(8 + x, y, ROOF[0] if x in (-h, h - 1) or y in (1, 7) else ROOF[4 if y == 2 else 3 if x < 0 else 2])
        if front: a.box(3, 11, 12, 15, CREAM[2]); a.box(4, 12, 11, 14, DARK)
        a.im.save(os.path.join(DIR, "buildings", name + ".png"))


FONT_W = lambda c: len(FONT[c][0])
FONT = {"S": [".###", "#...", "#...", ".##.", "...#", "...#", "###."], "N": ["#..#", "##.#", "##.#", "#.##", "#.##", "#..#", "#..#"], "C": [".###", "#...", "#...", "#...", "#...", "#...", ".###"],
        "G": [".###", "#...", "#...", "#.##", "#..#", "#..#", ".###"], "I": ["#", "#", "#", "#", "#", "#", "#"], "F": ["####", "#...", "#...", "###.", "#...", "#...", "#..."], "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
        "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"], "P": ["###.", "#..#", "#..#", "###.", "#...", "#...", "#..."], "A": [".##.", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
        "L": ["#...", "#...", "#...", "#...", "#...", "#...", "####"], "E": ["####", "#...", "#...", "###.", "#...", "#...", "####"],
        "O": [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."], "R": ["###.", "#..#", "#..#", "###.", "##..", "#.#.", "#..#"],
        "K": ["#..#", "#.#.", "##..", "##..", "#.#.", "#..#", "#..#"]}


def entrance():
    W, H = 80, 88; a = Art(Image.new("RGBA", (W, H)))
    gy = H - 1
    for y in range(H - 32, H):      # paving through the arch, on the footprint
        for x in range(21, 59):
            a.put(x, y, PATH[0] if (x * 7 + y * 13 + x * y) % 97 == 0 else PATH[1])
    for x0 in (1, 57):      # a stone gatehouse each side, 22 wide
        x1 = x0 + 21
        a.box(x0 + 2, 46, x1 - 2, gy - 1, WOOD[2])
        for y in range(47, gy - 1):      # stonework
            r = (y - 47) // 5
            for x in range(x0 + 3, x1 - 2):
                q = (x + (r % 2) * 4) % 8; seam = q == 7 or (y - 47) % 5 == 4
                v = 0 if seam else 3 if (y - 47) % 5 == 0 or q == 0 else 2
                if x > x1 - 7: v = max(0, v - 1)
                if y < 50: v = max(0, v - 1)
                a.put(x, y, STONE[v])
        a.box(x0 + 1, gy - 5, x1 - 1, gy, CREAM[2])      # plinth
        for x in range(x0 + 2, x1 - 1): a.put(x, gy - 1, CREAM[0]); a.put(x, gy - 4, CREAM[3])
        for px in (x0 + 2, x1 - 5):      # corner posts, with the stands' cream bindings
            for y in range(46, gy - 4):
                for i in range(4): a.put(px + i, y, OL if i in (0, 3) else WOOD[3 if i == 1 else 2])
            for y in (56, 57, 59, 60):
                for i in range(-1, 5): a.put(px + i, y, OL if i in (-1, 4) else CREAM[3 if i < 2 else 1])
        # Ticket window, its counter at a guest's chest.
        a.box(x0 + 6, 58, x1 - 6, 71, CREAM[2]); a.box(x0 + 7, 59, x1 - 7, 69, DARK)
        for x in range(x0 + 8, x1 - 7): a.put(x, 60, hx("#c0504d") if (x - x0) % 4 < 2 else CREAM[3]); a.put(x, 61, hx("#8c3a32") if (x - x0) % 4 < 2 else CREAM[1])
        for i, c in ((9, hx("#e0a83c")), (12, hx("#4f81bd"))): 
            for y in (66, 67, 68): a.put(x0 + i, y, c); a.put(x0 + i + 1, y, c)
        a.box(x0 + 5, 70, x1 - 5, 72, CREAM[3])
        # A pitched roof in the stands' green, its eaves past the walls.
        for y in range(24, 47):
            t = (y - 24) / 22; half = round(5 + 6.5 * t); cx = x0 + 10.5
            l, r = round(cx - half), round(cx + half)
            for x in range(l, r + 1):
                row = (y - 24) % 5
                v = 1 if row == 4 else 4 if row == 0 else 3 if x < cx else 2
                a.put(x, y, ROOF[0] if x in (l, r) or y in (24, 46) or row == 4 and (x + y) % 6 < 5 else ROOF[v])
        for x in range(x0 - 1, x1 + 2): 
            if (x - x0) % 4 < 2: a.put(x, 47, ROOF[0])
        for y in range(20, 25):
            for i in range(4): a.put(x0 + 9 + i, y, OL if i in (0, 3) or y == 20 else WOOD[3 if i == 1 else 2])
    # Two log beams across, and the name board hung on them.
    for y0 in (30, 47):
        for y in range(y0, y0 + 5):
            for x in range(20, 60):
                k = y - y0; v = 3 if k == 1 else 1 if k == 3 or (x * 5 + y) % 17 == 0 else 2
                a.put(x, y, OL if k in (0, 4) else WOOD[v])
    a.box(14, 33, 65, 48, CREAM[2])
    for x in range(15, 65): a.put(x, 34, CREAM[3]); a.put(x, 47, CREAM[1])
    for x, y in ((14, 33), (65, 33), (14, 48), (65, 48)): a.p[x, y] = tuple(WOOD[1]) + (255,)
    x = 16
    for word in ("PALEO", "PARK"):
        for ch in word:
            for y, r in enumerate(FONT[ch]):
                for i, q in enumerate(r):
                    if q == "#": a.put(x + i, 37 + y, hx("#3a5a34"))
            x += 5
        x += 3
    # A sail-backed Dimetrodon standing on the top beam, cut from the game's own.
    d = Image.open(os.path.join(DIR, "animals", "dimetrodon-stand-east.png")).convert("RGBA"); d = d.crop(d.getbbox())
    w, h = round(d.width * .56), round(d.height * .56); m = {}
    for y in range(h):
        for x in range(w):
            box = [(i, j) for i in range(int(x / .56), min(d.width, int((x + 1) / .56) + 1)) for j in range(int(y / .56), min(d.height, int((y + 1) / .56) + 1))]
            if sum(d.getpixel(q)[3] > 127 for q in box) * 2 >= len(box): m[x, y] = 1
    x0, y0 = 40 - w // 2, 31 - h
    for (x, y) in m:      # an outline all round, then bronze: lit along the top, dark underneath, ribs in the sail
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + i, y + j) not in m and y0 + y + j < 31: a.put(x0 + x + i, y0 + y + j, OL)
    for (x, y) in m:
        above = next(k for k in range(1, 40) if (x, y - k) not in m); below = next(k for k in range(1, 40) if (x, y + k) not in m)
        sail = above + below > 14 and y < h * .55
        a.put(x0 + x, y0 + y, hx("#e8c06a") if above == 1 else hx("#8a672c") if below <= 2 or sail and x % 3 == 0 else hx("#b98d42"))
    a.im.save(os.path.join(DIR, "buildings", "entrance.png"))


if __name__ == "__main__":
    shed(); entrance(); bins(); feeders(); logs(); crates(); cart()
    stand("gift", "gift")      # the snack stand made way for stands.py
