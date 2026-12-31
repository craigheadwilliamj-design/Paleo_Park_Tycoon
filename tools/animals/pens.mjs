// Six days in a test pen on land, no browser: who gets out and when, what they do, how healthy they end up.
//   node tools/animals/pens.mjs <fence> <1|0 favorite items> <species id> <how many> [other species ids...] [--unfed]
// Fences: hedge palisade glass stone concrete electric. Run several at once with &.
const R=new URL("../../src/sim/",import.meta.url).href; const { newPark } = await import(R+"world.js"); const { TECHS } = await import(R+"progress.js"); const { SPECIES, BUILDINGS } = await import(R+"data.js");
const line=(x0,y0,x1,y1)=>{const o=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)o.push([x,y]);return o;};
function park(fence,items,sp,n,extra=[],days=6){ const w=newPark(7),g=w.state.grid,ex=Math.floor(g.w/2); w.state.money=1e6; w.state.sandbox=true; w.state.prestige.best=5; w.state.science.done=Object.keys(TECHS);
 const why=[w.paint("path",line(ex,40,ex,g.h-3)),w.paint("path",line(ex-24,40,ex+20,40)),w.paint("fence:"+fence,line(ex-24,20,ex+8,39).filter(([x,y])=>x===ex-24||x===ex+8||y===20||y===39)),w.paint("gate",[[ex-12,39]]),w.paint("chute",[[ex-9,39]]),w.place("shed",ex+2,42),w.paint("water:shallow",line(ex-22,24,ex-18,28))];
 const e=w.state.exhibits[0]; why.push(w.setBiome(e.id,SPECIES[sp].biomes[0]),...(fed?[w.place("feeder",ex-8,34),w.place("feeder",ex-4,28),w.hire("keeper"),w.hire("keeper")]:[]),w.hire("mechanic"));
 if(items)[...new Set([sp,...extra].flatMap(s=>SPECIES[s].toys))].slice(0,4).forEach((k,i)=>{const no=w.place(k,[ex-18,ex-14,ex-4,ex+2][i],[34,31,23,31][i]);why.push(no&&w.place(k,ex-22+i%2*3,24+(i>>1)*3));});
 for(let i=0;i<n;i++)w.spawn(sp,e.id); for(const s of extra)w.spawn(s,e.id);
 const c={}; let first=null;
 for(let t=0;t<720*days;t+=3){w.advance(3);for(const a of w.state.animals){if(a.sp===sp)c[a.act]=(c[a.act]||0)+1;if(a.escaped&&first===null)first=(t/720).toFixed(1);}}
 console.log(JSON.stringify({fence,items,sp,n,extra,why:why.filter(Boolean),firstEscapeDay:first,acts:c,alive:w.state.animals.map(a=>a.sp+" "+Math.round(a.health)).join(", "),msgs:(w.state.messages||w.state.news||[]).slice(-6).map(m=>m.text)})); }
const fed=!process.argv.includes("--unfed"), [f,l,sp,n,...x]=process.argv.slice(2).filter(s=>s!=="--unfed"); park(f,+l,sp,+n,x);
