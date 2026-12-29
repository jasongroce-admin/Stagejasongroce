// Sky dome, clouds, sun, water, weather and the final image pass.
import * as THREE from 'three';
import {NOISE,clamp} from './core.js';
import {GFX,LIGHT,setLight} from './gfx.js';
const C=h=>new THREE.Color(h);
export class Sky{
  constructor(renderer,scene){
    this.scene=scene;this.pm=new THREE.PMREMGenerator(renderer);
    this.mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uN:{value:NOISE},uZen:{value:C(0)},uHor:{value:C(0)},uGnd:{value:C(0)},uSunC:{value:C(0)},uSun:{value:new THREE.Vector3(0,1,0)},uCloud:{value:.5},uCl1:{value:C(0)},uCl2:{value:C(0)},uT:{value:0},uStar:{value:0},uDisc:{value:1},uOff:{value:new THREE.Vector2()}},
    vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`${GFX.clouds?'#define PUFFY':''}
uniform vec2 uOff;uniform sampler2D uN;uniform vec3 uZen,uHor,uGnd,uSunC,uSun,uCl1,uCl2;uniform float uCloud,uT,uStar,uDisc;varying vec3 vD;
    float cl(vec2 p){vec2 w=vec2(uT*.0016,uT*.0004);return texture2D(uN,p*.11+w).r*.62+texture2D(uN,p*.31+w*1.7).g*.26+texture2D(uN,p*.9+w*2.).g*.12;}
    // Heaped clouds: big masses, broken up by smaller lumps that eat into their edges
    float den(vec2 p){vec2 w=vec2(uT*.0011,uT*.0003)+uOff;float a=texture2D(uN,p*.05+w).r,b=texture2D(uN,p*.15+w*1.6+a*.06).r,e=texture2D(uN,p*.42+w*2.2).b,f=texture2D(uN,p*1.1+w*3.).g;return a*.56+b*.3+(1.-e)*.09+f*.09;}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
      vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,y),.62));
      float s=max(dot(d,uSun),0.);
      c+=uSunC*(pow(s,6.)*.13+pow(s,48.)*.3)*(1.-y*.4);
      if(uStar>0.){vec2 q=d.xz/(d.y+.35)*7.;float st=texture2D(uN,q*.21).a;c+=smoothstep(.93,.985,st)*uStar*smoothstep(.05,.4,y);}
      #ifdef PUFFY
      vec2 p=d.xz*(sqrt(y*y+.2)-y)*9.;float th=.74-uCloud*.42,k=den(p),cov=smoothstep(th,th+.13,k),thick=smoothstep(th+.02,th+.34,k);
      // How much cloud the sunlight has to come through on its way here
      vec2 st=normalize(uSun.xz+1e-4)*(.16+.2*(1.-uSun.y));float o=0.;for(float i=1.;i<4.;i++)o+=max(0.,den(p+st*i*i*.5)-th)*(1.2-i*.2);
      float li=exp(-o*4.2)*(1.-thick*.35);vec3 cc=mix(uCl1*.86,uCl2*1.06,clamp(li*1.15,0.,1.))+uSunC*(pow(s,10.)*.7*(1.-thick)+pow(s,3.)*.1*li);
      #else
      vec2 p=d.xz/(d.y+.14);float k=cl(p);float cov=smoothstep(1.-uCloud,1.-uCloud+.3,k+.12);
      float shade=clamp((cl(p+uSun.xz*.22)-k)*3.2+.45,0.,1.);
      vec3 cc=mix(uCl1,uCl2,shade)+uSunC*pow(s,9.)*.45*(1.-cov*.75);
      #endif
      float fade=smoothstep(.02,.2,d.y);
      c+=uSunC*smoothstep(.9994,.9998,s)*14.*uDisc*(1.-cov);
      c=mix(c,cc,cov*fade*.92);
      if(d.y<0.)c=mix(uHor,uGnd,smoothstep(0.,-.25,d.y));
      gl_FragColor=vec4(c,1.);}`});
    this.dome=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),this.mat);this.dome.frustumCulled=false;this.dome.renderOrder=GFX.thrift?6:-10;scene.add(this.dome);
    this.envScene=new THREE.Scene();this.envDome=new THREE.Mesh(this.dome.geometry,this.mat);this.envDome.scale.setScalar(50);this.envDome.frustumCulled=false;this.envScene.add(this.envDome);
    this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(2048,2048);s.bias=-.0006;s.normalBias=.09;s.camera.near=10;s.camera.far=330;scene.add(this.sun,this.sun.target);
    this.dir=new THREE.Vector3();
  }
  set(m){const u=this.mat.uniforms,s=m.sky;
    u.uZen.value.set(s.zen);u.uHor.value.set(s.hor);u.uGnd.value.set(s.gnd||s.hor).multiplyScalar(.45);u.uSunC.value.set(s.sun);u.uCl1.value.set(s.c1);u.uCl2.value.set(s.c2);u.uCloud.value=s.cloud;u.uStar.value=s.star||0;u.uDisc.value=s.disc??1;
    const e=s.elev*Math.PI/180,a=s.az*Math.PI/180;this.dir.set(Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a));u.uSun.value.copy(this.dir);
    setLight(s);u.uOff.value.set((m.seed*.137)%1,(m.seed*.291)%1);this.sun.color.set(s.sun);this.sun.intensity=s.power;
    this.scene.fog=new THREE.FogExp2(C(s.fog||s.hor),s.haze);
    // The sky itself lights the world: bake it to a reflection map.
    const disc=u.uDisc.value;u.uDisc.value=0;if(this.rt)this.rt.dispose();this.rt=this.pm.fromScene(this.envScene,.02,.1,100);u.uDisc.value=disc;
    this.scene.environment=this.rt.texture;this.scene.environmentIntensity=s.amb;
  }
  follow(x,y,span,t,z=-6){this.mat.uniforms.uT.value=t;const s=this.sun,c=s.shadow.camera,w=Math.min(105,Math.max(48,Math.ceil(span/8)*8)),T=s.target.position;
    if(GFX.still){// The shadow picture moves in whole points of its own grid, so edges hold still while it follows the tank.
      T.set(x,y,z);const X=this.sx??=new THREE.Vector3(),Y=this.sy??=new THREE.Vector3();X.set(0,1,0).cross(this.dir).normalize();Y.copy(this.dir).cross(X);const a=2*w/s.shadow.mapSize.x,b=a*.72,k=T.dot(X),l=T.dot(Y);T.addScaledVector(X,Math.round(k/a)*a-k).addScaledVector(Y,Math.round(l/b)*b-l);}
    else T.set(Math.round(x/2)*2,y,Math.round(z/2)*2);s.position.copy(this.dir).multiplyScalar(160).add(T);
    if(c.right!==w){c.left=-w;c.right=w;c.top=w*.72;c.bottom=-w*.72;c.updateProjectionMatrix();}}
}
export class Water{
  constructor(scene){
    this.u={uN:{value:NOISE},uT:{value:0},uLava:{value:0},uDeep:{value:C(0x0d2a30)},tM:{value:null},uM:{value:new THREE.Matrix4()},uMir:{value:0}};
    const m=this.mat=new THREE.MeshStandardMaterial({color:0x16363c,roughness:.13,metalness:.0,transparent:true,opacity:.93});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader='varying vec3 vWp;uniform mat4 uM;varying vec4 vM;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vM=uM*vec4(vWp,1.);');
      s.fragmentShader='varying vec4 vM;uniform sampler2D tM;uniform float uMir;varying vec3 vWp;uniform sampler2D uN;uniform float uT,uLava;uniform vec3 uDeep;\n'+s.fragmentShader
       .replace('#include <map_fragment>','vec2 wq=vWp.xz;float lv=texture2D(uN,wq*.02+uT*.003).r*.6+texture2D(uN,wq*.09-uT*.004).b*.4;diffuseColor.rgb=mix(uDeep,mix(vec3(.012),vec3(.05,.03,.025),lv),uLava);if(uLava>.5)diffuseColor.a=1.;')
       .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.9,uLava);')
       .replace('#include <normal_fragment_maps>',`vec2 a1=texture2D(uN,wq*.045+vec2(uT*.011,uT*.006)).rg-.5,a2=texture2D(uN,wq*.17-vec2(uT*.016,-uT*.013)).gr-.5;vec2 wv=(a1*.5+a2*.32)*(1.-uLava)/(1.+length(vViewPosition)*.012);normal=normalize((viewMatrix*vec4(normalize(vec3(wv.x,1.,wv.y)),0.)).xyz);`)
       .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=uLava*(vec3(1.,.2,.025)*pow(smoothstep(.45,.85,lv),1.6)*7.+vec3(1.,.55,.15)*smoothstep(.74,.95,lv)*7.);')
       // The mirrored picture takes the place of the plain sky reflection, bent by the ripples.
       .replace('#include <opaque_fragment>',`if(uMir>0.){vec2 mq=vM.xy/vM.w+wv*vec2(.09,.16);vec3 rf=(texture2D(tM,mq).rgb*2.+texture2D(tM,mq+vec2(.0015,.004)).rgb+texture2D(tM,mq-vec2(.0015,.004)).rgb)*.25;float fr=.03+.85*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);outgoingLight=outgoingLight+uMir*(rf*fr-reflectedLight.indirectSpecular);}
#include <opaque_fragment>`);};
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(1700,1500).rotateX(-Math.PI/2),m);this.mesh.receiveShadow=true;scene.add(this.mesh);}
  // Draw the scene upside down under the water line, a third of the size, and only when there is water in the picture.
  mirror(r,scene,cam,ter,dome,hide,on){const u=this.u;let see=0;if(GFX.mirror&&on&&this.mesh.visible&&!u.uLava.value){const y=this.mesh.position.y,d=this.v1??=new THREE.Vector3(),o=cam.position;for(let i=0;i<30&&!see;i++){d.set((i%6)/2.5-1,-.95+(i/6|0)*.32,.5).unproject(cam).sub(o).normalize();if(d.y>-.012)continue;const t=(y-o.y)/d.y;if(t>0&&t<230&&ter.at(o.x+d.x*t,o.z+d.z*t)<y+.2)see=1;}}
    if(see)this.seen=20;else if(this.seen>0)this.seen--;u.uMir.value+=((this.seen>0&&on?1:0)-u.uMir.value)*.15;if(u.uMir.value<.02){u.uMir.value=0;if(!see)return;}
    const c=this.cam??=new THREE.PerspectiveCamera(),h=this.mesh.position.y,S=r.getDrawingBufferSize(this.v2??=new THREE.Vector2()),w=Math.max(2,S.x/3|0),H=Math.max(2,S.y/3|0);if(!this.rt){this.rt=new THREE.WebGLRenderTarget(w,H,{type:THREE.HalfFloatType});u.tM.value=this.rt.texture;}else if(this.rt.width!==w||this.rt.height!==H)this.rt.setSize(w,H);
    const f=cam.getWorldDirection(this.v3??=new THREE.Vector3());c.position.set(cam.position.x,2*h-cam.position.y,cam.position.z);c.up.set(0,1,0).applyQuaternion(cam.quaternion);c.up.y*=-1;c.lookAt(c.position.x+f.x,c.position.y-f.y,c.position.z+f.z);c.far=cam.far;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
    u.uM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // Bend the near plane so nothing below the water gets into the mirror.
    const P=this.pl??=new THREE.Plane(),q=this.v4??=new THREE.Vector4();P.setComponents(0,1,0,-h+.05).applyMatrix4(c.matrixWorldInverse);const e=c.projectionMatrix.elements,n=P.normal;q.set((Math.sign(n.x)+e[8])/e[0],(Math.sign(n.y)+e[9])/e[5],-1,(1+e[10])/e[14]);const k=2/(n.x*q.x+n.y*q.y+n.z*q.z+P.constant*q.w);e[2]=n.x*k;e[6]=n.y*k;e[10]=n.z*k+1;e[14]=P.constant*k;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis=hide.map(m=>m.visible),sh=r.shadowMap.needsUpdate;for(const m of hide)m.visible=false;this.mesh.visible=false;r.shadowMap.needsUpdate=false;const dp=dome.position.clone();dome.position.copy(c.position);r.setRenderTarget(this.rt);r.clear();r.render(scene,c);dome.position.copy(dp);r.shadowMap.needsUpdate=sh;this.mesh.visible=true;hide.forEach((m,i)=>m.visible=vis[i]);}
  set(w){this.u.uMir.value=0;this.seen=0;this.mesh.visible=!!w;if(!w)return;this.mesh.position.set(120,w.y,-20);this.u.uLava.value=w.lava?1:0;this.u.uDeep.value.set(w.color||0x0d2a30);}
}
export class Weather{
  constructor(scene){this.scene=scene;this.u={uT:{value:0},uC:{value:new THREE.Vector3()},uK:{value:0},uWind:{value:0},uCol:{value:C(0xffffff)},uS:{value:1}};
    const N=2600,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);
    const o=new Float32Array(N*3);for(let i=0;i<N*3;i++)o[i]=Math.random();g.setAttribute('aO',new THREE.InstancedBufferAttribute(o,3));this.geo=g;
    // kind: 1 rain, 2 snow, 3 embers, 4 dust
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:`attribute vec3 aO;uniform float uT,uK,uWind,uS;uniform vec3 uC;varying vec2 vU;varying float vA;
      void main(){vec3 box=vec3(110.,60.,70.);float fall=uK<1.5?-34.:uK<2.5?-3.4:uK<3.5?2.2:-.2;
      vec3 v=vec3(uWind*(uK<1.5?1.6:uK<2.5?2.6:1.6),fall*(.8+.4*aO.x),0.);vec3 p=aO*box+v*uT;
      if(uK>1.5){p.x+=sin(uT*(.6+aO.y)+aO.z*30.)*1.4;p.z+=cos(uT*(.5+aO.x)+aO.y*30.)*1.2;}
      p=mod(p-uC,box)-box*.5+uC;vec4 mv=viewMatrix*vec4(p,1.);vec2 q=position.xy;
      if(uK<1.5){vec2 d=normalize(vec2(v.x,v.y));vec2 n=vec2(-d.y,d.x);mv.xy+=d*q.y*1.5+n*q.x*.028;}else mv.xy+=q*(uK<2.5?.17:uK<3.5?.11:.1)*(.5+aO.z);
      vU=q*2.;vA=smoothstep(4.,16.,-mv.z);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform vec3 uCol;uniform float uK;varying vec2 vU;varying float vA;void main(){float a=uK<1.5?.3*(1.-abs(vU.x)):smoothstep(1.,.2,length(vU))*(uK<2.5?.85:uK<3.5?1.:.35);gl_FragColor=vec4(uCol,a*vA);}`}));
    this.mesh.frustumCulled=false;this.mesh.renderOrder=20;scene.add(this.mesh);}
  set(w){this.mesh.visible=!!w;if(!w)return;this.u.uK.value=w.kind;this.u.uCol.value.set(w.color).multiplyScalar(w.glow||1);this.geo.instanceCount=w.count;}
  update(t,c,wind){this.u.uT.value=t;this.u.uC.value.copy(c);this.u.uWind.value=wind;}
}
// Scene and its depth -> corner shading and contact shadows -> smoke on top, faded where it touches things -> light shafts
// -> soft bloom -> film-style grade.
export class Post{
  constructor(r,low){this.r=r;const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
    this.rt=new THREE.WebGLRenderTarget(4,4,{...o,samples:4});this.rt.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);const nd={...o,depthBuffer:false};this.mixT=new THREE.WebGLRenderTarget(4,4,nd);this.fxT=new THREE.WebGLRenderTarget(4,4,nd);
    const n8={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};this.ao=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,n8));this.ray=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,nd));this.quality=low?1:2;this.low=low;this.sunV=new THREE.Vector3();this.clr=new THREE.Color();this.b=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(4,4,{...o,depthBuffer:false}));
    this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.q);
    const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false});
    const Z='uniform sampler2D tD;uniform mat4 uPI,uP;vec3 vp(vec2 q){vec4 a=uPI*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return a.xyz/a.w;}';
    // Ambient occlusion (red): how closed-in each point is. Contact shadow (green): a short walk towards the sun.
    // Depth is read at the middle of its own pixels: reading between two of them drew stripes on sloped plates.
    this.aoM=M({tD:{value:null},uPI:{value:new THREE.Matrix4()},uP:{value:new THREE.Matrix4()},uS:{value:new THREE.Vector3()},px:{value:new THREE.Vector2()},uN:{value:10}},`uniform sampler2D tD;uniform mat4 uPI,uP;uniform vec3 uS;uniform vec2 px;vec3 vp(vec2 q){q=(floor(q/px+.25)+.5)*px;vec4 a=uPI*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return a.xyz/a.w;}uniform float uN;
      void main(){float d0=texture2D(tD,v).r;if(d0>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(v);float z=-p.z;if(z>150.){gl_FragColor=vec4(1.);return;}
      vec3 a=vp(v+vec2(px.x,0.))-p,b=p-vp(v-vec2(px.x,0.)),c=vp(v+vec2(0.,px.y))-p,d=p-vp(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),R=${GFX.ao?'clamp(1.15+z*.032,1.15,4.4)':'1.5'},rs=min(R*uP[1][1]*.5/z,.16),occ=0.;vec2 as=vec2(px.x/px.y,1.);
      for(float i=0.;i<16.;i++){if(i>=uN)break;float k=(i+.5+ig*.6)/uN,t=i*2.39996+ig*6.2832;vec3 q=vp(v+vec2(cos(t),sin(t))*k*rs*as)-p;float l=dot(q,q);occ+=max(0.,dot(q,n)-.012*z*.12-.02)/(l+.06)*smoothstep(R*R,0.,l);}
      float ao=clamp(1.-occ*1.55/uN*1.2,0.,1.);
      float sh=1.;float nl=dot(n,uS);if(uN>8.&&nl>.05&&z<70.){for(float i=0.;i<9.;i++){vec3 q=p+n*.03+uS*(i+.4+ig)*.1*(1.+z*.02);vec4 c4=uP*vec4(q,1.);vec2 u=c4.xy/c4.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float g=vp(u).z-q.z;if(g>.03+z*.002&&g<.5){sh=.0;break;}}}
      float f=smoothstep(150.,60.,z);gl_FragColor=vec4(mix(1.,ao,f),mix(1.,sh,smoothstep(70.,45.,z)),0.,1.);}`);
    this.aoB=M({t:{value:null},tD:{value:null},px:{value:new THREE.Vector2()},uK:{value:new THREE.Vector2(1,1500)}},'uniform sampler2D t,tD;uniform vec2 px,uK;float lz(vec2 q){return 2.*uK.x*uK.y/(uK.y+uK.x-(texture2D(tD,q).r*2.-1.)*(uK.y-uK.x));}void main(){float z=lz(v),w=0.;vec2 s=vec2(0.);for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 q=v+(vec2(float(i),float(j))+.5)*px;float k=max(1e-3,1.-abs(lz(q)-z)/(.05*z+.05));s+=texture2D(t,q).rg*k;w+=k;}gl_FragColor=vec4(s/w,0.,1.);}');
    // Light shafts: open sky near the sun, smeared away from it, so anything in the way leaves a dark streak.
    this.rayM=M({t:{value:null},tD:{value:null},tF:{value:null},uC:{value:new THREE.Vector2()},asp:{value:1}},'uniform sampler2D t,tD,tF;uniform vec2 uC;uniform float asp;void main(){float o=step(.99999,texture2D(tD,v).r)*(1.-texture2D(tF,v).a);vec2 d=(v-uC)*vec2(asp,1.);gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(3.))*o*smoothstep(.75,.0,length(d)),1.);}');
    this.rayB=M({t:{value:null},uC:{value:new THREE.Vector2()},k:{value:1}},'uniform sampler2D t;uniform vec2 uC;uniform float k;void main(){vec2 s=(uC-v)*k/12.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 c=vec3(0.);for(float i=0.;i<12.;i++)c+=texture2D(t,v+s*(i+j)).rgb*(1.-i/15.);gl_FragColor=vec4(c/7.6,1.);}');
    // Sunlit mist: walk along the view and count how much of the way lies in sunlight, so trees and walls cast shafts of shade.
    this.vol=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,nd));this.volM=M({tD:{value:null},tS:{value:null},uPI:{value:new THREE.Matrix4()},uP:{value:new THREE.Matrix4()},uSM:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uB:{value:0}},Z+`uniform sampler2D tS;uniform mat4 uSM,uCW;uniform float uB;const vec4 UF=vec4(1.,1./256.,1./65536.,1./16777216.)*(255./256.);
      void main(){vec3 p=vp(v);float L=min(length(p),95.);vec3 d=normalize(p);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;for(float i=0.;i<12.;i++){float t=(i+j)/12.*L;vec3 w=(uCW*vec4(d*t,1.)).xyz;vec3 q=(uSM*vec4(w,1.)).xyz;float lit=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)lit=step(q.z-.003,dot(texture2D(tS,q.xy),UF));s+=lit*exp(-max(0.,w.y-uB)*.11);}gl_FragColor=vec4(vec3(s/12.*L/95.),1.);}`);
    this.mixM=M({tV:{value:null},tD:{value:null},tN:{value:NOISE},uPI:{value:new THREE.Matrix4()},uP:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uSd:{value:new THREE.Vector3(0,1,0)},uMi:{value:new THREE.Vector4()},uCs:{value:0},uT:{value:0},t:{value:null},tA:{value:null},tF:{value:null},tR:{value:null},uR:{value:0},uA:{value:1},uC:{value:new THREE.Vector3(1,1,1)}},Z+`uniform sampler2D tV,tN;uniform mat4 uCW;uniform vec3 uSd;uniform vec4 uMi;uniform float uCs,uT;uniform sampler2D t,tA,tF,tR;uniform float uR,uA;uniform vec3 uC;void main(){vec3 c=texture2D(t,v).rgb;if(uA>0.){vec2 a=texture2D(tA,v).rg;
      // Bright, sunlit surfaces keep more of their light than shaded ones.
      float l=dot(c,vec3(.3,.6,.1)),k=mix(a.r,1.,smoothstep(.4,2.2,l)*.45);c*=mix(vec3(k),vec3(k*.92+.08,k*.95+.05,k),.5)*mix(1.,a.g,.42);}
      if(uCs>0.||uMi.w>0.){vec3 q=vp(v);float z=-q.z;vec3 w=(uCW*vec4(q,1.)).xyz;
        // Shadows of the clouds drift over the land.
        if(uCs>0.&&z<1100.){vec2 g=w.xz-uSd.xz/max(uSd.y,.2)*w.y;float n=texture2D(tN,g*.0021+vec2(uT*.0011,uT*.0003)).r*.72+texture2D(tN,g*.0076+vec2(uT*.0017,0.)).r*.28,k=smoothstep(.5,.66,n)*uCs*smoothstep(2.,9.,z)*(1.-smoothstep(1.4,3.,max(c.r,c.g)));c*=mix(vec3(1.),vec3(.52,.58,.68),k);}
        if(uMi.w>0.){float ph=pow(max(dot(normalize((uCW*vec4(q,0.)).xyz),uSd),0.),5.);c+=uMi.rgb*uMi.w*texture2D(tV,v).r*(.1+ph*.75);}}
      vec4 f=texture2D(tF,v);c=c*(1.-f.a)+f.rgb;c+=texture2D(tR,v).rgb*uR*uC;gl_FragColor=vec4(c,1.);}`);
    this.bright=M({t:{value:null},px:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,v+o*px).rgb,vec3(14.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(${GFX.fire?'1.2,3.4':'.95,2.4'},l),1.);}`);
    this.blur=M({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    this.out=M({tD:{value:null},uPI:{value:new THREE.Matrix4()},uP:{value:new THREE.Matrix4()},uMv:{value:new THREE.Vector4()},uPl:{value:new THREE.Vector3()},t:{value:null},b1:{value:null},b2:{value:null},ex:{value:1},sat:{value:1},hurt:{value:0},foc:{value:0},tm:{value:0},tint:{value:new THREE.Vector3(1,1,1)},sw:{value:[0,1,2,3].map(()=>new THREE.Vector4())},asp:{value:1},px:{value:new THREE.Vector2()}},Z+`uniform vec4 uMv;uniform vec3 uPl;uniform sampler2D t,b1,b2;uniform vec2 px;uniform float ex,sat,hurt,foc,tm,asp;uniform vec3 tint;uniform vec4 sw[4];
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
      // Blast waves: each one bends the picture in a thin travelling ring and splits the colours a little.
      vec2 uv=v,off=vec2(0.);float ca=0.;for(int i=0;i<4;i++){vec4 w=sw[i];if(w.w<=0.||w.z<=0.)continue;vec2 d=(v-w.xy)*vec2(asp,1.);float r=length(d),k=smoothstep(w.z*.62,w.z,r)*(1.-smoothstep(w.z,w.z*1.22,r));off+=d/(r+1e-4)*k*w.w/vec2(asp,1.);ca+=k*w.w;}
      uv-=off;float sp=ca*${GFX.fringe?'.07':'.35'};
      vec3 m0=texture2D(t,uv).rgb;
      // A light sharpen that never overshoots its neighbours.
      vec3 n1=texture2D(t,uv+vec2(px.x,0.)).rgb,n2=texture2D(t,uv-vec2(px.x,0.)).rgb,n3=texture2D(t,uv+vec2(0.,px.y)).rgb,n4=texture2D(t,uv-vec2(0.,px.y)).rgb;m0=clamp(m0+(m0*4.-n1-n2-n3-n4)*.16,min(m0,min(min(n1,n2),min(n3,n4))),max(m0,max(max(n1,n2),max(n3,n4))));
      // Speed: the ground at the edge of the picture smears past. Your own tank and the middle, where you aim, stay sharp.
      if(uMv.w>0.){float mk=smoothstep(.16,.42,length((v-.5)*vec2(1.,.9)));if(mk>0.){vec3 q=vp(uv);mk*=smoothstep(4.2,7.5,length(q-uPl));vec4 a=uP*vec4(q+uMv.xyz,1.);vec2 ve=(a.xy/a.w*.5+.5-uv)*mk;ve*=min(1.,.022/(length(ve)+1e-5));if(dot(ve,ve)>1e-7){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=m0;for(float i=0.;i<7.;i++)s+=texture2D(t,uv+ve*((i+j)/7.-.5)).rgb;m0=s/8.;}}}
      vec3 c=(sp>0.?vec3(texture2D(t,uv+vec2(sp,0.)).r,m0.g,texture2D(t,uv-vec2(sp,0.)).b):m0)+texture2D(b1,uv).rgb*${GFX.fire?'.2':'.28'}+texture2D(b2,uv).rgb*${GFX.fire?'.22':'.36'};vec2 q=v-.5;float vg=dot(q,q);
      c*=ex*tint*(1.-vg*(.55+foc*.9));c=aces(c*.82);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-foc*.3));
      c=mix(c,vec3(.55,.03,.01),hurt*smoothstep(.08,.5,vg));c=pow(c,vec3(1./2.2));
      ${GFX.grade?`{// Film colour: greens and straw yellows held back, a gentle S curve, cool shade and warm light
        float e=max(0.,c.g-max(c.r,c.b));c+=vec3(.12,-.3,.06)*e;float ye=(min(c.r,c.g)-c.b)*(1.-smoothstep(.72,.92,c.r)),L=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(L),clamp(ye-.16,0.,1.)*.75);
        c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(-.012,-.001,.02)*(1.-smoothstep(.0,.5,L))*smoothstep(0.,.12,L)+vec3(.02,.008,-.016)*smoothstep(.45,.95,L);}`:''}
      c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`);}
  size(w,h){this.w=w;this.h=h;this.rt.setSize(w,h);this.mixT.setSize(w,h);const f=2;for(const q of this.vol)q.setSize(Math.ceil(w/4),Math.ceil(h/4));this.fxT.setSize(Math.ceil(w/f),Math.ceil(h/f));for(const q of this.ao)q.setSize(Math.ceil(w/2),Math.ceil(h/2));for(const q of this.ray)q.setSize(Math.ceil(w/4),Math.ceil(h/4));const a=Math.max(2,w>>2),b=Math.max(2,h>>2);this.b[0].setSize(a,b);this.b[1].setSize(a,b);this.b[2].setSize(a>>1||1,b>>1||1);this.b[3].setSize(a>>1||1,b>>1||1);}
  pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.s,this.cam);}
  // sun: direction to the sun. fx: the smoke layer. quality 0 leaves out shading and shafts, 1 is light, 2 is full.
  render(scene,cam,fx,sun,shine=1){const r=this.r,b=this.b,D=this.rt.depthTexture,q=this.quality,X=this.mixM.uniforms;r.setRenderTarget(this.rt);r.render(scene,cam);
    const S=this.sunV.copy(sun).transformDirection(cam.matrixWorldInverse);X.uA.value=q?1:0;
    if(q){const u=this.aoM.uniforms;u.tD.value=D;u.uPI.value.copy(cam.projectionMatrixInverse);u.uP.value.copy(cam.projectionMatrix);u.uS.value.copy(S);u.px.value.set(1/this.w,1/this.h);u.uN.value=q>1?14:7;this.pass(this.aoM,this.ao[0]);const e=this.aoB.uniforms;e.t.value=this.ao[0].texture;e.tD.value=D;e.px.value.set(1/this.ao[0].width,1/this.ao[0].height);e.uK.value.set(cam.near,cam.far);this.pass(this.aoB,this.ao[1]);}
    {const u=fx.u,a=r.getClearAlpha();r.getClearColor(this.clr);u.tD.value=D;u.uRes.value.set(this.fxT.width,this.fxT.height);u.uNF.value.set(cam.near,cam.far);r.setRenderTarget(this.fxT);r.setClearColor(0,0);r.clear();fx.mesh.visible=true;fx.fine.visible=false;r.render(fx.layer,cam);r.setClearColor(this.clr,a);}
    let k=0;if(q&&S.z<-.05){const p=cam.projectionMatrix.elements,cx=(p[0]*S.x+p[8]*S.z)/-S.z*.5+.5,cy=(p[5]*S.y+p[9]*S.z)/-S.z*.5+.5,o=Math.max(Math.abs(cx-.5),Math.abs(cy-.5));k=Math.max(0,Math.min(1,(1.25-o)/.6))*shine;
      if(k>0){const u=this.rayM.uniforms;u.t.value=this.rt.texture;u.tD.value=D;u.tF.value=this.fxT.texture;u.uC.value.set(cx,cy);u.asp.value=this.w/this.h;this.pass(this.rayM,this.ray[0]);const e=this.rayB.uniforms;e.uC.value.set(cx,cy);e.t.value=this.ray[0].texture;e.k.value=.85;this.pass(this.rayB,this.ray[1]);e.t.value=this.ray[1].texture;e.k.value=.2;this.pass(this.rayB,this.ray[0]);}}
    {const y=this.air||{},m=GFX.mist&&q>1&&y.sun?.shadow.map?y.mist||0:0;X.uMi.value.w=m;X.uCs.value=GFX.cloudShade&&q?y.cloud||0:0;if(m||X.uCs.value){X.tD.value=D;X.uPI.value.copy(cam.projectionMatrixInverse);X.uCW.value.copy(cam.matrixWorld);X.uSd.value.copy(sun);X.uT.value=y.t||0;}
      if(m){const c=y.sun.color,i=y.sun.intensity*.16;X.uMi.value.set(c.r*i,c.g*i,c.b*i,m);const u=this.volM.uniforms;u.tD.value=D;u.tS.value=y.sun.shadow.map.texture;u.uPI.value.copy(cam.projectionMatrixInverse);u.uSM.value.copy(y.sun.shadow.matrix);u.uCW.value.copy(cam.matrixWorld);u.uB.value=y.base||0;this.pass(this.volM,this.vol[0]);const B=this.blur.uniforms;for(const[a,b,x,z]of[[0,1,1,0],[1,0,0,1]]){B.t.value=this.vol[a].texture;B.d.value.set(x/this.vol[0].width,z/this.vol[0].height);this.pass(this.blur,this.vol[b]);}X.tV.value=this.vol[0].texture;}}
    X.t.value=this.rt.texture;X.tA.value=this.ao[1].texture;X.tF.value=this.fxT.texture;X.tR.value=this.ray[0].texture;X.uR.value=k*.55;this.pass(this.mixM,this.mixT);
    // Sparks, splinters and clods are too small for the half-size smoke picture, so they go on top at full size.
    if(fx.gf.instanceCount){fx.u.uRes.value.set(this.w,this.h);fx.mesh.visible=false;fx.fine.visible=true;const c=r.autoClear;r.autoClear=false;r.setRenderTarget(this.mixT);r.render(fx.layer,cam);r.autoClear=c;}
    this.bright.uniforms.t.value=this.mixT.texture;this.bright.uniforms.px.value.set(1/this.rt.width,1/this.rt.height);this.pass(this.bright,b[0]);
    const bl=(s,d,x,y)=>{this.blur.uniforms.t.value=s.texture;this.blur.uniforms.d.value.set(x/s.width,y/s.height);this.pass(this.blur,d);};
    bl(b[0],b[1],1,0);bl(b[1],b[0],0,1);bl(b[0],b[2],1,0);bl(b[2],b[3],0,1.4);bl(b[3],b[2],1.8,0);bl(b[2],b[3],0,1.8);
    const u=this.out.uniforms;u.px.value.set(1/this.w,1/this.h);u.t.value=this.mixT.texture;u.b1.value=b[0].texture;u.b2.value=b[3].texture;u.tD.value=D;u.uPI.value.copy(cam.projectionMatrixInverse);u.uP.value.copy(cam.projectionMatrix);this.pass(this.out,null);}
}
