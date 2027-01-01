// The pilot's seat: the modeled cockpit, its live screens, a real sun shadow from the canopy frame, and a tag on a strap that swings.
import * as THREE from 'three';
import {AIR,airU,quality} from './air.js';
import {geometry,PAINT,palette} from './models.js';
import {HEROV,HEROF} from './hero.js';
import {Springs,softGLSL,pinMask,calm} from './softbody.js';
import {cl} from './game.js';
export class Cockpit{
  constructor(L,tx,hero){this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(60,1,.03,30);this.rot=new THREE.Matrix3();this.sunL=new THREE.Vector3();this.sm=new THREE.Matrix4();const sh=quality.cockpitShadow;
    if(sh){this.rt=new THREE.WebGLRenderTarget(1024,1024,{depthTexture:new THREE.DepthTexture(1024,1024,THREE.UnsignedIntType),depthBuffer:true});this.rt.depthTexture.minFilter=this.rt.depthTexture.magFilter=THREE.NearestFilter;this.sc=new THREE.OrthographicCamera(-1.5,1.5,1.5,-1.5,.1,8);this.dm=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});}
    const pal=palette(L,true);pal[0].set(.27,.285,.31);pal[1].set(.06,.065,.074);pal[5].set(.030,.032,.036);this.U={...airU,...tx,pal:{value:pal},glowC:{value:new THREE.Vector3(1,.34,.06)},scale:{value:1.7},rot:{value:this.rot},sl:{value:this.sunL},tS:{value:sh?this.rt.depthTexture:null},sm:{value:this.sm},lit:{value:1}};
    const mk=(k,o={})=>{const m=new THREE.ShaderMaterial({defines:sh?{SH:1}:{},uniforms:{...this.U,...o},vertexShader:`attribute vec2 e;varying vec3 p,n,v;varying vec2 k;varying vec4 sp;uniform mat4 sm;void main(){p=position;k=e;vec4 w=modelMatrix*vec4(position,1.);v=w.xyz;n=mat3(modelMatrix)*normal;sp=sm*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`${AIR}${PAINT}uniform mat3 rot;uniform vec3 sl;uniform highp sampler2D tS;uniform float lit;varying vec3 p,n,v;varying vec2 k;varying vec4 sp;void main(){vec3 alb,em,nn;float ro,me;vec3 M=normalize(n);paint(k.x,p,M,k.y,alb,ro,me,em,nn);vec3 N=normalize(mix(M,nn,.6));vec3 V=normalize(-v);float sh=1.;
      #ifdef SH
      vec3 q=sp.xyz/sp.w*.5+.5;q.z-=.0035;sh=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*1.3/1024.;sh+=step(q.z,texture2D(tS,q.xy+o).r);}sh/=9.;
      #else
      sh=.4;
      #endif
      float ao=k.y*k.y;vec3 R=rot*reflect(-V,N);vec3 wn=rot*N;vec3 am=(ambC*.85+horC*.25)*(.55+.45*wn.y)*smoothstep(-.9,-.1,v.y)+ambC*.10+vec3(.016,.034,.042)*lit;for(int i=0;i<${4};i++)am+=fC[i]*.05/(1.+distance(fP[i].xyz,cam)/fP[i].w);am+=vec3(.5,.6,.95)*bolt*.5;vec3 c=shadeM(alb,ro,me,N,V,sl,sunC*.8,sh,ao,am,skyCol(R)*.55*smoothstep(-.5,.2,v.y+.2));gl_FragColor=vec4(c+em*.55,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const q=new THREE.Mesh(geometry(k),m);q.frustumCulled=false;return q;};
    this.main=mk('cockpit');this.nose=mk('nose',{scale:{value:.35}});{const pl=palette(L,true);pl[0].set(.56,.585,.62);this.nose.material.uniforms.pal={value:pl};}this.stick=mk('stick');this.thr=mk('throttle');this.stick.position.set(0,-.66,-.44);this.thr.position.set(-.57,-.43,-.30);this.scene.add(this.main,this.nose,this.stick,this.thr);
    // the new ship's own hull, seen from the seat
    if(hero){const m=new THREE.ShaderMaterial({uniforms:{...this.U,tB:hero.tB,tO:hero.tO,tN:hero.tN,tE:hero.tE},vertexShader:`${HEROV}void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normal;t=tangent.xyz;b=tangent.w;v=uv;k=kind;gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`${AIR}${PAINT}uniform mat3 rot;uniform vec3 sl;${HEROF}void main(){vec3 alb,N,e;float ro,me,ao;hero(alb,ro,me,ao,N,e);vec3 V=normalize(-w);vec3 R=rot*reflect(-V,N),wn=rot*N;vec3 am=ambC*(.55+.45*wn.y)*1.2+horC*.10;for(int i=0;i<4;i++)am+=fC[i]*.05/(1.+distance(fP[i].xyz,cam)/fP[i].w);am+=vec3(.5,.6,.95)*bolt*.5;vec3 c=shadeM(alb,ro,me,N,V,sl,sunC,.30+.70*smoothstep(.15,.75,ao),ao*(.6+.4*ao),am,skyCol(R)*(.35+.65*smoothstep(-.3,.3,R.y)));gl_FragColor=vec4(c+e*.8,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});this.nose2=new THREE.Mesh(hero.nose,m);this.nose2.frustumCulled=false;this.nose2.position.set(0,-1.35-.14,2.2);}
    // three screens
    if(this.nose2)this.scene.add(this.nose2);this.scr=[];for(const [x,y,z,w,h,rz] of [[0,-.385,-.742,.235,.175,0],[-.305,-.392,-.722,.235,.165,.26],[.305,-.392,-.722,.235,.165,-.26]]){const c=document.createElement('canvas');c.width=256;c.height=w===.235&&h===.175?192:180;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({uniforms:{t:{value:t}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D t;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb;float s=.86+.14*sin(u.y*560.);gl_FragColor=vec4(c*1.25*s+vec3(.004,.010,.013),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.position.set(x,y,z+.004);m.rotation.order='YXZ';m.rotation.set(-.20,rz,0);this.scene.add(m);this.scr.push({c,x:c.getContext('2d'),t});}
    // the glass plate of the head-up display
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(.222,.12),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...airU,rot:{value:this.rot}},vertexShader:'varying vec2 u;varying vec3 v;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);v=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`${AIR}uniform mat3 rot;varying vec2 u;varying vec3 v;void main(){vec2 e=min(u,1.-u);float ed=smoothstep(.02,.0,min(e.x,e.y*.6));vec3 r=rot*reflect(normalize(v),normalize(vec3(0.,.3,1.)));gl_FragColor=vec4(skyCol(r)*.12+vec3(.2,.9,1.)*ed*.5,.10+ed*.35);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));gl.position.set(0,-.185,-.765);gl.rotation.x=-.28;gl.renderOrder=5;this.scene.add(gl);
    // swinging tag (lightweight soft-body method)
    const g=new THREE.PlaneGeometry(.026,.15,3,14).translate(0,-.075,0);this.sp=new Springs({at:[[0,-.05,0],[0,-.10,0],[0,-.15,0]],reach:.05,hz:1.15,zeta:.10,couple:.9,limit:.075,step:1/240,wind:{flutter:[.0025,0,.003],rate:9,lag:[0,1.2,0]}});this.sp.still=calm();g.setAttribute('aPin',new THREE.BufferAttribute(pinMask(g.attributes.position.array,(x,y)=>(-y/.15)**1.1),4));
    const c=document.createElement('canvas');c.width=52;c.height=300;const x=c.getContext('2d');x.fillStyle='#b81f16';x.fillRect(0,0,52,300);x.fillStyle='#f3ece0';x.save();x.translate(38,288);x.rotate(-Math.PI/2);x.font='bold 30px sans-serif';x.fillText('SKYWARD  VECTOR',0,0,272);x.restore();x.strokeStyle='#7c120c';x.lineWidth=3;x.strokeRect(2,2,48,296);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const tag=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...airU,t:{value:t},uSoftAt:{value:this.sp.rest},uSoftBy:{value:this.sp.out},sl:{value:this.sunL}},vertexShader:`attribute vec4 aPin;${softGLSL(3)}varying vec2 u;varying vec3 n;void main(){vec3 N=vec3(0.,0.,1.);vec3 p=soft(position,aPin,N);u=uv;n=mat3(modelMatrix)*N;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`${AIR}uniform sampler2D t;uniform vec3 sl;varying vec2 u;varying vec3 n;void main(){vec3 N=normalize(n);vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(c*(ambC*.5+sunC*(.16+.22*abs(dot(N,sl)))),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));tag.position.set(-.515,.215,-.60);tag.frustumCulled=false;this.scene.add(tag);this.tag=tag;this.lv=[0,0];this.tick=0;}
  classic(c){this.nose.visible=c||!this.nose2;if(this.nose2)this.nose2.visible=!c;}
  update(g,cam,dt,I){const p=g.p,c=this.cam;c.fov=cam.fov;c.aspect=cam.aspect;c.updateProjectionMatrix();const s=g.shake*g.shake,T=airU.T.value;c.position.set(Math.sin(T*47)*s*.008+p.vu*-.00005,Math.sin(T*53)*s*.008-p.vy*.00008,cl((p.sp-185)/77,-1,1)*.012);
    this.rot.setFromMatrix4(cam.matrixWorld);const m=this.rot.clone().transpose();this.sunL.copy(airU.sun.value).applyMatrix3(m);
    const dv=(p.vu-this.lv[0]),dh=(p.vy-this.lv[1]);this.lv=[p.vu,p.vy];this.sp.shove([cl(-dv*.02+p.roll*dt*-1.2,-.12,.12),cl(-dh*.006,-.05,.05),cl(s*.05,-.05,.05)]);this.sp.advance(dt);this.stick.rotation.set((I.ay||0)*-.16,0,(I.ax||0)*-.2);this.thr.position.z=-.30-cl((p.sp-185)/77,-.8,1)*.06;
    this.screens(g,dt);}
  shadow(R){if(!this.rt)return;const s=this.sc;s.position.copy(this.sunL).multiplyScalar(4).add(new THREE.Vector3(0,0,-.35));s.lookAt(0,0,-.35);s.updateMatrixWorld();this.sm.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse);const hid=[this.nose,...this.scene.children.slice(4)].filter(o=>o.visible);hid.forEach(o=>o.visible=false);this.U.tS.value=null;this.scene.overrideMaterial=this.dm;const t=R.getRenderTarget();R.setRenderTarget(this.rt);R.clear();R.render(this.scene,s);R.setRenderTarget(t);this.scene.overrideMaterial=null;hid.forEach(o=>o.visible=true);this.scene.traverse(o=>{if(o.material?.uniforms?.tS)o.material.uniforms.tS.value=this.rt.depthTexture;});}
  screens(g,dt){this.tick+=dt;if(this.n===undefined){for(this.n=0;this.n<3;this.n++)this.page(g);this.n=0;}if(this.tick<.085)return;this.tick=0;this.n=(this.n+1)%3;this.page(g);}
  page(g){const s=this.scr[this.n],x=s.x,W=s.c.width,H=s.c.height,p=g.p,C='#57e6f2',D='#1d5d6b',O='#ff9a3d';x.fillStyle='#03090c';x.fillRect(0,0,W,H);x.lineWidth=2;x.font='600 15px ui-monospace,monospace';x.textAlign='left';
    if(this.n===0){ // the channel ahead, from above
      const S=.105,cx=W/2,cy=H-22;x.strokeStyle=D;for(const r of [50,100,150]){x.beginPath();x.arc(cx,cy,r,Math.PI,0);x.stroke();}const ct=Math.cos(p.t),sn=Math.sin(p.t),to=(X,Z)=>{const dx=X-p.x,dz=Z-p.z;return [cx+(dx*ct+dz*sn)*S,cy+(-dx*sn+dz*ct)*S];};
      x.strokeStyle='#2f9fb0';for(const sd of [-1,1]){x.beginPath();for(let d=-100;d<=1500;d+=60){const sN=p.s+d;if(sN<0)continue;const o=g.R.pos(sN,sd*Math.min(g.R.half(sN),330)),q=to(o.x,o.z);d===-100?x.moveTo(...q):x.lineTo(...q);}x.stroke();}
      for(const t of g.targets){if(!t.alive)continue;const q=to(t.x,t.z);if(q[1]<4||q[1]>H||q[0]<0||q[0]>W)continue;x.fillStyle=t.boss?'#ffd23d':O;x.fillRect(q[0]-3,q[1]-3,6,6);}x.fillStyle='#ff5548';for(const e of g.enemies){const q=to(e.x,e.z);x.beginPath();x.moveTo(q[0],q[1]+5);x.lineTo(q[0]-5,q[1]-4);x.lineTo(q[0]+5,q[1]-4);x.fill();}x.fillStyle=C;x.beginPath();x.moveTo(cx,cy-9);x.lineTo(cx-7,cy+7);x.lineTo(cx+7,cy+7);x.fill();x.fillText('SCAN',8,18);}
    else if(this.n===1){x.fillStyle=C;x.fillText('SHIP',8,18);const bar=(y,l,v,c)=>{x.fillStyle=D;x.fillRect(74,y,170,14);x.fillStyle=c;x.fillRect(74,y,170*cl(v,0,1),14);x.fillStyle='#bff3f7';x.fillText(l,8,y+13);};bar(38,'HULL',p.hull/100,p.hull<35?'#ff4b3a':'#57e6a2');bar(62,'SHLD',p.shield/100,C);bar(86,'PWR',(p.sp-120)/142,O);x.fillStyle=C;x.fillText('GUNS  MK '+g.weapon,8,128);x.fillText('BOMBS MK '+g.bombLv,8,148);for(let i=0;i<g.lives;i++){x.beginPath();x.moveTo(150+i*15,160);x.lineTo(156+i*15,172);x.lineTo(144+i*15,172);x.fill();}x.fillText('SHIPS',74,172);}
    else{x.fillStyle=C;x.fillText('TARGET',8,18);const t=g.mark.lock;if(t){x.strokeStyle=O;x.strokeRect(70,34,116,84);x.fillStyle=O;x.font='700 19px ui-monospace,monospace';x.textAlign='center';x.fillText(t.kind.replace(/([A-Z])/g,' $1').toUpperCase(),128,72);x.fillText(Math.round(g.mark.d)+' M',128,98);x.textAlign='left';x.font='600 15px ui-monospace,monospace';x.fillText('DROP',108,142);}else{x.fillStyle=D;x.fillText('NO LOCK',94,82);}const [a,b]=g.goals;x.fillStyle=C;x.fillText('BASES '+a+'/'+b,8,172);}
    s.t.needsUpdate=true;}
  dispose(){this.rt?.dispose();this.scr.forEach(s=>s.t.dispose());this.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
}
