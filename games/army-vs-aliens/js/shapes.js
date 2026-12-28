// Rounded shapes for living things: limbs, plates, spikes and balls.
import * as THREE from 'three';
import {noise2} from '../tbg/core.js';
import {strip,ball as ball0} from '../tbg/vehicles.js';
// Detail level: 1 for portraits, less for the battlefield, where a creature is a few centimetres tall on screen.
export const DET={k:1};
const PI=Math.PI,V=(a,b,c)=>new THREE.Vector3(a,b,c);
export const ball=(r,x,y,z,a,b,c,n=18)=>ball0(r,x,y,z,a,b,c,Math.max(6,Math.round(n*DET.k)));
// A living tube along a curve. rad: list of radii, sq: [height, width] stretch, ridge: how strongly it is ringed.
export function limb(pts,rad,o={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),N=Math.max(4,Math.round((o.n||22)*DET.k)),M=Math.max(5,Math.round((o.m||12)*DET.k)),p=[],ix=[],up=V(0,1,0);const[sy,sz]=o.sq||[1,1];let T=V(0,0,0),X=V(0,0,0),Y=V(0,0,0),P=V(0,0,0);
  for(let i=0;i<=N;i++){const t=i/N;c.getPoint(t,P);c.getTangent(t,T);if(i)X.addScaledVector(T,-X.dot(T)).normalize();else X.crossVectors(T,Math.abs(T.y)>.96?V(1,0,0):up).normalize();Y.crossVectors(X,T).normalize();const f=t*(rad.length-1),k=Math.min(rad.length-2,f|0),u=f-k,s=u*u*(3-2*u);let r=rad[k]*(1-s)+rad[k+1]*s;r*=1+(o.ridge||0)*Math.pow(Math.abs(Math.sin(t*PI*(o.rn||8))),.6)-(o.ridge||0)*.5;
    for(let j=0;j<M;j++){const a=j/M*PI*2;let q=r*(1+(o.rough||0)*(noise2(t*9+(o.s||0),j*1.7+3,5)-.5));const cx=Math.cos(a)*q*sz,cy=Math.sin(a)*q*sy*(Math.sin(a)<0?(o.belly??1):1);p.push(P.x+X.x*cx+Y.x*cy,P.y+X.y*cx+Y.y*cy,P.z+X.z*cx+Y.z*cy);if(i<N){const A=i*M+j,B=i*M+(j+1)%M;ix.push(A,A+M,B,B,A+M,B+M);}}}
  const e=(i,pt)=>{const k=p.length/3;p.push(pt.x,pt.y,pt.z);for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;i?ix.push(b,a,k):ix.push(a,b,k);}};e(0,c.getPoint(0));e(N,c.getPoint(1));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return strip(g);}
export const spike=(p,d,l,r,b=.3)=>limb([p,[p[0]+d[0]*l*.5,p[1]+d[1]*l*.5+b*l*.12,p[2]+d[2]*l*.5],[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l]],[r,r*.6,.008],{n:7,m:7});
// curved shell plate
export const shell=(x,y,z,a,h,w,tilt=0,k=0)=>{const g=new THREE.SphereGeometry(1,Math.round(26*DET.k),Math.round(14*DET.k),0,PI*2,0,PI*.56),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),r=1+.05*Math.sin(Z*9+k)*Y-.12*Math.max(0,-X)*Math.abs(Math.sin(Z*5+k));p.setXYZ(i,X*r,Y*(1+.16*Math.exp(-Z*Z*30)),Z*r);}g.scale(a,h,w);g.computeVertexNormals();return strip(g).rotateZ(tilt).translate(x,y,z);};
