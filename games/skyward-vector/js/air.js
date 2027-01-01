// What every surface shares: the sun, the sky colour, distance haze, light from blasts, and the graphics levels.
import * as THREE from 'three';
const v=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)});
export const FL=4;
export const airU={cam:v(),sun:v(0,1,0),sunC:v(1,1,1),ambC:v(.4,.4,.5),zenC:v(),horC:v(),gloC:v(),hazeP:{value:new THREE.Vector4(1/5000,.01,.4,0)},T:{value:0},fP:{value:Array.from({length:FL},()=>new THREE.Vector4())},fC:{value:Array.from({length:FL},()=>new THREE.Vector3())},bolt:{value:0},tNoise:{value:null}};
export const LEVEL={
 light:{name:'Light',dpr:1,patch:16,detail:2.1,far:5200,texture:256,aniso:2,trees:420,treeStep:19,clouds:40,bloom:false,msaa:0,march:0,parts:420,cockpitShadow:false,shadow:false},
 balanced:{name:'Balanced',dpr:1.5,patch:32,detail:2.0,far:7600,texture:512,aniso:4,trees:640,treeStep:16,clouds:80,bloom:true,msaa:0,march:0,parts:800,cockpitShadow:false,shadow:true},
 high:{name:'High',dpr:1.75,patch:32,detail:2.5,far:9800,texture:512,aniso:8,trees:900,treeStep:13.5,clouds:140,bloom:true,msaa:4,march:10,parts:1300,cockpitShadow:true,shadow:true},
 ultra:{name:'Ultra',dpr:2,patch:32,detail:3.6,far:12000,texture:512,aniso:16,trees:1250,treeStep:12,clouds:200,bloom:true,msaa:4,march:16,parts:1800,cockpitShadow:true,shadow:true}};
export const quality={...LEVEL.high};export const setQuality=k=>Object.assign(quality,LEVEL[k]||LEVEL.high,{key:k});
export const AIR=`
uniform vec3 cam,sun,sunC,ambC,zenC,horC,gloC;uniform vec4 hazeP;uniform float T,bolt;uniform vec4 fP[${FL}];uniform vec3 fC[${FL}];uniform sampler2D tNoise;
vec3 skyCol(vec3 d){float y=max(d.y,0.),g=max(dot(d,sun),0.);vec3 c=mix(horC,zenC,1.-exp(-y*3.6));c=mix(c,horC*.55,smoothstep(0.,-.35,d.y)*.6);float low=exp(-y*5.);c+=gloC*(pow(g,6.)*.28*(.35+low)+pow(g,48.)*.42);c+=vec3(.55,.62,.9)*bolt*(.25+.5*low);return c;}
vec3 haze(vec3 c,vec3 w){vec3 r=w-cam;float d=length(r);vec3 v=r/max(d,.01);float a=1.-exp(-pow(d*hazeP.x,1.35));
 // ground mist: thick low down, thin above
 float k=hazeP.y,mist=0.;if(k>0.){float h0=max(cam.y,0.),h1=w.y,dy=h1-h0;float m=abs(dy)>.5?(exp(-h0*k)-exp(-max(h1,-10.)*k))/(dy*k):exp(-h0*k);mist=1.-exp(-d*max(m,0.)*hazeP.z*.00075);}
 vec3 f=skyCol(normalize(vec3(v.x,max(v.y,.015),v.z)));return mix(c,f,1.-(1.-a)*(1.-mist));}`;
export const SURF=`
vec3 flashes(vec3 w,vec3 n){vec3 s=vec3(0.);for(int i=0;i<${FL};i++){vec3 d=fP[i].xyz-w;float l=dot(d,d);s+=fC[i]*max(.25+.75*dot(n,d)/sqrt(l+1.),0.)*fP[i].w*fP[i].w/(l+fP[i].w*fP[i].w*.12);}return s+vec3(.5,.6,.95)*bolt*max(n.y*.6+.4,0.);}`;
export function noiseTex(){const N=256,d=new Uint8Array(N*N*4);let s=7;const r=()=>(s=Math.imul(s^s>>>15,2246822519)+3266489917|0,(s>>>0)/4294967296);
  const oct=(p)=>{const g=new Float32Array(p*p).map(r);return (x,y)=>{x=x/N*p;y=y/N*p;const a=Math.floor(x),b=Math.floor(y);let f=x-a,k=y-b;f=f*f*(3-2*f);k=k*k*(3-2*k);const G=(i,j)=>g[(j%p)*p+i%p];return (G(a,b)*(1-f)+G(a+1,b)*f)*(1-k)+(G(a,b+1)*(1-f)+G(a+1,b+1)*f)*k;};};
  for(let c=0;c<4;c++){const o=[4,8,16,32,64,128].map(oct),v=new Float32Array(N*N);let lo=9,hi=-9;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=.5,t=0;for(const f of o){t+=a*f(x,y);a*=.5;}v[y*N+x]=t;lo=Math.min(lo,t);hi=Math.max(hi,t);}for(let i=0;i<N*N;i++)d[i*4+c]=(v[i]-lo)/(hi-lo)*255;}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;airU.tNoise.value=t;return t;}
export function setAir(L,sunAng){const az=sunAng[0]*Math.PI/180,el=sunAng[1]*Math.PI/180;airU.sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));airU.sunC.value.set(...L.sun);airU.ambC.value.set(...L.amb);airU.zenC.value.set(...L.zenith);airU.horC.value.set(...L.horizon);airU.gloC.value.set(...L.glow);airU.hazeP.value.set(L.haze,L.low,L.mist,0);airU.bolt.value=0;for(let i=0;i<FL;i++){airU.fP.value[i].set(0,-9999,0,1);airU.fC.value[i].set(0,0,0);}}
