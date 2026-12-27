// Deformable ground: a height grid that every blast carves for real.
import * as THREE from 'three';
import {NOISE,BUMP,clamp,smooth,lerp,seeded,noise2,ridge} from './core.js';
const LOW=matchMedia('(pointer:coarse)').matches,X0=-210,X1=310,DX=LOW?1.22:1.04,NX=Math.round((X1-X0)/DX)+1,SPAN=160,XM=(X0+X1)/2,HW=(X1-X0)/2+4,PW=540,PD=330;
const ZS=[];for(let z=-SPAN;z<=SPAN+.01;z+=LOW?1.32:1.16)ZS.push(z);
const NZ=ZS.length,Z0=ZS[0],Z1=ZS[NZ-1],ZT=new Int16Array(Math.ceil((Z1-Z0)*5)+2);
{let j=0;for(let i=0;i<ZT.length;i++){while(j<NZ-2&&ZS[j+1]<=Z0+i/5)j++;ZT[i]=j;}}
export class Terrain{
  constructor(scene){
    this.scene=scene;this.h=new Float32Array(NX*NZ);this.h0=new Float32Array(NX*NZ);this.dirty=false;
    this.pile=new Float32Array(PW*PD);
    const g=this.geo=new THREE.BufferGeometry(),n=NX*NZ;
    this.pos=new Float32Array(n*3);this.nor=new Float32Array(n*3);this.dug=new Float32Array(n*3);this.r0=1e9;this.r1=-1;
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(this.nor,3));g.setAttribute('aDug',new THREE.BufferAttribute(this.dug,3));
    
    const col=()=>({value:new THREE.Color()});
    this.u={uN:{value:NOISE},uG1:col(),uG2:col(),uD1:col(),uD2:col(),uR1:col(),uR2:col(),uSnow:{value:1e4},uStr:{value:0},uSl:{value:new THREE.Vector2(.18,.4)},uPatch:{value:.62},uWet:{value:0},uGlow:{value:0}};
    this.mat=new THREE.MeshStandardMaterial({roughness:1,metalness:0});
    this.mat.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader='attribute vec3 aDug;varying vec3 vDug;varying vec3 vWp,vWn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDug=aDug;vWp=position;vWn=normal;');
      s.fragmentShader=`varying vec3 vDug;varying vec3 vWp,vWn;uniform sampler2D uN;uniform vec3 uG1,uG2,uD1,uD2,uR1,uR2;uniform float uSnow,uStr,uPatch,uWet,uGlow;uniform vec2 uSl;vec3 gB3;float gRough;${BUMP}\n`+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 gn=normalize(vWn);vec2 p=vWp.xz;
        vec4 a=texture2D(uN,p*.011),b=texture2D(uN,p*.067+.3),c=texture2D(uN,p*.31),e=texture2D(uN,p*1.3);
        float ax=abs(gn.x)/(abs(gn.x)+abs(gn.z)+.001);
        vec4 s1=mix(texture2D(uN,vWp.xy*vec2(.05,.08)),texture2D(uN,vWp.zy*vec2(.05,.08)),smoothstep(.35,.65,ax));
        vec4 s2=mix(texture2D(uN,vWp.xy*vec2(.21,.3)),texture2D(uN,vWp.zy*vec2(.21,.3)),smoothstep(.35,.65,ax));
        float steep=1.-gn.y;
        vec3 g=mix(uG1,uG2,smoothstep(.3,.7,a.r*.55+b.r*.45))*(.62+.5*c.g+.3*e.a);
        vec3 d=mix(uD1,uD2,b.g*.6+c.r*.4)*(.55+.55*c.b+.35*e.a);
        float bands=.5+.5*sin(vWp.y*1.15+s1.r*1.8+sin(vWp.y*.37)*2.);
        vec3 r=mix(uR1,uR2,mix(s1.r*.6+s2.g*.4,bands,uStr))*(.45+.55*s2.b+.45*s1.g);
        float rk=smoothstep(uSl.x,uSl.y,steep+(b.r-.5)*.22+(s2.r-.5)*.1);
        vec3 col=mix(g,d,smoothstep(uPatch,uPatch+.12,a.g*.5+b.r*.5+(c.b-.5)*.12));
        col=mix(col,r,rk);
        float sn=smoothstep(uSnow,uSnow+16.,vWp.y+(b.r-.5)*26.)*smoothstep(.62,.35,steep+(s2.r-.5)*.3);col=mix(col,vec3(.8,.86,.93)*(.8+.25*c.g),sn);
        // Paved streets: small setts, worn and patched with dirt
        float pv=smoothstep(.35,.62,vDug.z+(b.b-.5)*.35)*smoothstep(.5,.25,vDug.x);if(pv>.01){vec2 sp=p*1.7;sp.x+=.5*mod(floor(sp.y),2.);vec2 sf=abs(fract(sp)-.5),si=floor(sp);float sh=fract(sin(dot(si,vec2(12.98,78.2)))*437.5),fw=clamp(length(fwidth(sp)),0.,1.),jt=smoothstep(.36+fw*.4,.48+fw*.4,max(sf.x,sf.y))*(1.-fw);vec3 st=vec3(.17,.165,.158)*(.72+.5*sh*(1.-fw*.7)+.35*b.g)*(1.-.5*jt);st=mix(st,d*.75,smoothstep(.55,.8,a.b*.5+c.g*.5)*.6);col=mix(col,st,pv);}
        float dk=smoothstep(.06,.45,vDug.x+(c.r-.5)*.25);vec3 deep=mix(d*.72,r*.8,smoothstep(1.6,4.5,vDug.x+(s2.r-.5)));
        col=mix(col,deep,dk);float sc=clamp(vDug.y*(.7+.6*b.g),0.,1.);col=mix(col,vec3(.018,.015,.013)*(.6+c.b),sc*.88);
        diffuseColor.rgb=col;gRough=mix(.97,.42,uWet*smoothstep(.35,.75,1.-b.r+.15-steep));
        diffuseColor.rgb*=1.-uWet*.35;
        {vec2 dx=dFdx(p),dy=dFdy(p);bool sd=ax>.5;vec2 rq=sd?vWp.zy:vWp.xy,rx=sd?dFdx(vWp.zy):dFdx(vWp.xy),ry=sd?dFdy(vWp.zy):dFdy(vWp.xy);float rr=max(rk,dk*.45);
          vec3 gh=vec3(dot(c,vec4(0.,.5,.35,.12)),dot(texture2D(uN,(p+dx)*.31),vec4(0.,.5,.35,.12)),dot(texture2D(uN,(p+dy)*.31),vec4(0.,.5,.35,.12)));
          vec2 k2=vec2(.13,.19);vec3 rh=vec3(dot(texture2D(uN,rq*k2),vec4(.5,.14,.6,0.)),dot(texture2D(uN,(rq+rx)*k2),vec4(.5,.14,.6,0.)),dot(texture2D(uN,(rq+ry)*k2),vec4(.5,.14,.6,0.)));
          gB3=mix(gh*.17,rh*.42,rr);}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
      .replace('#include <normal_fragment_maps>','normal=bump3(-vViewPosition,normal,gB3,1.);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=uGlow*vec3(1.,.16,.02)*smoothstep(.72,.95,b.b*.6+c.b*.4)*smoothstep(.12,.0,steep)*1.6;');};
    // The field is drawn in tiles that share one set of points, so tiles out of view cost nothing.
    this.tiles=[];const S=44;for(let J=0;J<NZ-1;J+=S)for(let I=0;I<NX-1;I+=S){const jb=Math.min(NZ-1,J+S),ib=Math.min(NX-1,I+S),idx=new Uint32Array((jb-J)*(ib-I)*6);let k=0;for(let j=J;j<jb;j++)for(let i=I;i<ib;i++){const a=j*NX+i,b=a+1,c=a+NX,d=c+1;idx.set([a,c,b,b,c,d],k);k+=6;}
      const t=new THREE.BufferGeometry();for(const q of['position','normal','aDug'])t.setAttribute(q,g.attributes[q]);t.setIndex(new THREE.BufferAttribute(idx,1));const x=X0+(I+ib)/2*DX,z=(ZS[J]+ZS[jb])/2;t.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,0,z),Math.hypot((ib-I)*DX,ZS[jb]-ZS[J])/2+26);
      const m=new THREE.Mesh(t,this.mat);m.receiveShadow=m.castShadow=true;scene.add(m);this.tiles.push({m,I,J,ib,jb});}
    this.far=null;
  }
  build(m,flat){
    this.map=m;const t=m.ground,H=m.height;
    // The side view looks in from +z, so the land in front of the road falls away there.
    const f0=flat?(x,z)=>{const h=H(x,z);return z>10?lerp(h,Math.min(h,H(x,4)-7),smooth(10,44,z)):h;}:H;
    // Beyond the battlefield the land climbs into hills, so every direction has a horizon.
    const f=(x,z)=>{const e=Math.max(smooth(330,620,x),smooth(-230,-520,x),smooth(170,480,Math.abs(z)));return f0(x,z)+(e>0&&m.hills?e*m.hills*(.2+ridge(x*.007+3,z*.007,4,m.seed)*1.15):0);};for(const k in t){const u=this.u[k];if(u.value.isColor)u.value.set(t[k]);else if(u.value.isVector2)u.value.set(...t[k]);else u.value=t[k];}
    for(const[k,v]of Object.entries({uSnow:1e4,uStr:0,uPatch:.62,uWet:0,uGlow:0}))if(!(k in t))this.u[k].value=v;if(!t.uSl)this.u.uSl.value.set(.18,.4);
    this.pile.fill(0);this.dug.fill(0);
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)this.h[j*NX+i]=f(X0+i*DX,ZS[j]);
    if(this.far){this.scene.remove(this.far);this.far.geometry.dispose();}
    const W=190,D=46,p=[],ix=[];for(let j=0;j<=D;j++){const z=Z0+1-Math.pow(j/D,1.7)*800;for(let i=0;i<=W;i++){const x=XM+(i/W-.5)*2*(HW+(Z0+1-z)/1.3);p.push(x,f(x,z)-(j===0?1.5:0),z);if(j<D&&i<W){const a=j*(W+1)+i;ix.push(a,a+1,a+W+1,a+1,a+W+2,a+W+1);}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aDug',new THREE.Float32BufferAttribute(new Float32Array(p.length),3));g.setIndex(ix);g.computeVertexNormals();
    this.far=new THREE.Mesh(g,this.mat);this.far.frustumCulled=false;this.scene.add(this.far);
    // Ground in front of the field, seen when the camera pulls back on a tall screen.
    if(this.apron){this.scene.remove(this.apron);this.apron.geometry.dispose();}
    const ap=[],ai=[],AW=120,AD=30;for(let j=0;j<=AD;j++)for(let i=0;i<=AW;i++){const z=Z1-1+Math.pow(j/AD,1.7)*620,x=XM+(i/AW-.5)*2*(HW+(z-Z1+1)/1.3);ap.push(x,f(x,z)-(j?0:.25),z);if(j<AD&&i<AW){const a=j*(AW+1)+i;ai.push(a,a+AW+1,a+1,a+1,a+AW+1,a+AW+2);}}
    const ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.Float32BufferAttribute(ap,3));ag.setAttribute('aDug',new THREE.Float32BufferAttribute(new Float32Array(ap.length),3));ag.setIndex(ai);ag.computeVertexNormals();this.apron=new THREE.Mesh(ag,this.mat);this.apron.receiveShadow=true;this.apron.frustumCulled=false;this.scene.add(this.apron);
    // Land past both ends of the field.
    for(const s of this.skirts||[]){this.scene.remove(s);s.geometry.dispose();}
    this.skirts=[-1,1].map(s=>{const p=[],ix=[],A=34,B=70;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const k=Math.pow(i/A,1.8)*640,x=s>0?X1-1+k:X0+1-k,z=(j/B-.5)*2*(SPAN+k*1.3);p.push(x,f(x,z)-(i?0:.25),z);if(i<A&&j<B){const a=i*(B+1)+j,b=a+B+1;s>0?ix.push(a,a+1,b,a+1,b+1,b):ix.push(a,b,a+1,a+1,b,b+1);}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aDug',new THREE.Float32BufferAttribute(new Float32Array(p.length),3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,this.mat);m.receiveShadow=true;m.frustumCulled=false;this.scene.add(m);return m;});
  }
  // Level a pad so a building stands on it.
  pad(x0,x1,z0,z1,y,soft=4){const i0=Math.max(0,Math.floor((x0-soft-X0)/DX)),i1=Math.min(NX-1,Math.ceil((x1+soft-X0)/DX)),j0=this.row(z0-soft),j1=Math.min(NZ-1,this.row(z1+soft)+1);for(let j=j0;j<=j1;j++){const z=ZS[j];for(let i=i0;i<=i1;i++){const x=X0+i*DX;
    const d=Math.max(x0-x,x-x1,z0-z,z-z1,0),k=1-smooth(0,soft,d),q=j*NX+i;this.h[q]=lerp(this.h[q],y,k);}}}
  // Worn earth along a line of points: roads, tracks, ditches seen from the air.
  road(pts,w,k=.32,pave=0){for(let n=1;n<pts.length;n++){const[ax,az]=pts[n-1],[bx,bz]=pts[n],l2=(bx-ax)**2+(bz-az)**2;const i0=Math.max(0,Math.floor((Math.min(ax,bx)-w-2-X0)/DX)),i1=Math.min(NX-1,Math.ceil((Math.max(ax,bx)+w+2-X0)/DX)),j0=this.row(Math.min(az,bz)-w-2),j1=this.row(Math.max(az,bz)+w+3);if(l2<.01)continue;for(let j=j0;j<=j1;j++){const z=ZS[j];for(let i=i0;i<=i1;i++){const x=X0+i*DX,u=clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/l2),d=Math.hypot(x-ax-u*(bx-ax),z-az-u*(bz-az))+(noise2(x*.3,z*.3,3)-.5)*1.6;if(d<w){const q=(j*NX+i)*3,s=smooth(w,w*.55,d);if(pave)this.dug[q+2]=Math.max(this.dug[q+2],s*pave);else this.dug[q]=Math.max(this.dug[q],k*s);}}}}}
  row(z){return z<=Z0?0:z>=Z1?NZ-1:ZT[((z-Z0)*5)|0];}
  // Is there a street or track here?
  onRoad(x,z){const q=(this.row(z)*NX+clamp(Math.round((x-X0)/DX),0,NX-1))*3;return this.dug[q]>.12||this.dug[q+2]>.2;}
  finish(){this.h0.set(this.h);this.refresh(0,NX-1,0,NZ-1);this.flush();}
  refresh(i0,i1,j0,j1){const h=this.h,p=this.pos,n=this.nor;i0=Math.max(0,i0);j0=Math.max(0,j0);i1=Math.min(NX-1,i1);j1=Math.min(NZ-1,j1);
    for(let j=j0;j<=j1;j++){const ja=Math.max(0,j-1),jb=Math.min(NZ-1,j+1),dz=ZS[jb]-ZS[ja];for(let i=i0;i<=i1;i++){const q=j*NX+i,a=Math.max(0,i-1),b=Math.min(NX-1,i+1);
      const sx=(h[j*NX+b]-h[j*NX+a])/((b-a)*DX),sz=(h[jb*NX+i]-h[ja*NX+i])/dz,l=1/Math.hypot(sx,1,sz);p[q*3]=X0+i*DX;p[q*3+1]=h[q];p[q*3+2]=ZS[j];n[q*3]=-sx*l;n[q*3+1]=l;n[q*3+2]=-sz*l;}}
    this.mark(j0,j1);}
  mark(a,b){this.dirty=true;this.r0=Math.min(this.r0,a);this.r1=Math.max(this.r1,b);}
  // Only the rows that changed go to the graphics card.
  flush(){if(!this.dirty)return;this.dirty=false;const a=this.geo.attributes,o=Math.max(0,this.r0)*NX*3,n=(Math.min(NZ-1,this.r1)+1)*NX*3-o;if(n>0)for(const k of['position','normal','aDug']){a[k].addUpdateRange(o,n);a[k].needsUpdate=true;}this.r0=1e9;this.r1=-1;}
  at(x,z=0){const fx=clamp((x-X0)/DX,0,NX-1.001),i=fx|0,u=fx-i,zz=clamp(z,Z0,Z1-.01),j=ZT[((zz-Z0)*5)|0],jj=zz>=ZS[j+1]&&j<NZ-2?j+1:j,v=clamp((zz-ZS[jj])/(ZS[jj+1]-ZS[jj])),h=this.h,q=jj*NX+i;
    return lerp(lerp(h[q],h[q+1],u),lerp(h[q+NX],h[q+NX+1],u),v);}
  start(x,z=0){const i=clamp(Math.round((x-X0)/DX),0,NX-1);let j=0;while(j<NZ-1&&ZS[j]<z)j++;return this.h0[j*NX+i];}
  pileIdx(x,z){return clamp((z+165)|0,0,PD-1)*PW+clamp((x+215)|0,0,PW-1);}
  // How deep shells may dig here. The ground at both ends of a bridge stays firm, so a tank can always drive onto it.
  dig(x,z){if(!this.map.span)return 1e9;const d=Math.max(100-x,x-162,Math.abs(z)-5,0);return x>116&&x<146?1e9:.3+d*.5;}
  crater(x,y,z,R,depth,scorch=1){
    const L=R*2.1,floor=(this.map.bedrock??-30);const i0=Math.floor((x-L-X0)/DX),i1=Math.ceil((x+L-X0)/DX);let j0=0;while(j0<NZ-1&&ZS[j0]<z-L)j0++;let j1=NZ-1;while(j1>0&&ZS[j1]>z+L)j1--;
    for(let j=j0;j<=j1;j++)for(let i=Math.max(0,i0);i<=Math.min(NX-1,i1);i++){
      const dx=X0+i*DX-x,dz=ZS[j]-z,wob=1+(noise2(dx*.55+x,dz*.55,7)-.5)*.42,d=Math.hypot(dx,dz)/(R*wob),q=j*NX+i;if(d>2.1)continue;
      if(d<1){const h=Math.min(this.h[q],y-depth*(1-d*d));const nh=Math.min(this.h[q],Math.max(floor,this.h0[q]-this.dig(X0+i*DX,ZS[j]),lerp(this.h[q],h,.94)));this.dug[q*3]=Math.max(this.dug[q*3],Math.min(6,this.h0[q]-nh));this.h[q]=nh;}
      else if(Math.abs(this.h[q]-y)<R){const k=smooth(1.75,1.02,d);this.h[q]+=k*depth*.13;this.dug[q*3]=Math.max(this.dug[q*3],k*.4*wob);}
      this.dug[q*3+1]=Math.min(1,this.dug[q*3+1]+scorch*smooth(2.1,.35,d)*.85);}
    this.refresh(i0-1,i1+1,j0-1,j1+1);
    for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++)if(a*a+b*b<R*R)this.pile[this.pileIdx(x+a,z+b)]*=.2;}
  raise(x,z,R,dh){const i0=Math.floor((x-R-X0)/DX),i1=Math.ceil((x+R-X0)/DX);let a=NZ,b=0;for(let j=0;j<NZ;j++){if(Math.abs(ZS[j]-z)>R)continue;a=Math.min(a,j);b=j;for(let i=Math.max(0,i0);i<=Math.min(NX-1,i1);i++){const wob=1+(noise2(i*.5,j*.5,9)-.5)*.35,d=Math.hypot(X0+i*DX-x,ZS[j]-z)/(R*wob);if(d<1){const q=j*NX+i;this.h[q]+=dh*Math.pow(1-d,1.15)*(d<.13?.7:1.15);this.dug[q*3]=Math.max(this.dug[q*3],2.4*(1-d*d));this.dug[q*3+1]=Math.min(.8,this.dug[q*3+1]+.03);}}}this.refresh(i0-1,i1+1,a-1,b+1);}
  scorch(x,z,R,k){const i0=Math.floor((x-R-X0)/DX),i1=Math.ceil((x+R-X0)/DX),ja=this.row(z-R),jb=Math.min(NZ-1,this.row(z+R)+1);this.mark(ja,jb);for(let j=ja;j<=jb;j++){if(Math.abs(ZS[j]-z)>R)continue;for(let i=Math.max(0,i0);i<=Math.min(NX-1,i1);i++){const d=Math.hypot(X0+i*DX-x,ZS[j]-z)/R;if(d<1){const q=(j*NX+i)*3+1;this.dug[q]=Math.min(.9,this.dug[q]+k*(1-d));}}}}
  // One track print on open ground.
  print(x,z){const i=clamp(Math.round((x-X0)/DX),0,NX-1);let j=ZT[clamp((z-Z0)*5|0,0,ZT.length-1)];if(j<NZ-1&&ZS[j+1]-z<z-ZS[j])j++;const q=(j*NX+i)*3;if(this.dug[q]>=.24||this.dug[q+2]>.3)return false;this.dug[q]=.25;this.mark(j,j);return true;}
}
// Grass, rocks and trees. All of it burns, falls or flies.
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
const grassTex=tex(128,128,(g)=>{const r=seeded(4);for(let i=0;i<46;i++){const x=20+r()*88,h=50+r()*74,b=(r()-.5)*50,w=2+r()*2.5,l=60+r()*50;g.fillStyle=`hsl(70,14%,${l}%)`;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x+b*.2,128-h*.6,x+b,128-h);g.quadraticCurveTo(x+b*.3+w,128-h*.5,x+w,128);g.fill();}});
const leafTex=tex(256,256,(g)=>{const r=seeded(9);for(let i=0;i<210;i++){const a=r()*7,d=Math.sqrt(r())*102,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d;g.save();g.translate(x,y);g.rotate(r()*7);g.fillStyle=`hsl(${74+r()*20},16%,${40+r()*48}%)`;g.beginPath();g.ellipse(0,0,13+r()*7,5+r()*4,0,0,7);g.fill();g.restore();}});
const needleTex=tex(256,256,(g)=>{const r=seeded(3);g.lineCap='round';for(let s=-1;s<=1;s++){const ex=128+s*88,ey=238-Math.abs(s)*50;for(let i=0;i<150;i++){const t=r(),x=lerp(128,ex,t),y=lerp(12,ey,t),a=(s*.7)+(r()-.5)*2.3;const l=16+r()*26;g.strokeStyle=`hsl(95,14%,${34+r()*50}%)`;g.lineWidth=2.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*l,y+Math.cos(a)*l);g.stroke();}}});
// One palm frond: a rib with long thin leaflets down both sides.
const palmTex=tex(128,256,(g)=>{const r=seeded(6);g.lineCap='round';for(let i=0;i<62;i++){const y=6+i*4,w=Math.sin(Math.min(1,(i+4)/40)*1.6)*56*(i>50?1-(i-50)/16:1);for(const s of[-1,1]){g.strokeStyle=`hsl(${76+r()*16},18%,${40+r()*42}%)`;g.lineWidth=3.4;g.beginPath();g.moveTo(64,y+10);g.quadraticCurveTo(64+s*w*.6,y+2,64+s*w,y-14+r()*8);g.stroke();}}g.strokeStyle='hsl(62,20%,70%)';g.lineWidth=5;g.beginPath();g.moveTo(64,8);g.lineTo(64,256);g.stroke();});
function cards(list){const p=[],n=[],u=[],ix=[];
  // A bough: starts at the trunk, reaches out and droops.
  const bough=c=>{const[a,y,l,dr]=c.ray,b=p.length/3,ca=Math.cos(a),sa=Math.sin(a),w=l*.52;for(const[s,o]of[[-1,1],[1,1],[1,0],[-1,0]]){const x=ca*l*o-sa*w*s,z=sa*l*o+ca*w*s,yy=y-l*dr*o-Math.abs(s)*.12*l;p.push(x,yy,z);const m=[ca*(.4+o),.9,sa*(.4+o)],q=Math.hypot(...m);n.push(m[0]/q,m[1]/q,m[2]/q);u.push((s+1)/2,1-o);}ix.push(b,b+1,b+2,b,b+2,b+3);};
  // A palm frond arches up from the crown and hangs at the tip.
  const frond=c=>{const[a,y,l,up,hang]=c.frond,ca=Math.cos(a),sa=Math.sin(a),K=4,b=p.length/3;for(let k=0;k<=K;k++){const t=k/K,o=l*Math.sin(t*1.45)/Math.sin(1.45)*(.55+.45*Math.cos(t*.5)),yy=y+up*Math.sin(t*2.2)-hang*t*t,w=l*.17;for(const s of[-1,1]){p.push(ca*o-sa*w*s,yy-.16*w,sa*o+ca*w*s);const m=[ca*t*.8,1,sa*t*.8],q=Math.hypot(...m);n.push(m[0]/q,m[1]/q,m[2]/q);u.push((s+1)/2,t*.98+.01);}}for(let k=0;k<K;k++){const i=b+k*2;ix.push(i,i+1,i+3,i,i+3,i+2);}};
  const v=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler();for(const c of list){if(c.frond){frond(c);continue;}if(c.ray){bough(c);continue;}q.setFromEuler(e.set(...c.r));const b=p.length/3;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*c.s*.5*(c.w||1),(y+(c.up?1:0))*c.s*.5,0).applyQuaternion(q);v.x+=c.p[0];v.y+=c.p[1];v.z+=c.p[2];p.push(v.x,v.y,v.z);const m=c.n?c.n:[v.x*.8,(v.y-(c.cy||0))*.8+.8,v.z*.8];const l=Math.hypot(...m)||1;n.push(m[0]/l,m[1]/l,m[2]/l);u.push((x+1)/2,(y+1)/2);}ix.push(b,b+1,b+2,b,b+2,b+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g;}
const swayU={uT:{value:0},uW:{value:0}};
const swayMat=(map,amp,o={})=>{const m=new THREE.MeshStandardMaterial({map,alphaTest:.42,side:THREE.DoubleSide,roughness:.9,...o});m.customProgramCacheKey=()=>'sway'+amp;m.onBeforeCompile=s=>{Object.assign(s.uniforms,swayU);s.vertexShader='uniform float uT,uW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n{vec3 ip=instanceMatrix[3].xyz;float k=position.y*${amp};transformed.x+=k*(sin(uT*1.9+ip.x*.35+ip.z*.2+position.x)*.35+sin(uT*3.7+ip.x)*.12+uW*.14);}`);
  // light both sides of a leaf the same way
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');};return m;};
const GX=230,GZ=190;
export class Flora{
  constructor(scene,ter){this.scene=scene;this.ter=ter;this.items=[];this.trees=[];this.stones=[];this.o=new THREE.Object3D();}
  clear(){for(const m of this.items){this.scene.remove(m);m.dispose();}this.items=[];this.trees=[];this.stones=[];this.grass=null;}
  inst(g,m,n,cast=true){const i=new THREE.InstancedMesh(g,m,Math.max(1,n));i.count=n;i.castShadow=cast;i.receiveShadow=true;i.frustumCulled=false;this.scene.add(i);this.items.push(i);return i;}
  build(m,blocked,low,wide){this.clear();const r=seeded(m.seed),o=this.o,c=new THREE.Color(),F=m.flora;
    const free=(x,z,p=0)=>!blocked.some(b=>x>b[0]-p&&x<b[1]+p&&z>b[2]-p&&z<b[3]+p)&&(!m.water||this.ter.at(x,z)>m.water.y+.4);
    if(F.grass){const list=[];for(let i=0;i<3;i++)list.push({p:[0,-.05,0],r:[0,i*Math.PI/3,0],s:1,w:1.3,up:1,n:[0,1,.25]});
      const n=(low?F.grass>>1:F.grass)*2.3|0,g=this.grass=this.inst(cards(list),swayMat(grassTex,"1.0"),n,false);this.gp=new Float32Array(n*2);const a=new THREE.Color(F.g1),b=new THREE.Color(F.g2);
      this.gb=new Float32Array(n*4);this.gx=new Uint8Array(n);this.gi=0;const cell=new Map();for(const q of blocked)for(let i=Math.floor(q[0]/16);i<=Math.floor(q[1]/16);i++)for(let j=Math.floor(q[2]/16);j<=Math.floor(q[3]/16);j++){const k=i*4096+j,l=cell.get(k);l?l.push(q):cell.set(k,[q]);}
      this.grows=(x,z)=>{if(noise2(x*.09+40,z*.09+40,5)<(F.bare??.38)||this.ter.onRoad(x,z)||m.water&&this.ter.start(x,z)<m.water.y+.4)return false;const l=cell.get(Math.floor(x/16)*4096+Math.floor(z/16));return!l||!l.some(b=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]);};
      for(let i=0;i<n;i++){this.gb.set([r()*GX,r()*GZ,(.45+r()*.7)*(F.gs||1),r()*7],i*4);this.gp[i*2]=1e9;g.setColorAt(i,c.copy(a).lerp(b,r()).multiplyScalar(.8+r()*.5));}const s0=m.start||[22,5];this.sow(s0[0]+30,s0[1],n);}
    if(F.rocks){const rg=[1,2].map(k=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const s=.62+noise2(v.x*1.6+k*9+5,v.y*1.6+v.z*1.3+5,k)*.75;p.setXYZ(i,v.x*s,v.y*s*.7,v.z*s);}g.computeVertexNormals();g.setAttribute('aDug',new THREE.Float32BufferAttribute(new Float32Array(p.count*3),3));return g;});
      const rm=new THREE.MeshStandardMaterial({color:F.rockC,roughness:.95});rm.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.vertexShader='varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position*instanceMatrix[0].x+instanceMatrix[3].xyz*.3;');s.fragmentShader='varying vec3 vQ;uniform sampler2D uN;float hb;'+BUMP+'\n'+s.fragmentShader.replace('#include <map_fragment>','{vec4 k=texture2D(uN,vQ.xy*.09+vQ.z*.05),l=texture2D(uN,vQ.xy*.27+vQ.z*.2);diffuseColor.rgb*=(.4+.6*k.b+.5*l.g);hb=k.b*.22+l.r*.12;}').replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,hb,1.);');};
      rg.forEach(g=>{const n=Math.min(420,F.rocks*2),im=this.inst(g,rm,n);for(let i=0;i<n;i++){let x,z,k=0;do{x=-190+r()*480;z=wide?-140+r()*280:r()<.4?4+r()*24:-60+r()*56;}while((!free(x,z,1)||Math.abs(z)<4||Math.abs(this.ter.at(x+1,z)-this.ter.at(x-1,z))+Math.abs(this.ter.at(x,z+1)-this.ter.at(x,z-1))>2.2)&&k++<20);const s=(.25+Math.pow(r(),3)*2.4)*(F.rs||1);o.position.set(x,this.ter.at(x,z)+s*.1,z);o.rotation.set(r()*.6,r()*7,r()*.6);o.scale.set(s,s*(.7+r()*.6),s);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.setScalar(.75+r()*.5));this.stones.push({im,i,x,z,s});}});}
    if(F.trees){const kind=F.tree,wood=F.woods||[],loose=F.trees*2.6|0,N=loose+wood.reduce((s,w)=>s+w[4],0),list=[];const tr=seeded(2);
      if(kind==='pine')for(let k=0;k<13;k++){const y=1.5+k*.62,R=2.05*(1-k/13.6),n=k>10?4:7;for(let i=0;i<n;i++){const a=i/n*6.283+k*1.3;list.push({ray:[a,y+.35,R*1.15+.3,.5],cy:y-1.2});}}
      else if(kind==='palm')for(let i=0;i<17;i++){const d=i%3;list.push({frond:[i*2.4+tr()*.3,6.8,2.7+tr()*.5,[1.3,.7,.15][d],[1.2,2,2.7][d]+tr()*.3],cy:5});}
      else if(kind==='leaf')for(let i=0;i<74;i++){const a=tr()*7,b=Math.acos(1-1.75*tr()),R=1.9*(.55+.45*Math.pow(tr(),.4));list.push({p:[Math.sin(b)*Math.cos(a)*R*1.1,4.5+Math.cos(b)*R,Math.sin(b)*Math.sin(a)*R*1.1],r:[tr()*3,tr()*6,tr()*3],s:1.7+tr()*.7,cy:4.1});}
      const parts=[];const limb=(x0,y0,z0,x1,y1,z1,a,b)=>{const d=new THREE.Vector3(x1-x0,y1-y0,z1-z0),l=d.length(),g=new THREE.CylinderGeometry(b,a,l,6,1).translate(0,l/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(x0,y0,z0);parts.push(g);};
      if(kind==='pine')limb(0,-.4,0,0,9.4,0,.24,.03);else if(kind==='palm'){limb(0,-.4,0,.35,2.4,.1,.22,.17);limb(.35,2.4,.1,.5,4.8,.1,.17,.14);limb(.5,4.8,.1,.2,6.8,0,.14,.13);}else{const H=kind==='dead'?3:3.4;limb(0,-.4,0,.15,H,0,.27,.17);for(let i=0;i<7;i++){const a=i*2.4,l=kind==='dead'?2.1:1.7,y=H-.9+i*.18;limb(.1,y,0,Math.cos(a)*l,y+1.2+i*.12,Math.sin(a)*l,.11,.03);if(kind==='dead')limb(Math.cos(a)*l*.6,y+.8,Math.sin(a)*l*.6,Math.cos(a+.8)*l*1.2,y+2.1,Math.sin(a+.8)*l*1.2,.05,.012);}}
      const merge=gs=>{const p=[],n=[],ix=[];for(const g of gs){const b=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(const i of g.index.array)ix.push(i+b);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);return g;};
      this.trunk=this.inst(merge(parts),new THREE.MeshStandardMaterial({color:F.bark||0x4a3a2c,roughness:1}),N);
      this.leaf=list.length?this.inst(cards(list),swayMat(kind==='palm'?palmTex:kind==='pine'?needleTex:leafTex,"0.05"),N):null;const a=new THREE.Color(F.t1||0),b=new THREE.Color(F.t2||0);
      for(let i=0;i<N;i++){let x,z,k=0;let W=null;if(i>=loose){let q=i-loose;for(const w of wood){if(q<w[4]){W=w;break;}q-=w[4];}}do{if(W){const[a,b,rx,rz,cnt,row]=W;if(row){const c=Math.ceil(Math.sqrt(cnt*rx/rz)),m=i%cnt;x=a-rx+(m%c+.5)*2*rx/c+(r()-.5)*1.4;z=b-rz+((m/c|0)+.5)*2*rz/Math.ceil(cnt/c)+(r()-.5)*1.4;}else{const t=r()*7,d=Math.sqrt(r());x=a+Math.cos(t)*d*rx;z=b+Math.sin(t)*d*rz;}}else{x=-200+r()*500;z=wide?(r()<.5?-1:1)*(6+Math.pow(r(),.9)*146):r()<.16?-3-r()*4:r()<.1?13+r()*6:-10-Math.pow(r(),.8)*66;}if(!wide&&z>3&&z<70)z=-z-6;}while((!free(x,z,2)||Math.hypot(x-(m.start?.[0]??22),z-(m.start?.[1]??5))<14||this.ter.onRoad(x,z)||m.clear?.(x,z))&&k++<14);const s=(.75+r()*.65)*(F.ts||1);const t={i,x,z,y:this.ter.at(x,z),s,ry:r()*7,fall:0,vf:0,dir:0,burn:0,dead:false,cr:.75+r()*.45};t.col=c.clone().copy(a).lerp(b,r()).multiplyScalar(t.cr);this.trees.push(t);this.place(t);}}
    for(const m of this.items){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}}
  // Move the tufts that have fallen behind to the ground ahead, a few hundred at a time.
  sow(x,z,n){const g=this.grass,o=this.o,N=this.gp.length/2;if(!g)return;let a=1e9,b=-1;for(let k=0;k<n;k++){const i=this.gi=(this.gi+1)%N,bx=this.gb[i*4],bz=this.gb[i*4+1],X=bx+Math.round((x-bx)/GX)*GX,Z=bz+Math.round((z-bz)/GZ)*GZ;if(Math.abs(this.gp[i*2]-X)<.01&&Math.abs(this.gp[i*2+1]-Z)<.01)continue;
      const s=this.gb[i*4+2];this.gx[i]=0;this.gp[i*2]=X;this.gp[i*2+1]=Z;if(this.grows(X,Z)){o.position.set(X,this.ter.at(X,Z),Z);o.rotation.set(0,this.gb[i*4+3],0);o.scale.set(s*1.2,s,s*1.2);}else o.scale.setScalar(0);o.updateMatrix();g.setMatrixAt(i,o.matrix);if(i<a)a=i;if(i>b)b=i;}
    if(b>=0){g.instanceMatrix.addUpdateRange(a*16,(b-a+1)*16);g.instanceMatrix.needsUpdate=true;}}
  place(t){const o=this.o;o.position.set(t.x,t.y,t.z);o.rotation.set(0,0,-t.fall*t.dir);o.rotateY(t.ry);o.scale.setScalar(t.s);o.updateMatrix();this.trunk.setMatrixAt(t.i,o.matrix);if(this.leaf){if(t.dead)o.scale.setScalar(0),o.updateMatrix();this.leaf.setMatrixAt(t.i,o.matrix);const b=t.burn;this.leaf.setColorAt(t.i,new THREE.Color(lerp(t.col.r,.02,b),lerp(t.col.g,.015,b),lerp(t.col.b,.01,b)));this.leaf.instanceColor.needsUpdate=true;this.leaf.instanceMatrix.needsUpdate=true;}this.trunk.instanceMatrix.needsUpdate=true;}
  // Rocks shatter under tracks and shells. Returns the size of the largest one hit.
  smash(x,z,R,min=0){let b=0;for(const t of this.stones)if(!t.gone&&t.s>min&&Math.hypot(t.x-x,t.z-z)<R+t.s*.5){t.gone=true;b=Math.max(b,t.s);this.o.scale.setScalar(0);this.o.updateMatrix();t.im.setMatrixAt(t.i,this.o.matrix);t.im.instanceMatrix.needsUpdate=true;}return b;}
  blast(x,y,z,R,fire){this.smash(x,z,R*.7);if(this.grass){const z0=new THREE.Matrix4().makeScale(0,0,0);let ch=false,ga=1e9,gz=-1;for(let i=0;i<this.gp.length/2;i++){if(this.gx[i])continue;const dx=this.gp[i*2]-x,dz=this.gp[i*2+1]-z;if(dx*dx+dz*dz<R*R*1.2){this.grass.setMatrixAt(i,z0);this.gx[i]=1;if(i<ga)ga=i;if(i>gz)gz=i;ch=true;}}if(ch){this.grass.instanceMatrix.addUpdateRange(ga*16,(gz-ga+1)*16);this.grass.instanceMatrix.needsUpdate=true;}}
    for(const t of this.trees){const d=Math.hypot(t.x-x,t.z-z);if(d<R*1.9&&Math.abs(t.y+3*t.s-y)<R+7&&!t.dir){t.dir=t.x>x?1:-1;t.vf=.5+1.6*(1-d/(R*1.9));if(d<R*1.1||fire)t.lit=rand2(4,9);}}}
  ram(x,r,z){for(const t of this.trees)if(!t.dir&&(z===undefined?Math.abs(t.z)<4&&Math.abs(t.x-x)<r:Math.hypot(t.x-x,t.z-z)<r)){t.dir=t.x>x?1:-1;t.vf=1.2;return true;}return false;}
  update(dt,time,wind,fx){swayU.uT.value=time;swayU.uW.value=wind;for(const t of this.trees){if(!t.dir&&!t.lit)continue;let ch=false;
      if(t.dir&&t.fall<1.5){t.vf+=dt*(.35+1.9*Math.sin(t.fall));t.fall=Math.min(1.5,t.fall+t.vf*dt);t.y=damp2(t.y,this.ter.at(t.x,t.z),4,dt);ch=true;if(t.fall>=1.5)for(let i=0;i<5;i++)fx.dust(t.x+t.dir*i*1.4,this.ter.at(t.x+t.dir*i,t.z)+.3,t.z,1.4);}
      if(t.lit>0){t.lit-=dt;t.burn=Math.min(1,t.burn+dt*.3);const a=t.fall*t.dir,h=Math.random()*7*t.s;if(Math.random()<dt*16)fx.flame(t.x+Math.sin(a)*h,t.y+Math.cos(a)*h+.4,t.z,.9);if(t.lit<=0)t.dead=true;ch=true;}
      if(ch)this.place(t);}}
}
const rand2=(a,b)=>a+Math.random()*(b-a),damp2=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
