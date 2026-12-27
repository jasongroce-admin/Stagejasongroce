// Vehicle models: every plate, wheel and track link is real geometry.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {NOISE,BUMP} from './core.js';
const strip=g=>{g=g.index?g.toNonIndexed():g;for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);return g;};
const box=(w,h,d,x=0,y=0,z=0,rz=0,ry=0,rx=0)=>strip(new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z));
const cylX=(r1,r2,l,x=0,y=0,z=0,n=18)=>strip(new THREE.CylinderGeometry(r2,r1,l,n).rotateZ(-Math.PI/2).translate(x+l/2,y,z));
const cylY=(r1,r2,h,x=0,y=0,z=0,n=18)=>strip(new THREE.CylinderGeometry(r2,r1,h,n).translate(x,y+h/2,z));
const cylZ=(r,l,x=0,y=0,z=0,n=18)=>strip(new THREE.CylinderGeometry(r,r,l,n).rotateX(Math.PI/2).translate(x,y,z));
const side=(pts,w,b=.05,z=0)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));return strip(new THREE.ExtrudeGeometry(s,{depth:w-b*2,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1}).translate(0,0,-w/2+b+z));};
const top=(pts,h,b=.06,y=0)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));return strip(new THREE.ExtrudeGeometry(s,{depth:h-b*2,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1}).rotateX(-Math.PI/2).translate(0,y+b,0));};
const ball=(r,x=0,y=0,z=0,sx=1,sy=1,sz=1,n=18)=>strip(new THREE.SphereGeometry(r,n,n*.7|0).scale(sx,sy,sz).translate(x,y,z));
const tube=(pts,r)=>strip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),pts.length*4,r,5));
// For every corner: how far it is from the opposite edge, if that edge is a real corner of the metal. The paint shader
// turns this into worn, bright edges. Stored plus one, so parts without it read as "no edge".
function edges(g){const p=g.attributes.position.array,n=p.length/9,map=new Map(),N=new Float32Array(n*3),K=new Array(n*3),out=new Float32Array(n*9);
  const key=i=>Math.round(p[i]*200)+','+Math.round(p[i+1]*200)+','+Math.round(p[i+2]*200);
  for(let t=0;t<n;t++){const o=t*9,ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z)||1;N[t*3]=x/l;N[t*3+1]=y/l;N[t*3+2]=z/l;
    const k=[key(o),key(o+3),key(o+6)];for(let e=0;e<3;e++){const a=k[(e+1)%3],b=k[(e+2)%3],q=a<b?a+'|'+b:b+'|'+a;K[t*3+e]=q;const m=map.get(q);m===undefined?map.set(q,t):map.set(q,Array.isArray(m)?[...m,t]:[m,t]);}}
  for(let t=0;t<n;t++){const o=t*9,area=(()=>{const ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2];return Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);})();
    for(let e=0;e<3;e++){const m=map.get(K[t*3+e]);let hard=!Array.isArray(m);if(!hard)for(const u of m)if(u!==t&&N[t*3]*N[u*3]+N[t*3+1]*N[u*3+1]+N[t*3+2]*N[u*3+2]<.8){hard=true;break;}
      const i=o+((e+1)%3)*3,j=o+((e+2)%3)*3,L=Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2])||1,h=area/L;for(let c=0;c<3;c++)out[t*9+c*3+e]=1+(hard?(c===e?h:0):9);}}
  g.setAttribute('aE',new THREE.BufferAttribute(out,3));return g;}
const M=(a)=>edges(mergeGeometries(a.map(strip)));
// Weather that sits on the metal, shared by every painted surface: rain darkens it and makes it shine, snow settles on top.
export const WEATHER={wet:{value:0},snow:{value:0}};
const cache=new Map();
export function paint(c1,c2,camo=.5,dirt=0x6a5a44,rough=.62){const key=[c1,c2,camo,dirt,rough].join();if(cache.has(key))return cache.get(key);const m=new THREE.MeshStandardMaterial({color:c1,roughness:rough,metalness:.18});
  m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.uniforms.uC2={value:new THREE.Color(c2)};s.uniforms.uDi={value:new THREE.Color(dirt)};s.uniforms.uCa={value:camo};s.uniforms.uWet=WEATHER.wet;s.uniforms.uSnow=WEATHER.snow;
    s.vertexShader='attribute vec3 aE;attribute float aL;varying float vH;varying vec3 vO,vOn,vE;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vOn=normal;vE=aE;vH=position.y+aL;vUp=normalize(mat3(modelMatrix)*normal).y;');
    s.fragmentShader='varying vec3 vO,vOn,vE;varying float vUp,vH;uniform sampler2D uN;uniform vec3 uC2,uDi;uniform float uCa,uWet,uSnow;float pR,pB,pM;'+BUMP+'\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 q=vO,an=abs(vOn);vec2 uv=an.z>.6?q.xy:an.y>.6?q.xz:q.zy;vec4 a=texture2D(uN,uv*.07+q.z*.05),b=texture2D(uN,uv*.37),c=texture2D(uN,uv*1.7);
      vec3 col=mix(diffuseColor.rgb,uC2,smoothstep(.0,.03,a.r*.75+b.r*.25-(1.-uCa)));
      col*=.72+.4*b.g+.16*c.a;float dk=smoothstep(1.55,.1,vH+(b.r-.5)*1.3)*.72+smoothstep(.62,.85,b.b*.5+a.g*.5)*.3;col=mix(col,uDi*(.6+.5*c.g),clamp(dk,0.,.85));
      float ch=smoothstep(.79,.86,c.b*.55+b.b*.45);col=mix(col,vec3(.17,.15,.13),ch*.8);
      float st=smoothstep(.6,.9,texture2D(uN,vec2(uv.x*1.2,uv.y*.09)).r)*(1.-an.y)*.35;col*=1.-st;
      // Worn edges: paint rubs off to bare metal first where plates meet, with a pale scuffed rim around it.
      float ed=min(vE.x,min(vE.y,vE.z))-1.;pM=.1;if(ed>-.5){float w=c.r*.6+b.r*.6+a.g*.3;float rim=smoothstep(.075,.0,ed)*smoothstep(.35,.8,w);col=mix(col,col*1.35+.03,rim*.55);float bare=smoothstep(.03*w*1.5,.0,ed)*smoothstep(.55,.95,w);col=mix(col,vec3(.36,.35,.33),bare*.85);pM=mix(pM,.85,bare);ch=max(ch,bare);
        // Grime settles in thin lines just inside the panels.
        col*=1.-.22*smoothstep(.16,.08,ed)*smoothstep(.05,.09,ed)*b.b;}
      // Rust runs down from chips, dust lies on top, rain streaks it.
      float rs=smoothstep(.72,.95,texture2D(uN,vec2(uv.x*.9+.3,uv.y*.06)).g+ch*.1)*(1.-an.y);col=mix(col,vec3(.21,.1,.045),rs*.35);
      float du=smoothstep(.45,1.,vUp)*(1.-uWet)*(.35+.4*b.r);col=mix(col,uDi*1.15,du*.42);
      pR=mix(roughness,.95,clamp(dk+du*.5,0.,1.))-ch*.25;pR=mix(pR,.2+.25*b.r,uWet*(.55+.45*smoothstep(.3,.7,b.g)));col*=1.-.32*uWet;
      float sn=uSnow*smoothstep(.55,.85,vUp+(b.r-.5)*.5)*smoothstep(.25,.5,b.g+a.r*.4);col=mix(col,vec3(.86,.9,.95),sn);pR=mix(pR,.85,sn);pM*=1.-sn;
      diffuseColor.rgb=col;pB=b.g*.011+c.a*.003+c.g*.003+sn*.05;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=pR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=pM;').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,pB,1.);');};cache.set(key,m);return m;}
const steel=new THREE.MeshStandardMaterial({color:0x2a2a29,roughness:.55,metalness:.7}),rubber=new THREE.MeshStandardMaterial({color:0x1b1a19,roughness:.95}),glass=new THREE.MeshStandardMaterial({color:0x101a1e,roughness:.08,metalness:.2}),burnt=paint(0x1a1816,0x3a2216,.42,0x15110e,.95),glow=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(4)}),redGlow=glow(0xff3a18);
const trackM=paint(0x3b3733,0x57432f,.45,0x4a3b2c,.55),grille=new THREE.MeshStandardMaterial({color:0x0c0b0a,roughness:.9}),canvas=paint(0x6e6748,0x5a5238,.5,0x5d4f3a,.96),wood=paint(0x7a5a34,0x5e4124,.5,0x4a3b2c,.85),brass=new THREE.MeshStandardMaterial({color:0x9a7a3a,roughness:.4,metalness:.8});
const cloth={us:paint(0x5d5a3c,0x4c4a30,.3,0x4a4030,.95),su:paint(0x2c2a28,0x35322c,.3,0x4a4030,.95),uk:paint(0x5a4c34,0x4a3e2a,.3,0x4a4030,.95)},skin=new THREE.MeshStandardMaterial({color:0xb98465,roughness:.7});
// One track link: shoe, two raised bars that bite the ground, a guide horn inside, and the pins at its ends.
const linkG=M([box(.24,.05,.54),box(.05,.06,.5,-.05,-.045,0),box(.05,.06,.5,.06,-.045,0),box(.08,.14,.07,0,.09,.05),box(.08,.14,.07,0,.09,-.05),cylZ(.032,.56,-.14,.005,0,6),box(.1,.04,.12,.13,0,.2),box(.1,.04,.12,.13,0,-.2)]);
const O=new THREE.Object3D();
class Base{
  constructor(){this.g=new THREE.Group();this.meshes=[];this.spin=0;}
  add(parent,mat,geos){const G=M(geos),m=new THREE.Mesh(G,mat);// Turrets start at their own zero, so tell the paint how high they sit.
    if(parent!==this.g){const n=G.attributes.position.count;G.setAttribute('aL',new THREE.BufferAttribute(new Float32Array(n).fill(2),1));}m.castShadow=m.receiveShadow=true;parent.add(m);this.meshes.push(m);return m;}
  gun(x,y,z=0){const t=new THREE.Group();t.position.set(x,y,z);this.g.add(t);const b=new THREE.Group();t.add(b);this.turret=t;this.barrel=b;return t;}
  // Belt path given as points (x,y) round the running gear.
  tracks(pts,zs,links=44){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],0)),true,'catmullrom',.25);this.path=c;this.zs=zs;this.links=links;this.trk=new THREE.InstancedMesh(linkG,trackM,links*zs.length);this.trk.castShadow=true;this.trk.frustumCulled=false;this.g.add(this.trk);this.len=c.getLength();this.tab=c.getSpacedPoints(400);this.roll(0);}
  wheels(list,r,zs,w=.34){// A painted disc with a dished face, hub cap and bolts inside a rubber tyre. Drive wheels get teeth instead of a tyre.
    const drive=r<.42&&list.length===2&&w>=.34,T=drive?14:0,q=r*.8,body=[cylZ(drive?r:q,w*(drive?.8:.92),0,0,0,24),cylZ(r*.62,w+.03,0,0,0,18),cylZ(r*.3,w+.12,0,0,0,12),cylZ(r*.16,w+.18,0,0,0,8),...Array.from({length:8},(_,i)=>cylZ(.032,w+.07,Math.cos(i*.785)*r*.48,Math.sin(i*.785)*r*.48,0,6)),...Array.from({length:T},(_,i)=>box(.09,.09,w*.5,Math.cos(i/T*6.283)*(r+.02),Math.sin(i/T*6.283)*(r+.02),0,i/T*6.283))];
    const put=(g,m)=>{const im=new THREE.InstancedMesh(g,m,list.length*zs.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;this.g.add(im);(this.wh=this.wh||[]).push({im,list,r,zs});};
    put(M(body),this.wmat||steel);if(!drive)put(M([strip(new THREE.LatheGeometry([[q-.01,-w/2],[r-.02,-w/2],[r,-w/2+.03],[r,w/2-.03],[r-.02,w/2],[q-.01,w/2]].map(a=>new THREE.Vector2(...a)),26).rotateX(Math.PI/2))]),rubber);this.roll(0);}
  roll(d){this.spin+=d;if(this.trk){const n=this.links,T=this.tab;let k=0;for(const z of this.zs)for(let i=0;i<n;i++){let u=((i/n-this.spin/this.len)%1+1)%1*400;const a=T[Math.floor(u)],b=T[(Math.floor(u)+3)%400];O.position.set(a.x,a.y,z);O.rotation.set(0,0,Math.atan2(b.y-a.y,b.x-a.x));O.scale.set(this.len/n/.3*.94,1,1);O.updateMatrix();this.trk.setMatrixAt(k++,O.matrix);}this.trk.instanceMatrix.needsUpdate=true;}
    for(const w of this.wh||[]){let k=0;for(const z of w.zs)for(const p of w.list){O.position.set(p[0],p[1],z);O.rotation.set(0,0,-this.spin/w.r);O.scale.setScalar(1);O.updateMatrix();w.im.setMatrixAt(k++,O.matrix);}w.im.instanceMatrix.needsUpdate=true;}}
  burn(){for(const m of this.meshes)m.material=burnt;if(this.trk)this.trk.material=burnt;for(const w of this.wh||[])w.im.material=burnt;}
  dispose(){this.g.parent?.remove(this.g);this.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}
  // A second vehicle of the same kind shares every bit of metal with the first and only keeps its own positions.
  copy(){const v=new Base(),m=new Map(),a=[],b=[];v.g=this.g.clone(true);this.g.traverse(o=>a.push(o));v.g.traverse(o=>b.push(o));a.forEach((o,i)=>m.set(o,b[i]));const f=x=>x&&x.isObject3D?m.get(x)||x:x;
    for(const k in this)if(k!=='g')v[k]=k==='wh'?this.wh.map(w=>({...w,im:f(w.im)})):Array.isArray(this[k])?this[k].map(f):f(this[k]);return v;}
}
// Build each kind once, then hand out copies.
const made=new Map(),once=(name,fn)=>(p,...a)=>{const k=[name,p.uuid,...a].join();let v=made.get(k);if(!v){if(made.size>60)made.clear();made.set(k,v=fn(p,...a));}return v.copy();};
const PATH=[[-2.5,.06],[-1.2,.05],[0,.05],[1.2,.05],[2.4,.07],[3.1,.42],[3.38,.82],[3.05,1.14],[1.5,1.12],[0,1.09],[-1.5,1.11],[-2.95,1.14],[-3.32,.82],[-3.05,.4]];
// style 0: player, 1: line tank (round turret), 2: heavy
export function tank(p,style=0,scale=1){const v=new Base(),k=style;v.wmat=p;
  v.add(v.g,p,[side([[-3.35,.62],[-3.2,1.3],[2.7,1.32],[3.62,1.02],[3.15,.52]],2.3),side([[-3.55,1.2],[-3.6,1.62],[-3.3,1.82],[1.15,1.84],[3.35,1.38],[3.6,1.2],[3.4,1.12]],3.56),
    ...[-1,1].flatMap(s=>[0,1,2,3,4,5].map(i=>box(1.06,.46+(i>3?-.08:0),.07,-2.9+i*1.13,1.1+(i>3?.05:0),s*1.82,0,0,s*.05))),
    box(1.5,.14,2.5,-2.5,1.9),...[0,1,2,3,4,5].map(i=>box(.08,.1,2.2,-3.08+i*.24,1.98)),box(.5,.34,.72,-3.72,1.4,1),box(.5,.34,.72,-3.72,1.4,-1),box(1.1,.2,.42,.2,1.93,1.5),box(1.1,.2,.42,.2,1.93,-1.5),box(.22,.2,.3,3.12,1.6,1.25),box(.22,.2,.3,3.12,1.6,-1.25),box(.1,.12,2.9,3.25,1.42,0,-.42)]);
  v.add(v.g,steel,[cylZ(.13,.16,3.6,.78,1),cylZ(.13,.16,3.6,.78,-1),cylX(.13,.13,.8,-3.9,1.72,.35),cylX(.13,.13,.8,-3.9,1.72,-.35),tube([[-3,1.98,-1.35],[-1,1.98,-1.4],[1,1.93,-1.35]],.04),box(1.5,.06,.12,-1.3,1.9,1.62)]);
  v.add(v.g,glass,[box(.06,.14,.2,3.24,1.62,1.25),box(.06,.14,.2,3.24,1.62,-1.25),box(.1,.12,.5,1.35,1.86,.6,-.25)]);
  v.tracks(PATH,[-1.46,1.46]);v.wheels([-2.35,-1.42,-.48,.46,1.4,2.32].map(x=>[x,.47]),.41,[-1.46,1.46]);v.wheels([[-3.02,.76],[3.05,.78]],.32,[-1.46,1.46],.4);
  const t=v.gun(-.25,1.83);
  if(k===1){v.add(t,p,[strip(new THREE.LatheGeometry([[0,.86],[.55,.84],[1.05,.66],[1.42,.32],[1.5,.02],[1.42,0]].map(a=>new THREE.Vector2(...a)).reverse(),26).scale(1.12,1,1)),cylY(.44,.4,.22,-.35,.76,.4),cylY(.34,.3,.14,-.3,.8,-.5),box(.62,.4,1.6,-1.6,.32),...[-1,1].flatMap(s=>[0,1,2].map(i=>box(.4,.34,.1,.95-i*.42,.44,s*(.98+i*.14),0,s*(.6-i*.2))))]);}
  else{const w=k===2?1.25:1;v.add(t,p,[top([[-1.95,-1.12*w],[-1.95,1.12*w],[-.4,1.38*w],[1.05,1.12*w],[1.72,.52],[1.72,-.52],[1.05,-1.12*w],[-.4,-1.38*w]],.86),top([[-1.8,-1],[-1.8,1],[.3,1.1],[.9,.7],[.9,-.7],[.3,-1.1]],.12,.03,.86),cylY(.46,.42,.26,-.5,.94,.48),cylY(.36,.33,.16,-.45,.94,-.55),box(.78,.56,2.05,-2.36,.45),box(.3,.32,.42,.55,1.06,.62),...[-1,1].flatMap(s=>[0,1,2].map(i=>cylX(.07,.07,.32,.35+i*.2,.62,s*(1.28*w-.02*i),8)))]);}
  v.add(t,steel,[cylY(.035,.02,1.9,-1.75,.9,-.7,6),cylY(.05,.05,.2,-.5,1.2,.48,8),cylX(.045,.03,1.15,-.45,1.42,.48,8),box(.5,.18,.16,-.5,1.42,.48),...[0,1,2,3].map(i=>box(.04,.5,2.1,-2.02-i*.23,.5,0)).slice(0,1)]);
  v.add(t,glass,[box(.06,.18,.26,.72,1.08,.62),box(.05,.1,.5,-.02,1.02,.48)]);
  const b=v.barrel;b.position.set(k===1?1.25:1.62,.42,0);const L=k===2?4.6:4.1,zs=k===2?[-.38,.38]:[0];
  v.add(b,p,[box(.62,.56,k===2?1.4:.86,.1,0,0),...zs.flatMap(z=>[cylX(.17,.15,1.5,.3,0,z),cylX(.12,.1,L-1.4,1.5,0,z),cylX(.19,.19,.62,1.95,0,z)])]);
  v.add(b,steel,zs.flatMap(z=>[cylX(.17,.17,.16,L-.32,0,z),cylX(.17,.17,.16,L+.02,0,z),cylX(.1,.1,.6,L-.4,0,z)]));
  v.muzzle=L+.25;v.hl=3.7;v.ht=2.9;v.g.scale.setScalar(scale);v.scale=scale;return v;}
export function buggy(p){const v=new Base();v.add(v.g,p,[side([[-1.7,.5],[-1.75,1.05],[-.5,1.12],[.55,1.08],[1.75,.86],[1.85,.55]],1.5),box(.9,.08,1.9,-1.25,1.12),box(.9,.08,1.9,1.2,1),box(.5,.45,1.2,-1.35,1.35),box(.12,.3,1.7,1.95,.62)]);
  const r=(a)=>tube(a,.045);v.add(v.g,steel,[...[-.68,.68].flatMap(z=>[r([[.65,1.05,z],[.2,1.95,z],[-.8,1.98,z],[-1.2,1.1,z]])]),box(.06,.06,1.4,.2,1.95),box(.06,.06,1.4,-.8,1.98),box(.5,.5,.5,-.25,1.2,.35),box(.5,.5,.5,-.25,1.2,-.35)]);
  v.wmat=rubber;v.wheels([[-1.25,.5],[1.3,.5]],.5,[-.98,.98],.36);const t=v.gun(-.4,2.02);v.add(t,p,[box(.06,.55,.9,.35,.2),cylY(.2,.2,.1,0,-.05,0)]);v.add(v.barrel,steel,[cylX(.06,.05,1.35,.1,.15,.1),cylX(.06,.05,1.35,.1,.15,-.1),box(.5,.2,.35,0,.15)]);v.muzzle=1.5;v.hl=2.1;v.ht=2.2;v.scale=1;return v;}
export function truck(p,kind='mortar'){const v=new Base();v.add(v.g,p,[box(6.4,.3,1.5,0,.95),side([[1.5,1],[1.5,2.75],[2.6,2.75],[3.05,1.9],[3.4,1.75],[3.4,.85]],2.3),box(.2,.3,2.4,3.5,.75),box(3.9,.16,2.4,-1.3,1.25),...(kind==='mortar'?[box(3.9,.3,.08,-1.3,1.45,1.16),box(3.9,.3,.08,-1.3,1.45,-1.16)]:[])]);
  v.add(v.g,glass,[box(.06,.62,1.9,2.88,2.3,0,.42),box(.7,.5,2.34,2.15,2.3)]);v.add(v.g,steel,[cylY(.08,.08,1.3,1.3,1.5,.95,8),cylZ(.4,.4,.55,.95,.95),box(1,.4,.4,.4,.85,-.9)]);
  v.wmat=rubber;v.wheels([[-2.6,.55],[-1.4,.55],[2.35,.55]],.55,[-1.02,1.02],.42);const t=v.gun(-1.3,1.45);
  if(kind==='mortar'){v.add(t,p,[cylY(.8,.7,.35),box(.9,.6,1.2,0,.5)]);v.add(v.barrel,steel,[cylX(.24,.21,2.5,-.3),cylX(.27,.27,.18,2.02),box(.6,.5,.6,-.2,0)]);v.barrel.position.y=.7;v.muzzle=2.3;}
  else{v.add(t,p,[cylY(.8,.7,.35),box(.4,.9,1.6,0,.5)]);v.add(v.barrel,p,[box(3.4,.9,1.9,0,.2),...[-.6,0,.6].flatMap(z=>[0,1].map(j=>cylX(.2,.2,.14,1.66,.42-j*.44,z,12)))]);v.add(v.barrel,steel,[...[-.6,0,.6].flatMap(z=>[0,1].map(j=>cylX(.14,.02,.3,1.7,.42-j*.44,z,10)))]);v.barrel.position.y=1.1;v.muzzle=1.8;}
  v.hl=3.5;v.ht=2.9;v.scale=1;return v;}
export function heli(p){const v=new Base();v.add(v.g,p,[ball(1.15,.6,1.4,0,1.75,.95,.85,22),side([[-1,1.2],[-1,2.1],[-5.4,2.05],[-5.8,1.75]],.5,.12),side([[-5.1,1.8],[-5.9,3.3],[-6.4,3.3],[-6,1.7]],.16,.04),box(.9,.08,2.2,-5.5,2),box(1.9,.62,1,-.4,2.42),box(.9,.12,3.6,-.1,1.2),box(.5,.3,.3,2.3,.9)]);
  v.add(v.g,glass,[ball(.92,1.45,1.62,0,1.15,.78,.72,18)]);v.add(v.g,steel,[cylY(.12,.1,.6,-.2,2.7),...[-1.7,1.7].flatMap(z=>[cylX(.26,.26,1.3,-.6,.95,z),cylX(.2,.2,.05,.7,.95,z)]),tube([[1.2,.1,.8],[-1.2,.1,.8]],.05),tube([[1.2,.1,-.8],[-1.2,.1,-.8]],.05),box(.06,.6,.06,.7,.4,.8),box(.06,.6,.06,-.7,.4,.8),cylX(.05,.05,1,2.2,.68)]);
  v.rotor=new THREE.Group();v.rotor.position.set(-.2,3.32,0);v.g.add(v.rotor);v.add(v.rotor,steel,[box(9.4,.05,.3),box(.3,.05,9.4)]);v.disc=new THREE.Mesh(new THREE.CircleGeometry(4.7,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.2,side:2,depthWrite:false}));v.disc.position.copy(v.rotor.position);v.g.add(v.disc);
  v.tail=new THREE.Group();v.tail.position.set(-6.1,2.9,.2);v.g.add(v.tail);v.add(v.tail,steel,[box(1.7,.16,.04),box(.16,1.7,.04)]);v.hl=2.9;v.ht=3.2;v.scale=1;return v;}
export function drone(p){const v=new Base();v.add(v.g,p,[ball(.34,0,.35,0,1.5,.6,1),box(1.7,.07,.12,0,.42,0,0,.78),box(1.7,.07,.12,0,.42,0,0,-.78)]);v.add(v.g,steel,[...[[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].map(([x,z])=>cylY(.09,.07,.2,x,.42,z,8)),cylX(.14,.03,.6,-.05,.05,0,10)]);const e=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),redGlow);e.position.set(.48,.36,0);v.g.add(e);
  v.discs=[[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].map(([x,z])=>{const d=new THREE.Mesh(new THREE.CircleGeometry(.45,16).rotateX(-1.57),new THREE.MeshBasicMaterial({color:0x333333,transparent:true,opacity:.35,side:2,depthWrite:false}));d.position.set(x,.64,z);v.g.add(d);return d;});v.hl=.9;v.ht=.8;v.scale=1.25;v.g.scale.setScalar(1.25);return v;}
export function turretGun(p){const v=new Base();v.add(v.g,p,[cylY(1.5,1.35,.35),cylY(1.1,1,.3,0,.3)]);const t=v.gun(0,.5);v.add(t,p,[top([[-1.4,-1],[-1.4,1],[.7,.95],[1.25,.4],[1.25,-.4],[.7,-.95]],.95),cylY(.32,.3,.2,-.5,.95,.3)]);v.add(t,glass,[box(.05,.16,.4,.95,.75,.45)]);v.barrel.position.set(1.1,.5,0);v.add(v.barrel,steel,[cylX(.14,.12,2.9,0),cylX(.2,.2,.4,2.7),box(.5,.5,.6,0)]);v.muzzle=3.2;v.hl=1.6;v.ht=1.7;v.scale=1;return v;}
// ---- period vehicles ----
const star=(r,x,y,z,ry=0,rx=0)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,q=i%2?r*.4:r;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q);}return strip(new THREE.ShapeGeometry(s).rotateX(rx).rotateY(ry).translate(x,y,z));};
const WHITE=new THREE.MeshStandardMaterial({color:0xe6e4da,roughness:.8,side:2}),RED=new THREE.MeshStandardMaterial({color:0xb3281c,roughness:.8,side:2}),BLACK=new THREE.MeshStandardMaterial({color:0x17171a,roughness:.8,side:2});
// A mark on both sides of the turret: a white or red star, or the plain German cross.
const badge=(v,t,kind,x,y,z,r=.3)=>{for(const s of[-1,1]){if(kind==='cross'){v.add(t,WHITE,[box(r*2,r*.62,.02,x,y,s*z),box(r*.62,r*2,.02,x,y,s*z)]);v.add(t,BLACK,[box(r*1.8,r*.36,.03,x,y,s*z),box(r*.36,r*1.8,.03,x,y,s*z)]);}else v.add(t,kind==='red'?RED:WHITE,[star(r,x,y,s*(z+.015),s<0?Math.PI:0)]);}};
const lathe=(pts,sx=1,sz=1)=>strip(new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)).reverse(),26).scale(sx,1,sz));
const brake=(L,r=.17)=>[cylX(r,r,.16,L-.34),cylX(r,r,.16,L),cylX(r*.6,r*.6,.5,L-.36)];
const hatch=(x,y,z)=>[cylY(.4,.38,.24,x,y,z),cylY(.3,.3,.06,x,y+.24,z)],aerial=(x,y,z)=>cylY(.03,.015,2,x,y,z,6);
const gunner=(x,y,z)=>[cylX(.045,.03,1.15,x,y+.2,z,8),box(.5,.18,.16,x,y+.2,z),cylY(.04,.04,.22,x,y,z,6)];
const LOW=(pts,k)=>pts.map(([x,y])=>[x,y*k]);
// ---- the small things that make a tank look used ----
const bolts=(pts,r=.03)=>pts.map(([x,y,z])=>cylY(r,r,.03,x,y,z,6)),row=(n,a,b)=>Array.from({length:n},(_,i)=>a.map((v,k)=>v+(b[k]-v)*(n>1?i/(n-1):0)));
const roll=(x,y,z,l,r)=>cylZ(r,l,x,y,z,14),straps=(x,y,z,l,r)=>[-.3,.3].map(k=>cylZ(r+.012,.06,x,y,z+k*l,14));
const can=(x,y,z)=>[box(.17,.44,.34,x,y+.22,z),box(.19,.03,.3,x,y+.12,z),box(.19,.03,.3,x,y+.32,z),box(.05,.06,.22,x,y+.47,z)];
const links=(x,y,z,n,dx=.3,rz=0)=>Array.from({length:n},(_,i)=>[box(.24,.06,.5,x+i*dx*Math.cos(rz),y+i*dx*Math.sin(rz),z,rz),box(.05,.12,.44,x+i*dx*Math.cos(rz),y+.03+i*dx*Math.sin(rz),z,rz),cylZ(.032,.54,x-.14+i*dx*Math.cos(rz),y+i*dx*Math.sin(rz),z,6)]).flat();
const lamp=(x,y,z)=>[cylX(.11,.13,.16,x,y,z,14),box(.05,.16,.05,x+.05,y-.14,z)],guard=(x,y,z)=>[tube([[x-.02,y-.18,z-.17],[x+.16,y+.08,z-.17],[x-.04,y+.2,z-.17]],.016),tube([[x-.02,y-.18,z+.17],[x+.16,y+.08,z+.17],[x-.04,y+.2,z+.17]],.016),tube([[x+.16,y+.05,z-.17],[x+.18,y+.08,z],[x+.16,y+.05,z+.17]],.016)];
const slats=(x0,x1,y,z,w,n)=>Array.from({length:n},(_,i)=>box((x1-x0)/n*.55,.05,w,x0+(i+.5)*(x1-x0)/n,y,z,.5));
const cable=(y,z,x0,x1,r=.032)=>[tube([[x0,y,z],[x0+.4,y+.03,z+.03],[(x0+x1)/2,y,z-.02],[x1-.4,y+.03,z+.02],[x1,y,z]],r),cylZ(.075,.05,x0,y,z,8),cylZ(.075,.05,x1,y,z,8)];
const hook=(x,y,z)=>tube([[x-.08,y,z],[x-.08,y+.1,z],[x+.08,y+.1,z],[x+.08,y,z]],.02);
// The commander, head and shoulders out of the hatch.
function crew(v,t,mark,x,y,z){const n=mark==='red'?'su':v.uk?'uk':'us',c=new THREE.Group();t.add(c);const cl=cloth[n];v.add(c,cl,[ball(.25,x,y+.16,z,.75,1.15,1.05,14),cylY(.2,.23,.3,x,y-.1,z,12),tube([[x,y+.32,z+.2],[x+.12,y+.12,z+.36],[x+.32,y+.1,z+.27]],.075),tube([[x,y+.32,z-.2],[x+.12,y+.12,z-.36],[x+.32,y+.1,z-.27]],.075)]);
  v.add(c,skin,[ball(.125,x+.03,y+.58,z,1,1.15,.9,14),cylY(.06,.07,.14,x+.01,y+.4,z,8),ball(.055,x+.36,y+.11,z+.26),ball(.055,x+.36,y+.11,z-.26)]);
  v.add(c,n==='su'?rubber:cl,n==='uk'?[ball(.15,x,y+.67,z+.02,1.05,.45,1,14)]:[ball(.155,x-.005,y+.62,z,1.05,.95,1,14),cylZ(.07,.34,x,y+.56,z,10),...(n==='su'?[-1,0,1].map(k=>tube([[x-.16,y+.62,z+k*.06],[x,y+.78,z+k*.07],[x+.13,y+.68,z+k*.06]],.022)):[])]);v.add(c,grille,[box(.05,.06,.2,x+.12,y+.66,z)]);v.crew=c;}
const GEAR={
  sherman(v,t,p){const g=v.g;v.add(g,grille,[box(1.15,.03,1.5,-2.35,2.13)]);v.add(g,p,[...slats(-2.92,-1.78,2.16,0,1.5,9),...bolts([...row(9,[-3.05,2.05,-1.05],[1.3,2.05,-1.05]),...row(9,[-3.05,2.05,1.05],[1.3,2.05,1.05])]),...row(9,[3.16,.62,-1.05],[3.16,.62,1.05]).map(q=>box(.08,.1,.08,...q)),...lamp(2.6,1.86,1.05),...lamp(2.6,1.86,-1.12),
      // Bogie units with their springs
      ...[-1,1].flatMap(s=>[-2.18,-.52,1.12].flatMap(x=>[box(.42,.42,.24,x,.86,s*1.2),box(.95,.12,.12,x,.52,s*1.62),cylZ(.12,.36,x-.1,1.06,s*1.42,10)]))]);
    v.add(g,steel,[...guard(2.62,1.86,1.05),...guard(2.62,1.86,-1.12),...cable(2.12,1.28,-2.6,1.2),...[-1,1].map(s=>box(.16,.2,.1,3.42,.92,s*.85)),box(1.3,.03,.06,-1,2.1,-1.36),box(.2,.02,.24,-1.7,2.1,-1.36)]);v.add(g,wood,[cylX(.025,.025,1.2,-.5,2.1,-1.55,8)]);
    v.add(g,canvas,[roll(-3.42,2.2,.2,1.9,.2),roll(-3.05,2.32,-.5,1,.17),box(.42,.3,.55,-3.35,2.2,-1.1)]);v.add(g,rubber,[...straps(-3.42,2.2,.2,1.9,.2),...straps(-3.05,2.32,-.5,1,.17)]);v.add(g,p,[...can(-2.95,2.06,1.1),...can(-2.72,2.06,1.1)]);
    v.add(g,trackM,links(2.35,1.68,-.2,3,.24,-.5));v.add(t,p,[hook(-.9,.8,-.75),hook(.75,.66,.75),box(.24,.14,.2,.25,.93,.45),box(.5,.1,.8,-1.75,.76),...bolts(row(6,[1.42,.18,-.42],[1.42,.18,.42]),.035)]);v.add(t,canvas,[roll(-1.98,.6,0,1.35,.17)]);v.add(t,rubber,straps(-1.98,.6,0,1.35,.17));crew(v,t,v.mk,-.35,1.02,.5);},
  pershing(v,t,p){const g=v.g;v.add(g,grille,[box(1.6,.03,2.1,-2.5,2)]);v.add(g,p,[...slats(-3.3,-1.7,2.03,.55,1,10),...slats(-3.3,-1.7,2.03,-.55,1,10),...lamp(3.02,1.72,.72),...lamp(3.02,1.72,-.72),...bolts([...row(12,[-3.2,1.84,-1.7],[1,1.84,-1.7]),...row(12,[-3.2,1.84,1.7],[1,1.84,1.7])])]);
    v.add(g,steel,[...guard(3.04,1.72,.72),...guard(3.04,1.72,-.72),...cable(1.93,1.22,-3,.9),...[-1,1].map(s=>box(.2,.2,.1,3.5,.95,s*.8))]);v.add(g,canvas,[box(.9,.34,.5,-1.2,2.08,1.52),roll(-2.1,2.12,-1.42,.55,.16),box(.7,.28,.45,.1,2.05,-1.5)]);v.add(g,p,[...can(-2.6,1.98,1.42),...can(-2.38,1.98,1.42)]);v.add(g,wood,[cylX(.025,.025,1.3,-1.6,1.95,-1.62,8)]);
    v.add(t,canvas,[roll(-2.95,.72,0,1.9,.2),box(.4,.3,.6,-2.9,.36,.4)]);v.add(t,rubber,straps(-2.95,.72,0,1.9,.2));v.add(t,trackM,links(-1.5,.5,1.5,3));v.add(t,p,[hook(-1.4,1,-.8),hook(.6,.98,-.85),...bolts(row(8,[-1.6,1.02,-.95],[.2,1.02,-1.02]))]);crew(v,t,v.mk,-.5,1.24,.48);},
  t34(v,t,p){const g=v.g;v.add(g,grille,[box(1.15,.03,1.6,-2.05,1.89)]);v.add(g,p,[...slats(-2.6,-1.5,1.92,0,1.6,9),...lamp(2.35,1.62,-1),...bolts([...row(10,[-3.4,1.3,-1.62],[2.4,1.3,-1.62]),...row(10,[-3.4,1.3,1.62],[2.4,1.3,1.62])]),box(.6,.34,.55,.3,1.5,1.42),box(.9,.22,.4,1.4,1.42,-1.45),...row(7,[3.02,1.2,-.8],[3.02,1.2,.8]).map(q=>box(.05,.05,.08,...q))]);
    v.add(g,steel,[...cable(1.36,-1.6,-2.6,.6),...[-1,1].map(s=>box(.16,.18,.1,3.45,.88,s*.75)),...[-1,1].flatMap(s=>[-2.7,-1.7,-1.05,-.1].map(x=>box(.05,.5,.04,x,1.62,s*1.82)))]);v.add(g,canvas,[roll(-2.95,1.86,0,1.8,.17),roll(.75,2.02,1.05,.7,.13)]);v.add(g,rubber,straps(-2.95,1.86,0,1.8,.17));v.add(g,wood,[cylX(.11,.09,2.3,-2.4,1.42,-1.78,10),cylX(.025,.025,1.1,-.2,1.32,1.62,8)]);v.add(g,trackM,links(1.75,1.72,-.15,3,.27,-.42));
    v.add(t,p,[hook(-1,.8,-.6),hook(.6,.8,-.7),...bolts(row(7,[-1.1,.74,-.75],[.6,.74,-.85]))]);v.add(t,canvas,[roll(-1.72,.5,0,1.1,.15)]);crew(v,t,'red',-.5,v.big?1.06:.76,.45);},
  churchill(v,t,p){const g=v.g;v.uk=1;v.add(g,grille,[box(1.2,.03,1.5,-2.4,2.07)]);v.add(g,p,[...slats(-2.95,-1.85,2.1,0,1.5,9),...lamp(2.65,1.95,.95),...lamp(2.65,1.95,-.95),...bolts([...row(12,[-3.1,1.68,-1.7],[2.6,1.68,-1.7]),...row(12,[-3.1,1.68,1.7],[2.6,1.68,1.7]),...row(9,[-1.5,2.11,-1],[1.6,2.11,-1]),...row(9,[-1.5,2.11,1],[1.6,2.11,1])]),box(1,.32,.5,-1.6,1.86,1.4),box(.8,.3,.5,.7,1.85,-1.42)]);
    v.add(g,steel,[...cable(2.14,-1.05,-1.6,1.6),...[-1,1].map(s=>box(.2,.2,.1,3.2,1,s*.7))]);v.add(g,canvas,[roll(-3.05,2.24,0,1.7,.2),box(.7,.3,.5,-.4,1.85,1.42),roll(1.9,1.85,1.36,.6,.15)]);v.add(g,rubber,straps(-3.05,2.24,0,1.7,.2));v.add(g,wood,[cylX(.025,.025,1.4,-.7,1.76,-1.6,8)]);v.add(g,p,[...can(-2.5,1.7,-1.4),...can(-2.28,1.7,-1.4)]);v.add(g,trackM,links(2.62,1.55,-.55,1).concat(links(2.62,1.55,0,1),links(2.62,1.55,.55,1)));
    v.add(t,trackM,[...links(-.95,.55,1.2,3),...links(-.95,.55,-1.2,3)]);v.add(t,p,[hook(-1.2,.92,-.8),hook(.9,.92,-.8),...bolts(row(8,[-1.3,.94,-.95],[1,.94,-.95]))]);v.add(t,canvas,[roll(-2.32,.6,0,1.3,.17)]);crew(v,t,v.mk,-.55,1.12,.5);},
  pz4(v,t,p){const g=v.g;v.add(g,grille,[box(1.3,.03,.9,-2.35,1.98,-.7)]);v.add(g,p,[...slats(-3,-1.75,2,-.7,.9,9),...lamp(2.9,1.55,1.4),...bolts([...row(12,[-3,1.98,1.35],[1.6,1.98,1.35]),...row(12,[-3,1.98,-1.35],[1.6,1.98,-1.35])]),box(.7,.25,.45,-.6,2.05,-1.25),...row(6,[-2.6,1.46,-1.9],[2.2,1.46,-1.9]).map(q=>box(.05,.1,.04,...q)),...row(6,[-2.6,1.46,1.9],[2.2,1.46,1.9]).map(q=>box(.05,.1,.04,...q))]);v.add(g,steel,[...cable(2.03,1.2,-2.9,1),...[-1,1].map(s=>box(.2,.2,.08,3.25,.85,s*.8))]);v.add(g,trackM,[...links(3.18,1.12,-.6,1),...links(3.18,1.12,0,1),...links(3.18,1.12,.6,1),...links(1.98,1.6,.3,1,.3,1.4)]);v.add(g,canvas,[roll(-2.9,2.12,.75,.7,.15)]);v.add(g,wood,[cylX(.025,.025,1.2,-.4,1.36,1.7,8)]);
    v.add(t,p,[hook(-.9,.8,-.6),hook(.5,.8,-.6),...bolts(row(7,[-1,.79,-.72],[.7,.79,-.72]))]);},
  tiger(v,t,p){const g=v.g;v.add(g,grille,[cylY(.5,.5,.03,-2.45,2.12,.72,24),cylY(.5,.5,.03,-2.45,2.12,-.72,24),box(.7,.03,.8,-1.5,2.12,-.9),box(.7,.03,.8,-1.5,2.12,.9)]);v.add(g,p,[...[-1,1].flatMap(s=>[...[0,.52,1.05,1.57].map(a=>box(1,.05,.05,-2.45,2.16,s*.72,0,a)),...slats(-1.85,-1.15,2.14,s*.9,.8,6)]),...lamp(3,1.45,1.1),...lamp(3,1.45,-1.1),...bolts([...row(14,[-3.1,2.07,-1.66],[1.9,2.07,-1.66]),...row(14,[-3.1,2.07,1.66],[1.9,2.07,1.66])]),...[-1,1].map(s=>box(.05,.7,.42,-3.68,1.95,s*.75))]);v.add(g,steel,[...cable(2.12,1.42,-2.7,1.6,.032),...cable(2.12,-1.42,-2.7,1.6,.032),...[-1,1].map(s=>box(.22,.24,.1,3.42,1,s*.95))]);v.add(g,trackM,[-.8,-.27,.27,.8].flatMap(z=>links(2.7,1.36,z,1,.3,-.08)));
    v.add(t,trackM,[...links(-.6,.62,1.28,3),...links(-.6,.3,-1.28,3)]);v.add(t,p,[hook(-1,.9,-.7),hook(.6,.9,.7),...bolts(row(9,[-1.2,.9,-.6],[.9,.9,-.85])),...[-1,1].flatMap(s=>[0,1,2].map(i=>cylX(.06,.06,.26,.55+i*.17,.68,s*1.12,8)))]);v.add(t,canvas,[roll(-2.4,.62,0,1.3,.15)]);},
  panther(v,t,p){const g=v.g;v.add(g,grille,[cylY(.42,.42,.03,-2.4,2.11,0,24),...[-1,1].flatMap(s=>[box(.6,.03,.6,-2.85,2.11,s*.8),box(.6,.03,.6,-1.8,2.11,s*.8)])]);v.add(g,p,[...[0,.52,1.05,1.57,2.1,2.6].map(a=>box(.84,.05,.05,-2.4,2.15,0,0,a)),...[-1,1].flatMap(s=>[...slats(-3.12,-2.58,2.13,s*.8,.6,5),...slats(-2.08,-1.52,2.13,s*.8,.6,5)]),...lamp(2.75,1.55,1.15),...bolts([...row(12,[-3.1,2.03,-1.1],[1.4,2.03,-1.1]),...row(12,[-3.1,2.03,1.1],[1.4,2.03,1.1])]),...row(5,[-2.8,1.05,1.86],[2,1.05,1.86]).map(q=>box(.04,.55,.02,...q)),...row(5,[-2.8,1.05,-1.86],[2,1.05,-1.86]).map(q=>box(.04,.55,.02,...q))]);v.add(g,steel,[...cable(1.98,1.5,-2.9,.9,.04),...[-1,1].map(s=>box(.22,.24,.1,3.5,.92,s*.9))]);v.add(g,wood,[cylZ(.09,1.3,-3.75,2,0,10),cylX(.025,.025,1.3,-1.4,1.98,-1.52,8)]);v.add(g,trackM,[...links(-2.6,1.62,1.86,2),...links(-2.6,1.62,-1.86,2)]);
    v.add(t,p,[hook(-1.3,.92,-.6),hook(.5,.92,-.6),...bolts(row(7,[-1.2,.91,-.7],[.6,.91,-.7])),...Array.from({length:7},(_,i)=>box(.09,.12,.16,-.85+Math.cos(i*.9)*.4,1.04,.4+Math.sin(i*.9)*.4,0,-i*.9))]);}};
GEAR['t34-85']=GEAR.t34;GEAR.kingtiger=GEAR.panther;
function dress(v,t,p,kind,mark){v.mk=mark;v.big=kind==='t34-85';GEAR[kind]?.(v,t,p);}
function afv0(p,kind,scale=1,mark='cross'){const v=new Base();v.wmat=p;let t,L=4,by=.42,bx=1.4;const front=[-1.25,1.25];
  if(kind==='sherman'){ // tall hull, rounded nose, cast turret, bogie wheels
    v.add(v.g,p,[side([[-3.2,.7],[-3.35,1.5],[-3.2,2.02],[1.55,2.04],[3.05,1.35],[3.4,1],[3.2,.62],[2.7,.45]],2.2,.09),side([[-3.35,1.28],[-3.35,2],[1.6,2.02],[2.95,1.38],[3,1.24]],3.5,.05),cylX(.5,.5,2.2,0,0,0,4).translate(-99,0,0),box(.4,.4,2.3,-3.3,1.5),box(1.2,.1,1.9,-2.4,2.08),...[-1,1].map(s=>box(.45,.24,.5,2.2,1.86,s*.62,-.42)),ball(.2,2.6,1.72,-.75),box(1.4,.34,.4,-3.5,1.86,0)]);
    v.add(v.g,steel,[cylX(.04,.035,.7,2.7,1.74,-.75,8),cylX(.1,.1,.4,-3.6,1.1,.5),cylX(.1,.1,.4,-3.6,1.1,-.5),tube([[-2.6,2.1,1.35],[-.8,2.1,1.4],[.6,2.08,1.35]],.05),box(1.2,.08,.12,-1.6,2.1,-1.5)]);
    v.tracks(PATH,front.map(z=>z*1.12));v.wheels([-2.5,-1.85,-.85,-.2,.8,1.45].map(x=>[x,.4]),.33,front.map(z=>z*1.12),.3);v.wheels([[-3,.78],[3.02,.8]],.34,front.map(z=>z*1.12),.36);
    t=v.gun(.1,2.02);v.add(t,p,[lathe([[0,.94],[.6,.92],[1.05,.74],[1.3,.4],[1.32,.05],[1.2,0]],1.12),box(.95,.5,1.3,-1.45,.46),...hatch(-.35,.86,.5),box(.4,.6,1.1,1.2,.42),box(.5,.12,.3,-.4,.96,-.45)]);v.add(t,steel,[aerial(-1.4,.7,-.4),...gunner(-.45,1.1,.5)]);badge(v,t,mark,-.3,.5,1.3,.32);badge(v,v.g,mark,-.6,1.68,1.76,.34);L=3.7;bx=1.35;
    v.add(v.barrel,p,[box(.5,.62,1,.05),cylX(.15,.13,1.4,.2),cylX(.11,.09,L-1.4,1.4),cylX(.12,.12,.16,L-.12)]);}
  else if(kind==='t34'||kind==='t34-85'){const big=kind!=='t34';
    v.add(v.g,p,[side([[-3.3,.62],[-3.62,1.2],[-2.75,1.86],[1.35,1.88],[3.5,.98],[3.1,.5]],2.1,.05),strip(top([[-3.5,-1.68],[-3.5,1.68],[2.5,1.68],[3.3,1.2],[3.3,-1.2],[2.5,-1.68]],.12,.03,1.16)),side([[-3.2,1.2],[-2.75,1.84],[1.35,1.86],[2.7,1.2]],3,.05),...[-1,1].flatMap(s=>[box(4,.62,.07,-.6,1.5,s*1.56,0,0,-s*.7),cylX(.22,.22,1.2,-2.6,1.62,s*1.6,12),cylX(.22,.22,1.2,-1.1,1.62,s*1.6,12)]),box(.7,.1,.8,2.2,1.62,.42,-.42),ball(.2,2.4,1.56,-.5)]);
    v.add(v.g,steel,[...[0,1,2,3,4].map(i=>box(.08,.08,1.7,-2.4+i*.22,1.9)),cylX(.12,.12,.4,-3.8,1.4,.5),cylX(.12,.12,.4,-3.8,1.4,-.5),cylX(.035,.03,.5,2.5,1.58,-.5,8)]);
    v.tracks(PATH,[-1.38,1.38]);v.wheels([-2.35,-1.2,-.02,1.15,2.25].map(x=>[x,.55]),.5,[-1.38,1.38],.36);v.wheels([[-3.02,.74],[3.04,.76]],.3,[-1.38,1.38],.36);
    t=v.gun(.45,1.88);const w=big?1.12:1;v.add(t,p,[top([[-1.5*w,-.72],[-1.5*w,.72],[-.5,1.12*w],[.7,1*w],[1.25,.5],[1.25,-.5],[.7,-1*w],[-.5,-1.12*w]],big?.86:.7,.12),...(big?hatch(-.5,.84,.45):[cylY(.62,.6,.1,-.45,.68,0)]),box(.4,.5,.9,1.15,.36)]);v.add(t,steel,[...gunner(-.5,big?1.05:.76,.45),aerial(-1.1,.7,-.5),cylZ(.05,1.9,-.9,.75)]);badge(v,t,mark,-.35,.42,1.13*w,.28);badge(v,v.g,mark,-.4,1.42,1.72,.01);L=big?4.6:3.5;bx=1.25;by=.36;
    v.add(v.barrel,p,[box(.5,.5,.72,.05),cylX(.16,.13,1.2,.2),cylX(.11,.09,L-1.2,1.2),cylX(.115,.115,.14,L-.1)]);}
  else if(kind==='churchill'){
    v.add(v.g,p,[box(6.6,1.05,2,-.1,1.05),box(3.4,.7,2.3,.1,1.75),...[-1,1].flatMap(s=>[box(6.7,.1,.8,-.1,1.62,s*1.36),box(5.6,.62,.1,-.2,.92,s*1.78),box(1,.7,.35,-.4,1.2,s*1.95),box(.9,.12,.8,3.1,1.5,s*1.36,-.4)]),box(.3,.8,1.9,2.4,1.75,0,.05),box(1.6,.5,1.9,-2.3,1.8)]);
    v.add(v.g,steel,[cylX(.1,.1,1.2,-3.3,2.05,.75),cylX(.1,.1,1.2,-3.3,2.05,-.75),box(.05,.16,.5,2.58,1.9,-.4),ball(.17,2.6,1.75,.5),cylX(.035,.03,.5,2.7,1.75,.5,8)]);
    v.tracks([[-2.6,.06],[-1.2,.05],[0,.05],[1.2,.05],[2.4,.08],[3.2,.62],[3.45,1.1],[3.1,1.46],[1.5,1.52],[0,1.52],[-1.5,1.52],[-3,1.46],[-3.4,1.05],[-3.1,.5]],[-1.38,1.38],50);v.wheels([-2.7,-2.2,-1.7,-1.2,-.7,-.2,.3,.8,1.3,1.8,2.3].map(x=>[x,.28]),.22,[-1.38,1.38],.36);v.wheels([[-3,1.02],[3.05,1.04]],.4,[-1.38,1.38],.36);
    t=v.gun(.3,2.1);v.add(t,p,[top([[-1.5,-1.1],[-1.5,1.1],[.9,1.1],[1.3,.75],[1.3,-.75],[.9,-1.1]],.92,.06),...hatch(-.55,.92,.5),box(.8,.5,1.5,-1.8,.5)]);v.add(t,steel,[aerial(-1.2,.9,-.7),...gunner(-.55,1.14,.5)]);badge(v,t,mark,-.3,.5,1.14,.32);L=3.6;bx=1.3;
    v.add(v.barrel,p,[box(.4,.6,.9,.05),cylX(.15,.13,1.3,.2),cylX(.105,.09,L-1.3,1.3)]);v.add(v.barrel,steel,brake(L,.14));}
  else if(kind==='pz4'){
    v.add(v.g,p,[box(6.3,.85,2,-.05,.95),side([[-3.25,1.25],[-3.2,1.95],[1.75,1.97],[1.95,1.4],[3,1.3],[3.2,1]],2.9,.04),...[-1,1].flatMap(s=>[box(6.7,.07,.75,0,1.28,s*1.42),box(4.9,.72,.05,-.2,1.12,s*1.86)]),box(.12,.55,2.5,1.9,1.68),box(.8,.35,.5,-3.5,1.5,.6),cylZ(.28,1.5,-3.5,1.1,-.2)]);
    v.add(v.g,steel,[box(.05,.1,.5,2,1.72,.6),ball(.16,2,1.66,-.6),cylX(.035,.03,.6,2.1,1.66,-.6,8),...[0,1,2,3].map(i=>box(.35,.04,.5,-2.6+i*.5,2.0,.5))]);
    v.tracks(PATH,[-1.4,1.4]);v.wheels([-2.5,-1.9,-1.3,-.7,-.1,.5,1.1,1.7].map(x=>[x,.34]),.27,[-1.4,1.4],.34);v.wheels([[-3,.72],[3.05,.8]],.36,[-1.4,1.4],.34);
    t=v.gun(.1,1.97);v.add(t,p,[top([[-1.25,-.78],[-1.25,.78],[-.2,1.02],[.9,.8],[1.15,.4],[1.15,-.4],[.9,-.8],[-.2,-1.02]],.78,.05),...hatch(-.7,.78,0),box(.8,.5,1.3,-1.65,.42),...[-1,1].map(s=>box(2.3,.6,.05,-.6,.44,s*1.3,0,s*.08)),box(.05,.6,2.2,-2.2,.44)]);v.add(t,steel,[...gunner(-.7,1,0)]);badge(v,t,mark,-.6,.44,1.36,.26);L=4;bx=1.2;by=.38;
    v.add(v.barrel,p,[box(.5,.5,.8,0),cylX(.14,.12,1.3,.2),cylX(.1,.085,L-1.3,1.3)]);v.add(v.barrel,steel,brake(L,.16));}
  else if(kind==='panther'||kind==='kingtiger'){const K=kind==='kingtiger';
    v.add(v.g,p,[side([[-3.45,.75],[-3.3,2],[1.5,2.02],[3.65,1.05],[3.15,.5],[-3.1,.5]],2.3,.05),side([[-3.4,1.2],[-3.3,1.98],[1.5,2],[2.95,1.35]],3.3,.05),...[-1,1].flatMap(s=>[box(5.6,.6,.05,-.4,1.02,s*1.82),box(3.6,.55,.08,-.9,1.7,s*1.62,0,0,-s*.5)]),box(1.6,.1,2.2,-2.4,2.05),box(.7,.6,.6,-3.6,1.6,.8),box(.7,.6,.6,-3.6,1.6,-.8)]);
    v.add(v.g,steel,[cylY(.1,.1,.9,-3.55,1.4,.22),cylY(.1,.1,.9,-3.55,1.4,-.22),ball(.17,2.4,1.72,-.6),cylX(.035,.03,.5,2.5,1.74,-.6,8),cylZ(.42,.05,-2.4,2.12,0,16).rotateX(0)]);
    v.tracks(PATH,[-1.42,1.42]);v.wheels([-2.6,-1.9,-1.2,-.5,.2,.9,1.6,2.3].map(x=>[x,.52]),.47,[-1.42,1.42],.4);v.wheels([[-3.02,.78],[3.08,.82]],.34,[-1.42,1.42],.38);
    t=v.gun(.15,2.02);const w=K?1.05:.95;v.add(t,p,[side([[-1.8*(K?1.2:1),.04],[-1.6*(K?1.25:1),.86],[.8,.9],[1.3,.06]],1.7*w,.05),top([[-1.75*(K?1.2:1),-.9*w],[-1.75*(K?1.2:1),.9*w],[1.15,1.14*w],[1.15,-1.14*w]],.5,.05),...hatch(-.85,.86,.4),cylZ(.36,1.5,1.25,.45)]);v.add(t,steel,[...gunner(-.85,1.1,.4),aerial(-1.4,.8,-.6)]);badge(v,t,mark,-.7,.42,1.06*w,.26);L=K?5.4:4.8;bx=1.35;by=.45;
    v.add(v.barrel,p,[box(.4,.55,.9,0),cylX(.16,.13,1.7,.2),cylX(.11,.09,L-1.7,1.7)]);v.add(v.barrel,steel,brake(L,.18));}
  else if(kind==='tiger'){
    v.add(v.g,p,[box(6.6,.9,2.2,-.05,.95),box(5.3,.74,3.5,-.6,1.68),box(.12,.62,3.4,2.02,1.66,0,.1),side([[1.9,1.32],[3.3,1.22],[3.35,.8],[1.9,.8]],2.3,.04),...[-1,1].flatMap(s=>[box(6.8,.06,.9,0,1.3,s*1.44),box(.6,.75,.55,-3.5,1.55,s*.75)]),box(1.8,.08,2.8,-2.2,2.08)]);
    v.add(v.g,steel,[cylY(.14,.14,.95,-3.5,1.5,.75),cylY(.14,.14,.95,-3.5,1.5,-.75),ball(.18,2.1,1.72,-.7),cylX(.04,.03,.6,2.2,1.72,-.7,8),box(.06,.12,.6,2.12,1.78,.6),...[0,1,2].map(i=>cylZ(.34,.05,-1.4-i*.75,2.14,0,16)).slice(0,0),box(3,.06,.1,-.6,2.1,1.5)]);
    v.tracks(PATH,[-1.45,1.45]);v.wheels([-2.55,-1.8,-1.05,-.3,.45,1.2,1.95].map(x=>[x,.52]),.47,[-1.45,1.45],.46);v.wheels([[-3.02,.78],[3.08,.82]],.36,[-1.45,1.45],.42);
    t=v.gun(-.05,2.06);v.add(t,p,[top([...Array.from({length:9},(_,i)=>{const a=Math.PI/2+i/8*Math.PI;return[-.55+Math.cos(a)*1.15,Math.sin(a)*1.15];}),[1.05,-1],[1.05,1]],.88,.04),...hatch(-.6,.88,.5),box(.7,.5,1.6,-1.95,.45),box(.35,.72,1.9,1.15,.45)]);v.add(t,steel,[...gunner(-.6,1.1,.5),aerial(-1.2,.8,-.6),...[-1,1].map(s=>box(1.2,.35,.06,-.3,.5,s*1.18))]);badge(v,t,mark,-.7,.45,1.2,.27);L=5;bx=1.3;by=.46;
    v.add(v.barrel,p,[cylX(.2,.17,1.6,.1),cylX(.13,.11,L-1.6,1.6)]);v.add(v.barrel,steel,brake(L,.2));}
  else{const q=tank(p,0,scale);badge(q,q.turret,mark,-.7,.5,1.3,.34);dress(q,q.turret,p,'pershing',mark);return q;} // Pershing: low hull, long gun, twin baffle
  dress(v,t,p,kind,mark);const b=v.barrel;b.position.set(bx,by,0);v.add(t,glass,[box(.05,.1,.4,.4,.92,-.5)]);v.muzzle=L+.25;v.hl=3.7;v.ht=2.95;v.g.scale.setScalar(scale);v.scale=scale;return v;}
// German armored half-track: open top, front wheels, short track. kind 'mortar' carries a mortar, otherwise a machine gun.
function halftrack0(p,kind){const v=new Base();v.wmat=rubber;
  v.add(v.g,p,[side([[-3,.75],[-3.2,1.5],[-2.9,2.05],[.4,2.1],[.95,2.05],[1.35,1.6],[2.9,1.42],[3.05,.95],[2.8,.7]],1.6,.04),...[-1,1].flatMap(s=>[box(3.5,.62,.06,-1.2,1.72,s*.98,0,0,-s*.28),box(3.5,.5,.06,-1.2,1.18,s*1,0,0,s*.3),box(1.7,.4,.5,2,1.2,s*.72),box(1.4,.07,.5,2.1,1.42,s*1.02)]),box(.1,.5,1.7,.9,1.85,0,.5),box(1.4,.08,1.5,1.8,1.6)]);
  v.add(v.g,steel,[box(2.9,.1,1.5,-1.35,1.25),box(.05,.1,.4,1.05,1.9,.4),box(.05,.1,.4,1.05,1.9,-.4),...[0,1,2].map(i=>cylY(.02,.02,.5,2.9,1.4,-.7+i*.7,5))]);badge(v,v.g,'cross',-1.6,1.72,1.12,.2);
  v.tracks([[-2.5,.06],[-1.5,.05],[-.6,.06],[.3,.35],[.45,.7],[.1,.95],[-1.2,.96],[-2.5,.92],[-2.95,.6]],[-.98,.98],26);v.wheels([-2.4,-1.8,-1.2,-.6].map(x=>[x,.42]),.36,[-.98,.98],.3);v.wheels([[2.15,.5]],.5,[-.98,.98],.32);
  v.add(v.g,p,[...lamp(2.6,1.62,.72),...lamp(2.6,1.62,-.72),...can(-2.3,1.42,1.05),...bolts(row(9,[-2.8,2.02,.72],[.6,2.06,.72])),...bolts(row(9,[-2.8,2.02,-.72],[.6,2.06,-.72])),...[0,1,2,3,4].map(i=>box(.03,.4,.03,3.02,1.1,-.5+i*.25))]);v.add(v.g,canvas,[roll(-3.15,1.75,0,1.3,.16),box(.5,.3,.4,1.9,1.6,.9)]);v.add(v.g,wood,[box(2.4,.06,.3,-1.4,1.55,.55),box(2.4,.06,.3,-1.4,1.55,-.55)]);v.add(v.g,steel,[box(1,.03,.05,-1,1.5,1.18)]);
  const t=v.gun(kind==='mortar'?-1.5:.2,2.1);
  if(kind==='mortar'){v.add(t,p,[cylY(.55,.5,.2,0,-.7),box(.5,.5,.8,0,-.35)]);v.add(v.barrel,steel,[cylX(.17,.15,2.1,-.5),cylX(.2,.2,.14,1.5),box(.4,.4,.5,-.3,0)]);v.barrel.position.y=-.1;v.muzzle=1.7;}
  else{v.add(t,p,[box(.05,.45,.9,.35,.2,0,.12),cylY(.05,.05,.3,0,-.15,0)]);v.add(v.barrel,steel,[cylX(.05,.04,1.1,.1,.2),box(.5,.16,.14,0,.2),box(.2,.25,.1,.1,.02,.1)]);v.muzzle=1.3;}
  v.hl=3.1;v.ht=2.5;v.scale=1;return v;}
// Six-barrelled rocket launcher on a two-wheeled carriage, dug in.
function nebel0(p){const v=new Base();v.wmat=rubber;v.add(v.g,p,[box(2.2,.16,.3,-1.4,.42,.5,0,.18),box(2.2,.16,.3,-1.4,.42,-.5,0,-.18),box(.8,.3,1.4,0,.6)]);v.wheels([[0,.55]],.55,[-.95,.95],.22);v.add(v.g,steel,[cylX(.05,.05,.8,.4,.4,0)]);
  const t=v.gun(0,.8);v.add(t,p,[box(.5,.7,1.2,0,.25)]);v.barrel.position.y=.75;const k=[0,1,2,3,4,5].map(i=>[Math.sin(i*1.047)*.42,Math.cos(i*1.047)*.42]);v.add(v.barrel,p,[...k.map(([z,y])=>cylX(.2,.2,2.4,-1,y,z,14)),box(.14,1.2,1.2,-.4),box(.14,1.2,1.2,.7)]);v.add(v.barrel,steel,k.map(([z,y])=>cylX(.15,.15,.05,1.37,y,z,14)));v.muzzle=1.4;v.hl=1.9;v.ht=2.1;v.mh=1.6;v.scale=1;
  v.add(v.g,p,[box(.9,.4,.5,-1.9,.2,1.4,0,.3),box(.9,.4,.5,-2.1,.2,-1.5,0,-.2)]);return v;}
// The 88: cross-shaped mount, sloping shield, very long barrel.
function flak0(p){const v=new Base();v.add(v.g,p,[box(5,.22,.4,0,.24),box(.4,.22,4.4,0,.24),cylY(.6,.5,.7,0,.3)]);v.add(v.g,steel,[...[[-2.4,0],[2.4,0],[0,2.1],[0,-2.1]].map(([x,z])=>cylY(.24,.24,.12,x,.02,z))]);
  const t=v.gun(0,1);v.add(t,p,[box(.9,.7,.8,0,.35),box(.07,1.5,.85,.75,.75,.72,.28),box(.07,1.5,.85,.75,.75,-.72,.28),box(.07,.5,.7,.62,1.25,0,.28)]);v.add(t,steel,[box(.5,.4,.1,-.3,.5,.5),cylZ(.22,.06,-.1,.5,.62),box(.3,.08,.4,-.5,.1,.75)]);badge(v,t,'cross',-.05,.4,.42,.16);v.barrel.position.set(.1,.75,0);
  v.add(v.barrel,p,[cylX(.17,.15,1.4,.4),cylX(.12,.09,3,1.8)]);v.add(v.barrel,steel,[box(.8,.4,.4,-.2),cylX(.09,.09,1.7,.2,.26),cylX(.13,.13,.2,4.7)]);v.muzzle=4.9;v.mh=1.75;v.hl=1.9;v.ht=2.3;v.scale=1;return v;}
// Single-engined attack plane. gull: the Stuka's bent wings and fixed wheels.
function attacker0(p,gull){const v=new Base();v.add(v.g,p,[cylX(.55,.62,2.6,.3,1.6),cylX(.18,.6,4.6,-4.3,1.7),cylX(.62,.4,.6,2.9,1.6),box(1.1,.08,3,-3.9,1.85),box(1.1,1.2,.08,-4,2.4)]);
  const w=(a,b,x0,x1,y0,y1)=>{const l=Math.hypot(b-a,y1-y0),q=Math.atan2(y1-y0,b-a);return[1,-1].map(s=>box(1.7,.13,l,.6,(y0+y1)/2,s*(a+b)/2,0,0,-s*q));};v.add(v.g,p,gull?[...w(.3,1.7,0,0,1.45,.85),...w(1.7,5.3,0,0,.85,1.5)]:w(.3,4.9,0,0,1.3,1.75));
  v.add(v.g,glass,[ball(.42,.3,2.15,0,2.1,.8,.85,14)]);v.add(v.g,steel,[...(gull?[-1.7,1.7].flatMap(z=>[box(.7,.9,.26,.7,.45,z),cylZ(.32,.16,.75,.05,z)]):[]),cylX(.12,.12,1,.6,.95,0),ball(.22,3.5,1.6,0)]);for(const s of[-1,1])badge(v,v.g,'cross',-2.2,1.75,.42,.22);
  v.rotor=new THREE.Group();v.rotor.position.set(3.55,1.6,0);v.g.add(v.rotor);v.disc=new THREE.Mesh(new THREE.CircleGeometry(1.5,28).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.28,side:2,depthWrite:false}));v.disc.position.copy(v.rotor.position);v.g.add(v.disc);v.add(v.rotor,steel,[box(.06,2.9,.2),box(.06,.2,2.9)]);v.tail=new THREE.Group();v.hl=3.4;v.ht=2.6;v.scale=1;v.g.scale.setScalar(1.15);return v;}
// Goliath: a knee-high tracked mine steered down a wire.
function goliath0(p){const v=new Base();v.wmat=p;v.add(v.g,p,[box(1.3,.42,.62,0,.5),box(.7,.16,.5,.1,.76)]);const P=[[-.62,.03],[0,.02],[.6,.05],[.86,.34],[.7,.66],[0,.72],[-.6,.66],[-.84,.34]];v.tracks(P,[-.44,.44],20);v.trk.scale.z=1;v.wheels([-.45,0,.45].map(x=>[x,.2]),.16,[-.44,.44],.2);v.add(v.g,redGlow,[box(.06,.06,.06,.4,.88,0)]);v.discs=[];v.hl=1.1;v.ht=1.1;v.scale=1.3;v.g.scale.setScalar(1.3);return v;}
// The Maus: 188 tonnes, a 128 mm gun with a 75 mm beside it. The mast on the turret calls in artillery.
function maus0(p){const v=new Base();v.wmat=p;const S=(a,s)=>a.map(q=>[q[0]*s,q[1]*s]);
  v.add(v.g,p,[side([[-7,1.3],[-7.1,3.9],[-6.4,4.35],[4.6,4.35],[7,2.7],[6.6,1.2]],4.4,.12),...[-1,1].flatMap(s=>[box(12.6,2.6,.25,-.4,2.5,s*3.95),box(12.8,.3,2,-.3,3.95,s*3.1),box(1.6,.2,2,6.4,3.4,s*3.1,-.6)]),box(4.6,.25,5,-3.8,4.5),box(1.2,1.1,3.4,-7.3,2.8)]);
  v.add(v.g,steel,[...[0,1,2,3,4,5,6].map(i=>box(.12,.1,4.4,-5.6+i*.55,4.66)),cylX(.16,.16,.8,-7.7,3.6,1),cylX(.16,.16,.8,-7.7,3.6,-1),...[-1,1].flatMap(s=>[0,1,2,3].map(i=>box(.1,.4,.1,-5+i*3,1.4,s*4.1)))]);badge(v,v.g,'cross',-1.5,2.7,4.12,.6);
  v.tracks(S(PATH,2.05),[-3.5,-2.75,2.75,3.5],60);v.trk.scale.set(1,1.1,1);v.wheels([-4.9,-3.3,-1.7,-.1,1.5,3.1,4.6].map(x=>[x,.95]),.8,[-3.1,3.1],1.3);v.wheels([[-6.2,1.6],[6.25,1.6]],.66,[-3.1,3.1],1.3);
  const t=v.gun(-1.4,4.4);v.add(t,p,[side([[-3.7,.05],[-3.2,2.25],[1.9,2.3],[2.75,1.75],[3.05,.95],[2.7,.05]],5,.14),cylZ(1,5,1.9,1.25,0,24),cylY(.5,.45,.35,-.8,2.3,1.2),cylY(.4,.38,.25,-1.6,2.3,-1.1),box(1.2,.2,1.6,-2.2,2.35)]);badge(v,t,'cross',-.9,1.2,2.55,.5);v.barrel.position.set(2.7,1,0);
  v.add(v.barrel,p,[box(.9,1.1,2.2,0),cylX(.34,.29,2.6,.3,0,.35),cylX(.24,.2,4,2.6,0,.35),cylX(.17,.14,3.4,.3,0,-.62)]);v.add(v.barrel,steel,[cylX(.27,.27,.3,6.5,0,.35),cylX(.17,.17,.16,3.6,0,-.62)]);v.muzzle=7;
  v.rack=new THREE.Group();v.rack.position.set(-4.2,6.6,0);v.g.add(v.rack);const rm=v.add(v.rack,p,[box(1.5,.9,1.8,0,.5)]),rs=v.add(v.rack,steel,[cylY(.09,.05,4.2,0,.9,0,8),cylZ(.05,1.8,0,4.2),cylZ(.05,1.3,0,3.4),cylX(.05,.05,1.2,-.6,4.7,0)]);v.rackM=[rm,rs];
  v.hl=7;v.ht=6.6;v.scale=1;return v;}
export function crate(){const g=new THREE.Group(),w=new THREE.Mesh(M([box(1.5,1.2,1.4,0,.6),box(1.6,.14,1.5,0,.1),box(1.6,.14,1.5,0,1.12),box(.14,1.2,1.5,.6,.6),box(.14,1.2,1.5,-.6,.6)]),paint(0x5c6b3c,0x47542f,.4));w.castShadow=true;g.add(w);const x=new THREE.Mesh(M([box(.6,.18,.02,0,.62,.74),box(.18,.6,.02,0,.62,.74)]),new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.7}));g.add(x);
  const c=new THREE.Mesh(new THREE.SphereGeometry(2.4,20,8,0,6.3,0,1.35).scale(1,.75,1).translate(0,4.4,0),new THREE.MeshStandardMaterial({color:0xc9622a,side:2,roughness:.9}));c.castShadow=true;g.add(c);const l=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,1.6,2,3,4,5].flatMap(a=>[0,1.2,0,Math.cos(a)*2.3,4.8,Math.sin(a)*2.3]),3)),new THREE.LineBasicMaterial({color:0x333333}));g.add(l);g.chute=[c,l];return g;}
export function silo(){const g=new THREE.Group(),m=new THREE.Mesh(M([cylY(2.4,2.4,5,0,0,0,30),strip(new THREE.ConeGeometry(2.5,.9,30).translate(0,5.4,0)),cylY(2.5,2.5,.14,0,1.7,0,30),cylY(2.5,2.5,.14,0,3.4,0,30),tube([[2.5,.2,.6],[2.5,5,.6],[1.2,5.8,.3]],.07),...[0,1,2,3,4,5,6,7,8].map(i=>box(.05,.05,.5,-.9,.5+i*.55,2.45))]),paint(0xc4bfb2,0x8d6a50,.3,0x6b5a48,.5));m.castShadow=m.receiveShadow=true;g.add(m);return g;}
export const afv=once('afv',afv0),halftrack=once('ht',halftrack0),nebel=once('nb',nebel0),flak=once('fk',flak0),attacker=once('at',attacker0),goliath=once('gl',goliath0),maus=once('ms',maus0);
const shellG=M([cylX(.16,.16,.6,-.4),cylX(.16,.02,.42,.2)]),missG=M([cylX(.12,.12,1.1,-.6),cylX(.12,.01,.35,.5),box(.3,.02,.6,-.5),box(.3,.6,.02,-.5)]),shellM=new THREE.MeshStandardMaterial({color:0x7a6a3c,metalness:.6,roughness:.4,emissive:0xff5a10,emissiveIntensity:.35}),missM=new THREE.MeshStandardMaterial({color:0xd8d5cb,roughness:.5});
export const shellMesh=(kind)=>{const m=new THREE.Mesh(kind==='miss'?missG:shellG,kind==='miss'?missM:shellM);m.castShadow=true;return m;};
export {burnt};
