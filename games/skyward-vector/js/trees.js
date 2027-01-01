// Woods: thousands of trees planted from the map's woods picture, moved by one shared set of springs (lightweight soft-body method).
import * as THREE from 'three';
import {AIR,SURF,airU,quality} from './air.js';
import {C,NV} from './terrain.js';
import {Bank,bankGLSL,calm} from './softbody.js';
const TAU=Math.PI*2;
function geo(kind){const P=[],N=[],K=[],I=[];let s=31+kind.length*7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const put=(p,n,c)=>{P.push(...p);N.push(...n);K.push(...c);return P.length/3-1;};
  const trunk=(h,w,c)=>{const b=P.length/3;for(let i=0;i<5;i++){const a=i/5*TAU;put([Math.cos(a)*w,0,Math.sin(a)*w],[Math.cos(a),0,Math.sin(a)],c);put([Math.cos(a)*w*.5,h,Math.sin(a)*w*.5],[Math.cos(a),0,Math.sin(a)],c);}for(let i=0;i<5;i++){const j=(i+1)%5;I.push(b+i*2,b+i*2+1,b+j*2,b+j*2,b+i*2+1,b+j*2+1);}};
  if(kind==='pine'||kind==='snowpine'){trunk(.5,.035,[0,.4,0]);const T=5;for(let t=0;t<T;t++){const y0=.10+t*.165,y1=y0+.30-t*.012,R=.27*(1-t/T*.82),n=9,top=put([0,y1,0],[0,1,0],[1,1,0]);const b=P.length/3;for(let i=0;i<n;i++){const a=(i+t*.5)/n*TAU,q=R*(i%2?1:.66)*(.88+.24*r()),y=y0-(i%2?.035:0);put([Math.cos(a)*q,y,Math.sin(a)*q],[Math.cos(a)*.8,.55,Math.sin(a)*.8],[1,.42+.1*t,i%2?.9:.2]);}for(let i=0;i<n;i++)I.push(top,b+(i+1)%n,b+i);}}
  else if(kind==='leaf'||kind==='bush'){const bush=kind==='bush';if(!bush)trunk(.5,.04,[0,.45,0]);for(const [x,y,z,R] of bush?[[0,.28,0,.34],[.25,.2,.1,.24],[-.2,.22,-.16,.26]]:[[0,.66,0,.30],[.20,.56,.07,.22],[-.17,.54,.13,.22],[.02,.50,-.20,.22],[-.04,.86,.03,.17]]){const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,b=P.length/3,M=new Map();for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],k=v.map(q=>q.toFixed(3)).join();if(!M.has(k))M.set(k,put([x+v[0]*R*(.84+.32*r()),y+v[1]*R*.86*(.84+.32*r()),z+v[2]*R*(.84+.32*r())],v,[1,.45+.5*(v[1]*.5+.5),.5]));I.push(M.get(k));}}}
  else if(kind==='palm'){const pts=[];for(let i=0;i<=4;i++){const t=i/4;pts.push([.12*t*t,t*.82,0]);}const b=P.length/3;for(const [x,y] of pts)for(let i=0;i<4;i++){const a=i/4*TAU,w=.032*(1-.4*y);put([x+Math.cos(a)*w,y,Math.sin(a)*w],[Math.cos(a),0,Math.sin(a)],[0,.6,0]);}for(let j=0;j<4;j++)for(let i=0;i<4;i++){const k=(i+1)%4,a=b+j*4;I.push(a+i,a+i+4,a+k,a+k,a+i+4,a+k+4);}for(let f=0;f<9;f++){const a=f/9*TAU+r()*.4,c=Math.cos(a),q=Math.sin(a),b2=P.length/3;for(let i=0;i<=4;i++){const t=i/4,L=.42*t,y=.82+.16*Math.sin(t*2.5)-.20*t*t*1.6,w=.075*Math.sin(Math.min(1,t*1.25+.12)*Math.PI);put([.12+c*L-q*w,y-.02,q*L+c*w],[-q*.3,1,c*.3],[1,.6+.3*t,.3]);put([.12+c*L+q*w,y-.02,q*L-c*w],[q*.3,1,-c*.3],[1,.6+.3*t,.3]);}for(let i=0;i<4;i++){const e=b2+i*2;I.push(e,e+1,e+2,e+2,e+1,e+3);}}}
  else{trunk(.62,.045,[0,.5,0]);for(let k=0;k<7;k++){const y=.28+k*.075,a=k*2.4,L=.34-.03*k,b=P.length/3,c=Math.cos(a),q=Math.sin(a);put([0,y-.02,0],[q,0,-c],[0,.5,0]);put([0,y+.03,0],[0,1,0],[0,.5,0]);put([c*L,y+.20,q*L],[c,0,q],[0,.55,0]);I.push(b,b+1,b+2,b+2,b+1,b);}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('k',new THREE.BufferAttribute(new Float32Array(K),3));g.setIndex(I);return g;}
export class Trees{
  constructor(L,terr,route){this.L=L;this.t=terr;this.route=route;this.group=new THREE.Group();this.slab=140;this.cells=new Map();this.key='';this.bank=new Bank({count:8,span:90,amp:.05,hz:1.1,zeta:.13});this.bank.still=calm();this.kinds=[];
    const cap=this.cap=Math.round(quality.trees*quality.trees/quality.treeStep/quality.treeStep*2.2);
    for(const k of [...new Set(L.trees)]){const g=geo(k),a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2);a.setUsage(THREE.DynamicDrawUsage);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('a',a);g.setAttribute('b',b);g.instanceCount=0;
      const m=new THREE.ShaderMaterial({side:k==='palm'||k==='dead'?THREE.DoubleSide:THREE.FrontSide,uniforms:{...airU,tA:{value:terr.tA},uBank:{value:this.bank.out},uBankSpan:{value:this.bank.span},leaf:{value:new THREE.Vector3(...L.canopy)},R:{value:quality.trees}},defines:k==='snowpine'?{SNOW:1}:{},
        vertexShader:`attribute vec3 k;attribute vec4 a;attribute vec2 b;${bankGLSL(8)}uniform vec3 cam;uniform float R;varying vec3 n,w,q;varying vec2 m;varying vec3 o;
          void main(){float c=cos(b.x),s=sin(b.x);mat3 r=mat3(c,0.,-s,0.,1.,0.,s,0.,c);float d=distance(a.xz,cam.xz);float gr=smoothstep(R,R*.82,d);vec3 p=r*position*vec3(a.w,a.w,a.w)*vec3(1.,gr,1.);vec3 sw=bankAt(a.xz)*a.w*position.y*position.y*1.3;p+=sw;w=a.xyz+p;n=r*normal;q=k;m=vec2(b.y,gr);o=position*9.+b.x;gl_Position=gr<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader:`${AIR}${SURF}uniform sampler2D tA;uniform vec3 leaf;varying vec3 n,w,q;varying vec2 m;varying vec3 o;
          void main(){vec3 N=normalize(n),V=normalize(cam-w);float tx=texture2D(tNoise,o.xy*.21+o.z*.13).r*.6+texture2D(tNoise,o.zy*.63).g*.4;if(q.x>.5){float e=abs(dot(N,V));if(e*1.5+tx*.95<.60)discard;}
          vec4 a=texture2D(tA,vec2((w.x+3072.)/6144.,-w.z/24576.));float sh=mix(a.z,1.,smoothstep(8.,30.,0.));vec3 alb=q.x>.5?leaf*(.30+1.35*tx)*mix(vec3(.82,1.,.8),vec3(1.28,1.08,.62),m.x):vec3(.085,.06,.042);
          #ifdef SNOW
          if(q.x>.5)alb=mix(alb,vec3(.86,.92,1.),smoothstep(.45,.75,N.y*.6+tx*.5-q.z*.15));
          #endif
          N=normalize(N+(vec3(tx)-.5)*.9);float nl=dot(N,sun);float wr=max(nl*.72+.28,0.);float thru=q.x*pow(max(dot(-V,sun),0.),3.)*.55;vec3 c=alb*(sunC*sh*(wr+thru)+ambC*(.45+.55*N.y)*1.05+flashes(w,N))*mix(.42,1.,q.y);
          gl_FragColor=vec4(haze(c,w),1.);${'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'}}`});
      const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=1;this.group.add(me);this.kinds.push({k,g,a,b});}
  }
  cell(j){let c=this.cells.get(j);if(c)return c;const S=this.slab,st=quality.treeStep,out=this.kinds.map(()=>[]),x0=this.route((j+.5)*S);let s=(j*7919+13)%2147483646+1;const r=()=>(s=(s*16807)%2147483647)/2147483647,R=quality.trees*.92,T=this.t;
    for(let z=j*S;z<(j+1)*S;z+=st)for(let x=x0-R;x<x0+R;x+=st){const X=x+r()*st,Z=-(z+r()*st),p=r(),q=r(),u=r();if(T.sample(X,Z,0)<.18+p*.75)continue;const h=T.height(X,Z);if(h<1.2)continue;const k=q<.62?0:this.kinds.length-1;out[k].push(X,h-.5,Z,this.L.treeH*(.7+.75*u),u*40,p);}
    c=out;this.cells.set(j,c);return c;}
  update(cam,dt,ahead=1){this.bank.advance(dt);if(!this.kinds.length)return;const S=this.slab,v=-cam.position.z,a=Math.floor((v-260)/S),b=Math.floor((v+quality.trees)/S),key=a+':'+b+':'+ahead;
    if(key===this.key)return;const lo=ahead?a:Math.floor((v-quality.trees)/S);this.key=key;for(const k of this.cells.keys())if(k<lo-8||k>b+8)this.cells.delete(k);const n=this.kinds.map(()=>0);
    for(let j=b;j>=lo;j--){const c=this.cell(j);c.forEach((L,i)=>{const K=this.kinds[i],A=K.a.array,B=K.b.array;for(let t=0;t<L.length&&n[i]<this.cap;t+=6){const o=n[i]++;A[o*4]=L[t];A[o*4+1]=L[t+1];A[o*4+2]=L[t+2];A[o*4+3]=L[t+3];B[o*2]=L[t+4];B[o*2+1]=L[t+5];}});}
    this.kinds.forEach((K,i)=>{K.g.instanceCount=n[i];K.a.needsUpdate=K.b.needsUpdate=true;});this.count=n;}
  dispose(){for(const k of this.kinds)k.g.dispose();this.group.children.forEach(m=>m.material.dispose());}
}
