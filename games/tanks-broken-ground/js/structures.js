// Buildings made of real pieces. Each block carries load; cut the supports and what is above comes down.
import * as THREE from 'three';
import {NOISE,BUMP,rand,clamp,seeded,smooth,noise2} from './core.js';
import {GFX} from './gfx.js';
import {SHADE} from './slim.js';
export const L={BRICKWIN:0,PLASTERWIN:1,METAL:2,WOOD:3,CONTAINER:4,CONCRETE:5,STEEL:6,ROOF:7,BRICK:8,PLASTER:9,PANELWIN:10,HAZARD:11,STONEWIN:12,STONE:13,TIMBERWIN:14,THATCH:15,SLATE:16,LOGWIN:17};
const HP=[26,24,14,13,20,42,60,12,26,24,24,55,30,32,20,8,12,18],REACH=[3,4,5,5,6,5,8,5,3,4,5,8,3,3,4,5,5,5];
// How a block breaks: 0 toothed masonry, 1 splintered planks and tiles, 2 jagged concrete with bent bars
const KIND=[0,0,2,1,2,2,2,1,0,0,2,2,0,0,0,1,1,1],GLASS_LAYERS=new Set([0,1,10,12,14,17]);
const S=512,LAYERS=18;
function facadeTextures(){
  const data=new Uint8Array(S*S*4*LAYERS),cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d',{willReadFrequently:true}),W=256,u=W/3;g.scale(S/W,S/W);
  const grime=(r,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${r()<.6?'20,16,12':'235,225,210'},${r()*a})`;g.fillRect(r()*W,r()*W,.5+r()*1.5,2+r()*22);}};
  const blob=(x,y,s,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2);};
  const bricks=r=>{g.fillStyle='#8f857a';g.fillRect(0,0,W,W);const n=30,h=W/n,w=W/12;for(let j=0;j<n;j++)for(let i=-1;i<13;i++){const l=33+r()*17,c=10+r()*11,x=i*w+(j%2)*w/2+.6,y=j*h+.6;g.fillStyle=`hsl(${c},${24+r()*18}%,${l}%)`;g.fillRect(x,y,w-1.2,h-1.3);g.fillStyle='rgba(255,235,215,.13)';g.fillRect(x,y,w-1.2,1);g.fillStyle='rgba(25,12,6,.2)';g.fillRect(x,y+h-2.3,w-1.2,1);if(r()<.12){g.fillStyle='rgba(28,18,14,.35)';g.fillRect(x+r()*w*.6,y,3+r()*6,h-1.3);}}};
  const plaster=r=>{g.fillStyle='#bfb7a8';g.fillRect(0,0,W,W);for(let i=0;i<110;i++)blob(r()*W,r()*W,12+r()*34,r()<.5?'92,84,74':'232,226,214',r()*.13);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${r()<.5?'70,62,54':'240,234,224'},${r()*.16})`;g.fillRect(r()*W,r()*W,1,1);}g.strokeStyle='rgba(60,52,44,.4)';g.lineWidth=.7;for(let i=0;i<3;i++){let x=r()*W,y=r()*W;g.beginPath();g.moveTo(x,y);for(let k=0;k<12;k++)g.lineTo(x+=r()*10-5,y+=r()*9);g.stroke();}};
  // Rough stone laid in uneven courses
  const stones=r=>{g.fillStyle='#8b8377';g.fillRect(0,0,W,W);const hs=[18,14,20,15,17,21,14,18,16,19,15,20,17,16,16];let y=0;hs.forEach((h,j)=>{const off=r()*18,xs=[];let x=0;while(x<W-12){xs.push(x);x+=13+r()*24;}xs.push(W);for(let i=0;i<xs.length-1;i++)for(const sh of[0,-W]){const x0=xs[i]+off+sh,w=xs[i+1]-xs[i],s=(i*37+j*91)%100/100,l=56+s*20;g.fillStyle=`hsl(${34+s*12},${8+s*13}%,${l}%)`;g.beginPath();g.roundRect(x0+.8,y+.8,w-1.6,h-1.6,2.6);g.fill();g.fillStyle='rgba(255,250,235,.16)';g.fillRect(x0+2.5,y+1,w-5,1.2);g.fillStyle='rgba(35,28,20,.2)';g.fillRect(x0+2.5,y+h-2.4,w-5,1.3);}y+=h;});for(let i=0;i<1800;i++){g.fillStyle=`rgba(${r()<.5?'60,52,42':'245,240,225'},${r()*.2})`;g.fillRect(r()*W,r()*W,1,1);}};
  const boards=(r,n,h0)=>{for(let i=0;i<n;i++){const x=i*W/n;g.fillStyle=`hsl(${h0+r()*9},${14+r()*12}%,${38+r()*20}%)`;g.fillRect(x,0,W/n-1,W);for(let j=0;j<22;j++){g.fillStyle=`rgba(${r()<.7?'30,18,8':'220,200,170'},${r()*.24})`;g.fillRect(x+r()*(W/n-2),r()*W,.6,16+r()*80);}g.fillStyle='rgba(20,12,6,.55)';for(const y of[8,W/2+6])g.fillRect(x+W/n/2,y,1.2,1.2);}};
  // An opening in the wall. Alpha says what is there: 1 wall, one half frame, 0 glass. The shader sets the frame back into the wall.
  const win=(x,y,w,h,r,m,lin='#d2cabb',fr='#cfc7b4')=>{g.fillStyle='rgba(20,16,12,.35)';g.fillRect(x-7,y-6,w+14,h+14);if(lin){g.fillStyle=lin;g.fillRect(x-7,y+h+1,w+14,6);g.fillRect(x-6,y-9,w+12,6);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x-7,y+h+1,w+14,1.3);}
    const X=x-3,Y=y-3,V=w+6,H=h+4;g.fillStyle=fr;g.fillRect(X,Y,V,H);m.push([X,Y,V,H,128]);const cols=2,bar=2.2,top=h*.32;
    for(let c=0;c<cols;c++)for(const[a,b]of[[y,top-bar/2],[y+top+bar/2,(h-top)/2-bar],[y+top+(h-top)/2+bar/2,(h-top)/2-bar/2]]){const gx=x+c*(w/cols)+(c?bar:0),gw=w/cols-bar;g.fillStyle='#0e1417';g.fillRect(gx,a,gw,b);const cw=w*.17;g.fillStyle='#8f8878';if(c)g.fillRect(gx+gw-cw,a,cw,b);else g.fillRect(gx,a,cw,b);m.push([gx,a,gw,b,0]);}};
  for(let k=0;k<LAYERS;k++){const r=seeded(k*31+7),m=[];
    if(k===0){bricks(r);win(u*.95,u*.72,u*1.1,u*1.3,r,m);}
    else if(k===1){plaster(r);win(u*.5,u*.75,u*.82,u*1.25,r,m);win(u*1.7,u*.75,u*.82,u*1.25,r,m);g.fillStyle='rgba(70,62,52,.22)';g.fillRect(0,W-5,W,1.5);g.fillStyle='rgba(255,250,240,.25)';g.fillRect(0,W-3.5,W,1.5);}
    else if(k===2){for(let i=0;i<24;i++){const x=i*W/24,q=g.createLinearGradient(x,0,x+W/24,0);q.addColorStop(0,'#6f7474');q.addColorStop(.4,'#aeb3b1');q.addColorStop(1,'#5a5f5f');g.fillStyle=q;g.fillRect(x,0,W/24+1,W);}if(GFX.sheets){// Overlapping sheets: each panel its own shade, laps with a shadow, bolts along them, and rust running down
      for(let j=0;j<2;j++)for(let i=0;i<4;i++){g.fillStyle=r()<.5?`rgba(30,34,34,${r()*.3})`:`rgba(214,214,202,${r()*.22})`;g.fillRect(i*64,j*128,64,128);}
      for(let i=0;i<4;i++){g.fillStyle='rgba(20,22,22,.5)';g.fillRect(i*64,0,1.6,W);g.fillStyle='rgba(230,232,225,.25)';g.fillRect(i*64+1.6,0,1,W);}
      for(let j=0;j<2;j++){const y=j*128;for(let i=0;i<46;i++){const x=r()*W,h=8+r()*58,q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,`rgba(112,56,26,${.2+r()*.45})`);q.addColorStop(1,'rgba(112,56,26,0)');g.fillStyle=q;g.fillRect(x,y,1+r()*4,h);}
        g.fillStyle='rgba(16,16,15,.6)';g.fillRect(0,y,W,2.6);g.fillStyle='rgba(225,226,218,.35)';g.fillRect(0,(y+W-1.4)%W,W,1.4);for(let i=0;i<24;i++){g.fillStyle='#4b3a2e';g.fillRect(i*W/24+4,y+5,2.6,2.6);}}}
      else for(let i=0;i<60;i++)blob(r()*W,r()*W,4+r()*16,'120,60,25',r()*.4);}
    else if(k===3)boards(r,15,22);
    else if(k===4){for(let i=0;i<13;i++){const x=i*W/13,q=g.createLinearGradient(x,0,x+W/13,0);q.addColorStop(0,'#8b8b8b');q.addColorStop(.3,'#cfcfcf');q.addColorStop(.65,'#a5a5a5');q.addColorStop(1,'#666');g.fillStyle=q;g.fillRect(x,0,W/13+1,W);}g.fillStyle='rgba(90,90,90,.7)';g.fillRect(0,0,W,9);g.fillRect(0,W-9,W,9);for(let i=0;i<30;i++){g.fillStyle=`rgba(105,52,22,${r()*.5})`;g.fillRect(r()*W,W-r()*80,3+r()*12,30);}}
    else if(k===5){g.fillStyle='#96928a';g.fillRect(0,0,W,W);for(let i=0;i<120;i++)blob(r()*W,r()*W,6+r()*30,r()<.55?'50,47,42':'205,200,190',r()*.2);for(let i=0;i<8;i++){g.fillStyle=`rgba(40,36,32,${.1+r()*.12})`;g.fillRect(0,i*32,W,.9);}for(let i=0;i<700;i++){g.fillStyle=`rgba(35,32,28,${r()*.4})`;g.fillRect(r()*W,r()*W,1+r(),1+r());}g.fillStyle='rgba(45,40,36,.4)';g.fillRect(0,u*1.5,W,1.4);g.fillRect(u*1.5,0,1.4,W);for(const x of[.4,1.1,1.9,2.6])for(const y of[.5,2])g.fillRect(x*u,y*u,3.4,3.4);}
    else if(k===6){g.fillStyle='#7b7d7b';g.fillRect(0,0,W,W);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=i*u,y=j*u;g.fillStyle=`rgba(0,0,0,${.06+r()*.14})`;g.fillRect(x,y,u,u);g.strokeStyle='#4a4b49';g.lineWidth=7;g.strokeRect(x+5,y+5,u-10,u-10);g.beginPath();g.moveTo(x+6,y+6);g.lineTo(x+u-6,y+u-6);g.stroke();g.fillStyle='#b3b3ac';for(const[a,b]of[[10,10],[u-14,10],[10,u-14],[u-14,u-14]])g.fillRect(x+a,y+b,3,3);}for(let i=0;i<50;i++)blob(r()*W,r()*W,5+r()*14,'125,58,22',r()*.5);}
    else if(k===7||k===16){const sl=k===16,n=sl?18:14,c=sl?20:12,h=W/n,w=W/c;g.fillStyle=sl?'#23262b':'#2c211c';g.fillRect(0,0,W,W);for(let j=0;j<n;j++)for(let i=-1;i<c+1;i++){const x=i*w+(j%2)*w/2,y=j*h,l=(sl?30:32)+r()*(sl?14:17);g.fillStyle=sl?`hsl(${205+r()*25},${7+r()*9}%,${l}%)`:`hsl(${12+r()*13},${26+r()*18}%,${l}%)`;g.beginPath();g.roundRect(x+.4,y-1,w-.8,h-.4,[0,0,sl?1:3.5,sl?1:3.5]);g.fill();if(!sl){const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,'rgba(0,0,0,.28)');q.addColorStop(.4,'rgba(255,220,190,.16)');q.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=q;g.fillRect(x+.4,y,w-.8,h-2);}g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x,y,w,1.6);}for(let i=0;i<16;i++)blob(r()*W,r()*W,5+r()*16,'92,98,52',r()*.35);}
    else if(k===8)bricks(r);else if(k===9)plaster(r);
    else if(k===10){g.fillStyle='#8c9194';g.fillRect(0,0,W,W);for(let i=0;i<3;i++)win(i*u+9,u*.55,u-18,u*1.55,r,m,null,'#6d7376');g.fillStyle='#6e7376';g.fillRect(0,u*2.35,W,4);}
    else if(k===11){g.fillStyle='#c9a227';g.fillRect(0,0,W,W);g.fillStyle='#23211d';for(let i=-3;i<8;i++){g.beginPath();g.moveTo(i*52,0);g.lineTo(i*52+26,0);g.lineTo(i*52+26-W,W);g.lineTo(i*52-W,W);g.fill();g.beginPath();g.moveTo(i*52+W,0);g.lineTo(i*52+26+W,0);g.lineTo(i*52+26,W);g.lineTo(i*52,W);g.fill();}}
    else if(k===12){stones(r);win(u*.95,u*.72,u*1.1,u*1.3,r,m,'#c3bba9');}
    else if(k===13)stones(r);
    else if(k===14){plaster(r);const T=(x,y,w,h)=>{g.fillStyle='#3d2c20';g.fillRect(x,y,w,h);for(let i=0;i<14;i++){g.fillStyle=`rgba(${r()<.6?'15,8,4':'140,110,80'},${r()*.4})`;w>h?g.fillRect(x+r()*w*.8,y+r()*h,10+r()*40,.7):g.fillRect(x+r()*w,y+r()*h*.8,.7,10+r()*40);}},D=(x0,y0,x1,y1)=>{g.strokeStyle='#3d2c20';g.lineWidth=11;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();};D(8,W-10,u*.78,8);D(W-8,W-10,W-u*.78,8);T(0,0,W,12);T(0,W-12,W,12);T(-6,0,13,W);T(W-7,0,13,W);T(u*.76,0,11,W);T(u*2.24-11,0,11,W);T(u*.8,u*2.1,u*1.4,9);win(u*.98,u*.72,u*1.04,u*1.25,r,m,null);}
    else if(k===15){g.fillStyle='#7d6a45';g.fillRect(0,0,W,W);for(let i=0;i<5200;i++){g.fillStyle=`hsla(${36+r()*12},${20+r()*22}%,${26+r()*36}%,.7)`;g.fillRect(r()*W,r()*W-14,.8,10+r()*26);}for(let j=0;j<4;j++){const q=g.createLinearGradient(0,j*64,0,j*64+16);q.addColorStop(0,'rgba(20,14,6,.42)');q.addColorStop(1,'rgba(20,14,6,0)');g.fillStyle=q;g.fillRect(0,j*64,W,16);}}
    else{const n=12,h=W/n;for(let j=0;j<n;j++){const y=j*h,q=g.createLinearGradient(0,y,0,y+h);const l=30+r()*9;q.addColorStop(0,`hsl(28,20%,${l*.5}%)`);q.addColorStop(.35,`hsl(30,20%,${l+14}%)`);q.addColorStop(.75,`hsl(28,20%,${l}%)`);q.addColorStop(1,'#1c130c');g.fillStyle=q;g.fillRect(0,y,W,h);for(let i=0;i<26;i++){g.fillStyle=`rgba(${r()<.6?'24,14,8':'210,190,160'},${r()*.24})`;g.fillRect(r()*W,y+3+r()*(h-6),12+r()*50,.6);}}win(u*.95,u*.72,u*1.1,u*1.3,r,m,'#d8d2c2','#e4dfd2');}
    if(k!==15)grime(r,90,.12);
    const px=g.getImageData(0,0,S,S).data,q=S/W,o0=k*S*S;for(let y=0;y<S;y++){let a=y*S*4,b=(o0+(S-1-y)*S)*4;for(let x=0;x<S;x++,a+=4,b+=4){data[b]=px[a];data[b+1]=px[a+1];data[b+2]=px[a+2];data[b+3]=255;}}
    for(const[a,b,w,h,v]of m)for(let y=Math.round(b*q);y<(b+h)*q;y++)for(let x=Math.round(a*q);x<(a+w)*q;x++)data[(o0+(S-1-y)*S+x)*4+3]=v;
  }
  const t=new THREE.DataArrayTexture(data,S,S,LAYERS);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
}
// Cut-away: pieces of wall and rubble between the camera and the tank shrink out of the picture. uCa: camera and radius
// (0 turns it off), uCb: the tank. Shadows stay as they are.
export const CUT={uCa:{value:new THREE.Vector4()},uCb:{value:new THREE.Vector3()}};
const CUTV='{if(uCa.w>0.){vec3 cc=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,ab=uCb-uCa.xyz;float cl=max(length(ab),.01),ct=clamp(dot(cc-uCa.xyz,ab)/cl,0.,max(cl-3.,0.));transformed*=smoothstep(uCa.w*.6,uCa.w,distance(cc,uCa.xyz+ab/cl*ct));}}',CUTU='uniform vec4 uCa;uniform vec3 uCb;\n';
const nightU={value:0},snowU={value:0},warU={value:0},mudU={value:0};
// Broken pieces are pulled in on the sides where a neighbour is gone, so intact neighbours never show a gap.
// aK: x piece number, y kind (see KIND), 3 for a steel bar, z height of the course.
const CHIPV=`{int bk=int(aInfo.y+.5)>>6;vec3 p0=position,cl=floor(aCell);float hk=fract(sin(dot(cl,vec3(12.9,78.2,37.7))+aK.x*7.31+aInfo.z*41.)*4375.85),h2=fract(hk*57.3),h3=fract(hk*131.7);
  #define BK(f) (((bk>>f)&1)==1)
  if(aK.y<.5){if(BK(0)&&p0.x>.49)transformed.x-=hk*.44;if(BK(1)&&p0.x<-.49)transformed.x+=h2*.44;if(BK(4)&&p0.z>.49)transformed.z-=h3*.4;if(BK(5)&&p0.z<-.49)transformed.z+=h2*.4;
    if(BK(2)&&(aK.z>.3&&hk<.72||aK.z>.1&&aK.z<.3&&hk<.38)||BK(3)&&aK.z<-.3&&hk<.5)transformed=vec3(0.);}
  else if(aK.y<1.5){if(BK(2)&&p0.y>.49)transformed.y-=hk*.6;if(BK(3)&&p0.y<-.49)transformed.y+=h2*.35;if(BK(0)&&p0.x>.49)transformed.x-=h3*.24;if(BK(1)&&p0.x<-.49)transformed.x+=hk*.24;if(BK(4)&&p0.z>.49)transformed.z-=h2*.45;if(BK(5)&&p0.z<-.49)transformed.z+=h3*.45;}
  else if(aK.y<2.5){vec3 w=floor((cl+p0)*3.+.5),j=fract(sin(vec3(dot(w,vec3(127.1,311.7,74.7)),dot(w,vec3(269.5,183.3,246.1)),dot(w,vec3(113.5,271.9,124.6))))*4375.85);
    if(BK(0)&&p0.x>.49)transformed.x-=j.x*.42;if(BK(1)&&p0.x<-.49)transformed.x+=j.y*.42;if(BK(2)&&p0.y>.49)transformed.y-=j.y*.4;if(BK(3)&&p0.y<-.49)transformed.y+=j.z*.4;if(BK(4)&&p0.z>.49)transformed.z-=j.z*.42;if(BK(5)&&p0.z<-.49)transformed.z+=j.x*.42;}
  else{if(p0.x>.49&&aK.z>.5)transformed.x+=BK(0)?.02+h2*.3:-.3;if(p0.x<-.49&&aK.z>.5)transformed.x-=BK(1)?.02+h3*.3:-.3;if(p0.z>.49&&aK.z<.5)transformed.z+=BK(4)?.02+hk*.3:-.3;if(p0.z<-.49&&aK.z<.5)transformed.z-=BK(5)?.02+h2*.3:-.3;}}`;
let plainDepth;const shadeMat=new THREE.MeshBasicMaterial();
function chipDepth(){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 aCell,aK;attribute vec4 aInfo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+CHIPV);};return m;}
function blockMaterial(T,chip){const m=new THREE.MeshStandardMaterial({roughness:.9,metalness:0});m.defines={...m.defines,...(chip?{CHIP:1}:{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:{value:T},uN:{value:NOISE},uNight:nightU,uSnowy:snowU,uWar:warU,uMud:mudU},CUT);
    s.vertexShader=CUTU+'attribute vec3 aCell;attribute vec4 aInfo;\n#ifdef CHIP\nattribute vec3 aK;flat varying float vK;\n#endif\nvarying vec3 vC,vL,vUp,vEye;flat varying vec4 vI;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef CHIP
      vK=aK.y;${CHIPV}
      #endif
      ${CUTV}
      vC=aCell+transformed;vL=normal;vI=aInfo;vUp=normalize((modelMatrix*instanceMatrix*vec4(normal,0.)).xyz);vEye=transpose(mat3(instanceMatrix))*(cameraPosition-(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz);`);
    s.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray uT;uniform sampler2D uN;uniform float uNight,uSnowy,uWar,uMud;varying vec3 vC,vL,vUp,vEye;flat varying vec4 vI;float gG,gW,gVar,gM;vec3 gB3;
      #ifdef CHIP
      flat varying float vK;
      #endif
      // What a layer is made of under its skin
      float coreOf(float l){return l<2.||l==8.||l==9.||l==14.?8.:l==12.||l==13.?13.:l==3.||l==17.?3.:l==7.||l==15.||l==16.?l:l==2.||l==4.||l==6.||l==11.?6.:5.;}
      bool winLay(float l){return l<2.||l==10.||l==12.||l==14.||l==17.;}
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*437.5);}
      vec3 paper(vec2 p,float h){vec3 c=h<.25?vec3(.55,.5,.36):h<.5?vec3(.36,.45,.42):h<.75?vec3(.56,.4,.34):vec3(.5,.52,.56);c*=.9+.16*step(.5,fract(p.x*4.));return mix(c,vec3(.3,.22,.16),step(fract(p.y/3.)*3.,.18));}
      `+BUMP+'\n'+s.fragmentShader
    .replace('#include <map_fragment>',`
      vec3 al=abs(vL);int face=al.x>al.y&&al.x>al.z?(vL.x>0.?0:1):al.y>al.z?(vL.y>0.?2:3):(vL.z>0.?4:5);
      int msk=int(vI.y+.5);vec2 q=face<2?vC.zy:face<4?vC.xz:vC.xy;bool ext=((msk>>face)&1)==1,room=((msk>>(face+12))&1)==1;
      float lay=floor(vI.x+.5),core=coreOf(lay),dmg=floor(vI.w)*.01,char=fract(vI.w);bool wn=winLay(lay);
      if(face==2&&lay!=7.&&lay!=15.&&lay!=16.&&lay!=4.&&lay!=6.&&lay!=2.)ext=false;
      if(face==3&&(lay==7.||lay==15.||lay==16.)){ext=false;core=3.;}
      gM=0.;
      #ifdef CHIP
      if(vK>2.5){gM=1.;ext=false;}
      #endif
      vec2 gx=dFdx(q)/3.,gy=dFdy(q)/3.;float sd=floor(vI.z*50.+.5)*.37;vec2 wc=floor((face<2||face>3?q:vC.xy)/vec2(1.5,3.)+.001);float wr=fract(sin(dot(wc,vec2(12.98,78.2))+sd)*437.5);gVar=fract(wr*17.);
      bool gone=wn&&(dmg>.3||fract(wr*7.3)<uWar*.45);
      // Glass is gone: the hole goes right through the wall, so inner faces inside it are not drawn either.
      if(gone&&!ext){if((msk&48)!=0&&textureLod(uT,vec3(vC.xy/3.,lay),0.).a<.75)discard;if((msk&3)!=0&&textureLod(uT,vec3(vC.zy/3.,lay),0.).a<.75)discard;}
      vec4 tx=texture(uT,vec3(q/3.,ext?lay:core));vec4 n1=texture2D(uN,(q+vI.z*7.)*.06),n2=texture2D(uN,(q+vI.z*3.)*.33);
      gG=0.;gW=0.;vec3 bc=tx.rgb;float flatK=0.,jamb=0.,expo=0.;
      if(ext&&wn&&tx.a<.75){vec3 e=normalize(vEye);vec2 vq=face<2?e.zy:e.xy;float vn=max(face<2?abs(e.x):abs(e.z),.06);vec2 sl=-vq/vn,q1=q+sl*.2;vec4 t1=textureGrad(uT,vec3(q1/3.,lay),gx,gy);flatK=1.;
        if(t1.a>.75)jamb=1.;
        else if(!gone||(t1.a>.3&&gVar<.6)){float gl=smoothstep(.36,.12,t1.a);bc=t1.rgb;
          if(gl>.01){vec3 rm;if(room)rm=vec3(.62,.68,.74)*(.8+.4*n1.r);else{vec2 lo=floor(q1/3.)*3.,w=mix(lo,lo+3.,step(0.,sl)),tq=(w-q1)/(sl+sign(sl)*1e-4);float tt=min(3.2,min(tq.x,tq.y));vec2 hp=q1+sl*tt;rm=paper(tt>3.1?hp:vec2(tt,hp.y),fract(wr*3.7))*(tq.y<tq.x&&tt<3.1?(sl.y<0.?1.5:.7):1.)*.3*exp(-tt*.42);}
            float bd=step(gVar,uWar*.3);vec3 bo=texture(uT,vec3(q1.yx/3.,3.)).rgb*.6;bc=mix(bc,mix(t1.rgb*.55+rm,bo,bd),gl);gG=gl*(1.-bd);}
        }else{vec2 q2=q+sl;if(textureGrad(uT,vec3(q2/3.,lay),gx,gy).a<.75)discard;jamb=textureGrad(uT,vec3((q+sl*.45)/3.,lay),gx,gy).a>.75?.6:.32;}
        if(jamb>0.)bc=mix(texture(uT,vec3(vec2(q.x+q.y,q.y*.5+q.x*.3)/3.,core)).rgb,vec3(.55,.52,.46),lay==17.?0.:gone?.25:.7)*(sl.y<0.&&fract(q.y/3.)<.5?1.:.6)*(jamb>.9?.8:jamb);
      }
      else if(room&&lay!=3.&&lay!=2.&&lay!=6.&&lay!=4.&&lay!=11.)bc=paper(q,fract(vI.z*9.+floor(q.y/3.+.01)*.31));
      // Plaster falls away and shows the brick; hard walls pick up splinter holes.
      if(ext&&flatK<.5){float w=clamp(dmg*.9+uWar*.3+smoothstep(1.3,0.,vC.y)*.1,0.,1.),nn=n1.r*.62+n2.r*.38;bool soft=lay==1.||lay==9.||lay==14.||room;
        if(soft){expo=smoothstep(.0,.035,nn-(.93-w*.62));bc=mix(bc,texture(uT,vec3(q/3.,coreOf(lay))).rgb*.85,expo);bc*=1.-.35*smoothstep(.04,.0,abs(nn-(.93-w*.62)));}
        vec2 pc=q*3.2,pi=floor(pc);float ph=rnd(pi+vI.z);if(ph<w*.55&&lay!=7.&&lay!=15.&&lay!=16.){float r1=.08+.2*fract(ph*31.),pd=length(fract(pc)-.5+(vec2(fract(ph*91.),fract(ph*57.))-.5)*.4);bc=mix(bc,bc*vec3(1.25,1.2,1.12),smoothstep(r1*1.6,r1,pd)*.5);bc*=1.-.6*smoothstep(r1,r1*.4,pd);}}
      if(uMud>.5&&(expo>.5||!ext&&core==8.))bc=vec3(.62,.47,.3)*(.45+1.1*dot(bc,vec3(.6,.3,.1)));
      bc*=mix(.58+.42*n1.r+.32*n2.g,1.,gG);
      bc=mix(bc,bc*vec3(.52,.47,.42),smoothstep(.58,.85,n1.b*.55+n1.g*.5)*.75*(1.-gG));
      bc*=mix(.55,1.,smoothstep(-.4,1.8,vC.y));
      ${GFX.walls?`if(ext&&gG<.5){float L=dot(bc,vec3(.3,.59,.11)),w3=texture2D(uN,vec2(q.x*.9+vI.z*3.,q.y*.045)).r,w4=texture2D(uN,vec2(q.x*.31,q.y*.02+vI.z)).g;
        // Bare wood turns silver grey in the weather, unevenly from board to board; other walls get rain streaks and damp at the foot.
        if(lay==3.)bc=mix(bc,vec3(L)*vec3(1.1,1.04,.95),.42+.42*w3)*(.62+.72*w4);else if(lay==17.)bc=mix(bc,vec3(L)*vec3(1.1,1.03,.93),.3+.35*w3)*(.75+.45*w4);
        else if(lay!=7.&&lay!=15.&&lay!=16.)bc*=1.-.34*smoothstep(.52,.8,w3)*(1.-flatK);
        bc=mix(bc,bc*vec3(.62,.66,.5),smoothstep(1.1,.1,vC.y+n1.g*.9)*.6*(1.-flatK));
        if(lay==7.||lay==16.||lay==15.)bc=mix(bc,vec3(.2,.21,.12)*(.6+n2.g),smoothstep(.6,.84,n1.g*.6+n2.r*.4)*.55);}`:''}
      if(!ext)bc*=lay==3.?.72:.86;if(room)bc*=.8;
      if(gM>.5)bc=vec3(.27,.13,.07)*(.6+n2.g);
      float rl=expo>.5?coreOf(lay):ext?lay:core,kf=(1.-flatK)*(room&&expo<.5?.1:1.)*(1.-gM);gB3=vec3(dot(tx.rgb,vec3(.33)),dot(texture(uT,vec3(q/3.+gx,rl)).rgb,vec3(.33)),dot(texture(uT,vec3(q/3.+gy,rl)).rgb,vec3(.33)));if(expo>.5)gB3.x=dot(texture(uT,vec3(q/3.,rl)).rgb,vec3(.33));gB3=gB3*kf-vec3(expo,expo+dFdx(expo),expo+dFdy(expo))*.35;
      gW=step(.66,wr)*gG*uNight*(.35+.65*fract(q.y/3.));
      // Soot licks upwards in patches instead of tinting the whole block
      float soot=clamp(char*1.5*(.35+n1.r*.9),0.,.86);
      float sn=uSnowy*${GFX.walls?'smoothstep(.42,.6,vUp.y+(n2.r-.5)*.16)*smoothstep(.06,.24,n1.r*.7+n2.g*.3)':'smoothstep(.55,.8,vUp.y+(n2.r-.5)*.4)'};
      diffuseColor.rgb=bc;`)
    .replace('#include <color_fragment>','diffuseColor.rgb*=mix(vec3(1.),vColor,ext&&!room?(1.-gG)*(1.-expo*.7)*(1.-flatK*.6):.25);diffuseColor.rgb*=1.-soot;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.92),sn*(1.-soot));')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(gM>.5?.6:core==6.?.55:lay==16.?.5:.92,.08,gG);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=gM>.5?.5:core==6.&&ext?.35:0.;')
    .replace('#include <normal_fragment_maps>',`
      #ifdef CHIP
      if(vK>1.5&&vK<2.5){vec3 pv=-vViewPosition;normal=normalize(cross(dFdx(pv),dFdy(pv)));}
      #endif
      normal=bump3(-vViewPosition,normal,gB3,.09);`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gW*mix(vec3(1.,.5,.17),vec3(.9,.72,.42),gVar)*(.4+.9*n2.r)*(.5+gVar);');};
  return m;}
// The three ways a block can be broken, as geometry.
function brokenGeometry(kind){const G=[],add=(x0,x1,y0,y1,z0,z1,id,k,c,seg=1)=>{const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0,seg,seg,seg).toNonIndexed();g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=id;a[i*3+1]=k;a[i*3+2]=c;}g.setAttribute('aK',new THREE.BufferAttribute(a,3));G.push(g);};
  if(kind===0)for(let j=0;j<5;j++)for(let i=0;i<2;i++){const y=-.5+j*.2,c=y+.1;j%2?add(-.5,.5,y,y+.2,i*.5-.5,i*.5,j*2+i,0,c):add(i*.5-.5,i*.5,y,y+.2,-.5,.5,j*2+i,0,c);}
  else if(kind===1)for(let i=0;i<4;i++)for(let j=0;j<2;j++)add(i*.25-.5,i*.25-.25,-.5,.5,j*.5-.5,j*.5,i*2+j,1,0);
  else{add(-.5,.5,-.5,.5,-.5,.5,0,2,0,3);add(-.5,.5,.18,.23,-.25,-.2,1,3,1);add(-.5,.5,-.2,-.15,.2,.25,2,3,1);add(-.12,-.07,-.05,0,-.5,.5,3,3,0);}
  const g=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2],['aK',3]]){const a=new Float32Array(G.reduce((t,q)=>t+q.attributes[k].array.length,0));let o=0;for(const q of G){a.set(q.attributes[k].array,o);o+=q.attributes[k].array.length;}g.setAttribute(k,new THREE.BufferAttribute(a,s));}return g;}
// The shadow of a broken block: a plain box, drawn in on the sides where the block is broken.
function boxDepth(){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 aInfo;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {float bm=floor(aInfo.y/64.),a=mod(bm,64.)>62.5?.2:.42;vec3 q=position;
  #define BB(f) (mod(floor(bm/exp2(f)),2.)>.5)
  if(q.x>0.&&BB(0.))transformed.x-=a;if(q.x<0.&&BB(1.))transformed.x+=a;if(q.y>0.&&BB(2.))transformed.y-=a;if(q.y<0.&&BB(3.))transformed.y+=a;if(q.z>0.&&BB(4.))transformed.z-=a;if(q.z<0.&&BB(5.))transformed.z+=a;}`);};return m;}
class Pool{
  constructor(scene,geo,mat,n,depth){geo=geo.clone();this.n=n;this.cell=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);this.info=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);geo.setAttribute('aCell',this.cell);geo.setAttribute('aInfo',this.info);
    const m=this.mesh=new THREE.InstancedMesh(geo,mat,n);if(depth)m.customDepthMaterial=depth;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);m.count=0;scene.add(m);
    if(depth&&GFX.plain){const b=new THREE.BoxGeometry(1,1,1),d=this.dark=new THREE.InstancedMesh(b,shadeMat,1);b.setAttribute('aInfo',this.info);d.instanceMatrix=m.instanceMatrix;d.customDepthMaterial=plainDepth??=boxDepth();d.frustumCulled=false;d.castShadow=true;m.castShadow=false;d.layers.set(SHADE);Object.defineProperty(d,'count',{get:()=>m.count,set(){}});scene.add(d);}
    this.reset();}
  reset(){this.free=[];this.top=0;this.mesh.count=0;this.pages=new Set();}
  mark(i){this.pages.add(i>>7);}
  get room(){return this.n-this.top+this.free.length;}
  alloc(){let i=this.free.pop();if(i===undefined){if(this.top>=this.n)return -1;i=this.top++;this.mesh.count=this.top;}return i;}
  kill(i){this.mesh.instanceMatrix.array.fill(0,i*16,i*16+16);this.free.push(i);this.mark(i);}
  put(i,mat,cell,info,col){this.mesh.instanceMatrix.array.set(mat.elements,i*16);this.cell.array.set(cell,i*3);this.info.array.set(info,i*4);this.mesh.instanceColor.array.set(col,i*3);this.mark(i);}
  // Only the pages of 128 blocks that changed go to the graphics card. Neighbouring pages travel together.
  flush(){if(!this.pages.size)return;const P=[...this.pages].sort((a,b)=>a-b),R=[];for(const p of P){const l=R.at(-1);if(l&&p-l[1]<=2)l[1]=p;else R.push([p,p]);}this.pages.clear();
    for(const t of[this.mesh.instanceMatrix,this.cell,this.info,this.mesh.instanceColor]){for(const[a,b]of R){const o=a*128,n=Math.min(this.n,(b+1)*128)-o;t.addUpdateRange(o*t.itemSize,n*t.itemSize);}t.needsUpdate=true;}}
}
const M2=new THREE.Matrix4(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),V2=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),AX=new THREE.Vector3(1,0,0),Q2=new THREE.Quaternion();
// House trim: doors, shutters, sills, eaves, gutters, ridge caps, chimney stacks and a stone plinth.
// Each piece hangs on one block; when that block goes, the piece breaks off and tumbles to the ground.
const TC=new THREE.Color(),EU=new THREE.Euler();
class Trim{
  constructor(scene,n){this.n=n;const m=new THREE.MeshStandardMaterial({roughness:.78,metalness:.04});m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.uniforms.uSnowy=snowU;Object.assign(s.uniforms,CUT);s.vertexShader=CUTU+'varying vec3 vTp;varying float vTu;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTp=(instanceMatrix*vec4(position,1.)).xyz;vTu=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)))).y;\n'+CUTV);
      s.fragmentShader='varying vec3 vTp;varying float vTu;uniform sampler2D uN;uniform float uSnowy;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 tn=texture2D(uN,vTp.xy*.35+vTp.zx*.21);diffuseColor.rgb*=.78+.34*tn.g;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.5,.45),smoothstep(.6,.85,tn.b)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.92),uSnowy*smoothstep(.6,.9,vTu+(tn.r-.5)*.4));');};
    this.mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),m,n);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);this.mesh.count=0;scene.add(this.mesh);this.reset();}
  reset(){this.items=[];this.open=[];this.fall=[];this.mesh.count=0;this.d=true;}
  add(s){if(!s.decor)return;s.trimMap=new Map();for(const d of s.decor){if(d.off)continue;const k=s.idx(...d.c);if(!this.open.length&&this.items.length>=this.n)break;if(k<0||!s.c[k])continue;const k2=d.c2?s.idx(...d.c2):-1;if(k2>=0&&!s.c[k2])continue;const i=this.open.length?this.open.pop():this.items.length,it={d,p:new THREE.Vector3(s.x+d.p[0],s.y+d.p[1],s.z+d.p[2]),q:new THREE.Quaternion().setFromEuler(EU.set(...(d.r||[0,0,0]))),s:new THREE.Vector3(...d.s),v:null};
      this.items[i]=it;this.write(i);TC.set(d.col).toArray(this.mesh.instanceColor.array,i*3);if(!s.trimMap.has(k))s.trimMap.set(k,[]);s.trimMap.get(k).push(i);if(k2>=0)s.trimMap.has(k2)?s.trimMap.get(k2).push(i):s.trimMap.set(k2,[i]);}
    this.mesh.count=this.items.length;this.mesh.instanceColor.needsUpdate=true;}
  hide(s){if(!s.trimMap)return;const z=this.mesh.instanceMatrix.array;for(const l of s.trimMap.values())for(const i of l){const it=this.items[i];if(!it||it.v||it.out)continue;it.out=true;z.fill(0,i*16,i*16+16);this.open.push(i);}s.trimMap=null;this.d=true;}
  write(i){const it=this.items[i];M.compose(it.p,it.q,it.s);this.mesh.instanceMatrix.array.set(M.elements,i*16);this.d=true;}
  drop(s,k){const l=s.trimMap?.get(k);if(!l)return;s.trimMap.delete(k);for(const i of l){const it=this.items[i];if(it.v||it.out)continue;it.d.off=true;it.v=new THREE.Vector3(rand(-3.5,3.5),rand(1,5.5),rand(-3.5,3.5));it.w=new THREE.Vector3(rand(-7,7),rand(-7,7),rand(-7,7));it.rest=0;this.fall.push(i);}}
  update(dt,ter){if(this.fall.length){const keep=[];for(const i of this.fall){const it=this.items[i];it.v.y-=17*dt;it.p.addScaledVector(it.v,dt);const l=it.w.length();if(l>.01){Q2.setFromAxisAngle(V.copy(it.w).multiplyScalar(1/l),l*dt);it.q.premultiply(Q2).normalize();}
      const g=ter.at(it.p.x,it.p.z)+Math.min(it.s.x,it.s.y,it.s.z)*.5+.02;if(it.p.y<g){it.p.y=g;it.v.multiplyScalar(.35);it.v.y=Math.abs(it.v.y)*.3;it.w.multiplyScalar(.45);if(it.v.length()<.9)it.rest++;}this.write(i);if(it.rest<4)keep.push(i);}this.fall=keep;}
    if(this.d){this.mesh.instanceMatrix.needsUpdate=true;this.d=false;}}
}
const NONE=[];
// A building seen from far away: the same walls and roof, but joined into a few large faces.
const PAINT=new THREE.Color();
function farShape(s){const P=[],N=[],U=[],A=[],C=[],X=[],F=s.c,nx=s.nx,ny=s.ny,nz=s.nz,wear=s.wear||0,sd=s.seed,at=(x,y,z)=>{const i=s.idx(x,y,z);return i>=0&&F[i]&&!s.shape.has(i)?F[i]:0;};
  const quad=(p,n,uv,l,t)=>{const b=P.length/3;for(let k=0;k<4;k++){P.push(s.x+p[k][0],s.y+p[k][1],s.z+p[k][2]);N.push(...n);U.push(...uv[k]);A.push(l,p[k][1],wear,sd);C.push(...t);}X.push(b,b+1,b+2,b,b+2,b+3);};
  // Joins equal blocks on one face of a layer into rectangles. (u,v) runs over the layer.
  const face=(nu,nv,get,make)=>{const g=new Int16Array(nu*nv);for(let v=0;v<nv;v++)for(let u=0;u<nu;u++)g[v*nu+u]=get(u,v);for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){const l=g[v*nu+u];if(!l)continue;let w=1,h=1;while(u+w<nu&&g[v*nu+u+w]===l)w++;o:while(v+h<nv){for(let k=0;k<w;k++)if(g[(v+h)*nu+u+k]!==l)break o;h++;}for(let b=0;b<h;b++)for(let a=0;a<w;a++)g[(v+b)*nu+u+a]=0;make(u,v,w,h,l-1);}};
  const tint=(x,y,z)=>s.tc.get(s.idx(x,y,z))||s.tint;
  for(const d of[-1,1]){for(let z=0;z<nz;z++)face(nx,ny,(x,y)=>at(x,y,z)&&!at(x,y,z+d)?at(x,y,z):0,(x,y,w,h,l)=>{const Z=d<0?z:z+1,p=[[x,y,Z],[x+w,y,Z],[x+w,y+h,Z],[x,y+h,Z]],q=d>0?p:[p[1],p[0],p[3],p[2]];quad(q,[0,0,d],q.map(v=>[v[0],v[1]]),l,tint(x,y,z));});
    for(let x=0;x<nx;x++)face(nz,ny,(z,y)=>at(x,y,z)&&!at(x+d,y,z)?at(x,y,z):0,(z,y,w,h,l)=>{const Q=d<0?x:x+1,p=[[Q,y,z],[Q,y,z+w],[Q,y+h,z+w],[Q,y+h,z]],q=d<0?p:[p[1],p[0],p[3],p[2]];quad(q,[d,0,0],q.map(v=>[v[2],v[1]]),l,tint(x,y,z));});}
  for(let y=0;y<ny;y++)face(nx,nz,(x,z)=>at(x,y,z)&&!at(x,y+1,z)?at(x,y,z):0,(x,z,w,h,l)=>quad([[x,y+1,z+h],[x+w,y+1,z+h],[x+w,y+1,z],[x,y+1,z]],[0,1,0],[[x,z+h],[x+w,z+h],[x+w,z],[x,z]],l,tint(x,y,z)));
  // Sloped roof pieces and floors: one long slab for each unbroken run.
  const v=new THREE.Vector3();for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const i=s.idx(x,y,z),h=s.shape.get(i);if(!F[i]||!h||h.az)continue;let w=1;const k=F[i];if(!h.a&&y<ny-3&&!s.cut)continue;while(x+w<nx&&F[i+w]===k&&s.shape.get(i+w)?.a===h.a)w++;const sx=w/2,sy=h.s[1]/2,sz=h.s[2]/2,cx=x+w/2,c=Math.cos(h.a),q=Math.sin(h.a),pt=(a,b,e)=>{v.set(a*sx,b*sy,e*sz);return[cx+v.x,y+.5+(h.o||0)+v.y*c-v.z*q,z+.5+v.y*q+v.z*c];};
    for(const e of[1,-1]){const r=[pt(-1,e,e),pt(1,e,e),pt(1,e,-e),pt(-1,e,-e)];quad(r,[0,c*e,q*e],[[x,z+1],[x+w,z+1],[x+w,z],[x,z]],k-1,tint(x,y,z));}x+=w-1;}
  if(GFX.gables){// Fill the steps under a sloped roof with triangles, and give the roof its overhang and pale edge boards.
    for(const[x,y,z,dir,l]of s.wedges||[]){if(!F[s.idx(x,y,z)])continue;for(const d of[-1,1]){const Q=d<0?x:x+1,T=dir<0?[z+1,1]:dir>0?[z,1]:[z+.5,.5],p=[[Q,y,z],[Q,y,z+1],[Q,y+T[1],T[0]],[Q,y+T[1],T[0]]],q=d<0?p:[p[1],p[0],p[2],p[3]];quad(q,[d,0,0],q.map(v=>[v[2],v[1]]),l,tint(x,y,z));}}
    if(s.eaves&&!s.cut&&!s.touched){const H=s.roofY,h=nz/2,W=[1.25,1.2,1.08],rf=s.roof??L.ROOF;for(const e of[-1,1]){const Z=e<0?0:nz,p=[[-.12,H-.62,Z+e*.62],[nx+.12,H-.62,Z+e*.62],[nx+.12,H+.12,Z-e*.12],[-.12,H+.12,Z-e*.12]],q=e>0?p:[p[1],p[0],p[3],p[2]];quad(q,[0,.707,.707*e],q.map(v=>[v[0],v[1]*1.4]),rf,s.tint);
      const f=[[0,H-.8,Z+e*.63],[nx,H-.8,Z+e*.63],[nx,H-.55,Z+e*.63],[0,H-.55,Z+e*.63]],g=e>0?f:[f[1],f[0],f[3],f[2]];quad(g,[0,0,e],g.map(v=>[v[0],v[1]]),L.PLASTER,W);
      for(const d of[-1,1]){const X=d<0?-.13:nx+.13,b=[[X,H-.75,Z+e*.6],[X,H-.45,Z+e*.6],[X,H+h+.12,nz/2],[X,H+h-.2,nz/2]],k=[...b].reverse();quad(b,[d,0,0],b.map(v=>[v[2],v[1]]),L.PLASTER,W);quad(k,[d,0,0],k.map(v=>[v[2],v[1]]),L.PLASTER,W);}}
      const cx=nx-2.5,cy=H+Math.ceil(h)-.6,cz=Math.floor(h)-.5,r=.46,t=cy+2.5;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const A=[cx+a*r-b*r,cy,cz+b*r+a*r],B=[cx+a*r+b*r,cy,cz+b*r-a*r],q=[A,B,[B[0],t,B[2]],[A[0],t,A[2]]];quad(q,[a,0,b],q.map(v=>[v[0]+v[2],v[1]]),L.BRICK,[.72,.6,.54]);}
      {const q=[[cx-r,t,cz+r],[cx+r,t,cz+r],[cx+r,t,cz-r],[cx-r,t,cz-r]];quad(q,[0,1,0],q.map(v=>[v[0],v[2]]),L.PLASTER,[.4,.36,.32]);}}}
  // Doors, shutters, sills and drains, painted flat on the wall, so nothing seems to be added as you come closer.
  if(GFX.shutters)for(const d of s.decor||[]){if(d.off||d.r)continue;const k=s.idx(...d.c);if(k<0||!F[k])continue;const[x,y,z]=d.p,[a,b,c]=d.s;let n=null,p;if(z>nz-.05||z<.05){if(a*b<.09)continue;const e=z<.05?-1:1,Z=z+e*c/2;n=[0,0,e];p=[[x-a/2,y-b/2,Z],[x+a/2,y-b/2,Z],[x+a/2,y+b/2,Z],[x-a/2,y+b/2,Z]];if(e<0)p=[p[1],p[0],p[3],p[2]];}else if(x>nx-.05||x<.05){if(c*b<.09)continue;const e=x<.05?-1:1,X=x+e*a/2;n=[e,0,0];p=[[X,y-b/2,z-c/2],[X,y-b/2,z+c/2],[X,y+b/2,z+c/2],[X,y+b/2,z-c/2]];if(e>0)p=[p[1],p[0],p[3],p[2]];}if(!n)continue;const q=PAINT.set(d.col);quad(p,n,p.map(v=>[n[0]?v[2]:v[0],v[1]]),L.PLASTER,[q.r/.48,q.g/.44,q.b/.37]);}
  // Large pieces set at an angle, such as the panels of a tent or a dome.
  for(const d of s.decor||[]){if(!d.big||d.off)continue;const k=s.idx(...d.c);if(k<0||!F[k])continue;const q=new THREE.Quaternion().setFromEuler(EU.set(...(d.r||[0,0,0]))),c=PAINT.set(d.col),t=[c.r/.48,c.g/.44,c.b/.37],w=(x,y,z)=>{v.set(x*d.s[0]/2,y*d.s[1]/2,z*d.s[2]/2).applyQuaternion(q);return[d.p[0]+v.x,d.p[1]+v.y,d.p[2]+v.z];},
    f=(n,a,b,c,e)=>{const p=[w(...a),w(...b),w(...c),w(...e)];v.set(...n).applyQuaternion(q);if(v.y<-.5)return;quad(p,[v.x,v.y,v.z],p.map(o=>[o[0]+o[2],o[1]]),d.lay??L.PLASTER,t);};
    f([0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]);f([0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]);f([1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]);f([-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]);f([0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]);}
  if(!P.length){P.push(0,-99,0);N.push(0,1,0);U.push(0,0);A.push(0,0,0,0);C.push(0,0,0);X.push(0,0,0);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aFar',new THREE.Float32BufferAttribute(A,4));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(X);return g;}
function farMaterial(T){const m=new THREE.MeshStandardMaterial({roughness:.92,metalness:0,vertexColors:true});m.defines={USE_UV:''};m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:{value:T},uN:{value:NOISE},uSnowy:snowU,uWar:warU,uMud:mudU});s.vertexShader='attribute vec4 aFar;varying vec4 vF;varying vec2 vQ;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=aFar;vQ=uv;vUp=normal.y;');
  s.fragmentShader='precision highp sampler2DArray;uniform sampler2DArray uT;uniform sampler2D uN;uniform float uSnowy,uWar,uMud;varying vec4 vF;varying vec2 vQ;varying float vUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float lay=floor(vF.x+.5);bool wn=lay<2.||lay==10.||lay==12.||lay==14.||lay==17.;vec4 t=texture(uT,vec3(vQ/3.,vUp>.9&&wn?5.:lay)),n1=texture2D(uN,(vQ+vF.w*7.)*.06),n2=texture2D(uN,(vQ+vF.w*3.)*.33);vec3 bc=t.rgb;if(wn&&vUp<.9)bc=mix(bc,vec3(.05,.06,.07)+.05*n1.r,smoothstep(.75,.4,t.a));
    bc*=.58+.42*n1.r+.32*n2.g;bc=mix(bc,bc*vec3(.52,.47,.42),smoothstep(.58,.85,n1.b*.55+n1.g*.5)*.75);bc*=mix(.55,1.,smoothstep(-.4,1.8,vF.y));bc*=1.-vF.z*.5*n1.g;if(uMud>.5&&lay>7.5&&lay<8.5)bc=vec3(.62,.47,.3)*(.45+1.1*dot(bc,vec3(.6,.3,.1)));
    diffuseColor.rgb*=bc;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.92),uSnowy*smoothstep(.35,.7,vUp+(n1.r-.5)*.5));`);};return m;}
export class World{
  constructor(scene,ter,fx,low){this.scene=scene;this.ter=ter;this.fx=fx;const T=facadeTextures(),box=new THREE.BoxGeometry(1,1,1),br=[0,1,2].map(brokenGeometry),cm=blockMaterial(T,true),cd=chipDepth();this.mat=blockMaterial(T);this.T=T;this.grid=new Map();
    this.whole=new Pool(scene,box,this.mat,low?17000:30000);this.chip=[5000,2600,2600].map((n,k)=>new Pool(scene,br[k],cm,n,cd));this.low=low;this.wedge=[new Pool(scene,wedge(-1),this.mat,900),new Pool(scene,wedge(1),this.mat,900)];this.MAXD=low?420:800;this.debris=br.map(g=>new Pool(scene,g,cm,this.MAXD,cd));this.trim=new Trim(scene,low?5200:9000);this.smoulder=[];this.glassN=0;this.list=[];this.bodies=[];this.next=0;this.active=0;}
  clear(){this.grid=new Map();this.fc=0;if(this.far){this.scene.remove(this.far);this.far.dispose();this.far=null;}this.whole.reset();this.chip.forEach(p=>p.reset());this.wedge.forEach(p=>p.reset());this.debris.forEach(p=>p.reset());this.trim.reset();this.smoulder=[];this.glassN=0;this.list=[];this.bodies=[];this.next=0;}
  look(night,snow,war=0,mud=0){mudU.value=mud;nightU.value=night;snowU.value=snow;warU.value=war;}
  add(s){this.list.push(s);s.world=this;s.init();for(let i=Math.floor((s.x-1)/16);i<=Math.floor((s.x+s.nx+1)/16);i++)for(let j=Math.floor((s.z-1)/16);j<=Math.floor((s.z+s.nz+1)/16);j++){const k=i*4096+j,l=this.grid.get(k);l?l.push(s):this.grid.set(k,[s]);}return s;}
  // A building that was hit and then left behind gets a new far-off shape.
  reshape(s){const g=farShape(s),b=this.far;try{b.setGeometryAt(s.farId,g);}catch{/* too broken up to fit: the old shape stays */}b.setVisibleAt(s.farId,true);g.dispose();}
  near(x,z){return this.grid.get(Math.floor(x/16)*4096+Math.floor(z/16))||NONE;}
  // Once every building of a battle stands, make the light far-off version of each, all in one batch.
  settleIn(x,z){const G=[];let v=0,n=0;for(const s of this.list){const g=farShape(s);G.push(g);v+=g.rv=Math.ceil(g.attributes.position.count*1.7)+60;n+=g.ri=Math.ceil(g.index.count*1.7)+90;}if(!G.length)return;const b=this.far=new THREE.BatchedMesh(G.length,v,n,this.farMat??=farMaterial(this.T));b.castShadow=b.receiveShadow=true;b.sortObjects=false;const I=new THREE.Matrix4();G.forEach((g,i)=>{const id=b.addInstance(b.addGeometry(g,g.rv,g.ri));b.setMatrixAt(id,I);this.list[i].farId=id;g.dispose();});b.frustumCulled=false;this.scene.add(b);this.focus(x,z,1,0,true);}
  // Show the buildings you are close to block by block, and the rest as plain shapes. (dx,dz) is where the camera looks.
  focus(x,z,dx=1,dz=0,all){if(!all&&(this.fc=(this.fc+1)%4))return;const R=this.low?62:84,L=[];for(const s of this.list){const a=Math.max(s.x-x,x-s.x-s.nx,0),b=Math.max(s.z-z,z-s.z-s.nz,0),d=Math.hypot(a,b),cx=s.x+s.nx/2-x,cz=s.z+s.nz/2-z,l=Math.hypot(cx,cz)||1;s.near=d-(cx*dx+cz*dz)/l*22;if(d<16)s.near=-50;L.push(s);}
    L.sort((a,b)=>a.near-b.near);let room=this.low?15000:26000,busy=all?1e9:1,out=all?1e9:1;const on=[];for(const s of L){const want=s.near<R+(s.shown?10:0)&&(room-=s.alive*1.15)>0;if(!want){if(s.shown&&out-->0)s.hide();}else if(!s.shown)on.push(s);}
    for(const s of on){if(busy--<=0)break;s.show();}}
  spawn(m,cell,info,col,v,w,size=1){let b;const kd=KIND[info[0]];if(this.bodies.length<this.MAXD){b={k:kd,i:this.debris[kd].alloc(),p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Vector3(),s:new THREE.Vector3()};this.bodies.push(b);}else {b=this.bodies[this.next=(this.next+1)%this.MAXD];if(b.k!==kd){this.debris[b.k].kill(b.i);b.k=kd;b.i=this.debris[kd].alloc();}}
    m.decompose(b.p,b.q,b.s);b.s.multiplyScalar(size);if(info[0]===3||info[0]===17){b.s.z*=rand(.22,.5);b.s.x*=rand(.4,.8);}b.v.copy(v);b.w.copy(w);b.cell=cell;b.info=info;b.col=col;b.sleep=0;b.hit=false;b.age=0;this.debris[kd].put(b.i,m,cell,info,col);return b;}
  // Solid test at a point. Returns [structure, index] or null.
  hit(x,y,z){for(const s of this.near(x,z)){if(x<s.x-.1||x>s.x+s.nx+.1||y<s.y-.1||y>s.top+.1||z<s.z||z>s.z+s.nz)continue;const i=s.idx(Math.floor(x-s.x),Math.floor(y-s.y),Math.floor(z-s.z));if(i>=0&&s.c[i])return{s,i};}return null;}
  // Highest thing to stand on at x that is no more than one step above y.
  floor(x,y,z=0){let g=this.ter.at(x,z);for(const s of this.near(x,z)){if(x<s.x||x>=s.x+s.nx||s.z>z||s.z+s.nz<=z)continue;const ix=Math.floor(x-s.x),iz=Math.floor(z-s.z);for(let iy=Math.min(s.ny-1,Math.floor(y+1.15-s.y)-1);iy>=0;iy--){if(s.c[s.idx(ix,iy,iz)]){g=Math.max(g,s.y+iy+1);break;}}}return g;}
  blast(x,y,z,R,power,kick=1){let n=0;for(const s of this.list)n+=s.blast(x,y,z,R,power,kick);return n;}
  update(dt,units,sfx){
    const ter=this.ter,pile=ter.pile;this.active=0;let ch=false,loud=0;
    for(const b of this.bodies){if(b.sleep>6)continue;this.active++;b.age+=dt;ch=true;b.v.y-=17*dt;b.p.addScaledVector(b.v,dt);
      const l=b.w.length();if(l>.01){Q2.setFromAxisAngle(V.copy(b.w).multiplyScalar(1/l),l*dt);b.q.premultiply(Q2).normalize();}
      const k=ter.pileIdx(b.p.x,b.p.z),r=.36*Math.min(b.s.x,b.s.y,b.s.z),g=Math.max(ter.at(b.p.x,b.p.z)+Math.min(pile[k],2.6),b.p.y<-40?0:-99)+r;
      const sp=b.v.length();
      if(!b.hit&&sp>6)for(const u of units)if(!u.dead&&Math.abs(b.p.z-u.z)<2.6&&Math.abs(b.p.x-u.x)<u.hl&&b.p.y<u.y+u.ht&&b.p.y>u.y){b.hit=true;u.crush(b.s.x*sp*.16);b.v.multiplyScalar(.3);b.v.x+=rand(-3,3);break;}
      if(b.p.y<g){if(sp>5){loud+=.03;if(Math.random()<.22)this.fx.dust(b.p.x,g,b.p.z,1.1+b.s.x);}
        b.p.y=g;b.v.y=Math.abs(b.v.y)*.2;b.v.x*=.55;b.v.z*=.55;b.w.multiplyScalar(.5);
        if(sp<1.6){b.sleep++;if(b.sleep===6)pile[k]+=.42*b.s.x*b.s.y*b.s.z;}}
      if(this.map?.water&&b.p.y<this.map.water.y&&!b.wet){b.wet=true;this.fx.splash(b.p.x,this.map.water.y,b.p.z,.6);b.v.multiplyScalar(.3);}
      M.compose(b.p,b.q,b.s);{const D=this.debris[b.k];D.mesh.instanceMatrix.array.set(M.elements,b.i*16);D.mark(b.i);}}
    if(loud>.1)sfx.rubble(Math.min(1,loud));
    for(const s of this.list)if(s.recheck>0&&(s.recheck-=dt)<=0)s.settle();
    this.trim.update(dt,ter);
    // Fallen buildings smoulder for a while; broken windows tinkle.
    this.smoulder=this.smoulder.filter(q=>{q.t-=dt;if(Math.random()<dt*3.2)this.fx.smoke(q.x+rand(-q.w,q.w),q.y+rand(.5,2),q.z+rand(-q.d,q.d),rand(2,3.4),4.5,.075,.42,2.4);if(q.t>q.T*.4&&Math.random()<dt*2.5)this.fx.flame(q.x+rand(-q.w,q.w)*.7,q.y+rand(0,1.2),q.z+rand(-q.d,q.d)*.7,1.1);return q.t>0;});
    if(this.glassN>0){if(sfx.gate('glass',70))sfx.glass?.(Math.min(1,this.glassN*.25));this.glassN=0;}
    this.whole.flush();this.chip.forEach(p=>p.flush());this.wedge.forEach(p=>p.flush());this.debris.forEach(p=>p.flush());}
  // The ground moved: buildings near it must re-check their footing.
  undermine(x,R,z){for(const s of this.list)if(x+R>s.x-1&&x-R<s.x+s.nx+1&&(z===undefined||z+R>s.z-1&&z-R<s.z+s.nz+1))s.recheck=s.recheck>0?s.recheck:.12;}
}
// The triangle left under a sloped roof piece at the end of a building. dir -1: roof climbs towards +z.
function wedge(dir){const g=new THREE.BufferGeometry(),lo=-dir*.5,P=[[.5*dir,-.5],[lo,-.5],[lo,.5]],p=[],f=(...v)=>p.push(...v.flat());const at=(x,i)=>[x,P[i][1],P[i][0]];
  const tri=(a,b,c)=>f(a,b,c),quad=(i,j)=>{tri(at(-.5,i),at(.5,i),at(.5,j));tri(at(-.5,i),at(.5,j),at(-.5,j));};tri(at(.5,0),at(.5,1),at(.5,2));tri(at(-.5,0),at(-.5,2),at(-.5,1));quad(0,1);quad(1,2);quad(2,0);
  // Make every face point outwards whichever way the slope runs.
  const c=[0,-1/6,(P[0][0]+P[1][0]+P[2][0])/3],u=new THREE.Vector3(),v=new THREE.Vector3(),n=new THREE.Vector3();for(let i=0;i<p.length;i+=9){u.set(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]);v.set(p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]);n.crossVectors(u,v);if(n.x*(p[i]-c[0])+n.y*(p[i+1]-c[1])+n.z*(p[i+2]-c[2])<0)for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t;}}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;}
export class Structure{
  // x,z: left/back corner; sizes in metres (one block = one metre)
  constructor(x,y,z,nx,ny,nz,o={}){Object.assign(this,{x,y,z,nx,ny,nz,tint:[1,1,1],hpMul:1,name:'',recheck:0},o);const n=nx*ny*nz;this.c=new Uint8Array(n);this.hp=new Float32Array(n);this.inst=new Int32Array(n).fill(-1);this.pool=new Uint8Array(n);this.shape=new Map();this.tc=new Map();this.seed=Math.random();this.top=y+ny;}
  idx(x,y,z){return x<0||y<0||z<0||x>=this.nx||y>=this.ny||z>=this.nz?-1:(y*this.nz+z)*this.nx+x;}
  set(x,y,z,l,shape,tint){const i=this.idx(x,y,z);if(i<0)return;this.c[i]=l+1;if(shape)this.shape.set(i,shape);else this.shape.delete(i);if(tint)this.tc.set(i,tint);}
  del(x,y,z){const i=this.idx(x,y,z);if(i>=0)this.c[i]=0;}
  box(x0,x1,y0,y1,z0,z1,l,t){for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)this.set(x,y,z,l,null,t);}
  xyz(i){const x=i%this.nx,r=(i-x)/this.nx,z=r%this.nz;return[x,(r-z)/this.nz,z];}
  matrix(i,x,y,z){V.set(this.x+x+.5,this.y+y+.5,this.z+z+.5);const s=this.shape.get(i);if(s){V.y+=s.o||0;Q.setFromAxisAngle(s.az?V2.set(0,0,1):AX,s.a);return M.compose(V,Q,V2.set(...s.s));}return M.makeTranslation(V.x,V.y,V.z);}
  // Bits 0-5: outer faces. 6-11: faces where a neighbour has been blown away. 12-17: faces that look into a room.
  info(i,x,y,z,char=this.ch[i]){let m=0;const F=this.full,sh=this.shape.get(i),at=(a,b,c)=>{const k=this.idx(a,b,c);return k>=0&&F[k]?k:-1;};
    if(sh){m=63;const d=sh.az?0:Math.sign(sh.a),B=[[1,0,0],[-1,0,0],0,0,[0,-d,1],[0,d,-1]];B.forEach((v,f)=>{if(!v)return;const k=at(x+v[0],y+v[1],z+v[2]);if(k>=0&&!this.c[k])m|=64<<f;});}
    else for(let f=0;f<6;f++){const[a,b,c]=N6[f],k=at(x+a,y+b,z+c);if(k<0){m|=1<<f;if(b||this.noRoom)continue;for(let X=x+a*2,Z=z+c*2;X>=0&&Z>=0&&X<this.nx&&Z<this.nz;X+=a,Z+=c)if(at(X,y,Z)>=0){m|=4096<<f;break;}}else if(!this.c[k])m|=64<<f;}
    return[this.c[i]-1,m,this.seed,Math.floor(Math.min(1,this.dm[i])*100)+Math.min(.98,char)];}
  col(i,x,y,z){const t=this.tc.get(i)||this.tint,k=.93+.14*((Math.sin(x*12.9+y*78.2+z*37.7+this.seed)*43758.5)%1+1)%1;return[t[0]*k,t[1]*k,t[2]*k];}
  init(){const n=this.c.length;this.full=this.c.slice();this.dm=new Float32Array(n);this.ch=new Float32Array(n);if(this.wear)this.dm.fill(this.wear);
    if(this.cut){for(const i of this.cut)if(i>=0)this.c[i]=0;this.orig=this.c;this.settle(true);}
    this.orig=this.c.slice();this.alive=0;for(let i=0;i<n;i++)if(this.c[i]){this.alive++;this.hp[i]=HP[this.c[i]-1]*this.hpMul;}this.total=this.alive;this.fills=new Map();}
  hide(){if(!this.shown)return;this.shown=false;const w=this.world;for(let i=0;i<this.c.length;i++){const k=this.inst[i];if(k>=0){(this.pool[i]?w.chip[this.pool[i]-1]:w.whole).kill(k);this.inst[i]=-1;}}this.pool.fill(0);for(const q of this.fills.values())for(const[p,j]of q)p.kill(j);this.fills.clear();for(const[p,j]of this.rub||[])p.kill(j);this.rub=null;w.trim.hide(this);if(w.far&&!this.touched)w.far.setVisibleAt(this.farId,true);else if(w.far&&this.farId!==undefined)w.reshape(this);}
  show(){if(this.shown)return;this.shown=true;const n=this.c.length;if(this.world.far)this.world.far.setVisibleAt(this.farId,false);for(let i=0;i<n;i++)if(this.c[i]){const[x,y,z]=this.xyz(i);const p=this.world.whole,k=p.alloc();if(k<0)continue;this.inst[i]=k;p.put(k,this.matrix(i,x,y,z),[x+.5,y+.5,z+.5],this.info(i,x,y,z),this.col(i,x,y,z));}
    for(const[x,z,e]of this.eaves||[]){const i=this.idx(x,this.roofY,z);if(!this.c[i])continue;const k=this.world.whole.alloc();if(k<0)break;V.set(this.x+x+.5,this.y+this.roofY-.33,this.z+(e<0?-.33:this.nz+.33));Q.setFromAxisAngle(AX,e*Math.PI/4);M.compose(V,Q,V2.set(1.02,.24,1));this.world.whole.put(k,M,[x+.5,this.roofY-.5,e<0?-.5:this.nz+.5],[this.roof??L.ROOF,63,this.seed,Math.floor((this.wear||0)*100)],this.col(-1,x,0,z));this.fills.set(i,[[this.world.whole,k]]);}
    for(const[x,y,z,dir,l]of this.wedges||[]){const i=this.idx(x,y,z);if(!this.c[i])continue;const p=dir?this.world.wedge[dir<0?0:1]:this.world.whole,k=p.alloc();if(k<0)continue;const m=this.matrix(-1,x,y,z);if(!dir)m.multiply(M2.makeTranslation(0,-.3,0)).multiply(M2.makeScale(1,.44,1));p.put(k,m,[x+.5,y+.5,z+.5],[l,63,this.seed,Math.floor((this.wear||0)*100)],this.col(-1,x,y,z));const q=this.fills.get(i);q?q.push([p,k]):this.fills.set(i,[[p,k]]);}
    if(this.cut||this.touched)this.edges(this.nx/2,0,0,99);if(this.cut)this.heap();this.world.trim.add(this);}
  // Old rubble round the foot of a ruin. It is only scenery, so tanks drive over it.
  heap(){const w=this.world,r=seeded(Math.round(this.x*7+this.z*3)),base=this.full.find(v=>v)-1,k0=KIND[base]===1?1:0,N=Math.round((this.nx+this.nz)*(w.low?.7:1.8));
    for(let j=0;j<N;j++){const t=r(),kd=t<.72?k0:t<.86?1:2,ins=r()<.4,p=w.chip[kd],k=p.alloc();if(k<0)return;(this.rub??=[]).push([p,k]);let x,z;if(ins){x=1+r()*(this.nx-2);z=1+r()*(this.nz-2);}else{const o=.2+r()*r()*2.4;if(r()<this.nx/(this.nx+this.nz)){x=r()*this.nx;z=r()<.5?-o:this.nz+o;}else{z=r()*this.nz;x=r()<.5?-o:this.nx+o;}}
      const s=.22+r()*.5;V.set(this.x+x,w.ter.at(this.x+x,this.z+z)+s*.22+(ins?r()*.5:0),this.z+z);Q.setFromEuler(EU.set(r()*6,r()*6,r()*6));V2.set(s,s,s);if(kd===1)V2.set(.2,.9+r()*1.6,.16);M.compose(V,Q,V2);p.put(k,M,[Math.floor(r()*9)+.5,Math.floor(2+r()*5)+.5,Math.floor(r()*9)+.5],[kd===0?base:kd===1?L.WOOD:L.CONCRETE,64*63,this.seed,30+r()*.4],this.tint);}}
  get health(){return this.alive/this.total;}
  free(i){this.touched=true;if(this.trimMap)this.world.trim.drop(this,i);const q=this.fills.get(i);if(q){for(const[p,j]of q)p.kill(j);this.fills.delete(i);}const k=this.inst[i];if(k>=0)(this.pool[i]?this.world.chip[this.pool[i]-1]:this.world.whole).kill(k);this.inst[i]=-1;this.c[i]=0;this.alive--;}
  // Bring one block's look up to date after damage; it swaps to a broken shape once a neighbour is gone.
  rough(i,x,y,z){if(this.inst[i]<0)return;const w=this.world,f=this.info(i,x,y,z);let p=this.pool[i]?w.chip[this.pool[i]-1]:w.whole;
    if(!this.pool[i]&&f[1]>>6&63){const kd=KIND[f[0]],q=w.chip[kd],k=q.alloc();if(k>=0){p.kill(this.inst[i]);this.pool[i]=kd+1;this.inst[i]=k;p=q;}}
    p.put(this.inst[i],this.matrix(i,x,y,z),[x+.5,y+.5,z+.5],f,this.col(i,x,y,z));}
  eject(i,x,y,z,v,w,char=0,size=1){const f=this.info(i,x,y,z,char);f[1]=(f[1]&63)|64*63;const m=this.matrix(i,x,y,z),c=this.col(i,x,y,z);this.world.spawn(m,[x+.5,y+.5,z+.5],f,c,v,w,size);this.free(i);}
  blast(px,py,pz,R,power,kick){
    const lx=px-this.x,ly=py-this.y,lz=pz-this.z;if(lx<-R||ly<-R||lz<-R||lx>this.nx+R||ly>this.ny+R||lz>this.nz+R)return 0;
    // The player's own shells barely scratch the relay they are guarding.
    if(this.relay&&!this.world.hostile)power*=.12;
    let n=0;const v=new THREE.Vector3(),w=new THREE.Vector3();this.touched=true;if(!this.shown&&this.near<150)this.show();
    for(let y=Math.max(0,Math.floor(ly-R));y<=Math.min(this.ny-1,ly+R);y++)for(let z=Math.max(0,Math.floor(lz-R));z<=Math.min(this.nz-1,lz+R);z++)for(let x=Math.max(0,Math.floor(lx-R));x<=Math.min(this.nx-1,lx+R);x++){
      const i=this.idx(x,y,z);if(!this.c[i])continue;const dx=x+.5-lx,dy=y+.5-ly,dz=z+.5-lz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>R)continue;
      this.hp[i]-=power*(1-d/R*.85)*rand(.75,1.25);
      if(this.hp[i]<=0){const k=kick*(1-d/R*.6)*rand(5,13)/(d+.7);v.set(dx*k+rand(-1.5,1.5),dy*k+rand(1,5),dz*k+rand(-1,3.5));w.set(rand(-7,7),rand(-7,7),rand(-7,7));n++;this.shards(i,x,y,z,v);
        if(Math.random()<.68)this.eject(i,x,y,z,v,w,rand(.1,.65),rand(.45,.95));else{this.world.fx.dust(this.x+x,this.y+y,this.z+z,1.5);this.free(i);}}
      else{const h=1-d/R;this.dm[i]=Math.min(1,this.dm[i]+.18+h*.5);this.ch[i]=Math.min(.8,this.ch[i]+h*rand(.1,.45));this.rough(i,x,y,z);}}
    if(n){this.edges(lx,ly,lz,R+1.6);this.recheck=.1;}return n;}
  // Glass from window walls, splinters from timber and tiles.
  shards(i,x,y,z,v){const l=this.c[i]-1,F=this.world.fx,X=this.x+x+.5,Y=this.y+y+.5,Z=this.z+z+.5;if(GLASS_LAYERS.has(l)&&this.dm[i]<.3){this.world.glassN++;for(let k=0;k<4;k++)F.add({x:X,y:Y,z:Z,vx:v.x*.6+rand(-3,3),vy:v.y*.5+rand(0,4),vz:v.z*.6+rand(-3,3),life:rand(.6,1.3),s0:rand(.05,.1),s1:.03,c:[.75,.88,1],a:1,heat:.12,g:16,drag:.3,str:1});}
    else if(KIND[l]===1)for(let k=0;k<3;k++)F.add({x:X,y:Y,z:Z,vx:v.x*.5+rand(-2.5,2.5),vy:v.y*.5+rand(1,4),vz:v.z*.5+rand(-2.5,2.5),life:rand(1,2),s0:rand(.07,.13),c:l===7?[.32,.2,.16]:l===16?[.2,.22,.25]:[.36,.27,.16],a:1,g:16,drag:.2,vr:rand(-9,9),clod:1});}
  edges(lx,ly,lz,R,N=N6){for(let y=Math.max(0,Math.floor(ly-R));y<=Math.min(this.ny-1,ly+R);y++)for(let z=0;z<this.nz;z++)for(let x=Math.max(0,Math.floor(lx-R));x<=Math.min(this.nx-1,lx+R);x++){const i=this.idx(x,y,z);if(!this.c[i])continue;for(const[a,b,c]of N){const k=this.idx(x+a,y+b,z+c);if(k>=0&&this.full[k]&&!this.c[k]){this.rough(i,x,y,z);break;}}}}
  // Load check: a block holds if a short enough chain of blocks leads down to firm ground.
  settle(quiet){
    const n=this.c.length,dist=new Float32Array(n).fill(99),buckets=Array.from({length:40},()=>[]),ter=this.world.ter;
    for(let z=0;z<this.nz;z++)for(let x=0;x<this.nx;x++)for(let y=0;y<Math.min(this.ny,this.anchorH||2);y++){const i=this.idx(x,y,z);if(this.c[i]&&(this.relay&&y<2||this.y+y<ter.at(this.x+x+.5,this.z+z+.5)+.75)){dist[i]=0;buckets[0].push(i);}}
    for(let b=0;b<40;b++)for(let q=0;q<buckets[b].length;q++){const i=buckets[b][q];if(dist[i]*2<b)continue;const[x,y,z]=this.xyz(i);for(const[a,c,d,w]of N10){const k=this.idx(x+a,y+c,z+d);if(k<0||!this.c[k])continue;const nd=dist[i]+w;if(nd<dist[k]&&nd<=REACH[this.c[k]-1]+(this.reach||0)){dist[k]=nd;buckets[Math.min(39,Math.round(nd*2))].push(k);}}}
    // A storey that has lost most of its walls cannot carry what is above it.
    let give=0;if(!this.bridge&&!this.relay&&this.ny>4){const a=this.nx*this.nz,had=new Int32Array(this.ny),now=new Int32Array(this.ny);let gx=0,gn=0;for(let i=0;i<n;i++){const y=i/a|0;if(this.orig[i])had[y]++;if(this.c[i]&&dist[i]<90)now[y]++;}
      for(let y=0;y<this.ny-2;y++)if(had[y]>5&&now[y]<had[y]*.56){let up=0;for(let k=y+1;k<this.ny;k++)up+=now[k];if(up<14)continue;for(let i=y*a;i<(y+1)*a;i++)if(this.orig[i]&&!this.c[i]){gx+=i%this.nx;gn++;}give=clamp((gx/Math.max(1,gn)-this.nx/2+.5)*.13,-.34,.34)||.05;for(let i=(y+1)*a;i<n;i++)dist[i]=99;break;}}
    const fall=[];let cx=0,sx=0,sn=0,lo=1e9;for(let i=0;i<n;i++)if(this.c[i]){const x=i%this.nx;if(dist[i]>90){fall.push(i);cx+=x;}else{sx+=x;sn++;}}
    if(!fall.length)return 0;if(quiet){for(const i of fall)this.c[i]=0;return 0;}cx/=fall.length;for(const i of fall)lo=Math.min(lo,this.xyz(i)[1]);
    const lean=give?give+rand(-.08,.08):clamp((sn?(cx-sx/sn)*.12:rand(-.25,.25))+rand(-.1,.1),-.42,.42),v=new THREE.Vector3(),w=new THREE.Vector3(),big=fall.length>this.world.MAXD*.7?.7*this.world.MAXD/fall.length:1;
    for(const i of fall){const[x,y,z]=this.xyz(i),h=y-lo;if(Math.random()>big){this.free(i);continue;}v.set(lean*h+rand(-.5,.5),-Math.abs(lean)*Math.abs(x-cx)*.5-h*.02,rand(-.5,.8)+h*.04);w.set(rand(-.7,.9),rand(-.4,.4),-lean*1.6+rand(-.5,.5));this.eject(i,x,y,z,v,w,rand(0,.2),rand(.96,1.02));}
    const c=Math.min(26,4+fall.length/6);for(let k=0;k<c;k++)this.world.fx.cloud(this.x+rand(-1,this.nx+1),this.y+rand(0,2)+Math.min(lo,4),this.z+rand(0,this.nz+2),rand(3,5.5));
    if(fall.length>25){this.world.onCollapse?.(this,fall.length);const T=rand(14,24);this.world.smoulder.push({x:this.x+this.nx/2,y:this.y+Math.min(lo,3),z:this.z+this.nz/2,w:this.nx*.4,d:this.nz*.4,t:T,T});if(this.world.smoulder.length>8)this.world.smoulder.shift();}this.edges(this.nx/2,this.ny/2,this.nz/2,99);return fall.length;}
}
const N6=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const N10=[[0,1,0,0],[0,-1,0,1.5],[1,0,0,1],[-1,0,0,1],[0,0,1,1],[0,0,-1,1],[1,1,0,1],[-1,1,0,1],[0,1,1,1],[0,1,-1,1]];
// ---- Blueprints ----------------------------------------------------------
const slope=(dir,l=1.42)=>({a:dir*Math.PI/4,s:[1.02,.3,l]});
const SLAB={a:0,s:[1.01,.36,1.01],o:.32},DECK={a:0,s:[1.01,.16,1.01],o:.42};
const shell=(s,h,w,floors,plainEnds)=>{for(let y=0;y<h;y++)for(let z=0;z<s.nz;z++)for(let x=0;x<s.nx;x++){const e=x===0||x===s.nx-1||z===0||z===s.nz-1;if(e)s.set(x,y,z,plainEnds!==undefined&&(x===0||x===s.nx-1)&&z>0&&z<s.nz-1?plainEnds:w);else if(floors&&y%3===2)s.set(x,y,z,floors===true?L.CONCRETE:floors,floors===true?SLAB:DECK);}};
const CORE={[L.BRICKWIN]:L.BRICK,[L.PLASTERWIN]:L.PLASTER,[L.STONEWIN]:L.STONE,[L.TIMBERWIN]:L.PLASTER,[L.LOGWIN]:L.WOOD,[L.WOOD]:L.WOOD};
// Knock a building about: it is cut down towards one corner, and fire has eaten holes in the roof.
function ruinate(s,k,seed){const r=seeded(seed),cx=r()<.5?0:s.nx,cz=r()<.5?0:s.nz,ox=r()*50;s.cut=[];s.wear=.42;s.ruin=true;for(let x=0;x<s.nx;x++)for(let z=0;z<s.nz;z++){const d=Math.hypot((x+.5-cx)/s.nx,(z+.5-cz)/s.nz),top=s.ny*(1-k*smooth(1.05,.15,d))-r()*1.6;for(let y=Math.max(1,Math.round(top));y<s.ny;y++)s.cut.push(s.idx(x,y,z));if(s.roofY)for(let y=s.roofY+1;y<s.ny;y++){const i=s.idx(x,y,z),c=s.c[i]-1;if((c===s.roof||c===L.ROOF)&&noise2(x*.42+ox,z*.5,seed)<.25+k*.45)s.cut.push(i);}}return s;}
const gable=(s,h)=>{const half=s.nz/2,RF=s.roof??L.ROOF;for(let k=0;k<Math.ceil(half);k++)for(let x=0;x<s.nx;x++){const a=k,b=s.nz-1-k;if(a===b)s.set(x,h+k,a,RF,{a:0,s:[1.02,.35,1.3]});else{s.set(x,h+k,a,RF,slope(-1));s.set(x,h+k,b,RF,slope(1));}
    if(x===0||x===s.nx-1){const l=s.gab??L.BRICK;(s.wedges??=[]).push(...(a===b?[[x,h+k,a,0,l]]:[[x,h+k,a,-1,l],[x,h+k,b,1,l]]));}if(x===0||x===s.nx-1)for(let z=a+1;z<b;z++)s.set(x,h+k,z,s.gab??L.BRICK);}};
const SHUT=[0x2f4a34,0x3c5466,0x6a2620,0x5a4030,0x33403f],DOOR=[0x4a2e1c,0x2c3b48,0x5c1f1a,0x2f3d2b],FASC=0xe2dccd,STONE=0x8a857c,GUT=0x3a3a38,RIDGE=0x3b302a,BRK=GFX.gables?0x73503f:0x7a4535,GLASS=0x1d2a30,FRAME=0xd8d2c2;
function trimHouse(s,h,st,wall){const D=s.decor=[],r=seeded(Math.round(s.x*13+s.z*7)),pk=a=>a[Math.floor(r()*a.length)],nx=s.nx,nz=s.nz,half=Math.ceil(nz/2),sh=pk(SHUT),door=pk(DOOR),Q4=Math.PI/4;
  const put=(c,p,sz,col,rot)=>D.push({c,p,s:sz,col,r:rot}),slate=s.roof===L.SLATE,thatch=s.roof===L.THATCH,log=wall===L.LOGWIN,RC=thatch?0x6a5838:slate?0x41464e:0x5f4033;
  // eaves, fascia and gutters along both roof edges; ridge cap on top
  for(let x=0;x<nx;x++){for(const[e,z0,dir]of[[-1,0,-1],[1,nz-1,1]]){const zc=e<0?0:nz;(s.eaves??=[]).push([x,z0,e]);put([x,h,z0],[x+.5,h-.68,zc+e*.66],[1.02,.24,.07],FASC,[0,0,0]);if(!thatch)put([x,h,z0],[x+.5,h-.82,zc+e*.72],[1.02,.12,.14],GUT,[0,0,0]);}
    if(nz%2===0)put([x,h+half-1,half-1],[x+.5,h+half-.02,nz/2],[1.03,thatch?.42:.2,thatch?.42:.2],RC,[Q4,0,0]);}
  // barge boards up both gable ends
  for(let k=0;k<half;k++)for(const[xe,xc]of[[-.07,0],[nx+.07,nx-1]]){put([xc,h+k,k],[xe,h+k+.55,k+.5],[.1,.24,1.45],FASC,[-Q4,0,0]);if(nz-1-k!==k)put([xc,h+k,nz-1-k],[xe,h+k+.55,nz-1-k+.5],[.1,.24,1.45],FASC,[Q4,0,0]);}
  // Rafters rest on the wall tops, so they are still there after the tiles have gone. Ceiling beams run between the walls.
  const len=half*1.414;for(let x=0;x<=nx-1;x+=1.5)for(const[e,z0]of[[-1,0],[1,nz-1]])put([Math.floor(x),h,z0],[x+.5,h+half/2-.33,nz/2+e*nz/4],[.11,.16,len],0x4d3a28,[e*Q4,0,0]);
  for(let f=1;f<=st;f++)for(let x=1.5;x<nx-1;x+=2){put([Math.floor(x),f*3-2,0],[x,f*3-.28,nz/2],[.16,.24,nz-1.9],0x4a3726);D.at(-1).c2=[Math.floor(x),f*3-2,nz-1];}
  // Downpipes, corner stones, and a few things people left behind in the rooms
  if(!thatch&&!log)for(const x of[.12,nx-.12])put([x<1?0:nx-1,1,nz-1],[x,h/2-.4,nz+.1],[.1,h-.9,.1],GUT);
  if(wall===L.BRICKWIN||wall===L.STONEWIN)for(let y=0;y<h;y++)for(const x of[0,nx])for(const z of[0,nz]){const w=y%2?.52:.34,sx=x?-1:1,sz=z?-1:1;put([x?nx-1:0,y,z?nz-1:0],[x+sx*(w/2-.03),y+.5,z+sz*(w/2-.03)],[w,.62,w],STONE);}
  for(let f=0;f<st;f++){const y=f*3,c=[2,y+1,0],x=1.3+r()*(nx-6);put([Math.floor(x),y+1,0],[x+1,y+.42,1.6],[2,.3,1],0x5a4028);put([Math.floor(x),y+1,0],[x+1,y+.62,1.6],[1.9,.16,.92],pk([0x8a8f86,0x7a4a42,0x54667a]));put([Math.floor(x),y+1,0],[x+.02,y+.7,1.6],[.08,1,1],0x4a3320);
    put([nx-1,y+1,2],[nx-1.35,y+.55,2.4],[.6,1.1,.6],0x2c2c2c);put([nx-1,y+1,2],[nx-1.35,y+1.8,2.4],[.16,1.5,.16],0x2c2c2c);put([Math.min(nx-2,Math.floor(x)+3),y+1,0],[x+3.2,y+1,1.25],[1,2,.5],0x5c412a);}
  // chimney stack and cap
  const cx=nx-3,cy=h+half-1,cz=Math.floor(nz/2)-1;put([cx,cy,cz],[cx+.5,cy+1.55,cz+.5],[.92,1.3,.92],BRK);put([cx,cy,cz],[cx+.5,cy+2.27,cz+.5],[1.12,.14,1.12],STONE);put([cx,cy,cz],[cx+.5,cy+2.5,cz+.5],[.28,.34,.28],0x5a3a2c);
  // a stone plinth round the base
  for(let x=0;x<nx;x++){put([x,0,0],[x+.5,.2,-.06],[1.01,.4,.12],STONE);put([x,0,nz-1],[x+.5,.2,nz+.06],[1.01,.4,.12],STONE);}
  for(let z=0;z<nz;z++){put([0,0,z],[-.06,.2,z+.5],[.12,.4,1.01],STONE);put([nx-1,0,z],[nx+.06,.2,z+.5],[.12,.4,1.01],STONE);}
  // front door with a step and a little porch roof (front faces the road, +z)
  const wins=Math.floor((nx-2.05)/3)+1,dk=Math.floor(wins/2),dx=1.5+3*dk,dw=wall===L.PLASTERWIN?2.12:1.34,dc=[Math.min(nx-1,Math.floor(dx)),1,nz-1];
  put(dc,[dx,1.2,nz+.04],[dw,2.42,.1],FRAME);put(dc,[dx,1.1,nz+.09],[dw-.32,2.16,.08],door);if(dw>2)put(dc,[dx,1.1,nz+.14],[.05,2.16,.03],FRAME);put(dc,[dx+.34,1.05,nz+.15],[.08,.08,.06],0xc9a227);put([dc[0],0,nz-1],[dx,.08,nz+.32],[1.7,.16,.6],STONE);put(dc,[dx,2.62,nz+.42],[1.9,.08,.95],RIDGE,[.28,0,0]);
  // windows: shutters and sills for brick, sills and heads for plaster, framed windows for timber
  const faces=[[0,'z'],[nz,'z'],[0,'x'],[nx,'x']];
  for(const[f,ax]of faces){const len=ax==='z'?nx:nz,out=f===0?-1:1;
    const at=(u,y,o,sz,col)=>{const cell=ax==='z'?[Math.min(nx-1,Math.floor(u)),Math.min(h-1,Math.floor(y)),f===0?0:nz-1]:[f===0?0:nx-1,Math.min(h-1,Math.floor(y)),Math.min(nz-1,Math.floor(u))];put(cell,ax==='z'?[u,y,f+out*o]:[f+out*o,y,u],ax==='z'?sz:[sz[2],sz[1],sz[0]],col);};
    for(let fl=0;fl<st;fl++){const b=fl*3;
      if(wall===L.PLASTERWIN){for(let t=0;t*3+2.6<=len;t++)for(const c of[.91,2.11]){const u=t*3+c;if(f===nz&&ax==='z'&&fl===0&&Math.abs(u-dx)<1.2)continue;at(u,b+.95,.08,[.98,.09,.16],FASC);at(u,b+2.31,.05,[.98,.1,.1],FASC);}}
      else if(wall===L.BRICKWIN||wall===L.STONEWIN||wall===L.TIMBERWIN||log){for(let t=0;t*3+2.05<=len;t++){const u=t*3+1.5;if(f===nz&&ax==='z'&&fl===0&&Math.abs(u-dx)<1)continue;at(u,b+.93,.09,[1.3,.1,.18],STONE);at(u,b+2.33,.05,[1.3,.12,.1],STONE);for(const e of[-1,1])at(u+e*.78,b+1.63,.05,[.42,1.32,.06],sh);}}
      else if(wall===L.WOOD){for(let t=0;t*3+2.2<=len;t++){const u=t*3+1.5;if(f===nz&&ax==='z'&&fl===0&&Math.abs(u-dx)<1)continue;at(u,b+1.6,.04,[1.08,1.28,.07],FRAME);at(u,b+1.6,.07,[.86,1.06,.06],GLASS);at(u,b+1.6,.09,[.07,1.06,.05],FRAME);at(u,b+.92,.1,[1.2,.09,.18],FRAME);for(const e of[-1,1])at(u+e*.76,b+1.6,.06,[.4,1.28,.06],sh);}}}}
}
// Churches: belfry openings and a clock on every side, buttresses, string courses, a west door and a cross.
function trimChurch(s){const D=s.decor=[],put=(c,p,sz,col,rot)=>D.push({c,p,s:sz,col,r:rot}),D1=0x14171a,Q4=Math.PI/4,ST=0x9b9484;
  for(const[f,ax,c]of[[1,'z',[2,0,1]],[6,'z',[2,0,5]],[0,'x',[0,0,3]],[5,'x',[4,0,3]]]){const o=f<2?-1:1,m=ax==='z'?2.5:3.5,at=(u,y,d,sz,col,rot)=>put([c[0],Math.min(12,Math.floor(y)),c[2]],ax==='z'?[m+u,y,f+o*d]:[f+o*d,y,m+u],ax==='z'?sz:[sz[2],sz[1],sz[0]],col,rot&&(ax==='z'?[0,0,rot]:[rot,0,0]));
    for(const u of[-.75,.75]){at(u,10.5,.03,[.95,2.3,.08],ST);at(u,10.4,.06,[.65,2,.06],D1);at(u,11.4,.065,[.47,.47,.06],D1,Q4);for(let k=0;k<5;k++)at(u,9.7+k*.38,.12,[.65,.07,.14],0x5b5348);}
    if(f!==5){at(0,7.7,.06,[1.5,1.5,.1],ST);at(0,7.7,.06,[1.5,1.5,.1],ST,Q4);at(0,7.7,.12,[1.12,1.12,.06],0xe6e0cf);at(0,7.7,.12,[1.12,1.12,.06],0xe6e0cf,Q4);at(0,7.95,.17,[.07,.55,.03],D1);at(.17,7.7,.17,[.38,.07,.03],D1);}
    for(const y of[4.05,9.05,12.9])at(0,y,.08,[5.3,.2,.22],ST);for(const u of[-2.3,2.3]){at(u,2.6,.24,[.6,5.2,.5],ST);at(u,6.6,.12,[.5,3,.26],ST);}}
  put([0,1,3],[-.06,1.5,3.5],[.14,3,2.1],ST);put([0,1,3],[-.1,1.3,3.5],[.14,2.6,1.5],0x4a2e1c);put([0,1,3],[-.1,2.6,3.5],[.14,1.06,1.06],0x4a2e1c,[Q4,0,0]);put([0,0,3],[-.6,.1,3.5],[1.1,.2,2.4],ST);
  for(const z of[0,7])for(let x=8;x<15;x+=3)put([x,1,z?6:0],[x,2.2,z+(z?.22:-.22)],[.5,4.4,.5],ST);
  put([2,16,3],[2.5,17.7,3.5],[.09,1.5,.09],GUT);put([2,16,3],[2.5,18,3.5],[.09,.09,.7],GUT);}
// Cologne cathedral: ribbed towers, tall pointed windows, pinnacles at every step, and flying buttresses along the nave.
function trimCathedral(s){const D=s.decor=[],put=(c,p,sz,col,rot)=>D.push({c,p,s:sz,col,r:rot}),Q4=Math.PI/4,ST=0x6f6a62,LT=0x8b857a,DK=0x101418;
  const pin=(c,x,y,z,h,w)=>{put(c,[x,y+h*.3,z],[w,h*.6,w],LT);put(c,[x,y+h*.72,z],[w*.66,h*.3,w*.66],ST,[0,Q4,0]);put(c,[x,y+h*.95,z],[w*.3,h*.3,w*.3],ST);};
  // A pointed window on a face: ax is the axis the wall faces along
  const lancet=(c,ax,o,f,u,y,h,w)=>{const at=(du,yy,d,a,b,e,col,rot)=>put(c,ax==='x'?[f+o*d,yy,u+du]:[u+du,yy,f+o*d],ax==='x'?[e,b,a]:[a,b,e],col,rot?(ax==='x'?[rot,0,0]:[0,0,rot]):undefined);
    at(0,y,.05,w+.36,h,.1,LT);at(0,y+h/2,.05,(w+.36)*.71,(w+.36)*.71,.1,LT,Q4);at(0,y,.09,w,h-.1,.08,DK);at(0,y+h/2,.095,w*.71,w*.71,.08,DK,Q4);at(0,y,.13,.08,h,.06,LT);for(let k=1;k<h/1.6;k++)at(0,y-h/2+k*1.6,.13,w,.08,.06,LT);};
  for(const z0 of[0,9]){const zc=z0?z0+6:0,zo=z0?1:-1,zf=z0?z0+7:0;
    for(const[y,h]of[[5.6,4.6],[14.2,5.4],[23,5.8]]){const Y=Math.floor(y);for(const u of[2.1,4.9]){lancet([0,Y,z0+Math.floor(u)],'x',-1,0,z0+u,y,h,1.25);lancet([Math.floor(u),Y,zc],'z',zo,zf,u,y,h,1.25);if(y>15)lancet([6,Y,z0+Math.floor(u)],'x',1,7,z0+u,y,h,1.25);}}
    for(let y=0;y<28;y+=7)for(const q of[0,3.5,7]){const w=q===3.5?.42:.95,d=.75-y*.018,Y=y+3;put([0,Y,z0+Math.min(6,Math.floor(q))],[-d/2,y+3.5,z0+q],[d,7,w],ST);put([Math.min(6,Math.floor(q)),Y,zc],[q,y+3.5,zf+zo*d/2],[w,7,d],ST);}
    for(const y of[9,18,27.6])for(let a=0;a<7;a+=1){put([0,Math.min(27,y|0),z0+a],[-.35,y,z0+a+.5],[.8,.34,1.02],LT);put([a,Math.min(27,y|0),zc],[a+.5,y,zf+zo*.35],[1.02,.34,.8],LT);}
    for(const[k,i,h,w]of[[27,0,5.4,.8],[32,1,4.6,.62],[36,2,3.6,.46]])for(const a of[i,7-i])for(const b of[i,7-i])pin([a>3?6-i:i,k,z0+(b>3?6-i:i)],a+(a>3?-.35:.35),k+1,z0+b+(b>3?-.35:.35),h,w);
    for(const[k,i]of[[31,1],[36,2]])for(const u of[3.5]){lancet([i,k+1,z0+3],'x',-1,i,z0+u,k+1.6,2.6,.8);lancet([3,k+1,z0?z0+6-i:i],'z',zo,z0?z0+7-i:i,u,k+1.6,2.6,.8);}
    pin([3,43,z0+3],3.5,43.8,z0+3.5,3.6,.55);put([3,43,z0+3],[3.5,47.3,z0+3.5],[.1,1.1,.1],GUT);put([3,43,z0+3],[3.5,47.4,z0+3.5],[.1,.1,.6],GUT);}
  lancet([1,9,7],'x',-1,1,8,9.5,6,1.5);put([1,16,7],[.8,18.2,8],[.4,2.4,2.4],LT,[Q4,0,0]);
  for(let a=8;a<32;a+=3)for(const[c,f,o]of[[2,2,-1],[13,14,1]]){lancet([Math.min(31,a+1),7,c],'z',o,f,a+1.5,7.6,8.4,1.35);put([a,2,c],[a,5,f+o*.9],[.8,10,1.8],ST);put([a,9,c],[a,11.6,f+o*.75],[.4,.5,3],LT,[-o*-.8,0,0]);pin([a,9,c],a,10,f+o*1.4,4,.62);
    for(let k=0;k<3;k++)put([Math.min(31,a+k),14,c],[a+k+.5,14.9,f+o*.15],[1.02,.4,.4],LT);}
  for(let a=7;a<32;a++){put([a,20,7],[a+.5,21.35,8],[.1,.7,.1],GUT);put([a,20,7],[a+.5,21.1,8],[1.02,.3,.3],ST);}}
// Barns: a timber frame, open rafters, a loft door and one leaf of the big doors standing open.
function trimBarn(s){const D=s.decor=[],nx=s.nx,nz=s.nz,h=5,half=nz/2,Q4=Math.PI/4,W=0x4a3826,put=(c,p,sz,col,rot)=>D.push({c,p,s:sz,col,r:rot});
  for(let x=0;x<=nx-1;x+=1.5)for(const[e,z0]of[[-1,0],[1,nz-1]])put([Math.floor(x),h,z0],[x+.5,h+half/2-.33,nz/2+e*nz/4],[.12,.18,half*1.414],W,[e*Q4,0,0]);
  for(const x of[.1,3,4.9,7.1,9,nx-.1])for(const[z,o]of[[0,-1],[nz,1]])put([Math.min(nx-1,Math.floor(x)),1,z?nz-1:0],[x,h/2,z+o*.06],[.24,h,.14],W);
  for(const[z,o]of[[0,-1],[nz,1]])for(const y of[.3,h-.2])for(let x=0;x<nx;x++)if(z===0||y>1||x<5||x>6)put([x,y>1?4:0,z?nz-1:0],[x+.5,y,z+o*.05],[1.01,.24,.12],W);
  for(let k=0;k<half;k++)for(const[xe,xc]of[[-.07,0],[nx+.07,nx-1]])for(const e of[-1,1])put([xc,h+k,e<0?k:nz-1-k],[xe,h+k+.55,e<0?k+.5:nz-k-.5],[.1,.24,1.45],W,[e*Q4,0,0]);
  put([4,1,nz-1],[4.3,1.5,nz+.62],[.1,2.9,1.2],0x5b4630,[0,.35,0]);put([4,1,nz-1],[4.25,1.5,nz+.62],[.06,.18,1.2],0x33261a,[0,.35,0]);
  for(const[xe,xc]of[[-.06,0],[nx+.06,nx-1]]){put([xc,h+1,4],[xe,h+1.3,nz/2],[.1,1.5,1.4],0x6b5338);put([xc,h+1,4],[xe,h+1.3,nz/2],[.14,.14,1.7],W,[.8,0,0]);}
  for(let k=0;k<5;k++)put([8,1,0],[8+(k%3)*1.15,.4+(k>2?.72:0),2],[1.05,.7,.8],0xa8904e);}
// Flat-roofed houses of the desert: roof beams through the wall, a parapet, a low dome and blue woodwork.
function trimFlat(s,h){const D=s.decor=[],r=seeded(Math.round(s.x*13+s.z*7)),nx=s.nx,nz=s.nz,put=(c,p,sz,col,rot)=>D.push({c,p,s:sz,col,r:rot}),blue=r()<.6?0x3a6b86:0x5c4a34,dx=1.5+3*Math.floor(nx/6);
  for(let x=1;x<nx;x++)for(const z of[0,nz])put([x-1,h-1,z?nz-1:0],[x,h-.42,z+(z?.2:-.2)],[.17,.17,.62],0x5b4430);
  for(let x=1.5;x<nx-1;x+=1.5){put([Math.floor(x),h-2,0],[x,h-1.12,nz/2],[.17,.19,nz-1.9],0x5b4430);D.at(-1).c2=[Math.floor(x),h-2,nz-1];}
  put([Math.floor(dx),1,nz-1],[dx,1.15,nz+.04],[1.4,2.3,.1],0x6e5a42);put([Math.floor(dx),1,nz-1],[dx,1.08,nz+.09],[1.16,2.1,.08],blue);put([Math.floor(dx),0,nz-1],[dx,.08,nz+.32],[1.8,.16,.6],0xa8926c);
  for(const[z,o]of[[0,-1],[nz,1]])for(let t=0;t*3+2.6<=nx;t++)for(const c of[.91,2.11]){const u=t*3+c;if(z&&Math.abs(u-dx)<1.2)continue;const k=[Math.min(nx-1,Math.floor(u)),1,z?nz-1:0];put(k,[u,.95,z+o*.08],[.98,.09,.16],0xc9b48c);for(const e of[-1,1])put(k,[u+e*.55,1.63,z+o*.05],[.24,1.25,.06],blue);}
  put([nx-2,h-1,1],[nx-2.2,h+.35,1.8],[1.1,.7,1.1],0xb79a70);put([1,1,nz-1],[1.2,.55,nz+.7],[.5,1.1,.5],0x8c5a3a);put([1,1,nz-1],[2.1,.4,nz+.8],[.4,.8,.4],0x9a6442);}
// Street fronts of the town blocks: shop door, awning, downpipes and a cornice where the top is still standing.
function trimTower(s){const D=s.decor=[],r=seeded(Math.round(s.x*13+s.z*7)),nx=s.nx,nz=s.nz,put=(c,p,sz,col,rot)=>D.push({c,p,s:sz,col,r:rot}),f=s.z>-5?0:nz,o=f?1:-1,cz=f?nz-1:0,dx=1.5+3*Math.floor(r()*Math.floor(nx/3)),col=[0x5c1f1a,0x2f4a34,0x2c3b48,0x54381f][r()*4|0];
  put([Math.floor(dx),1,cz],[dx,1.2,f+o*.05],[1.7,2.5,.12],0x9c9484);put([Math.floor(dx),1,cz],[dx,1.1,f+o*.1],[1.3,2.2,.1],col);put([Math.floor(dx),0,cz],[dx,.08,f+o*.3],[1.9,.16,.6],STONE);put([Math.floor(dx),2,cz],[dx,2.85,f+o*.6],[2.3,.07,1.2],col,[o*.3,0,0]);
  for(let y=0;y<s.ny-1;y+=3){put([0,y+1,cz],[.14,y+1.5,f+o*.09],[.11,3,.11],GUT);for(let x=0;x<nx;x++)put([x,y+2,cz],[x+.5,y+2.92,f+o*.08],[1.01,.16,.2],0xb3aa98);}
  for(let y=5;y<s.ny-4;y+=3)if(r()<.5){const x=1+Math.floor(r()*(nx-3));put([x,y,cz],[x+1,y+.92,f+o*.55],[2,.12,1.1],STONE);for(let k=0;k<5;k++)put([x,y,cz],[x+.08+k*.46,y+1.4,f+o*1.06],[.04,.9,.04],GUT);put([x,y,cz],[x+1,y+1.86,f+o*1.06],[2,.06,.06],GUT);}
  for(let y=2;y<s.ny-2;y+=3)for(let x=1.5;x<nx-1;x+=2){put([Math.floor(x),y-1,cz],[x,y+.52,nz/2],[.18,.24,nz-1.9],0x4a3726);D.at(-1).c2=[Math.floor(x),y-1,nz-1-cz];}}
export const B={
  // o: roof (tile, slate or thatch), flat (desert house), ruin 0 to 1
  house(x,y,z,nx=9,nz=6,st=2,wall=L.BRICKWIN,tint=[1,1,1],o={}){const h=st*3,sd=Math.round(x*7+z*13);
    if(o.flat){const s=new Structure(x,y,z,nx,h+1,nz,{tint});shell(s,h,wall,L.WOOD);for(let a=0;a<nx;a++)for(let b=0;b<nz;b++)if(a===0||b===0||a===nx-1||b===nz-1)s.set(a,h,b,L.PLASTER,{a:0,s:[1,.5,1],o:-.25});else s.set(a,h-1,b,L.PLASTER);trimFlat(s,h);if(o.ruin)ruinate(s,o.ruin,sd);return s;}
    const s=new Structure(x,y,z,nx,h+Math.ceil(nz/2),nz,{tint,roof:o.roof??L.ROOF,roofY:h,gab:CORE[wall]??L.PLASTER});shell(s,h,wall,wall===L.CONCRETE?true:L.WOOD);gable(s,h);s.set(nx-3,h+Math.ceil(nz/2)-1,Math.floor(nz/2)-1,L.BRICK);trimHouse(s,h,st,wall);if(o.ruin)ruinate(s,o.ruin,sd);return s;},
  barn(x,y,z,tint=[.62,.2,.15],roof){const s=new Structure(x,y,z,12,9,8,{tint,gab:L.WOOD,roof:roof??L.ROOF});shell(s,5,L.WOOD,false);gable(s,5);trimBarn(s);for(let i=5;i<7;i++)for(let j=0;j<3;j++){s.del(i,j,7);}return s;},
  tower(x,y,z,nx=9,ny=18,nz=7,wall=L.PLASTERWIN,tint=[1,1,1],ruin=0){const s=new Structure(x,y,z,nx,ny+1,nz,{tint});shell(s,ny,wall,true);trimTower(s);for(let a=0;a<nx;a++)for(let b=0;b<nz;b++)s.set(a,ny-1,b,L.CONCRETE);for(let a=0;a<nx;a++)for(let b=0;b<nz;b++)if(a===0||b===0||a===nx-1||b===nz-1)s.set(a,ny,b,L.CONCRETE);
    for(let y=0;y<ny;y++)s.set(nx-1>>1,y,nz>>1,L.CONCRETE);
    if(ruin){const r=seeded(x*7+ny);s.cut=[];s.ruin=true;s.wear=.4;for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const cut=ny-Math.floor(ruin*(a/nx)*(.7+r()*.5)+r()*2.2);for(let y=Math.max(1,cut);y<=ny;y++)s.cut.push(s.idx(a,y,b));}}return s;},
  bunker(x,y,z=-3,nx=7,ny=4){const s=new Structure(x,y,z,nx,ny,6,{hpMul:1.5,tint:[.82,.84,.76],bunker:true});shell(s,ny,L.CONCRETE,false);for(let a=0;a<nx;a++)for(let b=0;b<6;b++)s.set(a,ny-1,b,L.CONCRETE);for(let b=1;b<5;b++)s.del(0,ny-3,b);for(let a=2;a<nx-1;a+=2)s.del(a,ny-3,5);return s;},
  wall(x,y,z,nx,ny,l=L.CONCRETE,nz=1){const s=new Structure(x,y,z,nx,ny,nz);s.box(0,nx-1,0,ny-1,0,nz-1,l);return s;},
  containers(x,y,z,cols,rows,r){const s=new Structure(x,y,z,cols*6,rows*3,3),C=[[.62,.16,.1],[.1,.28,.42],[.72,.42,.08],[.16,.36,.24],[.6,.6,.56],[.35,.12,.1]];for(let c=0;c<cols;c++)for(let k=0;k<rows;k++){if(k&&r()<.25*k)break;const t=C[Math.floor(r()*C.length)];for(let a=0;a<6;a++)for(let b=0;b<3;b++)for(let d=0;d<3;d++)if(a===0||a===5||b!==1||d!==1)s.set(c*6+a,k*3+b,d,L.CONTAINER,null,t);}return s;},
  chimney(x,y,z,ny=24){const s=new Structure(x,y,z,4,ny,4,{tint:[.8,.62,.55]});for(let k=0;k<ny;k++)for(let a=0;a<4;a++)for(let b=0;b<4;b++){const cor=(a===0||a===3)&&(b===0||b===3);if(!cor&&(a===0||a===3||b===0||b===3))s.set(a,k,b,k>ny-3?L.CONCRETE:L.BRICK);}return s;},
  church(x,y,z,roof=L.SLATE){const s=new Structure(x,y,z,15,17,7,{tint:[.95,.93,.86],gab:L.STONE});for(let a=5;a<15;a++)for(let k=0;k<6;k++)for(let b=0;b<7;b++)if(a===14||b===0||b===6)s.set(a,k,b,L.STONEWIN);for(let k=0;k<4;k++)for(let a=5;a<15;a++){if(k===3)s.set(a,9,3,roof,{a:0,s:[1.02,.35,1.3]});else{s.set(a,6+k,k,roof,slope(-1));s.set(a,6+k,6-k,roof,slope(1));}if(a===14||a===5)(s.wedges??=[]).push(...(k===3?[[a,9,3,0,L.STONE]]:[[a,6+k,k,-1,L.STONE],[a,6+k,6-k,1,L.STONE]]));if(a===14||a===5)for(let b=k+1;b<6-k;b++)s.set(a,6+k,b,L.STONE);}
    for(let k=0;k<13;k++)for(let a=0;a<5;a++)for(let b=1;b<6;b++)if(a===0||a===4||b===1||b===5)s.set(a,k,b,k>8&&k<12&&(a===2||b===3)?L.STONEWIN:L.STONE);for(let k=0;k<4;k++){const i=k+1>>1;for(let a=i;a<5-i;a++)for(let b=1+i;b<6-i;b++)s.set(a,13+k,b,roof);}trimChurch(s);return s;},
  // A big river bridge: wide deck, tall piers, and steel arches or trusses standing above the roadway. towers: stone gate towers at both ends.
  span(x,y,nx,depth,o={}){const up=o.up||10,ny=depth+1+up,D=depth,s=new Structure(x,y-depth-1,-5,nx,ny,10,{tint:o.tint||[.62,.68,.64],bridge:true,hpMul:o.hp||3,anchorH:99,reach:5});s.box(0,nx-1,D,D,1,8,L.CONCRETE);
    for(let a=0;a<nx;a++){const k=o.arch===3?Math.abs(Math.sin((a+.5)/nx*Math.PI*3))*(a>nx*.33&&a<nx*.67?1:.62):Math.sin((a+.5)/nx*Math.PI),h=Math.round(k*(up-1));for(const b of[0,9]){s.set(a,D,b,L.STEEL);s.set(a,D-1,b,L.STEEL);for(let q=1;q<=h;q++)if(q>=h-1||a%4===1)s.set(a,D+q,b,L.STEEL);}if(h>=7&&a%4===1)s.box(a,a,D+h,D+h,1,8,L.STEEL);}
    for(const p of[Math.floor(nx*.31),Math.floor(nx*.66)])for(let k=0;k<D;k++)for(let a=0;a<3;a++)for(let b=1;b<9;b++)if(k===D-1||b!==4&&b!==5||k%4===0)s.set(p+a,k,b,L.STONE);
    return s;},
  bridge(x,y,nx,depth){const ny=depth+1,s=new Structure(x,y-ny,-3,nx,ny,6,{tint:[.86,.85,.8],bridge:true,hpMul:2.3,anchorH:99,reach:4});const p1=Math.floor(nx*.3),p2=Math.floor(nx*.68);s.box(0,nx-1,ny-1,ny-1,0,5,L.CONCRETE);for(let a=0;a<nx;a++){s.set(a,ny-2,0,L.STEEL);s.set(a,ny-2,5,L.STEEL);const d=Math.min(Math.abs(a-p1-1),Math.abs(a-p2-1),a,nx-1-a);if(d<4){s.set(a,ny-3,0,L.STEEL);s.set(a,ny-3,5,L.STEEL);}}
    for(const p of[p1,p2])for(let k=0;k<ny-1;k++)for(let a=0;a<3;a++)for(const b of[1,2,3,4])s.set(p+a,k,b,L.CONCRETE);return s;},
  crane(x,y,z,h=20){const s=new Structure(x,y,z,24,h+3,4,{tint:[.95,.55,.12]});for(const a of[6,10])for(const b of[0,3])for(let k=0;k<h;k++)s.set(a,k,b,L.STEEL);for(let k=4;k<h;k+=5){for(let a=6;a<=10;a++){s.set(a,k,0,L.STEEL);s.set(a,k,3,L.STEEL);}s.set(6,k,1,L.STEEL);s.set(6,k,2,L.STEEL);s.set(10,k,1,L.STEEL);s.set(10,k,2,L.STEEL);}s.box(0,18,h,h,0,3,L.STEEL);s.box(8,10,h+1,h+2,1,2,L.STEEL);return s;},
  // Cologne cathedral, much reduced: twin spired towers facing west (-x) and a long, steep-roofed nave.
  cathedral(x,y,z){const s=new Structure(x,y,z,32,44,16,{tint:[.5,.48,.46],gab:L.STONE,hpMul:1.7,noRoom:true});
    for(const z0 of[0,9]){for(let k=0;k<28;k++)for(let a=0;a<7;a++)for(let b=0;b<7;b++){const e=a===0||a===6||b===0||b===6;if(e)s.set(a,k,z0+b,k%9===8?L.CONCRETE:k%9>2&&(a%2&&b%6===0||b%2&&a%6===0)?L.STONEWIN:L.STONE);else if(k%9===8)s.set(a,k,z0+b,L.CONCRETE);}
      for(let k=28;k<44;k++){const i=Math.min(3,Math.floor((k-26)/4.6));for(let a=i;a<7-i;a++)for(let b=i;b<7-i;b++)if(a===i||a===6-i||b===i||b===6-i)s.set(a,k,z0+b,L.STONE);}}
    for(let k=0;k<18;k++)for(let b=7;b<9;b++)s.set(1,k,b,k<14?L.STONEWIN:L.STONE);for(let k=0;k<5;k++)for(let b=7;b<9;b++)s.del(1,k,b);
    for(let k=0;k<15;k++)for(let a=7;a<32;a++)for(let b=2;b<14;b++)if(a===31||b===2||b===13)s.set(a,k,b,a%3===1||a===31&&b%3===1?k>2&&k<13?L.STONEWIN:L.STONE:L.STONE);
    for(let k=0;k<6;k++)for(let a=7;a<32;a++){s.set(a,15+k,2+k,L.SLATE,slope(-1));s.set(a,15+k,13-k,L.SLATE,slope(1));if(a===31){(s.wedges??=[]).push([a,15+k,2+k,-1,L.STONE],[a,15+k,13-k,1,L.STONE]);for(let b=3+k;b<13-k;b++)s.set(a,15+k,b,L.STONE);}}
    trimCathedral(s);return s;},
  relay(x,y,z){const s=new Structure(x,y,z,12,22,6,{tint:[.9,.92,.95],hpMul:2.4,relay:true});for(let a=0;a<12;a++)for(let k=0;k<4;k++)for(let b=0;b<6;b++)if(a===0||a===11||b===0||b===5||k===3||a===5&&b===3)s.set(a,k,b,k===3?L.CONCRETE:L.PANELWIN);for(let k=4;k<22;k++){for(const[a,b]of k<13?[[4,1],[6,1],[4,4],[6,4]]:[[5,2],[5,3]])s.set(a,k,b,L.STEEL);if(k%4===0)s.box(4,6,k,k,1,4,L.STEEL);}s.box(4,6,13,13,1,4,L.STEEL);return s;},
  mill(x,y,z,nx=16,ny=9,nz=9,tint=[.75,.72,.68]){const s=new Structure(x,y,z,nx,ny,nz,{tint});for(let k=0;k<ny;k++)for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const e=a===0||a===nx-1||b===0||b===nz-1;if(k===ny-1)s.set(a,k,b,L.METAL);else if(e)s.set(a,k,b,k<2?L.BRICK:k<5&&k>=2?L.PANELWIN:L.METAL);else if(a%5===0&&b===nz>>1)s.set(a,k,b,L.STEEL);}return s;}
};

export {shell,gable,slope,trimHouse,ruinate};
