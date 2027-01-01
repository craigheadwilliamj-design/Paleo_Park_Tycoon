"""Guests and staff, drawn by rule: art/people/guests.png and art/people/staff.png.

A sheet has one row a person and 27 columns of 24 x 36 px: side (facing east; the game mirrors it for west), front and
back, each a standing frame and then 8 walking frames. guests.png holds 40 adults, 10 big kids and 10 little ones. Feet stand on row 34, the middle of the cell. In the side view a
foot on the ground moves back 10 px in half a cycle, so a cycle covers 20 px (1.25 tiles). Every person is the same body
put together from parts (legs, arms, head, hair or hat, bag, what they carry), so a change here changes everybody.
staff.png rows: ten faces for each of keeper, keeper with a feed pail, keeper with both arms out pushing a cart, mechanic, guard, aquarist, aquarist with a feed pail, aquarist pushing a cart, janitor with a broom, janitor with both arms out for what's in their hands (view/mess.js) (display.js staffRow).
divers.png: the aquarists off the ground, 44 x 36 cells, a row each and then each with a pail. 32 columns: swimming side on, towards us and away (8 each),
at work (4), up a ladder (4), up one behind a wall, facing us (4), and the jump in, a big step and then falling, side on, towards us and away (2 each).

  python3 tools/sprites/people.py
"""
import math, os, random
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "art", "people")
W, H, TOP, STRIDE = 24, 36, 7, 5
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
dk = lambda c, f: tuple(int(v * f) for v in c)


def palette(skin, hair, top, leg, shoe="#3a2f2a", hat="#c9a86a", bag="#a8583a"):
    p = {}
    for k, c, f in (("s", skin, .8), ("h", hair, .72), ("t", top, .76), ("p", leg, .76), ("b", shoe, .7), ("k", hat, .76), ("g", bag, .74)):
        p[k] = hx(c); p[k.upper()] = dk(hx(c), f)
    p.update(o=hx("#1c1512"), e=hx("#1c1512"), w=hx("#f4efe2"), m=hx("#8b9298"), M=hx("#5c646b"), r=hx("#b0584a"), R=hx("#7c3a30"), y=hx("#e8c24a"), Y=hx("#b8862c"), c=hx("#a9e4ee"), C=hx("#5fa9bd"), n=hx("#d8a860"))
    return p


# Heads (rows 0 to 8) and bodies (from row 9), 14 wide; the front ones are left halves, mirrored.
both = lambda rows: [r + r[::-1] for r in rows]
HEAD_F = both(["....ooo", "...ohhh", "..ohhhh", "..ohhhh", "..ohsss", "..osses", "..ossss", "...osss", "...ooss"])
HEAD_B = HEAD_F[:4] + ["..ohhhhhhhho.."] * 3 + ["...ohhhhhho...", "...oossssoo..."]
HEAD_S = [".....oooo.....", "....ohhhho....", "...ohhhhhho...", "...ohhhhhho...", "...ohhhssso...", "...ohhsseso...", "...ohhsssso...", "....ohssso....", ".....osso....."]
BODY_F = both(["..otttt", "..otttt"] + ["...ottt"] * 6)
BODY_S = ["....ottto....."] + ["...ottttto...."] * 7
LONG_F = ["..oh......ho.."] * 3 + ["..ohh....hho..", "..ohho..ohho..", ".oohho..ohhoo."]
LONG_B = ["..ohhhhhhhho.."] * 4 + ["..ohhhhhhhho..", "..oohhhhhhoo..", "...oooooooo..."]
LONG_S = ["...ohh........", "..ohhhho......", "..ohhhho......", "..ohhho.......", "...ooo........"]
CURLY_F = ["...oooooooo...", "..ohhhhhhhho..", ".ohhhhhhhhhho.", ".ohhhhhhhhhho.", ".ohhhhhhhhhho.", ".ohho....ohho.", ".oho......oho.", "..oo......oo.."]
CURLY_B = CURLY_F[:4] + [".ohhhhhhhhhho."] * 3 + ["..ohhhhhhhho..", "...oooooooo..."]
CURLY_S = ["....oooooo....", "...ohhhhhho...", "..ohhhhhhhho..", "..ohhhhhhhho..", "..ohhhhhhh....", "..ohhhhh......", "..ohhhho......", "...oooo......."]
HAT = ["....oooooo....", "...okkkkkko...", "...okkkkkko...", "...okKKKKko...", ".ookkkkkkkkoo.", "okkkkkkkkkkkko", ".oooooooooooo."]
CAP_F = ["....oooooo....", "...okkkkkko...", "..okkkkkkkko..", "..okKKKKKKko..", "..oooooooooo.."]
CAP_B = CAP_F[:3] + ["..okkkkkkkko..", "..oooooooooo.."]
CAP_S = ["....oooooo....", "...okkkkkko...", "...okkkkkkko..", "...okKKKKKKoo.", "...ooooookkko.", ".........ooo.."]
BAG_S = ["ooo..", "oggoo", "oggggo", "ogGGgo", "oggggo", "ogGGgo", "oggggo", ".oooo"]
BAG_F = ["...g......g..."] * 4
BAG_B = ["...oooooooo...", "...oggggggo...", "...oggggggo...", "...ogGGGGgo...", "...oggggggo...", "...oggggggo...", "...oooooooo..."]
PAIL = ["...o...", "..o.o..", ".o...o.", "ooooooo", "oryrRro", "ommmmMo", "ommmmMo", ".omMMo.", ".ooooo."]
BROOM = ["...o...", "..ono.."] + ["..ono.."] * 18 + [".orrRo.", ".oyyYo.", ".oyYyo.", "oyyYyYo", "oyYyYyo", ".ooooo."]      # stood on its bristles
BOX = ["..ooo..", "ooo.ooo", "orrrrRo", "orrrrRo", "oRRRRRo", "ooooooo"]


# Scuba gear, on from the shed to the tank and back: mask, mouthpiece, tank and fins. The mask, the suit's stripe and the fins are in the diver's own color (k).
MASK_F = ["..okkkkkkkko..", "..okcccccCko..", "..okceccecko..", "...okkkkkko...", ".....ommo.....", "......oo......"]
MASK_B = ["..okkkkkkkko.."]
MASK_S = ["......okkko...", "...kkkkccCko..", "......kceCko..", "......okkkoo..", ".......soMmo..", ".........oo..."]
TANK_S = [".oo..", ".mMo.", "oyyYo", "oywYo", "oyyYo", "oyyYo", "ommMo", "oyyYo", "oyyYo", ".ooo."]
TANK_B = [".....ommo.....", "....oyyyYo....", "....oywyYo....", "....oywyYo....", "....oyyyYo....", "....ommmMo....", "....oyyyYo....", "....oyyyYo....", ".....oooo....."]
STRAPS = ["...M......M...", "...M......M...", "...M.kkKK.M...", "...MMMyYMMM..."]


def shade(rows):      # the right end of each run of cloth, skin or hair is in shade
    out = []
    for r in rows:
        r = list(r); i = 0
        while i < len(r):
            j = i
            while j < len(r) and r[j] == r[i]: j += 1
            if r[i] in "tpkhsbg":
                n = j - i
                for x in range(j - (1 if 3 <= n <= 5 else n // 4 if n > 5 else 0), j): r[x] = r[x].upper()
            i = j
        out.append("".join(r))
    return out


class Cell:
    def __init__(self, pal): self.im = Image.new("RGBA", (W, H)); self.p = self.im.load(); self.pal = pal
    def put(self, x, y, ch):
        if 0 <= x < W and 0 <= y < H: self.p[x, y] = self.pal[ch] + (255,)
    def rows(self, rows, x0, y0):
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch != ".": self.put(x0 + x, y0 + y, ch)
    def part(self, px):      # a limb: its pixels with an outline round them
        for (x, y) in px:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + a, y + b) not in px: self.put(x + a, y + b, "o")
        for (x, y), ch in px.items(): self.put(x, y, ch)


def side_leg(phase, far, bob, still=False, stride=STRIDE, fins=False):
    """One leg seen from the side, as pixels: hip at row 24, foot on row 34 while it carries the weight."""
    hip = (11, TOP + 17 + bob)
    if still: fx, lift, knee = 0, 0, 0
    elif phase < .5: fx, lift, knee = stride - 4 * stride * phase, 0, .4
    else:
        t = (phase - .5) * 2; fx, lift, knee = -stride + 2 * stride * t, 2.6 * math.sin(math.pi * min(1, t * 1.15)), 2.4 * math.sin(math.pi * t)
    foot = TOP + 26 - round(lift); px = {}; n = foot - hip[1]
    for k in range(n):
        t = k / max(1, n - 1); x = round(hip[0] + fx * t + knee * math.sin(math.pi * t))
        for i in range(3): px[x - 1 + i, hip[1] + k] = "P" if far or i == 2 else "p"
    x = round(hip[0] + fx)
    if fins:      # flat on the ground, or hanging from a lifted foot
        for i in range(8):
            drop = round(max(0, i - 2) * min(1, lift / 3) * .6)
            for j in range(2 if i < 7 else 1): px[x - 1 + i, min(TOP + 27, foot + j + drop)] = "K" if far or j else "k"
        return px
    for i in range(4):
        px[x - 1 + i, foot] = "B" if far else "b"
        if i < 3 or lift < 1: px[x - 1 + i, foot + 1] = "B"
    if lift < 1: px = {k: v for k, v in px.items() if k[1] <= TOP + 27}
    return px


def side_arm(swing, far, bob):
    px = {}; y0 = TOP + 10 + bob
    for k in range(7):
        x = round(10.6 + swing * (k / 6) ** 1.2)
        for i in range(2): px[x + i, y0 + k] = ("S" if far else "s") if k > 4 else "T"
    return px


def push_arm(far, bob):      # held out level to a cart's handle, 14 px off the ground
    return {(11 + k, TOP + 11 + bob + min(2 - bob, (k + 1) // 3) + i - (1 if far else 0)): ("S" if far else "s") if k > 5 else "T" if i or far else "t" for k in range(8) for i in range(2)}


# One arm bent up, the fist beside the shoulder at rows 17 and 18 (carry.js FIST): for umbrellas, balloons and plushies.
HOLD_S = {(10, 18): "T", (11, 18): "T", (10, 19): "T", (11, 19): "T", (12, 20): "T", (11, 20): "T", (13, 20): "s", (12, 21): "T", (13, 21): "s", (14, 20): "s", (14, 19): "s", (15, 19): "s", (15, 18): "s", (16, 18): "s", (15, 17): "s", (16, 17): "s"}
HOLD_F = {(16, 17): "T", (16, 18): "T", (16, 19): "T", (16, 20): "T", (17, 20): "s", (17, 19): "s", (18, 19): "s", (18, 18): "s", (17, 18): "s", (17, 17): "s", (18, 17): "s"}


BROOM_ARM = {(11, 18): "T", (11, 19): "T", (12, 19): "T", (12, 20): "T", (13, 20): "T", (13, 21): "T", (14, 20): "s", (14, 21): "s", (15, 20): "s", (15, 21): "s", (16, 20): "s", (16, 21): "s"}      # a hand round the broom


# Poses for standing still (guests-pose.png: side, front, back of each): the arms, drawn after the head. In the front and back views the
# right half is given; both: the left arm does the same, else it hangs.
ARM = lambda pts: {(x, y): ch for x, y, ch in pts}
UPPER = [(16, 17, "T"), (16, 18, "T")]
POSES = {
    "point": dict(side=[(10, 17, "T"), (11, 17, "T"), (12, 17, "T"), (13, 17, "T"), (14, 17, "T"), (12, 16, "t"), (13, 16, "t"), (14, 16, "t"), (15, 16, "s"), (16, 16, "s"), (17, 15, "s"), (18, 15, "s"), (15, 17, "s"), (16, 15, "s")],
                  front=UPPER + [(17, 17, "T"), (18, 17, "T"), (17, 16, "t"), (18, 16, "t"), (19, 16, "s"), (20, 16, "s"), (20, 15, "s"), (21, 15, "s"), (19, 17, "s")]),
    "photo": dict(side=[(11, 17, "T"), (12, 17, "T"), (12, 16, "T"), (13, 16, "T"), (13, 15, "T"), (14, 15, "s"), (14, 14, "s"), (15, 14, "s")],
                  front=UPPER + [(17, 16, "T"), (17, 15, "T"), (17, 14, "s"), (16, 14, "s"), (16, 13, "s")], both=True),
    "cheer": dict(side=[(11, 17, "T"), (12, 17, "T"), (13, 17, "T"), (13, 16, "T"), (14, 16, "T"), (14, 15, "T"), (15, 15, "T"), (15, 14, "T"), (16, 13, "s"), (16, 12, "s"), (17, 12, "s"), (17, 11, "s"), (17, 10, "s"), (16, 14, "s")],
                  front=[(16, 17, "T"), (17, 17, "T"), (17, 16, "T"), (18, 15, "T"), (18, 14, "T"), (18, 16, "T"), (19, 13, "s"), (19, 12, "s"), (18, 13, "s"), (19, 11, "s"), (18, 12, "s")], both=True),
    "cry": dict(side=[(11, 17, "T"), (12, 17, "T"), (12, 16, "T"), (13, 15, "s"), (13, 14, "s"), (13, 13, "s"), (14, 13, "s"), (14, 14, "s"), (13, 12, "s"), (14, 12, "s")],
                front=UPPER + [(16, 16, "T"), (16, 15, "T"), (15, 14, "s"), (15, 13, "s"), (14, 13, "s"), (15, 12, "s"), (14, 12, "s")], both=True),
}
CAMERA = ["..ooo..", "ooommoo", "ommoomo", "omomwoo", "ommoomo", "ooooooo"]


def posed(view, look, name):
    k = POSES[name]; c = Cell(look["pal"]); body = person(view, 0, {**look, "extra": look["extra"] + ["armless"]}); c.im = body; c.p = body.load()
    if view == "side": c.part(ARM(k["side"]))
    else:
        right = ARM(k["front"]); left = {(23 - x, y): ch for (x, y), ch in right.items()}
        hang = {(7, TOP + 10 + i): "s" if i >= 5 else "t" for i in range(7)}
        if view == "back" and name in ("photo", "cry"):      # hands out of sight in front of the face: just the elbows
            right = {q: "T" for q in right if q[1] >= 15}; left = {q: "T" for q in left if q[1] >= 15}
        c.part(right); c.part(left if k.get("both") else hang)
    if name == "photo" and view != "back": c.rows(CAMERA if view == "front" else ["oooo.", "ommmo", "ommmw", "ommmo", "oooo."], 8 if view == "front" else 15, 10)
    return c.im


SIT = 3      # how far they sink onto a seat; from the side, the legs out over its edge
SIT_S = {**{(x, y): "p" if y < 28 else "P" for x in range(10, 17) for y in (26, 27, 28)}, **{(x, y): "p" if x < 16 else "P" for x in (15, 16) for y in range(29, 33)}, (15, 33): "b", (16, 33): "b", (15, 34): "B", (16, 34): "B", (17, 34): "B"}


def person(view, frame, look):      # frame: 0 standing, 1 to 8 walking
    pal, extra = look["pal"], look["extra"]; c = Cell(pal); X = 5
    walking = frame > 0; ph = (frame - 1) / 8
    s = lambda rows: shade(rows)
    if view == "side":
        bob = -1 if walking and (frame - 1) % 4 in (1, 2) else SIT if "sit" in extra else 0
        swing = -3.4 * math.cos(2 * math.pi * ph) * look.get("stride", STRIDE) / STRIDE if walking else 0; st = look.get("stride", STRIDE)
        push = "push" in extra
        if push: c.part(push_arm(True, bob))
        elif walking: c.part(side_arm(-swing, True, bob))
        if "bag" in extra: c.rows(s(BAG_S), X - 2, TOP + 10 + bob)
        if "sit" in extra: c.part(SIT_S)
        else: c.part(side_leg((ph + .5) % 1, True, bob, not walking, st, "dive" in extra)); c.part(side_leg(ph, False, bob, not walking, st, "dive" in extra))
        if "dive" in extra: c.rows(TANK_S, X - 1, TOP + 8 + bob)
        c.rows(s(BODY_S), X, TOP + 9 + bob); c.rows(s(HEAD_S), X, TOP + bob)
        for name, rows, y in (("long", LONG_S, 7), ("curly", CURLY_S, 0), ("cap", CAP_S, 0), ("hat", HAT, -2)):
            if name in extra: c.rows(s(rows), X, TOP + y + bob)
        if "dive" in extra: c.rows(MASK_S, X, TOP + 3 + bob); c.rows(["k"] * 6, X + 8, TOP + 11 + bob)
        if push: c.part(push_arm(False, bob)); return c.im
        if "armless" in extra: return c.im
        if "hold" in extra: c.part({(x, y + bob): ch for (x, y), ch in HOLD_S.items()}); return c.im
        if "broom" in extra: c.rows(BROOM, 13, TOP + 3 + bob); c.part({(x, y + bob): ch for (x, y), ch in BROOM_ARM.items()}); return c.im
        arm = side_arm(swing, False, bob); hand = max(arm, key=lambda q: (q[1], q[0]))
        body = {(x, y) for y in range(TOP + 10 + bob, TOP + 17 + bob) for x in range(X + 4, X + 9)}
        for (x, y) in arm:      # outlined only where it leaves the body, a dark edge along its front inside it
            for a, b in ((1, 0), (-1, 0), (0, 1)):
                q = (x + a, y + b)
                if q not in arm and (q not in body or a == 1 and y > TOP + 11 + bob): c.put(*q, "o")
        for q, ch in arm.items(): c.put(*q, ch)
        for name, art in (("pail", PAIL), ("box", BOX)):
            if name in extra: c.rows(art, hand[0] - 4, hand[1])
        if "badge" in extra: c.put(X + 8, TOP + 11 + bob, "y")
        return c.im
    # Front and back: the feet lift in turn, the arms swing the other way.
    l = [0, 1, 2, 1, 0, 0, 0, 0][frame - 1] if walking else 0; r = [0, 0, 0, 0, 0, 1, 2, 1][frame - 1] if walking else 0
    bob = -1 if walking and max(l, r) == 2 else SIT if "sit" in extra else 0
    for x0, lift in ((9, l), (13, r)):
        px = {}; foot = TOP + 26 - lift
        for y in range(TOP + 17 + bob, foot):
            for i in range(2): px[x0 + i, y] = "P" if (x0 > 10 and i) or lift == 2 and y > foot - 4 else "p"
        for i in range(2): px[x0 + i, foot] = "b"; px[x0 + i, foot + 1] = "B"
        px[x0 - 1 if x0 < 10 else x0 + 2, foot + 1] = "B"
        if "dive" in extra:
            out = -1 if x0 < 10 else 1
            for j, wide in enumerate((2, 3, 4) if view == "front" else (2, 3)):
                for i in range(wide): px[(x0 + 1 - i if out < 0 else x0 + i), foot - 1 + j + (view == "back")] = "K" if i == wide - 1 or j == 2 else "k"
        c.part({k: v for k, v in px.items()})
    if "sit" in extra and view == "front": c.rows(["..oppppPpppPo.", "..oppPooppPPo."], X, TOP + 18 + bob)      # knees towards us
    c.rows(["...oppPppPpo..."[:14]], X, TOP + 17 + bob)
    c.rows(["...opppppPPo.."[:14]], X, TOP + 17 + bob)
    for x, d in ((X + 2, r - l), (X + 11, l - r)):      # arms, 1 px and an outline
        if "armless" in extra: continue
        if "hold" in extra and (x > 12) == (view == "front"): continue
        d = -1 if "push" in extra else max(-1, min(1, d)); n = 7 - (d < 0) + (d > 0)
        c.part({(x, TOP + 10 + bob + k): "s" if k >= n - 2 else "t" if x < 12 else "T" for k in range(n)})
    c.rows(s(BODY_F), X, TOP + 9 + bob)
    back = view == "back"
    if "hold" in extra: c.part({(x if not back else 23 - x, y + bob): ch for (x, y), ch in HOLD_F.items()})
    if "badge" in extra and not back: c.rows(["yy", "yY"], X + 8, TOP + 11 + bob)
    if "dive" in extra: c.rows(TANK_B if back else STRAPS, X, TOP + 9 + bob)
    if "bag" in extra: c.rows(s(BAG_B if back else BAG_F), X, TOP + 9 + bob)
    c.rows(s(HEAD_B if back else HEAD_F), X, TOP + bob)
    for name, f, b, y in (("long", LONG_F, LONG_B, 4), ("curly", CURLY_F, CURLY_B, 0), ("cap", CAP_F, CAP_B, 0), ("hat", HAT, HAT, -2)):
        if name in extra: c.rows(s(b if back else f), X, TOP + y + bob)
    if "dive" in extra: c.rows(MASK_B if back else MASK_F, X, TOP + (5 if back else 3) + bob)
    if "broom" in extra:      # in the hand on our right from the front, on our left from behind
        x = 0 if back else 17; c.rows(BROOM, x, TOP + 3 + bob); c.part({(x + 2 + i, TOP + 14 + bob + k): "s" for i in (0, 1) for k in (0, 1)})
    for name, art in (("pail", PAIL), ("box", BOX)):
        if name in extra: c.rows(art, X - 2 if back else X + 9, TOP + 16 + bob + max(-1, min(1, l - r if not back else r - l)))
    return c.im


SKIN = ["#f0c39a", "#e8b088", "#c98d5e", "#a8714a", "#8a5a3a", "#6b4430"]
HAIR = ["#241a18", "#2f211c", "#4a3226", "#6b4226", "#8c4a2a", "#c8893c", "#e0b85a", "#9a948c"]
TOPS = ["#c0504d", "#4f81bd", "#7fa650", "#8064a2", "#e07a3c", "#e0a83c", "#4bacc6", "#d0607c", "#e4dcc8", "#3f7a72"]
LEGS = ["#4a6078", "#3f5a6e", "#5a4a78", "#b09468", "#56616b", "#8a7456", "#6e4a3c"]
HATS = ["#c8443c", "#3c6ea8", "#d8d4c8", "#c9a86a", "#4a7a4a"]
BAGS = ["#a8583a", "#4a6a8a", "#c49a3a", "#6a7a4a"]


far = lambda a, b: sum(abs(x - y) for x, y in zip(hx(a), hx(b)))      # how different two colors are


def guests(n=40):
    R = random.Random(12); out = []
    for i in range(n):
        skin = SKIN[i % 6]; hair = R.choice([h for h in (HAIR[:4] + HAIR[7:] if i % 6 > 1 else HAIR) if far(h, skin) > 110])
        extra = [("short", "long", "curly", "short", "long")[i % 5]]
        r = R.random()
        if r < .24: extra.append("cap")
        elif r < .34: extra.append("hat")
        if "cap" in extra or "hat" in extra: extra = [e for e in extra if e != "curly"]
        if R.random() < .3: extra.append("bag")
        top = TOPS[(i * 3 + i // 10) % 10]
        out.append(dict(pal=palette(skin, hair, top, R.choice(LEGS), R.choice(("#3a2f2a", "#5a4030", "#54585e")), R.choice([h for h in HATS if far(h, top) > 130]), R.choice([b for b in BAGS if far(b, top) > 130])), extra=extra))
    return out


# Ten faces a job, the same uniform on all: (skin, hair, hair and headgear, headgear color). The first of each is the original.
CREW = {
    "keeper": [(2, 2, "hat", 0), (4, 0, "curly", 0), (3, 2, "long", 0), (0, 7, "hat", 1), (1, 4, "curly", 0), (5, 0, "long hat", 2), (2, 1, "long hat", 0), (1, 5, "short", 0), (3, 0, "short", 0), (0, 4, "long hat", 1)],
    "mechanic": [(0, 3, "cap", 0), (5, 0, "cap", 1), (0, 5, "long cap", 1), (3, 0, "short", 0), (2, 1, "long cap", 0), (1, 7, "short", 0), (4, 0, "curly", 0), (1, 4, "cap", 2), (3, 2, "long", 0), (5, 0, "long cap", 2)],
    "aquarist": [(1, 2, "short", 0), (4, 0, "curly", 1), (0, 6, "long", 2), (3, 1, "short", 3), (5, 0, "short", 0), (2, 2, "long", 1), (0, 4, "short", 2), (4, 1, "long", 3), (1, 3, "curly", 2), (3, 7, "short", 1)],
    "janitor": [(3, 7, "cap", 0), (0, 4, "long cap", 1), (5, 0, "short", 0), (2, 2, "curly", 0), (1, 5, "cap", 1), (4, 0, "long cap", 0), (0, 7, "short", 0), (3, 0, "cap", 2), (1, 3, "long", 0), (2, 1, "long cap", 2)],
    "guard": [(4, 0, "cap", 0), (1, 6, "long cap", 0), (5, 0, "curly", 0), (2, 3, "cap", 0), (0, 4, "short", 0), (3, 1, "long cap", 0), (0, 7, "cap", 0), (2, 0, "curly", 0), (4, 0, "long", 0), (1, 5, "short", 0)],
}
UNIFORM = {"keeper": ("#5a8a48", "#b89c6a", "#5a4030", ("#c8ae72", "#8a6242", "#d8d4c8")), "mechanic": ("#d98a34", "#41597c", "#3a2f2a", ("#e0b83c", "#c8443c", "#3c6ea8")),
           "aquarist": ("#3d5170", "#3d5170", "#3d5170", ("#f08a2c", "#e8504a", "#35c0a8", "#e6c832")),
           "janitor": ("#7a5a92", "#5e4674", "#2f2a33", ("#4d3a62", "#e0b83c", "#d8d4c8")),
           "guard": ("#8fa6c4", "#39415a", "#26221f", ("#39415a",))}


def crew(job, *carry):
    top, leg, shoe, hats = UNIFORM[job]
    return [dict(pal=palette(SKIN[s], HAIR[h], top, leg, shoe, hats[c]), extra=wear.split() + list(carry)) for s, h, wear, c in CREW[job]]


STAFF = crew("keeper") + crew("keeper", "pail") + crew("keeper", "push") + crew("mechanic", "box") + crew("guard", "badge") + crew("aquarist", "dive") + crew("aquarist", "dive", "pail") + crew("aquarist", "dive", "push") + crew("janitor", "broom") + crew("janitor", "push")


DW = 44      # a diver's cell; the middle of it is where they are
def line(px, x0, y0, x1, y1, thick, ch, low):      # a limb from one point to another, thick px across, its underside in shade
    n = max(1, round(max(abs(x1 - x0), abs(y1 - y0))))
    for k in range(n + 1):
        x, y = x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n
        for i in range(thick):
            q = (int(x + .5), int(y + .5) + i) if abs(x1 - x0) >= abs(y1 - y0) else (int(x + .5) + i, int(y + .5))
            px[q] = low if i == thick - 1 else ch


class Wide(Cell):
    def __init__(self, pal): self.im = Image.new("RGBA", (DW, H)); self.p = self.im.load(); self.pal = pal
    def put(self, x, y, ch):
        if 0 <= x < DW and 0 <= y < H: self.p[x, y] = self.pal[ch] + (255,)


def diver(kind, f, look):
    pal, extra = look["pal"], look["extra"]; c = Wide(pal); pail = "pail" in extra; ph = 2 * math.pi * f / (8 if kind < 3 else 4); s = shade      # kind: as in the columns, 0 to 8
    styles = {"s": (LONG_S, CURLY_S, 7), "f": (LONG_F, CURLY_F, 4), "b": (LONG_B, CURLY_B, 4)}
    def hair(key, x, y):
        long, curly, down = styles[key]
        if "long" in extra: c.rows(s(long), x, y + down)
        if "curly" in extra: c.rows(s(curly), x, y)
    if kind == 0:      # flat out, facing east, the legs beating from the hip and the fins a beat behind them
        for far in (True, False):
            a = ph + (math.pi if far else 0); hip = (17, 17); knee = (11.5, 17 + 1.4 * math.sin(a)); foot = (6.5, 17 + 3 * math.sin(a - .6)); tip = (0.6, 17.5 + 4.6 * math.sin(a - 1.4))
            leg = {}; line(leg, *hip, *knee, 3, "P" if far else "p", "P"); line(leg, *knee, *foot, 2, "P" if far else "p", "P"); fin = {}; line(fin, *foot, *tip, 2, "K" if far else "k", "K"); c.part(fin); c.part(leg)
        c.part({(x, y): "T" if y > 18 else "t" for x in range(16, 29) for y in range(15 if x > 18 else 16, 20)})
        c.rows(["k" * 9], 18, 18)
        c.rows([".oooooooooo..", "oyyyyyymyyoo.", "oywwwyymyymMo", "oYYYYYYMYYoo.", ".oooooooooo.."], 14, 10)
        if "long" in extra: c.rows(s(["...oooo....", ".oohhhhh...", "ohhhhhh....", ".ooooo....."]), 20, 11)      # streaming behind
        c.rows(s(HEAD_S), 24, 7)
        if "curly" in extra: hair("s", 24, 7)
        c.rows(MASK_S, 24, 10)
        d = math.sin(ph) * .8; arm = {}
        if pail: line(arm, 26, 17, 30, 20 + d, 2, "T", "T"); arm[(31, round(20 + d))] = "s"; arm[(31, round(21 + d))] = "s"; c.part(arm); c.rows(PAIL, 28, round(21 + d))
        else: line(arm, 25, 17, 20, 20 + d, 2, "T", "T"); arm[(18, round(20 + d))] = "s"; arm[(19, round(20 + d))] = "s"; arm[(18, round(21 + d))] = "S"; c.part(arm)
        return c.im
    X = 15; up = 4
    if kind == 6:      # one big step off the platform, a hand on the mask
        near, far = (((26, up + 19), (29, up + 24), (36, up + 23)), ((15, up + 21), (11, up + 25), (7, up + 30))) if f == 0 else (((22, up + 21), (22, up + 26), (27, up + 30)), ((18, up + 21), (17, up + 26), (13, up + 31)))
        for (knee, foot, tip), dark in ((far, True), (near, False)):
            leg = {}; fin = {}; line(leg, 20, up + 17, *knee, 3, "P" if dark else "p", "P"); line(leg, *knee, *foot, 2, "P" if dark else "p", "P"); line(fin, *foot, *tip, 2, "K" if dark else "k", "K"); c.part(fin); c.part(leg)
        c.rows(TANK_S, X - 1, up + 8); c.rows(s(BODY_S), X, up + 9); c.rows(s(HEAD_S), X, up); hair("s", X, up); c.rows(MASK_S, X, up + 3); c.rows(["k"] * 6, X + 8, up + 11)
        arm = {}; line(arm, 21, up + 12, 26, up + 10, 2, "T", "T"); arm[(26, up + 8)] = "s"; arm[(26, up + 9)] = "s"; arm[(25, up + 8)] = "s"; c.part(arm)
        if pail: c.rows(PAIL, 9 if f == 0 else 11, up + 13 - 3 * f)
        return c.im
    if kind == 3:      # upright at a job, facing east, one hand out to it
        for far in (True, False):
            a = ph + (math.pi if far else 0); leg = {}; fin = {}; k = 1.5 * math.sin(a); line(leg, 20, up + 17, 18.5 + k * .5, up + 21, 3, "P" if far else "p", "P"); line(leg, 18.5 + k * .5, up + 21, 16.5 + k, up + 25, 2, "P" if far else "p", "P")
            line(fin, 16.5 + k, up + 26, 13.5 + k * 1.6, up + 31, 2, "K" if far else "k", "K"); c.part(fin); c.part(leg)
        c.rows(TANK_S, X - 1, up + 8); c.rows(s(BODY_S), X, up + 9); c.rows(s(HEAD_S), X, up); hair("s", X, up); c.rows(MASK_S, X, up + 3); c.rows(["k"] * 6, X + 8, up + 11)
        r = [0, 1, 2, 1][f]; arm = {}; line(arm, 21, up + 11, 26 + r, up + 13 - r // 2, 2, "T", "T"); arm[(27 + r, up + 13 - r // 2)] = "s"; arm[(28 + r, up + 13 - r // 2)] = "s"; arm[(27 + r, up + 14 - r // 2)] = "s"; c.part(arm)
        if pail: c.rows(PAIL, 14, up + 16)
        return c.im
    back = kind not in (1, 5, 7); climb = kind in (4, 5); jump = kind > 6; k = 0 if jump else math.sin(ph)
    for sgn, x0 in ((1, 19), (-1, 23)):
        out = -1 if x0 < 21 else 1; a = sgn * k; leg = {}; fin = {}; n = round((5 if kind == 1 else 7) + 1.6 * a) if not climb else 8 - (3 if a > .1 else 0)
        wide = out * (3 if f == 0 else 0) if jump else 0      # legs apart as they step off
        for y in range(up + 17, up + 17 + n):
            for i in range(2): leg[x0 + i + round(wide * (y - up - 17) / n), y] = "P" if i else "p"
        for j in range(6 if kind == 2 else 4 if kind == 1 or jump else 3):
            for i in range(2 + (j > 0) + (j > 2)): fin[(x0 + 1 - i if out < 0 else x0 + i) + wide, up + 17 + n + j] = "K" if j % 2 and i else "k"
        c.part(fin); c.part(leg)
    c.rows(["...opppppPPo.."] * 2, X, up + 17)
    for sgn, x0 in ((1, X + 2), (-1, X + 11)):
        if climb: break      # up on the ladder: drawn last, over the head
        arm = {}; out = -1 if x0 < 21 else 1; a = sgn * k
        hand = (x0 + out * 5, up + 8 - 2 * f) if jump else (x0 + out * 2, up + 16 + round(a))
        line(arm, x0, up + 10, hand[0], hand[1] + (0 if jump else -1), 1, "T", "T"); arm[hand] = "s"; c.part(arm)
    c.rows(s(BODY_F), X, up + 9); c.rows(TANK_B if back else STRAPS, X, up + 9)
    c.rows(s(HEAD_B if back else HEAD_F), X, up); hair("b" if back else "f", X, up); c.rows(MASK_B if back else MASK_F, X, up + (5 if back else 3))
    if climb:
        for sgn, x0 in ((1, X + 1), (-1, X + 12)):
            h = 7 if sgn * k > .1 else 3; c.part({(x0, y): "s" if y < up + 12 - h else "T" for y in range(up + 10 - h, up + 12)})
    if pail: c.rows(PAIL, X - 3 if back else X + 10, up + 16)
    return c.im


def divers():
    looks = crew("aquarist", "dive") + crew("aquarist", "dive", "pail"); a = Image.new("RGBA", (DW * 42, H * len(looks)))
    for y, k in enumerate(looks):
        for x, (kind, f) in enumerate([(v, f) for v in (0, 1, 2) for f in range(8)] + [(v, f) for v in (3, 4, 5) for f in range(4)] + [(v, f) for v in (6, 7, 8) for f in range(2)]): a.paste(diver(kind, f, k), (x * DW, y * H))
    return a


# Whoever minds a food cart: cream shirt, green apron and a green cap on most. Not staff: they come with the cart. vendors.png has a
# row each and two cells, side and front (nobody sees their back).
VENDORS = [(1, 3, "cap"), (4, 0, "curly"), (0, 6, "long"), (2, 0, "cap"), (5, 0, "long cap"), (3, 1, "short"), (0, 4, "long cap"), (1, 7, "cap"), (3, 2, "long"), (5, 0, "cap")]


def vendor(view, look):
    s, h, wear = look; pal = palette(SKIN[s], HAIR[h], "#efe4cc", "#41402f", hat="#3f6b3c"); pal.update(a=hx("#3f6b3c"), A=hx("#2f522f"))
    im = person(view, 0, dict(pal=pal, extra=wear.split())); c = Cell(pal); c.im = im; c.p = im.load()
    if view == "front": c.rows(["a....a", "a....a", "aaaaaA", "aaaaaA", "aaaaaA", "aaaaaA", "aaaaaA"], 9, TOP + 9)
    else: c.rows([".a.", ".aA", ".aA", ".aA", ".aA", ".aA"], 11, TOP + 10)
    return im


# Children are the same people with rows of the chest, arms and legs left out (rows of the cell, from the top), so
# the head stays its size. They take shorter steps: 3 px a side for the big ones, 2 for the little ones.
KID = {1: ([19, 20, 25, 27, 29], 3), 2: ([18, 19, 20, 22, 25, 26, 28, 29, 30], 2)}


def shrink(im, size):
    cut = KID[size][0]; out = Image.new("RGBA", (W, H)); rows = [y for y in range(H) if y not in cut]
    for k, y in enumerate(rows): out.paste(im.crop((0, y, W, y + 1)), (0, H - len(rows) + k))
    return out


def kids(n=10):      # n big ones, then n little ones
    R = random.Random(5); out = []
    for size in (1, 2):
        for i in range(n):
            skin = SKIN[(i * 5 + size) % 6]; hair = R.choice([h for h in (HAIR[:4] if (i * 5 + size) % 6 > 1 else HAIR[:7]) if far(h, skin) > 110])
            extra = [("short", "long", "curly", "short", "long")[(i + size) % 5]]
            if R.random() < .35: extra = [e for e in extra if e != "curly"] + ["cap"]
            if size == 1 and R.random() < .4: extra.append("bag")
            top = TOPS[(i * 7 + size * 3) % 10]
            out.append(dict(pal=palette(skin, hair, top, R.choice(LEGS), R.choice(("#c8443c", "#e4dcc8", "#3c6ea8")), R.choice([h for h in HATS if far(h, top) > 130]), R.choice([b for b in BAGS if far(b, top) > 130])), extra=extra, kid=size, stride=KID[size][1]))
    return out


# Digging (guests-dig.png), side view only: down on their knees with a little shovel, in the sand and then up with a load of it. Made
# from the standing body, already a child's: its legs start on row FOLD and are folded under it.
FOLD = {0: (24, 5), 1: (27, 3), 2: (29, 2)}      # and how far they sink


def digging(look, up):
    body = person("side", 0, {**look, "extra": look["extra"] + ["armless"]}); size = look.get("kid", 0); pal = look["pal"]
    if size: body = shrink(body, size)
    top, sink = FOLD[size]; c = Cell(pal); torso = body.crop((0, 0, W, top)); c.im.paste(torso, (1, sink)); c.p = c.im.load(); y0 = top + sink
    c.part({(x, y): "P" if y > y0 + (34 - y0) // 2 else "p" for y in range(y0, 34) for x in range(9 - (y - y0) // 2, 16)}); c.part({(x, y): "b" if y < 33 else "B" for x in (5, 6) for y in (32, 33)})
    sh = y0 - 5; hand = (17, sh + (1 if up else 4))
    n = hand[0] - 12
    c.part({(12 + k, round(sh + (hand[1] - sh) * k / n) + i): "s" if k > n - 2 else "T" for k in range(n + 1) for i in (0, 1)})
    for k in range(5): c.put(hand[0] - 1 + k, hand[1] + (k if not up else 1 - k // 2), "r")
    x, y = hand[0] + 4, hand[1] + (4 if not up else -1)
    c.rows([".oo.", "ommo", "omMo", ".oo."] if not up else ["yyy.", "ommo", ".oo."], x - 2, min(31, y - 1))
    return c.im


def sheet(looks):
    a = Image.new("RGBA", (W * 27, H * len(looks)))
    for y, k in enumerate(looks):
        for v, view in enumerate(("side", "front", "back")):
            for f in range(9): a.paste(shrink(person(view, f, k), k["kid"]) if "kid" in k else person(view, f, k), ((v * 9 + f) * W, y * H))
    return a


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    v = Image.new("RGBA", (W * 2, H * len(VENDORS)))
    for y, k in enumerate(VENDORS):
        for x, view in enumerate(("side", "front")): v.paste(vendor(view, k), (x * W, y * H))
    v.save(os.path.join(OUT, "vendors.png"))
    everyone = guests() + kids(); sheet(everyone).save(os.path.join(OUT, "guests.png"))
    sheet([{**k, "extra": k["extra"] + ["hold"]} for k in everyone]).save(os.path.join(OUT, "guests-hold.png"))
    a = Image.new("RGBA", (W * 6, H * len(everyone)))      # sitting: side, front, back, then the same with one arm up
    for y, k in enumerate(everyone):
        for n, more in enumerate((["sit"], ["sit", "hold"])):
            for v, view in enumerate(("side", "front", "back")):
                im = person(view, 0, {**k, "extra": k["extra"] + more}); a.paste(shrink(im, k["kid"]) if "kid" in k else im, ((n * 3 + v) * W, y * H))
    a.save(os.path.join(OUT, "guests-sit.png"))
    a = Image.new("RGBA", (W * 12, H * len(everyone)))
    for y, k in enumerate(everyone):
        for n, name in enumerate(POSES):
            for v, view in enumerate(("side", "front", "back")):
                im = posed(view, k, name); a.paste(shrink(im, k["kid"]) if "kid" in k else im, ((n * 3 + v) * W, y * H))
    d = Image.new("RGBA", (W * 2, H * len(everyone)))
    for y, k in enumerate(everyone):
        for f in (0, 1): d.paste(digging(k, f), (f * W, y * H))
    d.save(os.path.join(OUT, "guests-dig.png")); a.save(os.path.join(OUT, "guests-pose.png")); sheet(STAFF).save(os.path.join(OUT, "staff.png")); divers().save(os.path.join(OUT, "divers.png"))
