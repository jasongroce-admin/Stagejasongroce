// Laying out a battlefield: how the houses of each place are built, and the streets they stand on.
import {fbm,seeded} from './core.js';
import {B,L} from './structures.js';
import {STREETS} from './streets.js';
export const STONE=[[.95,.9,.82],[.86,.82,.76],[1,.94,.86]];
// How the houses of each place are built: walls, roof, tints, share already in ruins, share of two-storey houses.
export const TOWN={arras:{w:[L.BRICKWIN],roof:L.ROOF,t:[[.95,.8,.72],[.86,.7,.62],[1,.9,.82],[.9,.84,.76]],ruin:.1,two:.35},
villers:{w:[L.STONEWIN,L.STONEWIN,L.PLASTERWIN],roof:L.SLATE,t:STONE,ruin:.14,two:.85,hi:[2,3]},
arracourt:{w:[L.PLASTERWIN,L.STONEWIN],roof:L.ROOF,t:[[1,.94,.84],[.9,.84,.74],[.96,.9,.8]],ruin:.2,two:.45},
sanmanuel:{w:[L.LOGWIN],roof:L.THATCH,t:[[.9,.78,.6],[.76,.64,.5],[1,.88,.7]],ruin:.34,two:0},
raseiniai:{w:[L.LOGWIN],roof:L.THATCH,t:[[.95,.86,.74],[.84,.74,.62],[1.02,.92,.8]],ruin:.05,two:0},
stalingrad:{w:[L.LOGWIN,L.BRICKWIN],roof:L.ROOF,t:[[.8,.74,.66],[.72,.6,.54],[.88,.8,.7]],ruin:.5,two:.2,hi:[1,2]},
kasserine:{w:[L.PLASTERWIN],flat:1,t:[[1,.94,.82],[.95,.88,.74],[1,.92,.78]],ruin:.15,two:.15},
prokhorovka:{w:[L.LOGWIN],roof:L.THATCH,t:[[1,.9,.78],[.86,.76,.66],[1.05,.95,.84]],ruin:.2,two:0},
hill112:{w:[L.STONEWIN],roof:L.SLATE,t:STONE,ruin:.28,two:.7},
nijmegen:{w:[L.BRICKWIN,L.BRICKWIN,L.PLASTERWIN,L.STONEWIN],roof:L.SLATE,t:[[.78,.8,.78],[.66,.68,.68],[.9,.92,.88],[.74,.8,.76]],ruin:.16,two:.9,hi:[2,2]},
troisponts:{w:[L.STONEWIN,L.PLASTERWIN,L.TIMBERWIN],roof:L.SLATE,t:[[.88,.88,.88],[.96,.94,.9],[1,.95,.86]],ruin:.06,two:.7},
bastogne:{w:[L.STONEWIN],roof:L.SLATE,t:[[.82,.82,.84],[.92,.9,.88],[.76,.76,.78]],ruin:.3,two:.65},
cologne:{w:[L.BRICKWIN,L.PLASTERWIN,L.STONEWIN],roof:L.SLATE,t:[[.92,.84,.8],[.95,.9,.8],[.8,.76,.72],[1,.94,.86],[.84,.74,.68]],ruin:.8,two:1,hi:[2,4]},
remagen:{w:[L.TIMBERWIN,L.PLASTERWIN],roof:L.SLATE,t:[[1,.96,.88],[.96,.9,.82],[.92,.86,.78]],ruin:.18,two:.85},
zossen:{w:[L.PLASTERWIN,L.BRICKWIN],roof:L.ROOF,t:[[.92,.88,.78],[.84,.72,.64],[.96,.9,.8]],ruin:.12,two:.6}};
// Lay the real streets, then put the town up along them.
export function town(m,t,add){const S=STREETS[m.id],T=TOWN[m.id],r=seeded(m.seed+5),p=placer(t,add,.6,3.5);if(!S)return;for(const[w,pave,...q]of S.r){const P=[];for(let i=0;i<q.length;i+=2)P.push([q[i],q[i+1]]);T&&pave&&T.w[0]!==L.LOGWIN&&!T.flat?t.road(P,w,.3,1):t.road(P,w*(pave?1:.8),.36);}
  if(T)for(let i=0;i<S.h.length;i+=4){const[x,z,w,k]=S.h.slice(i,i+4),c=T.t[r()*T.t.length|0],wall=T.w[r()*T.w.length|0],ruin=r()<T.ruin?.35+r()*.5:0;
    if(k===1)p(B.barn,x,z,12,8,[c[0]*.72,c[1]*.68,c[2]*.62],T.roof);else if(k===2&&T.make)p(T.make[0],x,z,w,7,w,7,T.hi[0]+(r()*(T.hi[1]-T.hi[0]+1)|0),wall,c,{ruin});else if(k===2){const h=(T.hi[0]+(r()*(T.hi[1]-T.hi[0]+1)|0))*3;p(B.tower,x,z,w,7,w,h+3,7,wall===L.LOGWIN?L.BRICKWIN:wall,c,ruin?1.5+ruin*5:0);}else if(T.make)p(T.make[i/4%T.make.length],x,z,w,6,w,6,r()<T.two?2:1,wall,c,{roof:T.roof,ruin});else p(B.house,x,z,w,6,w,6,r()<T.two?2:1,wall,c,{roof:T.roof,flat:T.flat,ruin});}}
export const bump=(x,z,s,k)=>(fbm(x*.06,z*.06,3,s)-.5)*k;
// Place a building on its own levelled plot.
export const placer=(t,add,pad=1,soft=5)=>(f,x,z,w,d,...a)=>{const y=t.at(x+w/2,z+d/2);t.pad(x-pad,x+w+pad,z-pad,z+d+pad,y,soft);const s=f(x,y,z,...a);add(s);return s;};
// A loose row of houses: [width, storeys, gap, set back].
export const row=(p,x0,z0,list,wall,tints,o)=>{let x=x0;list.forEach(([w,st,gap,dz=0,ruin=0],i)=>{p(B.house,x,z0+dz,w,6,w,6,st,wall,tints[i%tints.length],{...o,ruin});x+=w+gap;});};
