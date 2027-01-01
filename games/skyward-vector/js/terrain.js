// The land. Heights are read from a map file made with real stream erosion, and drawn as a grid that gets finer near the camera.
// Everything about the ground lives here, so another terrain source only has to offer height(x,z), the two pictures and the heights texture.
import * as THREE from 'three';
import {AIR,airU,SURF,quality} from './air.js';
export const C=12,NX=512,NV=2048,HX=NX*C/2;
const gunzip=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
export {gunzip};
const mir=(i,n)=>{i=((i%(2*n))+2*n)%(2*n);return i<n?i:2*n-1-i;};
const HGLSL=`
uniform highp sampler2D tH;
float hAt(ivec2 p){ivec2 n=ivec2(${NX},${NV});p=(p%(2*n)+2*n)%(2*n);p=ivec2(p.x<n.x?p.x:2*n.x-1-p.x,p.y<n.y?p.y:2*n.y-1-p.y);return texelFetch(tH,p,0).r;}
float height(vec2 w){vec2 g=vec2(w.x+${HX}.,-w.y)/${C}.-.5;ivec2 i=ivec2(floor(g));vec2 f=g-vec2(i);return mix(mix(hAt(i),hAt(i+ivec2(1,0)),f.x),mix(hAt(i+ivec2(0,1)),hAt(i+ivec2(1,1)),f.x),f.y);}
vec2 mapUV(vec2 w){return vec2((w.x+${HX}.)/${NX*C}.,-w.y/${NV*C}.);}`;
export {HGLSL};
const img=async u=>{const i=new Image();i.src=u;await i.decode();return i;};
let GROUND=null;
async function groundTex(R){if(GROUND)return GROUND;const lay=async(u,srgb)=>{const i=await img(u),N=512,cv=document.createElement('canvas');cv.width=N*4;cv.height=N*2;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const S=quality.texture,D=new Uint8Array(S*S*4*8),t=document.createElement('canvas');t.width=t.height=S;const y=t.getContext('2d',{willReadFrequently:true});
  for(let k=0;k<8;k++){y.drawImage(cv,(k%4)*N,(k>>2)*N,N,N,0,0,S,S);D.set(y.getImageData(0,0,S,S).data,k*S*S*4);}
  const a=new THREE.DataArrayTexture(D,S,S,8);a.format=THREE.RGBAFormat;a.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;a.wrapS=a.wrapT=THREE.RepeatWrapping;a.minFilter=THREE.LinearMipmapLinearFilter;a.magFilter=THREE.LinearFilter;a.generateMipmaps=true;a.anisotropy=Math.min(quality.aniso,R.capabilities.getMaxAnisotropy());a.needsUpdate=true;return a;};
  return GROUND={a:await lay('art/ground.webp',true),n:await lay('art/ground-n.webp',false)};}
export class Terrain{
  constructor(L){this.L=L;this.group=new THREE.Group();}
  async load(R){const L=this.L,[b,j,pic]=await Promise.all([fetch(`maps/${L.id}.bin`).then(r=>{if(!r.ok)throw new Error('map '+r.status);return r.arrayBuffer();}).then(gunzip),fetch(`maps/${L.id}.json`).then(r=>r.json()),img(`maps/${L.id}.webp`)]);this.info=j;
    const H=this.H=new Float32Array(NX*NV),n=NX*NV,q=new Int32Array(n);for(let y=0;y<NV;y++)for(let x=0;x<NX;x++){const i=y*NX+x,z=b[i]|b[i+n]<<8,d=z&1?-(z+1)/2:z/2;q[i]=d+(y&&x?q[i-NX]+q[i-1]-q[i-NX-1]:y?q[i-NX]:x?q[i-1]:0);H[i]=q[i]/8-300;}
    const cv=document.createElement('canvas');cv.width=NX*3;cv.height=NV*2;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(pic,0,0);const D=g.getImageData(0,0,NX*3,NV*2).data,W=NX*3,A=new Uint8Array(n*4),M=new Uint8Array(n*4);
    for(let y=0;y<NV;y++)for(let x=0;x<NX;x++){const i=y*NX+x,x0=x?i-1:i,x1=x<NX-1?i+1:i,y0=y?i-NX:i,y1=y<NV-1?i+NX:i,gx=(H[x1]-H[x0])/(2*C),gv=(H[y1]-H[y0])/(2*C),l=Math.hypot(gx,gv,1),o=i*4,t=y*W,u=(y+NV)*W;
      A[o]=(-gx/l*.5+.5)*255;A[o+1]=(gv/l*.5+.5)*255;A[o+2]=D[(u+x)*4];A[o+3]=D[(u+x+NX)*4];M[o]=D[(t+x)*4];M[o+1]=D[(t+x+NX)*4];M[o+2]=D[(t+x+2*NX)*4];M[o+3]=D[(u+x+2*NX)*4];}
    this.mask=M;this.norm=A;
    const tx=(d,f,t,mip)=>{const a=new THREE.DataTexture(d,NX,NV,f,t);a.wrapS=a.wrapT=THREE.MirroredRepeatWrapping;if(mip){a.minFilter=THREE.LinearMipmapLinearFilter;a.magFilter=THREE.LinearFilter;a.generateMipmaps=true;a.anisotropy=4;}a.needsUpdate=true;return a;};
    this.tH=tx(H,THREE.RedFormat,THREE.FloatType);this.tA=tx(A,THREE.RGBAFormat,THREE.UnsignedByteType,1);this.tM=tx(M,THREE.RGBAFormat,THREE.UnsignedByteType,1);
    const G=await groundTex(R);this.build(G);return this;}
  height(x,z){const g=(x+HX)/C-.5,v=-z/C-.5,i=Math.floor(g),j=Math.floor(v),f=g-i,k=v-j,H=this.H,a=mir(i,NX),b=mir(i+1,NX),c=mir(j,NV)*NX,d=mir(j+1,NV)*NX;return (H[c+a]*(1-f)+H[c+b]*f)*(1-k)+(H[d+a]*(1-f)+H[d+b]*f)*k;}
  sample(x,z,ch,src=this.mask){const i=mir(Math.floor((x+HX)/C),NX),j=mir(Math.floor(-z/C),NV);return src[(j*NX+i)*4+ch]/255;}
  sunAt(x,z){return this.sample(x,z,2,this.norm);}
  build(G){const P=quality.patch,N=P+1,pos=new Float32Array(N*N*3),ix=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){pos[(j*N+i)*3]=i;pos[(j*N+i)*3+2]=j;}
    for(let j=0;j<P;j++)for(let i=0;i<P;i++){const a=j*N+i;if((i+j)&1)ix.push(a,a+N,a+1,a+1,a+N,a+N+1);else ix.push(a,a+N,a+N+1,a,a+N+1,a+1);}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(ix);this.cap=420;this.inst=new THREE.InstancedBufferAttribute(new Float32Array(this.cap*4),4);this.inst.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aT',this.inst);g.instanceCount=0;this.geo=g;
    const L=this.L,v3=a=>new THREE.Vector3(...a),f=(a)=>a;
    const U=this.U={...airU,tH:{value:this.tH},tA:{value:this.tA},tM:{value:this.tM},tG:{value:G.a},tN:{value:G.n},lay:{value:new THREE.Vector2(L.A,L.B)},cA:{value:v3(L.tA)},cB:{value:v3(L.tB)},cR:{value:v3(L.rock)},cR2:{value:v3(L.rock2)},cS:{value:v3(L.shore)},cH:{value:v3(L.high)},highY:{value:L.highY},cT:{value:v3(L.canopy)},kind:{value:['forest','delta','desert','glacier','storm','citadel','ember','moon'].indexOf(L.id)},treeR:{value:quality.trees}};
    const means='vec3[8](vec3(.072,.055,.043),vec3(.053,.044,.038),vec3(.128,.126,.052),vec3(.186,.106,.064),vec3(.165,.105,.072),vec3(.52,.31,.14),vec3(.71,.79,.89),vec3(.036,.066,.011))';
    const vs=`attribute vec4 aT;uniform vec3 cam;uniform sampler2D tM;uniform float treeR;${HGLSL}
      varying vec3 vW;varying float vCan;
      void main(){vec2 p=position.xz;float s=aT.z/${P}.;vec2 w=aT.xy+p*s;float d=distance(vec3(w.x,0.,w.y),vec3(cam.x,0.,cam.z));float m=clamp((d/aT.w-.62)/.34,0.,1.);vec2 o=fract(p*.5)*2.;w-=o*s*m;
      float h=height(w);float t=textureLod(tM,mapUV(w),0.).r;float far=smoothstep(treeR*.72,treeR*1.0,distance(w,cam.xz));vCan=t;h+=t*far*(7.+5.*sin(w.x*.21)*sin(w.y*.19+w.x*.07));vW=vec3(w.x,h,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
    const fs=`precision highp sampler2DArray;${AIR}${SURF}
      uniform sampler2D tA,tM;uniform sampler2DArray tG,tN;uniform vec2 lay;uniform vec3 cA,cB,cR,cR2,cS,cH,cT;uniform float highY,treeR;uniform int kind;varying vec3 vW;varying float vCan;
      const vec3 MEAN[8]=${means};
      float n1(vec2 p){return texture2D(tNoise,p).r;}
      void main(){vec2 uv=vec2((vW.x+${HX}.)/${NX*C}.,-vW.z/${NV*C}.);vec4 a=texture2D(tA,uv),m=texture2D(tM,uv);vec3 N;N.xz=a.xy*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));N=normalize(N);float D=distance(vW,cam);
      vec2 w=vW.xz;float big=n1(w/1700.),mid=n1(w/310.),sm=n1(w/63.);
      // grass, dirt, sand or snow: the same scan at two sizes, so it never shows a repeat
      float sel=smoothstep(.40,.62,mid*.55+big*.45+(.5-m.b)*.35);if(kind==2)sel=smoothstep(.35,.75,1.-m.b+(mid-.5)*.5);
      int la=int(lay.x),lb=int(lay.y);vec2 u1=w/13.,u2=(w*mat2(.8,.6,-.6,.8))/57.;
      vec3 ga=texture(tG,vec3(u1,lay.x)).rgb*.55+texture(tG,vec3(u2,lay.x)).rgb*.45,gb=texture(tG,vec3(u1*.8,lay.y)).rgb*.55+texture(tG,vec3(u2*1.1,lay.y)).rgb*.45;
      vec3 ca=mix(ga/MEAN[la],vec3(dot(ga/MEAN[la],vec3(.333))),.45)*cA,cb=mix(gb/MEAN[lb],vec3(dot(gb/MEAN[lb],vec3(.333))),.35)*cB;
      vec3 col=mix(ca,cb,sel)*(.72+.56*big);vec3 tn=mix(texture(tN,vec3(u1,lay.x)).rgb,texture(tN,vec3(u1*.8,lay.y)).rgb,sel);float ao=tn.b;vec2 dn=(tn.xy*2.-1.)*.55;
      // cliffs: the rock scan, set upright on both sides and drawn at two sizes
      float sl=1.-N.y;float rk=smoothstep(.19,.40,sl+(sm-.5)*.16+(mid-.5)*.08);rk=max(rk,smoothstep(.25,.6,m.a)*0.);
      if(rk>.004){vec3 bw=pow(abs(N),vec3(4.));float bx=bw.x/(bw.x+bw.z+1e-4);vec2 rx=vec2(vW.z,vW.y),rz=vec2(vW.x,vW.y);
        vec3 r1=mix(texture(tG,vec3(rz/46.,0.)).rgb,texture(tG,vec3(rx/46.,0.)).rgb,bx),r2=mix(texture(tG,vec3(rz/171.,0.)).rgb,texture(tG,vec3(rx/171.,0.)).rgb,bx);
        vec3 na=mix(texture(tN,vec3(rz/46.,0.)).rgb,texture(tN,vec3(rx/46.,0.)).rgb,bx),nb=mix(texture(tN,vec3(rz/171.,0.)).rgb,texture(tN,vec3(rx/171.,0.)).rgb,bx);
        vec3 r=(r1*.5+r2*.5)/MEAN[0];r=mix(r,vec3(dot(r,vec3(.333))),.5);float band=n1(vec2(vW.y/61.+mid*.35,.31+big*.1));vec3 rc=mix(cR,cR2,smoothstep(.36,.64,band))*r*(.65+.7*mid);
        if(kind==3){float ice=smoothstep(.45,.7,n1(vec2(w.x+w.y,vW.y*.4)/260.));rc=mix(rc,vec3(.34,.62,.78)*(.6+.5*dot(r,vec3(.333))),ice*.75);}
        rc=mix(rc,cT*1.1*(.6+.8*sm),smoothstep(.55,.75,N.y+(sm-.5)*.5)*step(.01,vCan+.02)*(kind==0||kind==1||kind==4?.7:0.));
        vec2 q=(na.xy*2.-1.)*.9+(nb.xy*2.-1.)*.9;vec3 tx=mix(vec3(1.,0.,0.),vec3(0.,0.,1.),bx);vec3 NR=normalize(N+tx*q.x*sign(mix(N.z,-N.x,bx))+vec3(0.,1.,0.)*q.y);
        col=mix(col,rc,rk);ao=mix(ao,na.b*.55+nb.b*.45,rk);N=normalize(mix(normalize(N+vec3(dn.x,0.,-dn.y)),NR,rk));}
      else N=normalize(N+vec3(dn.x,0.,-dn.y));
      float hi=smoothstep(highY-30.,highY+60.,vW.y+(mid-.5)*120.)*smoothstep(.50,.28,sl);col=mix(col,cH*(.85+.25*sm),hi*.9);
      // shore and damp ground near water
      if(kind<7){float sh=smoothstep(5.5,1.2,vW.y+(sm-.5)*3.)*(1.-rk);col=mix(col,cS*(.7+.6*texture(tG,vec3(u1,3.)).r*2.),sh*.75);col*=1.-.38*smoothstep(1.6,.2,vW.y)*step(-20.,vW.y);}
      // trampled pads and roads
      float pad=smoothstep(.2,.7,m.a+(sm-.5)*.22);vec3 pv=texture(tG,vec3(w/17.,4.)).rgb/MEAN[4];col=mix(col,(kind==3?vec3(.42,.47,.52):kind==7?vec3(.2):vec3(.20,.175,.15))*dot(pv,vec3(.333)),pad*.86*(1.-rk));
      // woods seen from far away
      float wood=smoothstep(.25,.6,vCan+(sm-.5)*.3)*(1.-rk*.6);float tf=mix(.55,.95,smoothstep(treeR*.72,treeR,D));float lf=texture(tG,vec3(w/29.,7.)).g/.066;col=mix(col,cT*(.35+.5*lf*(.6+.8*n1(w/17.))),wood*tf);
      float sh=a.z;float nl=max(dot(N,sun),0.);float amb=(.5+.5*N.y)*a.w*mix(1.,ao,.75);
      vec3 li=sunC*nl*sh+ambC*amb*1.15+ambC*.25*a.w;li+=sunC*.10*sh*a.w*(1.-N.y*.5)+flashes(vW,N);
      vec3 V=normalize(cam-vW),Hf=normalize(V+sun);float wet=(1.-rk)*smoothstep(3.5,.5,vW.y)*(kind<6?1.:0.);col*=li;col+=sunC*sh*pow(max(dot(N,Hf),0.),kind==3?40.:26.)*(wet*.35+(kind==3?.10:.02));
      if(kind==6){float cr=n1(w/88.)+n1(w/31.)*.4;float e=smoothstep(.022,.0,abs(cr-.68))*smoothstep(.5,.7,mid)*smoothstep(30.,6.,vW.y)*(1.-rk);col+=vec3(3.2,.55,.05)*e*(.6+.4*sin(T*1.3+mid*20.));}
      gl_FragColor=vec4(haze(col,vW),1.);${'' /* tone mapping happens in the last pass */}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`;
    const mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs});this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.group.add(this.mesh);this.fr=new THREE.Frustum();this.m4=new THREE.Matrix4();this.box=new THREE.Box3();}
  update(cam){this.m4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.m4);const A=this.inst.array,K=quality.detail,P=quality.patch,min=C/2*P;let n=0;const cx=cam.position.x,cz=cam.position.z,S0=min*32;
    const go=(x,z,s)=>{this.box.min.set(x,-60,z);this.box.max.set(x+s,860,z+s);if(!this.fr.intersectsBox(this.box))return;const dx=Math.max(x-cx,0,cx-x-s),dz=Math.max(z-cz,0,cz-z-s),d=Math.hypot(dx,dz);if(s>min&&d<s*K){const h=s/2;go(x,z,h);go(x+h,z,h);go(x,z+h,h);go(x+h,z+h,h);}else if(n<this.cap){A[n*4]=x;A[n*4+1]=z;A[n*4+2]=s;A[n*4+3]=s*2*K;n++;}};
    const R=quality.far,ox=Math.floor((cx-R)/S0)*S0,oz=Math.floor((cz-R)/S0)*S0;for(let x=ox;x<cx+R;x+=S0)for(let z=oz;z<cz+R;z+=S0)go(x,z,S0);this.geo.instanceCount=n;this.inst.clearUpdateRanges();this.inst.addUpdateRange(0,n*4);this.inst.needsUpdate=true;this.patches=n;}
  dispose(){this.geo.dispose();this.mesh.material.dispose();this.tH.dispose();this.tA.dispose();this.tM.dispose();}
}
