"""Builds the ground sheets the game loads (art/ground/) from PixelLab's tiles and details in art/ground/source/.

  python3 tools/sprites/ground.py              build the sheets (needs node, to read the colors in src/sim/data.js)
  python3 tools/sprites/ground.py tiles <set> <screenshot>  a new tile set from PixelLab (path, staff, water, sand, deep), into source/
  python3 tools/sprites/ground.py details <kind> <out folder>   64 new details to pick from

terrain.png: 16 cells of 16 px a row. The cell is which corners are the upper terrain: NW 8, NE 4, SW 2, SE 1. The game
draws the cells centred on tile corners. Row 0 guest path and row 1 staff path (clear where the ground shows), then two rows
for each ground (the park, then BIOMES in order): its water with the bank (upper = ground, clear where the ground shows) and
its deep water (upper = shallow). Each ground's rows are the same tiles moved onto its own colors.
details.png: a row a ground, DETAILS cells of 32 px, each standing on the middle of the cell's bottom edge.
shore.png: LAPS rows a ground, the light lapping at its bank: the same cells as its water row, a step a row.
patches.png: a 256 px tile of soft light and dark patches, laid over a pen's ground.
"""
import base64, glob, io, json, random, subprocess, sys, time
from PIL import Image, ImageFilter

SRC, OUT, DETAILS, CELL = "art/ground/source", "art/ground", 12, 32
SAND = {"desert", "sea", "coastal", "none", "tundra"}      # grounds with the sandy bank; the rest have the grassy one
PLAIN_BANK = {"none", "tundra"}                 # ... whose bank takes the ground's own color instead of the sand's
LIKE = {"coastal": "sea"}                       # a ground with no details of its own: whose it shares
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
mean = lambda c: sum(c) / 3
gap = lambda a, b: sum(abs(u - v) for u, v in zip(a, b))
def grounds():
    js = 'import("./src/sim/data.js").then(d=>console.log(JSON.stringify({park:{ground:d.PARK_GROUND,water:d.PARK_WATER},...d.BIOMES})))'
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
def cell(im, i): x, y = i % 4 * 16, i // 4 * 16; return im.crop((x, y, x + 16, y + 16))
def base(im):    # a plain tile's main color
    return max(im.getcolors())[1]
def onto(c, frm, to):    # the same light or dark step, from another color
    k = mean(c) / mean(frm)
    return tuple(round(t + (255 - t) * min(k - 1, 1)) if k > 1 else round(t * k) for t in to)

def terrain():
    T = {n: Image.open(f"{SRC}/{n}.png").convert("RGB") for n in ("path", "staff", "water", "sand", "deep")}
    G = grounds(); out = Image.new("RGBA", (256, 16 * (2 + 2 * len(G))))
    def put(row, i, src, f):
        for y in range(16):
            for x in range(16):
                c = f(src.getpixel((x, y)))
                if c: out.putpixel((i * 16 + x, row * 16 + y), c + (255,))
    lawn = base(cell(T["path"], 0))
    for r, n in enumerate(("path", "staff")):
        for i in range(1, 16): put(r, i, cell(T[n], i), lambda c: None if gap(c, lawn) <= 70 or (c[1] > c[0] and c[1] > c[2] + 15) else c)
    dark, light = base(cell(T["deep"], 0)), base(cell(T["deep"], 15))
    for k, (name, g) in enumerate(G.items()):
        sand = name in SAND; im = T["sand" if sand else "water"]; wet, dry = base(cell(im, 0)), base(cell(im, 15)); ground, (shallow, deep) = hx(g["ground"]), map(hx, g["water"])
        def bank(c):
            if c[2] > c[0] + 12: return onto(c, wet, shallow)
            if gap(c, dry) < 14: return None
            if name in PLAIN_BANK or (mean(c) > 165 if sand else c[1] >= c[0] - 4): return onto(c, dry, ground)
            return c
        def drop(c):
            t = min(1.1, gap(c, light) / gap(dark, light)); return tuple(max(0, round(a * (1 - t) + b * t)) for a, b in zip(shallow, deep))
        for i in range(15): put(2 + 2 * k, i, cell(im, i), bank); put(3 + 2 * k, i, cell(T["deep"], i), drop)
    out.save(f"{OUT}/terrain.png")

LAPS = 4
def shore():    # light on the water's edge: a dash by the bank, growing, sliding out a pixel, breaking up
    T = {n: Image.open(f"{SRC}/{n}.png").convert("RGB") for n in ("water", "sand")}; G = grounds(); out = Image.new("RGBA", (256, 16 * LAPS * len(G)))
    for k, (name, g) in enumerate(G.items()):
        im = T["sand" if name in SAND else "water"]; s = hx(g["water"][0]); lit = tuple(round(v + (255 - v) * .3) for v in s)
        for i in range(15):
            c = cell(im, i); wet = {(x, y) for x in range(16) for y in range(16) if (p := c.getpixel((x, y)))[2] > p[0] + 12}
            far, ring = {}, {(x, y) for x in range(16) for y in range(16)} - wet
            for d in (1, 2, 3):
                ring = {q for q in wet - far.keys() if any((q[0] + u, q[1] + v) in ring for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
                far.update((q, d) for q in ring)
            for f, (d, lo, hi, skip) in enumerate([(1, 5, 11, 0), (1, 2, 14, 0), (2, 2, 14, 0), (3, 3, 13, 3)]):
                for (x, y), e in far.items():
                    along = x if any((x, y + v * n) not in wet and 0 <= y + v * n < 16 for v in (1, -1) for n in (1, 2, 3)) else y
                    if e == d and lo <= along < hi and not (skip and along % 5 < skip): out.putpixel((i * 16 + x, (k * LAPS + f) * 16 + y), lit + (255,))
    out.save(f"{OUT}/shore.png")

def details():
    names = list(grounds()); out = Image.new("RGBA", (DETAILS * CELL, len(names) * CELL))
    for r, n in enumerate(names):
        ims = [Image.open(f).convert("RGBA") for f in sorted(glob.glob(f"{SRC}/{LIKE.get(n, n)}-*.png"))]
        for i in range(DETAILS if ims else 0):
            a = ims[i % len(ims)]; assert a.width <= CELL and a.height <= CELL, (n, a.size)
            out.paste(a, (i * CELL + (CELL - a.width) // 2, r * CELL + CELL - a.height))
    out.save(f"{OUT}/details.png")

def patches(n=256):
    r = random.Random(1); a = Image.frombytes("L", (n, n), bytes(r.randrange(256) for _ in range(n * n)))
    big = Image.new("L", (n * 3, n * 3)); [big.paste(a, (x * n, y * n)) for x in range(3) for y in range(3)]    # so it tiles
    a = soft(big, 5)
    v = a.crop((n, n, 2 * n, 2 * n)); px = list(v.tobytes()); s = sorted(px); lo, hi = s[int(len(s) * .27)], s[int(len(s) * .75)]
    out = Image.new("RGBA", (n, n)); out.putdata([(0, 0, 0, 15) if p < lo else (255, 255, 255, 15) if p > hi else (0, 0, 0, 0) for p in px]); out.save(f"{OUT}/patches.png")
def soft(im, r):    # blur, stretching what's left of the range after each pass so 8 bits are enough
    for _ in range(3):
        im = im.filter(ImageFilter.BoxBlur(r)); lo, hi = im.getextrema(); im = im.point(lambda v: (v - lo) * 255 // max(1, hi - lo))
    return im

LAWN = "short mowed park lawn, soft olive green, calm and mostly plain with a few small rounded grass tufts"
POND = "clear shallow blue-green pond water, calm, a few small rounded ripples"
SETS = {   # lower, upper, the edge between, bank height in px. Made with seed 7, "crisp", our own screenshot as the style picture.
    "path": (LAWN, "warm sandy tan stone paving, large rounded flagstones with soft joints, clean and well kept", "neat low stone kerb", 0),
    "staff": (LAWN, "smooth pale grey service concrete slabs, clean", "thin concrete kerb", 0),
    "water": (POND, "short grass, soft olive green, mostly plain with a few small rounded tufts", "low rounded earthy bank with a few pebbles", 3),
    "sand": ("clear shallow turquoise oasis water, calm, a few small rounded ripples", "pale golden desert sand, mostly plain with a few soft wind ripples and pebbles", "low rounded damp sand bank", 3),
    "deep": ("deep dark blue-green water, calm", POND, "soft drop-off", 0)}
KINDS = {
    "park": "a mowed park lawn: a small soft tuft of olive green grass, or a clover patch, or two small white daisies",
    "grassland": "dry savanna: a chunky tuft of golden dry grass, or a few rounded tan pebbles, or dry seed heads",
    "desert": "pale desert sand: a few rounded sandstone pebbles, or a dry twig, or a tiny sage green desert tuft",
    "tropical": "a jungle floor: a clump of broad glossy leaves, or a small fern, or fallen reddish leaves",
    "temperate": "a temperate meadow and forest floor: a soft tuft of green grass, or a small fern, or two mossy grey pebbles, or a pair of fallen leaves",
    "wetland": "a muddy olive green marsh: a tuft of short reeds, or a clump of moss, or a small mud mound, or a few dark wet pebbles",
    "boreal": "a dark mossy conifer forest floor: a small pinecone, or a clump of pale grey-green lichen, or a few grey stones with moss, or a short fallen twig",
    "tundra": "cold pale tundra: a few cool grey stones, or a low cushion of dull purple heath, or a tuft of straw-colored frosty grass, or a small patch of snow",
    "coastal": "a sandy ocean beach: a short piece of pale bleached driftwood, or a small heap of washed-up olive brown kelp, or two dark wet tide pool rocks with a few white barnacles, or a couple of pale seashells",
    "none": "bare brown dirt: a few rounded brown pebbles, or a small dirt clod, or a short dry twig, or a tiny weed sprout"}
def tiles(name, shot):
    from plants import req, b64
    low, up, edge, wall = SETS[name]
    t = req("POST", "/create-tileset", {"lower_description": low, "upper_description": up, "transition_description": edge, "wall_height": wall, "mode": "crisp",
        "tile_size": {"width": 16, "height": 16}, "view": "high top-down", "seed": 7, "style_image": b64(Image.open(shot).convert("RGB"))})["tileset_id"]
    for _ in range(60):
        time.sleep(8)
        try: r = req("GET", f"/tilesets/{t}")
        except RuntimeError: continue    # still drawing
        if r.get("tileset"): break
    out, done = Image.new("RGB", (64, 64)), set()
    for x in r["tileset"]["tiles"]:
        i = sum(v for k, v in (("NW", 8), ("NE", 4), ("SW", 2), ("SE", 1)) if x["corners"][k] == "upper")
        if i not in done: done.add(i); out.paste(Image.open(io.BytesIO(base64.b64decode(x["image"]["base64"].split(",")[-1]))).convert("RGB"), (i % 4 * 16, i // 4 * 16))
    out.save(f"{SRC}/{name}.png")
def more(kind, folder):
    from plants import req, style, clean, REF
    j = req("POST", "/generate-with-style-v2", {"style_images": [style(p, 32) for p in REF[1:2] + REF[3:] + ["art/plants/cycad.png"]],
        "description": f"One tiny low ground detail for {KINDS[kind]}, seen from above at a slight tilt. Low, wide, about 12 pixels across.",
        "style_description": "Charming chunky pixel art game sprite, thick rounded volumes, light from the top left and cool shadow underneath, four shades per material with hue shifting, clean clusters of pixels, no dithering, soft dark-toned edge instead of a black outline, no ground, no shadow on the ground",
        "seed": 5, "no_background": True})["background_job_id"]
    while (r := req("GET", f"/background-jobs/{j}"))["status"] in ("processing", "pending", "queued"): time.sleep(6)
    for i, im in enumerate(r["last_response"]["images"]):
        a = Image.open(io.BytesIO(base64.b64decode((im["base64"] if isinstance(im, dict) else im).split(",")[-1])))
        if a.convert("RGBA").getbbox(): clean(a)[0].save(f"{folder}/{kind}-{i:02}.png")
if __name__ == "__main__":
    if sys.argv[1:2] == ["tiles"]: tiles(sys.argv[2], sys.argv[3])
    elif sys.argv[1:2] == ["details"]: more(sys.argv[2], sys.argv[3])
    else: terrain(); shore(); details(); patches()
