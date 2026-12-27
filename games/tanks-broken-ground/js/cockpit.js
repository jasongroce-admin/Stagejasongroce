// Optional cockpit view: an armored frame around the battle, with two dials and a fire button that really work.
import {clamp,noise2,fbm,smooth} from './core.js';
let tile=null;
function metal(){if(tile)return tile;const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,a=fbm(u*5,v*5,4,61,5),b=fbm(u*22,v*22,3,71,22),e=noise2(u*128,v*128,81,128),i=(y*N+x)*4;
    const chip=smooth(.6,.66,a*.55+b*.45),rust=smooth(.47,.6,a*.6+b*.4);let r=70+b*34,gg=70+b*33,bb=50+b*24;r+=(104-r)*rust*.75;gg+=(66-gg)*rust*.75;bb+=(40-bb)*rust*.75;r+=(134-r)*chip;gg+=(126-gg)*chip;bb+=(112-bb)*chip;const k=.72+e*.3+a*.12;d[i]=r*k;d[i+1]=gg*k;d[i+2]=bb*k;d[i+3]=255;}
  g.putImageData(im,0,0);return tile=c;}
const rr=(g,x,y,w,h,r)=>{g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
export function drawFrame(cv,W,H,D,bottom){cv.width=W*D;cv.height=H*D;const g=cv.getContext('2d');g.scale(D,D);const small=Math.min(W,H)<500,s=small?9:30,t=small?60:68,b=bottom,w=W-s*2,h=H-t-b,R=small?18:34;
  g.save();g.beginPath();g.rect(0,0,W,H);rr(g,s,t,w,h,R);g.clip('evenodd');g.fillStyle=g.createPattern(metal(),'repeat');g.fillRect(0,0,W,H);
  let q=g.createLinearGradient(0,0,0,t);q.addColorStop(0,'rgba(0,0,0,.45)');q.addColorStop(1,'rgba(255,235,200,.1)');g.fillStyle=q;g.fillRect(0,0,W,t);q=g.createLinearGradient(0,H-b,0,H);q.addColorStop(0,'rgba(255,235,200,.14)');q.addColorStop(.12,'rgba(0,0,0,.12)');q.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=q;g.fillRect(0,H-b,W,b);
  // plate seams
  g.lineWidth=2;for(const x of small?[W*.5]:[W*.16,W*.5,W*.84]){for(const[y0,y1]of[[0,t],[H-b,H]]){g.strokeStyle='rgba(0,0,0,.55)';g.beginPath();g.moveTo(x,y0);g.lineTo(x,y1);g.stroke();g.strokeStyle='rgba(255,240,210,.16)';g.beginPath();g.moveTo(x+2,y0);g.lineTo(x+2,y1);g.stroke();}}g.restore();
  // thick rolled lip round the vision slot
  for(const[lw,c]of[[small?12:22,'rgba(18,15,11,.95)'],[small?8:16,'#4d4736'],[small?4:8,'#6f6750'],[2,'rgba(255,240,205,.4)']]){g.lineWidth=lw;g.strokeStyle=c;g.beginPath();rr(g,s,t,w,h,R);g.stroke();}
  g.save();g.beginPath();rr(g,s,t,w,h,R);g.clip();g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=26*D;g.lineWidth=10;g.strokeStyle='#14110d';g.beginPath();rr(g,s-4,t-4,w+8,h+8,R);g.stroke();g.restore();
  const bolt=(x,y,r)=>{g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.arc(x+1,y+2,r+1.5,0,7);g.fill();const k=g.createRadialGradient(x-r*.4,y-r*.4,0,x,y,r);k.addColorStop(0,'#b3a88c');k.addColorStop(.5,'#6a614c');k.addColorStop(1,'#2e2920');g.fillStyle=k;g.beginPath();for(let i=0;i<6;i++)g.lineTo(x+Math.cos(i*1.047+x)*r,y+Math.sin(i*1.047+x)*r);g.fill();};
  const r=small?3.2:6;for(let x=s+R;x<W-s-R/2;x+=small?46:84)bolt(x,H-b+(small?11:18),r);if(!small)for(let y=t+R;y<H-b;y+=74){bolt(9,y,r-1);bolt(W-9,y,r-1);}}
const face=(ticks,extra)=>`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="#2a251c"/><circle cx="60" cy="60" r="55" fill="#79705a"/><circle cx="60" cy="60" r="49" fill="#171511"/><g stroke="#d9d2bf" fill="none">${ticks}</g>${extra}<g class="needle"><path d="M57.5 64L59 20h2l1.5 44z" fill="#ff5a30"/></g><circle cx="60" cy="60" r="6" fill="#8b8168"/></svg><output></output>`;
const tick=(a,l,w)=>{const c=Math.cos(a),s=Math.sin(a);return`<path stroke-width="${w}" d="M${60+c*46} ${60-s*46}L${60+c*(46-l)} ${60-s*(46-l)}"/>`;};
export function setup(game,el){const E=el.elev,C=el.charge;
  E.innerHTML=face(Array.from({length:36},(_,i)=>tick(i*Math.PI/18,i%3?5:10,i%3?1.2:2.4)).join(''),'<text x="60" y="82" text-anchor="middle" fill="#d9d2bf" font-size="12">Elevation</text>');
  C.innerHTML=face(Array.from({length:21},(_,i)=>tick((225-i*13.5)*Math.PI/180,i%5?5:10,i%5?1.2:2.4)).join(''),'<text x="60" y="82" text-anchor="middle" fill="#d9d2bf" font-size="12">Charge</text>');
  const bind=(b,set,step)=>{let id=null;const move=e=>{const r=b.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=r.top+r.height/2-e.clientY;if(Math.hypot(dx,dy)>8)set(Math.atan2(dy,dx));};
    b.addEventListener('pointerdown',e=>{if(game.state!=='play'||game.input.aim)return;id=e.pointerId;b.setPointerCapture(id);if(game.flat)game.input.aim={id,on:true,dial:true};move(e);});b.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e);});
    const end=e=>{if(e.pointerId!==id)return;id=null;if(game.input.aim?.dial)game.input.aim=null;game.keyShow=3;};for(const n of['pointerup','pointercancel'])b.addEventListener(n,end);
    b.addEventListener('keydown',e=>{const k={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(k){step(k);game.keyShow=2.4;e.preventDefault();e.stopPropagation();}});};
  bind(E,a=>{if(!game.flat){const c=game.ctl;c.lock=null;c.cam=game.player.h+Math.PI/2-a;return;}game.ang=a<-Math.PI/2?Math.PI+Math.min(.35,Math.PI+a):Math.max(-.35,a);},k=>{if(!game.flat){const c=game.ctl;c.lock=null;c.cam+=k*.03;return;}game.ang=clamp(game.ang+k*.0175,-.35,Math.PI+.35);});
  bind(C,a=>{let d=225-a*180/Math.PI;d=((d%360)+360)%360;if(d>315)d=0;if(!game.flat)return;game.pow=clamp(d/270);},k=>{if(!game.flat)return;game.pow=clamp(game.pow+k*.02);});
  el.fire.addEventListener('pointerdown',()=>{if(game.state==='play')game.fire();});el.fire.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.stopPropagation();e.preventDefault();if(!e.repeat&&game.state==='play')game.fire();}});
  const ne=E.querySelector('.needle'),nc=C.querySelector('.needle'),oe=E.querySelector('output'),oc=C.querySelector('output');
  const te=E.querySelector('text'),tc=C.querySelector('text');let was=null;
  return()=>{const f=game.flat;if(f!==was){was=f;te.textContent=f?'Elevation':'Turret';tc.textContent=f?'Charge':'Speed';E.setAttribute('aria-label',f?'Elevation':'Turret bearing');C.setAttribute('aria-label',tc.textContent);C.setAttribute('aria-valuemax',f?100:60);E.setAttribute('aria-valuemin',f?-20:-180);E.setAttribute('aria-valuemax',f?90:180);}
    el.fire.classList.toggle('wait',game.reload>0);
    if(!f){const p=game.player,b=Math.round(Math.atan2(Math.sin(p.ty-p.h),Math.cos(p.ty-p.h))*180/Math.PI),r=Math.hypot(p.vx,p.vz)*3.6;ne.setAttribute('transform',`rotate(${b} 60 60)`);nc.setAttribute('transform',`rotate(${-135+Math.min(1,r/60)*270} 60 60)`);oe.textContent=b+'°';oc.textContent=Math.round(r);E.setAttribute('aria-valuenow',b);C.setAttribute('aria-valuenow',Math.round(r));return;}
    const a=game.ang*180/Math.PI,p=Math.round(game.pow*100);ne.setAttribute('transform',`rotate(${90-a} 60 60)`);nc.setAttribute('transform',`rotate(${-135+game.pow*270} 60 60)`);const v=Math.round(a>90?180-a:a);oe.textContent=v+'°';oc.textContent=p+'%';E.setAttribute('aria-valuenow',v);C.setAttribute('aria-valuenow',p);el.fire.classList.toggle('wait',game.reload>0);};}
