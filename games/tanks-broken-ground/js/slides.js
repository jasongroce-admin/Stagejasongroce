// Action pictures on the title screen. They loop behind the menu while a map is chosen.
// Open the game with ?slides=0 to keep the old live 3D backdrop.
const $=i=>document.getElementById(i);
export const slidesOn=new URLSearchParams(location.search).get('slides')!=='0';
const calm=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHOTS=[
  {file:'tanks-action-01.webp',caption:'Open fire',x:62,y:36},
  {file:'tanks-action-02.webp',caption:'Bring the house down',x:52,y:34},
  {file:'tanks-action-03.webp',caption:'Bombers inbound',x:55,y:40},
  {file:'tanks-action-04.webp',caption:'Call in the artillery',x:50,y:32},
  {file:'tanks-action-05.webp',caption:'Duel through the smoke',x:50,y:46},
  {file:'tanks-action-06.webp',caption:'Ambush in the ruins',x:55,y:38},
  {file:'tanks-action-07.webp',caption:'Cross under fire',x:50,y:40},
  {file:'tanks-action-08.webp',caption:'Night fight',x:55,y:36},
  {file:'tanks-action-09.webp',caption:'Patch it up under fire',x:58,y:45},
  {file:'tanks-action-10.webp',caption:'Advance with the infantry',x:50,y:45},
  {file:'tanks-action-11.webp',caption:'Target destroyed',x:55,y:34},
  {file:'tanks-action-12.webp',caption:'Take the bridge',x:52,y:45}];
const src=i=>'art/title/'+SHOTS[i].file;
const HOLD=6600;
let i=0,front=0,timer=0,running=false,hold=false,ready=false;
const box=()=>$('slides'),pics=()=>box()?.querySelectorAll('img'),cap=()=>$('slidecap');
function paint(img,n){const s=SHOTS[n];img.src=src(n);img.alt=s.caption;img.style.objectPosition=img.style.transformOrigin=`${s.x}% ${s.y}%`;}
function ken(img){img.classList.remove('ken');void img.offsetWidth;if(!calm())img.classList.add('ken');}
function show(n,fade){const P=pics();if(!P)return;const next=fade?front^1:front,a=P[front],b=P[next];paint(b,n);ken(b);b.classList.add('on');if(fade)a.classList.remove('on','ken');front=next;i=n;if(cap())cap().textContent=SHOTS[n].caption;}
function later(){const go=()=>{for(let n=1;n<SHOTS.length;n++){const im=new Image();im.decoding='async';im.src=src(n);}};if(document.readyState==='complete')go();else addEventListener('load',go,{once:true});}
function tick(){clearTimeout(timer);if(!running)return;timer=setTimeout(()=>{if(!running)return;const n=(i+1)%SHOTS.length;let done=false;const go=()=>{if(done||!running)return;done=true;show(n,true);tick();};const im=new Image();im.onload=im.onerror=go;im.src=src(n);if(im.complete)go();},HOLD);}
function boot(){if(ready||!slidesOn)return;ready=true;const P=pics();if(!P)return;paint(P[0],0);P[0].classList.add('on');ken(P[0]);if(cap())cap().textContent=SHOTS[0].caption;later();}
export const slides={
  get hold(){return hold;},
  get index(){return i;},
  get file(){return SHOTS[i].file;},
  start(){if(!slidesOn)return;boot();hold=true;document.body.classList.add('slides');if(box())box().hidden=false;if(running)return;running=true;const P=pics();if(P){paint(P[front],i);P[front].classList.add('on');ken(P[front]);P[front^1].classList.remove('on','ken');if(cap())cap().textContent=SHOTS[i].caption;}tick();},
  stop(){if(!slidesOn)return;hold=false;running=false;clearTimeout(timer);document.body.classList.remove('slides');if(box())box().hidden=true;}
};
if(slidesOn)document.body.classList.add('slides');
