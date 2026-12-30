// What the ground is made of up close: detail textures, a map of what grows where, blades of grass, pebbles and tank tracks.
import * as THREE from 'three';
import {SWAY,softU} from './sway.js';
import {NOISE,clamp,seeded,noise2} from './core.js';
import {GFX,LIGHT} from './gfx.js';
// ---- detail textures ----
// One tiling picture holds four height maps: matted turf (red), crumbly dirt with small stones (green), gravel (blue) and
// dried mud (alpha). They are painted with thousands of small strokes, so they look like something instead of noise.
function detail(N){const r=seeded(77),out=new Uint8Array(N*N*4),K=N/512;
  const layer=(ch,bg,f)=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=`rgb(${bg},${bg},${bg})`;g.fillRect(0,0,N,N);
    // Everything near an edge is painted on the far side too, so the picture tiles.
    const wrap=(x,y,R,d)=>{for(const a of x<R?[0,N]:x>N-R?[0,-N]:[0])for(const b of y<R?[0,N]:y>N-R?[0,-N]:[0]){g.save();g.translate(x+a,y+b);d();g.restore();}};f(g,wrap);
    const p=g.getImageData(0,0,N,N).data;let s=0;for(let i=0;i<N*N;i++)s+=p[i*4];const k=127/(s/N/N);for(let i=0;i<N*N;i++)out[i*4+ch]=Math.min(255,p[i*4]*k);};
  const stone=(g,R,v)=>{const q=g.createRadialGradient(-R*.25,-R*.3,R*.1,0,0,R);q.addColorStop(0,`rgba(${v},${v},${v},1)`);q.addColorStop(.7,`rgba(${v*.72|0},${v*.72|0},${v*.72|0},1)`);q.addColorStop(1,`rgba(${v*.3|0},${v*.3|0},${v*.3|0},0)`);g.fillStyle=q;g.beginPath();g.ellipse(0,0,R,R*(.7+r()*.3),r()*3,0,7);g.fill();};
  layer(0,38,(g,wrap)=>{g.lineCap='round';for(let i=0;i<5200;i++){const t=i/5200,v=30+t*150+r()*70|0,l=(16+r()*24)*K,a=r()*6.283,x=r()*N,y=r()*N,b=(r()-.5)*l*.7;wrap(x,y,l+4,()=>{g.rotate(a);g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=(1.1+r()*1.5)*K;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.5,b*.2,l,b);g.stroke();});}});
  const soil=(g,amp)=>{const im=g.getImageData(0,0,N,N),p=im.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0,a=.5,f=8;for(let o=0;o<4;o++){h+=a*noise2(x/N*f,y/N*f,40+o,f);a*=.55;f*=2;}const v=clamp(60+h*amp+(r()-.5)*26,0,255);p[(y*N+x)*4]=p[(y*N+x)*4+1]=p[(y*N+x)*4+2]=v;}g.putImageData(im,0,0);};
  layer(1,90,(g,wrap)=>{soil(g,120);for(let i=0;i<900;i++){const R=(1+Math.pow(r(),4)*9)*K,x=r()*N,y=r()*N;wrap(x,y,R+2,()=>stone(g,R,130+r()*110));}});
  layer(2,40,(g,wrap)=>{for(let i=0;i<4200;i++){const R=(3+Math.pow(r(),2)*9)*K,x=r()*N,y=r()*N;wrap(x,y,R+2,()=>stone(g,R,90+r()*165));}});
  layer(3,120,(g,wrap)=>{soil(g,90);g.lineCap='round';for(let i=0;i<150;i++){let x=r()*N,y=r()*N,a=r()*6.283;for(let k=0;k<7;k++){const l=(9+r()*12)*K,X=Math.cos(a)*l,Y=Math.sin(a)*l;wrap(x,y,l+6,()=>{g.strokeStyle='rgba(25,25,25,.8)';g.lineWidth=(1+r()*2)*K;g.beginPath();g.moveTo(0,0);g.lineTo(X,Y);g.stroke();});x=(x+X+N)%N;y=(y+Y+N)%N;a+=(r()-.5)*1.5;}}});
  const t=new THREE.DataTexture(out,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=N>256?8:4;t.needsUpdate=true;return t;}
let DET=null;export const detailTexture=low=>DET??=detail(low?256:512);
// ---- the map of the field ----
// Two pictures with one pixel per point of the height grid. H: height in 16 bits. M: how well grass grows (red), how far
// it has been pressed flat (green), how deep the ground is dug up (blue) and paving (alpha).
export class Field{
  constructor(nx,nz,x0,z0,dx,dz){Object.assign(this,{nx,nz});this.hb=new Uint8Array(nx*nz*4);this.mb=new Uint8Array(nx*nz*4);const T=(d,f)=>{const t=new THREE.DataTexture(d,nx,nz);t.minFilter=t.magFilter=f;t.needsUpdate=true;return t;};this.H=T(this.hb,THREE.NearestFilter);this.M=T(this.mb,THREE.LinearFilter);
    this.u={tH:{value:this.H},tM:{value:this.M},uG:{value:new THREE.Vector4(x0,z0,1/dx,1/dz)},uGN:{value:new THREE.Vector2(nx,nz)}};this.r=[[1e9,-1],[1e9,-1]];this.i=[[1e9,-1],[1e9,-1]];}
  height(q,h){const v=clamp((h+60)*327.67,0,65535)|0;this.hb[q*4]=v>>8;this.hb[q*4+1]=v&255;}
  touch(k,i0,i1,j0,j1){const r=this.r[k],i=this.i[k];r[0]=Math.min(r[0],j0);r[1]=Math.max(r[1],j1);i[0]=Math.min(i[0],i0);i[1]=Math.max(i[1],i1);}
  flush(){for(let k=0;k<2;k++){const[a,b]=this.r[k];if(b<0)continue;const t=k?this.M:this.H,i0=Math.max(0,this.i[k][0]),n=Math.min(this.nx-1,this.i[k][1])-i0+1;t.clearUpdateRanges?.();if(b-a<60)for(let j=Math.max(0,a);j<=Math.min(this.nz-1,b);j++)t.addUpdateRange((j*this.nx+i0)*4,n*4);t.needsUpdate=true;this.r[k]=[1e9,-1];this.i[k]=[1e9,-1];}}
}
// Reads both pictures in a vertex shader. P: where on the ground.
const READ=`uniform highp sampler2D tH,tM,uN;uniform vec4 uG;uniform vec2 uGN;uniform vec2 uC,uE;uniform float uS,uT,uW;
float hAt(ivec2 i){vec2 a=texelFetch(tH,clamp(i,ivec2(0),ivec2(uGN)-1),0).rg*255.;return (a.x*256.+a.y)/327.67-60.;}
float ground(vec2 P){vec2 g=(P-uG.xy)*uG.zw,f=fract(g);ivec2 i=ivec2(floor(g));float a=hAt(i),b=hAt(i+ivec2(1,0)),c=hAt(i+ivec2(0,1)),d=hAt(i+1);return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}
vec4 grow(vec2 P){return texture2D(tM,((P-uG.xy)*uG.zw+.5)/uGN);}
`;
const scatter=(geo,n,S,seed)=>{const g=new THREE.InstancedBufferGeometry();for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);g.setIndex(geo.index);const a=new Float32Array(n*4),r=seeded(seed),c=Math.ceil(Math.sqrt(n));for(let i=0;i<n;i++){const k=(i*7919)%n;a.set([((k%c)+r())/c*S,((k/c|0)+r())/c*S,r(),r()],i*4);}g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;return g;};
// ---- grass ----
// Real blades around the camera. The graphics card places them: each clump keeps to its own spot on the ground and is
// picked up from behind and set down ahead as you move, so nothing has to be sent over while you drive.
export class Blades{
  constructor(scene,field,low){this.low=low;const S=this.S=low?30:GFX.still?62:46,n=this.n=low?3000:GFX.still?13000:9000,r=seeded(5),P=[],B=[],ix=[];
    for(let k=0;k<5;k++){const a=k*2.4+r(),d=.05+r()*.2,x=Math.cos(a)*d,z=Math.sin(a)*d,h=.62+r()*.38,o=a+(r()-.5)*1.6,b=P.length/3;for(const[s,y]of[[-1,0],[1,0],[-.72,.45],[.72,.45],[0,1]]){P.push(x,y*h,z);B.push(s,y,o,.4+r()*.02+k*.12);}ix.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_,i)=>i%3===1?1:0),3));g.setAttribute('aB',new THREE.Float32BufferAttribute(B,4));g.setIndex(ix);
    const u=this.u={...field.u,uN:{value:NOISE},uC:{value:new THREE.Vector2()},uE:{value:new THREE.Vector2()},uS:{value:S},uT:{value:0},uW:{value:0},uHt:{value:.6},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uFrost:{value:0},uSunD:{value:new THREE.Vector3(0,1,0)}};
    const m=this.mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,softU,LIGHT);
      s.vertexShader=SWAY+'attribute vec4 aI,aB;varying vec3 vK;varying float vY;uniform float uHt;'+READ+s.vertexShader.replace('#include <beginnormal_vertex>',`
        vec2 P=aI.xy+floor((uC-aI.xy)/uS+.5)*uS;vec4 gm=grow(P);float far=length(P-uE)/(uS*.92);vec2 dc=abs(P-uC)/(uS*.5);
        float nn=texture2D(uN,P*.035).r,n2=texture2D(uN,P*.21+.4).g;
        float on=step(aI.z*.9+.08,gm.r)*step(aI.w*.75+.2,1.25-far)*step(max(dc.x,dc.y),.985);
        // Every clump gives out at its own distance, so the grass thins away and no edge moves over the ground
        float cut=mix(.5,1.,fract(aI.z*37.+aI.w*11.));float hh=on*uHt*(.42+.75*nn+.35*n2)*(.75+.5*aB.w)*(.6+.4*gm.r)*(1.-${GFX.still?'smoothstep(cut-.38,cut,max(dc.x,dc.y))':'smoothstep(.75,1.,max(dc.x,dc.y))'});
        float ang=aI.w*40.+aB.z,ca=cos(ang),sa=sin(ang),y=aB.y,fl=gm.g*(.75+.25*aI.z);
        float gust=texture2D(uN,P*.011-vec2(uT*.035*sign(uW+.01),uT*.008)).r;
        float bend=(.22+.3*aB.w)*y*y;vec2 lean=vec2(ca,sa)*bend+vec2(1.,.25)*y*y*(uW*.1+(gust-.45)*(.5+abs(uW)*.4)+sin(uT*3.1+P.x*1.7+P.y+aB.w*9.)*.05);
        if(uLeaf>.5&&uLeaf<1.5)lean+=puffAt(P).xz*y*y*.55; // a blast lays the grass over and it springs back
        lean+=vec2(cos(aI.z*30.),sin(aI.z*30.))*fl*y*1.1;
        float wd=.02*(1.+uHt*.6)*(1.+far*2.2);vec2 si=vec2(-sa,ca)*aB.x*wd*(1.-y*.2);
        float c0=cos(aI.w*6.283),s0=sin(aI.w*6.283);vec2 ro=mat2(c0,s0,-s0,c0)*position.xz*(1.+.5*uHt);
        vec2 W=P+ro+si*step(.01,hh)+lean*hh;vec3 bp=vec3(W.x,ground(P+ro)-.03+position.y*hh*(1.-fl*.86),W.y);
        vY=y;vK=vec3(nn*.6+aB.w*.4,n2,aI.z);if(hh<.02)bp=vec3(P.x,-200.,P.y);
        vec3 objectNormal=normalize(vec3(ca*.35,1.,sa*.35));`).replace('#include <begin_vertex>','vec3 transformed=bp;');
      s.fragmentShader='varying vec3 vK;varying float vY;uniform vec3 uC1,uC2;uniform float uFrost;uniform vec3 uSunD,uAm;\n'+s.fragmentShader.replace('#include <color_fragment>',`{vec3 c=mix(uC1,uC2,clamp(vK.x*1.1-.1+(vK.z-.5)*.35,0.,1.));c=mix(c,c*vec3(1.12,1.,.72),smoothstep(.55,.8,vK.y)*.6);diffuseColor.rgb=c*mix(.55,1.5,vY*vY*.55+vY*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.9),uFrost*smoothstep(.35,.95,vY));}`)
        .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
        // Light coming through the blades when you look towards the sun
        .replace('#include <emissivemap_fragment>',`{float b=pow(max(0.,dot(normalize(vViewPosition),-uSunD)),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.,.5)*b*vY*.9;${GFX.ambient?'totalEmissiveRadiance+=diffuseColor.rgb*uAm*(.35+.75*vY);':''}}`);};
    const M=this.mesh=new THREE.Mesh(scatter(g,n,S,21),m);M.frustumCulled=false;M.receiveShadow=true;scene.add(M);}
  set(m){const F=m.flora,u=this.u;this.on=!!F.grass;this.mesh.visible=this.on;if(!this.on)return;u.uC1.value.set(F.g1).multiplyScalar(F.b1||.82);u.uC2.value.set(F.g2).multiplyScalar(F.b2||.95);u.uHt.value=F.bh||.62*(F.gs||1);u.uFrost.value=m.snow?.55:0;this.full=Math.round(this.n*Math.min(1,F.bd||(F.grass>4000?1:.55)));const e=m.sky.elev*Math.PI/180,a=m.sky.az*Math.PI/180;this.sun=new THREE.Vector3(Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a));}
}
// ---- pebbles and clods ----
export class Pebbles{
  constructor(scene,field,low){const S=low?24:36,n=low?420:1700,g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+noise2(x*2+7,y*2+z*1.7+7,3)*.6;p.setXYZ(i,x*k,y*k*.62,z*k);}g.computeVertexNormals();g.deleteAttribute('uv');
    const u=this.u={...field.u,uN:{value:NOISE},uC:{value:new THREE.Vector2()},uE:{value:new THREE.Vector2()},uS:{value:S},uT:{value:0},uW:{value:0},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},uK:{value:1}};
    const m=new THREE.MeshStandardMaterial({roughness:.95,metalness:0});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute vec4 aI;varying vec3 vK;uniform float uK;'+READ+s.vertexShader.replace('#include <beginnormal_vertex>',`
        vec2 P=aI.xy+floor((uC-aI.xy)/uS+.5)*uS;vec4 gm=grow(P);vec2 dc=abs(P-uC)/(uS*.5);float nn=texture2D(uN,P*.06).r,ed=1.-smoothstep(.7,1.,max(dc.x,dc.y));
        float clod=smoothstep(.04,.3,gm.b),want=max((1.-smoothstep(.1,.5,gm.r))*(.15+.75*smoothstep(.4,.7,nn))*uK,clod)*(1.-gm.a*.9);
        float sz=step(aI.z,want)*ed*(.025+.12*pow(aI.w,5.)+clod*.09*aI.w);float an=aI.w*50.;mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an));vec3 q=position*sz;q.xz=R*q.xz;q.xz*=1.+aI.z*.4;
        vK=vec3(clod*step(.35,fract(aI.w*13.)),fract(aI.z*17.),0.);vec3 bp=vec3(P.x+q.x,ground(P)+q.y+sz*.15,P.y+q.z);if(sz<.01)bp.y=-200.;vec3 objectNormal=normal;objectNormal.xz=R*objectNormal.xz;`).replace('#include <begin_vertex>','vec3 transformed=bp;');
      s.fragmentShader='varying vec3 vK;uniform vec3 uC1,uC2,uC3;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=mix(mix(uC1,uC2,vK.y),uC3*(.6+.5*vK.y),vK.x);');};
    const M=this.mesh=new THREE.Mesh(scatter(g,n,S,33),m);this.n=n;M.frustumCulled=false;M.receiveShadow=true;scene.add(M);}
  // Stones are too small to be worth a shadow of their own.
  set(m){const u=this.u,g=m.ground;u.uC1.value.set(g.uR1).lerp(new THREE.Color(g.uD1),.3);u.uC2.value.set(g.uR2).multiplyScalar(.92);u.uC3.value.set(g.uD1);u.uK.value=m.snow?.25:1;}
}
// ---- track marks ----
// Ribbons pressed into the ground behind every vehicle, with the bars of the track links in them. The oldest fade first.
export class Tracks{
  constructor(scene,ter,low){this.ter=ter;const N=this.N=low?700:2200;this.i=0;this.heads=[];this.p=new Float32Array(N*12);this.a=new Float32Array(N*12);const g=this.g=new THREE.BufferGeometry(),ix=new Uint32Array(N*6);for(let i=0;i<N;i++)ix.set([i*4,i*4+2,i*4+1,i*4+1,i*4+2,i*4+3],i*6);
    g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('aT',new THREE.BufferAttribute(this.a,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N*12).map((_,i)=>i%3===1?1:0),3));g.setIndex(new THREE.BufferAttribute(ix,1));
    this.u={uNow:{value:0},uN2:{value:N},uD:{value:new THREE.Color()},uN:{value:NOISE}};const m=new THREE.MeshStandardMaterial({roughness:.93,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);s.vertexShader='attribute vec3 aT;varying vec3 vT;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;vP=position;');
      s.fragmentShader='varying vec3 vT;varying vec3 vP;uniform float uNow,uN2;uniform vec3 uD;uniform sampler2D uN;\n'+s.fragmentShader.replace('#include <color_fragment>',`{float v=vT.y/.17,w=clamp(fwidth(v),0.,1.),x=abs(vT.x);float bar=smoothstep(.18,.3,abs(fract(v)-.5))*(1.-w)+.55*w;float n=texture2D(uN,vP.xz*.35).g;float e=smoothstep(1.,.82,x+(n-.5)*.35);float gd=smoothstep(.14,.05,abs(x-.12));
        float age=clamp((uNow-vT.z)/uN2,0.,1.);diffuseColor.rgb=uD*(.45+.55*bar+.3*gd+.3*n);diffuseColor.a=e*(.38+.42*(1.-bar))*(1.-smoothstep(.55,1.,age))*(.55+.7*n);}`);};
    const M=this.mesh=new THREE.Mesh(g,m);M.frustumCulled=false;M.receiveShadow=true;M.renderOrder=1;scene.add(M);}
  clear(m){this.i=0;this.heads=[];this.p.fill(0);this.a.fill(-1e9);this.u.uD.value.set(m.ground.uD1).multiplyScalar(m.snow?1.1:.95);for(const k of['position','aT'])this.g.attributes[k].needsUpdate=true;this.lo=1e9;this.hi=-1;}
  add(x,z){const T=performance.now();let h=null,b=1.7;for(const q of this.heads){const d=Math.hypot(q.x-x,q.z-z);if(d<b){b=d;h=q;}}if(!h){this.heads=this.heads.filter(q=>T-q.t<6000);if(this.heads.length<60)this.heads.push({x,z,t:T,v:0,e:null});return;}h.t=T;if(b<.62)return;
    const dx=(x-h.x)/b,dz=(z-h.z)/b,W=.29,L=[x-dz*W,z+dx*W],R=[x+dz*W,z-dx*W],e=h.e||[h.x-dz*W,h.z+dx*W,h.x+dz*W,h.z-dx*W],i=this.i%this.N,y=(X,Z)=>this.ter.at(X,Z)+.045;
    this.p.set([e[0],y(e[0],e[1]),e[1],e[2],y(e[2],e[3]),e[3],L[0],y(...L),L[1],R[0],y(...R),R[1]],i*12);const v=h.v,k=this.i;this.a.set([-1,v,k,1,v,k,-1,v+b,k,1,v+b,k],i*12);this.i++;h.v=(v+b)%170;h.e=[L[0],L[1],R[0],R[1]];h.x=x;h.z=z;this.lo=Math.min(this.lo,i);this.hi=Math.max(this.hi,i);}
  // Marks inside a fresh crater are gone.
  wipe(x,z,R){for(let i=0;i<this.N;i++){const q=i*12;if(this.a[q+2]<0)continue;if(Math.hypot(this.p[q]-x,this.p[q+2]-z)<R){for(let c=0;c<4;c++)this.a[q+c*3+2]=-1e9;this.lo=Math.min(this.lo,i);this.hi=Math.max(this.hi,i);}}}
  flush(){this.u.uNow.value=this.i;if(this.hi<0)return;for(const k of['position','aT']){const a=this.g.attributes[k];a.addUpdateRange(this.lo*12,(this.hi-this.lo+1)*12);a.needsUpdate=true;}this.lo=1e9;this.hi=-1;}
}
