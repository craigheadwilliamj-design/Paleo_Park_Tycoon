"""The Ediacaran touch pool: a round-cornered basin of fitted stone, clear shallow water, and the animals lying on the
sand in it, with a board in the stands' timber across from where guests come in. touchpool.png is from in front, touchpool-side.png with its
front to the left, touchpool-back.png with it away from us, each with its own water. Where guests stand is `spots`
in data.js.

  python3 tools/sprites/touchpool.py
"""
import math
from carts import CREAM, DEEP, EDGE, HI, LOW, OL, STONE, STONE2, WOOD, hx
from rest import Pic, board_back, board_side, turned

W, UP, H = 80, 13, 93      # five tiles square, and the board standing up out of it
CX, CY, RX, RY = 39.5, UP + 42.5, 31.5, 23.5      # the rim's outer edge
CAP, WALL = 5, 13      # how wide the capstones are, how high the wall stands
ST_HI, ST_DK = hx("#ecca9c"), hx("#6e4c38")
# The bottom, by how deep it is: from under the back wall to the front. The bare sand, and the mat of bacteria growing on it.
SAND = [hx(c) for c in ("#143a4a", "#17525a", "#1f6f68", "#2f9078", "#4cb088")]
MAT = [hx(c) for c in ("#283356", "#3e4278", "#56568e", "#6e6a9e", "#8886aa")]
LIGHT, GLINT, SEA, DARK = hx("#b4f8bc"), hx("#e8ffe4"), hx("#1f7a64"), hx("#0c2834")
FRAMES, COLS = 48, 8      # a loop of the water, laid out eight to a row in touchpool-water.png


def inside(x, y, d=0, cy=CY):      # d px in from the rim's outer edge; a circle squared off a little
    rx, ry = RX - d, RY - d * .85
    return abs((x - CX) / rx) ** 2.7 + abs((y - cy) / ry) ** 2.7 <= 1


def basin(a):
    p = a.p
    rim = {(x, y) for x in range(W) for y in range(UP, H) if inside(x, y)}
    foot = {}      # each column's last rim row: the wall drops from there
    for x, y in rim: foot[x] = max(foot.get(x, 0), y)
    for x, y0 in foot.items():      # the wall: three courses of blocks, their joints staggered, in shade under the cap
        for k in range(1, WALL + 1):
            row = (k - 1) // 4; u = round(math.degrees(math.asin(max(-1, min(1, (x - CX) / RX)))) / 180 * 96) + 200
            seam = (k - 1) % 4 == 3 or (u + row * 6) % 13 == 0
            c = STONE2 if seam else ST_HI if (k - 1) % 4 == 0 and k > 1 and (u // 13 + row) % 3 and abs(x - CX) < 21 else STONE
            if k == 1: c = ST_DK
            elif k == 2: c = STONE2
            if x > CX + 24 and c in (STONE, ST_HI): c = STONE2 if (x + k) % 2 and x > CX + 28 else STONE
            p[x, y0 + k] = c
        p[x, y0 + WALL] = OL
    wall = {(x, y) for x, y0 in foot.items() for y in range(y0 + 1, y0 + WALL + 1)}
    for x, y in wall:
        if any((x + i, y) not in wall | rim for i in (1, -1)): p[x, y] = OL
    lip = {(x, y) for x, y in rim if not inside(x, y, CAP)}
    for x, y in lip:      # the capstones, split where the joints run out from the middle
        ang = math.degrees(math.atan2((y - CY) / RY, (x - CX) / RX)) % 360
        joint = min(abs((ang - j + 180) % 360 - 180) for j in range(9, 360, 24)) < 1.4
        p[x, y] = STONE2 if joint else ST_HI if y < CY and not inside(x, y, 2.4) or y > CY and not inside(x, y - 1, CAP) and inside(x, y - 2, CAP) else STONE
    for x, y in rim:      # the dark line round the outside and round the opening
        if any((x + i, y + j) not in rim for i, j in ((1, 0), (-1, 0), (0, -1))) : p[x, y] = OL
    hole = {(x, y) for x, y in rim if inside(x, y, CAP)}
    top = {}
    for x, y in hole: top[x] = min(top.get(x, 999), y)
    for x, y in hole:
        edge = any((x + i, y + j) not in hole for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        k = y - top[x]
        p[x, y] = OL if edge else ST_DK if k < 3 else STONE2
    wet = {(x, y) for x, y in hole if y - top[x] >= 4 and not any((x + i, y + j) not in hole for i, j in ((1, 0), (-1, 0), (0, 1)))}
    return wet


mix = lambda c, d, k: tuple(round(p + (q - p) * k) for p, q in zip(c, d))


def ripple(x, y, t):      # sunlight bent by the waves: 2 on a bright line of the net it throws on the bottom, 1 beside one, 0 off it
    T = 2 * math.pi * t; y *= 1.3
    u, v = x + 2.6 * math.sin(y / 5.3 + T) + 1.5 * math.sin(x / 7 - T), y + 2.6 * math.sin(x / 6.1 - T) + 1.4 * math.sin(y / 4.6 + T + 2)
    n = abs(math.sin(u / 5.2 + v / 9) + math.sin(v / 4.6 - u / 11 + 1.7))
    return 2 if n < .11 else 1 if n < .3 else 0


def bottom(x, y, top):      # what lies there, before the light
    k = (y - top) / 6.6 + .5 * math.sin(x / 8 + 1) + .3 * math.sin(x / 3.5 + y / 4)
    band = max(0, min(4, int(k)))
    if y - top < 2: band = 0
    grown = math.sin(x / 6.2 + y / 8 + .6) + .8 * math.sin(y / 4.4 - x / 9 + 2.4)
    if grown < .25: return SAND[band]
    u, v = x + 1.6 * math.sin(y / 3.1), y + 1.4 * math.sin(x / 3.7 + 1)      # puckered like an elephant's skin
    crease = abs(math.sin(v / 2.2 + math.sin(u / 5))) < .24
    return MAT[max(0, band - 1)] if crease else MAT[band]


def sea(a, wet, things, t):
    """The bottom, the animals' shade on it, the animals tinted by the water over them, and the light running over it all."""
    p, T, top = a.p, 2 * math.pi * t, {}
    for x, y in wet: top[x] = min(top.get(x, 999), y)
    body = {}
    for cells, sways in things:
        foot = max(y for _, y in cells)
        for (x, y), c in cells.items():
            high = max(0, foot - 3 - y) / 16      # a frond leans with the current, most at its tip
            body[x + (round(2.2 * high ** 1.4 * math.sin(T - high * 1.1)) if sways else 0), y] = c
    shade = {(x + i, y + j) for x, y in body for i, j in ((2, 2), (2, 3), (1, 2), (3, 3))}
    for x, y in wet:
        lit = ripple(x, y, t); q = (x, y)
        if q in body:
            c = mix(body[q], SEA, 0.06 + .14 * (1 - min(1, (y - top[x]) / 24)))
            c = mix(c, GLINT, (0, .1, .42)[lit])
        else:
            c = bottom(x, y, top[x])
            if q in shade: c = mix(c, DARK, .5)
            elif y - top[x] > 1: c = mix(c, LIGHT, (0, .16, .5)[lit])
        p[x, y] = c
    for x, y, n, k in ((22, 38, 5, 0), (46, 44, 7, 2), (33, 57, 6, 4), (54, 60, 4, 1), (26, 47, 4, 3)):      # the sky on the waves, sliding by
        s = math.sin(T + k * 1.3); n = round(n * max(0, .3 + s))
        for d in range(n):
            q = (x + d + round(2 * math.cos(T + k)), y + UP)
            if q in wet and q not in body: p[q] = mix(p[q], GLINT, .5)


# The animals, each lying on the sand its shade below and to the right.
def quilt(rx, ry):      # Dickinsonia: a flat oval, ribs bending round from the seam down its middle like lines on a globe
    out = []
    for y in range(-ry, ry + 1):
        r = ""
        for x in range(-rx, rx + 1):
            v = (x / (rx + .3)) ** 2 + (y / (ry + .3)) ** 2
            if v > 1: r += "."; continue
            if any(((x + i) / (rx + .3)) ** 2 + ((y + j) / (ry + .3)) ** 2 > 1 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): r += "o"; continue
            u = round(x / math.sqrt(max(.12, 1 - (y / (ry + 1.5)) ** 2)))
            r += "s" if y == 0 else "d" if u % 3 == 0 else "h" if y < 0 else "m"
        out.append(r)
    return out


def triskel(n):      # Tribrachidium: a low dome with three arms curling round it
    out = []
    for y in range(-n, n + 1):
        r = ""
        for x in range(-n, n + 1):
            d = math.hypot(x, y * 1.12)
            if d > n + .2: r += "."; continue
            if d > n - .9: r += "o"; continue
            arm = math.cos(3 * (math.atan2(y, x) + d * .3) + .4)
            r += "h" if arm > .25 else "s" if arm < -.35 else "m"
        out.append(r)
    return [r for r in out if r.strip(".")]


DICK, DICK_S = quilt(10, 7), quilt(6, 4)
TRI = triskel(6)
KIM = [      # Kimberella: a humped shell with a frilled skirt, its snout reaching out to the right
    ".....oooooo.......", "...oohHHHhhoo.....", "..ohhHHhhhhhmo....", ".ofhhhhhhhhmmfooo.", "offshhhhhhmmsffhmo", "offfsssssssssfoooo", ".ofoffoffoffofo...", "..o.oo.oo.oo.o...."]
SPR = ["...ooooo...", ".oohhhhhoo.", "ohhhhhhhmmo", "ohoodsdoomo", ".o.ohshmo.o", "...odsdo...", "..ohhshmo..", "...odsdo...", "...ohshmo..", "...odsdo...", "....osmo...", "....oso....", ".....o....."]      # Spriggina: a crescent of a head on a body all segments
CHAR = [      # Charnia: a frond held to the bottom by a disc, its branches going off in turn
    "......oo....", ".....ohho...", "....ohsmo...", "...ohhshmo..", "..ohddsddo..", "..ohhhshhmo.", ".ohhddsddmo.", ".odhhhshhhmo", ".ohddhshddmo", ".odhhdsdhhmo", ".ohddhshddmo", "..odhhshhmo.", "..ohddsddo..",
    "...ohhshmo..", "....odsdo...", ".....oso....", ".....oso....", "...oohsmoo..", "..ohhmmmmmo.", "...ooooooo.."]
KINDS = {      # outline, light, ribs, shaded side, seam, and the rest: as they look through the water, but for the one on the sign
    "sign": dict(o="#5e2a2a", h="#f0a07c", d="#c86450", m="#de8064", s="#8c3c38"),
    "dick": dict(o="#4c1f58", h="#f28fa6", d="#b84a82", m="#d46a94", s="#742c6c"),
    "tri": dict(o="#1f4a58", h="#d6ee90", m="#8cc886", s="#428a7c"),
    "kim": dict(o="#542450", h="#fcb48a", H="#ffe0b8", m="#e07e7e", f="#b8567c", s="#843c6c"),
    "char": dict(o="#2c3c84", h="#b0f0f0", d="#5494d0", m="#7cc4e4", s="#f0ffff"),
    "spr": dict(o="#33306c", h="#e0d4fc", m="#b0a0e4", d="#7c70c0", s="#5c4c9c"),
}


def lie(art, x0, y0, kind):
    ink = {k: hx(v) for k, v in KINDS[kind].items()}
    return {(x0 + x, y0 + y): ink[c] for y, r in enumerate(art) for x, c in enumerate(r) if c != "."}


def board(a):      # between those who stand at the back
    p = a.p
    for x in (25, 50):
        a.box(x, 6, x + 4, UP + 22, WOOD)
        for y in range(7, UP + 22): p[x + 1, y] = HI; p[x + 3, y] = LOW
    a.box(20, 0, 59, 19, WOOD); a.bar(21, 58, 1, EDGE); a.bar(21, 58, 18, LOW); a.box(22, 2, 57, 17, CREAM, DEEP)
    ink = {"o": OL, "b": hx("#e8b088"), "l": hx("#c88860"), "c": hx("#3f7f86")}
    hand = ["cc..........", "occooo......", "occbbbooooo.", "occbbbbbbbbo", "occbbbbooooo", "occbbbbbbbo.", "occllbboooo.", "occolllbbo..", ".oo.oooooo.."]
    for y, r in enumerate(hand):
        for x, c in enumerate(r):
            if c in ink: p[25 + x, 5 + y] = ink[c]
    ink = {k: hx(v) for k, v in KINDS["sign"].items()}
    for y, r in enumerate(DICK_S):
        for x, c in enumerate(r):
            if c in ink: p[42 + x, 5 + y] = ink[c]


THINGS = [
    (lie(CHAR, 15, UP + 30, "char"), True),
    (lie(DICK, 27, UP + 29, "dick"), False),
    (lie(TRI, 49, UP + 30, "tri"), False),
    (lie(KIM, 22, UP + 50, "kim"), False),
    (lie(SPR, 54, UP + 43, "spr"), False),
]


def moved(art, quarters, x0, y0, kind):      # lying the other way, its top left corner at x0, y0
    cells = turned(lie(art, 0, 0, kind), quarters, 0, 0); l, t = min(x for x, _ in cells), min(y for _, y in cells)
    return {(x - l + x0, y - t + y0): c for (x, y), c in cells.items()}


VIEWS = {      # the same animals in the same places on the bottom, a quarter and a half turn on; the frond always stands up
    "front": THINGS,
    "side": [(lie(CHAR, 29, UP + 27, "char"), True), (moved(DICK, 1, 46, UP + 30, "dick"), False), (moved(TRI, 1, 42, UP + 50, "tri"), False), (moved(KIM, 1, 18, UP + 30, "kim"), False), (moved(SPR, 1, 26, UP + 50, "spr"), False)],
    "back": [(lie(CHAR, 52, UP + 31, "char"), True), (moved(DICK, 2, 30, UP + 42, "dick"), False), (moved(TRI, 2, 17, UP + 43, "tri"), False), (moved(KIM, 2, 33, UP + 30, "kim"), False), (moved(SPR, 2, 17, UP + 28, "spr"), False)],
}


def frame(t, view="front"):
    a = Pic(W, H)
    if view == "front": board(a)
    wet = basin(a); sea(a, wet, VIEWS[view], t)
    if view == "side": board_side(a, W - 7, UP + 14, UP + 64)
    if view == "back": board_back(a, 20, H - 30, 59, H - 12, (25, 50), H - 1); wet = {(x, y) for x, y in wet if y < H - 30 or not 20 <= x <= 59}
    return a, wet


def pool(view="front"):      # the picture, and the water with what's in it, a cell a frame
    end = "" if view == "front" else "-" + view; a, wet = frame(0, view); a.save("touchpool" + end)
    xs, ys = [x for x, _ in wet], [y for _, y in wet]; x0, y0 = min(xs), min(ys); w, h = max(xs) - x0 + 1, max(ys) - y0 + 1
    out = Pic(w * COLS, h * (FRAMES // COLS))
    for n in range(FRAMES):
        b, _ = frame(n / FRAMES, view)
        for x, y in wet: out.p[n % COLS * w + x - x0, n // COLS * h + y - y0] = b.p[x, y]
    out.save("touchpool-water" + end); print("loop:", dict(at=[x0, y0], frame=[w, h], n=FRAMES, cols=COLS))


if __name__ == "__main__":
    for view in VIEWS: pool(view)
