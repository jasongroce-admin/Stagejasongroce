// Puts a sector on the screen: land, sky, woods, buildings, craft, the fortress and your own ship.
import * as THREE from 'three';
import {AIR,SURF,airU,quality} from './air.js';
import {Batch,hullTex,GEO} from './models.js';
import {Hero} from './hero.js';
import {Sky,Clouds,Water,Weather} from './sky.js';
import {Trees} from './trees.js';
import {FX} from './fx.js?v=tracers1';
import {Springs,softGLSL,pinMask,calm} from './softbody.js';
import {cl,sm,mix,BS} from './game.js';
const M=new THREE.Matrix4(),M2=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),V=new THREE.Vector3(),S=new THREE.Vector3(),R=Math.random;
const mat=(x,y,z,ry=0,s=1,rx=0,rz=0)=>{E.set(rx,ry,rz);return M.compose(V.set(x,y,z),Q.setFromEuler(E),S.setScalar(s));};
const CAP={turretBase:50,turretHead:40,batteryHead:30,bunker:12,dishBase:12,dish:12,mast:12,sphere:30,tank:30,pipes:16,hangar:10,dome:14,cooler:14,crates:16,block:20,gate:4,span:26,pier:26,barge:8,rig:5,wall:16,bastion:8,pylon:6,keep:1,reactor:1,shutter:6,pole:8,diamond:6,rock1:30,scout:18,swoop:18,interceptor:18,disc:18,lancer:6};
const GROUND=new Set(['turretBase','turretHead','batteryHead','bunker','dishBase','dish','mast','sphere','tank','pipes','hangar','dome','cooler','crates','block','gate','pylon','pole','keep','bastion','wall']);
export class World{
  constructor(L,terr,puff,tx,hero){this.L=L;this.classic=!hero;this.T=terr;this.scene=new THREE.Scene();const rt=terr.info.route,route=v=>{const f=Math.max(0,Math.min(rt.length-1.001,v/96)),i=Math.floor(f);return rt[i]+(rt[i+1]-rt[i])*(f-i);};
    this.sky=new Sky(L);this.scene.add(this.sky.mesh,terr.group);this.clouds=new Clouds(L,puff,terr,route);this.scene.add(this.clouds.mesh);if(L.water){this.water=new Water(L,terr);this.scene.add(this.water.mesh);}this.weather=new Weather(L.weather);this.scene.add(this.weather.mesh);this.trees=new Trees(L,terr,route);this.scene.add(this.trees.group);
    this.B={};for(const k in CAP){this.B[k]=new Batch(k,CAP[k],L,terr,tx,{ground:GROUND.has(k)});this.scene.add(this.B[k].group);}for(const k of ['hero','flapL','flapR']){this.B[k]=new Batch(k,1,L,terr,tx,{hero:1,scale:1/6.5});this.B[k].mesh.material.uniforms.pal.value[0].set(.47,.50,.54);this.B[k].mesh.material.uniforms.glowC.value.set(.35,.75,1.25);this.scene.add(this.B[k].group);}
    this.fx=new FX(puff);this.scene.add(this.fx.group);this.plumes();this.flags();this.tips=[[],[]];if(hero){this.hero=new Hero(L,terr,hero);this.scene.add(this.hero.group);}this.heroOn=true;this.smoke=0;this.bolt=3;this.trail=0;}
  plumes(){const g=new THREE.CylinderGeometry(1,.30,1,20,12,true);g.rotateX(Math.PI/2);g.translate(0,0,.5);const g2=new THREE.CylinderGeometry(.34,.98,1,24,12,true).rotateX(Math.PI/2).translate(0,0,.5);this.plV=[g,g2];this.pl=[];this.plG=new THREE.Group();this.pU={thr:{value:.5},v2:{value:0},...airU};const m=new THREE.ShaderMaterial({uniforms:this.pU,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=vec2(uv.x,position.z);vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:`uniform float thr,T,v2;uniform sampler2D tNoise;varying vec2 u;varying vec3 n,v;void main(){float z=u.y;float f=abs(dot(normalize(n),normalize(v)));float nn=texture2D(tNoise,vec2(u.x*1.,z*.5-T*3.)).r;float d=.62+.38*cos(z*34.-T*2.);float a=pow(f,1.6)*pow(max(1.-z,0.),1.5)*(.55+.9*nn)*mix(1.,d,.65*(1.-z));vec3 c=mix(vec3(.10,.55,1.9),mix(vec3(1.5,2.1,2.8),vec3(1.5,2.3,3.1),v2),pow(max(1.-z,0.),mix(5.,7.,v2))*f);gl_FragColor=vec4(c*a*(1.7+2.2*thr)*(1.+.15*v2),v2*min(a*2.6,.85));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
    for(const [x,y,z,r] of [[-2.15,.1,6.75,.66],[2.15,.1,6.75,.66],[0,.12,7.35,.62]])for(const k of [1,.55]){const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.userData=[r*k,k];q.frustumCulled=false;q.renderOrder=29;this.pl.push(q);this.plG.add(q);}this.scene.add(this.plG);}
  flags(){const g0=new THREE.PlaneGeometry(13,7.5,18,8).translate(6.5,0,0),at=[];for(const y of [-2,2])for(let i=0;i<5;i++)at.push([1.5+i*2.6,y,0]);this.sp=new Springs({at,reach:3,hz:1.3,zeta:.14,couple:.3,limit:2.6,step:1/120,wind:{push:[-.4,-.5,.5],flutter:[.2,.5,3.2],rate:7,lag:[.085,.02,0]}});this.sp.still=calm();
    const g=new THREE.InstancedBufferGeometry();g.index=g0.index;for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.setAttribute('aPin',new THREE.BufferAttribute(pinMask(g0.attributes.position.array,x=>(x/11)**.75),4));this.fI=new THREE.InstancedBufferAttribute(new Float32Array(8*4),4);g.setAttribute('a',this.fI);g.instanceCount=0;this.fG=g;
    const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...airU,uSoftAt:{value:this.sp.rest},uSoftBy:{value:this.sp.out},c1:{value:new THREE.Vector3(...this.L.accent)},c2:{value:new THREE.Vector3(...this.L.glowC)}},vertexShader:`attribute vec4 aPin,a;${softGLSL(this.sp.n)}varying vec3 n,w;varying vec2 u;void main(){vec3 N=vec3(0.,0.,1.);vec3 p=soft(position,aPin,N);float c=cos(a.w),s=sin(a.w);mat3 r=mat3(c,0.,-s,0.,1.,0.,s,0.,c);w=a.xyz+r*p*1.25;n=r*N;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`${AIR}${SURF}uniform vec3 c1,c2;varying vec3 n,w;varying vec2 u;void main(){vec3 N=normalize(n);vec3 V=normalize(cam-w);if(dot(N,V)<0.)N=-N;vec2 p=(u-.5)*vec2(1.73,1.);float d=abs(p.x)+abs(p.y);vec3 c=c1*.55;c=mix(c,vec3(.02),step(.30,d)*step(d,.40));c=mix(c,c2*.9,step(d,.17));c=mix(c,vec3(.03),step(.455,abs(u.y-.5)));vec3 l=c*(sunC*(max(dot(N,sun),0.)*.8+max(dot(-N,sun),0.)*.35)+ambC+flashes(w,N));gl_FragColor=vec4(haze(l,w),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const q=new THREE.Mesh(g,m);q.frustumCulled=false;this.scene.add(q);}
  // what the rules report, as pictures
  event(k,d,g){const f=this.fx,p=g.p,c=this.L.glowC,hot=[1,1,1];
    if(k==='airkill'){const s={scout:10,swoop:13,interceptor:12,disc:13,lancer:21}[d.k];f.boom(d.x,d.y,d.z,s,{vx:p.fx*60,vz:p.fz*70});for(let i=0;i<3;i++)f.add(1,d.x,d.y,d.z,s*.5,1.6,{vx:(R()-.5)*50,vy:20*R(),vz:(R()-.5)*50+p.fz*80,g:14,gr:9,c:[.2,.19,.19],a:.7});}
    else if(k==='blast'){if(d.wet)f.splash(d.x,d.y,d.z,26);else f.boom(d.x,d.y,d.z,22,{ground:1,dust:this.L.shore.map(v=>v*1.1)});}
    else if(k==='gkill'){const s={sphere:36,tank:30,reactor:90,pylon:44,rig:46,hangar:38,dome:42,cooler:36,bunker:32}[d.kind]||24;f.boom(d.x,d.y+6,d.z,s,{ground:1,dust:this.L.shore});if(s>34)for(let i=0;i<4;i++)f.add(0,d.x+(R()-.5)*s,d.y+8+R()*s*.6,d.z+(R()-.5)*s,s*.5,1.4,{vy:22,gr:16,dl:.12+R()*.35});}
    else if(k==='bosskill'){this.end=0;this.endN=0;}else if(k==='spark')f.sparks(d.x,d.y,d.z,2,[5,3.2,1.2],26);
    else if(k==='ehit'){f.sparks(d.x,d.y,d.z,4,[6,4,1.6],40,p.fz*80);}else if(k==='efire'){f.add(4,d.x,d.y,d.z,d.c?9:6,.20,{c:[5,1.65,.26],dr:0});}
    else if(k==='shot'){const s=g.shots[g.shots.length-1];if(s)f.add(4,s.x,s.y,s.z,3.4,.14,{c:[.55,2.5,4.4],dr:0});}
    else if(k==='bossfire')f.add(4,d.x,d.y+60,d.z,60,.3,{c:c.map(v=>v*4),dr:0});else if(k==='scrape'){const s=Math.cos(p.t)*-d.d*9,z=Math.sin(p.t)*-d.d*9;f.sparks(p.x+s,p.y,p.z+z,16,[8,4.5,1.4],60,p.fz*p.sp*.7);for(let i=0;i<4;i++)f.add(5,p.x+s,p.y,p.z+z,5,.8,{vx:p.fx*p.sp*.5,vz:p.fz*p.sp*.5,gr:12,c:this.L.rock,a:.6});}
    else if(k==='down'){f.boom(p.x,p.y,p.z,16,{vz:p.fz*120});}else if(k==='pick')f.add(4,p.x+p.fx*12,p.y,p.z+p.fz*12,9,.28,{c:[.25,1.3,1.7],dr:0});}
  draw(g,cam,dt,o){const B=this.B,L=this.L,p=g.p,T=airU.T.value,fx=this.fx;for(const k in B)B[k].start();const far=quality.key==='light'?2400:3400;
    const see=(x,z,r=far)=>{const dx=x-cam.position.x,dz=z-cam.position.z;return dx*dx+dz*dz<r*r&&dx*o.fx+dz*o.fz>-260;};
    const putT=t=>{if(!see(t.x,t.z))return;const b=t.dead?1:0,y=t.dead&&!['reactor','span'].includes(t.kind)?t.y-Math.min(2.2,t.dt*2):t.y,gl=t.dead?0:1,f=t.flash||0,s=t.sc,gy=t.y;const P=(k,m,q=gy)=>B[k].put(m,gl,b,q,f);
      if(t.kind==='turret'||t.kind==='battery'){if(!t.bare)P('turretBase',mat(t.x,y,t.z,t.ry,s));const rc=(t.rec||0)*1.3,ty=y+(t.bare?0:4.2*s);P(t.kind==='turret'?'turretHead':'batteryHead',mat(t.x-Math.sin(t.yaw)*rc,ty,t.z-Math.cos(t.yaw)*rc,t.yaw,s,t.dead?.28:-cl(t.pit||.15,-.1,.7)*.8));}
      else if(t.kind==='dish'){P('dishBase',mat(t.x,y,t.z,t.ry,s));P('dish',mat(t.x,y+12*s,t.z,t.dead?t.ry:t.ry+T*.5,s,t.dead?.5:0));}
      else if(t.kind==='span'){if(t.dead){const q=t.dt;P('span',mat(t.x,y-30*q*q*.5,t.z,t.ry,1,q*.25,q*.35),-999);}else P('span',mat(t.x,y,t.z,t.ry,1),-999);}
      else if(t.kind==='reactor')P('reactor',mat(t.x,y-14*BS,t.z,0,BS),-999);else if(t.kind==='barge'){if(t.dead)P('barge',mat(t.x,-Math.min(9,t.dt*2.2),t.z,t.ry,s,-.1-Math.min(.35,t.dt*.1),.2),-999);else P('barge',mat(t.x,Math.sin(T*.9+t.x)*.35,t.z,t.ry,s),-999);}
      else if(t.kind==='mast'&&t.dead)P('mast',mat(t.x,y,t.z,t.ry,s,Math.min(1.35,t.dt*t.dt*.9)));else if(B[t.kind])P(t.kind,mat(t.x,y,t.z,t.ry,s),t.kind==='rig'||t.kind==='pier'?-999:gy);};
    for(const t of g.targets)putT(t);for(const t of g.deco)putT(t);
    for(const s of g.solids)if(s.k==='gate'&&see(s.x,s.z))B.gate.put(mat(s.x,s.y,s.z,s.ry),1,0,-999);
    // lasting smoke and fire over wrecks
    this.smoke-=dt;if(this.smoke<=0){this.smoke=.07;const w=g.targets.filter(t=>t.dead&&t.dt<26&&t.kind!=='span'&&see(t.x,t.z,1500));for(let i=0;i<Math.min(3,w.length);i++){const t=w[Math.floor(R()*w.length)];fx.add(1,t.x+(R()-.5)*t.r*.6,t.y+6,t.z+(R()-.5)*t.r*.6,8+t.r*.25,3.2,{vy:20,vx:5,gr:9,dr:.25,c:[.13,.125,.12],a:.8});if(R()<.5)fx.add(0,t.x+(R()-.5)*t.r*.7,t.y+4,t.z+(R()-.5)*t.r*.7,5+t.r*.2,.9,{vy:13,gr:3});}
      if(g.B.dead)for(let i=0;i<2;i++){const a=R()*6.28,r=R()*150;fx.add(1,g.B.x+Math.sin(a)*r,g.B.y+30+R()*50,g.B.z+Math.cos(a)*r,45,4,{vy:42,vx:14,gr:26,dr:.1,c:[.15,.14,.13],a:.85});}
      const c=g.targets.filter(t=>t.alive&&t.kind==='cooler'&&see(t.x,t.z,1800));if(c.length){const t=c[Math.floor(R()*c.length)];fx.add(1,t.x,t.y+27*t.sc,t.z,8,3.4,{vy:15,vx:7,gr:6,dr:.1,c:[1.5,1.5,1.5],a:.45});}}
    // the fortress
    const b=g.B;if(see(b.x,b.z,quality.far*.95)){const n=b.dead,bu=n?1:0,gl=n?0:1;const y=b.y;if(b.wall)for(let i=0;i<16;i++)B.wall.put(mat(b.x,y,b.z,-i/16*Math.PI*2,BS),gl,bu*.8,y);if(b.wall)for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;B.bastion.put(mat(b.x+Math.sin(a)*284*BS,y,b.z-Math.cos(a)*284*BS,-a,BS),gl,bu*.8,y);}
      B.keep.put(mat(b.x,y,b.z,.26,BS),gl*(.8+.25*Math.sin(T*2.2)),bu,y);const op=sm(0,1,b.open);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;E.set(0,a,0);Q.setFromEuler(E);M.compose(V.set(b.x,y+14*BS,b.z),Q,S.setScalar(BS));M2.makeTranslation(27+op*3,12,0);M.multiply(M2);M2.makeRotationZ(-op*1.9);M.multiply(M2);M2.makeTranslation(-27,-12,0);M.multiply(M2);if(!n)B.shutter.put(M,1,0,-999);}
      let c=0;for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2,r=(b.wall?262:232)*BS,x=b.x+Math.sin(a)*r,z=b.z-Math.cos(a)*r,py=y+(b.wall?45*BS:0);B.pole.put(mat(x,py,z),1,0,-999);if(!n){this.fI.setXYZW(c++,x,py+27,z,-.9);}}this.fG.instanceCount=c;this.fI.needsUpdate=true;}else this.fG.instanceCount=0;
    if(this.fG.instanceCount)this.sp.advance(dt);
    // shield beams from pylons to the keep
    fx.startBolts();const gc=L.glowC.map(v=>v*1.6);for(const t of b.parts)if(t.alive&&see(t.x,t.z,3000)){const dx=b.x-t.x,dy=46,dz=b.z-t.z,l=Math.hypot(dx,dy,dz);fx.bolt(t.x+dx/2,t.y+62*BS+dy/2,t.z+dz/2,dx/l,dy/l,dz/l,l/2,1.6+.5*Math.sin(T*9+t.x),gc);}
    for(const e of g.enemies){if(!e.x)continue;const face=e.mode==='pass'?Math.PI-e.head:-e.head+(e.ds>0&&e.mode==='hold'?Math.PI:0),sc=({scout:1.5,swoop:1.7,interceptor:1.45,disc:1.5,lancer:1.75})[e.k];const back=e.mode!=='pass'&&!(e.mode==='hold'&&e.ds>0);B[e.k].put(mat(e.x,e.y,e.z,face+(e.k==='disc'?T*2.4:0),sc,0,back?e.bank:-e.bank),1,0,-9999,e.flash*.8);if(R()<dt*22&&e.d<900&&L.id!=='moon'){}}
    for(const d of g.drops){const q=g.R.pos(d.s,d.u);d.x=q.x;d.z=q.z;B.diamond.put(mat(q.x,d.y+Math.sin(T*2)*2,q.z,T*1.8,1.9),1.2);if(R()<dt*8)fx.sparks(q.x,d.y,q.z,1,[1,5,7],14);}
    // shots
    for(const s of g.shots){const v=Math.hypot(s.vx,s.vy,s.vz);if(v>0)fx.bolt(s.x,s.y,s.z,s.vx/v,s.vy/v,s.vz/v,15,.9,g.weapon===3?[.48,2.4,2.0]:[.22,1.7,3.4],1);}
    for(const s of g.foe){const v=Math.hypot(s.vx,s.vy,s.vz);if(v>0)fx.bolt(s.x,s.y,s.z,s.vx/v,s.vy/v,s.vz/v,s.c===1?10:8,s.c===2?2.1:1.7,[3.8,1.05,.18],2);}
    for(const s of g.bombs){const dx=s.x-(s.px??s.x),dy=s.y-(s.py??s.y),dz=s.z-(s.pz??s.z),l=Math.hypot(dx,dy,dz)||1;fx.bolt(s.x,s.y,s.z,dx/l,dy/l,dz/l,2.8,1.1,[3,1.7,.5]);if(R()<dt*50)fx.add(1,s.x,s.y,s.z,1.6,.7,{gr:5,c:[.9,.9,.9],a:.5,dr:0});}
    // your ship
    const dead=g.state==='over',vis=this.heroOn&&!dead&&!(p.inv>0&&p.inv<3&&g.down<=0&&g.t>3&&Math.sin(T*26)>.3);const h=-(p.t+p.yaw);E.set(p.pitch,h,p.roll,'YXZ');Q.setFromEuler(E);M.compose(V.set(p.x,p.y,p.z),Q,S.setScalar(1));this.ship??=new THREE.Matrix4();this.ship.copy(M);
    const v2=this.hero&&!this.classic;if(this.hero&&!(vis&&v2))this.hero.hide();if(vis&&v2)this.hero.put(M,.9+.3*p.boost,p.boost,-cl(p.vy/66,-1,1)*.45,cl(p.vu/112,-1,1)*.55);else if(vis){B.hero.put(M,.9+.3*p.boost,0,-9999,0);const a=cl(p.vu/112,-1,1)*.55,e=-cl(p.vy/66,-1,1)*.45;for(const [k,s] of [['flapL',-1],['flapR',1]]){M2.makeRotationX(e+a*s);M2.setPosition(s*5.7,-.04,4.65);M2.premultiply(M);B[k].put(M2,1);}}
    const th=cl((p.sp-120)/140,0,1);p.boost+=(th-p.boost)*Math.min(1,dt*6);this.pU.thr.value=p.boost;this.pU.v2.value=v2?1:0;this.plG.visible=vis;if(vis){this.plG.matrixAutoUpdate=false;this.plG.matrix.copy(M);this.plG.matrixWorldNeedsUpdate=true;const fl=.94+.06*Math.sin(T*71);for(const q of this.pl){const [r,k]=q.userData;q.geometry=this.plV[v2?1:0];q.scale.set(r,r,(4.5+p.boost*9.5)*(k<1?.6:1)*fl);}}
    // air torn off the wing tips in hard turns
    this.trail-=dt;const pull=cl((Math.abs(p.roll)-.35)*1.8+p.boost*.25,0,1);for(const s of [0,1]){const t=this.tips[s];for(const q of t)q[3]+=dt;V.set((s?1:-1)*10,v2?-.5:0,v2?5.9:5.4).applyMatrix4(M);if(this.trail<=0)t.unshift([V.x,V.y,V.z,0,vis&&L.id!=='moon'?pull:0]);while(t.length&&t[t.length-1][3]>.55)t.pop();let a=[V.x,V.y,V.z,0,pull];if(vis)for(const q of t){const dx=a[0]-q[0],dy=a[1]-q[1],dz=a[2]-q[2],l=Math.hypot(dx,dy,dz);if(l>.3&&l<40){const k=q[4]*(1-q[3]/.55)*.20;if(k>.01)fx.bolt((a[0]+q[0])/2,(a[1]+q[1])/2,(a[2]+q[2])/2,dx/l,dy/l,dz/l,l/2,.16+q[3]*.7,[k,k*1.05,k*1.15]);}a=q;}}if(this.trail<=0)this.trail=.03;
    if(p.hull<35&&vis&&R()<dt*26)fx.add(1,p.x+(R()-.5)*3,p.y,p.z+(R()-.5)*3,1.6,.9,{vx:p.fx*p.sp*.75,vz:p.fz*p.sp*.75,gr:7,dr:0,c:[.16,.15,.15],a:.55});
    // river spray when you skim it
    if(vis&&p.clear<26&&L.water&&!L.water.lava&&this.T.height(p.x,p.z)<-.5&&R()<dt*50){const s=R()<.5?-1:1;fx.add(5,p.x-p.fz*s*6-p.fx*8,1,p.z+p.fx*s*6-p.fz*8,2.4,.9,{vx:-p.fz*s*13,vz:p.fx*s*13,vy:12,g:22,gr:8,dr:.4,c:[1.1,1.2,1.3],a:.5});}
    if(this.end!==undefined&&this.end<6){this.end+=dt;const n=Math.floor(this.end*9);while(this.endN<n&&this.end<4.6){this.endN++;const a=R()*6.28,r=R()*(40+this.end*60);fx.boom(b.x+Math.sin(a)*r,b.y+10+R()*90*(1-r/320),b.z+Math.cos(a)*r,36+R()*40,{ground:R()<.4,dust:L.shore});}if(this.end>1.1&&!this.big){this.big=1;fx.boom(b.x,b.y+40,b.z,150,{ground:1,dust:L.shore});fx.light(b.x,b.y+150,b.z,[2.6,1.3,.5],700,2.2);fx.add(3,b.x,b.y+30,b.z,60,2.2,{gr:420,c:[6,3.6,1.8],r:0,w:0,dr:0,a:1});}}
    if(L.id==='storm'){this.bolt-=dt;if(this.bolt<=0){this.bolt=3+R()*6;this.bl=1;this.onBolt?.();const a=p.t+(R()-.5)*1.5,d=1500+R()*1800,x0=p.x+Math.sin(a)*d,z0=p.z-Math.cos(a)*d;let q=[x0,900,z0];this.zig=[];for(let i=1;i<=14;i++){const n=[x0+(R()-.5)*130,900-i*62,z0+(R()-.5)*130];this.zig.push([q,n]);q=n;}}this.bl=Math.max(0,(this.bl||0)-dt*3.2);airU.bolt.value=this.bl*(.6+.4*Math.sin(T*90))*.8;if(this.bl>.25&&this.zig)for(const [a,c] of this.zig){const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],l=Math.hypot(dx,dy,dz);fx.bolt((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,dx/l,dy/l,dz/l,l/2,4,[5,5.6,8]);}}
    for(const k in B)B[k].end();fx.fw=[o.fx,o.fz];fx.update(dt);this.weather.U.vel.value.set(-(o.vx||0),-(o.vy||0),-(o.vz||0));this.T.update(cam);this.trees.update(cam,dt,g.p.s>g.R.end-1500?0:1);}
  dispose(){this.T.dispose();this.trees.dispose();for(const k in this.B)this.B[k].dispose();this.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
}
