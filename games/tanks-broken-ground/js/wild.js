// Shapes for rocks and trees, and the Herd that draws only those near or in front of the camera.
import * as THREE from 'three';
import {seeded,noise2,lerp} from './core.js';
const UP=new THREE.Vector3(0,1,0),PI2=Math.PI*2;
// A boulder: a ball cut by flat planes, with smooth shading inside each face and crisp edges between them.
export function boulder(seed,detail=3){
  const r=seeded(seed*71+3),cut=[];for(let i=0;i<13;i++){const y=1-2*(i+.5)/13,a=i*2.39996+r()*.9,q=Math.sqrt(1-y*y);cut.push([Math.cos(a)*q,y+(r()-.5)*.3,Math.sin(a)*q,.6+r()*.4]);}
  const R=v=>{let d=1.12;for(const c of cut){const k=v.x*c[0]+v.y*c[1]+v.z*c[2];if(k>.05)d=Math.min(d,c[3]/k);}return d*(.95+noise2(v.x*3.1+seed*5+9,v.y*3.1+v.z*2.3+9,seed)*.1);};
  const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,N=new Float32Array(p.count*3),v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),w=new THREE.Vector3(),at=d=>{const k=R(d);return new THREE.Vector3(d.x*k,d.y*k*.72,d.z*k);};
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();a.crossVectors(Math.abs(v.y)>.9?new THREE.Vector3(1,0,0):UP,v).normalize();b.crossVectors(v,a);const o=at(v),e=.07,A=at(w.copy(v).addScaledVector(a,e).normalize()).sub(o),B=at(w.copy(v).addScaledVector(b,e).normalize()).sub(o),n=A.cross(B).normalize();p.setXYZ(i,o.x,o.y,o.z);N.set([n.x,n.y,n.z],i*3);}
  g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.deleteAttribute('uv');return g;}
// Collects tapered limbs into one shape.
class Wood{
  constructor(){this.p=[];this.n=[];this.i=[];}
  limb(a,b,ra,rb,s=6){const d=new THREE.Vector3().subVectors(b,a).normalize(),u=new THREE.Vector3().crossVectors(Math.abs(d.y)>.95?new THREE.Vector3(1,0,0):UP,d).normalize(),v=new THREE.Vector3().crossVectors(d,u),k=this.p.length/3;for(let i=0;i<=s;i++){const t=i/s*PI2,x=Math.cos(t),y=Math.sin(t);for(const[q,r]of[[a,ra],[b,rb]]){const nx=u.x*x+v.x*y,ny=u.y*x+v.y*y,nz=u.z*x+v.z*y;this.p.push(q.x+nx*r,q.y+ny*r,q.z+nz*r);this.n.push(nx,ny,nz);}if(i<s){const j=k+i*2;this.i.push(j,j+2,j+1,j+1,j+2,j+3);}}}
  done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setIndex(this.i);return g;}}
// Leaf cards. aO is how much daylight reaches a card: dark deep in the crown, bright at the tips.
class Cards{
  constructor(){this.p=[];this.n=[];this.u=[];this.o=[];this.i=[];}
  vert(x,y,z,n,u,v,o){const l=Math.hypot(...n)||1;this.p.push(x,y,z);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.u.push(u,v);this.o.push(o);}
  card(c,s,e,n,o){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)),v=new THREE.Vector3(),b=this.p.length/3;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*s/2,y*s/2,0).applyQuaternion(q);this.vert(c[0]+v.x,c[1]+v.y,c[2]+v.z,n,(x+1)/2,(y+1)/2,o);}this.i.push(b,b+1,b+2,b,b+2,b+3);}
  // A pine bough hangs from the trunk and lifts again at its tip.
  bough(a,y,l,drop,seg,o){this.side=this.side>0?-.36:.36;const c=Math.cos(a),s=Math.sin(a),w=l*(seg>1?.46:.6),b=this.p.length/3;for(let k=0;k<=seg;k++){const t=k/seg,Y=y-l*(drop*t-.28*t*t);for(const e of[-1,1])this.vert(c*l*t-s*w*e,Y-(this.side*e+.12)*Math.min(l,1.7),s*l*t+c*w*e,[c*(.35+t)-s*e*.35,.95,s*(.35+t)+c*e*.35],(e+1)/2,1-t,o*(.25+.75*t));}for(let k=0;k<seg;k++){const i=b+k*2;this.i.push(i,i+1,i+3,i,i+3,i+2);}}
  done(){const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('aO',this.o,1);g.setIndex(this.i);return g;}}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// kind: pine, leaf or dead. far: the light version for trees a long way off. Gives [wood, leaves or null].
export function tree(kind,far){const W=new Wood(),L=new Cards(),r=seeded(kind==='pine'?12:kind==='leaf'?31:44),S=far?4:7;
  if(kind==='pine'){
    W.limb(V(0,-.5,0),V(0,.5,0),.4,.23,S);W.limb(V(0,.5,0),V(.05,9.1,0),.23,.03,S);
    const K=far?13:21;for(let k=0;k<K;k++){const t=k/K,y=1.25+8*Math.pow(t,.94),R=2.3*Math.pow(1-t,.74)+.34,n=far?(t>.7?4:6):t>.8?4:t>.45?6:7;for(let i=0;i<n;i++)L.bough(i/n*PI2+k*1.37+(r()-.5)*.5,y+(r()-.5)*.25,R*(far?1.15:.78+r()*.42),.42+r()*.2-t*.45,far?1:2,.55+.45*t);}
    for(let i=0;i<2;i++)L.card([0,9.2,0],.62,[0,i*1.57,Math.PI],[0,1,.3],1);return[W.done(),L.done()];}
  if(kind==='leaf'){
    W.limb(V(0,-.5,0),V(.02,.45,0),.52,.27,S);W.limb(V(.02,.45,0),V(.12,2.7,.05),.27,.2,S);
    const B=[[.1,5.9,0,1.5],[1.5,4.6,.5,1.25],[-1.4,4.7,.8,1.3],[.3,4.4,-1.5,1.25],[-.5,6.5,-.5,1.05],[.8,6.1,.7,1.05],[-1.2,5.3,-.9,1.1],[.2,4.3,1.6,1.1]];
    for(const[x,y,z]of B){const m=V(.12+x*.35,2.6+(y-2.6)*.5,.05+z*.35);W.limb(V(.12,2.45+r()*.3,.05),m,.13,.08,far?3:5);if(!far)W.limb(m,V(x,y-.2,z),.08,.025,4);}
    const n=far?58:190;for(let i=0;i<n;i++){const q=B[i%8],a=r()*PI2,b=Math.acos(1-1.8*r()),k=.45+.55*Math.pow(r(),.45),R=q[3]*k,d=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)],p=[q[0]+d[0]*R,q[1]+d[1]*R*.8,q[2]+d[2]*R];
      const out=Math.min(1,Math.hypot(p[0]/2.6,(p[1]-5)/2.3,p[2]/2.6)),o=Math.min(1,Math.max(0,(out*.62+(p[1]-3)*.14)*(.35+.65*k)));L.card(p,(far?2.15:1.2)+r()*.6,[r()*3,r()*6,r()*3],[d[0]+p[0]*.3,d[1]+.45+(p[1]-5)*.25,d[2]+p[2]*.3],o);}
    return[W.done(),L.done()];}
  // A shell-torn or winter tree: every branch splits twice more, down to fine twigs
  W.limb(V(0,-.5,0),V(.03,.5,0),.42,.24,S);W.limb(V(.03,.5,0),V(.16,1.9,.07),.24,.2,S);W.limb(V(.16,1.9,.07),V(.08,3.4,.02),.2,.14,S);W.limb(V(.08,3.4,.02),V(.26,4.7,-.1),.14,.05,S);
  const grow=(a,d,l,w,n)=>{const m=a.clone().addScaledVector(d,l*.55);m.y-=l*.03;const e=m.clone().addScaledVector(d,l*.45);e.y+=l*.1;const s=n>1?5:3;W.limb(a,m,w,w*.68,s);W.limb(m,e,w*.68,w*.25,s);if(n<=0||far&&n<2)return;for(let i=0;i<3;i++){const t=.4+i*.27,q=a.clone().lerp(e,t),g=d.clone().add(V((r()-.5)*1.7,.25+r()*.5,(r()-.5)*1.7)).normalize();grow(q,g,l*(.62-.1*i)*(.8+r()*.4),w*.45,n-1);}};
  for(let i=0;i<7;i++){const a=i*2.4+r()*.5,y=1.7+i*.42;grow(V(.1,y,.03),V(Math.cos(a),.55+r()*.5,Math.sin(a)).normalize(),2.1-i*.13,.1-i*.007,2);}
  return[W.done(),null];}
// Draws a crowd of the same thing. It keeps everyone's place, and hands the graphics card only those near the camera or
// ahead of it: the full shape close by, a lighter one further off. Stands in for an InstancedMesh where it is filled.
// A pine as its shadow sees it: tiers of plain ragged stars, with no needles to cut out.
export function cone(){const P=[],K=9,N=9;for(let k=0;k<K;k++){const t=k/K,y=1.25+8*Math.pow(t,.94),R=(2.3*Math.pow(1-t,.74)+.34)*.95,h=k*1.37,at=(i,r,d)=>[Math.cos(i/N*PI2+h)*r,y+d,Math.sin(i/N*PI2+h)*r];
    for(let i=0;i<N;i++){const s=.86+.2*Math.sin(i*2.7+k*1.9),a=at(i-.5,R*.5,0),b=at(i,R*s,-.3),c=at(i+.5,R*.5,0);P.push(0,y+.55,0,...a,...b,0,y+.55,0,...b,...c);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));return g;}
export class Herd{
  constructor(make,gs,mat,n,near,reach=1e9){this.n=n;this.near=near;this.reach=reach;this.M=new Float32Array(n*16);this.C=new Float32Array(n*3).fill(1);this.lod=gs.map(g=>{const m=make(g,mat,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.count=0;return m;});this.dirty=true;this.x=1e9;
    // Leaves lie many layers deep. Their outlines go down first, and then only the front layer has to be lit.
    this.veil=mat.userData.veil?this.lod.map(m=>{const q=new THREE.InstancedMesh(m.geometry,mat.userData.veil,1);q.instanceMatrix=m.instanceMatrix;q.frustumCulled=false;q.renderOrder=-5;q.count=0;q.dispose=()=>{};m.parent.add(q);return q;}):null;}
  // Shadows come from this shape instead, for every tree close enough to throw one into view.
  castBy(g,layer){const q=this.dark=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),this.n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.count=0;q.castShadow=true;q.frustumCulled=false;q.layers.set(layer);const P=this.lod[0].parent;for(const m of this.lod)m.castShadow=false;P.add(q);this.veil=this.veil||[];return this;}
  setMatrixAt(i,m){m.toArray(this.M,i*16);this.dirty=true;}
  setColorAt(i,c){this.C[i*3]=c.r;this.C[i*3+1]=c.g;this.C[i*3+2]=c.b;this.dirty=true;}
  get instanceMatrix(){return this;}get instanceColor(){return this;}set needsUpdate(v){this.dirty=true;}
  look(e){const all=!e.dx&&!e.dz,zoom=55/(e.f||55);if(!this.dirty&&Math.hypot(e.x-this.x,e.z-this.z)<2.5&&(all?this.all:!this.all&&e.dx*this.dx+e.dz*this.dz>.9975)&&Math.abs(zoom-this.zoom)<.1)return;
    this.dirty=false;this.x=e.x;this.z=e.z;this.dx=e.dx;this.dz=e.dz;this.all=all;this.zoom=zoom;const M=this.M,L=this.lod,k=L.map(()=>0),near=(all?this.near*.5:this.near)*zoom,D=this.dark;let dn=0;
    for(let i=0;i<this.n;i++){const o=i*16,s=Math.abs(M[o])+Math.abs(M[o+1])+Math.abs(M[o+2]);if(s<1e-5)continue;const x=M[o+12]-e.x,z=M[o+14]-e.z,d=Math.hypot(x,z);if(D&&(d<70||d<165&&(all||x*e.dx+z*e.dz>d*.2)))D.instanceMatrix.array.set(M.subarray(o,o+16),dn++*16);if(!all&&(d>38&&x*e.dx+z*e.dz<d*.4||d>40+s*this.reach*zoom))continue;const l=L.length>1&&d>near?1:0,m=L[l],c=k[l]++;m.instanceMatrix.array.set(M.subarray(o,o+16),c*16);m.instanceColor.array.set(this.C.subarray(i*3,i*3+3),c*3);}
    if(D){D.count=dn;D.visible=dn>0;D.instanceMatrix.clearUpdateRanges();D.instanceMatrix.addUpdateRange(0,Math.max(1,dn)*16);D.instanceMatrix.needsUpdate=true;}
    L.forEach((m,l)=>{m.count=k[l];m.visible=k[l]>0;if(this.veil?.length){this.veil[l].count=k[l];this.veil[l].visible=k[l]>0;}for(const[a,w]of[[m.instanceMatrix,16],[m.instanceColor,3]]){a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,k[l])*w);a.needsUpdate=true;}});}}
