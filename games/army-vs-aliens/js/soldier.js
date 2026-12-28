// Modern soldiers for the Tanks figure rig: camouflage cloth, plate carrier, high-cut helmet and a sculpted face.
import * as THREE from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {strip,box,cylX,cylY,cylZ,ball,tube} from '../tbg/vehicles.js';
import {stack,limb} from '../tbg/people.js';
import {cast} from '../tbg/fleet.js';import {NOISE,BUMP} from '../tbg/core.js';
const C=h=>new THREE.Color(h),both=f=>[1,-1].flatMap(f),UA=.265,TH=.41,SH=.41;
// parts: [colour, shapes, kind]. kind 1 camouflage, 2 webbing, 3 skin, 0 plain hard kit
function weld(L){const G=[];for(const[c,gs,k=0]of L)for(const g0 of gs.flat(3)){const g=strip(g0),n=g.attributes.position.count,a=new Float32Array(n*3),b=new Float32Array(n).fill(k),src=g0.userData?.col;for(let i=0;i<n;i++)src?a.set(src.subarray(i*3,i*3+3),i*3):C2(c).toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('aK',new THREE.BufferAttribute(b,1));G.push(g);}return mergeGeometries(G);}
// Arm band colour of the side being built.
export const TEAMC={v:0x2a5cb0};
const memo={};const C2=c=>memo[c]??=C(c);
const CAMO={green:[0x5a5a3e,0x3a4029,0x2a2820,0x77704f],sand:[0x9a8662,0x7a6546,0x5a4a36,0xb3a07c],urban:[0x5b5e5e,0x3e4143,0x26282a,0x7c7f7e]};
const mats={};
export const cloth=pal=>{if(mats[pal])return mats[pal];const P=CAMO[pal].map(C),m=mats[pal]=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN:{value:NOISE},uP:{value:P}});s.vertexShader='attribute float aK;varying float vK;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vK=aK;');
  s.fragmentShader='varying vec3 vO;varying float vK;uniform sampler2D uN;uniform vec3 uP[4];float cB;'+BUMP+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 u=vec2(vO.x*.9+vO.z*1.1,vO.y);vec4 f=texture2D(uN,u*vec2(1.6,1.3)),w=texture2D(uN,u*6.),g=texture2D(uN,u*vec2(.55,.8)+.37),h=texture2D(uN,u*vec2(.9,1.25)+.71);
   if(vK>.5&&vK<1.5){vec3 c=uP[0];float e=(w.r-.5)*.12;c=mix(c,uP[3],smoothstep(.55,.58,f.g+e));c=mix(c,uP[1],smoothstep(.52,.55,g.r+e));c=mix(c,uP[2],smoothstep(.66,.69,h.g*.6+h.r*.4+e));diffuseColor.rgb=c*(.8+.3*w.g)*(.82+.3*f.r);cB=f.b*.011+w.a*.0016+f.r*.008;}
   else if(vK<.5){diffuseColor.rgb*=.8+.35*w.g;cB=w.a*.0006;}else if(vK<2.5){diffuseColor.rgb*=.7+.3*f.r+.3*w.g;cB=w.a*.002+f.b*.004;}else{diffuseColor.rgb*=.9+.2*w.g;cB=w.a*.0003;}}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=vK>2.5?.62:vK<.5?.55:.92;').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,cB,1.);');};m.customProgramCacheKey=()=>'sold'+pal;return m;};
// A head sculpted from a sphere: brow, eye sockets, nose, cheeks, lips, jaw.
function head(skin,stub,hi){const g=new THREE.SphereGeometry(1,hi?72:26,hi?60:22),p=g.attributes.position,n=p.count,col=new Float32Array(n*3),c=new THREE.Color(),S=C(skin),lip=S.clone().multiply(C(0xd08a80)),dk=S.clone().multiplyScalar(.45),be=S.clone().multiplyScalar(.62);const G=(d,s)=>Math.exp(-d*d/(2*s*s));
  for(let i=0;i<n;i++){let X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),y=Y*.132,low=Math.max(0,-Y),x=X*(.1-.012*low),z=Z*(.078-.022*low*low);if(X<0)x=X*(.104-.05*Math.max(0,-Y-.2));const f=Math.max(0,X);if(f>0){const az=Math.abs(z);x+=f*(.006*G(y-.03,.012)*G(az-.022,.03)-.013*G(y-.006,.0125)*G(az-.032,.014)+.012*G(y-.004,.016)*G(z,.0075)+.027*G(y+.03,.013)*G(z,.0095)+.008*G(y+.036,.007)*G(az-.012,.006)+.006*G(y+.02,.018)*G(az-.045,.015)+.007*G(y+.066,.007)*G(z,.019)-.004*G(y+.071,.0022)*G(z,.022)+.004*G(y+.077,.006)*G(z,.017)+.014*G(y+.108,.016)*G(z,.022)-.004*G(y+.09,.006)*G(z,.02));}
    x+=.006*low;p.setXYZ(i,x,y,z);c.copy(S);const az=Math.abs(z);if(X>.2){c.lerp(lip,.75*Math.min(1,G(y+.069,.0065)*G(z,.018)*1.4));c.lerp(dk,.8*G(y+.0712,.0014)*G(z,.017));c.lerp(dk,.75*G(y-.0245,.0032)*G(az-.031,.011));c.lerp(dk,.35*G(y-.004,.008)*G(az-.031,.012));}
    if(stub){const k=THREE.MathUtils.smoothstep(-y,.045,.075)*(X>-.2?1:0)*(1-.8*G(y+.069,.006)*G(z,.016));c.lerp(be,k*.75);}if(X<-.15||y>.075)c.lerp(C(0x1c1612),.9);c.toArray(col,i*3);}
  g.computeVertexNormals();const ng=g.toNonIndexed(),q=new Float32Array(ng.attributes.position.count*3);{const id=g.index.array;for(let i=0;i<id.length;i++)q.set(col.subarray(id[i]*3,id[i]*3+3),i*3);}const o=strip(ng);o.userData.col=q;return o;}
const SK=[0xb0846a,0x80563f,0xbf9679,0x5a3b2c];
const LOOK={green:{gear:0x4a4a34,hard:0x46472f,boot:0x4a3a28,glove:0x2e2c26},sand:{gear:0x8a7650,hard:0x8c7a56,boot:0x7a6444,glove:0x5a4c38},urban:{gear:0x2e3032,hard:0x33363a,boot:0x1f1e1d,glove:0x1c1c1d}};
// role: what sets this soldier apart from the rest (engineer, medic, sniper, officer). hi: portrait detail.
export function parts(pal,v,role='',hi=true){const K=LOOK[pal],G=K.gear,H=K.hard,BL=0x17181a,sk=SK[v%4],dk=C(sk).multiplyScalar(.8).getHex(),shades=v%3===1,o={};
  const extra=[];if(role==='engineer')extra.push([0xd4e016,[stack([[-.06,.142,.19],[.0,.15,.194],[.12,.168,.196,.01],[.33,.168,.196,.012],[.4,.15,.17,.008],[.45,.11,.14,0]],22)]],[0xd8dad6,[stack([[.02,.155,.197],[.065,.16,.199]],22),stack([[.19,.171,.2,.011],[.235,.172,.2,.011]],22),...both(s=>tube([[.172,.2,s*.1],[.15,.4,s*.1],[.04,.478,s*.11],[-.09,.44,s*.1],[-.15,.2,s*.1]],.017))]],[0x5a4024,[box(.09,.12,.06,.02,-.06,.2),box(.09,.12,.06,.02,-.06,-.2)],2]);
  if(role==='medic')extra.push([0xe4e0d6,[box(.02,.2,.2,-.34,.24,0),box(.1,.15,.03,.03,-.02,.225),box(.1,.15,.03,.03,-.02,-.225)]],[0xb01818,[box(.024,.14,.045,-.344,.24,0),box(.024,.045,.14,-.344,.24,0),...both(s=>[box(.075,.025,.034,.03,-.02,s*.225),box(.025,.09,.034,.03,-.02,s*.225)])]]);
  if(role==='sniper'){const L=[];for(let i=0;i<120;i++){const a=i*2.4,h=(i%20)/20;L.push(box(.014,.17,.045,Math.cos(a)*(.21-.04*h)-.03,.02+h*.46,Math.sin(a)*(.25-.05*h),Math.cos(a)*.4,a,Math.sin(a)*.4));}extra.push([0x4c5226,L.filter((_,i)=>i%3),2],[0x7d6d3e,L.filter((_,i)=>i%3===0),2]);}
  if(role==='officer')extra.push([0xc8a04a,[...both(s=>box(.07,.012,.045,0,.492,s*.13)),box(.008,.02,.07,.19,.395,.05)]],[TEAMC.v,[...both(s=>box(.012,.1,.08,.02,.38,s*.215))]]);
  if(!role||role==='rifle')extra.push([TEAMC.v,[box(.01,.07,.07,.1,.44,.1)]]);
  o.torso=weld([...extra,[0,[stack([[-.15,.125,.172],[-.03,.13,.172],[.09,.118,.158,.004],[.2,.126,.176,.006],[.32,.13,.196,.008],[.41,.112,.2,.002],[.455,.085,.16,-.004],[.49,.06,.088,-.004],[.53,.062,.07,-.002]],20)],1],
    [G,[// plate carrier front and back, cummerbund, straps
      stack([[.12,.15,.17,.012],[.14,.162,.18,.012],[.33,.164,.176,.012],[.37,.158,.14,.012],[.425,.13,.12,.004]],20),stack([[.13,.148,.188,0],[.27,.15,.198,0]],20),
      ...both(s=>[tube([[.13,.41,s*.1],[.06,.478,s*.115],[-.03,.485,s*.115],[-.12,.42,s*.1]],.026),box(.06,.1,.05,.06,.2,s*.2),box(.09,.12,.06,-.04,.05,s*.19)]),
      ...[-1,0,1].flatMap(i=>[box(.05,.15,.076,.182,.18,i*.084),box(.012,.06,.078,.21,.21,i*.084)]),box(.045,.09,.2,.178,.33,0),
      stack([[.0,.138,.182],[.055,.138,.182]],20),...both(s=>[box(.06,.1,.08,.12,-.02,s*.1),box(.07,.16,.05,.02,-.1,s*.19)]),
      // pack
      cast([[.06,.075,.12,0,.55],[.09,.1,.15,0,.5],[.3,.1,.155,0,.5],[.42,.085,.14,.01,.55],[.46,.05,.1,.02,.6]],-.235,0,0,24),cast([[.08,.035,.085,0,.55],[.11,.05,.1,0,.5],[.25,.05,.1,0,.5],[.29,.03,.08,0,.6]],-.345,0,0,20),cylZ(.06,.3,-.23,.03,0,14),...both(s=>[cast([[.08,.05,.03,0,.6],[.1,.06,.04,0,.55],[.26,.055,.038,0,.55],[.29,.04,.025,0,.6]],-.235,0,s*.18,16),box(.012,.3,.02,-.13,.3,s*.1)])],2],
    [BL,[box(.04,.13,.055,.12,.34,-.17),cylY(.006,.004,.3,.11,.4,-.17,5),box(.02,.05,.04,.2,.36,.06),cylX(.022,.022,.02,.17,.4,.09,10)]],
    [sk,[...limb([0,.47,0],[.012,.6,0],.054,.05)],3]]);
  const up=g=>g.rotateZ(.2).translate(.004,.016,0);const hel=[];hel.push(stack([[.012,.136,.112,-.006],[.03,.142,.118,-.008],[.075,.138,.116,-.01],[.115,.118,.1,-.012],[.145,.08,.07,-.014],[.158,.04,.036,-.014]],28));
  const lid=role==='officer'?[[0x1c2b22,[stack([[.03,.128,.108,-.004],[.045,.132,.112,-.004],[.06,.126,.108,-.002]],24),ball(.1,-.012,.092,.03,1.28,.42,1.3,20),ball(.06,-.02,.075,.105,1.3,.7,.8,14)].map(up),2],[0xc8a04a,[ball(.016,.118,.07,.05,.4,1.2,1,10)].map(up)]]:role==='engineer'?[[0xd9a514,[stack([[.03,.14,.118,-.006],[.05,.14,.118,-.008],[.09,.126,.106,-.01],[.125,.09,.076,-.012],[.145,.04,.034,-.014]],26),box(.075,.012,.2,.145,.032,0,-.12),box(.2,.02,.03,-.01,.142,0),cylY(.158,.158,.01,-.006,.03,0,26)].map(up)]]:null;
  const hl=[[sk,[head(sk,v%2===0,hi)],3],[sk,[...both(s=>[ball(.024,-.008,-.01,s*.078,.7,1.25,.4,10)])],3],
    ...(lid||[[H,hel.map(up),2],[H,[...both(s=>[box(.12,.026,.012,-.01,.045,s*.118),box(.02,.02,.02,.05,.045,s*.12)]),box(.024,.05,.05,.136,.072,0)].map(up)]]),
    [BL,[...both(s=>[cylZ(.036,.032,-.012,-.012,s*.094,14),tube([[.03,.02,s*.108],[.05,-.06,s*.07],[.066,-.118,s*.02],[.066,-.122,0]],.0045)]),box(.03,.035,.07,-.142,.06,0),tube([[.02,-.03,.105],[.07,-.075,.075],[.1,-.072,.035]],.004)]],
    [0x8f877c,both(s=>ball(.0098,.0806,.0042,s*.0315,.88,.6,1.12,14)),3],[0x120d0a,both(s=>ball(.0046,.0873,.0038,s*.0312,.6,1,1,10))],[dk,[...both(s=>ball(.0116,.0799,.0094,s*.0315,.94,.46,1.2,14)),...both(s=>ball(.0112,.0796,-.0016,s*.0315,.9,.34,1.14,14))],3],[0x241912,both(s=>tube([[.0935,.0215,s*.015],[.0935,.0245,s*.028],[.083,.0215,s*.043]],.0022))]];
  if(role==='medic')hl.push([0xe4e0d6,[...both(s=>box(.075,.07,.008,-.01,.075,s*.112,0,0,s*.35)),box(.008,.06,.07,.134,.08,0,.35)].map(up)],[0xb01818,[...both(s=>[box(.05,.016,.01,-.01,.075,s*.115,0,0,s*.35),box(.016,.05,.01,-.01,.075,s*.115,0,0,s*.35)]),box(.01,.045,.014,.137,.08,0,.35),box(.01,.014,.045,.137,.08,0,.35)].map(up)]);
  if(role==='sniper'){const L=[];for(let i=0;i<70;i++){const a=i*2.4,h=(i%14)/14,R=.15-.07*h;L.push(box(.012,.09,.03,Math.cos(a)*R-.03,.02+h*.13-(i%5)*.022,Math.sin(a)*R*.9,Math.cos(a)*.5,a,Math.sin(a)*.5));}hl.push([0x4c5226,L.filter((_,i)=>i%3),2],[0x7d6d3e,L.filter((_,i)=>i%3===0),2]);}
  if(role==='engineer'||role==='officer'){}else if(shades)hl.push([0x0b0c0e,[...both(s=>[ball(.034,.083,.005,s*.034,.42,.62,.98,14),box(.1,.008,.005,.03,.012,s*.082)])]]);else hl.push([BL,[tube([[.1,.07,-.095],[.146,.066,-.05],[.153,.066,0],[.146,.066,.05],[.1,.07,.095]],.012)].map(up)]);
  if(role==='engineer')hl.push([0x20262a,[tube([[.1,.07,-.095],[.146,.066,-.05],[.153,.066,0],[.146,.066,.05],[.1,.07,.095]],.013)].map(up)]);
  o.head=weld(hl);
  o.uarm=weld([[0,[limb([0,.01,0],[0,-UA,0],.077,.06,12),stack([[-.2,.058,.058],[-.12,.072,.07],[-.04,.079,.078],[.03,.066,.07]],14)],1],[TEAMC.v,[cylY(.079,.077,.05,0,-.15,0,14)]]]);
  o.farm=weld([[0,[limb([0,0,0],[0,-.19,0],.06,.043,12)],1],[G,[ball(.05,-.03,-.01,0,.75,1.25,1,12)],2],[K.glove,[limb([0,-.18,0],[0,-.215,0],.04,.038,10),box(.034,.085,.076,.004,-.255,0),...[-.027,-.009,.009,.027].map((z,i)=>limb([.004,-.29,z],[.034,-.325,z],.011,.01,6)),limb([.02,-.24,.034],[.05,-.275,.03],.013,.011,6)],2]]);
  o.thigh=weld([[0,[limb([0,0,0],[0,-TH,0],.1,.07,14),box(.13,.15,.05,.005,-.23,.075),box(.13,.15,.05,.005,-.23,-.075)],1]]);
  o.shin=weld([[0,[limb([0,0,0],[0,-.3,0],.075,.056,14),stack([[-.3,.066,.064],[-.25,.074,.07],[-.15,.074,.069,-.008],[-.04,.07,.068]],14)],1],[G,[ball(.062,.045,-.005,0,.6,1.25,.95,14)],2],[K.boot,[...limb([0,-.24,0],[0,-SH+.03,0],.057,.052,12),stack([[0,.142,.049,.05],[.03,.142,.05,.05],[.055,.125,.046,.045],[.09,.07,.046,.005]],16).translate(0,-SH-.07,0)],2],[0x14120f,[box(.285,.022,.1,.05,-SH-.068,0)]]]);
  return o;}
const plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35});
const T0=weld;
const B=0x1b1c1e,TN=0x6e6044,GR=0x3c4030;
const gun=(len,body=B)=>[[body,[box(.2,.05,.036,.04,.06,0),box(.25,.044,.042,.27,.064,0),box(.03,.034,.034,-.1,.058,0),box(.13,.07,.034,-.2,.035,0,.08),box(.02,.1,.038,-.27,.03,0)]],[B,[cylX(.0095,.0095,len,.38,.064,0,10),cylX(.017,.017,.09,.36+len,.064,0,10),box(.045,.15,.026,.075,-.03,0,.2),box(.035,.09,.03,-.045,.0,0,-.32),box(.36,.012,.02,.2,.092,0),box(.09,.045,.036,.05,.12,0),cylX(.022,.022,.1,.0,.127,0,12),box(.03,.08,.026,.32,.015,0),box(.05,.026,.024,.33,.06,.032)]]];
export const TOOLS={wrench:()=>T0([[0x8a8e92,[box(.3,.034,.016,.12,0,0),box(.08,.09,.022,.29,0,0)]],[0xb02018,[box(.14,.04,.026,.02,0,0)]]]),medkit:()=>T0([[0xe4e0d6,[box(.24,.17,.09,.02,-.1,0)]],[0xb01818,[box(.1,.03,.1,.02,-.1,0),box(.03,.1,.1,.02,-.1,0)]]]),load:()=>T0([[0x5a3d24,[cylX(.1,.1,1.3,-.65,0,0,10),cylX(.085,.085,1.2,-.6,.13,.08,10)]],[0xb08a5a,[cylX(.088,.088,.01,.645,0,0,10),cylX(.088,.088,.01,-.656,0,0,10)]]]),carbine:()=>T0(gun(.16)),longrifle:()=>T0([...gun(.42,TN),[B,[cylX(.026,.026,.24,-.02,.145,0,12),...both(s=>cylY(.006,.006,.2,.42,-.15,s*.04,5))]]]),
  lmg:()=>T0([[B,[box(.34,.07,.05,.05,.05,0),box(.22,.05,.05,.32,.055,0),cylX(.013,.013,.32,.42,.06,0,10),cylX(.02,.02,.08,.72,.06,0,10),box(.2,.07,.034,-.22,.03,0,.05),box(.03,.09,.03,-.05,-.02,0,-.3),box(.1,.05,.04,.08,.12,0),...both(s=>box(.2,.012,.012,.42,.015,s*.03))]],[GR,[box(.13,.13,.1,.08,-.05,.02)]]]),
  tube:()=>T0([[GR,[cylX(.055,.055,.9,-.35,.13,0,18),cylX(.075,.06,.12,.52,.13,0,18),cylX(.06,.08,.12,-.45,.13,0,18)]],[B,[box(.18,.13,.12,.18,.12,-.09),box(.05,.1,.04,.12,.02,0),box(.05,.1,.04,.28,.02,0)]]])};
