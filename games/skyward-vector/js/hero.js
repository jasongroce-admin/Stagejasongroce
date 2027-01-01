// Your ship, second design: a GLB with painted textures, lit by the same sun, sky, haze and blasts as everything else.
// The first ship stays in models.bin and comes back with ?ship=classic, the Settings switch, or if this file can't load.
import * as THREE from 'three';
import {GLTFLoader} from '../lib/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from '../lib/addons/utils/BufferGeometryUtils.js';
import {AIR,SURF,airU,quality} from './air.js';
import {PAINT} from './models.js';
let H=null;
const small=t=>{const i=t.image;if(quality.texture>256||!i||i.width<=1024)return t;const c=document.createElement('canvas');c.width=c.height=i.width/2;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;i.close?.();return t;};
export async function loadHero(){if(H)return H;const g=await new GLTFLoader().loadAsync('art/hero-v2.glb'),root=g.scene.getObjectByName('hero_root');root.updateMatrixWorld(true);
  const body=[],out={at:{},flaps:{}};let mat=null;
  root.traverse(o=>{if(o.isMesh){const q=o.geometry,k=o.material.name==='canopy'?1:0,n=q.attributes.position.count;mat??=o.material;q.setAttribute('kind',new THREE.BufferAttribute(new Float32Array(n).fill(k),1));if(/^flap/.test(o.name))out.flaps[o.name]={g:q,at:o.position.clone()};else body.push(q);}else if(o!==root)out.at[o.name]=o.position.clone();});
  out.body=mergeGeometries(body);out.nose=noseOf(out.body);const t={tB:mat.map,tO:mat.roughnessMap,tN:mat.normalMap,tE:mat.emissiveMap};for(const k in t){t[k]=small(t[k]);t[k].anisotropy=quality.aniso;out[k]={value:t[k]};}return H=out;}
// what the pilot sees over the hood: the same hull, without the glass and everything behind the seat
function noseOf(g){const P=g.attributes.position,K=g.attributes.kind,I=g.index.array,o=[];for(let i=0;i<I.length;i+=3){let z=-99,k=0;for(let j=0;j<3;j++){z=Math.max(z,P.getZ(I[i+j]));k+=K.getX(I[i+j]);}if(z<-5.02&&!k)o.push(I[i],I[i+1],I[i+2]);}const n=g.clone();n.setIndex(o);return n;}
export const HEROV=`attribute vec4 tangent;attribute float kind;varying vec3 n,t,w,p;varying vec2 v;varying float b,k;`;
// surface: colour, roughness, metal, shade and a bumped normal in world directions
export const HEROF=`uniform sampler2D tB,tO,tN,tE;varying vec3 n,t,w,p;varying vec2 v;varying float b,k;
void hero(out vec3 alb,out float ro,out float me,out float ao,out vec3 N,out vec3 e){alb=texture2D(tB,v).rgb;vec3 o=texture2D(tO,v).rgb;ao=o.r;ro=o.g;me=o.b;e=texture2D(tE,v).rgb;vec3 m=texture2D(tN,v).xyz*2.-1.;vec3 a=normalize(n),x=normalize(t),y=cross(a,x)*b;N=normalize(x*m.x+y*m.y+a*max(m.z,.2));}`;
export class Hero{
  constructor(L,T,h){this.h=h;const U=this.U={...airU,tB:h.tB,tO:h.tO,tN:h.tN,tE:h.tE,tA:{value:T.tA},st:{value:new THREE.Vector4(1,0,0,0)},boost:{value:0}};
    const m=this.m=new THREE.ShaderMaterial({uniforms:U,vertexShader:`${HEROV}void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;mat3 R=mat3(modelMatrix);n=R*normal;t=R*tangent.xyz;b=tangent.w;v=uv;k=kind;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader:`${AIR}${SURF}${PAINT}uniform sampler2D tA;uniform vec4 st;uniform float boost;${HEROF}void main(){vec3 alb,N,e;float ro,me,ao;hero(alb,ro,me,ao,N,e);vec3 V=normalize(cam-w);vec4 a=texture2D(tA,vec2((w.x+3072.)/6144.,-w.z/24576.));float sh=mix(a.z,1.,smoothstep(30.,160.,w.y-st.z));
      float lamp=smoothstep(.22,.5,max(e.g,e.b));vec3 em=e*mix(.20+1.9*boost*boost,3.*st.x,lamp);
      float nb=texture2D(tNoise,p.xz*.05+p.y*.03).r;alb*=mix(1.,.10+.22*nb,st.y);ro=mix(ro,.95,st.y);me*=1.-st.y;
      vec3 R=reflect(-V,N);vec3 am=ambC*(.55+.45*N.y)*1.2+horC*.10+flashes(w,N);vec3 c=shadeM(alb,ro,me,N,V,sun,sunC,sh*(.30+.70*smoothstep(.15,.75,ao)),ao*(.6+.4*ao),am,skyCol(R)*(.35+.65*smoothstep(-.3,.3,R.y)));
      if(k>.5){float f=pow(1.-max(dot(N,V),0.),4.);c+=skyCol(R)*(.02+.45*f);}
      c+=em+vec3(1.,.9,.7)*st.w*1.6;gl_FragColor=vec4(haze(c,w),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
    this.group=new THREE.Group();const mk=g=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.matrixAutoUpdate=false;this.group.add(o);return o;};this.body=mk(h.body);this.fl=[[-1,mk(h.flaps.flapL.g),h.flaps.flapL.at],[1,mk(h.flaps.flapR.g),h.flaps.flapR.at]];this.group.visible=false;this.M=new THREE.Matrix4();}
  put(M,glow,boost,e,a){this.group.visible=true;this.U.st.value.set(glow,0,-9999,0);this.U.boost.value=boost;this.body.matrix.copy(M);for(const [s,o,at] of this.fl){this.M.makeRotationX(e+a*s).setPosition(at);o.matrix.multiplyMatrices(M,this.M);}}
  hide(){this.group.visible=false;}
  dispose(){this.m.dispose();}
}
