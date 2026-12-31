"""The shelters turned: their plain end toward us and the roof running back from it. The doorway stays on the long wall it's on in the front picture,
so here it's round the side, on the right (the game mirrors it for the left), at the end nearest us: all there is to see of it is the door's edge, its
rail and a stone ramp. Built from the user's front pictures, which are only read. Animals walk in from that side and are gone at the wall.

  python3 tools/sprites/shelter_sides.py

writes art/buildings/shelter-<name>-side.png and its -side-ramp.png. Then run sheets.py.
"""
from PIL import Image

B, OL = "art/buildings/shelter-", (16, 13, 14, 255)
load = lambda n: Image.open(f"{B}{n}.png").convert("RGBA")
def tint(c, k): return (*[min(255, int(v * k)) for v in c[:3]], c[3])
def edge(im):      # a dark line round all of it
    w, h = im.size; p = im.load(); gap = lambda x, y: not (0 <= x < w and 0 <= y < h) or not p[x, y][3]
    for x, y in [(x, y) for y in range(h) for x in range(w) if p[x, y][3] and (gap(x - 1, y) or gap(x + 1, y) or gap(x, y - 1) or gap(x, y + 1))]: p[x, y] = OL


def stable(deep=14):      # 8 tiles wide
    src = load("timber-m"); W, WALL = 144, 109; H = src.height + (deep - 3) * 16; eave = H - WALL; mid = W // 2; top = src.height - WALL
    im = Image.new("RGBA", (W, H)); p = im.load(); s = src.load()
    # the end wall: the plain left-hand part of the front, and the same turned round to meet it
    half = src.crop((0, top, mid, src.height)); im.paste(half, (0, eave)); im.paste(half.transpose(Image.FLIP_LEFT_RIGHT), (mid, eave))
    # the roof: its own shingles, in rows along the end that leans toward us and running back along both sides
    ROWS, HIP = 23, 46      # four courses of them, and how tall the end of the roof is
    def shingle(along, down): r = down // ROWS; return s[30 + (along + r * 41) % 180, 5 + down % ROWS]
    for y in range(eave):
        wide = min(mid, mid - 12 + y * 2) if y < 6 else mid      # the far corners are lower than the ridge
        for x in range(mid - wide, mid + wide):
            d = mid - 1 - x if x < mid else x - mid; up = eave - 1 - y; line = (mid - 1 - d) * HIP / mid      # how high the corner's ridge is at this column
            if up < line: c = tint(shingle(x, ROWS * 2 - 1 - up), 1.04)
            elif up < line + 1.4: c = (44, 52, 34, 255)
            else: c = tint(shingle(y, ROWS * 3 - 1 - (mid - 1 - d)), 1 if x < mid else .8)
            p[x, y] = c
        if y < eave - HIP:      # the ridge
            for k, c in enumerate([(44, 52, 34, 255), s[60, 1], s[60, 2], (44, 52, 34, 255)]): p[mid - 2 + k, y] = c
    edge(im)
    # round the side: the slid-back door's edge, the end of its rail, and a stone ramp up to the doorway
    out = Image.new("RGBA", (W + 16, H)); out.paste(im, (8, 0)); p = out.load(); foot, x0 = H - 1, W
    def slab(y0, y1, cols):
        for y in range(y0, y1 + 1):
            for k, c in enumerate(cols): p[x0 + k, y] = OL if y in (y0, y1) else c
    slab(foot - 105, foot - 46, [s[112, 90], s[114, 90], s[116, 90], s[118, 90], OL]); slab(foot - 92, foot - 86, [(98, 94, 108, 255)] + [(72, 68, 82, 255)] * 5 + [OL])
    wall = out; out = Image.new("RGBA", wall.size); p = out.load()      # the ramp lies on the ground: a picture of its own, drawn under the animals
    lit, mid_, dim = (150, 143, 148, 255), (124, 117, 124, 255), (92, 85, 92, 255)
    slab(foot - 45, foot - 8, [dim] + [mid_] * 3 + [lit] * 6 + [OL])
    for y in (foot - 36, foot - 27, foot - 18): slab(y, y, [OL] * 11)      # its flagstones
    return wall, out


# --- the others, each as deep as its front is long. The Rock Den and Snow Cave (rock-m, rock-l) are sculpted: their ends drawn by the user. ---
def noise(x, y, k=0): n = (x * 374761393 + y * 668265263 + k * 974711) & 0xffffffff; n = (n ^ n >> 13) * 1274126177 & 0xffffffff; return (n ^ n >> 16) % 1000 / 1000
def flip(im): return im.transpose(Image.FLIP_LEFT_RIGHT)
def join(*parts):      # side by side
    out = Image.new("RGBA", (sum(p.width for p in parts), parts[0].height)); x = 0
    for q in parts: out.paste(q, (x, 0)); x += q.width
    return out
def cols(src, a, b, t): return src.crop((a, t, b, src.height))
def stack(roof, wall):      # a roof as wide as the wall picture, over it
    out = Image.new("RGBA", (wall.width, roof.height + wall.height)); out.paste(roof, ((wall.width - roof.width) // 2, 0)); out.paste(wall, (0, roof.height), wall); return out
def boards(w, h, pal, lane, long, along=True):      # planks: pal is (gap, dark, middle, light)
    im = Image.new("RGBA", (w, h)); p = im.load()
    for y in range(h):
        for x in range(w):
            u, v = (x, y) if along else (y, x); n, k = divmod(u, lane); cut = (v + int(noise(n, 3) * long)) % long; tone = noise(n, (v + int(noise(n, 3) * long)) // long, 7)
            if k == lane - 1 or cut == 0: c = pal[0]
            elif k == 0: c = pal[3]
            else: c = pal[2] if tone > .3 else pal[1]; c = tint(c, .93) if noise(n * 9 + k // 2, v // 7, 5) > .82 else c
            p[x, y] = c
    return im
def ends(im, ground, wall_w, frame, ramp, span, deep_door):
    """Round the side: the door frame's edge (frame: its colours, from its top down to the ramp) and the ramp (span: how far from the bottom it starts and stops)."""
    pad = 12; W = im.width; over = (W - wall_w) // 2; body = Image.new("RGBA", (W + pad * 2, im.height)); body.paste(im, (pad, 0)); low = Image.new("RGBA", body.size)
    x0 = pad + over + wall_w; foot = im.height - 1; b, r = body.load(), low.load()
    for y in range(foot - deep_door, foot - span[1]):
        for k, c in enumerate([*frame, OL]):
            if not b[x0 + k, y][3]: b[x0 + k, y] = OL if y in (foot - deep_door, foot - span[1] - 1) else c
    dim, mid, lit = ramp; wide = 10 if span[1] > 36 else 7; stones = 4 if span[1] > 36 else 3; tall = span[1] - span[0]
    for y in range(foot - span[1], foot - span[0] + 1):
        for k in range(wide + 1): r[x0 + k, y] = OL if k == wide or (y - foot + span[1]) % (tall // stones) == 0 or y == foot - span[0] else dim if k == 0 else mid if k < 4 else lit
    return body, low
STONE = ((92, 85, 92, 255), (124, 117, 124, 255), (150, 143, 148, 255))


def great_barn():      # 10 x 18
    src = load("timber-l"); s = src.load(); top = 52; half = join(cols(src, 0, 45, top), cols(src, 31, 41, top), cols(src, 45, 78, top)); wall = join(half, flip(half)); W = wall.width; mid = W // 2
    H = src.height + 15 * 16; eave = H - wall.height; im = Image.new("RGBA", (W, H)); im.paste(wall, (0, eave)); p = im.load(); HIP, ROWS = 62, 20
    def shingle(along, down): r = down // ROWS; return s[62 + (along + r * 41) % 180, 13 + down % ROWS]
    for y in range(eave):
        wide = min(mid, mid - 14 + y * 2) if y < 7 else mid
        for x in range(mid - wide, mid + wide):
            d = mid - 1 - x if x < mid else x - mid; up = eave - 1 - y; line = (mid - 1 - d) * HIP / mid
            p[x, y] = tint(shingle(x, ROWS * 4 - 1 - up), 1.04) if up < line else (44, 52, 34, 255) if up < line + 1.4 else tint(shingle(y, ROWS * 5 - 1 - (mid - 1 - d)), 1 if x < mid else .8)
        if y < eave - HIP:
            for k, c in enumerate([(44, 52, 34, 255), s[90, 2], s[90, 3], s[90, 4], s[90, 4], (44, 52, 34, 255)]): p[mid - 3 + k, y] = c
    edge(im); o = s[213, 100]; return ends(im, H, 160, [tint(o, .8), o, o, tint(o, 1.1)], STONE, (10, 58), 118)

def night_box():      # 4 x 7
    src = load("timber-s"); s = src.load(); top = 19; half = join(cols(src, 0, 29, top), cols(src, 55, 63, top)); wall = join(half, flip(half)); W = wall.width
    long = 7 * 16 - 8; roof = Image.new("RGBA", (W, long + 9)); p = roof.load(); m = s[100, 10]
    for y in range(long + 9):      # its seams run across, and it slopes away from us
        for x in range(W):
            k = (long - y) % 9; p[x, y] = tint(m, .72 if y >= long + 4 else .9) if y >= long else tint(m, .62 if k == 0 else (1.28 if k == 8 else 1.1 if x < W * .3 else 1) * (.86 + .16 * y / long))
        if y == long: [p.__setitem__((x, y), OL) for x in range(W)]
    im = stack(roof, wall); edge(im); o = s[86, 40]; return ends(im, 0, 64, [tint(o, .85), o], STONE, (6, 29), 42)

def stone_hut():      # 4 x 7
    src = load("rock-s"); s = src.load(); half = cols(src, 0, 43, 0); wall = join(half, flip(half)); W = wall.width; o = s[60, 3]
    im = stack(boards(W, 5 * 16, (tint(o, .42), tint(o, .86), o, tint(o, 1.12)), 9, 46), wall); edge(im); f = s[84, 40]; return ends(im, 0, 64, [tint(f, .85), f], STONE, (6, 29), 40)

def night_house():      # 8 x 14
    src = load("thatch-m"); s = src.load(); half = join(cols(src, 0, 53, 0), cols(src, 61, 76, 0)); wall = join(half, flip(half)); W = wall.width; long = 11 * 16; roof = Image.new("RGBA", (W, long)); p = roof.load()
    steel = s[60, 5]; slab = src.crop((6, 102, 150, 122)); q = slab.load()
    for y in range(long):
        for x in range(W):
            rim = min(x, W - 1 - x, y); u, v = x - 7, y - 7
            if rim < 5: c = tint(steel, 1.18 if rim < 2 else 1)
            elif rim == 5: c = OL
            elif y > long - 3: c = tint(steel, .7)
            elif u % 41 == 40 or v % 34 == 33: c = (112, 106, 112, 255)
            else: c = tint(q[4 + (u % 41 + (v // 34) * 13) % 34, (v % 34) % 18], .84 if rim < 11 and (x < W / 2) else .95)
            p[x, y] = c
    im = stack(roof, wall); edge(im); g = s[156, 60]; return ends(im, 0, 128, [tint(g, .85), g, g, tint(g, 1.15)], STONE, (8, 45), 92)

def elephant_house():      # 10 x 18
    src = load("thatch-l"); s = src.load(); W = 176; tall = 98; wall = Image.new("RGBA", (W, tall)); p = wall.load(); row = {0: [(51, 97), (97, 137), (137, 180)], 1: [(107, 155)]}; y1 = tall
    for n in range(4):      # its blocks, laid as they are in front
        a, b = (108, 138) if n % 2 == 0 else (78, 108); a += 1 if n % 2 else 0; x = 8 - (0 if n % 2 == 0 else 23); k = n
        while x < W - 8:
            l, r = row[n % 2][k % len(row[n % 2])]; c = src.crop((l, a, r, b)); wall.paste(c, (x, y1 - (b - a))); x += r - l; k += 1
        y1 -= b - a
    for x in [*range(8), *range(W - 8, W)]:
        for y in range(tall): p[x, y] = (0, 0, 0, 0)
    beam = src.crop((190, 28, 208, 58))
    for x in range(W):
        for y in range(12): p[x, y] = tint((150, 74, 34, 255), .8 if y > 6 else .6) if y < 10 else OL
    post = src.crop((195, 26, 206, 57))
    for x in (12, 60, W - 71, W - 23): wall.paste(post, (x, 0), post)
    o = s[240, 8]; long = 18 * 16 - 40; pal = (tint(o, .5), tint(o, .86), o, tint(o, 1.14)); roof = boards(W, long, pal, 11, 90); r = roof.load(); nose = 22
    for y in range(long):      # it curves over from its high end, near us, down to the far one
        t = (long - nose - y) / (long - nose)
        for x in range(W): r[x, y] = tint(r[x, y], 1.1 - .36 * t * t) if t > 0 else tint(s[238, min(21, 1 + y - long + nose)], .96)
        if y == long - nose: [r.__setitem__((x, y), pal[0]) for x in range(W)]
    im = stack(roof, wall); edge(im); g = s[222, 80]; return ends(im, 0, 160, [tint(g, .85), g, g, tint(g, 1.15)], STONE, (10, 58), 94)

def planted_den():      # 5 x 8
    src = load("thatch-s"); W, H = 88, 8 * 16 + 24; im = Image.new("RGBA", (W, H)); p = im.load(); WALL = 28
    con = src.crop((42, 26, 84, 54)); im.paste(con, (4, H - WALL)); im.paste(flip(con), (42, H - WALL)); im.paste((0, 0, 0, 0), (84, H - WALL, W, H))
    G = [(47, 79, 17, 255), (72, 104, 22, 255), (96, 132, 28, 255), (122, 152, 32, 255), (150, 172, 44, 255)]
    base = H - WALL + 5
    for x in range(W):      # lit from the left, in ragged bands like the front's
        u = (x - W / 2 + .5) / (W / 2); far = 4 + 30 * (1 - (1 - min(1, abs(u)) ** 2.6) ** .5); rag = base + int(noise(x // 2, 1) * 5)
        for y in range(int(far), rag):
            w = u + (noise(y // 2, 11) - .5) * .13 + (noise(y // 7, 12) - .5) * .12; v = (y - far) / (rag - far); down = max(0, v - .74 + (noise(x // 2, 13) - .5) * .1) * 1.6
            tone = 3.9 - max(0, w + .55) * 1.75 - down * 5 - (.9 if w < -.86 else 0)
            tuft = noise(x // 4, y // 5, 21) > .86 and (x % 4, y % 5) in ((0, 1), (1, 2), (1, 3), (2, 2), (3, 1))      # blades
            k = max(0, min(4, int(tone) + (1 if tuft else 0))); p[x, y] = G[k if rag - y >= 4 else 0]
    edge(im); f = src.load()[88, 40]; return ends(im, 0, 80, [tint(f, .85), f], STONE, (6, 29), 34)

def cave_ramp(name, stone, span, seed=3):      # the caves' ends are the user's own pictures (shrink_art.py, --colours 24 --rare 3: Rock Den 304 high, Snow Cave 368): only the ramp is made here
    im = load(f"{name}-side"); W = im.width + 28; out = Image.new("RGBA", (W, im.height)); p = out.load(); x0 = 14 + im.width - 6; foot = im.height - 1; tall = span[1] - span[0]
    for y in range(foot - span[1], foot - span[0] + 1):      # a flat slab of the same rock, rounded and cracked
        t = (y - foot + span[1]) / tall; wide = 6 + int(11 * min(1, 5 * min(t + .06, 1.06 - t)) + noise(y // 4, seed) * 3)
        for k in range(wide): c = .5 * noise(k // 4, y // 6, seed) + k / 26; p[x0 + k, y] = stone[1] if abs((y - foot + span[1]) - tall * .55 - (k - 8) * .4) < .7 else stone[2] if c < .42 else stone[3] if c < .78 else stone[4]
    edge(out); return out


ALL = {"timber-m": stable, "timber-l": great_barn, "timber-s": night_box, "rock-s": stone_hut, "thatch-m": night_house, "thatch-l": elephant_house, "thatch-s": planted_den}
if __name__ == "__main__":
    for name, make in ALL.items():
        for im, part in zip(make(), ("", "-ramp")): im.save(f"{B}{name}-side{part}.png")
    cave_ramp("rock-m", ((0, 0, 0, 255), (84, 68, 66, 255), (112, 94, 90, 255), (134, 113, 106, 255), (157, 133, 122, 255)), (8, 45)).save(f"{B}rock-m-side-ramp.png")
    cave_ramp("rock-l", ((0, 0, 0, 255), (62, 80, 104, 255), (84, 104, 132, 255), (104, 126, 152, 255), (190, 218, 236, 255)), (10, 58), 5).save(f"{B}rock-l-side-ramp.png")
