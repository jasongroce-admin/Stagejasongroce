// The living aliens: skin, limbs and shells, and the first creatures and buildings made from them.
import * as THREE from 'three';
import {NOISE,BUMP,noise2,seeded,fbm} from '../tbg/core.js';
import {strip,box,cylY,cylX,ball as ball0,weld} from '../tbg/vehicles.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {glow} from './army.js';
// Detail level: 1 for portraits, less for the battlefield, where a creature is a few centimetres tall on screen.
export const DET={k:1};
const PI=Math.PI,V=(a,b,c)=>new THREE.Vector3(a,b,c);
export const ball=(r,x,y,z,a,b,c,n=18)=>ball0(r,x,y,z,a,b,c,Math.max(6,Math.round(n*DET.k)));
// Living skin: mottled colour, wet highlights, ridged bump and glowing veins.
export const SKIN=()=>skinMat(0,0);
export function skinMat(c1,c2,vein=0xff7020,o={}){const m=new THREE.MeshStandardMaterial({color:c1,roughness:o.rough??.42,metalness:o.metal??.05});const k=o.scale??1;m.userData.skin={c1,c2,vein,vk:o.vk??1,em:o.em||0,k,rough:o.rough??.42};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN:{value:NOISE},uC2:{value:new THREE.Color(c2)},uV:{value:new THREE.Color(vein)},uVk:{value:o.vk??1},uEm:{value:o.em||0},uK:{value:k}});
    s.vertexShader='varying vec3 vO,vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vOn=normal;');
    s.fragmentShader='varying vec3 vO,vOn;uniform sampler2D uN;uniform vec3 uC2,uV;uniform float uVk,uK,uEm;float vK;vec3 pH;'+BUMP+'\n'+s.fragmentShader.replace('#include <map_fragment>',`vec3 q=vO*uK,w=pow(abs(vOn),vec3(3.));w/=w.x+w.y+w.z;
      #define TRI(f) (texture2D(uN,q.zy*f)*w.x+texture2D(uN,q.xz*f)*w.y+texture2D(uN,q.xy*f)*w.z)
      vec4 a=TRI(.09),b=TRI(.33),c=TRI(1.1);vec3 qq=q,dx=dFdx(q),dy=dFdy(q);q=qq+dx;vec4 b1=TRI(.33),c1=TRI(1.1);q=qq+dy;vec4 b2=TRI(.33),c2=TRI(1.1);q=qq;vec3 col=mix(diffuseColor.rgb,uC2,smoothstep(.35,.65,a.r*.6+b.r*.4));col*=.42+.6*b.b+.35*c.g;float cre=smoothstep(.52,.2,b.b*.7+c.b*.3);col*=1.-.55*cre;
      float ve=1.-abs(a.g*.6+b.r*.4-.5)*2.;vK=smoothstep(.8,1.,ve)*smoothstep(.45,.7,a.b+.15);diffuseColor.rgb=col;pH=vec3(b.b*.05+c.b*.02,b1.b*.05+c1.b*.02,b2.b*.05+c2.b*.02)/uK;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness+(c.r-.5)*.35+cre*.2,.12,1.);')
     .replace('#include <normal_fragment_maps>','normal=bump3(-vViewPosition,normal,pH,1.);')
     .replace('#include <emissivemap_fragment>','{float rim=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=uV*vK*uVk*2.2+uC2*rim*.05+uV*uEm*(.35+.9*b.r)*(1.-rim);}');};
  m.customProgramCacheKey=()=>'skin';return m;}
// A living tube along a curve. rad: list of radii, sq: [height, width] stretch, ridge: how strongly it is ringed.
export function limb(pts,rad,o={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),N=Math.max(4,Math.round((o.n||22)*DET.k)),M=Math.max(5,Math.round((o.m||12)*DET.k)),p=[],ix=[],up=V(0,1,0);const[sy,sz]=o.sq||[1,1];let T=V(0,0,0),X=V(0,0,0),Y=V(0,0,0),P=V(0,0,0);
  for(let i=0;i<=N;i++){const t=i/N;c.getPoint(t,P);c.getTangent(t,T);if(i)X.addScaledVector(T,-X.dot(T)).normalize();else X.crossVectors(T,Math.abs(T.y)>.96?V(1,0,0):up).normalize();Y.crossVectors(X,T).normalize();const f=t*(rad.length-1),k=Math.min(rad.length-2,f|0),u=f-k,s=u*u*(3-2*u);let r=rad[k]*(1-s)+rad[k+1]*s;r*=1+(o.ridge||0)*Math.pow(Math.abs(Math.sin(t*PI*(o.rn||8))),.6)-(o.ridge||0)*.5;
    for(let j=0;j<M;j++){const a=j/M*PI*2;let q=r*(1+(o.rough||0)*(noise2(t*9+(o.s||0),j*1.7+3,5)-.5));const cx=Math.cos(a)*q*sz,cy=Math.sin(a)*q*sy*(Math.sin(a)<0?(o.belly??1):1);p.push(P.x+X.x*cx+Y.x*cy,P.y+X.y*cx+Y.y*cy,P.z+X.z*cx+Y.z*cy);if(i<N){const A=i*M+j,B=i*M+(j+1)%M;ix.push(A,B,A+M,B,B+M,A+M);}}}
  const e=(i,pt)=>{const k=p.length/3;p.push(pt.x,pt.y,pt.z);for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;i?ix.push(a,b,k):ix.push(b,a,k);}};e(0,c.getPoint(0));e(N,c.getPoint(1));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return strip(g);}
export const spike=(p,d,l,r,b=.3)=>limb([p,[p[0]+d[0]*l*.5,p[1]+d[1]*l*.5+b*l*.12,p[2]+d[2]*l*.5],[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l]],[r,r*.6,.008],{n:7,m:7});
// curved shell plate
export const shell=(x,y,z,a,h,w,tilt=0,k=0)=>{const g=new THREE.SphereGeometry(1,Math.round(26*DET.k),Math.round(14*DET.k),0,PI*2,0,PI*.56),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),r=1+.05*Math.sin(Z*9+k)*Y-.12*Math.max(0,-X)*Math.abs(Math.sin(Z*5+k));p.setXYZ(i,X*r,Y*(1+.16*Math.exp(-Z*Z*30)),Z*r);}g.scale(a,h,w);g.computeVertexNormals();return strip(g).rotateZ(tilt).translate(x,y,z);};
export class Body{constructor(){this.g=new THREE.Group();this.m=new Map();}add(m,...g){const l=this.m.get(m)||this.m.set(m,[]).get(m);l.push(...g.flat(4));return this;}
  done(sc=1){for(const[m,gs]of this.m){const g=m.isMeshBasicMaterial||m.userData.soft?mergeGeometries(gs.map(strip)):weld(gs);const o=new THREE.Mesh(g,m);o.castShadow=!m.isMeshBasicMaterial;o.receiveShadow=true;this.g.add(o);}this.g.scale.setScalar(sc);return this.g;}}
export const soft=m=>{m.userData.soft=1;return m;};
// colour sets for the living aliens
export const HIVE={
  ember:{shell:soft(skinMat(0x32251e,0x4a3224,0xff5a18,{scale:1.1,rough:.4,vk:0})),flesh:soft(skinMat(0x6b4a3e,0x8a6a55,0xff6a20,{scale:1.2,rough:.42,vk:.02})),bone:soft(skinMat(0xb8a586,0x8a7354,0,{scale:2,rough:.5,vk:0})),eye:glow(0xffa040,2.2),sac:soft(skinMat(0x8a4a26,0xb06a34,0xff8030,{scale:.9,rough:.16,vk:.22,em:.10}))},
  tide:{shell:soft(skinMat(0x222a33,0x31424c,0x30b0ff,{scale:1.1,rough:.36,vk:0})),flesh:soft(skinMat(0x4a5560,0x64757c,0x40c0ff,{scale:1.2,rough:.4,vk:.02})),bone:soft(skinMat(0xb6b2a2,0x868474,0,{scale:2,rough:.5,vk:0})),eye:glow(0x50c8ff,2.4),sac:soft(skinMat(0x1f5a78,0x2f8aa8,0x38b8ff,{scale:.9,rough:.16,vk:.22,em:.12}))}};
export const leg=(b,S,x,z,s,L,ph,k=1)=>{const f=Math.sin(ph)*.28*L,lift=Math.max(0,Math.cos(ph))*.18*L;const hip=[x,.95*k,z*s],kn=[x+f*.5+.05,1.55*k+lift,(z+L*.55)*s],an=[x+f*.9,.62*k+lift,(z+L*.95)*s],ft=[x+f+.1,lift*.8,(z+L*1.12)*s];b.add(S.flesh,limb([hip,[(hip[0]+kn[0])/2,(hip[1]+kn[1])/2+.1*k,(hip[2]+kn[2])/2],kn],[.17*k,.2*k,.12*k],{n:10,m:9}));b.add(S.shell,limb([kn,an],[.15*k,.17*k,.08*k],{n:8,m:9,sq:[1.3,.8]}),limb([an,ft],[.09*k,.07*k,.012],{n:7,m:8}));b.add(S.shell,ball(.17*k,...kn,1,1.1,1,12),ball(.1*k,...an,1,1,1,10));b.add(S.bone,spike([kn[0],kn[1]+.08*k,kn[2]],[-.2,.8,.5*s],.35*k,.06*k));};
export function crawler(S,ph=0,at=0){const b=new Body();
  b.add(S.flesh,limb([[-1.5,.95,0],[-.7,1.0,0],[.3,1.05,0],[1.0,1.15,0]],[.12,.42,.46,.3],{sq:[.8,1.05],ridge:.12,rn:9,n:26,m:16}));
  for(let i=0;i<5;i++)b.add(S.shell,shell(-1.15+i*.46,1.02+Math.sin(i/4*PI)*.12,0,.46,.42-(Math.abs(i-2)*.03),.56-Math.abs(i-2.4)*.07,.24,i));
  b.add(S.bone,...[0,1,2,3,4].map(i=>spike([-1.05+i*.46,1.42+Math.sin(i/4*PI)*.1,0],[-.65,.75,0],.55-.05*Math.abs(i-2),.07)));
  // head
  b.add(S.flesh,limb([[.85,1.15,0],[1.25,1.22,0],[1.62,1.08,0]],[.24,.27,.12],{sq:[.85,1],n:14,m:14}));b.add(S.shell,shell(1.22,1.2,0,.5,.3,.34,-.22),limb([[1.0,1.42,.12],[.6,1.72,.2],[.15,1.8,.24]],[.12,.1,.01],{n:9}),limb([[1.0,1.42,-.12],[.6,1.72,-.2],[.15,1.8,-.24]],[.12,.1,.01],{n:9}));
  for(const s of[1,-1]){b.add(S.eye,ball(.05,1.55,1.23,s*.15,1.3,.8,1,8),ball(.035,1.45,1.3,s*.2,1.2,.8,1,8),ball(.03,1.62,1.16,s*.1,1,1,1,6));b.add(S.bone,limb([[1.5,1.0,s*.13],[1.85,.92,s*.24],[2.08,.86,s*.06]],[.06,.055,.008],{n:9,m:7}),spike([1.55,.98,s*.05],[.5,-.8,0],.18,.03));
    // scythes
    const w=Math.sin(ph+s)*.15*(1-at)+at*.75,q=at*.6;b.add(S.flesh,limb([[.7,1.15,s*.36],[1.0,1.7+w,s*.72],[1.45,1.75+w,s*.68]],[.14,.13,.1],{n:12,m:9}),ball(.125,1.44,1.76+w,s*.68,1,1.1,1,12));b.add(S.bone,limb([[1.4,1.78+w,s*.68],[2.05+q*.2,1.72+w+q*.9,s*.62],[2.45+q,1.15+w+q*1.1,s*.5],[2.5+q*1.7,.6+w+q*.9,s*.42]],[.1,.13,.09,.006],{sq:[1.25,.35],n:16,m:8}));
    leg(b,S,.45,.34,s,.95,ph+s*1.5);leg(b,S,-.2,.36,s,1.05,ph+2+s*1.5);leg(b,S,-.85,.3,s,.95,ph+4+s*1.5);}
  return b.done();}
export function brute(S,ph=0,at=0){const b=new Body(),k=2.1,u=at*.9;
  b.add(S.flesh,limb([[-3,1.9,0],[-1.6,2.2,0],[.2,2.4,0],[1.9,2.2,0]],[.5,1.25,1.4,.9],{sq:[.9,1.05],ridge:.1,rn:10,rough:.12,n:34,m:22}));
  for(let i=0;i<4;i++)b.add(S.shell,shell(-2.2+i*1.15,2.35+Math.sin((i+.6)/4*PI)*.35,0,1.2,1.15,1.65-Math.abs(i-1.8)*.17,.22,i*2));
  for(const s of[1,-1]){for(let i=0;i<4;i++)b.add(S.bone,spike([-2.1+i*1.1,3.35+Math.sin((i+.6)/4*PI)*.28,s*.55],[-.5,.8,s*.35],1.05-.1*Math.abs(i-2),.17));for(let i=0;i<3;i++)b.add(S.sac,ball(.3,-1.75+i*1.1,2.55,s*(1.42-.08*i),1.1,.9,.7,16));
    leg(b,S,1.2,1.1,s,1.7,ph+s*1.5,k);leg(b,S,-.5,1.2,s,1.8,ph+2+s*1.5,k);leg(b,S,-2.1,.95,s,1.6,ph+4+s*1.5,k);
    b.add(S.bone,limb([[2.5,2.3,s*.55],[3.5,2.6+u*.6,s*1.05],[4.5,2.5+u*1.3,s*.75],[5.0,2.9+u*1.9,s*.4]],[.26,.24,.16,.01],{n:18,m:10}));b.add(S.eye,ball(.1,3.05,2.42,s*.42,1.3,.8,1,10),ball(.07,2.9,2.62,s*.5,1.3,.8,1,8),ball(.06,3.2,2.25,s*.34,1,1,1,8));b.add(S.bone,limb([[2.9,1.7,s*.3],[3.4,1.45,s*.5],[3.7,1.35,s*.1]],[.13,.12,.01],{n:9}));}
  b.add(S.flesh,limb([[1.7,2.2,0],[2.6,2.15,0],[3.35,1.9,0]],[.85,.68,.3],{n:18,m:18}));b.add(S.shell,shell(2.4,2.2,0,1.2,.85,.95,-.3,3),limb([[3.0,2.6,0],[3.7,3.2,0],[3.9,4.2,0]],[.3,.22,.01],{n:12}));return b.done();}
export function flyer(S,ph=0){const b=new Body(),f=Math.sin(ph)*.5;b.add(S.flesh,limb([[-1.6,0,0],[-.4,.1,0],[.9,.05,0],[1.8,-.1,0]],[.12,.42,.5,.14],{sq:[.7,1.1],n:22,m:16}),limb([[-1.4,0,0],[-2.8,.25,0],[-4.4,-.1,0]],[.16,.09,.01],{n:16}));b.add(S.shell,shell(.3,.1,0,1.3,.45,.7,-.05),shell(1.3,.02,0,.6,.3,.4,-.2));
  for(const s of[1,-1]){const P=[[1.2,0,.4],[1.5,.5+f*.4,2.2],[.6,.7+f,4.4],[-.4,.35+f,3.2],[-.7,.3+f*.6,2.0],[-1.3,.05,.3]],m=[.1,.32+f*.4,1.7],p=[];for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];for(const q of s>0?[a,m,c,a,c,m]:[a,c,m,a,m,c])p.push(q[0],q[1],q[2]*s);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();b.add(S.flesh,strip(g));b.add(S.bone,limb([[1.0,.02,.35*s],[1.55,.55+f*.4,2.2*s],[.5,.72+f,4.6*s]],[.13,.1,.01],{n:16,m:8}),limb([[.6,.05,.4*s],[.4,.5+f*.5,2*s],[-.45,.36+f,3.2*s]],[.08,.05,.01],{n:12,m:7}));b.add(S.eye,ball(.07,1.65,.05,s*.2,1.4,.8,1,8));b.add(S.sac,ball(.17,-.1,-.2,s*.35,1.4,1,1,12));}return b.done();}
export function hive(S,k=1){const b=new Body(),r=seeded(4);
  // mound
  const N=72,M=30,p=[],ix=[];for(let i=0;i<=M;i++){const t=i/M,R=(8.6*Math.pow(1-t,1.35)+2.1+1.2*Math.sin(t*PI*2.2)*t)*(t>.94?.86:1),y=t*8.6-.6;for(let j=0;j<N;j++){const a=j/N*PI*2;const q=R*(1+.11*Math.pow(Math.abs(Math.sin(a*4.5+t*1.6)),3)+(fbm(Math.cos(a)*3+9,Math.sin(a)*3+t*5+9,3,2)-.5)*.34);p.push(Math.cos(a)*q,y,Math.sin(a)*q);if(i<M){const A=i*N+j,B=i*N+(j+1)%N;ix.push(A,A+N,B,B,A+N,B+N);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();b.add(S.flesh,strip(g));
  // ribs and crown
  for(let i=0;i<9;i++){const a=i/9*PI*2+.15,c=Math.cos(a),s=Math.sin(a),h=10.5+(i%3)*2;b.add(S.shell,limb([[c*10.6,-.8,s*10.6],[c*8.3,2.6,s*8.3],[c*4.9,5.4,s*4.9],[c*3.5,8.2,s*3.5],[c*4.4,h,s*4.4],[c*3.3,h+2.4,s*3.3]],[.75,.95,.8,.62,.4,.02],{ridge:.22,rn:16,rough:.15,n:46,m:12,s:i}));for(let q=0;q<4;q++){const u=[[9.2,1.6],[7.2,3.7],[5.2,5.4],[4.2,7]][q];b.add(S.bone,spike([c*u[0],u[1]+.5,s*u[0]],[c*.7,.75,s*.7],1.5-q*.2,.2));}
    const a2=a+PI/9,c2=Math.cos(a2),s2=Math.sin(a2);if(i%2===0)b.add(S.sac,ball(.85,c2*6.9,2.9,s2*6.9,.8,1.15,.8,18),ball(.5,c2*5.3,4.8,s2*5.3,.8,1.1,.8,14));}
  b.add(S.sac,ball(1.75,0,8.2,0,1,.55,1,26));
  // eggs
  for(let i=0;i<15;i++){const a=i*2.4,R=10.8+r()*3,x=Math.cos(a)*R,z=Math.sin(a)*R,h=.7+r()*.5;b.add(i%3?S.flesh:S.sac,ball(h*.7,x,h*.55,z,1,1.35,1,14));b.add(S.shell,...[0,1,2].map(q=>limb([[x+Math.cos(q*2.1)*h*.9,-.1,z+Math.sin(q*2.1)*h*.9],[x+Math.cos(q*2.1)*h*.78,h*.8,z+Math.sin(q*2.1)*h*.78],[x+Math.cos(q*2.1)*h*.3,h*1.55,z+Math.sin(q*2.1)*h*.3]],[.16,.12,.02],{n:9,m:7})));}
  return b.done(k);}
export function spire(S,k=1){const b=new Body();for(let i=0;i<4;i++){const a=i*PI/2,q=t=>[Math.cos(a+t*2.6)*(1.6-t*1.0),t*7.4-.4,Math.sin(a+t*2.6)*(1.6-t*1.0)];b.add(i%2?S.shell:S.flesh,limb([q(-.05),q(.25),q(.5),q(.75),q(1)],[.7,.55,.42,.36,.3],{ridge:.15,rn:14,n:34,m:11}));const c=Math.cos(a),s=Math.sin(a);b.add(S.bone,limb([[c*.5,6.6,s*.5],[c*1.7,7.9,s*1.7],[c*1.5,9.6,s*1.5],[c*.5,10.6,s*.5]],[.34,.3,.2,.01],{n:16,m:9}),limb([[c*1.4,.6,s*1.4],[c*2.6,.5,s*2.6],[c*3.6,-.4,s*3.6]],[.4,.32,.05],{n:12}));}b.add(S.sac,ball(.95,0,8.5,0,1,1.1,1,22));return b.done(k);}
export function pool(S,k=1){const b=new Body();for(let i=0;i<13;i++){const a=i/13*PI*2,c=Math.cos(a),s=Math.sin(a);b.add(i%2?S.shell:S.flesh,limb([[c*4.6,-.6,s*4.2],[c*4.1,.9,s*3.7],[c*3.1,1.5+(i%3)*.4,s*2.8]],[.8,.62,.12],{ridge:.12,n:16,m:11}));b.add(S.bone,spike([c*3.9,1.1,s*3.5],[c*.5,.9,s*.5],1.1+(i%3)*.4,.16));}b.add(S.sac,strip(new THREE.CylinderGeometry(3.5,3.6,.3,36)).translate(0,.45,0),...[0,1,2,3,4].map(i=>ball(.35,Math.cos(i*2.4)*1.9,.6,Math.sin(i*2.4)*1.9,1,.7,1,12)));return b.done(k);}
// Mineral crystals, the thing both sides fight over
export function crystals(c=0x2a8cff,seed=1,k=1){const b=new Body(),r=seeded(seed),m=new THREE.MeshStandardMaterial({color:new THREE.Color(c).lerp(new THREE.Color(0x40505c),.45),roughness:.12,metalness:.15,emissive:c,emissiveIntensity:.05,flatShading:true});m.userData.soft=1;const rock=soft(skinMat(0x6a6258,0x4a443c,0,{vk:0,rough:.9,scale:.8}));
  for(let i=0;i<9;i++){const a=r()*7,d=i?.4+r()*1.5:0,h=(1.1+r()*1.7)*(i?1:1.6),w=.22+r()*.25+(i?0:.15),x=Math.cos(a)*d,z=Math.sin(a)*d;const g=mergeGeometries([strip(new THREE.CylinderGeometry(w*.85,w,h,6,1)).translate(0,h/2,0),strip(new THREE.ConeGeometry(w*.85,w*1.7,6)).translate(0,h+w*.85,0)]);g.rotateZ(-Math.cos(a)*d*.3).rotateX(Math.sin(a)*d*.3).translate(x,-.2,z);b.add(m,g);}
  for(let i=0;i<7;i++){const a=i*.9,g=new THREE.IcosahedronGeometry(.45+r()*.4,1).translate(Math.cos(a)*1.6,0,Math.sin(a)*1.6);g.computeVertexNormals();b.add(rock,strip(g));}return b.done(k);}
