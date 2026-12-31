"""The playground: a bark pad edged with logs, a grazing sauropod whose neck is the slide and whose tail is the steps, two swings, a
seesaw and a sandpit with a skull in it. The kids sit on it: `spots` in data.js. playground-front.png is what's nearer than all of them,
playground-chute.png the side of the slide, over whoever is going down it. The swings' seats and the seesaw's plank move, so the game draws them
(view/playground.js). Those are from in front. -side is with its front to the left, so everything's seen from its end, and playground-dino.png
is the sauropod over whoever is behind it; -back is with its front away from us. `views` in data.js has where the kids go in each.

  python3 tools/sprites/playground.py
"""
import math
from PIL import Image
from carts import DEEP, EDGE, HI, LOW, OL, PANEL, ROOT, WOOD, hx
from rest import Pic

W, H, TOP = 96, 120, 24      # TOP: the rows above its footprint
BARK, BARK_HI, BARK_DK = map(hx, "#a9794c #c08f5c #8c603a".split())
SAND, SAND_HI, SAND_DK = map(hx, "#ecd292 #f8e6b4 #d2b06c".split())
SKIN, SKIN_HI, SKIN_DK, SPOT = map(hx, "#6fb055 #97d072 #4b8443 #3f7440".split())
CHUTE, CHUTE_HI, CHUTE_DK = map(hx, "#f6c944 #ffe588 #d69a2c".split())
BONE, BONE_HI, BONE_DK = map(hx, "#efe2c4 #fffaea #c6ae86".split())
STEEL, STEEL_DK, RED, RED_HI, RED_DK = map(hx, "#a9bac2 #647680 #d8402f #f4705a #a02a20".split())
noise = lambda x, y: (x * 7349 + y * 9151 + x * y * 31) % 97


def inked(pic, other):      # lay a layer down with a dark line round it
    p, s = pic.p, other.p
    for y in range(H):
        for x in range(W):
            if not s[x, y][3]: continue
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if 0 <= x + a < W and 0 <= y + b < H and not s[x + a, y + b][3]: p[x + a, y + b] = OL
    pic.im.alpha_composite(other.im); pic.p = pic.im.load()


def shade(p, x0, y0, x1, y1, k=.78):      # a soft shadow on the bark
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and p[x, y][3]: p[x, y] = tuple(int(c * k) for c in p[x, y][:3]) + (255,)


def pad(a):
    p = a.p; r = 12
    def inside(x, y, m):
        l, t, rr, b = m, TOP + m, W - 1 - m, H - 1 - m; cx, cy = min(max(x, l + r - m), rr - r + m), min(max(y, t + r - m), b - r + m)
        return l <= x <= rr and t <= y <= b and math.hypot(x - cx, y - cy) <= r - m + .4
    for y in range(TOP, H):
        for x in range(W):
            if not inside(x, y, 0): continue
            n = noise(x, y); edge = not inside(x, y, 5)
            if edge:      # the logs round it, lit from the upper left
                k = OL if not inside(x, y, 1) or inside(x, y, 4) and not inside(x, y, 5) else HI if not inside(x, y, 2) else WOOD if not inside(x, y, 3) else LOW
                if k != OL and ((x + 9) % 21 == 0 if y < TOP + 6 or y > H - 7 else (y + 5) % 19 == 0): k = OL
                p[x, y] = k
            else: p[x, y] = BARK_HI if n < 7 else BARK_DK if n > 88 else BARK
            if not edge and not inside(x, y, 7) and y < TOP + 9: p[x, y] = BARK_DK


def tube(p, pts, col, hi, dk, light=True):      # a limb through (x, y, radius)
    for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for i in range(n + 1):
            t = i / n; cx, cy, r = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t
            for y in range(int(cy - r) - 1, int(cy + r) + 2):
                for x in range(int(cx - r) - 1, int(cx + r) + 2):
                    if math.hypot(x - cx, y - cy) <= r and 0 <= x < W and 0 <= y < H: p[x, y] = col
    return p


def lit(pic, hi, dk, base):      # light on the top edge, shade underneath
    p = pic.p; src = pic.im.copy().load()
    solid = lambda x, y: 0 <= x < W and 0 <= y < H and src[x, y][3]
    for y in range(H):
        for x in range(W):
            if src[x, y][:3] != base[:3]: continue
            if not solid(x, y - 1) or not solid(x - 1, y - 1): p[x, y] = hi
            elif not solid(x, y + 3) or not solid(x + 1, y + 2): p[x, y] = dk


NECK = [(35, 40), (40, 43), (46, 50), (52, 59), (57, 68), (61, 74)]      # the middle of the chute, top to bottom


def band(p, pts, lo, hi, ink):      # what lies between lo and hi px to the lower left of a line, colored by how far across it is
    for y in range(H):
        for x in range(W):
            best = None
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                dx, dy = x1 - x0, y1 - y0; t = ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy); t = min(1, max(0, t))
                u, v = x - x0 - dx * t, y - y0 - dy * t; d = math.hypot(u, v); side = -1 if dx * v - dy * u < 0 else 1
                if best is None or d < abs(best[0]): best = (d * side, t, d)
            if lo <= best[0] <= hi and not ((y < pts[0][1] and x < pts[0][0] + 1 and best[1] == 0) or y > pts[-1][1] + 1): p[x, y] = ink(best[0])


def sauropod(a, chute):
    far = Pic(W, H)      # the legs on its far side, and the bars to hold at the top
    for x in (21, 38): far.box(x, 54, x + 5, 74, SKIN_DK, None)
    inked(a, far); p = a.p
    for x in (20, 32):
        for y in range(24, 40): p[x, y] = OL; p[x + 1, y] = RED_HI; p[x + 2, y] = RED_DK; p[x + 3, y] = OL
    a.box(19, 21, 36, 25, RED); a.bar(20, 35, 22, RED_HI); a.bar(20, 35, 24, RED_DK)
    b = Pic(W, H)
    tube(b.p, [(18, 48, 7), (12, 57, 4.6), (8, 67, 3), (7, 75, 2), (10, 81, 1.3), (14, 83, .8)], SKIN, 0, 0)      # the tail
    tube(b.p, [(19, 46, 9), (28, 45, 11), (36, 46, 9)], SKIN, 0, 0)
    for x in (17, 33): b.box(x, 52, x + 6, 79, SKIN, None)
    tube(b.p, [(36, 42, 8.5), (43, 48, 7.4), (50, 58, 6.8), (56, 68, 6.4), (60, 73, 6)], SKIN, 0, 0)      # the neck, down to the ground
    tube(b.p, [(62, 76, 5.4), (68, 79, 4.6), (72, 80, 3.6)], SKIN, 0, 0)
    lit(b, SKIN_HI, SKIN_DK, SKIN)
    for x, y in ((22, 41), (26, 49), (19, 53), (35, 55), (31, 60), (19, 62), (24, 45)):
        for u, v in ((0, 0), (1, 0), (0, 1), (1, 1), (2, 0), (2, 1), (1, 2)):
            if b.p[x + u, y + v][:3] == SKIN[:3]: b.p[x + u, y + v] = SPOT
    for x in (17, 33):
        for k in (1, 3, 5): b.p[x + k, 78] = BONE
    inked(a, b); p = a.p
    band(p, NECK, -4.6, 4.9, lambda d: OL if d < -3.6 or d > 3.6 else CHUTE_HI if d < -2.4 else CHUTE_DK if d < -1.4 else CHUTE if d < 1.6 else CHUTE_HI if d < 2.6 else CHUTE_DK)
    band(chute.p, NECK, 1.6, 4.9, lambda d: OL if d > 3.6 else CHUTE_HI if d < 2.6 else CHUTE_DK)
    for x, y in ((67, 76), (68, 76), (67, 77), (68, 77)): p[x, y] = OL      # its eye, nostril and smile
    p[68, 76] = BONE_HI; p[74, 79] = SPOT
    for x, y in ((67, 81), (68, 81), (69, 82), (70, 82), (71, 82), (72, 81)): p[x, y] = SPOT
    for x, y in ((2, 74), (3, 67), (6, 60), (9, 53), (13, 46)): a.box(x, y, x + 8, y + 3, WOOD); a.bar(x + 1, x + 7, y + 1, EDGE)      # steps up its tail


def swings(a, top_=12):
    b = Pic(W, H)
    for top, foot, c, d in ((62, 58, RED, RED_HI), (89, 93, RED, RED_HI)):      # the legs: the far pair, then the near
        end = 52 if c == RED_DK else 60
        for y in range(top_, end):
            x = round(top + (foot - top) * (y - top_) / (end - top_)); b.p[x, y] = d; b.p[x + 1, y] = c
    inked(a, b); p = a.p
    a.box(59, top_ - 4, 93, top_, RED); a.bar(60, 92, top_ - 3, RED_HI); a.bar(60, 92, top_ - 1, RED_DK)


def seesaw(a):
    p = a.p
    b = Pic(W, H)
    for y in range(12):      # the stone it rocks on
        w = 3 + y // 2
        for x in range(25 - w, 25 + w + 1): b.p[x, 95 + y] = hx("#b9a78c") if x < 25 else hx("#8f7c66")
    inked(a, b); p = a.p


def sandpit(a, front):
    p = a.p; x0, y0, x1, y1 = 54, 86, 90, 113
    a.box(x0, y0, x1, y1, SAND)
    for y in range(y0 + 4, y1 - 3):
        for x in range(x0 + 4, x1 - 3): n = noise(x, y); p[x, y] = SAND_HI if n < 9 else SAND_DK if n > 90 or y == y0 + 4 else SAND
    def rim(q, l, t, r, b): q.box(l, t, r, b, WOOD); q.bar(l + 1, r - 1, t + 1, EDGE); q.bar(l + 1, r - 1, b - 1, LOW)
    rim(a, x0, y0, x1, y0 + 4)
    for x in (x0, x1 - 4):
        a.box(x, y0, x + 4, y1, WOOD)
        for y in range(y0 + 1, y1): p[x + 1, y] = HI; p[x + 3, y] = LOW
    rim(a, x0, y1 - 4, x1, y1); rim(front, x0, y1 - 4, x1, y1)
    # a meat-eater's skull, coming up out of the sand
    s = Pic(W, H)
    rows = ["....bbbbbb........", "..bbbbbbbbbbb.....", ".bbooobbbbbbbbbb..", ".bbooobboobbbbbobb", "bbbboobboobbbbbbbb", "bbbbbbbbbbbbbbbbbb", ".bbbbdddddddddddd.", "..bbb.w.w.w.w.w.w.", "..bbbb............", "...bbbbbbbbbbbbb.."]
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != ".": s.p[67 + x, 91 + y] = {"b": BONE, "w": BONE_HI, "d": BONE_DK, "o": OL}[c]
    lit(s, BONE_HI, BONE_DK, BONE); inked(a, s); p = a.p
    for x in range(65, 86):      # the sand it's still in
        for y in range(100 - (x % 7 == 3), 103): p[x, y] = SAND_HI if y == 100 or (x * 3 + y) % 11 == 0 else SAND
    a.box(78, 104, 84, 109, hx("#3f7fc4")); a.bar(79, 83, 105, hx("#7db4e8")); a.bar(79, 83, 104, SAND_HI)      # a bucket


def flipped(a, draw, dy):      # a piece of the front view, the other way round and dy further down
    b = Pic(W, H); draw(b); a.im.alpha_composite(b.im.transpose(Image.FLIP_LEFT_RIGHT).transform((W, H), Image.AFFINE, (1, 0, 0, 0, 1, -dy))); a.p = a.im.load()


def back():
    a, front, chute = Pic(W, H), Pic(W, H), Pic(W, H); pad(a); none = Pic(W, H)
    shade(a.p, 48, 40, 92, 49); shade(a.p, 4, 90, 36, 97); shade(a.p, 33, 98, 87, 110)
    flipped(a, seesaw, -60); flipped(a, lambda b: sandpit(b, none), -58); flipped(front, lambda b: sandpit(Pic(W, H), b), -58)
    flipped(a, lambda b: swings(b, 20), 38); flipped(a, lambda b: sauropod(b, none), 26); flipped(chute, lambda b: sauropod(Pic(W, H), b), 26)
    a.save("playground-back"); front.save("playground-front-back"); chute.save("playground-chute-back")


def sauropod_end(a):      # head on, coming toward us: the slide down its neck
    m = 50
    for x in (m - 9, m + 5): a.box(x, 52, x + 4, 72, SKIN_DK)
    b = Pic(W, H); tube(b.p, [(m, 39, 11), (m, 52, 12.5)], SKIN, 0, 0)
    for x in (m - 13, m + 7): b.box(x, 52, x + 6, 85, SKIN, None)
    lit(b, SKIN_HI, SKIN_DK, SKIN)
    for x, y in ((40, 40), (58, 37), (39, 53), (59, 52), (38, 68), (60, 64)):
        for u, v in ((0, 0), (1, 0), (0, 1), (1, 1), (2, 1), (1, 2)):
            if b.p[x + u, y + v][:3] == SKIN[:3]: b.p[x + u, y + v] = SPOT
    for x in (m - 13, m + 7):
        for k in (1, 3, 5): b.p[x + k, 84] = BONE
    inked(a, b)
    n = Pic(W, H); tube(n.p, [(m, 48, 7), (m, 70, 7.4), (m, 92, 7.6), (m, 98, 7), (m, 104, 5)], SKIN, 0, 0); lit(n, SKIN_HI, SKIN_DK, SKIN); inked(a, n)
    p = a.p
    for y in range(31, 93):      # the chute, wider as it comes nearer
        r = 4 if y < 62 else 5
        for x in range(m - r, m + r + 1):
            d = x - m; p[x, y] = OL if abs(d) == r or y in (31, 92) else CHUTE_HI if d in (1 - r, r - 2) else CHUTE_DK if d in (2 - r, r - 1) else CHUTE_HI if d == 0 and y % 9 < 4 else CHUTE
    for s in (-1, 1):      # eyes, nostrils and a smile
        for y in (96, 97): p[m + 5 * s, y] = p[m + 6 * s, y] = OL
        p[m + 5 * s, 96] = BONE_HI; p[m + 2 * s, 102] = SPOT; p[m + 4 * s, 104] = p[m + 3 * s, 105] = SPOT
    for x in range(m - 2, m + 3): p[x, 106] = SPOT


def frame_end(a, top, foot):      # one end of the swings
    b = Pic(W, H)
    for s in (-1, 1):
        for y in range(top, foot):
            x = 76 + round(s * (2 + 9 * (y - top) / (foot - top))); b.p[x, y] = RED_HI; b.p[x + 1, y] = RED
    inked(a, b)


def side():
    a, front, dino = Pic(W, H), Pic(W, H), Pic(W, H); pad(a); none = Pic(W, H)
    shade(a.p, 34, 66, 68, 88); shade(a.p, 41, 98, 60, 109); shade(a.p, 63, 84, 88, 113); shade(a.p, 9, 48, 32, 62)
    b = Pic(W, H)      # the stone the seesaw rocks on, from its end
    for y in range(12):
        w = 6 + y // 3
        for x in range(20 - w, 20 + w + 1): b.p[x, 47 + y] = hx("#b9a78c") if x < 18 else hx("#8f7c66")
    inked(a, b)
    for x in (40, 57):      # the bars to hold at the top
        for y in range(15, 36): a.p[x, y] = OL; a.p[x + 1, y] = RED_HI; a.p[x + 2, y] = RED_DK; a.p[x + 3, y] = OL
    a.box(39, 12, 61, 16, RED); a.bar(40, 60, 13, RED_HI); a.bar(40, 60, 15, RED_DK)
    sauropod_end(a); sauropod_end(dino)
    flipped(a, lambda b: sandpit(b, none), 0); flipped(front, lambda b: sandpit(Pic(W, H), b), 0)
    frame_end(a, 28, 80); a.box(74, 24, 79, 62, RED)      # its bar, running away from us
    for y in range(25, 62): a.p[75, y] = RED_HI; a.p[78, y] = RED_DK
    frame_end(front, 62, 114); front.box(73, 57, 80, 63, RED); front.bar(74, 79, 58, RED_HI)
    a.save("playground-side"); front.save("playground-front-side"); dino.save("playground-dino")


def main():
    a, front, chute = Pic(W, H), Pic(W, H), Pic(W, H); pad(a)
    shade(a.p, 8, 72, 62, 84); shade(a.p, 59, 52, 91, 59); shade(a.p, 8, 101, 46, 110)
    swings(a); sauropod(a, chute); seesaw(a); sandpit(a, front)
    a.save("playground"); front.save("playground-front"); chute.save("playground-chute")


if __name__ == "__main__": main(); side(); back()
