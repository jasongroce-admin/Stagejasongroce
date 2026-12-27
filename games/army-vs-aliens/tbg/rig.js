// Jointed soldiers. Each army's body parts are drawn as instances, so a whole platoon costs a handful of draws.
// A pose is a few targets (hips, hands, feet, lean); the elbows and knees are worked out from those.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {strip,box,cylX,cylY,ball,tube} from './vehicles.js';
import {KIT,HATS,FACE,stack,limb,hand} from './people.js';
import {NOISE,BUMP,clamp} from './core.js';
const UA=.265,FA=.25,TH=.41,SH=.41,NECK=.6;
// Helmets worn on foot
const FOOT={us:()=>[stack([[-.01,.14,.124,-.004],[.0,.142,.126,-.004],[.05,.135,.118,-.006],[.1,.108,.094,-.006],[.135,.06,.052,-.006]],16),box(.05,.01,.15,.145,.0,0,-.15)],
  uk:()=>[stack([[.045,.185,.165,0],[.055,.187,.167,0],[.065,.128,.112,0],[.1,.112,.098,0],[.128,.07,.062,0]],18)],
  su:()=>[stack([[-.02,.142,.126,-.006],[.05,.132,.116,-.006],[.1,.108,.096,-.006],[.14,.055,.05,-.006]],16)],
  de:()=>HATS.de().hat,jp:()=>HATS.jp().hat};
for(const k of['mod','gun','rkt','snp'])FOOT[k]=FOOT.us;
// engineers wear a hard hat with a brim; the officer a beret
FOOT.eng=()=>[stack([[-.005,.15,.15,0],[.005,.15,.15,0],[.02,.122,.118,0],[.07,.118,.112,0],[.12,.09,.085,0],[.15,.04,.04,0]],18)];
FOOT.off=()=>[stack([[.0,.115,.11,-.01],[.03,.13,.125,-.005],[.06,.12,.13,.01],[.075,.06,.08,.02]],16)];
const C=h=>new THREE.Color(h),SKIN=C(0xa9785a),BOOT=C(0x1d1a17),STEEL=C(0x26272a),WOOD=C(0x4f3520),BRASS=C(0x8a6b34);
const HELM={us:0x4a4c33,uk:0x575337,su:0x3f4a33,de:0x43473f,jp:0x6d6239,mod:0x5a5a40,gun:0x484e36,rkt:0x8a7a56,snp:0x4e5a2a,eng:0xf08a10,off:0x8a1414};
// Weld painted shapes together: [[colour, shapes], ...]
function weld(list){const G=[];for(const[c,gs]of list)for(const g0 of gs.flat()){const g=strip(g0),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));G.push(g);}return mergeGeometries(G);}
let cloth;const material=()=>{if(cloth)return cloth;const m=cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.02});m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader='varying vec3 vO;uniform sampler2D uN;float cB;'+BUMP+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec2 u=vec2(vO.x+vO.z,vO.y);vec4 f=texture2D(uN,u*vec2(1.6,1.3)),w=texture2D(uN,u*6.);cB=f.r*.016+f.b*.01+w.a*.002;diffuseColor.rgb*=.66+.42*f.r+.22*w.g;}').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,cB,1.);');};return m;};
function parts(n,tank,medic){const K=KIT[n],c=k=>K[k].color,F=FACE(),coat=c('coat'),legs=c('legs'),web=c('web'),trim=c('trim');
  const torso=[[coat,[stack([[-.13,.128,.176],[-.02,.127,.172],[.09,.112,.152,.004],[.2,.12,.17,.01],[.32,.128,.19,.012],[.41,.112,.192,.004],[.46,.085,.15,-.004],[.49,.06,.085,-.004]],16)]],[trim,[stack([[.462,.07,.078,-.002],[.515,.062,.066,.002],[.53,.056,.06,.004]],12),box(.012,.4,.03,.128,.22,0,-.04)]],
    [web,[stack([[.045,.127,.168,.002],[.092,.126,.166,.002]],16),...[1,-1].flatMap(s=>[tube([[.125,.09,s*.075],[.142,.3,s*.09],[.07,.462,s*.1],[-.06,.455,s*.09],[-.125,.3,s*.05],[-.12,.09,s*.03]],.013),box(.05,.085,.075,.125,.045,s*.1)])]],
    [BRASS,[box(.012,.04,.05,.131,.068,0)]],[SKIN,limb([0,.47,0],[.012,.6,0],.056,.052)]];
  if(!tank)torso.push([web,[box(.11,.24,.25,-.17,.27,0),box(.07,.13,.12,-.15,.02,.1),box(.06,.05,.26,-.17,.42,0)]],[c('hat'),[cylX(.045,.045,.1,-.2,.0,-.1,10)]]);
  let hat;if(tank){const H=HATS[n]();hat=[[c('hat'),H.hat],[BOOT,[...(H.goggles?[tube([[.06,.045,-.105],[.115,.075,-.05],[.125,.078,0],[.115,.075,.05],[.06,.045,.105]],.012),...[1,-1].map(k=>cylX(.028,.03,.02,.108,.078,k*.036,10))]:[]),...(H.set?[tube([[0,-.02,-.1],[-.01,.1,-.11],[-.012,.142,0],[-.01,.1,.11],[0,-.02,.1]],.009)]:[])]]];}else hat=[[C(HELM[n]),FOOT[n]()],[BOOT,[tube([[.02,0,-.092],[.05,-.09,-.055],[.06,-.135,0],[.05,-.09,.055],[.02,0,.092]],.006)]]];
  const band=[];if(medic){const W=C(0xd9d6cc),R=C(0x1c7a3c);torso.push([W,[box(.09,.17,.2,-.02,.02,.2),box(.09,.17,.2,-.02,.02,-.2)]],[R,[1,-1].flatMap(s=>[box(.05,.09,.012,-.02,.02,s*.302),box(.08,.03,.012,-.02,.02,s*.302)])]);
    hat.push([W,[box(.012,.075,.075,.128,.055,0,-.1),...[1,-1].map(s=>box(.075,.07,.012,0,.055,s*.119))]],[R,[box(.012,.06,.02,.133,.055,0,-.1),box(.012,.02,.06,.133,.055,0,-.1),...[1,-1].flatMap(s=>[box(.02,.055,.012,0,.055,s*.124),box(.055,.02,.012,0,.055,s*.124)])]]);
    band.push([W,[cylY(.074,.071,.09,0,-.14,0,12)]],[R,[1,-1].flatMap(s=>[box(.022,.06,.012,0,-.14,s*.072),box(.055,.022,.012,0,-.14,s*.072)])]);}
  return{torso:weld(torso),head:weld([[SKIN,F.skin],[BOOT,F.dark],...hat.filter(h=>h[1].length)]),
    uarm:weld([[coat,limb([0,0,0],[0,-UA,0],.069,.054)],...band]),farm:weld([[coat,limb([0,0,0],[0,-.17,0],.053,.043)],[trim,limb([0,-.15,0],[0,-.185,0],.044,.043)],[SKIN,hand([0,0,0],[0,-.18,0])]]),
    thigh:weld([[legs,limb([0,0,0],[0,-TH,0],.09,.067)]]),shin:weld([[legs,limb([0,0,0],[0,-.2,0],.067,.058)],[BOOT,[...limb([0,-.17,0],[0,-SH+.02,0],.061,.05),stack([[0,.13,.045,.055],[.045,.125,.044,.05],[.085,.06,.045,0]],10).translate(0,-SH-.07,0)]]])};}
// Things held in the hand. The hand is at zero and forward is +x.
const TOOLS={rifle:()=>weld([[WOOD,[box(.34,.075,.04,-.2,-.03,0,.16),box(.52,.045,.042,.2,.03,0)]],[STEEL,[cylX(.011,.01,.5,.42,.045,0,8),box(.2,.035,.03,.02,.045,0),cylX(.007,.007,.06,.02,.05,.04,6)]]]),
  smg:()=>weld([[WOOD,[box(.26,.07,.04,-.16,-.02,0,.12)]],[STEEL,[cylX(.022,.022,.34,.02,.035,0,10),cylX(.012,.012,.12,.34,.035,0,8),box(.035,.2,.03,.13,-.08,0)]]]),
  pistol:()=>weld([[STEEL,[box(.19,.036,.028,.075,.05,0),box(.036,.1,.026,-.005,-.005,0,-.2)]]]),
  glasses:()=>weld([[BOOT,[1,-1].flatMap(s=>[cylX(.024,.031,.1,0,0,s*.034,12),cylX(.017,.02,.05,-.05,0,s*.032,10)]).concat(box(.05,.018,.07,.02,.01,0))]]),
  grenade:()=>weld([[C(0x3c4129),[ball(.045,0,-.02,0,1,1.25,1,10)]],[STEEL,[cylY(.012,.012,.03,0,.03,0,6)]]]),
  stretcher:()=>weld([[WOOD,[1,-1].map(s=>cylX(.022,.022,2.5,0,0,s*.27,8))],[C(0x6f6a4c),[box(1.85,.025,.54,0,.0,0)]],[STEEL,[box(.03,.03,.54,.95,-.02,0),box(.03,.03,.54,-.95,-.02,0)]]]),
  faust:()=>weld([[C(0x5a5a3c),[cylX(.024,.024,.95,-.05,.1,0,8),cylX(.075,.03,.16,.5,.1,0,10),cylX(.012,.075,.14,.65,.1,0,10)]]]),
  wrench:()=>weld([[STEEL,[box(.3,.03,.014,.1,0,0),box(.07,.075,.018,.26,0,0)]]]),
  lmg:()=>weld([[STEEL,[box(.6,.07,.05,.18,.04,0),cylX(.016,.016,.36,.62,.05,0,8),box(.12,.12,.08,.0,-.04,0),box(.03,.16,.02,.42,-.06,.03,.3),box(.03,.16,.02,.42,-.06,-.03,-.3)]],[C(0x4a4a2a),[box(.12,.1,.1,.02,-.07,.07)]],[BRASS,[box(.02,.02,.14,.0,-.02,.07)]]]),
  tube:()=>weld([[C(0x56643a),[cylX(.065,.065,1.05,.05,.12,0,14),cylX(.08,.065,.14,.62,.12,0,14)]],[STEEL,[box(.14,.12,.1,.0,.02,0),box(.06,.06,.06,.1,.2,-.06)]]]),
  carbine:()=>weld([[STEEL,[box(.5,.05,.04,.15,.04,0),cylX(.01,.01,.2,.48,.05,0,8),box(.04,.12,.03,.05,-.04,0),box(.22,.06,.04,-.16,.02,0),box(.12,.035,.035,.1,.09,0)]]]),
  longrifle:()=>weld([[C(0x4a3a22),[box(.9,.05,.04,.25,.04,0)]],[STEEL,[cylX(.03,.03,.28,.15,.11,0,10),cylX(.011,.011,.3,.8,.05,0,8)]]]),
  medkit:()=>weld([[C(0xe8e6de),[box(.22,.16,.08,0,-.08,0)]],[C(0xc01818),[box(.1,.03,.09,0,-.06,0),box(.03,.1,.09,0,-.06,0)]]]),
  torch:()=>weld([[BRASS,[cylX(.015,.012,.26,0,0,0,8)]],[STEEL,[cylX(.008,.006,.08,.24,-.01,0,6)]]])};
const v=()=>new THREE.Vector3(),A=v(),B=v(),D=v(),X=v(),Y=v(),Z=v(),E=v(),P=v(),M=new THREE.Matrix4(),R=new THREE.Matrix4(),TM=new THREE.Matrix4(),BM=new THREE.Matrix4(),R2=new THREE.Matrix4(),EUL=new THREE.Euler(),Q=new THREE.Quaternion(),ONE=new THREE.Vector3(1,1,1);
// Middle joint of a limb from a to t. pole: which way it bends.
function joint(a,t,l1,l2,pole,out){D.subVectors(t,a);let d=D.length();const m=(l1+l2)*.995;if(d>m){D.multiplyScalar(m/d);t.addVectors(a,D);d=m;}D.multiplyScalar(1/Math.max(d,1e-4));const k=clamp((l1*l1-l2*l2+d*d)/(2*Math.max(d,.02)),-l1,l1),h=Math.sqrt(Math.max(0,l1*l1-k*k));X.copy(pole).addScaledVector(D,-pole.dot(D)).normalize();return out.copy(a).addScaledVector(D,k).addScaledVector(X,h);}
// Place a part that hangs down from a towards b.
function seg(a,b,front,out){Y.subVectors(a,b).normalize();X.copy(front).addScaledVector(Y,-front.dot(Y));if(X.lengthSq()<1e-5)X.set(Y.y,-Y.x,0);X.normalize();Z.crossVectors(X,Y);return out.makeBasis(X,Y,Z).setPosition(a);}
const FRONT=new THREE.Vector3(1,0,0),KNEE=new THREE.Vector3(1,0,0),EL=[new THREE.Vector3(-.35,-.8,.5),new THREE.Vector3(-.35,-.8,-.5)];
export class Rigs{
  constructor(scene){this.scene=scene;this.sets=new Map();this.tools={};}
  mesh(g,n){const m=new THREE.InstancedMesh(g,material(),n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;this.scene.add(m);return m;}
  set(key){let s=this.sets.get(key);if(!s){const tank=key.startsWith('t-'),medic=key.startsWith('m-'),n=tank||medic?key.slice(2):key,N=tank?1:medic?24:96,G=parts(n,tank,medic);s={N};for(const k in G)s[k]=this.mesh(G[k],k==='torso'||k==='head'?N:N*2);this.sets.set(key,s);}return s;}
  tool(k){return this.tools[k]??=this.mesh(TOOLS[k](),20);}
  begin(){for(const s of this.sets.values())for(const k in s)if(k!=='N')s[k].count=0;for(const k in this.tools)this.tools[k].count=0;}
  push(m,mat){if(m.count<m.instanceMatrix.count)m.setMatrixAt(m.count++,mat);}
  // root: where the man stands (a Matrix4). p: {hip:[x,y,z], lean, twist, roll, look, nod, hands:[right,left], feet:[right,left], half, tool, aim}
  draw(key,root,p){const s=this.set(key);R.copy(root).multiply(BM.makeTranslation(...p.hip));TM.copy(R).multiply(BM.makeRotationFromEuler(EUL.set(p.roll||0,p.twist||0,-(p.lean||0),'YZX')));this.push(s.torso,TM);
    M.copy(TM).multiply(BM.makeTranslation(.015,NECK+.075,0)).multiply(BM.makeRotationFromEuler(EUL.set(0,p.look||0,-(p.nod||0)+(p.lean||0)*.7,'YZX')));this.push(s.head,M);
    for(const i of[0,1]){const e=i?-1:1;A.set(0,.405,e*.185);B.set(...p.hands[i]);joint(A,B,UA,FA,EL[i],E);this.push(s.uarm,M.multiplyMatrices(TM,seg(A,E,FRONT,BM)));this.push(s.farm,M.multiplyMatrices(TM,seg(E,B,FRONT,BM)));
      if(i===0&&p.tool){M.copy(TM).multiply(BM.compose(P.set(...(p.toolAt||p.hands[0])),Q.setFromEuler(EUL.set(0,p.tyaw||0,(p.lean||0)+(p.aim||0),'YZX')),ONE));this.push(this.tool(p.tool),M);}
      if(p.half)continue;A.set(0,-.05,e*.09);B.set(...p.feet[i]).sub(P.set(...p.hip));joint(A,B,TH,SH,KNEE,E);this.push(s.thigh,M.multiplyMatrices(R,seg(A,E,FRONT,BM)));this.push(s.shin,M.multiplyMatrices(R,seg(E,B,FRONT,BM)));}}
  end(){const f=m=>{m.visible=m.count>0;if(m.count){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;}};for(const s of this.sets.values())for(const k in s)if(k!=='N')f(s[k]);for(const k in this.tools)f(this.tools[k]);}
}
const S=Math.sin,mix=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k);
const FOOTY=.075;
// Ready-made poses. t runs with time or distance.
export const POSES={
  run(t,low=0){const s=S(t),c=Math.cos(t),st=.4-.12*low;return{hip:[0,.86-.2*low+Math.abs(c)*.035,0],lean:.2+.42*low,twist:s*.1,nod:-.05,feet:[[s*st,FOOTY+Math.max(0,c)*.26,.09],[-s*st,FOOTY+Math.max(0,-c)*.26,-.09]],hands:[[.2+s*.02,.2,.13],[.33,.36+c*.015,-.1]],tool:'rifle',tyaw:.62,aim:.45};},
  stand(t){return{hip:[0,.87+S(t)*.004,0],lean:.03,look:S(t*.31)*.6,feet:[[.05,FOOTY,.13],[-.05,FOOTY,-.13]],hands:[[.2,.16,.13],[.34,.3,-.1]],tool:'rifle',tyaw:.6,aim:.35};},
  kneel(t,k=0){return{hip:[-.05,.5,0],lean:.1,nod:.06,look:-.05,feet:[[-.38,.12,.12],[.3,FOOTY,-.1]],hands:[[.19-k*.04,.43,.1],[.45-k*.04,.45,-.02]],tool:'rifle',aim:k*.06,tyaw:.06};},
  throw(t,half){const w=[-.22,.62,.34],u=[.02,.86,.24],f=[.48,.62,.1],d=[.32,.12,.14],h=t<.45?mix([.2,.2,.15],w,t/.45):t<.6?mix(w,u,(t-.45)/.15):t<.7?mix(u,f,(t-.6)/.1):mix(f,d,(t-.7)/.3);return{hip:[0,.84,0],lean:t<.5?-.12:.24,twist:t<.55?-.5*Math.min(1,t/.4):.3*(1-t),half,feet:[[-.22,FOOTY,.13],[.26,FOOTY,-.11]],hands:[h,[.36-t*.2,.5-t*.25,-.18]],tool:t<.66?'grenade':null};},
  fix(t){return{hip:[-.02,.5,0],lean:.28,nod:.2,look:S(t*.5)*.12,feet:[[-.4,.12,.12],[.28,FOOTY,-.12]],hands:[[.42,.27+S(t*7)*.05,.08],[.4,.32,-.1]],tool:'torch',aim:-.1};},
  glasses(t){return{hip:[0,0,0],half:1,lean:.05,twist:S(t*.35)*.7,nod:.02,hands:[[.19,.655,.075],[.19,.655,-.075]],tool:'glasses',toolAt:[.17,.69,0]};},
  carry(t){const s=S(t),c=Math.cos(t);return{hip:[0,.84+Math.abs(c)*.03,0],lean:.14,feet:[[s*.34,FOOTY+Math.max(0,c)*.2,.09],[-s*.34,FOOTY+Math.max(0,-c)*.2,-.09]],hands:[[.05,-.04,.27],[.05,-.04,-.27]]};},
  lie(){return{hip:[0,.87,0],lean:.04,look:.5,feet:[[.03,FOOTY,.16],[.12,FOOTY+.12,-.12]],hands:[[.14,.12,.24],[.02,.0,-.42]]};},
  hatch(t){return{hip:[0,0,0],half:1,lean:.08,twist:S(t*.4)*.25,look:S(t*.53)*.9,nod:S(t*.7)*.05,hands:[[.27,.1,.27],[.27,.1,-.27]]};},
  pistol(t,kick=0){return{hip:[0,0,0],half:1,lean:.06,nod:.03,hands:[[.48-kick*.05,.47+kick*.03,.03],[.44-kick*.05,.44+kick*.03,-.015]],tool:'pistol',aim:kick*.35};}};
