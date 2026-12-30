"""The doorways of the shelters. Each picture is the user's own, brought down with `shrink_art.py` to this height in px (don't draw over them):
Night Box (timber-s) 64, Planted Den (thatch-s) 54, Stone Hut (rock-s) 52. The bigger ones had their plain wall stretched (height, from, to, extra) so the
tallest animal that fits clears the doorway, 87 px or more above the ground with a T. rex (82) in it: Rock Den (rock-m) 132 348 688 144, Stable (timber-m) 138 361 576 189,
Night House (thatch-m) 125 280 490 122, Great Barn (timber-l) 161 451 626 163, Snow Cave (rock-l) 132 341 661 95, Elephant House (thatch-l) 138 315 627 96.

  python3 tools/sprites/shelters.py rock-m 14     (14: its footprint's width in tiles)

writes art/buildings/shelter-rock-m-door.png, solid where an animal going in shows (the dark opening and everything right of it), and prints
`door` for data.js. Everything west of the doorway has to be solid front wall: that's what hides the animal. Then run sheets.py.
"""
import sys
from PIL import Image
def door(name,tiles):
    im=Image.open(f"art/buildings/shelter-{name}.png").convert("RGBA"); w,h=im.size; p=im.load(); dark=lambda x,y:p[x,y][3]>0 and sum(p[x,y][:3])<90
    x=max(range(w//2,w-5),key=lambda x:sum(dark(u,y) for u in range(x-5,x+6) for y in range(h//2,h))); todo=[(x,h-h//4)]; hole=set(todo)   # flood the dark from inside the opening
    while todo:
        x,y=todo.pop()
        for q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if 0<=q[0]<w and 0<=q[1]<h-2 and q not in hole and dark(*q): hole.add(q); todo.append(q)
    for x,y in list(hole):   # a doorstep under the dark is part of the opening
        if (x,y+1) not in hole and y>h*.8: hole|={(x,v) for v in range(y,h-2)}
    l,t=min(x for x,_ in hole),min(y for _,y in hole); ends=sorted(max(x for x,v in hole if v==y) for y in range((t+h)//2,h-3)); r=ends[len(ends)//10]-1   # its straight side, a little in: a ragged edge would leave a line down the animal
    m=Image.new("RGBA",(w,h)); o=m.load()
    for x in range(w):
        for y in range(h):
            if (x,y) in hole or x>r or y>=h-2 and l<=x: o[x,y]=(0,0,0,255)
    m.save(f"art/buildings/shelter-{name}-door.png"); print(w,h,"opening",l,r,"top",t,"tall",h-t,"door:",round((tiles*16+w)/32-l/16,2))
if __name__=="__main__": door(sys.argv[1],int(sys.argv[2]))
