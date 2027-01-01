// Every ship, gun and building: one packed file, one paint shader, drawn in batches.
import * as THREE from 'three';
import {AIR,SURF,airU,quality} from './air.js';
import {gunzip} from './terrain.js';
export const GEO={};
export async function loadModels(){const b=await fetch('art/models.bin').then(r=>{if(!r.ok)throw new Error('models');return r.arrayBuffer();}).then(gunzip),h=new DataView(b.buffer).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(b.subarray(4,4+h))),o=4+h;
  for(const k in H){const m=H[k];let p=o+m.o;const q=new Int16Array(b.slice(p,p+m.v*6).buffer);p+=m.v*6;const n=new Int8Array(b.slice(p,p+m.v*3).buffer);p+=m.v*3;const e=new Uint8Array(b.slice(p,p+m.v*2).buffer);p+=m.v*2;p=o+m.o+Math.ceil((m.v*11)/4)*4;const ix=new Uint16Array(b.slice(p,p+m.i*2).buffer);
    const P=new Float32Array(m.v*3);for(let i=0;i<P.length;i++)P[i]=q[i]/32767*m.s;const N=new Float32Array(m.v*3);for(let i=0;i<N.length;i++)N[i]=n[i]/127;const E=new Float32Array(m.v*2);for(let i=0;i<m.v;i++){E[i*2]=e[i*2];E[i*2+1]=e[i*2+1]/255;}GEO[k]={P,N,E,ix,lo:m.lo,hi:m.hi,r:Math.hypot(...m.hi.map((v,i)=>Math.max(Math.abs(v),Math.abs(m.lo[i]))))};}
  return GEO;}
export function geometry(k,inst){const m=GEO[k],g=inst?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.P,3));g.setAttribute('normal',new THREE.BufferAttribute(m.N,3));g.setAttribute('e',new THREE.BufferAttribute(m.E,2));g.setIndex(new THREE.BufferAttribute(m.ix,1));return g;}
// paint: plates, scratches and rust from the metal scans, laid on from three sides; enemy colours and lights come per level
export const PAINT=`uniform sampler2D tHull,tHullN;uniform vec3 pal[9];uniform vec3 glowC;uniform float scale;
vec3 tri(sampler2D t,vec3 p,vec3 b){return texture2D(t,p.zy).rgb*b.x+texture2D(t,p.xz).rgb*b.y+texture2D(t,p.xy).rgb*b.z;}
void paint(float id,vec3 p,vec3 n,float ao,out vec3 alb,out float ro,out float me,out vec3 em,out vec3 nn){int i=int(id+.5);vec3 b=pow(abs(n),vec3(6.));b/=b.x+b.y+b.z;vec3 q=p*scale;vec3 h=tri(tHull,q,b);vec3 hn=tri(tHullN,q,b);vec2 d=hn.xy*2.-1.;nn=normalize(n+(vec3(0.,-d.y,d.x)*b.x+vec3(d.x,0.,-d.y)*b.y+vec3(d.x,-d.y,0.)*b.z)*.55);
 vec3 c=pal[i];em=vec3(0.);me=0.;ro=.52;float k=1.;if(i==1){me=.75;ro=.42;}if(i==8){me=.95;ro=.26;k=.4;}if(i==4){ro=.06;k=0.;}if(i==5){ro=.82;k=.15;}if(i==6){ro=.86;k=.6;}
 alb=c*mix(1.,.55+.9*h.r,k*.85);float sc=h.g*k*(i==6?0.:1.);alb=mix(alb,vec3(.42,.43,.45),sc*.55);me=mix(me,.8,sc*.5);ro=mix(ro,.34,sc*.5);float ru=clamp(h.b*1.5,0.,1.)*k*(1.-ao*.35);alb=mix(alb,i==6?vec3(.09,.06,.045):vec3(.17,.065,.025),ru*.75);ro=mix(ro,.88,ru);me*=1.-ru*.8;
 if(i==3){em=glowC*3.2;alb=vec3(0.);}if(i==7){em=pal[7]*3.;alb=vec3(0.);}}
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.1416*d*d);}
vec3 shadeM(vec3 alb,float ro,float me,vec3 N,vec3 V,vec3 S,vec3 sc,float sh,float ao,vec3 amb,vec3 refl){float nl=max(dot(N,S),0.),nv=max(dot(N,V),.04);vec3 H=normalize(S+V);float vh=max(dot(V,H),0.);vec3 f0=mix(vec3(.04),alb,me);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float g=ggx(max(dot(N,H),0.),max(ro,.08));float k=(ro+1.)*(ro+1.)/8.;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
 vec3 dif=alb*(1.-me);vec3 Fa=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);return dif*(sc*nl*sh+amb*ao)+min(F*g*G,vec3(12.))*sc*nl*sh*3.1416*.4+refl*Fa*ao*(1.-ro*.55);}`;
export const palette=(L,hero)=>[[.40,.42,.46],[.055,.058,.068],L.accent,[0,0,0],[.02,.035,.05],[.022,.022,.025],[.30,.285,.27],hero?[.05,.62,.85]:L.glowC.map((c,i)=>c*.4+[.6,.6,.6][i]*.6),[.62,.64,.68]].map(c=>new THREE.Vector3(...c));
let tex=null;export async function hullTex(){if(tex)return tex;const l=new THREE.TextureLoader(),f=async u=>{const t=await l.loadAsync(u);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=quality.aniso;return t;};return tex={tHull:{value:await f('art/hull.webp')},tHullN:{value:await f('art/hull-n.webp')}};}
// A batch: call start(), put() for each thing this frame, end(). st = [glow, burn, ground height, flash]
export class Batch{
  constructor(k,cap,L,T,tx,o={}){this.k=k;this.cap=cap;this.n=0;const g=this.g=geometry(k,true);this.m=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16);this.s=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.m.setUsage(THREE.DynamicDrawUsage);this.s.setUsage(THREE.DynamicDrawUsage);g.setAttribute('im',this.m);g.setAttribute('st',this.s);g.instanceCount=0;
    const r=GEO[k].r,U={...airU,...tx,pal:{value:palette(L,o.hero)},glowC:{value:new THREE.Vector3(...L.glowC)},scale:{value:o.scale??(r>100?1/46:r>30?1/30:1/15)},tA:{value:T.tA}};
    const vs=`attribute vec2 e;attribute mat4 im;attribute vec4 st;varying vec3 p,n,w,m;varying vec2 k;varying vec4 s;void main(){p=position;m=normal;vec4 q=im*vec4(position,1.);w=q.xyz;n=mat3(im)*normal;k=e;s=st;gl_Position=projectionMatrix*viewMatrix*q;}`;
    const fs=`${AIR}${SURF}${PAINT}uniform sampler2D tA;varying vec3 p,n,w,m;varying vec2 k;varying vec4 s;void main(){vec3 alb,em,nn;float ro,me;vec3 M=normalize(m);paint(k.x,p,M,k.y,alb,ro,me,em,nn);vec3 N=normalize(n);N=normalize(N+(nn-M)*.8);vec3 V=normalize(cam-w);vec4 a=texture2D(tA,vec2((w.x+3072.)/6144.,-w.z/24576.));float sh=mix(a.z,1.,smoothstep(30.,160.,w.y-s.z));
      float burn=s.y;float nb=texture2D(tNoise,p.xz*.05+p.y*.03).r;alb*=mix(1.,.10+.22*nb,burn);em*=s.x;em+=vec3(1.5,.28,.03)*burn*smoothstep(.70,.84,nb)*(.6+.4*sin(T*5.+nb*30.));ro=mix(ro,.95,burn);me*=1.-burn;
      float ao=k.y*k.y*(.55+.45*k.y);vec3 R=reflect(-V,N);vec3 am=ambC*(.55+.45*N.y)*1.2+horC*.10+flashes(w,N);vec3 c=shadeM(alb,ro,me,N,V,sun,sunC,sh*(.35+.65*k.y),ao,am,skyCol(R)*(.35+.65*smoothstep(-.3,.3,R.y)));c+=em+vec3(1.,.9,.7)*s.w*1.6;gl_FragColor=vec4(haze(c,w),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs}));this.mesh.frustumCulled=false;this.mesh.renderOrder=0;this.group=new THREE.Group();this.group.add(this.mesh);
    if(o.ground&&quality.shadow&&L.id!=='x'){const sm=new THREE.ShaderMaterial({uniforms:{...airU,tA:U.tA},transparent:true,depthFunc:THREE.LessDepth,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
      vertexShader:`attribute mat4 im;attribute vec4 st;uniform vec3 sun,cam;varying float d;varying vec3 w;void main(){vec4 q=im*vec4(position,1.);float h=max(q.y-st.z,0.);q.xz-=sun.xz/max(sun.y,.2)*h;q.y=st.z+.35+distance(q.xz,cam.xz)*.0012;d=distance(q.xyz,cam);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader:`uniform sampler2D tA;uniform vec4 hazeP;varying float d;varying vec3 w;void main(){float sh=texture2D(tA,vec2((w.x+3072.)/6144.,-w.z/24576.)).z;gl_FragColor=vec4(0.,0.,0.,.52*sh*exp(-d*hazeP.x));}`});
      const s=new THREE.Mesh(g,sm);s.frustumCulled=false;s.renderOrder=2;this.group.add(s);}}
  start(){this.n=0;}
  put(m,a=1,b=0,y=-9999,f=0){if(this.n>=this.cap)return;this.m.array.set(m.elements,this.n*16);const o=this.n*4,s=this.s.array;s[o]=a;s[o+1]=b;s[o+2]=y;s[o+3]=f;this.n++;}
  end(){this.g.instanceCount=this.n;if(this.n){for(const a of [this.m,this.s]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true;}}}
  dispose(){this.g.dispose();this.group.children.forEach(m=>m.material.dispose());}
}
