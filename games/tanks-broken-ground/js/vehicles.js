// Vehicle models: every plate, wheel and track link is real geometry.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {NOISE,BUMP} from './core.js';
import {GFX,LIGHT} from './gfx.js';
import {slim,many} from './slim.js';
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
// Armor plate. Rolled steel is flat with only a fine grain, so the surface stays smooth and the light does the work:
// sprayed camouflage with soft edges, sun-bleached tops, chips and scuffs along real edges, streaks that run down
// upright plates only, and mud thrown up in spots from the tracks.
function steelPaint(s){Object.assign(s.uniforms,LIGHT);
  s.fragmentShader='varying vec3 vO,vOn,vE;varying float vUp,vH,vA;uniform sampler2D uN;uniform vec3 uC2,uDi,uSv,uSk,uAm,uC3,uC4;uniform float uCa,uWet,uSnow,uC3k,uLine;float pR,pB,pM;'+BUMP+'\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 q=vO,an=abs(vOn);vec2 uv=an.z>.62?q.xy:an.y>an.x?q.xz:q.zy;vec4 a=texture2D(uN,q.xy*vec2(.075,.06)+q.z*vec2(.05,.06)),b=texture2D(uN,uv*.41),c=texture2D(uN,uv*2.1);
    float top=smoothstep(.35,.95,vUp),wall=1.-smoothstep(.35,.7,an.y);
    vec3 col=mix(diffuseColor.rgb,uC2,smoothstep(-.035,.035,a.r+(b.r-.5)*.1-(1.-uCa)));
    // A third colour, and the thin line that some armies painted between the patches
    if(uC3k>0.){float k3=texture2D(uN,q.xy*vec2(.061,.083)+q.z*vec2(.07,-.04)+.37).g+(b.g-.5)*.06-(1.-uC3k);col=mix(col,uC3,smoothstep(-.02,.02,k3));if(uLine>0.){float k2=a.r+(b.r-.5)*.1-(1.-uCa);float ln=max(smoothstep(.016*uLine,.006*uLine,abs(k3)),smoothstep(.016*uLine,.006*uLine,abs(k2))*step(k3,0.));col=mix(col,uC4,ln);}}
    col*=.93+.16*(a.g-.5)+.1*(b.g-.5)+.07*(c.a-.5);col=mix(col,col*1.16+.012,top*.6*b.r);
    // Worn edges: a pale scuffed rim, bare steel where it is rubbed most, and grime in the corner beside it.
    float ed=min(vE.x,min(vE.y,vE.z))-1.,ch=0.;pM=.05;
    if(ed>-.5){float w=c.r*.55+b.b*.5;float rim=smoothstep(.05,.0,ed)*smoothstep(.3,.75,w);col=mix(col,col*1.45+.035,rim*.5);ch=smoothstep(.022*w*1.5,.0,ed)*smoothstep(.5,.8,w);col*=1.-.3*smoothstep(.13,.05,ed)*smoothstep(.02,.05,ed)*(.4+.6*b.g);}
    float cp=smoothstep(.93,.96,c.b*.5+b.b*.55)*smoothstep(.45,.6,a.g);col=mix(col,vec3(.13,.1,.08),cp*.75);col=mix(col,vec3(.3,.3,.29),ch*.8);pM=mix(pM,.75,ch);
    // Rain and rust streaks run down upright plates.
    float st=texture2D(uN,vec2((an.z>.62?q.x:q.z)*1.35,q.y*.05+.3)).r*wall;col*=1.-.26*smoothstep(.55,.85,st);col=mix(col,vec3(.2,.11,.06),smoothstep(.72,.95,st+(cp+ch)*.12)*.3);
    // Corners and the undersides of fittings keep their grime and get less light.
    col=mix(col,uDi*.55,vA*.35)*(1.-.55*vA);
    // Dust lies on top. Mud is thick below and breaks up into spots higher up.
    float du=(top*(.28+.45*b.r)+.12)*(1.-uWet*.8);col=mix(col,uDi*1.2,du*.5);
    float h=vH+(b.r-.5)*.9,mud=smoothstep(.95,.3,h),spot=smoothstep(.62,.7,c.r*.6+b.g*.4+smoothstep(1.7,.4,h)*.22-.1)*smoothstep(1.9,.7,h);float mk=clamp(max(mud*.82,spot*.7*(1.-.85*top)),0.,.9);col=mix(col,uDi*(.5+.5*c.g),mk);
    pR=roughness-.1+.22*(b.g-.5)+.1*(c.a-.5);pR=mix(pR,.94,clamp(mk+du*.45,0.,1.));pR=mix(pR,.36,ch);pR=mix(pR,.16+.25*b.r,uWet*(.6+.4*smoothstep(.3,.7,b.g))*(1.-.5*mk));col*=1.-.3*uWet;
    float sn=uSnow*smoothstep(.55,.85,vUp+(b.r-.5)*.5)*smoothstep(.25,.5,b.g+a.r*.4);col=mix(col,vec3(.86,.9,.95),sn);pR=mix(pR,.85,sn);pM*=1.-sn;
    diffuseColor.rgb=col;pB=c.a*.0011+c.g*.0012+b.g*.0016+mk*(c.g*.006+.004)+sn*.05;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(pR,.08,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=pM;').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,pB,1.);')
    // Light thrown back up by the ground, so shaded sides keep their shape.
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(uAm*.26+uSk*vec3(.55,.45,.32)*(.5-.5*vUp)*.75)*smoothstep(-.2,.9,vH);');}
// more: {c3, k3, line, c4} for three-colour schemes: the third colour, its share, and a dividing line with its colour.
export function paint(c1,c2,camo=.5,dirt=0x6a5a44,rough=.62,more){const key=[c1,c2,camo,dirt,rough,more?.c3,more?.k3,more?.line,more?.c4].join();if(cache.has(key))return cache.get(key);const m=new THREE.MeshStandardMaterial({color:c1,roughness:rough,metalness:.18});
  m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.uniforms.uC2={value:new THREE.Color(c2)};s.uniforms.uDi={value:new THREE.Color(dirt)};s.uniforms.uCa={value:camo};s.uniforms.uWet=WEATHER.wet;s.uniforms.uSnow=WEATHER.snow;s.uniforms.uC3={value:new THREE.Color(more?.c3||0)};s.uniforms.uC3k={value:more?.k3||0};s.uniforms.uC4={value:new THREE.Color(more?.c4||0)};s.uniforms.uLine={value:more?.line||0};
    s.vertexShader='attribute vec3 aE;attribute float aL,aA;varying float vH,vA;varying vec3 vO,vOn,vE;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vOn=normal;vE=aE;vA=aA;vH=position.y+aL;vUp=normalize(mat3(modelMatrix)*normal).y;');
    if(GFX.steel)return steelPaint(s);s.fragmentShader='varying vec3 vO,vOn,vE;varying float vUp,vH;uniform sampler2D uN;uniform vec3 uC2,uDi;uniform float uCa,uWet,uSnow;float pR,pB,pM;'+BUMP+'\n'+s.fragmentShader.replace('#include <map_fragment>',`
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
const steel=new THREE.MeshStandardMaterial({color:0x2a2a29,roughness:.55,metalness:.7}),rubber=new THREE.MeshStandardMaterial({color:0x1b1a19,roughness:.95}),glass=new THREE.MeshStandardMaterial({color:GFX.steel?0x2c3536:0x101a1e,roughness:.08,metalness:.2}),burnt=paint(0x1a1816,0x3a2216,.42,0x15110e,.95),glow=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(4)}),redGlow=glow(0xff3a18);
const trackM=GFX.steel?paint(0x55504a,0x6a5a48,.45,0x6b5a45,.5):paint(0x3b3733,0x57432f,.45,0x4a3b2c,.55),grille=new THREE.MeshStandardMaterial({color:0x0c0b0a,roughness:.9}),canvas=paint(0x6e6748,0x5a5238,.5,0x5d4f3a,.96),wood=paint(0x7a5a34,0x5e4124,.5,0x4a3b2c,.85),brass=new THREE.MeshStandardMaterial({color:0x9a7a3a,roughness:.4,metalness:.8});
const skin=new THREE.MeshStandardMaterial({color:0xb98465,roughness:.7});
// One track link: shoe, two raised bars that bite the ground, a guide horn inside, and the pins at its ends.
const linkG=M([box(.24,.05,.54),box(.05,.06,.5,-.05,-.045,0),box(.05,.06,.5,.06,-.045,0),box(.08,.14,.07,0,.09,.05),box(.08,.14,.07,0,.09,-.05),cylZ(.032,.56,-.14,.005,0,6),box(.1,.04,.12,.13,0,.2),box(.1,.04,.12,.13,0,-.2)]);
const O=new THREE.Object3D();let WHIP;
class Base{
  constructor(){this.g=new THREE.Group();this.meshes=[];this.spin=0;}
  // Whip antennas stay loose from the rest, so they can swing (js/whips.js).
  whip(parent,mat,at){const m=new THREE.Mesh(WHIP??=M([cylY(.03,.015,2,0,0,0,6)]),mat);m.position.set(...at);m.castShadow=m.receiveShadow=true;parent.add(m);(this.whips??=[]).push(m);}
  add(parent,mat,geos){if(GFX.sway){for(const g of geos)if(g.whip)this.whip(parent,mat,g.whip);geos=geos.filter(g=>!g.whip);if(!geos.length)return;}const G=M(geos),m=new THREE.Mesh(G,mat);// Turrets start at their own zero, so tell the paint how high they sit.
    if(parent!==this.g){const n=G.attributes.position.count;G.setAttribute('aL',new THREE.BufferAttribute(new Float32Array(n).fill(2),1));}m.castShadow=m.receiveShadow=true;parent.add(m);this.meshes.push(m);return m;}
  gun(x,y,z=0){const t=new THREE.Group();t.position.set(x,y,z);this.g.add(t);const b=new THREE.Group();t.add(b);this.turret=t;this.barrel=b;return t;}
  // Belt path given as points (x,y) round the running gear.
  tracks(pts,zs,links=44){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],0)),true,'catmullrom',.25);if(this.pitch)links=Math.round(c.getLength()/this.pitch);this.path=c;this.zs=zs;this.links=links;this.trk=new THREE.InstancedMesh(this.linkG||linkG,trackM,links*zs.length);this.trk.castShadow=true;this.trk.frustumCulled=false;this.g.add(this.trk);this.len=c.getLength();this.tab=c.getSpacedPoints(400);this.roll(0);}
  wheels(list,r,zs,w=.34){// A painted disc with a dished face, hub cap and bolts inside a rubber tyre. Drive wheels get teeth instead of a tyre.
    const drive=r<.42&&list.length===2&&w>=.34,T=drive?14:0,q=r*.8,body=[cylZ(drive?r:q,w*(drive?.8:.92),0,0,0,24),cylZ(r*.62,w+.03,0,0,0,18),cylZ(r*.3,w+.12,0,0,0,12),cylZ(r*.16,w+.18,0,0,0,8),...Array.from({length:8},(_,i)=>cylZ(.032,w+.07,Math.cos(i*.785)*r*.48,Math.sin(i*.785)*r*.48,0,6)),...Array.from({length:T},(_,i)=>box(.09,.09,w*.5,Math.cos(i/T*6.283)*(r+.02),Math.sin(i/T*6.283)*(r+.02),0,i/T*6.283))];
    const put=(g,m)=>{const im=new THREE.InstancedMesh(g,m,list.length*zs.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;this.g.add(im);(this.wh=this.wh||[]).push({im,list,r,zs});};
    put(M(body),this.wmat||steel);if(!drive)put(M([strip(new THREE.LatheGeometry([[q-.01,-w/2],[r-.02,-w/2],[r,-w/2+.03],[r,w/2-.03],[r-.02,w/2],[q-.01,w/2]].map(a=>new THREE.Vector2(...a)),26).rotateX(Math.PI/2))]),rubber);this.roll(0);}
  roll(d){this.spin+=d;if(this.trk){const n=this.links,T=this.tab;let k=0;for(const z of this.zs)for(let i=0;i<n;i++){let u=((i/n-this.spin/this.len)%1+1)%1*400;const a=T[Math.floor(u)],b=T[(Math.floor(u)+3)%400];O.position.set(a.x,a.y,z);O.rotation.set(0,0,Math.atan2(b.y-a.y,b.x-a.x));O.scale.set(this.pitch?this.len/n/this.pitch:this.len/n/.3*.94,this.lh||1,this.lw||1);O.updateMatrix();this.trk.setMatrixAt(k++,O.matrix);}this.trk.instanceMatrix.needsUpdate=true;}
    for(const w of this.wh||[]){let k=0;for(const z of w.zs)for(const p of w.list){O.position.set(p[0],p[1],z);O.rotation.set(0,0,-this.spin/w.r);O.scale.setScalar(1);O.updateMatrix();w.im.setMatrixAt(k++,O.matrix);}w.im.instanceMatrix.needsUpdate=true;}}
  burn(){this.charred=true;for(const w of this.whips||[])w.material=burnt;if(this.crew)this.crew.visible=false;for(const m of this.meshes)if(m.userData.man)m.visible=false;else m.material=burnt;if(this.trk)this.trk.material=many(burnt);for(const w of this.wh||[])w.im.material=many(burnt);}
  dispose(){this.g.parent?.remove(this.g);this.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}
  // A second vehicle of the same kind shares every bit of metal with the first and only keeps its own positions.
  copy(){const v=new Base(),m=new Map(),a=[],b=[];v.g=this.g.clone(true);this.g.traverse(o=>a.push(o));v.g.traverse(o=>b.push(o));a.forEach((o,i)=>m.set(o,b[i]));const f=x=>x&&x.isObject3D?m.get(x)||x:x;
    for(const k in this)if(k!=='g')v[k]=k==='wh'?this.wh.map(w=>({...w,im:f(w.im)})):Array.isArray(this[k])?this[k].map(f):f(this[k]);return v;}
}
// Build each kind once, then hand out copies.
const made=new Map(),once=(name,fn)=>(p,...a)=>{const k=[name,p.uuid,...a].join();let v=made.get(k);if(!v){if(made.size>140)made.clear();made.set(k,v=slim(fn(p,...a)));}return v.copy();};
const PATH=[[-2.5,.06],[-1.2,.05],[0,.05],[1.2,.05],[2.4,.07],[3.1,.42],[3.38,.82],[3.05,1.14],[1.5,1.12],[0,1.09],[-1.5,1.11],[-2.95,1.14],[-3.32,.82],[-3.05,.4]];
// ---- period vehicles ----
const star=(r,x,y,z,ry=0,rx=0)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,q=i%2?r*.4:r;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q);}return strip(new THREE.ShapeGeometry(s).rotateX(rx).rotateY(ry).translate(x,y,z));};
const WHITE=new THREE.MeshStandardMaterial({color:0xe6e4da,roughness:.8,side:2}),RED=new THREE.MeshStandardMaterial({color:0xb3281c,roughness:.8,side:2}),BLACK=new THREE.MeshStandardMaterial({color:0x17171a,roughness:.8,side:2});
// A mark on both sides of the turret: a white or red star, or the plain German cross.
const badge=(v,t,kind,x,y,z,r=.3)=>{if(kind==='none'||/^(it|pl|cn|fi|fr|au|ca|in|jp|su)$/.test(kind))return;for(const s of[-1,1]){if(kind==='cross'){v.add(t,WHITE,[box(r*2,r*.62,.02,x,y,s*z),box(r*.62,r*2,.02,x,y,s*z)]);v.add(t,BLACK,[box(r*1.8,r*.36,.03,x,y,s*z),box(r*.36,r*1.8,.03,x,y,s*z)]);}else v.add(t,kind==='red'?RED:WHITE,[star(r,x,y,s*(z+.015),s<0?Math.PI:0)]);}};
const lathe=(pts,sx=1,sz=1)=>strip(new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)).reverse(),26).scale(sx,1,sz));
const brake=(L,r=.17)=>[cylX(r,r,.16,L-.34),cylX(r,r,.16,L),cylX(r*.6,r*.6,.5,L-.36)];
const hatch=(x,y,z)=>[cylY(.4,.38,.24,x,y,z),cylY(.3,.3,.06,x,y+.24,z)],aerial=(x,y,z)=>{const g=cylY(.03,.015,2,x,y,z,6);g.whip=[x,y,z];return g;};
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
  v.rotor=new THREE.Group();v.rotor.position.set(3.55,1.6,0);v.g.add(v.rotor);v.disc=new THREE.Mesh(new THREE.CircleGeometry(1.5,28).rotateY(Math.PI/2),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.28,side:2,forceSinglePass:true,depthWrite:false}));v.disc.position.copy(v.rotor.position);v.g.add(v.disc);v.add(v.rotor,steel,[box(.06,2.9,.2),box(.06,.2,2.9)]);v.tail=new THREE.Group();v.hl=3.4;v.ht=2.6;v.scale=1;v.g.scale.setScalar(1.15);return v;}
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
export const nebel=once('nb',nebel0),flak=once('fk',flak0),attacker=once('at',attacker0),goliath=once('gl',goliath0),maus=once('ms',maus0);
const shellG=M([cylX(.16,.16,.6,-.4),cylX(.16,.02,.42,.2)]),missG=M([cylX(.12,.12,1.1,-.6),cylX(.12,.01,.35,.5),box(.3,.02,.6,-.5),box(.3,.6,.02,-.5)]),shellM=new THREE.MeshStandardMaterial({color:0x7a6a3c,metalness:.6,roughness:.4,emissive:0xff5a10,emissiveIntensity:.35}),missM=new THREE.MeshStandardMaterial({color:0xd8d5cb,roughness:.5});
export const shellMesh=(kind)=>{const m=new THREE.Mesh(kind==='miss'?missG:shellG,kind==='miss'?missM:shellM);m.castShadow=true;return m;};
export {steel as bare,burnt,strip,box,cylX,cylY,cylZ,side,top,ball,tube,Base,once,steel,rubber,glass,grille,canvas,wood,brass,trackM,skin,badge,lathe,brake,hatch,aerial,gunner,bolts,row,roll,straps,can,links,lamp,guard,slats,cable,hook,M as weld};
