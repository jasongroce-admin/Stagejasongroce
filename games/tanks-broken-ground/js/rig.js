// Jointed soldiers. Each army's body parts are drawn as instances, so a whole platoon costs a handful of draws.
// A pose is a few targets (hips, hands, feet, lean); the elbows and knees are worked out from those.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {strip,box,cylX,cylY,ball,tube} from './vehicles.js';
import {KIT,HATS,FACE,stack,limb,hand} from './people.js';
import {NOISE,BUMP,clamp} from './core.js';
import {GFX,LIGHT} from './gfx.js';
import {SHADE} from './slim.js';
import {body,rifle,smg,lmg,WEAR} from './squad.js';
const UA=.265,FA=.25,TH=.41,SH=.41,NECK=.6;
// Helmets worn on foot
const FOOT={us:()=>[stack([[-.01,.14,.124,-.004],[.0,.142,.126,-.004],[.05,.135,.118,-.006],[.1,.108,.094,-.006],[.135,.06,.052,-.006]],16),box(.05,.01,.15,.145,.0,0,-.15)],
  uk:()=>[stack([[.045,.185,.165,0],[.055,.187,.167,0],[.065,.128,.112,0],[.1,.112,.098,0],[.128,.07,.062,0]],18)],
  su:()=>[stack([[-.02,.142,.126,-.006],[.05,.132,.116,-.006],[.1,.108,.096,-.006],[.14,.055,.05,-.006]],16)],
  de:()=>HATS.de().hat,jp:()=>HATS.jp().hat};
const C=h=>new THREE.Color(h),SKIN=C(0xa9785a),BOOT=C(0x1d1a17),STEEL=C(0x26272a),WOOD=C(0x4f3520),BRASS=C(0x8a6b34);
for(const n of['it','pl','cn','fi','fr','au','ca','in'])FOOT[n]=()=>HATS[n==='fi'?'suh':n==='cn'||n==='pl'||n==='it'||n==='fr'?'de':'uk']?.().hat||FOOT.su();
const HELM={it:0x5c6048,pl:0x565a42,cn:0x555a4a,fi:0xc8c9c4,fr:0x4f5846,au:0x575337,ca:0x4c4f35,in:0x575337,us:0x4a4c33,uk:0x575337,su:0x3f4a33,de:0x43473f,jp:0x6d6239};
// Weld painted shapes together: [[colour, shapes], ...]
function weld(list){const G=[];for(const[c,gs,kind=0]of list)for(const g0 of gs.flat()){const tint=g0.attributes.tint,g=strip(g0),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){c.toArray(a,i*3);if(tint)for(let j=0;j<3;j++)a[i*3+j]*=tint.array[i*3+j];}g.setAttribute('aK',new THREE.BufferAttribute(new Float32Array(n).fill(kind),1));g.setAttribute('color',new THREE.BufferAttribute(a,3));G.push(g);}return mergeGeometries(G);}
let cloth;const material=()=>{if(cloth)return cloth;const m=cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.02});
  if(!GFX.men){m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
    s.fragmentShader='varying vec3 vO;uniform sampler2D uN;float cB;'+BUMP+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec2 u=vec2(vO.x+vO.z,vO.y);vec4 f=texture2D(uN,u*vec2(1.6,1.3)),w=texture2D(uN,u*6.);cB=f.r*.016+f.b*.01+w.a*.002;diffuseColor.rgb*=.66+.42*f.r+.22*w.g;}').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,cB,1.);');};return m;}
  // Kinds: 0 wool, 1 skin, 2 leather, 3 steel, 4 wood, 5 canvas. Wool is dull and woven, leather and steel catch the light,
  // and skin lets a little sun through where it turns away from it.
  m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};Object.assign(s.uniforms,LIGHT);s.vertexShader='attribute float aK;varying vec3 vO,vOn;varying float vK,vWy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vOn=normal;vK=aK;').replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nvWy=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal).y;\n#else\nvWy=normal.y;\n#endif');
    s.fragmentShader='varying vec3 vO,vOn;varying float vK,vWy;uniform sampler2D uN;uniform vec3 uSv,uSk,uAm;float cB,kR,kM,kS;'+BUMP+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 u=abs(vOn.x)>abs(vOn.z)?vO.zy:vO.xy;vec4 f=texture2D(uN,u*1.9+.37),w=texture2D(uN,u*9.);float K=floor(vK+.5),wool=K<.5||K>5.5&&K<6.5?1.:0.,cv=K>4.5&&K<5.5||K>6.5?1.:0.;if(K>5.5&&K<6.5){vec4 e=texture2D(uN,u*3.1+.13);diffuseColor.rgb=mix(diffuseColor.rgb*1.15,vec3(.055,.065,.03),smoothstep(.5,.54,e.g));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.07,.035),smoothstep(.56,.6,e.r));}if(K>6.5){vec2 k=abs(fract(vec2(vO.x+vO.z,vO.x-vO.z+vO.y)*34.)-.5);diffuseColor.rgb*=mix(1.25,.5,smoothstep(.36,.46,max(k.x,k.y)));}kS=K>.5&&K<1.5?1.:0.;float lea=K>1.5&&K<2.5?1.:0.,st=K>2.5&&K<3.5?1.:0.;
      float soft=wool+cv;diffuseColor.rgb*=mix(mix(.9+.2*w.g,.8+.4*w.g,lea+st*.6),.7+.36*f.r+.24*w.g,soft);
      // dust on the shoulders, sweat and dirt in patches
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.19,.13),(soft*.3+lea*.35+st*.18)*smoothstep(.45,.75,f.g));diffuseColor.rgb*=1.-.3*smoothstep(.1,-.8,vWy)*(1.-kS*.6);
      cB=(f.b*.007+f.r*.006)*soft+w.a*(.0014*soft+.0004*lea+.0003*st+.0002*kS)+w.g*.0005*(lea+st);
      kR=mix(mix(.95,.52+.3*f.g,lea),.5+.3*f.g,st);kR=mix(kR,.56,kS);kM=st*.35;}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=kR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=kM;').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,cB,1.);')
      .replace('#include <emissivemap_fragment>',`{float a=dot(normal,uSv);totalEmissiveRadiance+=diffuseColor.rgb*(1.-.5*kS)*(uAm*.3+uSk*vec3(.5,.42,.3)*(.5-.5*vWy)*.7);totalEmissiveRadiance+=kS*diffuseColor.rgb*uSk*vec3(1.,.36,.2)*smoothstep(-.55,.05,a)*smoothstep(.45,.0,a)*.4;}`);};return m;};
function parts(n,tank,medic,q=1){if(GFX.men)return modern(n,tank,medic,q);const K=KIT[n],c=k=>K[k].color,F=FACE(),coat=c('coat'),legs=c('legs'),web=c('web'),trim=c('trim');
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
// The newer, closer-modelled men. The crew keep their own headgear and overalls.
function modern(n,tank,medic,q,alt=0){let hat,cols;if(tank){const H=HATS[n]();H.hat=H.hat.map(g=>g.rotateZ(.06).translate(-.004,.022,0));const lift=g=>g.rotateZ(.06).translate(-.004,.022,0),K=KIT[n];hat=[[K.hat.color,H.hat,n==='uk'?0:n==='us'?5:2],[BOOT,[...(H.goggles?[tube([[.06,.045,-.105],[.115,.075,-.05],[.125,.078,0],[.115,.075,.05],[.06,.045,.105]],.012),...[1,-1].map(k=>cylX(.028,.03,.02,.108,.078,k*.036,10))]:[]),...(H.set?[tube([[0,-.02,-.1],[-.01,.1,-.11],[-.012,.142,0],[-.01,.1,.11],[0,-.02,.1]],.009)]:[])].map(lift),2]].filter(h=>h[1].length);cols={coat:K.coat.color,legs:K.legs.color,web:K.web.color};}
  const B=body(n,{tank,medic,hat,cols,q,alt});if(alt)return{torso2:weld(B.torso),head2:weld(B.head)};for(const k in B)B[k]=weld(B[k]);return B;}
// Things held in the hand. The hand is at zero and forward is +x.
const TOOLS={rifle:()=>GFX.men?weld(rifle()):weld([[WOOD,[box(.34,.075,.04,-.2,-.03,0,.16),box(.52,.045,.042,.2,.03,0)]],[STEEL,[cylX(.011,.01,.5,.42,.045,0,8),box(.2,.035,.03,.02,.045,0),cylX(.007,.007,.06,.02,.05,.04,6)]]]),
  ...Object.fromEntries(['us','uk','su','de','jp','it','pl','cn','fi','fr','au','ca','in'].flatMap(n=>[['rifle-'+n,()=>weld(rifle(n))],['smg-'+n,()=>weld(smg(n))],['lmg-'+n,()=>weld(lmg(n))]])),
  smg:()=>weld([[WOOD,[box(.26,.07,.04,-.16,-.02,0,.12)]],[STEEL,[cylX(.022,.022,.34,.02,.035,0,10),cylX(.012,.012,.12,.34,.035,0,8),box(.035,.2,.03,.13,-.08,0)]]]),
  pistol:()=>weld([[STEEL,[box(.19,.036,.028,.075,.05,0),box(.036,.1,.026,-.005,-.005,0,-.2)]]]),
  glasses:()=>weld([[BOOT,[1,-1].flatMap(s=>[cylX(.024,.031,.1,0,0,s*.034,12),cylX(.017,.02,.05,-.05,0,s*.032,10)]).concat(box(.05,.018,.07,.02,.01,0))]]),
  grenade:()=>weld([[C(0x3c4129),[ball(.045,0,-.02,0,1,1.25,1,10)]],[STEEL,[cylY(.012,.012,.03,0,.03,0,6)]]]),
  stretcher:()=>weld([[WOOD,[1,-1].map(s=>cylX(.022,.022,2.5,0,0,s*.27,8))],[C(0x6f6a4c),[box(1.85,.025,.54,0,.0,0)]],[STEEL,[box(.03,.03,.54,.95,-.02,0),box(.03,.03,.54,-.95,-.02,0)]]]),
  faust:()=>weld([[C(0x5a5a3c),[cylX(.024,.024,.95,-.05,.1,0,8),cylX(.075,.03,.16,.5,.1,0,10),cylX(.012,.075,.14,.65,.1,0,10)]]]),
  bazooka:()=>weld([[C(0x4a4d33),[cylX(.034,.034,1.38,-.05,.1,0,12),cylX(.045,.045,.03,.63,.1,0,12),cylX(.045,.045,.03,-.73,.1,0,12)]],[WOOD,[box(.16,.09,.03,-.22,.01,0),box(.035,.11,.03,.02,.0,0)]]]),
  piat:()=>weld([[C(0x4d4f36),[cylX(.045,.045,.62,-.1,.08,0,12),cylX(.055,.055,.3,.34,.06,0,10),box(.05,.2,.12,-.44,.04,0)]],[STEEL,[cylX(.03,.055,.16,.5,.1,0,10),box(.02,.2,.02,.2,-.06,0)]]]),
  mortar:()=>weld([[STEEL,[box(.4,.04,.34,-.42,.03,0),cylX(.044,.044,1.2,0,0,0,12).rotateZ(1.05).translate(-.38,.06,0),...[1,-1].map(s=>box(.025,.86,.025,.14,.4,s*.17,.34))]],[C(0x4a4d33),[box(.42,.2,.22,-.55,.1,.55),box(.42,.2,.22,-.1,.1,.6)]]]),
  wrench:()=>weld([[STEEL,[box(.3,.03,.014,.1,0,0),box(.07,.075,.018,.26,0,0)]]]),
  torch:()=>weld([[BRASS,[cylX(.015,.012,.26,0,0,0,8)]],[STEEL,[cylX(.008,.006,.08,.24,-.01,0,6)]]])};
const v=()=>new THREE.Vector3(),A=v(),B=v(),D=v(),X=v(),Y=v(),Z=v(),E=v(),P=v(),M=new THREE.Matrix4(),R=new THREE.Matrix4(),TM=new THREE.Matrix4(),BM=new THREE.Matrix4(),R2=new THREE.Matrix4(),EUL=new THREE.Euler(),Q=new THREE.Quaternion(),ONE=new THREE.Vector3(1,1,1);
// Middle joint of a limb from a to t. pole: which way it bends.
function joint(a,t,l1,l2,pole,out){D.subVectors(t,a);let d=D.length();const m=(l1+l2)*.995;if(d>m){D.multiplyScalar(m/d);t.addVectors(a,D);d=m;}D.multiplyScalar(1/Math.max(d,1e-4));const k=clamp((l1*l1-l2*l2+d*d)/(2*Math.max(d,.02)),-l1,l1),h=Math.sqrt(Math.max(0,l1*l1-k*k));X.copy(pole).addScaledVector(D,-pole.dot(D)).normalize();return out.copy(a).addScaledVector(D,k).addScaledVector(X,h);}
// Place a part that hangs down from a towards b.
function seg(a,b,front,out){Y.subVectors(a,b).normalize();X.copy(front).addScaledVector(Y,-front.dot(Y));if(X.lengthSq()<1e-5)X.set(Y.y,-Y.x,0);X.normalize();Z.crossVectors(X,Y);return out.makeBasis(X,Y,Z).setPosition(a);}
const FRONT=new THREE.Vector3(1,0,0),KNEE=new THREE.Vector3(1,0,0),EL=[new THREE.Vector3(-.35,-.8,.5),new THREE.Vector3(-.35,-.8,-.5)];
const TINT=new THREE.Color();
const shadeMat=new THREE.MeshBasicMaterial();
export class Rigs{
  constructor(scene){this.scene=scene;this.sets=new Map();this.tools={};}
  mesh(g,n){const m=new THREE.InstancedMesh(g,material(),n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;this.scene.add(m);return m;}
  set(key){let s=this.sets.get(key);if(!s){const far=key.endsWith('~'),kk=far?key.slice(0,-1):key,tank=kk.startsWith('t-'),medic=kk.startsWith('m-'),n=tank||medic?kk.slice(2):kk,N=tank?1:medic?4:16,G=parts(n,tank,medic,far?0:1);if(GFX.men&&!tank&&!medic)Object.assign(G,modern(n,tank,medic,far?0:1,1));s={N};for(const k in G)s[k]=this.mesh(G[k],/^(torso|head)/.test(k)?N:N*2);this.sets.set(key,s);if(GFX.plain&&GFX.men&&!far){const f=parts(n,tank,medic,0);if(s.torso2)Object.assign(f,modern(n,tank,medic,0,1));for(const k in f)if(s[k])this.dim(s[k],f[k]);}}return s;}
  // A near man's shadow comes from the plainer body that stands in for the men further off.
  dim(m,g){const d=new THREE.InstancedMesh(g,shadeMat,1);d.instanceMatrix=m.instanceMatrix;d.frustumCulled=false;d.castShadow=true;m.castShadow=false;d.layers.set(SHADE);Object.defineProperty(d,'count',{get:()=>m.count,set(){}});Object.defineProperty(d,'visible',{get:()=>m.visible,set(){}});this.scene.add(d);}
  tool(k){return this.tools[k]??=this.mesh(TOOLS[k](),20);}
  begin(){for(const s of this.sets.values())for(const k in s)if(k!=='N')s[k].count=0;for(const k in this.tools)this.tools[k].count=0;}
  push(m,mat,tint){if(m.count<m.instanceMatrix.count){if(tint){m.setColorAt(m.count,tint);m.instanceColor.needsUpdate=true;}m.setMatrixAt(m.count++,mat);}}
  // root: where the man stands (a Matrix4). p: {hip:[x,y,z], lean, twist, roll, look, nod, hands:[right,left], feet:[right,left], half, tool, aim}
  draw(key,root,p,ph=0,far=false,alt=0){if(far&&GFX.men)key+='~';const s=this.set(key),t=GFX.men?TINT.setRGB(1+Math.sin(ph*7)*.13,1+Math.sin(ph*7+.5)*.11,1+Math.sin(ph*11)*.15):null;R.copy(root).multiply(BM.makeTranslation(...p.hip));TM.copy(R).multiply(BM.makeRotationFromEuler(EUL.set(p.roll||0,p.twist||0,-(p.lean||0),'YZX')));this.push(alt&&s.torso2||s.torso,TM,t);
    M.copy(TM).multiply(BM.makeTranslation(.015,NECK+.075,0)).multiply(BM.makeRotationFromEuler(EUL.set(0,p.look||0,-(p.nod||0)+(p.lean||0)*.7,'YZX')));this.push(alt&&s.head2||s.head,M);
    for(const i of[0,1]){const e=i?-1:1;A.set(0,.405,e*.185);B.set(...p.hands[i]);joint(A,B,UA,FA,EL[i],E);this.push(s.uarm,M.multiplyMatrices(TM,seg(A,E,FRONT,BM)),t);this.push(s.farm,M.multiplyMatrices(TM,seg(E,B,FRONT,BM)),t);
      if(i===0&&p.tool){M.copy(TM).multiply(BM.compose(P.set(...(p.toolAt||p.hands[0])),Q.setFromEuler(EUL.set(0,p.tyaw||0,(p.lean||0)+(p.aim||0),'YZX')),ONE));this.push(this.tool(p.tool),M);}
      if(p.half)continue;A.set(0,-.05,e*.09);B.set(...p.feet[i]).sub(P.set(...p.hip));joint(A,B,TH,SH,KNEE,E);this.push(s.thigh,M.multiplyMatrices(R,seg(A,E,FRONT,BM)),t);this.push(s.shin,M.multiplyMatrices(R,seg(E,B,FRONT,BM)),t);}}
  end(){const f=m=>{m.visible=m.count>0;if(m.count){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;}};for(const s of this.sets.values())for(const k in s)if(k!=='N')f(s[k]);for(const k in this.tools)f(this.tools[k]);}
}
const S=Math.sin,mix=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k);
const FOOTY=.075;
// Ready-made poses. t runs with time or distance.
export const POSES={
  run(t,low=0){const s=S(t),c=Math.cos(t),st=.4-.12*low;return{hip:[0,.86-.2*low+Math.abs(c)*.035,0],lean:.2+.42*low,twist:s*.1,nod:-.05,feet:[[s*st,FOOTY+Math.max(0,c)*.26,.09],[-s*st,FOOTY+Math.max(0,-c)*.26,-.09]],hands:[[.2+s*.02,.2,.13],[.33,.36+c*.015,-.1]],tool:'rifle',tyaw:.62,aim:.45};},
  // Weapon at the ready, knees bent, weight forward
  stand(t){return{hip:[-.02,.81+S(t)*.005,0],lean:.17+S(t*.23)*.02,twist:-.12+S(t*.31)*.12,look:S(t*.31)*.55,nod:.02,feet:[[-.2,FOOTY,.17],[.2,FOOTY,-.13]],hands:[[.2,.2,.12],[.42,.27,-.1]],tool:'rifle',tyaw:.5,aim:-.2+S(t*.31)*.04};},
  kneel(t,k=0){return{hip:[-.05,.5,0],lean:.1,nod:.06,look:-.05,feet:[[-.38,.12,.12],[.3,FOOTY,-.1]],hands:[[.19-k*.04,.43,.1],[.45-k*.04,.45,-.02]],tool:'rifle',aim:k*.06,tyaw:.06};},
  throw(t,half){const w=[-.22,.62,.34],u=[.02,.86,.24],f=[.48,.62,.1],d=[.32,.12,.14],h=t<.45?mix([.2,.2,.15],w,t/.45):t<.6?mix(w,u,(t-.45)/.15):t<.7?mix(u,f,(t-.6)/.1):mix(f,d,(t-.7)/.3);return{hip:[0,.84,0],lean:t<.5?-.12:.24,twist:t<.55?-.5*Math.min(1,t/.4):.3*(1-t),half,feet:[[-.22,FOOTY,.13],[.26,FOOTY,-.11]],hands:[h,[.36-t*.2,.5-t*.25,-.18]],tool:t<.66?'grenade':null};},
  fix(t){return{hip:[-.02,.5,0],lean:.28,nod:.2,look:S(t*.5)*.12,feet:[[-.4,.12,.12],[.28,FOOTY,-.12]],hands:[[.42,.27+S(t*7)*.05,.08],[.4,.32,-.1]],tool:'torch',aim:-.1};},
  glasses(t){return{hip:[0,0,0],half:1,lean:.05,twist:S(t*.35)*.7,nod:.02,hands:[[.19,.655,.075],[.19,.655,-.075]],tool:'glasses',toolAt:[.17,.69,0]};},
  carry(t){const s=S(t),c=Math.cos(t);return{hip:[0,.84+Math.abs(c)*.03,0],lean:.14,feet:[[s*.34,FOOTY+Math.max(0,c)*.2,.09],[-s*.34,FOOTY+Math.max(0,-c)*.2,-.09]],hands:[[.05,-.04,.27],[.05,-.04,-.27]]};},
  lie(){return{hip:[0,.87,0],lean:.04,look:.5,feet:[[.03,FOOTY,.16],[.12,FOOTY+.12,-.12]],hands:[[.14,.12,.24],[.02,.0,-.42]]};},
  hatch(t){return{hip:[0,0,0],half:1,lean:.08,twist:S(t*.4)*.25,look:S(t*.53)*.9,nod:S(t*.7)*.05,hands:[[.27,.1,.27],[.27,.1,-.27]]};},
  pistol(t,kick=0){return{hip:[0,0,0],half:1,lean:.06,nod:.03,hands:[[.48-kick*.05,.47+kick*.03,.03],[.44-kick*.05,.44+kick*.03,-.015]],tool:'pistol',aim:kick*.35};}};
