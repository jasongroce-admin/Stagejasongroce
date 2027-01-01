// People on the battlefield: riflemen on both sides, medics, the commander in your hatch and the engineer who mends the tank.
import * as THREE from 'three';
import {clamp,damp,rand,pick} from './core.js';
import {Battle} from './battle.js';
import {wrap} from './chase.js';
import {G} from './weapons.js';
import {Rigs,POSES} from './rig.js';
const PI=Math.PI,M=new THREE.Matrix4(),T=new THREE.Matrix4(),R=new THREE.Matrix4(),hyp=Math.hypot;
const NADE={R:2.5,depth:.3,dmg:9,v:1,g:1,small:1},OURS={...NADE,R:2.9,dmg:24},HEAL=9,REST=20,CRAWL=2.4;
const LIMBS=['hip'],NUM=['lean','twist','look','nod','aim','tyaw'];
// Ease a figure from its last pose into the next one, so nobody snaps from standing to kneeling.
function ease(o,P,k){const q=o.pose;if(!q||k>=1)return o.pose=P;const mix=(a,b)=>a.map((v,i)=>v+(b[i]-v)*k),n={...P};for(const j of LIMBS)n[j]=mix(q[j]||P[j],P[j]);n.hands=P.hands.map((h,i)=>mix(q.hands[i],h));if(P.feet)n.feet=P.feet.map((f,i)=>mix(q.feet?.[i]||f,f));for(const j of NUM)n[j]=(q[j]||0)+((P[j]||0)-(q[j]||0))*k;return o.pose=n;}
// What a man carries: most have the army's rifle, one in four a submachine gun and one in six the squad's machine gun.
const armOf=m=>m.arm??=((q=>q<.17?'lmg':q<.42?'smg':'rifle')((m.ph*3.7)%1));
export class Troops extends Battle{
  reset(){super.reset();this.men=[];this.nades=[];this.fix=null;this.fixT=0;this.calling=false;this.callT=0;this.cmd=null;}
  load(m){super.load(m);this.men=[];this.rigs??=new Rigs(this.scene);this.home=m.me.army||(m.me.mark==='red'?'su':m.army)||(m.me.kind==='churchill'?'uk':'us');this.away=m.them.army||(m.them.mark===''?'jp':'de');}
  begin(m,endless){super.begin(m,endless);const p=this.player;this.cmd={up:1,act:'look',t:0,kick:0,cool:4,calm:9,a:0};for(const c of p.v.crew?.children||[])c.visible=false;
    this.squad(false,p.x-9,p.z+3,this.low?3:4);this.medics();}
  paradeMore(g){super.paradeMore?.(g);const r=this.rigs,p=this.player;r.begin();[this.home,this.away,'m-'+this.home,'t-'+(p.v.army||'us')].forEach((k,i)=>{for(const far of[false,true])for(const alt of[false,true])r.draw(k,M.makeTranslation(p.x+14,p.y+1,p.z+i-2),POSES.stand(0),1,far,alt);});for(const k of[...[this.home,this.away].flatMap(n=>['rifle-'+n,'smg-'+n,'lmg-'+n]),'rifle','pistol','glasses','grenade','torch','stretcher','faust'])r.push(r.tool(k),M.makeTranslation(p.x+14,p.y+2,p.z));r.end();}
  get capM(){return this.low?{foe:5,ally:3}:{foe:9,ally:5};}
  // ---- raising men ----
  man(foe,x,z,o={}){const m={man:true,type:'man',name:'Infantry',foe,x,z,y:this.ter.at(x,z),h:foe?PI:0,hp:3,max:3,ht:1.7,hl:.45,hw:.45,vx:0,vz:0,st:'go',t:rand(3),cool:rand(2,5),shot:rand(1,2),ph:rand(6),run:0,nav:0,turn:0,re:0,...o};m.y=this.world.floor(x,m.y+1,z);this.men.push(m);return m;}
  // Put up to n riflemen on open ground near (x,z). wait: they stay down until you come close.
  squad(foe,x,z,n=3,wait=false){const have=this.men.filter(m=>m.foe===foe&&!m.dead&&!m.medic&&!m.job).length,k=Math.min(n,this.capM[foe?'foe':'ally']-have),out=[];for(let i=0;i<k;i++){const[X,Z]=this.spot(clamp(x+rand(-3,3),-148,250),clamp(z+rand(-3,3),this.zone[0]+3,this.zone[1]-3));out.push(this.man(foe,X,Z,{st:wait?'hide':'go',slot:have+i}));}return out;}
  medics(){if(this.men.some(m=>m.medic&&!m.dead))return;const p=this.player,[x,z]=this.spot(p.x-13,p.z-4),a=this.man(false,x,z,{medic:1}),b=this.man(false,x-2.3,z,{medic:2});a.mate=b;b.mate=a;}
  lurk(c,i){super.lurk(c,i);if(!this.men)return;const q=this.cover(c.x+rand(-4,14),c.z,26,34);if(q)this.squad(true,q[0],q[1],2+(Math.random()*2|0)+(this.lv===undefined?0:0),true);}
  spawnWave(l){super.spawnWave(l);if(this.waveI>0&&Math.random()<.5){const p=this.player,q=this.entry(this.way||'ahead',56,78);if(q)this.squad(true,q[0],q[1],3);}}
  surprise(x,z,n,msg){const r=super.surprise(x,z,n,msg);if(r&&Math.random()<.35){const q=this.entry(Math.atan2(z-this.player.z,x-this.player.x),56,78);if(q)this.squad(true,q[0],q[1],2);}return r;}
  reach(c,quick){super.reach(c,quick);if(!quick&&this.state==='play'){const p=this.player,k=Math.cos(p.h),s=Math.sin(p.h);this.squad(false,p.x-k*22,p.z-s*22,5);this.medics();}}
  // ---- harm ----
  hurt(u,d,o,...a){if(!u.man)return super.hurt(u,d,o,...a);if(u.dead||u.st==='down'||this.state==='menu')return;if(u.medic)return this.dive(u);u.hp-=d;if(u.hp<=0)this.fall(u,o);}
  dive(m){m.st='prone';m.t=0;}
  fall(m,by){for(let i=0;i<3;i++)this.fx.dust(m.x+rand(-.4,.4),m.y+.3,m.z+rand(-.4,.4),.7);m.t=0;m.side=pick([-1,1]);if(m.job){m.dead=true;m.st='dead';this.endFix('The engineer is down.',20);return;}
    if(!m.foe&&Math.random()<.75){m.st='down';this.medics();return;}m.dead=true;m.st='dead';if(m.foe&&(by===this.player||by===null)){this.earn(6);this.say(m,2.4,'+'+Math.round(6*this.lv.pay),'#ffcf9f',.85);this.charge=Math.min(1,this.charge+.012);}}
  explode(x,y,z,w,o,direct){super.explode(x,y,z,w,o,direct);if(!this.men?.length||w.type==='smk'||w.text&&w.R===undefined)return;const R=(w.R||2.4)*1.15;for(const m of this.men){if(m.dead||m.st==='down')continue;const d=hyp(m.x-x,(m.y+.8-y)*.7,m.z-z),k=!!o?.foe===m.foe?.4:1;if(d<R*k)m.medic?this.dive(m):this.fall(m,o);else if(d<R*1.8&&m.st!=='throw'&&!m.job)this.dive(m);}}
  kill(u,o){const was=u.dead;super.kill(u,o);if(!was&&u.foe&&this.state==='play'){if(u.load==='troops')this.squad(true,u.x,u.z,3);else if(u.kind==='sdkfz251'&&Math.random()<.5)this.squad(true,u.x,u.z,2);}}
  // ---- getting about ----
  walk(m,gx,gz,sp,dt){const dx=gx-m.x,dz=gz-m.z,d=hyp(dx,dz);if(d<.5){m.mv=0;return true;}const to=Math.atan2(dz,dx);
    if((m.nav-=dt)<=0){m.nav=.3;m.turn=0;for(const o of[0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3]){const s=o*(m.ph>3?1:-1);let ok=true;for(const q of[.9,2.2]){if(q>d+.6)break;const x=m.x+Math.cos(to+s)*q,z=m.z+Math.sin(to+s)*q,g=this.ter.at(x,z),w=this.map.water;if(this.world.hit(x,Math.max(g,m.y)+.9,z)||w&&g<w.y+.2&&this.world.floor(x,m.y+1,z)<w.y||Math.abs(this.world.floor(x,m.y+1.2,z)-m.y)>2.4){ok=false;break;}}if(ok){m.turn=s;break;}}}
    m.h+=wrap(to+m.turn-m.h)*(1-Math.exp(-9*dt));const x=m.x+Math.cos(m.h)*sp*dt,z=m.z+Math.sin(m.h)*sp*dt;if(!this.world.hit(x,m.y+1,z)){m.x=x;m.z=z;}m.run+=sp*dt*2.5;m.mv=sp;return false;}
  // Somewhere r metres from a target, out of its sight if possible.
  nook(m,t,r){const a0=Math.atan2(m.z-t.z,m.x-t.x);let b=null,bs=-1e9;for(let i=0;i<7;i++){const a=a0+rand(-1.3,1.3),q=r*rand(.85,1.15),x=t.x+Math.cos(a)*q,z=clamp(t.z+Math.sin(a)*q,this.zone[0]+3,this.zone[1]-3),g=this.ter.at(x,z);if(this.world.hit(x,g+1,z)||this.map.water&&g<this.map.water.y+.4)continue;const s=rand(1.5)-hyp(x-m.x,z-m.z)*.05+(this.sees(t,x,z,1.2)?0:3);if(s>bs){bs=s;b=[x,z];}}return b||[m.x,m.z];}
  rival(m,f,max){let b=null,bd=max;for(const q of this.men)if(!q.dead&&q.foe!==m.foe&&!q.medic&&!q.job&&q.st!=='down'&&(!f||f(q))){const d=hyp(q.x-m.x,q.z-m.z);if(d<bd){bd=d;b=q;}}return b;}
  open(m,t){return this.los(m.x,m.y+1.3,m.z,t.x,t.y+Math.min(1.6,(t.ht||2)*.6),t.z);}
  // Lob a grenade from one point at another.
  toss(o,x,y,z,t,w){const d=hyp(t.x-x,t.z-z),k=Math.min(1,20/Math.max(d,1)),F=clamp(d*k/12,.65,1.35),tx=x+(t.x-x)*k+(t.vx||0)*F*.5+rand(-1,1),tz=z+(t.z-z)*k+(t.vz||0)*F*.5+rand(-1,1),ty=this.ter.at(tx,tz)+.2;this.nades.push({x,y,z,vx:(tx-x)/F,vz:(tz-z)/F,vy:(ty-y)/F+.5*G*F,t:0,F:F+.4,o,w});if(o.foe)this.marks.push({x:tx,y:ty,z:tz,l:F+.4,T:F+.4,R:w.R});}
  crack(m,t,p){const x=m.x+Math.cos(m.h)*.9,z=m.z+Math.sin(m.h)*.9,y=m.y+1.1,e=rand(-.5,.5);this.tracers.push({x0:x,y0:y,z0:z,x1:t.x+e,y1:t.y+Math.min(1.8,(t.ht||2)*.5)+rand(-.3,.3),z1:t.z+e,l:0});m.kick=1;if(this.sfx.gate('rifle',90))this.sfx.noise(3400,600,.09,.16,'bandpass',.6,0,this.sfx.place(x,z));if(Math.random()<p)this.hurt(t,t.man?3:.4,m.foe?m:{foe:false,x:m.x,z:m.z});}
  // ---- what each man does ----
  soldier(m,dt){const p=this.player;m.t+=dt;m.cool-=dt;m.shot-=dt;m.re-=dt;m.mv=0;
    const g=this.world.floor(m.x,m.y+1.1,m.z);m.y=g<m.y-1?Math.max(g,m.y-9*dt):damp(m.y,g,18,dt);
    if(m.st==='dead')return m.t<9;if(m.st==='down'){if(m.t>45){m.dead=true;m.st='dead';m.t=5;}return true;}
    if(m.st==='prone'){if(m.t>1.7){m.st='go';m.re=0;}return true;}
    for(const u of this.units)if(!u.air&&!u.dead&&hyp(u.x-m.x,u.z-m.z)<u.hl+1.2){const v=hyp(u.vx,u.vz),[a,b]=this.off(u,m.x,m.z);if(Math.abs(a)<u.hl+.4&&Math.abs(b)<u.hw+.4&&!m.job){if(!!u.foe!==m.foe&&v>1.6&&!m.medic){this.fall(m,u===p?p:{foe:u.foe});return true;}const s=Math.sign(b)||1,k=u.hw+.6-Math.abs(b);m.x-=Math.sin(u.h)*s*k*Math.min(1,dt*9);m.z+=Math.cos(u.h)*s*k*Math.min(1,dt*9);}}
    // Keep an arm's length apart
    if(!m.medic&&!m.job)for(const q of this.men)if(q!==m&&!q.dead&&!q.medic&&!q.job){const a=m.x-q.x,b=m.z-q.z,d=hyp(a,b);if(d<1.3&&d>.01){const k=(1.3-d)*dt*3/d;m.x+=a*k;m.z+=b*k;}}
    if(m.job)return true;if(m.medic)return this.medic(m,dt);
    if(m.st==='throw'){const q=m.tg;m.h+=wrap(Math.atan2(q.z-m.z,q.x-m.x)-m.h)*(1-Math.exp(-10*dt));if(!m.gone&&m.t>.73){m.gone=true;this.toss(m,m.x+Math.cos(m.h)*.4,m.y+1.8,m.z+Math.sin(m.h)*.4,q,m.foe?NADE:OURS);}if(m.t>1.2){m.st='back';m.t=0;m.cool=rand(6,10);[m.gx,m.gz]=this.nook(m,q,rand(22,30));}return true;}
    if(m.st==='kneel'){const q=m.tg;if(!q||q.dead||q.st==='down'||m.t>m.T){m.st='go';m.re=0;return true;}m.h+=wrap(Math.atan2(q.z-m.z,q.x-m.x)-m.h)*(1-Math.exp(-10*dt));if(m.shot<=0&&m.t>.5){const k=armOf(m),auto=k!=='rifle';m.n=(m.n||0)+1;m.shot=auto?(m.n%(k==='lmg'?8:5)?.11:rand(1.1,2)):rand(1,1.9);this.crack(m,q,(q.man?.3:.5)*(auto?.24:1));}return true;}
    if(m.st==='back'){if(this.walk(m,m.gx,m.gz,4.6,dt)||m.t>7){m.st='go';m.re=0;}return true;}
    if(m.st==='hide'){if((m.ck=(m.ck||0)-dt)<=0){m.ck=.4;if(hyp(p.x-m.x,p.z-m.z)<46)m.st='go';}return true;}
    // Look for work a couple of times a second
    if((m.eye=(m.eye||0)-dt)<=0){m.eye=rand(.4,.7);const q=this.rival(m,null,42);if(q&&m.shot<=0&&this.open(m,q)){m.st='kneel';m.tg=q;m.t=0;m.T=rand(3,6);return true;}
      let v=null,vd=m.foe?17.5:16;for(const u of this.units)if(!u.dead&&!u.air&&!!u.foe!==m.foe){const d=hyp(u.x-m.x,u.z-m.z);if(d<vd){vd=d;v=u;}}if(v&&m.cool<=0&&!(v===p&&this.bs)&&this.open(m,v)){m.st='throw';m.tg=v;m.t=0;m.gone=false;return true;}
      if(m.foe&&!q&&Math.random()<.12&&hyp(p.x-m.x,p.z-m.z)<55&&this.open(m,p)){m.st='kneel';m.tg=p;m.t=0;m.T=rand(1.5,3);return true;}}
    if(m.foe){let t=p,bd=hyp(p.x-m.x,p.z-m.z);for(const u of this.units)if(u.ally&&!u.dead){const d=hyp(u.x-m.x,u.z-m.z)*1.25;if(d<bd){bd=d;t=u;}}if(bd>130&&!m.seen)return false;if(m.re<=0){m.re=rand(2.4,3.6);[m.gx,m.gz]=this.nook(m,t,m.cool>2?24:13);}this.walk(m,m.gx,m.gz,bd<45?3.4:4.6,dt);}
    else{const d=hyp(p.x-m.x,p.z-m.z);if(d>62&&this.hid(m)){this.catchUp(m);return true;}if(m.re<=0){m.re=rand(.8,1.5);const c=Math.cos(p.h),s=Math.sin(p.h),i=m.slot||0,a=-5-(i>>1)*5+Math.sin(m.ph+this.time*.1)*3,b=(i%2?-1:1)*(6+(i%3)*2.4);m.gx=p.x+c*a-s*b;m.gz=clamp(p.z+s*a+c*b,this.zone[0]+2,this.zone[1]-2);}if(hyp(m.gx-m.x,m.gz-m.z)>2.6||m.mvd){m.mvd=!this.walk(m,m.gx,m.gz,d>22?5.6:4.2,dt);}}
    return true;}
  // Out of the camera's sight.
  hid(m){const p=this.player,a=Math.atan2(m.z-p.z,m.x-p.x);return this.top||Math.cos(a-this.ctl.cam)<.2;}
  catchUp(m){const p=this.player,a=this.ctl.cam+PI+rand(-.5,.5),[x,z]=this.spot(clamp(p.x+Math.cos(a)*30,-145,245),clamp(p.z+Math.sin(a)*30,this.zone[0]+4,this.zone[1]-4));m.x=x;m.z=z;m.y=this.ter.at(x,z);m.re=0;}
  // Two medics share a stretcher. The first one leads, the second keeps to the other end of it.
  medic(m,dt){const p=this.player;if(m.medic===2){const a=m.mate;if(a.st==='care'){if(m.st!=='care'){const c=a.pt;if(!c||this.walk(m,c.x+Math.cos(a.h+PI/2)*1.1,c.z+Math.sin(a.h+PI/2)*1.1,4,dt)||a.t>2)m.st='care';}else m.h=Math.atan2(a.pt.z-m.z,a.pt.x-m.x);return true;}m.st='go';const gx=a.x-Math.cos(a.h)*2.3,gz=a.z-Math.sin(a.h)*2.3,d=hyp(gx-m.x,gz-m.z);if(d>9){m.x=gx;m.z=gz;m.y=a.y;}else if(d>.25)this.walk(m,gx,gz,clamp(d*4,1,6.5),dt);if(d<1.2)m.h=a.h;return true;}
    if(m.st==='care'){const w=m.pt;m.h=Math.atan2(w.z-m.z,w.x-m.x);if(w.st!=='down'){m.st='go';m.pt=null;return true;}w.t=Math.min(w.t,40);if(m.t>4){w.st='go';w.hp=w.max;w.t=0;w.re=0;this.say(w,2.3,'Back in the fight','#bff0c8',.95);m.st='go';m.pt=null;}return true;}
    if(!m.pt||m.pt.st!=='down'){m.pt=null;let bd=95;for(const q of this.men)if(!q.foe&&q.st==='down'){const d=hyp(q.x-m.x,q.z-m.z);if(d<bd){bd=d;m.pt=q;}}}
    if(m.pt){const w=m.pt,d=hyp(w.x-m.x,w.z-m.z);if(d<1.5){m.st='care';m.t=0;return true;}this.walk(m,w.x,w.z,5.4,dt);return true;}
    if(hyp(p.x-m.x,p.z-m.z)>62&&this.hid(m)){this.catchUp(m);return true;}if(m.re<=0){m.re=1.2;m.gx=p.x-Math.cos(p.h)*17;m.gz=clamp(p.z-Math.sin(p.h)*17,this.zone[0]+3,this.zone[1]-3);}if(hyp(m.gx-m.x,m.gz-m.z)>4||m.mvd)m.mvd=!this.walk(m,m.gx,m.gz,4.8,dt);return true;}
  // ---- the engineer: hold H or the Repair button ----
  get busy(){return this.fix?.ph==='work';}
  // For the button: what it says and how far along it is. Null hides it.
  mending(){const p=this.player,f=this.fix;if(!p||p.dead||this.state!=='play')return null;if(f)return{t:f.ph==='work'?'Mending':f.ph==='back'?'Done':'Coming',k:f.ph==='work'?clamp(p.hp/p.max):f.ph==='back'?1:clamp(f.t/8)*.5};if(p.hp>=p.max*.75&&!this.broken)return null;return this.fixT>0?{t:Math.ceil(this.fixT)+' s',k:0,wait:1}:{t:'Repair',k:clamp(this.callT/.5)};}
  call4(){const p=this.player;if(this.fix)return;if(this.fixT>0)return this.ui.toast(`The engineer needs ${Math.ceil(this.fixT)} more seconds.`);if(p.hp>p.max-2&&!this.broken)return this.ui.toast('Your armor is whole.');const j=this.units.find(u=>u.scout&&!u.dead)||null;this.fix={ph:'come',t:0,j,m:null};this.sfx.radio();this.ui.toast(j?'The engineer is driving over. Find a quiet spot and slow down.':'A rifleman with tools is coming. Find a quiet spot and slow down.');}
  endFix(msg,rest=REST){const f=this.fix;if(!f)return;if(msg)this.ui.toast(msg);if(f.j)f.j.order=null;this.fixT=rest;if(f.m&&!f.m.dead&&f.ph!=='back'){f.ph='back';f.t=0;}else if(f.m?.dead||!f.m)this.fix=null;}
  mendStep(dt){const p=this.player,f=this.fix;this.fixT=Math.max(0,this.fixT-dt);if(this.calling&&!this.fix&&!this.bs){if((this.callT+=dt)>=.5&&!this.called){this.called=true;this.call4();}}else if(this.calling&&this.fix?.ph==='work'&&!this.called){if((this.callT+=dt)>=.5){this.called=true;this.endFix('You sent the engineer away.',8);}}else if(!this.calling){this.callT=0;this.called=false;}
    if(!f)return;if(f!==this.fix)return;f.t+=dt;const c=Math.cos(p.h),s=Math.sin(p.h),j=f.j&&!f.j.dead?f.j:null;f.sd??=j&&(j.z-p.z)*c-(j.x-p.x)*s<0?-1:1;const sx=p.x-s*f.sd*(p.hw+.8)-c*.4,sz=p.z+c*f.sd*(p.hw+.8)-s*.4,v=hyp(p.vx,p.vz);
    if(j&&f.ph!=='back')j.order={x:p.x-s*f.sd*8.5-c*2,z:p.z+c*f.sd*8.5-s*2};
    if(f.ph==='come'){if(!j||hyp(j.x-p.x,j.z-p.z)<13||f.t>7){let m=null;if(!j){m=this.men.filter(q=>!q.foe&&!q.medic&&!q.dead&&q.st!=='down').sort((a,b)=>hyp(a.x-p.x,a.z-p.z)-hyp(b.x-p.x,b.z-p.z))[0];if(m)m.lent=true;}
        if(!m){const a=j||{x:p.x-c*20,z:p.z-s*20},[x,z]=j?[j.x+Math.cos(j.h+PI/2)*1.4,j.z+Math.sin(j.h+PI/2)*1.4]:this.spot(a.x,a.z);m=this.man(false,x,z);}m.job=1;m.hp=8;m.st='go';f.m=m;f.ph='run';f.t=0;}return;}
    const m=f.m;if(!m||m.dead){this.fix=null;if(j)j.order=null;return;}
    if(f.ph==='run'){if(this.walk(m,sx,sz,6,dt)||hyp(sx-m.x,sz-m.z)<.9){if(v<CRAWL+.8){f.ph='work';f.t=0;this.ui.toast(`Hold fire while he works. You can still crawl. Hold ${this.ctl.touch?'the button':'H'} to send him away.`);this.sfx.breech?.(1);}else if(!f.told){f.told=1;this.ui.toast('Slow down so that the engineer can reach you.');}}if(f.t>20)this.endFix('The engineer could not reach you.',12);}
    else if(f.ph==='work'){m.x=damp(m.x,sx,12,dt);m.z=damp(m.z,sz,12,dt);m.h=Math.atan2(p.z-m.z,p.x-m.x);p.hp=Math.min(p.max,p.hp+HEAL*dt);if(this.broken&&f.t>2.4)this.mended();if(Math.random()<dt*14)this.fx.spark(m.x+Math.cos(m.h)*.6,m.y+.95,m.z+Math.sin(m.h)*.6,3,3.5,.5);if(this.sfx.gate('weld',170))this.sfx.noise(rand(3800,6200),1600,.12,.07,'bandpass',1.4,0,this.sfx.place(m.x,m.z));
      if(p.hp>=p.max&&!this.broken||f.t>9.5){this.sfx.pickup();this.endFix('Repairs done. Good to go.');}}
    else if(f.ph==='back'){const g=m.lent?null:j,d=g?hyp(g.x-m.x,g.z-m.z):9;if(m.lent){m.job=0;m.lent=false;m.hp=m.max;this.fix=null;}else if(g?d<2.6||f.t>6:f.t>1){if(g||this.hid(m)||f.t>8){this.men=this.men.filter(q=>q!==m);this.fix=null;}else{m.job=0;m.hp=m.max;this.fix=null;}}else if(g)this.walk(m,g.x,g.z,5,dt);}}
  fire(){if(this.busy){this.pending=false;if(this.time>(this.noT||0)){this.noT=this.time+2.5;this.ui.toast('Hold fire. The engineer is on the hull.');}return;}super.fire();}
  // ---- machine guns against infantry ----
  prey(){const p=this.player,s=this.sight();let b=null,bs=1e9;for(const m of this.men)if(m.foe&&!m.dead&&m.seen){const d=hyp(m.x-p.x,m.z-p.z);if(d>62)continue;const q=this.gap(m,s),k=q.a*40+d*.5;if(q.a>.5&&d>20)continue;if(k<bs){bs=k;b=m;}}return b;}
  gun(dt){if(this.busy)return;const p=this.player;if(this.mgOn&&p&&!p.dead&&this.state==='play'&&!this.flat){const m=this.prey(),l=this.ctl.lock,d=m&&hyp(m.x-p.x,m.z-p.z);if(m&&(!l||l.pier||hyp(l.x-p.x,l.z-p.z)>d+6||this.gap(m).a<this.gap(l).a)){this.mgUsed=true;if((this.mgT2=(this.mgT2||0)-dt)>0)return;this.mgT2=.075;this.mg(p,m,d,1);return;}}super.gun(dt);}
  // The sight and your shells also stop on men, so high explosive goes where you point it.
  cast(x,y,z,dx,dy,dz,V=0,g=0,max=170){const r=super.cast(x,y,z,dx,dy,dz,V,g,max);if(V||!this.men)return r;for(const m of this.men)if(m.foe&&!m.dead&&m.seen){const a=m.x-x,b=m.y+.8-y,c=m.z-z,k=a*dx+b*dy+c*dz;if(k<4||k>r.d)continue;if(hyp(a-dx*k,(b-dy*k)*.7,c-dz*k)<.75)return{x:m.x,y:m.y+.8,z:m.z,d:k,hit:true};}return r;}
  // ---- the commander ----
  commander(dt){const c=this.cmd,p=this.player;if(!c||!p||p.dead)return;c.t+=dt;c.cool-=dt;c.kick=Math.max(0,c.kick-dt*6);c.sh=(c.sh||0)-dt;
    if((c.eye=(c.eye||0)-dt)<=0){c.eye=.3;c.foe=this.units.some(u=>u.foe&&!u.dead&&u.seen&&!u.wait&&hyp(u.x-p.x,u.z-p.z)<62);
      if(c.act!=='throw'&&c.cool<=0&&!this.busy&&!this.bs){let t=null,bd=19;for(const u of[...this.units,...this.men])if(u.foe&&!u.dead&&!u.air&&(u.seen||u.type==='drone')){const d=hyp(u.x-p.x,u.z-p.z);if(d<bd&&d>5){bd=d;t=u;}}if(t&&this.los(p.x,p.y+3.4,p.z,t.x,t.y+t.ht*.6,t.z)){c.act='throw';c.t=0;c.tg=t;c.gone=false;}}}
    const hit=this.time-(p.hitAt??-9)<3;c.calm=c.foe||hit||p.recoil>.3?0:c.calm+dt;
    if(c.act==='throw'){const t=c.tg;c.up=damp(c.up,1,9,dt);c.a=Math.atan2(t.z-p.z,t.x-p.x);if(!c.gone&&c.t>.85){c.gone=true;this.toss(p,p.x,p.y+(p.ht||2.8)+.7,p.z,t,OURS);}if(c.t>1.35){c.act='down';c.cool=rand(7.5,10);}return;}
    if(this.mgOn&&!this.busy&&!this.bs){c.act='pistol';c.up=damp(c.up,1,8,dt);if((c.look=(c.look||0)-dt)<=0){c.look=.25;c.tg=null;let bd=46;for(const u of[...this.units,...this.men])if(u.foe&&!u.dead&&(u.man||u.type==='drone'||u.type==='moto'||u.type==='buggy'||u.type==='truck')&&(u.seen||u.type==='drone')){const d=hyp(u.x-p.x,u.z-p.z)-(u.type==='drone'||u.type==='moto'?12:0);if(d<bd){bd=d;c.tg=u;}}}
      const t=c.tg&&!c.tg.dead?c.tg:null;c.a=t?Math.atan2(t.z-p.z,t.x-p.x):p.gy;if(t&&c.up>.85&&c.sh<=0){c.sh=rand(.34,.5);c.kick=1;const e=rand(-.4,.4);this.tracers.push({x0:p.x+Math.cos(c.a)*.8,y0:p.y+(p.ht||2.8)+.6,z0:p.z+Math.sin(c.a)*.8,x1:t.x+e,y1:t.y+t.ht*.5,z1:t.z+e,l:0});if(this.sfx.gate('pist',120))this.sfx.noise(2600,500,.07,.2,'bandpass',.7);this.hurt(t,t.man?2:3.2,null);}return;}
    const down=c.calm<3.2||this.busy;c.act=down?'down':(c.t%17<8?'glasses':'look');c.up=damp(c.up,down?0:1,down?10:3.2,dt);c.a=p.gy;}
  // ---- each frame ----
  step(dt){if(this.busy&&this.mgT<.3)this.mgT=.3;super.step(dt);const p=this.player;if(this.state!=='play'||!p)return this.nadeStep(dt);if(this.flat)return;
    if((this.spM=(this.spM||0)-dt)<=0){this.spM=.35;for(const m of this.men)if(m.foe&&!m.dead){const d=hyp(m.x-p.x,m.z-p.z);if(d<14||d<80&&this.los(p.x,p.y+3.4,p.z,m.x,m.y+1.2,m.z))m.seen=this.time;else if(m.seen&&this.time-m.seen>3)m.seen=0;}}
    this.men=this.men.filter(m=>this.soldier(m,dt));this.nadeStep(dt);
    for(const s of this.shots)if(s.o&&!s.o.foe&&!s.w.bomb&&s.t<12)for(const m of this.men)if(m.foe&&!m.dead&&hyp(m.x-s.x,(m.y+.8-s.y)*.8,m.z-s.z)<1.15){this.explode(s.x,s.y,s.z,s.w,s.o);s.t=99;break;}
    // The roof gun and friendly vehicles keep infantry off by themselves
    if((this.mgM=(this.mgM||0)-dt)<=0&&!this.busy&&!p.dead){this.mgM=.13;for(const m of this.men)if(m.foe&&!m.dead&&m.seen){const d=hyp(m.x-p.x,m.z-p.z);if(d<12){this.mg(p,m,d,.55);break;}}}
    if((this.mgA=(this.mgA||0)-dt)<=0){this.mgA=.16;for(const u of this.units)if(u.ally&&!u.dead&&!(u.scout&&this.fix)){const m=this.rival({x:u.x,z:u.z,foe:false},q=>q.seen,24);if(m)this.mg(u,m,20,.45);}}
    this.mendStep(dt);{const f=this.fix;if(f&&(f.ph==='work'||f.ph==='run'&&f.m&&hyp(f.m.x-p.x,f.m.z-p.z)<9))p.speed=Math.min(p.speed,CRAWL);}this.commander(dt);
    for(const u of this.units)if(u.ally&&!u.dead&&u.v.crew){const v=u.v;v.crewY??=v.crew.position.y;const hot=u.tgt&&!u.tgt.dead&&hyp(u.tgt.x-u.x,u.tgt.z-u.z)<60||this.time-(u.hitAt??-9)<3;v.crew.position.y=damp(v.crew.position.y,v.crewY-(hot?1.05:0),hot?9:2.4,dt);if(v.head)v.head.rotation.y=Math.sin(this.time*.6+u.ph)*.8;}}
  nadeStep(dt){if(this.nades.length)this.nades=this.nades.filter(n=>{n.t+=dt;n.vy-=G*dt;n.x+=n.vx*dt;n.y+=n.vy*dt;n.z+=n.vz*dt;const g=this.ter.at(n.x,n.z)+.12;if(n.y<g){n.y=g;n.vy=-n.vy*.25;n.vx*=.35;n.vz*=.35;}else if(this.world.hit(n.x,n.y,n.z)){n.x-=n.vx*dt;n.z-=n.vz*dt;n.vx*=-.2;n.vz*=-.2;}if(n.t<n.F)return true;this.explode(n.x,n.y+.2,n.z,n.w,n.o);return false;});}
  stance(m){const t=this.time+m.ph;if(m.st==='dead'||m.st==='down'||m.st==='prone')return POSES.lie();if(m.job)return this.busy?POSES.fix(t):m.mv?{...POSES.run(m.run),tool:'torch'}:{...POSES.stand(t),tool:'torch'};if(m.st==='care')return{...POSES.fix(t),tool:null};if(m.medic)return m.mv?POSES.carry(m.run):{...POSES.carry(0),hip:[0,.87,0]};
    if(m.st==='throw')return POSES.throw(Math.min(1,m.t/1.2));if(m.st==='kneel'||m.st==='hide'){m.kick=Math.max(0,(m.kick||0)-.12);return POSES.kneel(t,m.kick);}if(m.mv)return POSES.run(m.run,m.foe?.7:0);return m.foe?POSES.kneel(t,0):POSES.stand(t);}
  paint(real){const r=this.rigs,p=this.player;if(!r)return;r.begin();if(this.state!=='menu'&&p){const e=this.eye,far=this.top||this.bs||this.state==='brief'?1e9:125;
      for(const m of this.men){if(hyp(m.x-p.x,m.z-p.z)>far)continue;const fast=m.mv&&m.st!=='care',P=ease(m,this.stance(m),fast?1:1-Math.exp(-13*real));if(P.tool==='rifle'&&!m.medic)P.tool=armOf(m)+'-'+(m.foe?this.away:this.home);M.makeRotationY(-m.h).setPosition(m.x,m.y,m.z);
        if(m.st==='dead'||m.st==='down'||m.st==='prone'){const k=clamp(m.t*3.2),q=m.st==='prone'&&m.t>1.35?1-(m.t-1.35)/.35:k;M.multiply(R.makeRotationZ((m.st==='prone'?-1:m.side||1)*1.48*q));M.multiply(T.makeTranslation(-.13*q*(m.st==='prone'?-1:m.side||1),0,0));if(m.st==='dead'&&m.t>7)M.elements[13]-=(m.t-7)*.35;}
        r.draw((m.medic?'m-':'')+(m.foe?this.away:this.home),M,P,m.ph,hyp(m.x-e.x,m.z-e.z)>26*(55/(e.f||55)),m.ph%1<.45);
        if(m.medic===1){const c=m.st==='care',b=m.mate,x=(m.x+b.x)/2,z=(m.z+b.z)/2;if(c){const w=m.pt||m;M.makeRotationY(-m.h+1.57).setPosition(w.x+Math.cos(m.h)*.9,this.ter.at(w.x,w.z)+.1,w.z+Math.sin(m.h)*.9);}else M.makeRotationY(-Math.atan2(m.z-b.z,m.x-b.x)).setPosition(x,(m.y+b.y)/2+.8,z);r.push(r.tool('stretcher'),M);}}
      for(const n of this.nades)r.push(r.tool('grenade'),M.makeRotationZ(n.t*14).setPosition(n.x,n.y,n.z));
      const c=this.cmd,k=p.v.crew;if(c&&k&&k.visible&&p.v.g.visible&&!p.dead&&c.up>.04){k.updateWorldMatrix(true,false);const P=ease(c,c.act==='throw'?POSES.throw(Math.min(1,c.t/1.3),1):c.act==='pistol'?POSES.pistol(this.time,c.kick):c.act==='glasses'?POSES.glasses(this.time):POSES.hatch(this.time),1-Math.exp(-11*real));const y=-1.05*(1-c.up);P.hip=[0,y,0];c.r=(c.r||0)+wrap(-(c.a-(p.gy||0))-(c.r||0))*(1-Math.exp(-9*real));M.copy(k.matrixWorld).multiply(R.makeRotationY(c.r));r.draw('t-'+(p.v.army||'us'),M,P);}}
    r.end();}
  frame(real){super.frame(real);this.paint(real);}
}
