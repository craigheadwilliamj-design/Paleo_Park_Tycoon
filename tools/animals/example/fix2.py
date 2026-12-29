from fix import *
import os; os.makedirs(S+'scout2',exist_ok=True)
NAME={'attack':'attackb','idle':'idleb','eat':'eatb','lie':'lieb'}
SEQ={'attack':(1,2,3,4,5,8,9,10,11,12,13,14,15),'idle':range(1,16),'eat':range(1,16),'lie':(1,2,3,4,5,7,9,10,12)}
FOOT={p:c for p,c in DR.items() if 126<=p[0]<=176 and p[1]>=86}
def load(n,i):
    im=raw(NAME[n],33,i)
    if n=='attack' and i>=10:                     # dust: near white, off the claws
        q=im.load(); D=set(); 
        for y in range(80,H):
            for x in range(W):
                c=q[x,y]
                if c[3]>127 and min(c[:3])>185 and max(c[:3])>225: D.add((x,y))
        seen=set()
        for p in D:
            if p in seen: continue
            c=[p]; seen.add(p)
            for x,y in c:
                for u,v in N8:
                    r=(x+u,y+v)
                    if r in D and r not in seen: seen.add(r); c.append(r)
            if len(c)>7 or max(y for x,y in c)<96:
                for x,y in c: q[x,y]=(0,0,0,0)
    return im
def eyepos(g,ex,ey):
    k=[p for p,c in g.items() if c==BLK and abs(p[0]-ex)<=6 and abs(p[1]-ey-1)<=5]
    if len(k)<4: return ex,ey
    return round(sum(x for x,y in k)/len(k)),round(sum(y for x,y in k)/len(k)-.5)
SRC=None
def hind(g):                                      # the leg and belly the dust was covering, from a clean later frame
    global SRC
    if SRC is None: SRC=base(load('attack',14))
    best=min((sum(min(9000,sum((u-v)**2 for u,v in zip(g.get((x+dx,y+dy),(-90,)*3),SRC.get((x,y),(-90,)*3)))) for x in range(130,196,2) for y in range(58,78)),dx,dy) for dx in range(-3,4) for dy in range(-2,10))
    _,dx,dy=best
    for y in range(76+dy,103):
        a,b=122,196
        for x in range(a,b): g.pop((x,y),None)
        s=y-dy if y<92 else y
        for x in range(a,b):
            c=SRC.get((x-(dx if y<92 else 0),s))
            if c and not(y<92 and s>=92): g[x,y]=c
def clip2(n):
    fr=[st]; at=E0; info=[]
    for j,i in enumerate(SEQ[n],1):
        g=base(load(n,i),(GUM,) if n=='eat' else (),low=n=='eat'); shut=n=='lie' and i>=10
        if n=='attack' and i in(11,12,13): hind(g)
        if n=='attack' and i in(10,11,12): at={10:(247,78),11:(248,77),12:(247,75)}[i]
        rad=6 if n=='attack' and i in(10,11,12) else 34 if n=='attack' and i in(2,8,9,10) else 16 if n=='attack' else 10
        e,a,ex,ey=fit(g,at,(-20,-10,0,10,20,30,40) if n!='lie' else (0,10),rad); at=(ex,ey); m=''
        if a==0 and e<1500 and n!='eat' or shut and e<3500: layhead(g,ex,ey); q=(ex,ey); m='*'
        else: q=eyepos(g,ex,ey); shut or eyes(g,*q)
        lone(g,q[0])
        for p,c in list(g.items()):
            if c in(BLK,GLC) and max(abs(p[0]-q[0]),abs(p[1]-q[1]))>4 and n!='eat': g[p]=dark
        if n in('idle','eat'):
            je,dx,dy=joinfit(g); m+=f'j{dx},{dy}'; ph=2*math.pi*j/16
            tail(g,dx,dy,{'idle':.6*math.sin(ph)**2,'eat':.22*math.sin(ph)**2}[n])
        o=finish(g); shut and lash(o,*q); fr.append(o); info.append(f'{i}:{q} a{a} e{e:.0f}{m}')
    clip2.q=q; print(n,' | '.join(info)); return fr
if __name__=='__main__':
    n=sys.argv[1]; fr=clip2(n)
    if n=='lie':
        rr=rest(fr[-1],clip2.q); sheet([rr[0],rr[8]],'ds-rest.png',cols=2,k=3,box=(55,52,270,106))
        for i,o in enumerate(rr): o.save(S+f'scout2/rest-{i}.png')
    for i,o in enumerate(fr): o.save(S+f'scout2/{n}-{i}.png')
    sheet(fr,f'ds-{n}.png',cols=3,k=3,box=(50,8 if n=='attack' else 32,270,110))
