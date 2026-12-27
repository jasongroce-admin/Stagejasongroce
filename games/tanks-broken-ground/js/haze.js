// The smoke of battle. Every shot, blast and burning wreck adds to a map of how thick the air is; it hangs over the
// place where it was made, drifts with the wind and thins out with time, so leaving a fight clears your view.
import * as THREE from 'three';
import {clamp,rand,damp} from './core.js';
const S=12;
export class Haze{
  constructor(){this.k=0;}
  size(x0,x1,z){this.x0=x0;this.z0=-z;this.nx=Math.ceil((x1-x0)/S)+1;this.nz=Math.ceil(z*2/S)+1;this.d=new Float32Array(this.nx*this.nz);this.b=new Float32Array(this.d.length);this.k=0;this.t=0;}
  add(x,z,a,R=13){if(!this.d)return;const n=Math.ceil(R/S)+1,i0=Math.round((x-this.x0)/S),j0=Math.round((z-this.z0)/S);for(let j=Math.max(0,j0-n);j<=Math.min(this.nz-1,j0+n);j++)for(let i=Math.max(0,i0-n);i<=Math.min(this.nx-1,i0+n);i++){const q=Math.hypot(this.x0+i*S-x,this.z0+j*S-z)/R,c=j*this.nx+i;this.d[c]=Math.min(1.15,this.d[c]+a*Math.exp(-q*q));}}
  at(x,z){if(!this.d)return 0;const u=clamp((x-this.x0)/S,0,this.nx-1.001),v=clamp((z-this.z0)/S,0,this.nz-1.001),i=u|0,j=v|0,f=u-i,g=v-j,d=this.d,n=this.nx,c=j*n+i;return(d[c]*(1-f)+d[c+1]*f)*(1-g)+(d[c+n]*(1-f)+d[c+n+1]*f)*g;}
  step(g,dt){if(!this.d)return;const p=g.player;for(const w of g.wrecks)if(w.l>0)this.add(w.x,w.z,dt*.016*w.big,11);for(const f of g.fires)this.add(f.x,f.z,dt*.006,9);
    // Spread, drift and thin out, twice a second
    if((this.t+=dt)>.5){const h=this.t,n=this.nx,m=this.nz,d=this.d,b=this.b,dec=Math.exp(-h/48),mv=clamp((g.wind||0)*.55*h/S,-.4,.4);this.t=0;for(let j=0;j<m;j++)for(let i=0;i<n;i++){const c=j*n+i,l=d[i?c-1:c],r=d[i<n-1?c+1:c],u=d[j?c-n:c],o=d[j<m-1?c+n:c],q=d[c]+(l+r+u+o-4*d[c])*.035*h;b[c]=(q+(mv>0?(l-d[c])*mv:(d[c]-r)*mv))*dec;}this.d=b;this.b=d;}
    if(!p)return;const here=this.at(p.x,p.z);this.k=damp(this.k,here,here>this.k?1:.7,dt);
    // Banks of smoke you can see rolling over the ground near you
    const top=g.fx.low?16:34;let n=0;for(const q of g.fx.p)if(q.bank)n++;if(n<top)for(let i=0;i<3;i++){if(Math.random()>dt*9)continue;const a=rand(6.283),r=rand(9,62),x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,k=this.at(x,z);if(k<.14||Math.random()>k*1.3)continue;const c=rand(.36,.5),s=g.fx.low?rand(5,8):rand(4.5,8.5);
      g.fx.add({x,y:g.ter.at(x,z)+rand(1,4.5),z,vx:rand(-.6,.6),vy:rand(.05,.3),vz:rand(-.6,.6),life:rand(7,12),s0:s*.7,s1:s*1.5,c:[c,c*.95,c*.88],a:clamp(k*.3,.05,.24),drag:.3,w:.35,vr:rand(-.06,.06),bank:1,keep:1});}}
  // Thicken the fog of the scene to match, and tint it like powder smoke.
  apply(fog,base,k0){const k=clamp(this.k)*k0;this.c??=new THREE.Color();fog.density+=k*.0095;fog.color.copy(base).lerp(this.c.copy(base).multiplyScalar(.62).lerp(new THREE.Color(.34,.31,.27),.35),k*.7);}
}
