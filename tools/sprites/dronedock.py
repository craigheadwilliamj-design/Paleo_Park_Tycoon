"""The Drone Dock: a landing pad with the bin the drone empties itself into. The drone is drawn by src/view/drone.js.

  python3 tools/sprites/dronedock.py    writes art/buildings/dronedock.png and dronedock-card.png (with a drone on it); then run sheets.py
"""
from PIL import Image, ImageDraw
INK = "#1c2026"
def dock():
    im = Image.new("RGBA", (32, 38)); d = ImageDraw.Draw(im); r = lambda x0, y0, x1, y1, c: d.rectangle([x0, y0, x1, y1], fill=c)
    # the bin behind: a green tank with a lid, a gauge and a brown stripe that says what's in it
    r(2, 3, 13, 20, INK); r(3, 4, 12, 19, "#4f8a4a"); r(3, 4, 5, 19, "#74b365"); r(11, 4, 12, 19, "#356637"); r(2, 1, 13, 4, INK); r(3, 2, 12, 3, "#8fcb7c")
    r(5, 9, 10, 14, INK); r(6, 10, 9, 13, "#6b4526"); r(7, 10, 8, 10, "#a87a4a"); r(6, 13, 9, 13, "#4a2f1a")
    # the control box, with an aerial and a lamp
    r(18, 9, 29, 20, INK); r(19, 10, 28, 19, "#8fa3ad"); r(19, 10, 28, 11, "#c3d0d6"); r(27, 12, 28, 19, "#667883"); r(21, 13, 25, 16, INK); r(22, 14, 24, 15, "#5fd0e8")
    r(25, 2, 25, 8, INK); r(24, 1, 26, 3, INK); r(25, 2, 25, 2, "#ff5a48")
    # the pad: concrete with a striped edge and a ring to land on
    r(0, 18, 31, 37, INK); r(1, 19, 30, 32, "#b9bdb8"); r(1, 19, 30, 19, "#dcdfd8"); r(1, 33, 30, 36, "#7c817f")
    for x in range(1, 31):
        for y in range(33, 36): im.putpixel((x, y), (242, 193, 60, 255) if (x + y) // 3 % 2 else (43, 47, 54, 255))
    d.ellipse([7, 20, 24, 31], outline="#f4f1e6"); r(13, 23, 13, 28, "#f4f1e6"); r(18, 23, 18, 28, "#f4f1e6"); r(13, 25, 18, 26, "#f4f1e6")
    return im
# The same picture as DRONE in src/view/drone.js.
DRONE = ["kkkkkkk.....kkkkkkk", "...k...........k...", "...kkkkkkkkkkkkk...", "....kwwwwwwwwwk....", "...kwwlllllllwgk...", "...kwbbkllkbbggk...", "...kggggggggggdk...", "....kddddddddkk....", "...k..koook....k...", "..kk...kkk.....kk.."]
COL = {"k": INK, "w": "#f1f3f0", "l": "#d3dadd", "g": "#a7b3ba", "d": "#75838c", "b": "#5fd0e8", "o": "#f2a33c"}
def main():
    im = dock(); im.save("art/buildings/dronedock.png")
    c = im.copy()
    for y, row in enumerate(DRONE):
        for x, k in enumerate(row):
            if k != ".": c.putpixel((6 + x, 17 + y), tuple(int(COL[k][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    c.save("art/buildings/dronedock-card.png")
main()
