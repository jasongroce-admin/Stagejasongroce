// The last layer of a battle: damage you can feel, infantry with Panzerfausts and men in the trenches, the Bell, notes about
// what was real, help for touch screens, and the flight over the chosen town behind the menu.
import * as THREE from 'three';
import {clamp,damp,pick,rand,save} from './core.js';
import {Endless} from './endless.js';
import {E} from './game.js';
import {wrap} from './chase.js';
import {POSES} from './rig.js';
import {G} from './weapons.js';
import {weld,tube} from './vehicles.js';
const PI=Math.PI,hyp=Math.hypot;
// Battles after August 1943 against German infantry. The Panzerfaust did not exist before that.
const FAUST=new Set(['hill112','villers','arracourt','nijmegen','troisponts','bastogne','cologne','remagen','zossen']);
const FAUSTW={...E.rocket,R:2.3,depth:.6,dmg:13,g:.35,id:''};
// What breaks, how long the crew needs to patch it up alone, and what it does meanwhile.
export const BREAK={track:{t:13,name:'Track hit',say:'Track hit. The tank crawls until it is fixed.'},engine:{t:20,name:'Engine hit',say:'Engine hit. Half speed until it is fixed.'},turret:{t:17,name:'Turret jammed',say:'Turret jammed. It turns slowly until it is fixed.'}};
// Shown after a battle in which you met one of these.
export const NOTES={
  goliath:['Goliath: real.','A knee-high German mine on tracks, steered down a cable by a soldier with a joystick. More than 7,500 were built. They were slow, small arms could stop them and a cut cable left them dead, so most never reached their target. The battles they turn up in here are our choice.'],
  bell:['The Bell: a legend.','“Die Glocke” is a story about a secret German machine. It first appeared in a Polish book in 2000, and nobody has shown solid evidence that it existed.'],
  maus:['The Maus: real, but it never fought.','Two were built. Neither is known to have seen combat.'],
  faust:['Panzerfaust: real.','A cheap single-shot weapon that let one soldier stop a tank from close by. German infantry had it from 1943.']};
const M=new THREE.MeshStandardMaterial({color:0x5b5a55,metalness:.75,roughness:.38}),GLOW=new THREE.MeshBasicMaterial({color:0x9a5cff,transparent:true,opacity:.8}),STONE=new THREE.MeshStandardMaterial({color:0x8d8a80,roughness:.95});
let bellG=null;
function bell(){bellG??={body:new THREE.LatheGeometry([[.02,4.3],[.35,4.28],[.62,4.05],[.75,3.7],[.86,3.1],[.98,2.4],[1.14,1.7],[1.38,1.05],[1.62,.62],[1.66,.42],[1.58,.3],[1.4,.32]].map(p=>new THREE.Vector2(...p)),40),rim:new THREE.TorusGeometry(1.5,.07,8,40).rotateX(PI/2).translate(0,.45,0),
    parts:weld([...[1.05,2.4,3.4].map((y,i)=>new THREE.TorusGeometry([1.4,1,.83][i],.05,6,36).rotateX(PI/2).translate(0,y,0)),tube([[0,4.2,-.2],[0,4.62,-.18],[0,4.75,0],[0,4.62,.18],[0,4.2,.2]],.07),...[0,1,2,3,4,5].map(i=>tube([[1.35,.35,0],[2.3,.5,0],[3.1,.1,0]],.05).rotateY(i*PI/3))]),
    ring:weld([...Array(10)].map((_,i)=>new THREE.BoxGeometry(.42,3.5,.6).translate(3.6,1.75,0).rotateY(i*PI/5))),top:new THREE.TorusGeometry(3.6,.3,6,40).rotateX(PI/2).translate(0,3.55,0),base:new THREE.CylinderGeometry(2.3,2.5,.4,32).translate(0,.1,0)};
  const g=new THREE.Group(),add=(q,m)=>{const o=new THREE.Mesh(q,m);o.castShadow=o.receiveShadow=true;g.add(o);return o;};add(bellG.body,M);add(bellG.parts,M);add(bellG.ring,STONE);add(bellG.top,STONE);add(bellG.base,STONE);g.glow=add(bellG.rim,GLOW);g.glow.castShadow=false;return g;}
export class Grit extends Endless{
  reset(){super.reset();this.broken=null;this.met=new Set();this.last=null;}
  // ---- the chosen town behind the menu ----
  load(m){super.load(m);this.town=this.heart();const at=this.bellAt();if(at){const g=bell();g.position.set(at[0],this.ter.at(...at)-.1,at[1]);this.scene.add(g);this.silos.push({g,x:at[0],z:at[1],y:this.ter.at(...at),hp:120,bell:true});this.bell=this.silos.at(-1);}else this.bell=null;}
  // The spot with the most buildings around it, or the middle of the field where there is no town.
  heart(){const L=this.world.list.map(s=>[s.x+s.nx/2,s.z+s.nz/2,Math.min(900,s.nx*s.nz*Math.sqrt(s.ny))*(s.bridge?2.5:1)]);let b=[this.map.route[0][0]+30,0],bs=0;for(const[x,z]of L){let s=0,X=0,Z=0;for(const[u,v,w]of L){const d=hyp(u-x,v-z);if(d<52){const k=w*(1-d/64);s+=k;X+=u*k;Z+=v*k;}}if(s>bs){bs=s;b=[X/s,Z/s];}}return b;}
  // vis: the part of the screen the menu leaves free, as fractions from the top.
  camera(cam,real,asp){if(this.state!=='menu'&&this.player)return super.camera(cam,real,asp);
    const[a,b]=this.vis||[.1,.6],f=clamp(b-a,.16,1),[x,z]=this.town||[60,0],y=this.ter.at(x,z),t=this.time*.045-2.2,R=clamp(48/f,82,190)*(asp<1?1.05:1),el=.56;
    const px=x+Math.cos(t)*R*Math.cos(el),pz=z+Math.sin(t)*R*Math.cos(el),oy=(.5-(a+b)/2)*1000;
    if(cam.fov!==40||cam.asp!==asp||cam.lf!==oy){cam.fov=40;cam.near=1;cam.asp=asp;cam.lf=oy;cam.setViewOffset(asp*1000,1000,0,oy,asp*1000,1000);}
    cam.up.set(0,1,0);cam.position.set(px,Math.max(y+R*Math.sin(el),this.ter.at(px,pz)+8),pz);cam.lookAt(x,y+3,z);cam.far=1500;const c=this.cam;c.x=x;c.y=y;c.z=z;c.d=170;c.up=100;}
  // ---- the Bell ----
  // At Zossen, where the battle never happened anyway, and on German-held ground in Alternate History.
  bellAt(){const m=this.map;if(m.id!=='zossen'&&(!save.wild||m.them.mark===''))return null;const X=m.route.at(-1)[0]-48;let b=null,bs=1e9;for(let i=0;i<90;i++){const x=X+((i*37)%50)-25,z=(i%2?1:-1)*(20+(i*13)%46),y=this.ter.at(x,z);if(this.map.water&&y<this.map.water.y+2||z<this.zone[0]+9||z>this.zone[1]-9)continue;if(this.world.list.some(s=>x>s.x-6&&x<s.x+s.nx+6&&z>s.z-6&&z<s.z+s.nz+6)||this.silos.some(s=>hyp(s.x-x,s.z-z)<11)||(m.turrets||[]).some(t=>hyp(t[0]-x,t[1]-z)<10))continue;let k=Math.abs(z)*.03;for(let j=0;j<8;j++)k+=Math.abs(this.ter.at(x+Math.cos(j*.785)*3.8,z+Math.sin(j*.785)*3.8)-y);if(k<bs){bs=k;b=[x,z];}}return b;}
  bellGone(s){const F=this.fx,x=s.x,z=s.z,y=s.y;this.met.add('bell');this.explode(x,y+1.5,z,{R:8,depth:2.2,dmg:95,id:'fi'},this.player);for(let i=0;i<46;i++){const a=rand(PI*2),v=rand(4,17);F.add({x,y:y+2,z,vx:Math.cos(a)*v,vy:rand(2,15),vz:Math.sin(a)*v,life:rand(.7,1.9),s0:rand(.5,1.2),s1:.1,c:[.55,.22,1],a:1,heat:2.4,drag:1.3,w:0});}
    for(let i=0;i<3;i++)this.rings.push({x,y:y+1+i,z,R:9+i*8,l:0,T:.6+i*.3,c:'#b48cff'});this.flash=Math.max(this.flash,.35);this.shake=1;this.sfx.boom(x,11,z);this.charge=1;this.earn(80);this.say(s,8,'The Bell is gone','#d9c2ff',1.4);this.ui.toast('You destroyed the Bell. Its blast fills your air support bar.');}
  // ---- damage you can feel ----
  hurt(u,d,o,...a){const p=this.player,live=u===p&&this.state==='play'&&!p.dead,h0=u.hp;super.hurt(u,d,o,...a);if(!live)return;if(o&&o!==p&&o.x!==undefined)this.last={name:o.man?'infantry':o.name||'an enemy',man:!!o.man,x:o.x,z:o.z};
    const got=h0-p.hp;if(got>1.5&&save.buzz)buzz(Math.min(70,18+got*4));if(p.dead||this.broken||a[0]===true||got<4||this.time<(this.breakAt||0)||Math.random()>[.1,.17,.24][save.level])return;
    let side=1;if(o&&o.x!==undefined){const[l,w]=this.off(p,o.x,o.z);side=Math.abs(w)>Math.abs(l)*.62?1:l>0?0:2;}const k=side===2?pick(['engine','engine','track']):side===1?pick(['track','track','turret']):pick(['turret','track']);this.wreckPart(k);}
  wreckPart(k){const B=BREAK[k];this.broken={k,t:B.t,T:B.t};this.breakAt=this.time+B.t+24;this.say(this.player,7,B.name,'#ffb27a',1.2);this.ui.toast(B.say);this.sfx.radio();this.sfx.breech?.(1);}
  mended(){if(!this.broken)return;this.broken=null;this.say(this.player,7,'Fixed','#bff0c8',1.1);this.sfx.pickup();}
  drive(u,want,dt,to){if(u!==this.player||!this.broken||this.flat)return super.drive(u,want,dt,to);const k=this.broken.k,c=this.ctl,s=c.str;if(k==='track')c.str*=.5;super.drive(u,want*(k==='track'?.3:k==='engine'?.55:1),dt,to);c.str=s;}
  lay(p,dt){super.lay(p,this.broken?.k==='turret'?dt*.4:dt);}
  // ---- infantry ----
  begin(m,...a){this.breakAt=0;super.begin(m,...a);if(this.endless)return;const p=this.player,L=this.ter.trenches.filter(t=>t.len>4&&t.x-p.x>48&&(!m.playerMax||t.x<m.playerMax)).sort((a,b)=>a.x-b.x),n=this.low?1:3;
    for(let i=0,k=0;i<L.length&&k<n;i+=Math.max(1,L.length/n|0),k++){const t=L[i];this.squad(true,t.x,t.z,3,true).forEach((q,j)=>{const e=(j-1)*Math.min(2.2,t.len/3.4);q.x=t.x+Math.cos(t.a)*e;q.z=t.z+Math.sin(t.a)*e;q.y=this.ter.at(q.x,q.z);q.dug=true;});}}
  man(foe,x,z,o){const m=super.man(foe,x,z,o);if(foe&&FAUST.has(this.map.id)&&Math.random()<.34){m.faust=true;m.aimT=rand(3,7);}return m;}
  // Men in a trench fight from it instead of running about.
  walk(m,...a){if(m.dug){m.mv=0;return true;}return super.walk(m,...a);}
  soldier(m,dt){if(m.st==='faust'){m.t+=dt;m.mv=0;m.y=damp(m.y,this.world.floor(m.x,m.y+1.1,m.z),18,dt);const q=m.tg;m.h+=wrap(Math.atan2(q.z-m.z,q.x-m.x)-m.h)*(1-Math.exp(-10*dt));if(!m.gone&&m.t>1.25){m.gone=true;this.faust(m,q);}if(m.t>1.9){m.st='back';m.t=0;m.aimT=rand(9,14);[m.gx,m.gz]=this.nook(m,q,rand(24,32));}return true;}
    if(m.faust&&!m.dead&&(m.st==='go'||m.st==='kneel')&&(m.aimT-=dt)<=0){m.aimT=.5;const p=this.player,d=hyp(p.x-m.x,p.z-m.z);if(!p.dead&&!this.bs&&d>9&&d<36&&this.open(m,p)&&!this.men.some(q=>q.st==='faust')){m.st='faust';m.tg=p;m.t=0;m.gone=false;m.seen=this.time;this.say(m,2.6,'Panzerfaust','#ff8a5c',1);if(!this.met.has('faust')){this.met.add('faust');this.ui.toast('Panzerfaust! Move, or shoot him first.');}}}
    return super.soldier(m,dt);}
  faust(m,q){const x=m.x+Math.cos(m.h)*.8,z=m.z+Math.sin(m.h)*.8,y=m.y+1.15,d=hyp(q.x-x,q.z-z),T=Math.max(.35,d/46),e=.5+d*.035,X=q.x+(q.vx||0)*T*.6+rand(-e,e),Z=q.z+(q.vz||0)*T*.6+rand(-e,e),Y=q.y+1.1;this.shoot(m,FAUSTW,x,y,(X-x)/T,(Y-y+.5*G*FAUSTW.g*T*T)/T,z,(Z-z)/T);this.sfx.rocket(x,z);for(let i=0;i<7;i++)this.fx.dust(m.x-Math.cos(m.h)*rand(.8,2.6),m.y+1.1,m.z-Math.sin(m.h)*rand(.8,2.6),.9);}
  stance(m){return m.st==='faust'?{...POSES.kneel(this.time,m.gone?.6:0),tool:'faust'}:super.stance(m);}
  // ---- touch screens ----
  // The scope picks the stronger zoom by itself when the target is far away.
  scope(d){const c=this.ctl,A=this.sol?.A,p=this.player;super.scope(d===1&&!c.zoom&&c.touch&&A&&p&&hyp(A.x-p.x,A.z-p.z)>72?2:d);}
  // Fire by itself once the gun is on a target the shell can go through.
  autofire(){const c=this.ctl,t=c.lock,g=c.gun;if(!save.auto||!t||t.dead||t.pier||this.reload>0||this.bs||this.mk||this.busy||this.picking||this.state!=='play'||!g||c.off>.03)return;const k=this.through();if(k===0||k===1)return;if(g.u===t||hyp(g.x-t.x,g.z-t.z)<2.2)this.fire();}
  // ---- each frame ----
  step(dt){super.step(dt);const p=this.player;if(this.state!=='play'||!p||p.dead)return;this.autofire();const B=this.broken;if(B){if((B.t-=dt)<=0)this.mended();else if(B.k==='engine'&&Math.random()<dt*9)this.fx.smoke(p.x-2.2*Math.cos(p.h),p.y+2,p.z-2.2*Math.sin(p.h),1.1,2,.12,.4,2.2);else if(B.k==='track'&&Math.random()<dt*2*hyp(p.vx,p.vz))this.fx.spark(p.x-Math.sin(p.h)*1.5,p.y+.3,p.z+Math.cos(p.h)*1.5,2,4,.6);}
    if((this.noteT=(this.noteT||0)-dt)<=0){this.noteT=.5;for(const u of this.units)if(u.foe&&u.seen)if(u.type==='drone')this.met.add('goliath');else if(u.type==='boss')this.met.add('maus');}
    const b=this.bell;if(b&&!b.gone){b.g.glow.material.opacity=.55+.4*Math.sin(this.time*5);if(hyp(b.x-p.x,b.z-p.z)<120&&Math.random()<dt*7){const a=rand(PI*2);this.fx.add({x:b.x+Math.cos(a)*1.6,y:b.y+.5,z:b.z+Math.sin(a)*1.6,vx:Math.cos(a)*.6,vy:rand(.6,2.2),vz:Math.sin(a)*.6,life:rand(.8,1.6),s0:.16,s1:.5,c:[.5,.25,1],a:.55,heat:1.3,drag:.6,w:0});}
      if(!b.told&&hyp(b.x-p.x,b.z-p.z)<58&&this.los(p.x,p.y+3.4,p.z,b.x,b.y+3,b.z)){b.told=true;this.met.add('bell');this.ui.toast('That is the Bell, a machine from legend. Blow it up.');}}}
  kill(u,o){const was=u.dead;super.kill(u,o);if(!was&&u.foe&&o===this.player&&save.buzz)buzz(35);}
  // Which side it came from and how far off, so you know what to do differently.
  finish(win,why){const p=this.player,l=this.last;if(!win&&p?.dead&&l&&this.state==='play'){const[a,b]=this.off(p,l.x,l.z),s=Math.abs(b)>Math.abs(a)*.62?(b>0?'right side':'left side'):a>0?'front':'rear',d=Math.round(hyp(l.x-p.x,l.z-p.z));why=`Your tank was destroyed by ${l.man?'infantry':(/^[aeiou]/i.test(l.name)||/^88/.test(l.name)?'an ':'a ')+l.name}, hit on the ${s} from ${d} m.`;}super.finish(win,why);if(this.result)this.result.notes=[...this.met];}
}
const buzz=n=>{try{navigator.userActivation?.hasBeenActive!==false&&navigator.vibrate?.(n);}catch{}};
