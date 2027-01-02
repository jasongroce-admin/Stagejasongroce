// Shared maths, noise, and saved progress.
import * as THREE from 'three';
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.floor(Math.random()*a.length)];

// Seeded generator, so each map always looks the same when it loads.
export function seeded(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

const hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
export function noise2(x,y,s=0,per=0){
  const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const w=per?n=>((n%per)+per)%per:n=>n;
  return lerp(lerp(hash(w(x0),w(y0),s),hash(w(x0+1),w(y0),s),u),lerp(hash(w(x0),w(y0+1),s),hash(w(x0+1),w(y0+1),s),u),v);
}
export function fbm(x,y,oct=4,s=0,per=0){let a=.5,f=1,r=0,t=0;for(let i=0;i<oct;i++){r+=a*noise2(x*f,y*f,s+i,per?per*f:0);t+=a;a*=.5;f*=2;}return r/t;}
export const ridge=(x,y,oct=4,s=0)=>{let a=.5,f=1,r=0,t=0;for(let i=0;i<oct;i++){const n=1-Math.abs(noise2(x*f,y*f,s+i)*2-1);r+=a*n*n;t+=a;a*=.5;f*=2;}return r/t;};

// One tiling texture with four kinds of noise feeds every surface in the game.
export function makeNoiseTexture(N=512){
  const d=new Uint8Array(N*N*4),f=new Float32Array(N*N);
  const chan=(c,fn)=>{let lo=9,hi=-9;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=fn(x/N,y/N);f[y*N+x]=v;if(v<lo)lo=v;if(v>hi)hi=v;}
    for(let i=0;i<N*N;i++)d[i*4+c]=255*(f[i]-lo)/(hi-lo);};
  chan(0,(x,y)=>fbm(x*6,y*6,5,1,6));
  chan(1,(x,y)=>fbm(x*24,y*24,4,11,24));
  chan(2,(x,y)=>{let v=0,a=.6;for(let i=0;i<3;i++){const p=12<<i;v+=a*(1-Math.abs(noise2(x*p,y*p,21+i,p)*2-1));a*=.5;}return v;});
  chan(3,(x,y)=>noise2(x*128,y*128,31,128)*.6+noise2(x*256,y*256,32,256)*.4);
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
}
export const NOISE=makeNoiseTexture();

// Bump helper used by the terrain, block and paint shaders.
export const BUMP=`
vec3 bumpN(vec3 pos,vec3 n,float h,float k){
  vec3 sx=dFdx(pos),sy=dFdy(pos),r1=cross(sy,n),r2=cross(n,sx);
  float det=dot(sx,r1);
  vec2 g=clamp(vec2(dFdx(h),dFdy(h))*k,-.25,.25);
  return normalize(abs(det)*n-sign(det)*(g.x*r1+g.y*r2));
}
// h: height here, one pixel right, one pixel up
vec3 bump3(vec3 pos,vec3 n,vec3 h,float k){
  vec3 sx=dFdx(pos),sy=dFdy(pos),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);
  vec2 lim=vec2(length(sx),length(sy))*1.3,g=clamp((h.yz-h.x)*k,-lim,lim);
  return normalize(abs(det)*n-sign(det)*(g.x*r1+g.y*r2));
}`;

const KEY='tanks-broken-ground-v1';
export const UPGRADES=[
  {id:'armor',name:'Armor plate',text:'+25 armor per level'},
  {id:'engine',name:'Engine',text:'+14% drive speed per level'},
  {id:'loader',name:'Autoloader',text:'12% faster reload per level'},
  {id:'charge',name:'Shell filling',text:'+12% blast and damage per level'},
  {id:'optics',name:'Fire computer',text:'The gun settles on target faster'},
  {id:'roof',name:'Roof gun',text:'Stronger automatic defence up close'}];
export const upgradeCost=l=>[120,220,360,560][l];
export const save={salvage:0,xp:0,up:{armor:0,engine:0,loader:0,charge:0,optics:0,roof:0},stars:{},best:{},high:{},daily:{d:'',score:0,wave:0},forge:{on:null,code:''},kind:0,stood:-1,level:1,sound:true,seen:false,view:1,gfx:'smooth',gfxPick:false,grade:null,most:0,wild:false,air:0,assist:true,auto:false,autoPick:false,byScreen:false,buzz:true,btn:1,fade:1,place:{p:{},l:{}}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k in save)if(k in s)save[k]=typeof save[k]==='object'?Object.assign(save[k],s[k]):s[k];if(!save.gfxPick)save.gfx='smooth';if(!save.autoPick)save.auto=false;if(!('view'in s)&&s.cockpit)save.view=0;if(!('xp'in s))save.xp=s.salvage||0;}catch{}
// The four views: 0 first person, 1 third person, 2 high third person, 3 top down.
Object.defineProperty(save,'cockpit',{get(){return this.view===0;}});
// The mode with the made-up shells. Change its name here and it changes everywhere.
export const WILD={name:'Alternate History',line:'Weapons that never existed. Not real history.'};
export const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}};
