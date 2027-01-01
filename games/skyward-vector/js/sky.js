// Sky dome with high cloud, stars and the planets, the cloud lumps you fly under, the water, and falling weather.
import * as THREE from 'three';
import {AIR,SURF,airU,quality} from './air.js';
import {HGLSL,NX,C,HX,NV} from './terrain.js';
const tail='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export class Sky{
  constructor(L){const P=L.planet,U={...airU,cloud:{value:L.cloud},stars:{value:L.stars},pDir:{value:new THREE.Vector3(...(P?[P.at[0],P.at[1],-P.at[2]]:[0,-1,0])).normalize()},pR:{value:P?P.r:0},pC:{value:new THREE.Vector3(...(P?P.c:[0,0,0]))},pK:{value:new THREE.Vector3(P?P.ring:0,P?P.dim:0,P&&P.earth?1:0)},space:{value:L.id==='moon'?1:0}};
    const m=new THREE.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:true,side:THREE.BackSide,vertexShader:'varying vec3 d;uniform vec3 cam;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*1000.+cam,1.);gl_Position=p.xyww;}',
      fragmentShader:`${AIR}uniform float cloud,stars,pR,space;uniform vec3 pDir,pC,pK;varying vec3 d;
      float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float fb(vec2 p){return texture2D(tNoise,p).r*.55+texture2D(tNoise,p*2.7+.3).g*.28+texture2D(tNoise,p*7.1).b*.17;}
      void main(){vec3 v=normalize(d);vec3 c=skyCol(v);float g=dot(v,sun);
      if(stars>0.){vec3 q=v*190.,i=floor(q);float r=h1(i);float s=smoothstep(.55,.0,length(fract(q)-.5))*step(.983,r);float mw=pow(fb(v.xy*.4+v.z*.3),3.)*exp(-pow(dot(v,normalize(vec3(.5,.35,.6)))*2.6,2.));c+=stars*(s*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),fract(r*91.))*(1.2+4.*fract(r*517.))+vec3(.10,.11,.17)*mw*2.2)*smoothstep(-.05,.2,v.y);}
      vec3 under=c;
      if(pR>0.){ // the planet: a lit ball with bands or seas, a soft edge of air, and a ring
        float b=dot(v,pDir);vec3 X=normalize(cross(vec3(0.,1.,0.),pDir)),Y=cross(pDir,X);vec2 p=vec2(dot(v,X),dot(v,Y))/pR;float r=length(p);if(b>0.){vec3 pc=vec3(0.);float al=0.;
          if(r<1.){vec3 n=p.x*X+p.y*Y-pDir*sqrt(1.-r*r);vec3 nl=vec3(p,sqrt(1.-r*r));float lit=smoothstep(-.12,.55,dot(n,normalize(sun+pDir*-.25)));vec3 alb=pC;
            if(pK.z>.5){vec2 s=vec2(atan(nl.x,nl.z)*.25,asin(nl.y)*.35);float land=smoothstep(.50,.56,fb(s*.9+.2)),cl=smoothstep(.46,.75,fb(s*vec2(1.1,2.)+.6));alb=mix(vec3(.02,.09,.24),mix(vec3(.10,.16,.05),vec3(.32,.25,.14),fb(s*2.)),land);alb=mix(alb,vec3(.9),cl*.85);}
            else{float ban=fb(vec2(.1+nl.x*.03,nl.y*.42+nl.x*.05));alb*=.62+.75*ban;}
            pc=alb*lit*2.2+pC*pow(1.-nl.z,3.)*lit*.9;al=smoothstep(1.,.985,r);}
          else pc+=pC*exp(-(r-1.)*14.)*.22*pK.z;
          if(pK.x>.5){vec2 e=vec2(p.x*.94+p.y*.34,(p.y*.94-p.x*.34)*4.6);float q=length(e);float ri=smoothstep(1.28,1.36,q)*smoothstep(2.25,2.1,q)*(.45+.55*texture2D(tNoise,vec2(q*.55,.3)).g);float front=step(e.y,0.);ri*=max(front,step(1.,r));pc=mix(pc,pC*1.5,ri*.75);al=max(al,ri*.75);}
          float veil=pK.y*(1.-space)+space;c=mix(c,space>.5?pc:max(c,c*.55+pc*.8),al*veil);c+=(1.-al)*pc*step(1.,r);}}
      float disc=smoothstep(.99955,.99975,g);c+=sunC*disc*14.+sunC*pow(max(g,0.),900.)*1.6+(space>.5?sunC*pow(max(g,0.),260.)*.12:vec3(0.));
      if(cloud>0.){float y=max(v.y,.02);vec2 p=v.xz/(y+.12);vec2 wn=vec2(T*.0016,T*.0007);float n=fb(p*.045+wn+cam.xz*.000008),n2=fb(p*.19+wn*3.);float k=smoothstep(.62-cloud*.34,.92-cloud*.25,n*.72+n2*.28);float li=fb(p*.045+wn+sun.xz*.014+cam.xz*.000008);vec3 cc=mix(horC*.75+ambC*.35,sunC*.42+horC*.25,smoothstep(.10,-.10,li-n))+gloC*pow(max(g,0.),10.)*.55+vec3(.7,.75,1.)*bolt;c=mix(c,cc,k*smoothstep(.0,.16,v.y)*.88);}
      gl_FragColor=vec4(c,1.);${tail}}`});
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;}
}
const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g;};
export {quad};
export class Clouds{ // lumps of cloud along the route, high above the rim and a few low wisps by the walls
  constructor(L,puff,terr,route){const n=Math.round(quality.clouds*(L.cloud*1.2+L.mist)),A=new Float32Array(n*4),B=new Float32Array(n*4);let s=L.id.length*977+5;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<n;i++){const low=r()<L.mist/(L.mist+L.cloud*1.2),z=-r()*NV*C,x0=route(-z),side=r()<.5?-1:1,x=x0+side*(low?170+r()*700:260+r()*2600),y=low?Math.max(6,terr.height(x,z))+30+r()*40:480+r()*420,sz=low?90+r()*130:180+r()*330;A.set([x,y,z,sz],i*4);B.set([Math.floor(r()*4),r()*6.28,low?.34:.75,low?1:0],i*4);}
    const g=quad();g.setAttribute('a',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('b',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=n;
    const m=new THREE.ShaderMaterial({uniforms:{...airU,tP:{value:puff},tH:{value:terr.tH}},transparent:true,depthWrite:false,vertexShader:`attribute vec4 a,b;varying vec2 u;varying vec3 w;varying vec4 k;uniform vec3 cam;void main(){vec3 o=a.xyz;vec3 f=normalize(o-cam);vec3 x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f);float c=cos(b.y*.12-.35),s=sin(b.y*.12-.35);vec2 p=mat2(c,s,-s,c)*position.xy;w=o+(x*p.x*1.35+y*p.y*.8)*a.w;float d=distance(o,cam);k=vec4(smoothstep(a.w*.5,a.w*2.2,d)*smoothstep(7600.,5200.,d)*b.z,b.w,a.w,0.);u=(position.xy*.5+.5)*.5+vec2(mod(b.x,2.),floor(b.x/2.))*.5;gl_Position=k.x<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`${AIR}${HGLSL}uniform sampler2D tP;varying vec2 u;varying vec3 w;varying vec4 k;void main(){vec4 p=texture2D(tP,u);float al=p.r*k.x;al*=smoothstep(0.,k.z*.3,w.y-max(height(w.xz),0.));if(al<.004)discard;vec3 v=normalize(w-cam);float g=max(dot(v,sun),0.);vec3 c=mix(ambC*.8+horC*.30,sunC*.40+horC*.34,p.g*.9+.1*p.b)+gloC*pow(g,8.)*(1.-p.r*.75)*1.1+vec3(.8,.85,1.)*bolt*1.2;gl_FragColor=vec4(haze(c,w),al);${tail}}`});
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=20;}
}
export class Water{
  constructor(L,terr){const W=L.water,lava=!!W.lava,U={...airU,tH:{value:terr.tH},tA:{value:terr.tA},deep:{value:new THREE.Vector3(...W.deep)},shal:{value:new THREE.Vector3(...W.shallow)},foam:{value:W.foam},ro:{value:W.rough},rk:{value:new THREE.Vector3(...L.rock)},cn:{value:new THREE.Vector3(...L.canopy)},ice:{value:W.ice?1:0}};
    const g=new THREE.PlaneGeometry(2,2,1,1);g.rotateX(-Math.PI/2);const R=quality.far;
    const m=new THREE.ShaderMaterial({uniforms:U,transparent:!lava,vertexShader:`uniform vec3 cam;varying vec3 w;void main(){w=vec3(position.x*${R}.+cam.x,0.,position.z*${R}.+cam.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`${AIR}${SURF}${HGLSL}uniform sampler2D tA;uniform vec3 deep,shal,rk,cn;uniform float foam,ro,ice;varying vec3 w;
      vec3 nz(vec2 p,float e){float a=texture2D(tNoise,p).r,b=texture2D(tNoise,p+vec2(e,0.)).r,c=texture2D(tNoise,p+vec2(0.,e)).r;return vec3(a-b,a-c,a);}
      void main(){float h=height(w.xz),dep=-h;if(dep<-.6)discard;vec3 V=normalize(cam-w);float D=distance(cam,w);vec2 p=w.xz;
      ${lava?`float fl=T*.010;float a=texture2D(tNoise,p/170.+vec2(0.,fl)).r,b=texture2D(tNoise,p/47.+vec2(fl*.7,fl*1.6)+a*.25).g,c=texture2D(tNoise,p/15.+a*.3+vec2(0.,fl*2.)).b;float cr=smoothstep(.40,.62,a*.5+b*.36+c*.2);float edge=smoothstep(3.5,.0,dep);vec3 hot=mix(vec3(4.2,.72,.05),vec3(6.5,2.6,.45),smoothstep(.34,.18,a*.5+b*.36));vec3 col=mix(hot,vec3(.05,.03,.028)+hot*.05,cr);col=mix(col,hot*1.1,edge*.7*(1.-cr*.5));col+=flashes(w,vec3(0.,1.,0.))*.1;gl_FragColor=vec4(haze(col,w),1.);`
      :`float q=ro;vec3 a=nz(p/71.+vec2(T*.011,T*.016),.012),b=nz(p/23.+vec2(-T*.022,T*.031),.016),c=nz(p/6.5+vec2(T*.05,T*.07),.02);float fd=exp(-D/900.);vec3 N=normalize(vec3((a.x*3.+b.x*2.6+c.x*1.5*fd)*q,1.,(a.y*3.+b.y*2.6+c.y*1.5*fd)*q));
      vec2 uv=mapUV(p);vec4 na=texture2D(tA,uv);float sh=na.z;vec3 R=reflect(-V,N);R.y=abs(R.y)+.015;R=normalize(R);vec3 sk=skyCol(R);
      #if MARCH>0
      float s=14.;vec3 hit=vec3(0.);float got=0.;for(int i=0;i<MARCH;i++){vec3 q2=w+R*s;float hh=height(q2.xz);if(hh>q2.y){got=1.;hit=q2;break;}s*=1.42;}if(got>.5){vec4 hn=texture2D(tA,mapUV(hit.xz));vec3 hN=vec3(hn.x*2.-1.,.5,hn.y*2.-1.);vec3 alb=mix(rk*.55,cn*.6,smoothstep(.55,.2,length(hN.xz)));sk=haze(alb*(sunC*hn.z*max(dot(normalize(hN),sun),.1)+ambC*.8*hn.w),hit);}
      #else
      float side=height(w.xz+normalize(R.xz+1e-4)*150.);sk=mix(sk,rk*(ambC*.7+sunC*.12),smoothstep(R.y*150.-15.,R.y*150.+25.,side)*.85);
      #endif
      float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 body=mix(shal,deep,1.-exp(-max(dep,0.)*.36));body*=(sunC*.34*sh+ambC*.62);
      if(ice>.5){float fl=smoothstep(.56,.60,texture2D(tNoise,p/240.).r*.6+texture2D(tNoise,p/61.).g*.4);body=mix(body,vec3(.72,.85,.95)*(sunC*.55*sh+ambC*.7),fl*.9);fr*=1.-fl*.8;}
      vec3 col=mix(body,sk,clamp(fr,0.,.96));vec3 H=normalize(V+sun);float sp=pow(max(dot(N,H),0.),mix(420.,120.,min(q,1.)));col+=sunC*sp*sh*5.;
      float fm=smoothstep(1.1,.0,dep+sin(T*.9+a.z*16.)*.35)*smoothstep(.34,.62,texture2D(tNoise,p/9.+T*.012).b+.18*foam);float wc=smoothstep(.78,.9,b.z*.6+a.z*.5)*step(.9,foam)*.5;col=mix(col,vec3(.85,.9,.92)*(sunC*.4*sh+ambC*.8),clamp(fm*foam*.55+wc*foam*.4,0.,.9));col+=flashes(w,N)*.16;
      gl_FragColor=vec4(haze(col,w),smoothstep(-.6,.35,dep));`}${tail}}`,defines:{MARCH:quality.march}});
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=4;}
}
export class Weather{ // streaks, flakes, sparks and motes wrapped in a box around the pilot, stretched by speed
  constructor(kind){const K={rain:[1400,[.62,.72,.9],.55,-34,.9],snow:[1000,[1,1,1],.8,-5,.35],dust:[500,[1,.82,.58],.35,-.5,.5],ash:[500,[.75,.66,.62],.6,-3,.45],embers:[600,[3.4,1.1,.2],.9,7,.35],pollen:[260,[1.1,1.05,.7],.5,.2,.3],none:[170,[.95,1,1.05],.25,0,.3]}[kind]||[0];const n=Math.round(K[0]*(quality.key==='light'?.4:1));const g=quad(),A=new Float32Array(n*3);let s=99;for(let i=0;i<n*3;i++){s=(s*16807)%2147483647;A[i]=s/2147483647;}g.setAttribute('a',new THREE.InstancedBufferAttribute(A,3));g.instanceCount=n;
    this.U={...airU,vel:{value:new THREE.Vector3()},col:{value:new THREE.Vector3(...K[1])},k:{value:new THREE.Vector3(K[2],K[3],K[4])}};
    const m=new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,vertexShader:`attribute vec3 a;uniform vec3 cam,vel,k;uniform float T;varying float f;varying vec2 u;void main(){vec3 B=vec3(90.,60.,150.);vec3 dr=vec3(sin(T*.7+a.x*30.)*2.,k.y*T,cos(T*.6+a.y*30.)*2.);vec3 p=(fract(a+(dr-cam)/B)-.5)*B;vec3 w=p+cam;vec3 rel=vel-vec3(0.,k.y,0.);vec3 st=rel*.011;vec3 v=normalize(p);vec3 sd=normalize(cross(st,v)+1e-5);float d=length(p);w+=st*position.y*.5+sd*position.x*.018*(1.+d*.03)*(k.z+.4);f=smoothstep(4.,14.,d)*smoothstep(70.,35.,d)*k.x;u=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`uniform vec3 col,sunC,ambC;varying float f;varying vec2 u;void main(){float a=(1.-u.x*u.x)*(1.-u.y*u.y)*f;gl_FragColor=vec4(col*(sunC*.28+ambC*.7),a);${tail}}`});
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=40;this.n=n;}
}
