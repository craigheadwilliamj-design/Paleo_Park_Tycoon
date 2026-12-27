"""The food carts: the user's cart picture snapped to game pixels (art/source/cart/base.png), with each cart's awning
color and a big topper on the roof peak. Front, back and side (the front end on the left).

  python3 tools/sprites/carts.py
"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "art")
hx = lambda s, a=255: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (a,)
OL, ROOF, SEAM, HI, WOOD, PANEL, LOW, DEEP, EDGE = map(hx, "#2b1410 #5e763b #364322 #f09a3a #e08030 #c96b27 #b05a20 #8a441c #ffba58".split())
STONE, STONE2 = hx("#cda479"), hx("#9a7356"); RED, RED2, CREAM, CREAM2 = map(hx, "#d32426 #a01517 #fde4bb #eeb886".split())
CLEAR = (0, 0, 0, 0)
W, H, UP = 39, 42, 13      # the cart, and the room above it for a topper
HEAD = 21      # the row the top of their head is on
TALL = 8      # rows added to its posts, so a vendor (vendors.png, drawn behind it by the game) shows between the awning and the counter

# id: awning color, topper colors and picture (outlined below).
CARTS = {
    "hotdog": ("#e08428", {"b": "#d89048", "B": "#f0b868", "r": "#b83a2c", "R": "#dc5c40", "y": "#ffd83c", "d": "#a8662c"},
               ["...BBBBBBBB....", "..BBBBBBBBBB...", ".rRRyRRRyRRRyr.", "rRyyyRyyyRyyyRr", "rrrrrrrrrrrrrrr", ".bBBBBBBBBBBBb.", "..bbbbbbbbbbb..", "...ddddddddd..."]),
    "popcorn": ("#d32426", {"w": "#fff6d8", "y": "#f6d26a", "o": "#dca63c", "r": "#d32426", "c": "#fdeccc", "e": "#a01517", "k": "#dcc09a"},
                ["...ww.yww..", ".wwwywwwwy.", "wwywwwowwww", "wowwywwwwow", "yowwowwyowy", "rrccrrrccrr", ".rccrrrccr.", ".rccrrrccr.", ".rccrrrccr.", "..eckeekce."]),
    "candy": ("#e879a8", {"p": "#f4a0c8", "P": "#ffc8e0", "d": "#dc78a8", "c": "#fbe6c0", "s": "#d8b088"},
              ["...PPPPp...", ".PPPPPPppp.", ".PPPpPPPppd", "PPPPPPpPppd", "PPpPPPpPpdd", ".pPPpPpppd.", ".ddpppdddd.", "...dcccd...", "....ccs....", "....ccs....", ".....c....."]),
    "icecream": ("#5cc0a8", {"v": "#fff4dc", "V": "#ecd4b0", "p": "#f29ab4", "P": "#ffc4d4", "c": "#e8a850", "C": "#c07c30", "r": "#d83434"},
                 ["....rr....", "...PPPp...", "..PPPppp..", "..PPpppp..", ".vvvvvvVV.", ".vvvvvvVV.", ".vvvvVVVV.", "..cCcCcC..", "..CcCcCc..", "...CcCc...", "....Cc...."]),
    "soda": ("#3f7fc4", {"w": "#ffffff", "W": "#dbe6ee", "r": "#e23c34", "b": "#3f7fc4", "B": "#5fa0e0", "d": "#2c5c98"},
             ["......rr", ".....r..", ".....w..", ".WwwwwW.", "WwwwwwwW", ".BBbbbd.", ".BBwwbd.", ".BwwwwD.".replace("D", "d"), ".BBwwbd.", ".BBbbbd.", "..Bbbd.."]),
    "water": ("#58b4d8", {"c": "#ffffff", "C": "#c4d4dc", "w": "#c8f0fc", "b": "#84d4f0", "d": "#4ca4cc", "l": "#2c78b4"},
              ["..cC..", "..cC..", "..wb..", ".wbbd.", "wwbbbd", "wbbbbd", "llllll", "lwwwwl", "llllll", "wbbbbd", "wbbbdd"]),
    "lemonade": ("#f0c030", {"y": "#fcd83c", "Y": "#fff08c", "o": "#dca020", "g": "#4c8c3c", "G": "#7cb84c"},
                 ["......gGG..", ".....gGg...", "...yyyyy...", "..yYYyyyyo.", ".yYYyyyyyyo", "yyYyyyyyyyo", ".yyyyyyyyoo", "..yyyyyyoo.", "...oooooo.."]),
    "slush": ("#7a55c0", {"w": "#ffffff", "r": "#f8c83c", "p": "#9c74e0", "P": "#c4a4f8", "q": "#e870c0", "Q": "#fca8dc", "c": "#e8e4f4", "d": "#6c48b0"},
              [".......rr", "......r..", "...PPr...", "..PPPpp..", ".PPPpppd.", ".PPpppdd.", "ccccccccc", ".QQqqqqq.", ".QQqqqqq.", ".PPppppd.", "..Ppppd.."]),
    "cocoa": ("#7a4a2c", {"m": "#ffffff", "M": "#e8d8c4", "c": "#6b3a20", "C": "#8c5430", "w": "#fff4e0", "W": "#e0c8a4", "r": "#d8402f"},
              ["..mmM.mM.....", ".cmmMcmMCc...", "wwwwwwwwwW...", "wwwwwwwwWWwwW", "wrrwrrwwWW..W", "wrrrrrwwWW..W", "wwrrrwwwWWwwW", "wwwrwwwwWW...", ".wwwwwwWW...."]),
    "balloon": ("#c04878", {"r": "#e2483c", "R": "#fc8c74", "d": "#a82c28", "y": "#f8c83c", "Y": "#ffe88c", "b": "#4a9ad8", "B": "#98d0f8", "c": "#2c6ca8", "s": "#f4efe2"},
                ["....RRrr.....", "...RRrrrd....", "...Rrrrrd....", ".YYRrrrrdBBb.", "YYyyrrrdBBbbc", "Yyyyyrd.Bbbbc", "yyyyy.s.bbbbc", ".yyy..s..bbc.", "...s..s..s...", "....s.s.s....", ".....sss....."]),
    "umbrella": ("#34548c", {"g": "#3f7a4a", "G": "#5ca060", "c": "#f4e8cc", "C": "#d8c8a4", "s": "#d4d8da", "h": "#b87838", "d": "#2c5834"},
                 [".......s.......", ".....GGccg.....", "...GGccccggC...", "..GGcccccgggC..", ".GGccccccggggC.", "GGGccccccgggCCd", "GG.ccc.cc.gg.Cd", ".......s.......", ".......s.......", ".......s.......", ".....h.h.......", ".....hhh......."]),
}


def topper(rows, key):
    w = max(map(len, rows)); im = Image.new("RGBA", (w + 2, len(rows) + 2)); p = im.load()
    ink = {k: hx(v) for k, v in key.items()}; ink.setdefault("w", hx("#ffffff"))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in ink: p[x + 1, y + 1] = ink[c]
    solid = {(x, y) for x in range(w + 2) for y in range(len(rows) + 2) if p[x, y][3]}
    for x, y in solid:
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + a, y + b) not in solid and 0 <= x + a < im.width and 0 <= y + b < im.height: p[x + a, y + b] = OL
    return im


def back(base):
    im = base.copy(); p = im.load()
    for y in range(13, 26):
        for x in range(6, 33):      # a plank wall where the counter's opening is
            p[x, y] = OL if x in (6, 32) or y in (13, 25) else DEEP if (x - 6) % 5 == 0 or y == 14 else PANEL if y < 24 else LOW
    for y in range(17, 22):      # a shutter
        for x in range(14, 25): p[x, y] = OL if x in (14, 24) or y in (17, 21) else SEAM if y % 2 else ROOF
    return im


def side(base):
    im = Image.new("RGBA", (W, H)); p = im.load(); b = base.load()
    def box(x0, y0, x1, y1, fill, line=OL):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): p[x, y] = line if x in (x0, x1) or y in (y0, y1) else fill
    for y in range(24, H):      # the lower half is the same all round
        for x in range(W): p[x, y] = b[x, y]
    for x0 in (4, 31): box(x0, 12, x0 + 4, 27, WOOD)
    for x0 in (4, 31):
        for y in range(13, 27): p[x0 + 3, y] = LOW
    for x in range(8, 32): p[x, 24] = CLEAR
    for x in range(8, 32): p[x, 14] = HI; p[x, 15] = LOW; p[x, 16] = OL
    for x in range(8, 32): p[x, 25] = OL
    for y in range(14):      # the roof's slope, wider at the eave
        ins = 5 - (y * 4) // 13
        for x in range(ins, W - ins):
            edge = x in (ins, W - ins - 1) or y in (0, 13)
            p[x, y] = OL if edge else SEAM if y >= 11 or (x - 19) % 6 == 0 else ROOF
    for y, n in ((14, 4), (15, 5), (16, 6), (17, 6), (18, 7), (19, 7)):      # the awning, end on, out over the front
        for x in range(5 - n + 2, 6): p[x, y] = RED if y < 17 else RED2
        p[5 - n + 1 if n < 7 else 0, y] = OL
    for x in range(0, 6): p[x, 20] = OL
    return im


def stretch(im):
    out = Image.new("RGBA", (W, H + TALL)); out.paste(im.crop((0, 0, W, 24)), (0, 0)); out.paste(im.crop((0, 24, W, H)), (0, 24 + TALL))
    for y in range(TALL): out.paste(im.crop((0, 23, W, 24)), (0, 24 + y))
    return out


def lantern(im, take=False):      # off the middle, where the vendor's face goes, to one side
    p = im.load()
    if take:
        for y in range(21, 25):
            for x in range(16, 23): p[x, y] = CLEAR
        return im
    for j, l in enumerate(["..o..", ".ooo.", "oyYyo", "oyYyo", ".ooo."]):
        for i, c in enumerate(l):
            if c != ".": p[8 + i, 20 + j] = {"o": OL, "y": hx("#ffb000"), "Y": hx("#fff06a")}[c]
    return im


def paint(im, color):
    im = im.copy(); p = im.load(); c = hx(color); d = tuple(int(v * 0.74) for v in c[:3]) + (255,)
    for y in range(12, 21):
        for x in range(W):
            if p[x, y] == RED: p[x, y] = c
            elif p[x, y] == RED2: p[x, y] = d
    return im


def main(out):
    base = Image.open(os.path.join(ROOT, "source", "cart", "base.png")).convert("RGBA")
    base = lantern(base, True); views = {"": lantern(stretch(base)), "-back": stretch(back(base)), "-side": stretch(side(base))}
    minder = Image.open(os.path.join(ROOT, "people", "vendors.png")).convert("RGBA")
    for n, (name, (color, key, rows)) in enumerate(CARTS.items()):
        top = topper(rows, key)
        for suffix, v in views.items():
            im = Image.new("RGBA", (W, H + TALL + UP)); im.alpha_composite(paint(v, color), (0, UP))
            im.alpha_composite(top, ((W - top.width) // 2 if suffix != "-side" else 5, UP + 2 - top.height if UP + 2 >= top.height else 0))
            im.save(os.path.join(out, f"cart-{name}{suffix}.png"))
            if not suffix:      # its picture on the menu and its page, with somebody in it
                card = Image.new("RGBA", im.size); card.alpha_composite(minder.crop((24, n % 10 * 36, 48, n % 10 * 36 + 21)), (7, UP + HEAD - 7)); card.alpha_composite(im); card.save(os.path.join(out, f"cart-{name}-card.png"))


if __name__ == "__main__": main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "buildings"))
