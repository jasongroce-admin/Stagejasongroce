// How each shell looks and sounds: its body, its trail, the colour of its muzzle blast and its launch sound.
import * as THREE from 'three';
import {rand} from './core.js';
const mats={},mat=(c,e=0,k=0,m=.55,r=.35)=>mats[[c,e,k,m]]??=new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:k,metalness:m,roughness:r});
const X=g=>g.rotateZ(-Math.PI/2),cyl=(a,b,l,x=0,n=14)=>X(new THREE.CylinderGeometry(b,a,l,n)).translate(x,0,0),cone=(r,l,x=0,n=14)=>X(new THREE.ConeGeometry(r,l,n)).translate(x,0,0),ball=(r,x=0,y=0,z=0,d=1)=>(d>1?new THREE.SphereGeometry(r,16,12):new THREE.IcosahedronGeometry(r,0)).translate(x,y,z),box=(a,b,c,x=0,y=0,z=0)=>new THREE.BoxGeometry(a,b,c).translate(x,y,z),ring=(r,t,x=0)=>new THREE.TorusGeometry(r,t,8,20).rotateY(Math.PI/2).translate(x,0,0);
const BRASS=()=>mat(0xb98a3a),STEEL=()=>mat(0x565c60),DARK=()=>mat(0x22252a),glow=(c,k=3)=>mat(c,c,k,0,.6);
const fins=(n,l,h,x)=>Array.from({length:n},(_,i)=>new THREE.BoxGeometry(l,h,.04).translate(x,h/2+.08,0).rotateX(i/n*Math.PI*2));
// p: parts as [geometry, material]. c: glow colour (above 1 is brighter than white paper). s: size. spin: turns in flight.
const BODY={
  he:()=>[[cyl(.17,.17,.62,-.3),BRASS()],[cyl(.17,.03,.44,.23),mat(0x4e5a34)],[ring(.17,.025,0),mat(0xd9b13a)]],
  ap:()=>[[cone(.07,.5,1),mat(0xdfe6ea,0xbfe4ff,1.2)],[cyl(.07,.07,1.7,-.1),STEEL()],...fins(4,.35,.22,-.85).map(g=>[g,STEEL()])],
  cl:()=>[[cyl(.24,.24,.6,-.1),mat(0x5d6a38)],...[0,1,2,3,4,5].map(i=>[ball(.12,.3,Math.cos(i*1.047)*.17,Math.sin(i*1.047)*.17,2),mat(0xc9a227)]),[ball(.14,.42,0,0,2),mat(0xc9a227)]],
  mo:()=>[[cone(.3,.7,.5,5),STEEL()],[cyl(.24,.3,.7,-.2,5),mat(0x8a5a2c)],[ring(.29,.05,.1),DARK()],[ring(.27,.05,-.25),DARK()]],
  fi:()=>[[ball(.27,0,0,0,2),glow(0xff6a10,5)],[cyl(.12,.2,.5,-.4),DARK()],[ring(.27,.03,0),DARK()]],
  wa:()=>[[cyl(.13,.13,1.1,-.1),mat(0xe8c21c)],[cone(.13,.35,.62),DARK()],[ring(.135,.03,.1),DARK()],[ring(.135,.03,-.2),DARK()],...fins(4,.4,.32,-.5).map(g=>[g,DARK()])],
  ic:()=>[[ball(.26),glow(0x9fe4ff,1.6)],...[0,1,2,3,4,5].map(i=>[cone(.09,.6,.32,5).rotateY(i*1.05).rotateX(i),glow(0xdff6ff,.9)])],
  em:()=>[[ball(.17,0,0,0,2),glow(0x4fe8ff,6)],[ring(.3,.035),mat(0xb0672c)],[ring(.3,.035).rotateY(1.57),mat(0xb0672c)],[ring(.3,.035).rotateZ(1.57),mat(0xb0672c)]],
  ac:()=>[[ball(.26,0,0,0,2),glow(0x86ff1c,1.5)],[cyl(.28,.28,.12,-.24),DARK()],[cyl(.28,.28,.12,.24),DARK()]],
  li:()=>[[ball(.13,.3,0,0,2),glow(0xfff29a,8)],[cyl(.05,.05,.9,-.2),STEEL()],[ring(.2,.03,-.1),glow(0xffe95a,3)],[ring(.26,.03,-.4),glow(0xffe95a,3)]],
  ra:()=>[[cyl(.05,.05,2),glow(0x7fe0ff,8)]],
  qu:()=>[[ball(.3,0,0,0,2),mat(0x000000,0,0,0,1)],[ring(.44,.04),glow(0xa45cff,6)],[ring(.56,.025).rotateY(.7),glow(0xff7ad9,5)]],
  me:()=>[[cyl(.13,.13,.7,-.2),mat(0xb3261a)],[ball(.17,.24,0,0,2),glow(0xff2a14,7)],...fins(3,.3,.26,-.45).map(g=>[g,mat(0xf0ece0)])],
  bb:()=>[[ball(.36,0,0,0,2),mat(0xff4fa0,0xff2f8a,.7,0,.35)],[ring(.36,.05),mat(0xffffff,0xffffff,.4,0)]],
  fl:()=>[[ball(.32,0,0,0,2),mat(0xe9e4f5,0xb79cff,1.1,0,.5)],[ring(.52,.03).rotateY(1.2),glow(0xd9c2ff,3)]],
  vo:()=>[[ball(.38),mat(0x2a1a14,0xff3a00,.5,0,1)],[ball(.27,.12,.1,0),glow(0xff5a10,4)],[ball(.16,-.2,-.12,.18),glow(0xff8a20,5)]],
  tw:()=>[0,1,2,3].map(i=>[ring(.12+i*.09,.04,.3-i*.2),mat(0xcfd6d8,0x9fb4bb,.5,0)]),
  nu:()=>[[ball(.46,.3,0,0,2),mat(0x3c4a30)],[cyl(.3,.46,1.1,-.25),mat(0x3c4a30)],[ring(.47,.06,.3),mat(0xe8c21c,0xe8c21c,.4,0)],[ring(.44,.06,0),DARK()],...fins(4,.55,.5,-.8).map(g=>[g,mat(0xe8c21c)])],
  foe:()=>[[cyl(.13,.13,.6,-.3),DARK()],[cone(.13,.4,.2),glow(0xff3a14,5)]],
  ally:()=>[[cyl(.13,.13,.6,-.3),DARK()],[cone(.13,.4,.2),glow(0x59d8ff,4)]]};
// col: muzzle flash and glow. t: [colour, opacity, start size, end size, life, heat] for the trail.
const LOOK_CLASSIC={};
export const LOOK={
  he:{col:[4,2,.7],t:[[.6,.57,.52],.2,.2,.6,.7,0],core:[5,2.6,.8]},ap:{col:[3.4,4,5],t:[[.8,.95,1.1],.16,.1,.18,.35,0],core:[5,7,9],len:1.6},cl:{col:[4,3,.8],t:[[.72,.66,.3],.24,.24,.8,.7,0],core:[4,3,.6],spin:9},
  mo:{col:[3.4,1.6,.5],t:[[.36,.25,.15],.4,.3,.9,.9,0],spin:22},fi:{col:[6,1.8,.2],t:[[.07,.05,.04],.8,.36,.16,.34,1.4],smoke:1},wa:{col:[4,2.6,.5],t:[[.86,.84,.78],.34,.26,1,1.3,0],jet:[7,3.4,.8]},
  ic:{col:[1.4,3.4,5],t:[[.75,.95,1.1],.42,.22,.75,.9,0],core:[1.8,4.5,7],spin:5,bits:[1.6,2.6,3.4]},em:{col:[.8,4.4,5.4],t:[[.2,1.4,1.8],.3,.3,.1,.3,0],core:[1,7,9],spin:12,arc:1},ac:{col:[1.8,5,.4],t:[[.32,.85,.08],.5,.22,.55,.7,0],drip:[.4,1.1,.1]},
  li:{col:[5,5,1.6],t:[[1.6,1.5,.5],.3,.2,.06,.2,0],core:[8,7.5,2],arc:1},ra:{col:[1,4.5,7],t:[[.6,.9,1.1],.2,.2,.2,.2,0]},qu:{col:[3,.9,6],t:[[.16,.03,.32],.75,.5,.1,.7,0],core:[3.4,.7,7],spin:7},
  me:{col:[7,.9,.4],t:[[1.1,.16,.1],.5,.3,.9,1.2,0],core:[8,.8,.4]},bb:{col:[6,1,3],t:[[1.3,.35,.8],.4,.36,.2,.4,0],spin:14,size:1.5},fl:{col:[3.4,2.4,5.6],t:[[.8,.65,1.2],.3,.3,.9,1.1,0],bits:[2.4,1.8,4]},
  vo:{col:[6,1.4,.2],t:[[.09,.06,.05],.7,.4,1.1,1,.7],spin:6,smoke:1},tw:{col:[2.4,2.8,3],t:[[.7,.76,.8],.3,.3,1.4,1,0],spin:26,swirl:1},nu:{col:[7,4.6,1.4],t:[[.2,.19,.18],.6,.5,1.8,1.8,0],jet:[7,3.6,.9],size:1.7},
  foe:{col:[4,1.8,.6],t:[[.55,.4,.36],.2,.2,.5,.55,0],core:[7,1.1,.4]},ally:{col:[3,3,3],t:[[.5,.58,.62],.2,.2,.5,.55,0],core:[.9,4.6,7]}};
// Classic shells. Painted as the armies painted them, more or less: dark shot for armor, olive or grey for high
// explosive, pale grey for smoke. Each nation gets its own bands and tracer colour.
const BLK=()=>mat(0x1c1e20,0,0,.4,.45),band=(c,x,r=.165)=>[ring(r,.022,x),mat(c,0,0,0,.6)],base=c=>[ball(.09,-.62,0,0,2),glow(c,6)],copper=()=>[ring(.168,.03,-.42),mat(0xb5673a)];
const ogive=(r,l,x)=>X(new THREE.LatheGeometry([0,.25,.5,.75,1].map(t=>new THREE.Vector2(r*Math.sqrt(1-t*t)+.001,t*l)),16)).translate(x,0,0);
const NAT={us:{b:0xf2efe4,tr:0xff3a1c,he:0x55603a,heb:0xe2bd2e,wp:0x8d9494,wpb:0xe2bd2e},uk:{b:0xffffff,tr:0xff5a2a,he:0x6d6a3a,heb:0xb3261a,wp:0x7f8a86,wpb:0x2c5a3a},su:{b:0xb3261a,tr:0x8dff5a,he:0x6b7073,heb:0x24272a,wp:0x777c80,wpb:0x24272a}};
for(const[n,q]of Object.entries(NAT)){const T=new THREE.Color(q.tr),tr=[T.r*7+.6,T.g*7+.3,T.b*7],pale=[.9,.88,.84];
  Object.assign(BODY,{[n+'-apc']:()=>[[cyl(.16,.16,.8,-.2),BLK()],[n==='su'?cyl(.16,.09,.3,.35):ogive(.16,.55,.2),BLK()],band(q.b,.05),copper(),base(q.tr)],
    [n+'-ap']:()=>[[cyl(.14,.14,.8,-.2),STEEL()],[cone(.14,.6,.5),mat(0x8f979c)],band(q.b,-.05,.145),copper(),base(q.tr)],
    [n+'-core']:()=>[[cyl(.17,.17,.16,-.35),mat(0xa9b0b4)],[cyl(.17,.17,.16,.1),mat(0xa9b0b4)],[cyl(.075,.075,1,-.1),mat(0x3a3d42,0,0,.9,.2)],[cone(.075,.5,.62),mat(0xd7dde0)],base(q.tr)],
    [n+'-he']:()=>[[cyl(.165,.165,.72,-.22),mat(q.he)],[ogive(.165,.62,.14),mat(q.he)],[cyl(.05,.03,.14,.78),BRASS()],band(q.heb,-.02),copper()],
    [n+'-wp']:()=>[[cyl(.165,.165,.75,-.2),mat(q.wp)],[ogive(.165,.55,.17),mat(q.wp)],band(q.wpb,0),band(q.wpb,.12),copper()],
    [n+'-smk']:()=>[[cyl(.165,.165,.9,-.15),mat(q.wp)],[ogive(.165,.4,.3),mat(0x4b5052)],band(0xffffff,0),copper()],
    [n+'-can']:()=>[[cyl(.17,.17,.7),mat(0xa39a7c)]]});
  const smokeT=[[.62,.6,.56],.16,.16,.5,.6,0];
  Object.assign(LOOK_CLASSIC,{[n+'-apc']:{col:[5,2.4,.8],t:[tr.map(v=>v*.2),.4,.13,.04,.32,0],core:tr,len:1.5},[n+'-ap']:{col:[5,2.8,1.2],t:[tr.map(v=>v*.24),.5,.1,.03,.42,0],core:tr,len:2.2},
    [n+'-core']:{col:[5.4,4.4,2.8],t:[[1.2,1.25,1.3],.3,.07,.03,.5,0],core:[7,7,6.4],len:3.2},[n+'-he']:{col:[5.5,2,.5],t:smokeT},[n+'-wp']:{col:[5,3,1.4],t:[pale,.45,.2,.7,.9,0]},[n+'-smk']:{col:[4,2.2,1],t:[[.7,.71,.72],.5,.24,1,1.2,0]},[n+'-can']:{col:[6,3,1],t:smokeT}});}
BODY.pellet=BODY.pel=()=>[[ball(.05),glow(0xffb45a,3)]];LOOK_CLASSIC.pel={col:[4,2,.6],t:[[1.6,.9,.4],.35,.05,.02,.12,0]};
Object.assign(LOOK,LOOK_CLASSIC);
export const lookOf=w=>w.text?w.id:w.ally?'ally':'foe';
const geoCache={};
export function shellBody(id){const g=new THREE.Group();for(const[a,m]of geoCache[id]??=BODY[id]()){const q=new THREE.Mesh(a,m);q.castShadow=true;g.add(q);}g.userData.look=id;return g;}
// One step of trail behind a flying shell.
export function trail(fx,p,dt){const L=LOOK[p.look],[c,a,s0,s1,life,heat]=L.t,b=p.w.small?.7:1,x=p.x-p.vx*.012,y=p.y-p.vy*.012,z=p.z-p.vz*.012;
  if(L.spin){p.m.children.forEach(m=>m.rotation.x+=L.spin*dt);}
  if((p.tr-=dt)>0)return;p.tr=.014;
  fx.add({x,y,z,vx:rand(-.3,.3),vy:.3,vz:rand(-.3,.3),life:life*rand(.8,1.2),s0:s0*b,s1:s1*b,c,a,heat,drag:1,w:.6,trail2:1});
  if(L.core)fx.add({x:p.x-p.vx*.004,y:p.y-p.vy*.004,z:p.z-p.vz*.004,vx:p.vx*.5,vy:p.vy*.5,vz:p.vz*.5,life:.09,s0:.25*b,s1:.05,c:L.core,a:1,str:.13*(L.len||1),drag:0});
  if(!p.w.small&&p.o&&(p.n2=(p.n2||0)+1)%2)fx.add({x,y,z,vx:rand(-.12,.12),vy:.12,vz:rand(-.12,.12),life:rand(.9,1.5),s0:.1,s1:.42,c:[.72,.7,.66],a:.2,drag:1,w:.5});
  if(L.jet){fx.add({x,y,z,vx:-p.vx*.1,vy:-p.vy*.1,vz:-p.vz*.1,life:.1,s0:.42,s1:.1,c:[.3,.1,.05],a:1,heat:1.3});}
  if(L.smoke&&Math.random()<.5)fx.smoke(x,y,z,.7,1.1,.06,.35,.7);
  if(L.bits)fx.add({x,y,z,vx:rand(-2.5,2.5),vy:rand(-2,2),vz:rand(-2.5,2.5),life:rand(.4,.9),s0:.07,s1:.02,c:L.bits,a:1,str:.4,g:3,drag:1});
  if(L.drip)for(let i=0;i<2;i++)fx.add({x,y,z,vx:rand(-1,1),vy:rand(-1,1),vz:rand(-1,1),life:rand(.5,1),s0:.1,s1:.05,c:L.drip,a:.95,str:.3,g:14,drag:.4});
  if(L.arc)for(let i=0;i<2;i++)fx.add({x:p.x,y:p.y,z:p.z,vx:rand(-16,16),vy:rand(-16,16),vz:rand(-16,16),life:.09,s0:.05,s1:.02,c:L.col,a:1,str:1.6,drag:2});
  if(L.swirl)for(let i=0;i<2;i++){const q=p.t*30+i*3.14;fx.add({x,y:y+Math.cos(q)*.7,z:z+Math.sin(q)*.7,vx:0,vy:-Math.sin(q)*4,vz:Math.cos(q)*4,life:.6,s0:.2,s1:.5,c:[.75,.8,.84],a:.35,drag:1});}}
// The blast at the end of the barrel: a flash, a tongue of flame, two side jets from the muzzle brake,
// a rolling smoke ring and dust kicked up off the ground. Colour follows the shell.
export function barrelBlast(fx,id,x,y,z,dx,dy,dz,s=1,k=1,own=1){const L=LOOK[id],c=L.col,h=Math.hypot(dx,dz)||1,sx=-dz/h,sz=dx/h,F=fx,warm=c[0]>c[2];
  F.light(x+dx,y,z+dz,420*s*own,new THREE.Color(c[0],c[1],c[2]).multiplyScalar(1/Math.max(...c)).getHex());F.shock(x,y,z,1.7*s);
  F.add({x:x+dx*.5,y:y+dy*.5,z:z+dz*.5,vx:0,vy:0,vz:0,life:.06,s0:1*s*own,s1:1.4*s*own,c,a:.6*own,str:.0001,drag:0});
  // The bloom: one white-hot flash, then a ball of burning powder that rolls forward, swells and goes out in dark smoke.
  F.add({x:x+dx*1.1,y:y+dy*1.1,z:z+dz*1.1,vx:dx*6,vy:dy*6,vz:dz*6,life:.07,s0:2.3*s*own,s1:3.6*s*own,c:c.map(v=>v*.3),a:.42*own,str:.0001,drag:0});
  // A long tongue of flame down the line of the barrel, and two shorter ones out of the sides of the brake
  for(const[e,l,n]of[[0,1,3],[1,.42,2],[-1,.42,2]])for(let i=0;i<n;i++){const u=e?sx*e*.9+dx*.3:dx,q=e?sz*e*.9+dz*.3:dz,f=rand(26,40)*l*s;F.add({x:x+u*.8*l,y:y+dy*.6,z:z+q*.8*l,vx:u*f+rand(-1,1),vy:(e?.05:dy)*f+rand(-1,1),vz:q*f+rand(-1,1),life:rand(.09,.14),s0:.75*s*own*(e?.7:1),s1:.3,c:c.map(v=>v*.55),a:.8*own,str:.11,drag:3});}
  for(let i=0;i<13;i++){const u=i/12,f=(5+u*30)*s,w=rand(-1,1)*(1-u*.55)*5*s,v=rand(-1,1)*(1-u*.55)*4.2*s;F.add({x:x+dx*u*2.2*s,y:y+dy*u*2.2*s,z:z+dz*u*2.2*s,vx:dx*f+sx*w,vy:dy*f+v+.8,vz:dz*f+sz*w,life:rand(.16,.36),s0:rand(.5,.85)*s*own,s1:rand(1.3,2.1)*(1.15-u*.5)*s*own,c:warm?[.07,.055,.045]:c.map(v=>v*.35),a:.95*own,heat:warm?rand(1.05,1.55):0,cool:1,drag:5.5});}
  for(let i=0;i<13;i++){const u=i/12,f=(3+u*17)*s;F.add({x:x+dx*(.6+u*1.6),y:y+dy*(.6+u*1.6),z:z+dz*(.6+u*1.6),vx:dx*f+rand(-2.4,2.4),vy:dy*f+rand(-.4,2.2),vz:dz*f+rand(-2.4,2.4),life:rand(1.3,2.7),s0:.7*s*own,s1:rand(2.2,3.6)*s,c:[.42,.4,.37],a:.4*k*own,drag:3.1,w:1.1});}
  for(let i=0;i<9;i++){const f=rand(8,46)*s,w=rand(-1.6,1.6);F.add({x:x+dx*i*.13*s,y:y+dy*i*.13*s,z:z+dz*i*.13*s,vx:dx*f+sx*w,vy:dy*f+rand(-1.2,1.2),vz:dz*f+sz*w,life:rand(.07,.2),s0:rand(.26,.55)*s*own,s1:.1,c:warm?[.2,.1,.05]:c.map(v=>v*.5),a:.85*own,heat:warm?1.25:0,str:warm?0:.02,drag:4});}
  for(const e of[-1,1])for(let i=0;i<4;i++){const f=rand(6,20)*s*e;F.add({x,y,z,vx:sx*f+dx*3,vy:rand(-.6,.9),vz:sz*f+dz*3,life:rand(.07,.16),s0:.3*s*own,s1:.08,c:warm?[.2,.1,.05]:c.map(v=>v*.5),a:.8*own,heat:warm?1.2:0,str:warm?0:.02,drag:5});}
  // Star-shaped flash and powder still burning as it leaves the barrel
  for(let i=0;i<7;i++){const a=i/7*6.283+rand(.4),q=rand(16,30)*s,u=Math.cos(a)*q;F.add({x:x+dx*.3,y,z:z+dz*.3,vx:dx*q*.7+sx*u,vy:dy*q*.7+Math.sin(a)*q,vz:dz*q*.7+sz*u,life:.06,s0:.26*s,s1:.05,c:c.map(v=>v*1.2),a:.9,str:.07,drag:2});}
  for(let i=0;i<12;i++){const f=rand(20,55)*s;F.add({x:x+dx,y:y+dy,z:z+dz,vx:dx*f+rand(-4,4),vy:dy*f+rand(-2,4),vz:dz*f+rand(-4,4),life:rand(.15,.5),s0:.05,s1:.02,c:[5,2.4,.7],a:1,str:.5,g:9,drag:2.2});}
  F.spark(x+dx,y+dy,z+dz,7,15,warm?1.1:0);
  for(let i=0;i<16;i++){const a=i/16*6.283,r=rand(5,9)*s,u=Math.cos(a)*r,v=Math.sin(a)*r,f=rand(7,15)*s;F.add({x:x+dx*.8,y:y+dy*.8,z:z+dz*.8,vx:dx*f+sx*u,vy:dy*f+v,vz:dz*f+sz*u,life:rand(.7,1.5),s0:.35*s,s1:1.7*s,c:[.56,.53,.49],a:.34*k*own,drag:4.2,w:1});}
  for(let i=0;i<9;i++)F.later.push({t:.12+i*.09,f:()=>F.add({x:x+rand(-.1,.1),y:y+.05,z:z+rand(-.1,.1),vx:dx*.8,vy:rand(.5,1.1),vz:dz*.8,life:rand(.8,1.5),s0:.12,s1:.6,c:[.66,.64,.6],a:.25*k,drag:.8,w:1})});
  const g=F.ter.at(x,z);if(y-g<4.5)for(let i=0;i<22;i++){const a=i/22*6.283,v=rand(6,15)*s;F.add({x:x+Math.cos(a)*.8,y:g+.3,z:z+Math.sin(a)*.8,vx:Math.cos(a)*v,vy:rand(.3,1.3),vz:Math.sin(a)*v,life:rand(.9,2),s0:.7*s,s1:2.7*s,c:F.dustC.map(q=>q*.85),a:.42*k,drag:2.8,w:.6});}}
// Launch sounds of the made-up shells, added on top of the gun's own blast. A real shell has a type and needs no more
// than the recorded gun.
export function launch(S,id,x,z,type){if(type)return;const q=S.place(x,z),v=q.v,n=(a,b,l,g,t='bandpass',r=1,d=0)=>S.noise(a,b,l,v*g,t,r,d,q),o=(a,b,l,g,t='sine',d=0,at)=>S.tone(a,b,l,v*g,t,d,q,at);
  const go={he(){},hx(){o(92,40,.35,.35);},apc(){n(5200,2200,.22,.2,'highpass');},sol(){n(6400,3000,.22,.22,'highpass');o(2100,1100,.16,.05,'triangle');},core(){n(9000,5200,.34,.36,'highpass',.6);o(3600,1500,.24,.09,'triangle');},wp(){n(4200,900,.5,.2);},smk(){n(900,240,.6,.3,'lowpass');},can(){for(let i=0;i<8;i++)n(5200-i*300,1500,.04,.16,'bandpass',4,.02+i*.02);},ap(){n(9000,5200,.35,.4,'highpass',.6);o(3400,1300,.28,.1,'triangle');},cl(){for(let i=0;i<6;i++)n(3600-i*260,1400,.05,.16,'bandpass',5,.05+i*.045);},mo(){o(120,48,.5,.5,'square');n(500,140,.6,.4,'lowpass');},
    fi(){n(500,2400,.5,.45);n(2600,260,1.2,.35,'lowpass',.7,.12);},wa(){S.rocket(x,z);for(let i=0;i<3;i++)o(1500,1500,.05,.07,'square',.12+i*.1);},ic(){[2093,2637,3136,4186].forEach((f,i)=>o(f,f*.97,.5,.07,'sine',i*.05));n(8000,5000,.6,.14,'highpass');},
    em(){o(70,900,.35,.2,'sawtooth');for(let i=0;i<4;i++)n(5200,2600,.04,.2,'bandpass',7,.1+i*.07);},ac(){for(let i=0;i<5;i++)o(rand(260,420),rand(120,180),.12,.17,'sine',i*.07);n(3200,1100,.7,.16);},li(){for(let i=0;i<7;i++)n(rand(5000,9000),1800,.04,.34,'highpass',.6,i*.045);o(60,60,.5,.16,'sawtooth');},
    ra(){o(180,3600,.16,.2,'sawtooth');n(9000,900,.5,.4,'highpass',.5,.1);},qu(){o(30,210,.9,.42,'sawtooth',0,.6);o(420,60,.9,.2,'sine',.3);},me(){for(let i=0;i<4;i++)o(1250,1250,.07,.11,'square',i*.13);o(300,1100,.7,.12,'triangle',.1);},
    bb(){o(180,640,.16,.34);o(640,220,.18,.26,'sine',.15);o(260,820,.14,.2,'sine',.32);},fl(){o(220,1320,1.1,.2,'sine',0,.3);o(330,1980,1.1,.1,'triangle',.08,.3);},vo(){o(58,34,1.4,.6);n(240,60,1.5,.55,'lowpass');},tw(){n(260,1500,.8,.42,'bandpass',3);n(1500,300,1,.36,'bandpass',3,.6);},
    nu(){S.boom(x,9,z);o(70,26,1.8,.7);o(700,240,2.2,.14,'triangle',.25,.5);}}[id];go?.();}
