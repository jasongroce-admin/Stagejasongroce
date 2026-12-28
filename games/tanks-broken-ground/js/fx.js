// Fire, smoke, dust, sparks, flashes. One instanced draw for every particle.
import * as THREE from 'three';
import {rand,clamp,lerp,fbm,smooth} from './core.js';
import {GFX} from './gfx.js';
// Smoke that takes light properly. Four small clouds are modelled in 3D when the game loads, and each one is lit from
// six sides: right, top, back, left, bottom and front. The shader then blends those by where the sun really is.
const h3=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1440662683);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const n3=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=x-X,g=y-Y,h=z-Z,u=f*f*(3-2*f),v=g*g*(3-2*g),w=h*h*(3-2*h);return lerp(lerp(lerp(h3(X,Y,Z),h3(X+1,Y,Z),u),lerp(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),lerp(lerp(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),lerp(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w);};
const puffs=()=>{const S=64,Z=20,N=S*2,A=new Uint8Array(N*N*4),B=new Uint8Array(N*N*4),D=new Float32Array(S*S*Z),T=[0,1,2,3,4,5].map(()=>new Float32Array(S*S*Z)),at=(x,y,z)=>(z*S+y)*S+x,kx=2.6/S*7,kz=2.6/Z*7;
  for(let q=0;q<4;q++){for(let z=0;z<Z;z++)for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=(x+.5)/S*2-1,v=(y+.5)/S*2-1,w=(z+.5)/Z*2-1,r=Math.hypot(u,v,w*.95);if(r>1){D[at(x,y,z)]=0;continue;}const o=q*17,n=n3(u*2.1+o+9,v*2.1+9,w*2.1+9)*.55+n3(u*4.6+o,v*4.6+31,w*4.6)*.29+n3(u*10+o,v*10,w*10+7)*.16;D[at(x,y,z)]=clamp((1-r-(1-n)*.78+.16)*3.4)*smooth(1,.8,Math.hypot(u,v));}
    // How much light is left at every point when it comes in along each axis.
    const run=(t,n,m,l,ix,k)=>{for(let a=0;a<m;a++)for(let b=0;b<l;b++){let s=0;for(let i=0;i<n;i++){const j=ix(i,a,b);T[t][j]=Math.exp(-s*k);s+=D[j];}}};
    run(0,S,S,Z,(i,a,b)=>at(S-1-i,a,b),kx);run(3,S,S,Z,(i,a,b)=>at(i,a,b),kx);run(1,S,S,Z,(i,a,b)=>at(a,S-1-i,b),kx);run(4,S,S,Z,(i,a,b)=>at(a,i,b),kx);run(5,Z,S,S,(i,a,b)=>at(a,b,Z-1-i),kz);run(2,Z,S,S,(i,a,b)=>at(a,b,i),kz);
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){const L=[0,0,0,0,0,0];let see=1,al=0;for(let z=Z-1;z>=0;z--){const j=at(x,y,z),d=D[j];if(!d)continue;const t=1-Math.exp(-d*kz),g=see*t;for(let k=0;k<6;k++)L[k]+=g*T[k][j];al+=g;see*=1-t;}
      const i=((y+(q>>1)*S)*N+x+(q&1)*S)*4,n=al||1;for(let k=0;k<3;k++){A[i+k]=255*clamp(L[k]/n);B[i+k]=255*clamp(L[k+3]/n);}A[i+3]=255*clamp(al);B[i+3]=255*clamp(n3(x*.23+q*9,y*.23,3)*.6+n3(x*.5,y*.5+q*9,8)*.4);}}
  return[A,B].map(d=>{const t=new THREE.DataTexture(d,N,N);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;});};
export class FX{
  constructor(scene,ter,low){this.ter=ter;this.N=low?900:1700;this.cap=this.N;this.p=[];this.low=low;this.waves=[];this.later=[];this.pend=[];this.scene=scene;const N=this.N;
    const quads=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;
      const A=(n,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a;};return[g,[A('aP',4),A('aC',4),A('aM',4),A('aV',3)]];};
    // Two sets: soft puffs, and small sharp bits.
    const[g,B0]=quads(),[gf,B1]=quads();this.sets=[B0,B1];this.gf=gf;
    const[pA,pB]=puffs(),V3=()=>[0,1,2].map(()=>new THREE.Vector3());this.u={t:{value:pA},t2:{value:pB},tD:{value:null},uRes:{value:new THREE.Vector2(1,1)},uNF:{value:new THREE.Vector2(1,1500)},uLP:{value:V3()},uLC:{value:V3()},uSun:{value:new THREE.Vector3()},uSunC:{value:new THREE.Color()},uAmb:{value:new THREE.Color()},uFog:{value:new THREE.Color()},uFd:{value:0}};
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      // aM: rotation, puff variant, heat, stretch
      vertexShader:`attribute vec4 aP,aC,aM;attribute vec3 aV;uniform vec3 uSun,uLP[3],uLC[3];varying vec3 vL;varying float vW;varying vec2 vR;varying vec2 vU,vQ;varying vec4 vC;varying vec2 vM;varying vec3 vS;varying float vD;
      void main(){vec4 mv=viewMatrix*vec4(aP.xyz,1.);float c=cos(aM.x),s=sin(aM.x);vec2 q=position.xy;vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c);
      if(aM.w>0.){vec3 v=(viewMatrix*vec4(aV,0.)).xyz;vec2 d=length(v.xy)>.01?normalize(v.xy):vec2(0.,1.);r=d*q.y*(1.+aM.w*length(v.xy))+vec2(-d.y,d.x)*q.x;}
      mv.xy+=r*aP.w;mv.z+=aP.w*.35;vQ=q;vU=(q*.5+.5)*.5+vec2(mod(aM.y,2.),floor(aM.y/2.))*.5;vC=aC;vM=aM.zw;vec3 sv=(viewMatrix*vec4(uSun,0.)).xyz;vS=vec3(sv.x*c+sv.y*s,-sv.x*s+sv.y*c,sv.z);vD=-mv.z;vW=aP.w;vR=vec2(c,s);vL=vec3(0.);for(int i=0;i<3;i++){vec3 d=uLP[i]-aP.xyz;vL+=uLC[i]/(dot(d,d)+7.);}vL=min(vL*.2,vec3(5.));if(aP.w>2.8&&aM.z<.05)vC.a*=smoothstep(1.5,aP.w*2.2,vD);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform sampler2D t,t2,tD;uniform vec2 uRes,uNF;varying vec3 vL;varying float vW;varying vec2 vR;uniform vec3 uSunC,uAmb,uFog;uniform float uFd;varying vec2 vU,vQ;varying vec4 vC;varying vec2 vM;varying vec3 vS;varying float vD;
      ${GFX.fire?`// From dull red through orange to straw yellow; only the very heart is close to white.
      vec3 heat(float h){h=clamp(h,0.,1.9);return vec3(.85,.13,.015)*smoothstep(.08,.55,h)*1.1+vec3(1.3,.5,.07)*smoothstep(.45,1.05,h)*1.5+vec3(1.1,.85,.4)*smoothstep(1.,1.8,h)*2.4;}`:''}
      vec3 heat${GFX.fire?'Old':''}(float h){return vec3(1.,.36,.07)*smoothstep(0.,.5,h)*1.7+vec3(1.1,.5,.12)*smoothstep(.5,1.1,h)*1.9+vec3(1.,.88,.62)*smoothstep(1.05,1.75,h)*5.;}
      void main(){vec3 c;float a;
      // Fade out where the puff meets the ground or a wall, so there is no hard line.
      float zb=texture2D(tD,gl_FragCoord.xy/uRes).r*2.-1.,sz=2.*uNF.x*uNF.y/(uNF.y+uNF.x-zb*(uNF.y-uNF.x)),soft=clamp((sz-vD)/max(vW*.7,.12),0.,1.);if(soft<=0.)discard;
      if(vM.y>0.){float k=smoothstep(1.,.1,length(vQ));a=k*vC.a;c=vC.rgb*1.2+heat(vM.x);}
      else{vec4 x=texture2D(t,vU),y=texture2D(t2,vU);a=clamp(x.a*1.12-(1.-y.a)*.22*(1.-x.a),0.,1.)*vC.a*soft;float r2=min(dot(vQ,vQ),1.);
      vec3 w=vS*vS;float l=w.x*(vS.x>0.?x.r:y.r)+w.y*(vS.y>0.?x.g:y.g)+w.z*(vS.z>0.?y.b:x.b);
      // Light that has bounced around inside: sky from above, a little from everywhere else.
      vec2 up=vec2(vR.y,vR.x);float am=.45*(x.r+y.r+x.g+y.g+x.b+y.b)/6.+.55*(up.x*up.x*(up.x>0.?x.r:y.r)+up.y*up.y*(up.y>0.?x.g:y.g));
      c=vC.rgb*(uAmb*(.42+1.05*am)+uSunC*(l*1.12+.04)+vL*(.35+.65*y.b));
      ${GFX.fire?`float lump=clamp((1.-y.b)*.55+(y.a-.42)*1.9+.42,0.,1.45),h=vM.x*lump*(1.15-r2*.85);if(vM.x>.05){a*=smoothstep(-.12,.3,y.a+x.a*.55-.34-r2*.3);c*=.55+.6*y.b;}c+=heat(h);`:'float h=vM.x*(.3+(1.-y.b)*.55+y.a*.75)*(1.12-r2*.62);c+=heat(h);'}}
      float f=1.-exp(-vD*vD*uFd*uFd);c=mix(c,uFog,f*step(vM.x,.05));gl_FragColor=vec4(c*a,a*(1.-clamp(vM.x*.75,0.,.92)));}`}));
    this.mesh.frustumCulled=false;this.mesh.renderOrder=10;g.instanceCount=0;this.layer=new THREE.Scene();this.layer.add(this.mesh);this.g=g;this.fine=new THREE.Mesh(gf,this.mesh.material);this.fine.frustumCulled=false;this.layer.add(this.fine);
    this.lights=[0,1,2].map(()=>{const l=new THREE.PointLight(0xffa04a,0,60,1.7);scene.add(l);l.k=0;return l;});this.li=0;this.soil=[.3,.24,.17];this.dustC=[.55,.5,.43];this.wind=0;}
  setup(m,sky){const u=this.u;u.uSun.value.copy(sky.dir);u.uSunC.value.set(m.sky.sun).multiplyScalar(m.sky.power*.3);u.uAmb.value.set(m.sky.c2).multiplyScalar(.5*m.sky.amb);u.uFog.value.set(m.sky.fog||m.sky.hor);u.uFd.value=m.sky.haze;this.soil=new THREE.Color(m.ground.uD1).multiplyScalar(1.3).toArray();this.dustC=new THREE.Color(m.ground.uD2).lerp(new THREE.Color(.5,.5,.5),.45).toArray();this.p.length=0;this.waves.length=0;this.later.length=0;this.lights.forEach(l=>{l.intensity=0;l.k=0;});}
  // Past most of the budget, plain smoke is skipped first so fire, sparks and debris still show.
  add(o){const n=this.p.length;if(n>=this.cap*.8&&!o.heat&&!o.str&&!o.clod&&!o.trail&&Math.random()<.65)return;if(n>=this.cap)this.p.splice(0,24);if(o.keep&&n>this.cap*.8)return;o.t=0;o.r=o.r??rand(6.28);o.vr=o.vr??rand(-.5,.5);o.k=Math.random()*4|0;o.g=o.g||0;o.drag=o.drag??1;o.s1=o.s1??o.s0;o.heat=o.heat||0;o.str=o.str||0;this.p.push(o);}
  smoke(x,y,z,s,life=3,c=.09,a=.55,vy=2){this.add({x:x+rand(-.4,.4),y,z:z+rand(-.4,.4),vx:rand(-.6,.6),vy:vy*rand(.7,1.3),vz:rand(-.4,.4),life:life*rand(.7,1.2),s0:s*.5,s1:s*2,c:[c,c*.95,c*.9],a,drag:.5,w:1});}
  dust(x,y,z,s=2){const d=this.dustC;this.add({x,y,z,vx:rand(-1.6,1.6),vy:rand(.3,1.8),vz:rand(-.5,1.4),life:rand(1,2.4),s0:s*.5,s1:s*1.6,c:[d[0]*.8,d[1]*.8,d[2]*.8],a:.3,drag:1.4,w:.6});}
  cloud(x,y,z,s){const k=rand(.42,.6);this.add({x,y,z,vx:rand(-5,5),vy:rand(.4,3),vz:rand(-1,4),life:rand(2.6,5.5),s0:s*.55,s1:s*1.7,c:[k,k*.94,k*.86],a:.5,drag:1.3,w:.7});}
  flame(x,y,z,s){this.add({x:x+rand(-.3,.3),y,z:z+rand(-.3,.3),vx:rand(-.4,.4),vy:rand(1.6,3.6),vz:0,life:rand(.4,.85),s0:s*.7,s1:s*.35,c:[.06,.04,.03],a:.85,heat:rand(.7,1.05),drag:.4,w:.8});if(Math.random()<.2)this.smoke(x,y+1.2,z,s*1.1,2.6,.05,.42,3);}
  spark(x,y,z,n,v=16,h=1.1){for(let i=0;i<n;i++){const a=rand(6.28),b=rand(-.1,1),s=v*rand(.3,1);this.add({x,y,z,vx:Math.cos(a)*s,vy:b*s+2,vz:Math.sin(a)*s*.6,life:rand(.25,.9),s0:rand(.035,.08),s1:.02,c:[1,.5,.2],a:1,heat:h,g:16,drag:.6,str:1.4});}}
  splash(x,y,z,s){for(let i=0;i<10*s+3;i++)this.add({x:x+rand(-s,s),y,z:z+rand(-s,s),vx:rand(-2,2)*s,vy:rand(4,13)*Math.sqrt(s),vz:rand(-1,1),life:rand(.7,1.4),s0:.4*s,s1:1.5*s,c:[.75,.8,.82],a:.5,g:15,drag:.4});}
  light(x,y,z,k,c=0xffa04a){const l=this.lights[this.li=(this.li+1)%3];l.position.set(x,y+1.5,z+3);l.k=k;l.color.set(c);}
  muzzle(x,y,dx,dy,s=1,z=0,dz=0,k=1){this.light(x,y,z,300*s);
    // The same bloom as your own gun, seen from the wrong end
    if(s>=.9){this.add({x:x+dx,y:y+dy,z:z+dz,vx:dx*5,vy:dy*5,vz:dz*5,life:.085,s0:1.9*s,s1:3*s,c:[1.6,.7,.2],a:.45,str:.0001,drag:0});for(let i=0;i<8;i++){const u=i/7,f=(4+u*24)*s;this.add({x:x+dx*u*1.8*s,y:y+dy*u*1.8*s,z:z+dz*u*1.8*s,vx:dx*f+rand(-4,4)*(1-u*.5),vy:dy*f+rand(-3,4)*(1-u*.5),vz:dz*f+rand(-4,4)*(1-u*.5),life:rand(.15,.32),s0:rand(.45,.75)*s,s1:rand(1.1,1.7)*s,c:[.07,.055,.045],a:.95,heat:rand(1.3,1.7),cool:1,drag:5.5});}}for(let i=0;i<9;i++){const f=rand(2,16)*s;this.add({x:x+dx*i*.16*s,y:y+dy*i*.16*s,z:z+dz*i*.16*s,vx:dx*f,vy:dy*f,vz:dz*f+rand(-1,1),life:rand(.08,.2),s0:rand(.35,.75)*s,s1:.2,c:[.2,.1,.05],a:1,heat:1.5,drag:3});}
    for(let i=0;i<10;i++){const f=rand(1,11)*s,q=rand(-3,3);this.add({x,y,z,vx:dx*f+rand(-1,1),vy:dy*f+rand(-.6,1.4),vz:dz*f+q,life:rand(.8,2),s0:.5*s,s1:2.1*s,c:[.5,.48,.45],a:.34*k,drag:3,w:1});}
    const g=this.ter.at(x,z);if(y-g<4)for(let i=0;i<8;i++)this.dust(x+rand(-3,3)*s,g+.3,z+rand(0,3),1.7*s);}
  // Burning chunks that arc out and trail smoke.
  debris(x,y,z,k=1){const n=(this.low?3:6)*k;for(let i=0;i<n;i++){const a=rand(6.28),e=rand(.5,1.35),v=rand(9,19)*Math.sqrt(k);this.add({x,y:y+.5,z,vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v+3,vz:Math.sin(a)*Math.cos(e)*v,life:rand(1.1,2.2),s0:rand(.18,.32)*Math.sqrt(k),s1:.12,c:[.12,.07,.04],a:1,heat:rand(1,1.5),g:16,drag:.25,trail:1});}}
  // A ripple that bends the picture, drawn by the final pass.
  shock(x,y,z,R){this.waves.push({x,y,z,R,t:0});if(this.waves.length>6)this.waves.shift();}
  explosion(x,y,z,R,o={}){const g=this.ter.at(x,z),low=y-g<R*.8,s=R/4;this.light(x,y,z,850*s*s+180);if(R>=2.4)this.shock(x,y,z,R);
    // A second, slower fireball rolls up through the first, and big blasts throw burning debris.
    if(R>=3.6){const big=R>=7;for(let i=0;i<(big?6:3);i++){const a=rand(6.28),r=rand(.1,.55)*R;this.add({x:x+Math.cos(a)*r,y:y+rand(.2,.8)*R*.5,z:z+Math.sin(a)*r*.8,vx:Math.cos(a)*rand(1,3),vy:rand(2.5,6)*Math.sqrt(s),vz:Math.sin(a)*rand(.5,2),life:rand(.9,1.6),s0:R*.3,s1:R*rand(.65,.95),c:[.06,.05,.045],a:.95,heat:rand(1.2,1.7),cool:1,drag:1.6,w:.4});}
      this.debris(x,y,z,clamp(R/5,.6,2.4));}
    if(R>=9){// mushroom: a hot stem and a cap that spreads as it climbs
      for(let i=0;i<9;i++)this.add({x:x+rand(-.15,.15)*R,y:y+i*R*.07,z:z+rand(-.15,.15)*R,vx:rand(-.4,.4),vy:rand(5,9)*Math.sqrt(s)*(.6+i/24),vz:rand(-.4,.4),life:rand(3,5),s0:R*.22,s1:R*.5,c:[.1,.09,.085],a:.6,heat:i<5?.9:.3,cool:1,drag:.75,w:.5});
      for(let i=0;i<11;i++){const a=i/11*6.28;this.later.push({t:rand(.5,.9),f:()=>this.add({x:x+Math.cos(a)*R*.3,y:y+R*1.4,z:z+Math.sin(a)*R*.3,vx:Math.cos(a)*rand(2.5,4.5),vy:rand(2,4),vz:Math.sin(a)*rand(2,3.5),life:rand(4,6.5),s0:R*.4,s1:R*1.05,c:[.12,.11,.1],a:.5,heat:.25,cool:1,drag:.55,w:.8})});}}
    this.add({x,y:y+.5,z:z+1,vx:0,vy:0,vz:0,life:GFX.fire?.09:.13,s0:R*(GFX.fire?.7:1.15),s1:R*(GFX.fire?1:1.5),c:[1,.8,.5],a:1,heat:2.1,drag:0});
    for(let i=0;i<13+R;i++){const a=rand(6.28),e=rand(low?.05:-1,1),v=rand(3,13)*Math.sqrt(s);this.add({x:x+Math.cos(a)*R*.18,y:y+.4+e*R*.15,z:z+Math.sin(a)*R*.18,vx:Math.cos(a)*v,vy:e*v*1.15+1,vz:Math.sin(a)*v*.7,life:rand(.4,1.05),s0:R*rand(.2,.36),s1:R*rand(.45,.75),c:[.05,.045,.04],a:1,heat:rand(1.05,1.6),cool:1,drag:3.4,w:.3});}
    for(let i=0;i<8+R;i++)this.add({x:x+rand(-R,R)*.4,y:y+rand(0,R*.5),z:z+rand(-R,R)*.3,vx:rand(-2.4,2.4),vy:rand(1.4,5.5)*Math.sqrt(s),vz:rand(-1,1),life:rand(1.8,4.6),s0:R*.3,s1:R*rand(.7,1.15),c:o.dirt?[...this.dustC].map(v=>v*.55):[.085,.08,.075],a:.56,drag:1,w:1});
    this.spark(x,y+.3,z,10+R*3,13+R*2,1.25);
    if(low){for(let i=0;i<16;i++){const a=i/16*6.28,v=rand(8,15)*Math.sqrt(s);this.add({x,y:g+.5,z,vx:Math.cos(a)*v,vy:rand(.4,1.6),vz:Math.sin(a)*v*.8,life:rand(1,2.3),s0:R*.22,s1:R*.7,c:[...this.dustC].map(v=>v*.85),a:.42,drag:2.6,w:.7});}
      for(let i=0;i<20+R*5;i++){const a=rand(6.28),e=rand(.75,1.45),v=rand(7,20)*Math.sqrt(s);this.add({x,y:y+.3,z,vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.sin(a)*Math.cos(e)*v,life:rand(1,2.3),s0:rand(.08,.34)*Math.sqrt(s),c:this.soil,a:1,g:16,drag:.15,vr:rand(-9,9),clod:1});}
      for(let i=0;i<7;i++){const v=rand(6,14)*Math.sqrt(s);this.add({x:x+rand(-1,1),y,z,vx:rand(-3,3),vy:v,vz:rand(-1,1),life:rand(.9,1.8),s0:R*.2,s1:R*.55,c:this.soil,a:.8,g:9,drag:1.2,w:.3});}}}
  update(dt,cam){const P=this.p,A=this.sets.map(s=>s.map(t=>t.array)),cnt=[0,0];let n=0;
    for(let i=0;i<P.length;i++){const p=P[i];p.t+=dt;if(p.t>=p.life)continue;const k=p.t/p.life,d=Math.exp(-p.drag*dt);p.vx*=d;p.vy=p.vy*d-p.g*dt;p.vz*=d;if(p.w)p.vx+=this.wind*p.w*dt*1.4;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.vr*dt;
      if(p.clod&&p.vy<0&&p.y<this.ter.at(p.x,p.z)){p.vy=0;p.vx=p.vz=0;p.vr=0;p.g=0;}
      P[n++]=p;const e=1-(1-k)*(1-k),S=p.str||p.clod?1:0,[a,c,m,v]=A[S],n2=cnt[S]++;a[n2*4]=p.x;a[n2*4+1]=p.y;a[n2*4+2]=p.z;a[n2*4+3]=lerp(p.s0,p.s1,e);c[n2*4]=p.c[0];c[n2*4+1]=p.c[1];c[n2*4+2]=p.c[2];
      c[n2*4+3]=p.a*(p.str||p.clod?1-k*k*k:Math.min(1,k*9+.25)*Math.pow(1-k,.85));m[n2*4]=p.r;m[n2*4+1]=p.k;m[n2*4+2]=p.heat*(p.cool?Math.max(0,1-k*1.6):1-k*k);m[n2*4+3]=p.str;v[n2*3]=p.vx;v[n2*3+1]=p.vy;v[n2*3+2]=p.vz;if(p.trail&&Math.random()<dt*16)this.pend.push({x:p.x,y:p.y,z:p.z,vx:0,vy:.6,vz:0,life:rand(.7,1.3),s0:.25,s1:.9,c:[.12,.11,.1],a:.32,drag:1,w:.6});}
    P.length=n;if(this.pend.length){for(const q of this.pend)this.add(q);this.pend.length=0;}
    for(const q of this.later)q.t-=dt;for(const q of this.later.filter(q=>q.t<=0))q.f();this.later=this.later.filter(q=>q.t>0);
    for(const w of this.waves)w.t+=dt;this.waves=this.waves.filter(w=>w.t<.85);
    this.g.instanceCount=cnt[0];this.gf.instanceCount=cnt[1];this.sets.forEach((B,i)=>{if(cnt[i])for(const t of B){t.clearUpdateRanges();t.addUpdateRange(0,cnt[i]*t.itemSize);t.needsUpdate=true;}});
    for(const l of this.lights){l.k*=Math.exp(-dt*8);l.intensity=l.k>1?l.k*(GFX.fire?.55:1):0;}
    this.lights.forEach((l,i)=>{this.u.uLP.value[i].copy(l.position);this.u.uLC.value[i].set(l.color.r,l.color.g,l.color.b).multiplyScalar(l.intensity);});}
}
