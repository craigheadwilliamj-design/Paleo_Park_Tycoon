"""The Forage Box from its end: the user's picture (art/source/forage/side.png) at game size, at the scale of the front one, its outline
in the front one's dark brown and the shell's spiral, too fine to shrink, put back.

  python3 tools/sprites/forage_side.py
"""
import subprocess, sys
from PIL import Image
OUT = "art/buildings/forage-side.png"
INK, LINE = (43, 20, 18, 255), (98, 84, 82, 255)
SPIRAL = [".###.", "#...#", "#.#.#", "#..#.", "#...."]

subprocess.run([sys.executable, "tools/sprites/shrink_art.py", "art/source/forage/side.png", OUT, "75", "--colours", "24", "--rare", "3"], check=True)
im = Image.open(OUT).convert("RGBA"); p = im.load()
for y in range(im.height):
    for x in range(im.width):
        if p[x, y][3] and max(p[x, y][:3]) < 30: p[x, y] = INK
light, dim = p[10, 15], p[14, 15]
for y, r in enumerate(SPIRAL):
    for x, c in enumerate(r): p[10 + x, 16 + y] = LINE if c == "#" else dim if x + y > 4 else light
im.save(OUT)
