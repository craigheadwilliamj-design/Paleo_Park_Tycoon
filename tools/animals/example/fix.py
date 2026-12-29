from clean import *
JX=118; X0=60; GUM=(74,30,30); OV=(129,117,56); OL=(161,146,81)
def eyes(g,ex,ey):
    for a in range(-4,5):
        for b in range(-3,5):
            if g.get((ex+a,ey+b)) in(BLK,GLC): g[ex+a,ey+b]=(56,56,51)
    for b,(l,r) in {-1:(-2,1),0:(-2,2),1:(-2,2),2:(-1,1)}.items():
        for a in range(l,r+1): g[ex+a,ey+b]=BLK
    g[ex,ey]=GLC
def lash(o,ex,ey):
    for a in range(-3,4):
        for b in range(-1,4):
            c=o.getpixel((ex+a,ey+b))[:3]
            if c in(BLK,GLC,dark): o.putpixel((ex+a,ey+b),(56,56,51,255))
    for a in range(-2,3): o.putpixel((ex+a,ey+1),OV+(255,)); o.putpixel((ex+a,ey+2),BLK+(255,))
    for a in(-1,0,1): o.putpixel((ex+a,ey),OV+(255,))
def lone(g,ex):
    for p,c in list(g.items()):
        if c in(BLK,GLC,dark) or p[0]>ex-6: continue
        nb=[g.get((p[0]+a,p[1]+b)) for a,b in N8]
        if None in nb: continue
        k=collections.Counter(nb)
        if k[c]==0:
            q=[z for z in k if z not in(BLK,GLC,dark)]
            if q: g[p]=max(q,key=k.get)
TAILS={x:sorted((y,c) for (u,y),c in DR.items() if u==x) for x in range(X0,JX+14)}
def joinfit(g):
    P=[(x,y,DR.get((x,y),(-90,)*3)) for x in range(JX-6,JX+10) for y in range(56,88)]; best=None
    for dx in range(-6,8):
        for dy in range(-6,8):
            e=sum(min(9000,sum((u-v)**2 for u,v in zip(c,g.get((x+dx,y+dy),(-90,)*3)))) for x,y,c in P)+30*dx*dx
            if best is None or e<best[0]: best=(e,dx,dy)
    return best
def tail(g,dx,dy,sh,sag=0):
    J=JX+dx
    for p in [p for p in g if p[0]<J and p[1]<dy+88]: del g[p]
    ln=JX-X0
    for X in range(J-1,0,-1):
        d=J-X; q=1-2*sh*d/ln
        if q<0: break
        u=ln/sh*(1-math.sqrt(q)) if sh>1e-6 else d
        sx=round(JX-u)
        if sx<X0: break
        k=dy+round(sag*(u/ln)**2)
        for y,c in TAILS[sx]: g[X,y+k]=c
SEQ={'walk':range(1,16),'idle':range(1,16),'eat':range(1,16),'lie':(6,7,8,9)}; OPEN={('eat',i) for i in(3,4,7,9,10)}
Z=[0,-.3,-.65,-.9,-1,-.75,0,.75,1,.85,.3,-.35,-.6,-.5,-.25,-.08]
def attack():
    out=[]
    for i,z in enumerate(Z):
        b=round(2*min(1,i/3,(15.4-i)/4)); g={}
        for (x,y),c in DR.items():
            if y<92: g[x+round(-3*z*(102-y)/57),y+b]=c
        for (x,y),c in DR.items():
            if y>=92+b: g[x,y]=c
        J=round(-3*z*(102-72)/57); tail(g,J,b,.92*z*z,3*z)
        # tail rows were leaned too: close the join
        out.append(finish(g) if i else st)
    return out
def crouch(b):
    g={}; T=80; n=102-T
    for (x,y),c in DR.items():
        if y<T: g[x,y+b]=c
    for y in range(T+b,102):
        s=T+int((y-T-b+.5)*n/(n-b))
        for x in range(320):
            if (x,s) in DR: g[x,y]=DR[x,s]
    return finish(g)
def clip(n):
    if n=='attack': return attack()
    fr=[st]; at=(245,74) if n=='lie' else E0; info=[]
    for j,i in enumerate(SEQ[n],1):
        op=(n,i) in OPEN; g=base(raw(n,11,i),(GUM,) if op else (),low=n=='eat'); shut=n=='lie' and i>=7
        e,a,ex,ey=fit(g,at,(0,),9); q=at=(ex,ey)
        if op: eyes(g,ex,ey)
        else: layhead(g,ex,ey)
        lone(g,ex); m=''
        if n!='lie':
            je,dx,dy=joinfit(g); m=f'j{dx},{dy}'; ph=2*math.pi*j/16
            tail(g,dx,dy,{'walk':.26*math.sin(ph)**2,'idle':.14*math.sin(ph/2)**2,'eat':.10*math.sin(ph/2)**2}[n])
        o=finish(g); shut and lash(o,ex,ey); fr.append(o); info.append(f'{i}:{q} e{e:.0f}{m}{"o" if op else ""}')
    if n=='lie': fr[1:1]=[crouch(3),crouch(6),crouch(10)]
    clip.q=q; print(n,' | '.join(info)); return fr
def rest(last,q):
    r=pix(last); top={}
    for x,y in r: top[x]=min(top.get(x,999),y)
    out=[]
    for i in range(16):
        h=1-math.cos(2*math.pi*i/16); g=dict(r)
        for x in top:
            w=max(0,math.cos((x-180)/50*math.pi/2)) if abs(x-180)<50 else 0; d=round(h*w)
            if not d: continue
            cut=min(top[x]+30,93); col=[r.get((x,y),OLV) for y in range(top[x],cut+1)]
            for k,c in enumerate(col): g[x,top[x]-d+k]=c
            for y in range(cut+1-d,cut+1): g[x,y]=r.get((x,cut),OLV)
        o=finish(g); lash(o,*q); out.append(o)
    return out
if __name__=='__main__':
    n=sys.argv[1]; fr=clip(n)
    if n=='lie':
        rr=rest(fr[-1],clip.q); sheet(rr[:9],'cs-rest.png',cols=3,k=3,box=(55,52,270,106))
        for i,o in enumerate(rr): o.save(S+f'scout/rest-{i}.png')
    for i,o in enumerate(fr): o.save(S+f'scout/{n}-{i}.png')
    sheet(fr,f'cs-{n}.png',cols=3,k=3,box=(50,38,270,110))
