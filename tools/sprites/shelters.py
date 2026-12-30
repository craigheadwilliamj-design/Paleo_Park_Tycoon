"""Stand-in pictures for the shelters: plain blocks at the right size, with a dark doorway at the east end, until the user's own art is in.
Sizes come from here, so real pictures can keep to them: the doorway is as wide as `den.door` (data.js) and tall enough for the biggest
animal the shelter takes, and everything west of it is solid front wall, because an animal walking in is cut off at the doorway's inner edge.

  python3 tools/sprites/shelters.py       writes art/buildings/shelter-<timber|rock|thatch>-<s|m|l>.png; then run sheets.py
"""
from PIL import Image,ImageDraw
# size: picture w and h, doorway w and h, px. The footprint is as wide as the picture.
SIZE={"s":(80,54,32,36),"m":(128,110,48,84),"l":(192,150,48,118)}
LOOK={"timber":((79,111,69),(122,84,52)),"rock":((150,142,120),(176,165,138)),"thatch":((201,151,63),(116,84,56))}   # roof, wall
LINE=(28,20,16); DARK=(24,18,22)
dim=lambda c,k:tuple(int(v*k) for v in c)
def draw(look,size):
    w,h,dw,dh=SIZE[size]; roof,wall=LOOK[look]; im=Image.new("RGBA",(w,h)); d=ImageDraw.Draw(im); top=h-dh
    d.rectangle([2,top,w-3,h-1],fill=wall,outline=LINE)
    for x in range(10,w-dw-2,8): d.line([x,top+1,x,h-2],fill=dim(wall,.86))
    d.rectangle([w-dw,top,w-3,h-1],fill=DARK,outline=LINE)
    d.rectangle([w-5,top,w-3,h-1],fill=dim(wall,.7),outline=LINE)   # the far post
    d.rectangle([0,0,w-1,top],fill=roof,outline=LINE); d.rectangle([1,top-5,w-2,top-1],fill=dim(roof,.75))
    im.save(f"art/buildings/shelter-{look}-{size}.png")
if __name__=="__main__":
    for look in LOOK:
        for size in SIZE: draw(look,size)
