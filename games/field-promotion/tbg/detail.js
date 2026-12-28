// Close-up ground textures, from the Tanks engine: turf, crumbly dirt, gravel and dried mud in one tiling picture.
import * as THREE from 'three';
import {clamp,seeded,noise2} from './core.js';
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
