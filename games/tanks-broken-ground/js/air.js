// Air support you mark from the tank: a strike group of three that crosses over the mark twice, one bomb each time, and a
// swarm of fighters that sweeps it twice with cannon and rockets. The planes, the paths they fly and what they shoot at.
import {pull} from './nations.js';
import {hasPlane,flyer} from './garage.js';
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {strip} from './vehicles.js';
import {clamp,smooth,rand,pick} from './core.js';
import {E} from './game.js';
import {G} from './weapons.js';
const PI=Math.PI,TAU=PI*2;
// cost: how much of the air raid bar each kind uses up. R: size of the marking ring.
export const KINDS=[{id:'bomber',name:'Bomber',cost:1},{id:'strike',name:'Strike',long:'Strike group',cost:.7,R:12,c:[.95,.3,.04]},{id:'fight',name:'Fighters',long:'Fighters',cost:.4,R:17,c:[.4,.12,.55]}];
// Which planes come: [strike group, fighters]
const WING={raseiniai:['il2','i16'],stalingrad:['il2','yak'],prokhorovka:['il2','yak'],zossen:['il2','yak'],alamein:['hurricane','p40'],kasserine:['hurricane','p40'],hill112:['typhoon','spitfire'],nijmegen:['typhoon','spitfire'],peleliu:['f4u','f6f'],arras:['hurricane','hurricane'],villers:['typhoon','spitfire']};
export const planesFor=m=>WING[m.id]||['p47','p51'];
Object.assign(WING,pull('wing'));
const NAME={il2:'Il-2',i16:'I-16',yak:'Yak',hurricane:'Hurricane',p40:'Kittyhawk',typhoon:'Typhoon',spitfire:'Spitfire',f4u:'Corsair',f6f:'Hellcat',p47:'Thunderbolt',p51:'Mustang',karas:'PZL.23 Karaś',p11:'PZL P.11',ki27:'Ki-27',ki30:'Ki-30',fokker:'Fokker D.XXI',i16cn:'I-16',d520:'D.520',c202:'C.202',sm79:'SM.79',b25:'B-25',beau:'Beaufighter',p38:'P-38',ki43:'Ki-43',zero:'Zero',val:'Val',bf109:'Bf 109',fw190:'Fw 190',hs129:'Hs 129'};
export const planeName=k=>NAME[k];
// ---- shapes ----
// A skin stretched over oval ribs: [x, height, half height, half width]
function loft(ribs,n=12){const p=[],ix=[];for(const[x,y,a,b]of ribs)for(let i=0;i<n;i++){const t=i/n*TAU;p.push(x,y+Math.cos(t)*a,Math.sin(t)*b);}
  for(let r=0;r<ribs.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;ix.push(a,a+n,b,b,a+n,b+n);}
  for(const[r,f]of[[0,1],[ribs.length-1,-1]]){const c=p.length/3;p.push(ribs[r][0],ribs[r][1],0);for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;f>0?ix.push(c,a,b):ix.push(c,b,a);}}
  return shape(p,ix);}
function shape(p,ix){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const q=g.toNonIndexed();let s=0;const A=q.attributes.position,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();for(let i=0;i<A.count;i+=3){a.fromBufferAttribute(A,i);b.fromBufferAttribute(A,i+1);c.fromBufferAttribute(A,i+2);s+=a.dot(b.cross(c));}
  if(s<0){const o=g.index.array;for(let i=0;i<o.length;i+=3){const t=o[i];o[i]=o[i+1];o[i+1]=t;}}g.computeVertexNormals();return strip(g);}
// A wing, tail plane or fin: stations of [out along the span, leading edge x, chord, y, thickness]. up: a fin instead.
const FOIL=[[0,0],[.08,.5],[.3,.62],[.65,.4],[1,0],[.65,-.28],[.3,-.4],[.08,-.32]];
function wing(st,up){const p=[],ix=[],n=FOIL.length;for(const[z,x,c,y,t]of st)for(const[u,v]of FOIL)up?p.push(x-u*c,y+z,v*t*c*.8):p.push(x-u*c,y+v*t*c,z);for(let r=0;r<st.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n);}for(const r of[0,st.length-1]){const c=r*n;for(let i=1;i<n-1;i++)r?ix.push(c,c+i,c+i+1):ix.push(c,c+i+1,c+i);}return shape(p,ix);}
const mirror=st=>st.map(([z,...o])=>[-z,...o]);
const C=h=>new THREE.Color(h);
// Colour a shape: darker above, pale below, with soft camouflage patches.
function tint(g0,top,low,camo){const g=strip(g0),P=g.attributes.position,N=g.attributes.normal,a=new Float32Array(P.count*3),c=new THREE.Color();for(let i=0;i<P.count;i++){const k=Math.sin(P.getX(i)*1.3+Math.sin(P.getZ(i)*1.1)*1.6)+Math.sin(P.getZ(i)*.9+2);c.copy(camo&&k>.35?camo:top);if(low&&N.getY(i)<-.25)c.copy(low);c.toArray(a,i*3);}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
const star=(r,inner=.4)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,q=i%2?r*inner:r;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q);}return new THREE.ShapeGeometry(s);},disc=r=>new THREE.CircleGeometry(r,20),bar=(w,h)=>new THREE.PlaneGeometry(w,h);
// Markings as flat shapes facing +z, nearest last: [shape, colour]
const MARK={none:()=>[],jp:r=>[[disc(r*1.05),0xa8241c]],pl:r=>[[bar(r*.98,r*.98).translate(-r*.5,r*.5,0),0xe8e4da],[bar(r*.98,r*.98).translate(r*.5,r*.5,0),0xa8241c],[bar(r*.98,r*.98).translate(-r*.5,-r*.5,0),0xa8241c],[bar(r*.98,r*.98).translate(r*.5,-r*.5,0),0xe8e4da]],cn:r=>[[disc(r*1.1),0x20386e],[star(r*1.02),0xe8e8e0],[disc(r*.52),0xe8e8e0]],us:r=>[[bar(r*4.2,r*.95),0x1c2a44],[disc(r*1.12),0x1c2a44],[bar(r*3.8,r*.56),0xe8e8e0],[disc(r),0x1c2a44],[star(r*.98),0xe8e8e0]],us42:r=>[[disc(r),0x1c2a44],[star(r*.98),0xe8e8e0]],uk:r=>[[disc(r*1.12),0xc9a83a],[disc(r),0x1c2a50],[disc(r*.62),0xe4e2d8],[disc(r*.4),0x9c2a22]],su:r=>[[star(r*1.12),0xe8e2d4],[star(r),0xb5211a]]};
// f: fuselage ribs. w: wing stations. t: tail plane. v: fin. cab: canopy ribs. nose: radial engine or spinner.
const SPEC={
  // Light shapes for air forces that only fly in one battle each
  karas:{m:'pl',top:0x5a5b38,low:0x8fa3ae,f:[[3.2,0,.62,.6],[2.2,-.04,.74,.64],[.4,0,.78,.56],[-1.6,.08,.6,.42],[-3.8,.18,.32,.22],[-5.6,.26,.13,.08]],w:[[.3,1.4,2.9,-.4,.17],[2.6,1.3,2.6,-.36,.15],[6,.8,1.6,0,.12],[7.2,.35,.8,.1,.1]],t:[2.3,-4.2,1.4],v:[1.6,-4.1,1.6],cab:[[1,.74,.02,.05],[.5,1.1,.26,.28],[-1.2,1.05,.24,.26],[-2.2,.66,.04,.1]],pods:1,blades:3,rad:.64,guns:1},
  p11:{m:'pl',top:0x5a5b38,low:0x8fa3ae,f:[[2.6,0,.6,.58],[1.8,0,.62,.58],[.4,.02,.58,.48],[-1.2,.06,.46,.34],[-2.8,.12,.26,.18],[-4.1,.18,.11,.07]],w:[[.3,1.1,1.5,.34,.12],[1.4,1.2,2,.8,.13],[4,.9,1.7,.72,.11],[5.2,.5,.9,.7,.09]],t:[1.6,-3,1.15],v:[1.2,-2.9,1.25],cab:[[.2,.56,.02,.05],[-.1,.78,.18,.2],[-.6,.76,.16,.18],[-1.2,.5,.03,.08]],pods:1,blades:2,rad:.6,guns:2},
  ki27:{m:'jp',top:0x8a8c76,low:0xa3a594,f:[[2.8,0,.56,.54],[1.9,0,.6,.56],[.5,.02,.58,.44],[-1.2,.08,.44,.32],[-2.9,.14,.24,.16],[-4.3,.2,.1,.07]],w:[[.3,1.2,2.2,-.36,.14],[2.4,1,1.9,-.28,.12],[4.6,.65,1.3,-.1,.1],[5.5,.35,.7,-.02,.08]],t:[1.7,-3.1,1.1],v:[1.2,-3,1.35],cab:[[.6,.54,.02,.05],[.2,.88,.22,.24],[-.6,.86,.2,.22],[-1.3,.5,.03,.08]],pods:1,blades:2,rad:.56,guns:1},
  ki30:{m:'jp',top:0x6a6f4e,camo:0x5b4a34,low:0xa3a594,f:[[3.3,0,.6,.58],[2.3,-.02,.68,.6],[.4,.02,.68,.5],[-1.8,.1,.52,.38],[-3.8,.18,.3,.2],[-5.2,.24,.12,.08]],w:[[.3,1.4,2.7,-.1,.16],[2.6,1.2,2.4,-.04,.14],[5.8,.75,1.5,.14,.11],[7,.3,.7,.2,.09]],t:[2.1,-3.9,1.3],v:[1.5,-3.8,1.5],cab:[[1,.64,.02,.05],[.5,1,.24,.26],[-1.4,.96,.22,.24],[-2.2,.58,.03,.08]],pods:1,blades:3,rad:.62,guns:1},
  fokker:{m:'none',top:0x4c5a40,low:0x9aa3a6,f:[[2.9,0,.58,.56],[2,0,.64,.58],[.5,.02,.62,.46],[-1.2,.08,.48,.34],[-3,.14,.26,.18],[-4.4,.2,.11,.07]],w:[[.3,1.2,2.3,-.4,.15],[2.4,1,2,-.32,.13],[4.6,.65,1.3,-.12,.1],[5.5,.35,.7,-.04,.08]],t:[1.7,-3.2,1.1],v:[1.25,-3.1,1.35],cab:[[.7,.58,.02,.05],[.25,.92,.23,.25],[-.5,.9,.21,.23],[-1.3,.54,.03,.08]],pods:1,blades:3,rad:.58,guns:2},
  p47:{m:'us',top:0x5d6048,low:0x9a9d98,f:[[3.4,0,.72,.7],[2.4,-.05,.86,.76],[.6,-.05,.88,.62],[-1.6,.05,.66,.45],[-3.6,.16,.36,.24],[-5.6,.26,.14,.08]],w:[[.3,1.5,2.9,-.45,.16],[2.6,1.42,2.7,-.3,.14],[5,.95,1.9,-.12,.12],[6.1,.35,.9,-.04,.1]],t:[1.95,-3.9,1.5],v:[1.75,-3.75,1.9],cab:[[1,.75,.02,.05],[.4,1.08,.24,.27],[-.4,1.08,.24,.27],[-1.2,.72,.03,.08]],blades:4,rad:.72,guns:4,rail:1},
  p51:{m:'us',top:0x74786f,low:0xa3a6a2,f:[[3.6,.05,.3,.28],[2.6,0,.5,.42],[.8,0,.62,.46],[-1.4,.06,.52,.38],[-3.6,.14,.3,.2],[-5.4,.2,.13,.08]],w:[[.3,1.4,2.6,-.42,.15],[1.4,1.05,2.25,-.36,.14],[5.2,.62,1.25,-.02,.11],[5.5,.5,.95,0,.1]],t:[1.95,-3.9,1.15],v:[1.5,-3.8,1.55],cab:[[.8,.58,.02,.05],[.25,.9,.24,.25],[-.5,.88,.22,.24],[-1.4,.55,.03,.08]],scoop:[-.9,-.62,.3],blades:4,guns:3},
  typhoon:{m:'uk',top:0x4c5446,camo:0x5d646a,low:0x8d959b,stripes:1,f:[[3.3,.02,.36,.34],[2.3,-.05,.66,.5],[.6,0,.68,.52],[-1.6,.06,.5,.4],[-3.8,.16,.3,.2],[-5.4,.24,.13,.08]],w:[[.3,1.4,2.9,-.42,.17],[2.2,1.3,2.6,-.5,.16],[5.4,.7,1.5,-.1,.12],[6.2,.3,.8,0,.1]],t:[2,-3.9,1.35],v:[1.6,-3.8,1.7],cab:[[.9,.62,.02,.05],[.3,.98,.26,.27],[-.4,.96,.24,.26],[-1.2,.6,.03,.08]],scoop:[2.35,-.68,.44],blades:4,guns:2,cannon:1,rail:1},
  spitfire:{m:'uk',top:0x4c5446,camo:0x5d646a,low:0x8d959b,stripes:1,f:[[3.4,.04,.28,.27],[2.3,0,.48,.38],[.6,.02,.52,.42],[-1.4,.08,.44,.34],[-3.5,.17,.25,.18],[-5.1,.24,.1,.07]],w:[[.3,1.2,2.5,-.36,.13],[1.8,1.22,2.45,-.25,.12],[3.4,1.02,2.05,-.12,.1],[4.7,.62,1.35,-.02,.09],[5.6,.05,.4,.05,.08]],t:[1.6,-3.8,1.1],v:[1.3,-3.8,1.35],cab:[[.7,.5,.02,.05],[.2,.8,.22,.23],[-.45,.78,.2,.22],[-1.1,.5,.03,.07]],scoop:[.1,-.42,.16,1.9],blades:4,guns:2,cannon:1},
  hurricane:{m:'uk',top:0x9a8455,camo:0x5f4d33,low:0x7f9aa6,f:[[3,.02,.3,.29],[2.2,-.02,.54,.42],[.6,.04,.66,.46],[-1.4,.12,.55,.36],[-3.4,.16,.3,.2],[-4.9,.2,.12,.08]],w:[[.3,1.4,2.6,-.42,.19],[1.4,1.36,2.55,-.42,.18],[4.8,.85,1.5,-.1,.13],[6,.35,.7,.02,.1]],t:[1.7,-3.5,1.3],v:[1.35,-3.4,1.5],cab:[[.7,.66,.02,.05],[.2,1,.26,.26],[-.5,1,.24,.25],[-1.3,.68,.04,.1]],scoop:[-.3,-.72,.28],blades:3,guns:2,cannon:1},
  p40:{m:'us42',top:0x9a8058,camo:0x5d5a3c,low:0x8fa0a6,f:[[3.4,.12,.28,.27],[2.7,-.06,.6,.42],[1.2,-.02,.62,.46],[-1.2,.06,.5,.38],[-3.4,.14,.28,.2],[-4.9,.2,.11,.08]],w:[[.3,1.3,2.7,-.44,.16],[2.4,1.12,2.3,-.32,.14],[4.8,.75,1.5,-.12,.11],[5.7,.3,.7,-.04,.1]],t:[1.95,-3.5,1.3],v:[1.35,-3.4,1.6],cab:[[.8,.55,.02,.05],[.2,.88,.24,.25],[-.7,.86,.22,.24],[-1.6,.5,.04,.12]],scoop:[2.6,-.52,.38],blades:3,guns:3,teeth:1},
  f4u:{m:'us',top:0x24374c,low:0x8f979b,f:[[3.7,0,.64,.62],[2.7,0,.7,.66],[.4,.02,.68,.56],[-1.8,.06,.52,.4],[-3.8,.12,.32,.22],[-5.4,.16,.12,.08]],w:[[.3,1.3,2.7,-.35,.16],[1.7,1.3,2.6,-.95,.15],[4.6,1,1.9,-.25,.12],[6.1,.4,.9,.08,.1]],t:[2.2,-3.9,1.35],v:[1.6,-3.5,1.7],cab:[[-.1,.62,.02,.05],[-.6,.96,.25,.26],[-1.3,.92,.22,.24],[-2.1,.55,.03,.08]],blades:3,rad:.62,guns:3,rail:1},
  f6f:{m:'us',top:0x24374c,low:0x8f979b,f:[[3.2,-.02,.66,.64],[2.2,-.05,.8,.7],[.4,0,.84,.6],[-1.6,.08,.6,.42],[-3.5,.16,.34,.24],[-5,.2,.13,.08]],w:[[.3,1.4,2.8,-.4,.16],[1.6,1.3,2.7,-.42,.15],[5.2,.85,1.7,-.02,.11],[6.2,.4,.9,.08,.1]],t:[2.2,-3.5,1.4],v:[1.55,-3.4,1.7],cab:[[.7,.76,.02,.05],[.2,1.1,.25,.27],[-.5,1.08,.23,.25],[-1.3,.7,.04,.1]],blades:3,rad:.64,guns:3,rail:1},
  il2:{m:'su',top:0x4d5a3c,camo:0x6e6146,low:0x8ea2ae,f:[[3.7,.02,.32,.3],[2.8,0,.6,.5],[.6,.05,.66,.54],[-1.6,.1,.54,.42],[-3.8,.18,.3,.22],[-5.5,.24,.13,.08]],w:[[.3,1.4,3,-.38,.17],[1.9,1.4,3,-.4,.16],[5.8,.85,1.7,.02,.12],[7,.35,.8,.14,.1]],t:[2.2,-4,1.4],v:[1.45,-3.9,1.6],cab:[[1.1,.66,.02,.05],[.5,1,.26,.27],[-.9,1,.26,.27],[-2,.66,.04,.12]],pods:1,blades:3,guns:2,cannon:1,rail:1},
  yak:{m:'su',top:0x56603f,camo:0x3a4230,low:0x8ea2ae,f:[[3.2,.05,.27,.26],[2.3,-.02,.48,.38],[.6,0,.5,.4],[-1.4,.06,.42,.33],[-3.3,.14,.25,.18],[-4.8,.2,.1,.07]],w:[[.3,1.2,2.4,-.38,.14],[2.4,.95,1.95,-.26,.13],[4.4,.65,1.3,-.1,.11],[5,.35,.7,-.04,.1]],t:[1.6,-3.4,1.05],v:[1.25,-3.4,1.4],cab:[[.7,.5,.02,.05],[.2,.8,.22,.23],[-.5,.78,.2,.22],[-1.3,.48,.03,.08]],scoop:[-.6,-.5,.22],blades:3,guns:1,cannon:1},
  i16:{m:'su',top:0x4f5b3c,low:0x8ea2ae,f:[[2,0,.62,.62],[1.1,0,.7,.7],[-.4,.03,.62,.56],[-1.9,.08,.42,.34],[-3.3,.12,.16,.1]],w:[[.4,1.1,2.1,-.3,.15],[2.2,.85,1.75,-.24,.13],[4,.35,1.05,-.14,.11],[4.5,.05,.45,-.1,.1]],t:[1.6,-2.4,1],v:[1.2,-2.2,1.4],cab:[[.3,.6,.02,.05],[0,.82,.2,.22],[-.7,.72,.2,.24],[-1.9,.42,.05,.12]],blades:2,rad:.6,guns:2},
  i16cn:{m:'cn',top:0x4f5b3c,low:0x8ea2ae,f:[[2,0,.62,.62],[1.1,0,.7,.7],[-.4,.03,.62,.56],[-1.9,.08,.42,.34],[-3.3,.12,.16,.1]],w:[[.4,1.1,2.1,-.3,.15],[2.2,.85,1.75,-.24,.13],[4,.35,1.05,-.14,.11],[4.5,.05,.45,-.1,.1]],t:[1.6,-2.4,1],v:[1.2,-2.2,1.4],cab:[[.3,.6,.02,.05],[0,.82,.2,.22],[-.7,.72,.2,.24],[-1.9,.42,.05,.12]],blades:2,rad:.6,guns:2}};
let skin,blur;const cache={};
const prop=(r,n)=>{const gs=[];for(let i=0;i<n;i++){const g=strip(new THREE.BoxGeometry(.05,r,.12).translate(0,r/2,0).rotateX(i/n*TAU));gs.push(tint(g,C(0x1a1a18)));}return mergeGeometries(gs);};
function model(k){if(cache[k])return cache[k];const S=SPEC[k],top=C(S.top),low=C(S.low),camo=S.camo&&C(S.camo),L=[],add=(g,c=top,l,m)=>L.push(tint(g,c,l,m)),dark=C(0x191a1b),nose=S.f[0][0];
  add(loft(S.f),top,low,camo);for(const st of[S.w,mirror(S.w)])add(wing(st),top,low,camo);
  const[tw,tx,tc]=S.t,ts=[[0,tx+.1,tc*1.15,.22,.09],[tw*.75,tx-.2,tc*.85,.24,.08],[tw,tx-.45,tc*.4,.25,.07]];for(const st of[ts,mirror(ts)])add(wing(st),top,low,camo);const[vh,vx,vc]=S.v;add(wing([[0,vx+.3,vc*1.2,.2,.09],[vh*.75,vx-.35,vc*.75,.2,.08],[vh,vx-.7,vc*.32,.2,.07]],1),top,null,camo);
  // The canopy with its frames
  add(loft(S.cab.map(([x,y,a,b])=>[x,y-.18,a+.1,b]),10),C(0x24343d));for(const[x,y,a,b]of S.cab.slice(1,3))add(loft([[x+.03,y-.18,a+.115,b+.015],[x-.03,y-.18,a+.115,b+.015]],10),top);
  // Engine: a round cowling with cylinders in it, or a pointed spinner with exhaust stubs down both sides
  if(S.rad){add(new THREE.CircleGeometry(S.rad*.88,20).rotateY(PI/2).translate(nose+.012,S.f[0][1],0),dark);for(let i=0;i<9;i++){const a=i/9*TAU;add(new THREE.BoxGeometry(.08,S.rad*.5,.13).translate(nose+.04,S.rad*.5,0).rotateX(a),C(0x4a4a46));}add(loft([[nose+.42,0,.03,.03],[nose+.28,0,.16,.16],[nose,0,.22,.22]],10),dark);}
  else{const r=S.f[0][2];add(loft([[nose+.75,S.f[0][1],.02,.02],[nose+.5,S.f[0][1],r*.55,r*.55],[nose+.2,S.f[0][1],r*.9,r*.9],[nose-.02,S.f[0][1],r,r]],12),S.m==='su'?C(0xa8281e):S.m==='uk'?C(0xa7aca6):dark);for(const s of[-1,1])for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.2,.08,.12).translate(nose-1.05-i*.24,.22,s*(S.f[1][3]-.02)),C(0x4a3024));}
  // Radiator scoop with a dark mouth, or one under each wing
  if(S.scoop){const[x,y,r,z=0]=S.scoop;for(const s of z?[-1,1]:[1]){add(loft([[x+.45,y,r*.8,r],[x,y-.02,r,r*1.05],[x-1.1,y+.12,r*.35,r*.7]],10).translate(0,0,z*s),low);add(new THREE.CircleGeometry(r*.78,12).rotateY(PI/2).translate(x+.462,y,z*s),dark);}}
  if(S.teeth)for(const s of[-1,1])for(let i=0;i<6;i++)add(new THREE.ConeGeometry(.07,.2,4).rotateX(i%2?PI:0).translate(nose-.25-i*.13,-.36+(i%2?.08:-.08),s*(.33+i*.012)),C(0xe9e6da));
  // Wheel pods, gun barrels, rocket rails with rockets, tail stripes
  if(S.pods)for(const s of[-1,1])add(loft([[1.75,-.62,.04,.04],[1.2,-.66,.26,.24],[-.2,-.66,.26,.24],[-1.5,-.56,.05,.05]],8).translate(0,0,s*2),top,low);
  const at=z=>{const w=S.w;for(let i=1;i<w.length;i++)if(z<=w[i][0]){const u=(z-w[i-1][0])/(w[i][0]-w[i-1][0]);return[1,2,3,4].map(j=>w[i-1][j]+(w[i][j]-w[i-1][j])*u);}return w[w.length-1].slice(1);};
  for(const s of[-1,1])for(let i=0;i<S.guns;i++){const z=2.3+i*(S.cannon?.5:.24),q=at(z),l=S.cannon?.8:.32;add(new THREE.CylinderGeometry(S.cannon?.045:.03,S.cannon?.06:.03,l,6).rotateZ(-PI/2).translate(q[0]+l*.4,q[2]+.03,s*z),dark);}
  if(S.rail)for(const s of[-1,1])for(let i=0;i<3;i++){const z=3.1+i*.42,q=at(z);add(new THREE.CylinderGeometry(.05,.05,1.1,6).rotateZ(-PI/2).translate(q[0]-.5,q[2]-q[1]*q[3]*.4-.16,s*z),C(0x55584c));add(new THREE.SphereGeometry(.09,6,5).translate(q[0]+.08,q[2]-q[1]*q[3]*.4-.16,s*z),dark);}
  if(S.stripes)for(let i=0;i<5;i++){const x=-2.1-i*.2,u=(x+1.6)/(-2);const a=.5-.2*u,b=.4-.2*u;add(loft([[x+.1,.07+.09*u,a*1.03+.012,b*1.03+.012],[x-.1,.07+.09*u,a*1.0+.012,b*1.0+.012]],12),C(i%2?0x1b1b1a:0xdcdad0));}
  const put=(g,c)=>{const o=strip(g),n=o.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)C(c).toArray(a,i*3);o.setAttribute('color',new THREE.BufferAttribute(a,3));L.push(o);};
  const mz=(S.w.at(-1)[0])*.68,q=at(mz),slope=Math.atan2(at(mz+.3)[2]-at(mz-.3)[2],.6);for(const s of[-1,1])for(const f of[1,-1])MARK[S.m](.62).forEach(([g,c],i)=>put(g.clone().rotateX(-PI/2*f).rotateY(-PI/2).translate(q[0]-q[1]*.45,f>0?q[1]*q[3]*.63+.02+i*.006:-q[1]*q[3]*.41-.02-i*.006,0).rotateX(-slope*s).translate(0,q[2],s*mz),c));
  for(const s of[-1,1])MARK[S.m](.36).forEach(([g,c],i)=>{const x=-2.35,u=clamp((x+1.4)/-2);put(g.clone().rotateY(s>0?0:PI).translate(x-(S.stripes?.9:0),.14,s*((S.f[3]?.[3]||.4)*(1-u*.38)-(S.stripes?.1:0)+.05+i*.008)),c);});
  skin??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.18});blur??=new THREE.MeshBasicMaterial({color:0x2a2a28,transparent:true,opacity:.22,side:2,forceSinglePass:true,depthWrite:false});
  const r=S.rad?1.95:1.7;return cache[k]={body:mergeGeometries(L.filter(Boolean)),prop:prop(r,S.blades),disc:new THREE.CircleGeometry(r,24).rotateY(PI/2),nose:nose+(S.rad?.2:.25),y:S.f[0][1]};}
export function plane(k){if(hasPlane(k))return flyer(k);const M=model(k),g=new THREE.Group(),b=new THREE.Mesh(M.body,skin),p=new THREE.Mesh(M.prop,skin),d=new THREE.Mesh(M.disc,blur);b.castShadow=true;p.position.set(M.nose,M.y,0);d.position.copy(p.position);g.add(b,p,d);g.prop=p;g.scale.setScalar(1.3);g.rotation.order='YZX';g.userData.fx=true;return g;}
// ---- the way they fly ----
// In over the mark, round in a wide turn, and back over it from another side. D: where the turn starts, 120 degrees between passes.
const D=94,IN=212,OUT=290,TR=D*Math.tan(PI/6),ARC=TR*PI*4/3;
export const LONG=IN+D+ARC+D+OUT;
// Planes on the outside of the turn have further to go, so they ease into it instead of changing speed all at once.
// Where a plane is after flying s metres: position, heading and how far it is from the mark on this pass (l).
function along(q,s){let x,z,h,l,n;const sg=q.sg;if(s<IN+D){n=0;l=s-IN;h=q.a;x=Math.cos(h)*l;z=Math.sin(h)*l;}
  else if(s<IN+D+ARC){n=2;const u=(s-IN-D)/ARC,k=(u+(TR/(TR-sg*q.wide)-1)*u*(1-u)*(1-2*u))*PI*4/3;h=q.a+sg*k;l=999;const cx=Math.cos(q.a)*D-Math.sin(q.a)*sg*TR,cz=Math.sin(q.a)*D+Math.cos(q.a)*sg*TR;x=cx+Math.sin(h)*sg*TR;z=cz-Math.cos(h)*sg*TR;}
  else{n=1;l=s-IN-D-ARC-D;h=q.a+sg*PI*4/3;x=Math.cos(h)*l;z=Math.sin(h)*l;}
  const o=q.off[n===2?0:n]||[0,0],k=n===2?0:1-smooth(12,D*.95,Math.abs(l)),w=q.wide*(n===2?1:.45+.55*smooth(0,D,Math.abs(l))*1);x+=o[0]*k-Math.sin(h)*w;z+=o[1]*k+Math.cos(h)*w;
  const m=n===2?D:Math.abs(l),y=(l<0||n===2?q.lo+(q.hi-q.lo)*smooth(5,D*1.02,m):q.lo+(q.hi-q.lo)*smooth(0,D*.9,m))+(m>D?(m-D)*.09:0);return{x,y,z,h,l,n};}
// Seconds from sending the planes to their first bombs, about.
export const SOON=4.2;
const LIGHT=/^(buggy|truck|moto|drone)$/,GUNS=/^(turret|launcher|mortar)$/;
const BOMB={...E.raid,R:6,dmg:78,air:1},ROCKET={...E.rocket,air:1,id:'',R:2.7,depth:.7,dmg:19,g:.2,light:1};
const reach=(g,x,z)=>Math.max(g.ter.at(x,z),g.map.water?.y??-99);
export class Sortie{
  constructor(g,kind,x,z){this.g=g;this.kind=kind;this.x=x;this.z=z;this.y=reach(g,x,z);this.t=0;this.k0=g.kills;this.K=KINDS[kind];const two=planesFor(g.map),k=two[kind-1],n=kind===1?3:7,a=rand(TAU);this.planes=[];this.name=planeName(k);
    for(let i=0;i<n;i++){const m=plane(k),strike=kind===1;m.visible=false;g.scene.add(m);
      this.planes.push(strike?{m,i,a:a+i*TAU/3,sg:i%2?-1:1,off:[[0,0],[0,0]],wide:0,lo:19,hi:54,wait:.7+i*1.55,v:62,done:[0,0],gun:0}:{m,i,a,sg:a>PI?-1:1,off:[[0,0],[0,0]],wide:(i-3)*9.5,lo:14+(i%2)*3,hi:46+(i%3)*4,wait:.6+Math.abs(i-3)*.32+(i%2)*.12,v:72,done:[0,0],gun:0});}
    // Where they were sent, and who was there. The ring stays with that group until the last pass is over.
    this.x0=x;this.z0=z;this.flock=g.units.filter(u=>u.foe&&!u.dead&&!u.air&&(Math.hypot(u.x-x,u.z-z)<this.K.R+4||Math.hypot(u.x+(u.vx||0)*4-x,u.z+(u.vz||0)*4-z)<this.K.R));this.due=[0,1].map(p=>Math.min(...this.planes.map(q=>q.wait+(IN+(p?D+ARC+D:0))/q.v)));
    // coloured smoke on the mark
    const c=this.K.c;g.field({T:kind===1?13:12,n:0,step:(f,dt)=>{f.n+=dt*20;while(f.n>1){f.n--;const s=1.3+rand(.7);g.fx.add({x:x+rand(-.5,.5),y:this.y+.4,z:z+rand(-.5,.5),vx:rand(-.5,.5),vy:rand(3,5.5),vz:rand(-.5,.5),life:rand(2.6,4.2),s0:s*.55,s1:s*2.6,c,a:.85,drag:.55,w:1.2,keep:1});}}});}
  // The crews can see the ground: the ring moves with the group they were sent at, or on to the next one nearby once it
  // is gone. Never far from the mark, and never on to our own tanks.
  follow(dt){const g=this.g,R=this.K.R;let L=this.flock.filter(u=>!u.dead&&Math.hypot(u.x-this.x0,u.z-this.z0)<82);
    if(!L.length&&this.t<this.due[1]+3){let b=null,m=62;for(const u of g.units)if(u.foe&&!u.dead&&!u.air){const d=Math.hypot(u.x-this.x,u.z-this.z)*.6+Math.hypot(u.x-this.x0,u.z-this.z0)*.5;if(d<m&&!this.friend(u.x,u.z,12)){m=d;b=u;}}if(b)this.flock=L=g.units.filter(u=>u.foe&&!u.dead&&!u.air&&Math.hypot(u.x-b.x,u.z-b.z)<R);}
    if(!L.length)return;const near=L.reduce((a,u)=>Math.hypot(u.x-this.x,u.z-this.z)<Math.hypot(a.x-this.x,a.z-this.z)?u:a),C=L.filter(u=>Math.hypot(u.x-near.x,u.z-near.z)<R*1.5);let x=0,z=0;for(const u of C){x+=u.x+(u.vx||0)*.8;z+=u.z+(u.vz||0)*.8;}x/=C.length;z/=C.length;
    for(const u of g.units)if(!u.foe&&!u.dead){const d=Math.hypot(x-u.x,z-u.z)||1,k=R*.5+7;if(d<k){x=u.x+(x-u.x)/d*k;z=u.z+(z-u.z)/d*k;}}
    const dx=x-this.x,dz=z-this.z,d=Math.hypot(dx,dz),s=Math.min(d,17*dt);if(d>.01){this.x+=dx/d*s;this.z+=dz/d*s;this.y=reach(g,this.x,this.z);}}
  // Enemies near the mark, best targets for this kind of plane first.
  foes(R){const g=this.g,o=[];for(const u of g.units)if(u.foe&&!u.dead){const d=Math.hypot(u.x-this.x,u.z-this.z);if(d<(u.air?90:R))o.push(u);}for(const u of g.men||[])if(u.foe&&!u.dead&&Math.hypot(u.x-this.x,u.z-this.z)<R)o.push(u);return o;}
  // The second time over, crews pick out whatever is still alive in the ring. Each takes a different one if it can, and
  // aims a little ahead of it when it moves. s: seconds until the bomb or rocket lands.
  hunt(q,s=1.8,miss=1.6,p=1){const R=this.K.R+5,in_=u=>u&&!u.dead&&!u.air&&Math.hypot(u.x-this.x,u.z-this.z)<R;if(!in_(q.prey)){const L=this.foes(R).filter(in_);if(!L.length)return q.prey=null;const free=L.filter(u=>!this.planes.some(o=>o!==q&&o.prey===u)),w=u=>u.man?.5:GUNS.test(u.type)?2:LIGHT.test(u.type)?1.6:2.4;q.prey=(free.length?free:L).reduce((a,u)=>w(u)>w(a)?u:a);q.err=[rand(-miss,miss),rand(-miss,miss)];if(p&&!this.told){this.told=1;this.g.ui.toast('Second pass. They are going after what is left in the ring.');}}const u=q.prey;return{x:u.x+(u.vx||0)*s+q.err[0],z:u.z+(u.vz||0)*s+q.err[1],prey:u};}
  friend(x,z,r){return this.g.units.some(u=>!u.foe&&!u.dead&&Math.hypot(u.x-x,u.z-z)<r);}
  // Where a bomb or rocket lands: anywhere in the ring, strung out along the way the plane is heading.
  spot(h){const R=this.K.R,a=rand(-1,1)*R*.95,b=rand(-1,1)*Math.sqrt(Math.max(0,R*R-a*a))*.8,c=Math.cos(h),s=Math.sin(h);return{x:this.x+c*a-s*b,z:this.z+s*a+c*b};}
  target(q){const L=this.foes(this.K.R+6);if(!L.length)return null;const w=u=>u.air?5:u.man?2:LIGHT.test(u.type)?4:GUNS.test(u.type)?3.5:u.type==='heavy'||u.type==='boss'?.7:1.6;let b=null,bs=-1;for(const u of L){const s=w(u)*(1+((q.i*7+L.indexOf(u)*5)%9)*.16);if(s>bs){bs=s;b=u;}}return b;}
  step(dt){const g=this.g,F=g.fx,S=g.sfx;this.t+=dt;this.follow(dt);let live=false;
    for(const q of this.planes){const s=(this.t-q.wait)*q.v;if(s<0){live=true;continue;}if(s>LONG){if(q.m.parent)g.scene.remove(q.m);continue;}live=true;
      const A=along(q,s),B=along(q,s+3),x=this.x+A.x,z=this.z+A.z,dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,h=Math.atan2(dz,dx),l=Math.hypot(dx,dz);
      // Keep clear of hills and spires, looking a little way ahead
      const c0=dx/(l||1),c1=dz/(l||1),need=Math.max(...[0,16,34].map(d=>g.world.floor(x+c0*d,120,z+c1*d)))+8-this.y-A.y;q.lift=(q.lift||0)+(Math.max(0,need)-(q.lift||0))*Math.min(1,dt*3);A.y+=q.lift;const y=this.y+A.y;
      // Lean into turns, and roll level again on the way in
      const tr=q.h===undefined||!dt?0:Math.atan2(Math.sin(h-q.h),Math.cos(h-q.h))/dt;q.h=h;q.bank=(q.bank||0)+(clamp(tr*1.15,-1.25,1.25)-(q.bank||0))*Math.min(1,dt*3.5);q.x=x;q.y=y;q.z=z;
      q.m.visible=true;q.m.position.set(x,y,z);q.m.rotation.set(q.bank+Math.sin(this.t*1.7+q.i*2)*.05,-h,Math.atan2(dy,l));q.m.prop.rotation.x+=dt*47;
      if(Math.abs(q.bank)>.6&&Math.random()<dt*9)for(const e of[-1,1])F.add({x:x-Math.sin(h)*e*7*Math.cos(q.bank),y:y+Math.sin(q.bank)*-e*7,z:z+Math.cos(h)*e*7*Math.cos(q.bank),vx:0,vy:0,vz:0,life:.9,s0:.12,s1:.5,c:[.85,.86,.88],a:.2,drag:.5,w:.2});
      const p=A.n;if(p===2)continue;
      if(!q['s'+p]&&A.l>-150){q['s'+p]=1;if(this.kind===1||q.i%3===0){const c=Math.cos(h),e=Math.sin(h);S.jet(x,z,x+c*300,z+e*300,300/q.v);if(this.kind===1)S.dive(this.x,this.z,1.6);}if(this.kind===2&&p===1){const o=this.hunt(q,1);if(o)q.off[1]=[clamp(o.x-this.x,-15,15),clamp(o.z-this.z,-15,15)];}if(this.kind===1){const o=((p===1||q.i<2)&&this.hunt(q,1.8,p?1.6:2.4,p))||this.spot(h);q.aim=o;q.off[p]=[clamp(o.x-this.x,-14,14),clamp(o.z-this.z,-14,14)];}}
      if(this.kind===1)this.drop(q,p,A,dy/3*q.v,dx/3*q.v,dz/3*q.v);else this.strafe(q,p,A,dt,h);
      // Flak comes up from any gun still standing
      if(A.l>-140&&A.l<120&&Math.random()<dt*Math.min(3,this.foes(70).filter(u=>!u.man).length*.5)){const X=x+rand(-9,9),Y=y+rand(-4,5),Z=z+rand(-9,9);F.add({x:X,y:Y,z:Z,vx:0,vy:.4,vz:0,life:1.4,s0:.9,s1:2.2,c:[.08,.075,.07],a:.65,drag:1,w:.5});F.add({x:X,y:Y,z:Z,vx:0,vy:0,vz:0,life:.1,s0:1.2,s1:.3,c:[.3,.15,.05],a:1,heat:1.6});if(S.gate('flak',110))S.noise(1800,200,.25,.15,'lowpass',.7,0,S.place(X,Z));}}
    if(!live&&!this.over){this.over=true;const k=g.kills-this.k0;if(g.state==='play')g.ui.toast(`${this.K.long} heading home.${k?` ${k} destroyed.`:''}`);}return live;}
  // Let the bomb go so that it falls on that spot.
  drop(q,p,A,vy,vx,vz){if(q.done[p]||A.l<-120)return;const g=this.g,y=this.y+A.y-1.2,h=A.y-1.2,t=(Math.sqrt(vy*vy+2*G*h)+vy)/G,o=q.aim=(q.prey&&this.hunt(q,t,p?1.6:2.4,p))||q.aim;if(A.l+q.v*t<0&&A.l<-4)return;q.done[p]=1;
    // Crews keep their bomb if one of ours is under it
    if(this.friend(o.x,o.z,9)){g.say({x:o.x,y:this.y,z:o.z},6,'Held, ours are too close','#9fd8ff',1);return;}
    g.shoot(g.player,BOMB,q.x,y,(o.x-q.x)/t,vy,q.z,(o.z-q.z)/t);g.sfx.release();g.sfx.whistle(o.x,o.z,t);}
  strafe(q,p,A,dt,h){const g=this.g;if(A.l<-108||A.l>-14){q.tg=null;this.dogs(q,dt);return;}if(!q.tg||q.tg.dead)q.tg=(p===1&&this.hunt(q,0)?.prey)||this.target(q);const t=q.tg,X=t?t.x:this.x+Math.cos(q.i*2.4)*8,Z=t?t.z:this.z+Math.sin(q.i*2.4)*8,Y=t?t.y+(t.ht||1.7)*.5:this.y+.3,ours=this.friend(X,Z,5);
    if((q.gun-=dt)<=0&&!ours){q.gun+=.085;if(q.gun<0)q.gun=0;const e=rand(-1.8,1.8),f=rand(-1.8,1.8),w=pick([-1,1])*3.4,sx=q.x-Math.sin(h)*w+Math.cos(h)*2,sz=q.z+Math.cos(h)*w+Math.sin(h)*2;g.tracers.push({x0:sx,y0:q.y-.4,z0:sz,x1:X+e,y1:Y,z1:Z+f,l:0});g.sfx.mg(q.x,q.z);if(Math.random()<.4){g.fx.dust(X+e,Y-.4,Z+f,.9);g.fx.spark(X+e,Y,Z+f,2,7,.9);}
      if(t&&!t.dead)g.byAir(t,t.man?2.4:LIGHT.test(t.type)?4.6:GUNS.test(t.type)?3.6:t.air?4:t.type==='heavy'?.16:t.type==='boss'?.4:.55);}
    // Rockets: two on each pass, scattered over the ring
    if(!q.done[p]&&A.l>-84){q.done[p]=1;for(let i=0;i<2;i++){const T=rand(.85,1.1),o=((p===1||(q.i+i)%2)&&this.hunt(q,T,2.4,p))||this.spot(h),x1=o.x+(p===1&&i?rand(-3,3):0),z1=o.z+(p===1&&i?rand(-3,3):0);if(this.friend(x1,z1,7))continue;const w=(i?1:-1)*4.2,x0=q.x-Math.sin(h)*w,z0=q.z+Math.cos(h)*w,y0=q.y-.9;g.shoot(g.player,ROCKET,x0,y0,(x1-x0)/T,(g.ter.at(x1,z1)+.3-y0+.5*G*ROCKET.g*T*T)/T,z0,(z1-z0)/T);}g.sfx.rocket(q.x,q.z);}}
  // Enemy bombers in the air are fair game on the way through.
  dogs(q,dt){const g=this.g;for(const r of g.raids||[])if(r.foe)for(const b of r.planes)if(!b.dead&&Math.hypot(b.x-q.x,b.y-q.y,b.z-q.z)<75&&Math.random()<dt*12){g.tracers.push({x0:q.x,y0:q.y,z0:q.z,x1:b.x+rand(-1,1),y1:b.y,z1:b.z+rand(-1,1),l:0});g.sfx.mg(q.x,q.z);b.hp-=3;return;}}
}
// The mark on the ground while you choose, and a tag over the planes on their way.
export function airView({g,h2,W,H,pt,label}){const F='"Saira Semi Condensed",sans-serif',small=Math.min(W,H)<500,INK='rgba(20,16,12,.65)';
  // Where they will strike, and how long until each pass
  for(const s of g.sorties||[]){const p=s.t<s.due[0]+1?0:s.t<s.due[1]+1?1:-1;if(p<0)continue;const R=s.K.R,n=Math.ceil(s.due[p]-s.t),pts=[];for(let i=0;i<=36;i++){const a=i/36*TAU,X=s.x+Math.cos(a)*R,Z=s.z+Math.sin(a)*R;pts.push(pt(X,reach(g,X,Z)+.3,Z));}
    const ring=()=>{h2.beginPath();let on=false;for(const q of pts){if(q[2]){on=false;continue;}on?h2.lineTo(q[0],q[1]):h2.moveTo(q[0],q[1]);on=true;}};h2.setLineDash([10,8]);h2.lineDashOffset=-s.t*22;for(const[c,w]of[[INK,4.5],['#ffb43c',2]]){h2.strokeStyle=c;h2.lineWidth=w;ring();h2.stroke();}h2.setLineDash([]);
    const c=pt(s.x,s.y+7.5,s.z);if(!c[2]&&c[0]>0&&c[0]<W&&c[1]>60&&c[1]<H*.8)label(n>0?`${p?'Second':'First'} pass in ${n}`:p?'Second pass':'First pass',c[0],c[1],small?14:16,'#ffb43c',F);}
  for(const s of g.sorties||[]){const q=s.planes.find(q=>q.x!==undefined&&q.m.parent);if(!q)continue;const e=pt(q.x,q.y+3.4,q.z);if(!e[2]&&e[0]>0&&e[0]<W&&e[1]>60)label(s.name,e[0],e[1],13,'#6fe3ff',F);}
}
// The target map: the field from straight above, with everyone your side can see on it, and the ring the planes will hit.
export function markView({g,h2,W,H,pt,label}){const F='"Saira Semi Condensed",sans-serif',small=Math.min(W,H)<500,INK='rgba(20,16,12,.65)',m=g.mk;const K=KINDS[m.kind],R=K.R,col=m.near?'#ff4a24':m.n?'#ffb43c':'#fff',y=(x,z)=>Math.max(g.ter.at(x,z),g.map.water?.y??-99)+.25;h2.textAlign='center';h2.lineJoin=h2.lineCap='round';
  const loop=r=>{h2.beginPath();let pen=false;for(let i=0;i<=40;i++){const a=i/40*TAU,X=m.x+Math.cos(a)*r,Z=m.z+Math.sin(a)*r,q=pt(X,y(X,Z),Z);if(q[2]){pen=false;continue;}pen?h2.lineTo(q[0],q[1]):h2.moveTo(q[0],q[1]);pen=true;}};
  loop(R);h2.fillStyle=col;h2.globalAlpha=.13;h2.fill();h2.globalAlpha=1;for(const[c,w]of[[INK,5.5],[col,2.6]]){h2.strokeStyle=c;h2.lineWidth=w;loop(R);h2.stroke();h2.setLineDash([9,8]);h2.lineDashOffset=-m.t*26;loop(R*.55);h2.stroke();h2.setLineDash([]);}
  const c=pt(m.x,y(m.x,m.z),m.z);if(!c[2])for(const[s,w]of[[INK,5],[col,2.4]]){h2.strokeStyle=s;h2.lineWidth=w;h2.beginPath();for(const a of[0,1,2,3]){const X=m.x+Math.cos(a*PI/2)*R,Z=m.z+Math.sin(a*PI/2)*R,X2=m.x+Math.cos(a*PI/2)*R*.72,Z2=m.z+Math.sin(a*PI/2)*R*.72,p=pt(X,y(X,Z),Z),q=pt(X2,y(X2,Z2),Z2);if(p[2]||q[2])continue;h2.moveTo(p[0],p[1]);h2.lineTo(q[0],q[1]);}h2.stroke();}
  const gnd=(x,z)=>pt(x,y(x,z),z),dot=(q,r,c)=>{h2.beginPath();h2.arc(q[0],q[1],r,0,TAU);h2.fillStyle=INK;h2.fill();h2.beginPath();h2.arc(q[0],q[1],r-2,0,TAU);h2.fillStyle=c;h2.fill();};
  // Enemies on their way that nobody has seen yet, known by the sound of their engines. An arrow shows where each moving
  // enemy will be when the planes get here.
  for(const u of g.units){if(!u.foe||u.dead||u.air||!(u.seen||u.inb!==undefined))continue;const q=gnd(u.x,u.z);if(q[2])continue;const v=Math.hypot(u.vx||0,u.vz||0);
    if(v>1.2){const e=gnd(u.x+u.vx*SOON,u.z+u.vz*SOON);if(!e[2]){const a=Math.atan2(e[1]-q[1],e[0]-q[0]);for(const[s,w]of[[INK,5],['#ffb43c',2.2]]){h2.strokeStyle=s;h2.lineWidth=w;h2.setLineDash([6,5]);h2.beginPath();h2.moveTo(q[0],q[1]);h2.lineTo(e[0],e[1]);h2.stroke();h2.setLineDash([]);h2.beginPath();h2.moveTo(e[0]-9*Math.cos(a-.5),e[1]-9*Math.sin(a-.5));h2.lineTo(e[0],e[1]);h2.lineTo(e[0]-9*Math.cos(a+.5),e[1]-9*Math.sin(a+.5));h2.stroke();}}}
    if(!u.seen&&q[0]>8&&q[0]<W-8&&q[1]>8&&q[1]<H-8){for(const[s,w]of[[INK,5],['#ff9a78',2.4]]){h2.strokeStyle=s;h2.lineWidth=w;h2.beginPath();h2.arc(q[0],q[1],7+Math.sin(m.t*6)*1.2,0,TAU);h2.stroke();}if(!small)label('Heard',q[0],q[1]-14,12,'#ffe8de',F);}}
  const p=g.player,in_=u=>Math.hypot(u.x-m.x,u.z-m.z)<R+2;for(const u of g.units){if(u.dead||u.foe&&!u.seen&&!u.pier&&!in_(u))continue;const q=gnd(u.x,u.z);if(q[2]||q[0]<8||q[0]>W-8||q[1]<8||q[1]>H-8)continue;
    if(u===p){const a=gnd(u.x+Math.cos(u.h)*5,u.z+Math.sin(u.h)*5),t=Math.atan2(a[1]-q[1],a[0]-q[0]);h2.save();h2.translate(q[0],q[1]);h2.rotate(t);h2.beginPath();h2.moveTo(14,0);h2.lineTo(-9,-9);h2.lineTo(-5,0);h2.lineTo(-9,9);h2.closePath();h2.fillStyle='#6fe3ff';h2.strokeStyle=INK;h2.lineWidth=4;h2.stroke();h2.fill();h2.restore();label('You',q[0],q[1]+27,small?12:14,'#6fe3ff',F);continue;}
    dot(q,u.foe?8:7,u.foe?(in_(u)?'#ff4a24':'#ff9a78'):'#6fe3ff');if(u.foe&&(in_(u)||!small))label(u.name||'Enemy',q[0],q[1]-13,small?11:13,in_(u)?'#ffd0c0':'#ffe8de',F);}
  for(const u of g.men||[])if(!u.dead&&(!u.foe||u.seen||in_(u))){const q=gnd(u.x,u.z);if(!q[2])dot(q,4,u.foe?'#ff9a78':'#6fe3ff');}
  if(g.cp&&!g.cp.done){const q=gnd(g.cp.x,g.cp.z);if(!q[2])label(g.cp.name||'Checkpoint',q[0],q[1],small?11:13,'#8ff0b0',F);}
  const top=small?28:46,t=g.ctl.touch;h2.fillStyle='rgba(20,17,13,.62)';const w=Math.min(W-20,small?330:560);h2.fillRect(W/2-w/2,top-(small?20:32),w,small?46:70);
  label(m.near?'Too close to our own tanks':m.n?`${K.long}: ${m.n} in the ring`:`${K.long}: choose the target`,W/2,top,small?17:24,m.near||m.n?col:'#fff',F);label(t?'Tap or drag the ring, then Send. The planes follow who is in it':'Click to send, B to cancel. The planes will follow whoever is in the ring',W/2,top+(small?18:27),small?13:16,'#fff',F);}
