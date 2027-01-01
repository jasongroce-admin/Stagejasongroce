// Friendly units that come and go during a battle: infantry on the backs of tanks, half-tracks, carriers, mortar and
// anti-tank teams. Which ones turn up depends on the battle. They are called in by radio, drive or walk in from behind
// you, and either stay to the end or move on once their job is done.
import * as THREE from 'three';
import {clamp,rand,pick} from './core.js';
import {Story} from './story.js';
import {E} from './game.js';
import {G} from './weapons.js';
import {build} from './fleet.js';
import * as V from './vehicles.js';
import {POSES} from './rig.js';
import {pull} from './nations.js';
const hyp=Math.hypot,PI=Math.PI,M=new THREE.Matrix4();
const ROCKET={...E.rocket,R:2.4,depth:.6,dmg:34,g:.35},BOMB={R:3.7,depth:1.2,dmg:24,v:1,g:1};
// kind, what the radio says, and options. at: the hand-held anti-tank weapon of the men it brings.
const UNITS={
arras:[['carrier','Bren carriers are scouting ahead for you.'],['team','Infantry with anti-tank rifles are moving up.']],
villers:[['team','Men of the Queen’s have found you with a PIAT.',{at:'piat'}],['carrier','A carrier is bringing up another PIAT.',{at:'piat'}]],
arracourt:[['m3','Armored infantry coming up the ridge road.',{at:'bazooka'}],['mortar','Mortars are in place behind the ridge.']],
sanmanuel:[['team','A bazooka team is crawling up to you.',{at:'bazooka'}],['mortar','Mortars behind the line are ready.'],['m3gmc','A 75 mm gun on a half-track is coming up.']],
raseiniai:[['mortar','A mortar team is setting up behind you.'],['riders','A KV is coming up with riflemen on its back.']],
stalingrad:[['riders','A T-34 straight from the works, with infantry riding on it.'],['mortar','Mortars from the factory yard will cover you.']],
alamein:[['carrier','Bren carriers are coming up through the gap.'],['mortar','A mortar team is digging in behind you.']],
kasserine:[['m3gmc','Tank destroyers coming through. That is a 75 mm gun on a half-track.'],['m3','Armored infantry coming up in a half-track.',{at:'bazooka'}]],
prokhorovka:[['riders','T-34 coming up with submachine gunners on the back.'],['mortar','Mortars are in place behind you.'],['riders','More tank riders are on the way.']],
hill112:[['carrier','A carrier is bringing up a PIAT team.',{at:'piat'}],['mortar','Three-inch mortars ready behind you.']],
peleliu:[['m3gmc','Marines are bringing up a 75 mm gun on a half-track.'],['team','A bazooka team is joining you.',{at:'bazooka'}],['mortar','Marine mortars set up on the coral.']],
nijmegen:[['team','Paratroopers of the 82nd Airborne are moving up with a bazooka.',{at:'bazooka'}],['carrier','A carrier of the Grenadier Guards is right behind you.',{at:'piat'}]],
troisponts:[['team','The engineers are sending a bazooka team.',{at:'bazooka'}],['m3','A half-track of the 526th Armored Infantry has reached you.']],
bastogne:[['m3','The 53rd Armored Infantry is coming up in half-tracks.',{at:'bazooka'}],['mortar','Mortars set up in the snow behind you.'],['m3','Another half-track is on its way.']],
cologne:[['m3','Armored infantry coming up the street in a half-track.',{at:'bazooka'}],['mortar','Mortars are in place in the ruins.']],
remagen:[['m3','The 27th Armored Infantry is coming down in half-tracks.',{at:'bazooka'}],['mortar','Mortars set up above the river.'],['m3','Another half-track is coming down the hill.']],
zossen:[['riders','A T-34 with submachine gunners on the back is joining you.'],['mortar','Mortars are in place behind you.'],['riders','More tank riders are breaking through.']]};
Object.assign(UNITS,pull('units',UNITS));
const ARMED=new Set(['m3gmc','ab41','p178','lancia90','ba10']);// these stay and fight
const NAMES={m3:'Half-track',m3gmc:'Gun half-track',carrier:'Carrier',ab41:'Armored car',p178:'Panhard',lancia90:'90 mm gun truck',kurogane:'Scout car',tks:'Tankette',cv33:'Tankette',tk94:'Tankette'},SEATS=[[-1.9,.95],[-1.9,-.95],[-2.9,.55],[-2.9,-.55]];
export class Support extends Story{
  reset(){super.reset();this.tubes=[];this.aid=null;}
  begin(m,...a){super.begin(m,...a);const L=(UNITS[m.id]||[]).map(e=>({k:e[0],say:e[1],...e[2]}));this.aidAll=L;this.aid=L.slice();this.aidT=rand(26,42);this.tubes=[];}
  paradeMore(g){super.paradeMore?.(g);const L=UNITS[this.map.id]||[],P=V.paint(...this.map.me.paint,.6,this.dirt());for(const k of new Set(L.map(e=>e[0])))if(NAMES[k])g.add(build(P,k,this.map.jeep||this.map.me.mark).g);const r=this.rigs,p=this.player,at=new Set(L.map(e=>e[2]?.at).filter(Boolean));for(const k of[...at,...L.some(e=>e[0]==='mortar')?['mortar']:[]]){r.push(r.tool(k),M.makeTranslation(p.x+14,p.y+2,p.z));r.tool(k);}}
  get guests(){return this.units.filter(u=>u.ally&&!u.dead&&(u.light||u.guest));}
  // Behind you and out of sight, on ground a vehicle can use.
  rear(d){const p=this.player,c=this.cp,h=c?Math.atan2(c.z-p.z,c.x-p.x):p.h;let b=null,bs=-1e9;for(let i=0;i<14;i++){const a=h+PI+rand(-.8,.8),[x,z]=this.spot(clamp(p.x+Math.cos(a)*d,-144,238),clamp(p.z+Math.sin(a)*d,this.zone[0]+5,this.zone[1]-5)),q=hyp(x-p.x,z-p.z);if(this.map.span&&this.map.mid&&Math.sign(x-this.map.mid(z))!==Math.sign(p.x-this.map.mid(p.z)))continue;const s=Math.min(q,d)-(this.hid({x,z})?0:40)-(this.los(p.x,p.y+3,p.z,x,this.ter.at(x,z)+2,z)?12:0);if(s>bs){bs=s;b=[x,z];}}return b||this.spot(p.x-12,p.z);}
  room(n){const have=this.men.filter(m=>!m.foe&&!m.dead&&!m.medic&&!m.job).length;return Math.max(0,Math.min(n,(this.low?6:11)-have));}
  // ---- arrivals ----
  arriveAid(e){const p=this.player;
    if(e.k==='mortar'){if(this.tubes.length)return false;const[x,z]=this.rear(16),t={x,z,y:this.ter.at(x,z),n:0,t:3,h:p.h,crew:[]};if(this.map.span&&t.y<(this.map.water?.y??-99)+1)return false;for(const s of[-1,1])t.crew.push(this.man(false,x-.5,z+s*.85,{st:'crew',tube:t}));this.tubes.push(t);return this.tell(e.say),true;}
    if(e.k==='team'){const n=this.room(3);if(!n)return false;const[x,z]=this.rear(24);for(let i=0;i<n;i++)this.man(false,x+rand(-2,2),z+rand(-2,2),{slot:i+2,at:i?null:e.at,atT:2});return this.tell(e.say),true;}
    if(this.guests.length>=(this.low?1:2))return false;
    const[x,z]=this.rear(this.low?55:78);
    if(e.k==='riders'){const u=this.ally(x,z);u.guest=true;u.seats=this.room(4);u.t0=this.time;u.h=Math.atan2(p.z-u.z,p.x-u.x);for(let i=0;i<u.seats;i++)this.man(false,u.x,u.z,{st:'ride',on:u,seat:i,slot:i+1,arm:'smg'});return this.tell(e.say),true;}
    const u=this.ally(x,z,e.k),gun=ARMED.has(e.k);u.light=true;u.quiet=!gun;u.name=NAMES[e.k];u.hp=u.max=gun?110:130;u.base=gun?9.8:10.8;u.t0=this.time;u.at=e.at;u.load4=gun?0:e.k==='m3'?4:2;u.stay=gun?95:42;u.h=Math.atan2(p.z-u.z,p.x-u.x);return this.tell(e.say),true;}
  unload(u){const n=this.room(u.load4);u.load4=0;for(let i=0;i<n;i++){const a=u.h+PI+rand(-.5,.5);this.man(false,u.x+Math.cos(a)*(u.hl+1.4+i*.5),u.z+Math.sin(a)*(u.hl+1.4+i*.5)+(i%2?.7:-.7),{slot:i+1,at:i?null:u.at,atT:3});}if(n)this.say(u,u.ht+1.5,'Infantry out','#d8f0c0',1);u.t1=this.time;}
  // A vehicle whose job is done turns round, drives off, and is gone once it is out of your sight.
  goHome(u,dt){const p=this.player,d=hyp(u.x-p.x,u.z-p.z);if(!u.home){const[x,z]=this.rear(110);u.home={x,z};u.order=u.home;u.homeT=0;}u.homeT+=dt;if(d>34&&this.hid(u)||d>80||u.homeT>26&&this.hid(u)||u.homeT>45){this.units=this.units.filter(q=>q!==u);this.scene.remove(u.v.g);u.dead=true;u.v.dispose?.();return;}if(hyp(u.home.x-u.x,u.home.z-u.z)<8)u.home=null;}
  aidStep(dt){const p=this.player;
    for(const u of this.guests){if(u.guest)continue;const d=hyp(u.x-p.x,u.z-p.z),near=u.tgt&&!u.tgt.dead&&hyp(u.tgt.x-u.x,u.tgt.z-u.z)<46;
      if(u.load4&&this.time-u.t0>2.5&&(d<19||near&&d<45)){this.unload(u);}
      if(!u.gave&&d<17&&u.quiet&&!u.home){u.gave=true;this.stock(1);this.say(p,4,'+1 of every shell','#ffe08a',1);}
      if(!u.leave&&!u.load4&&this.time-(u.t1??u.t0)>u.stay){u.leave=true;this.ui.toast(u.quiet?`${u.name} is going back for more men.`:`${u.name} has been called to another fight.`);}
      if(u.leave)this.goHome(u,dt);}
    this.tubes=this.tubes.filter(t=>this.tubeStep(t,dt));
    if(!this.aid||this.bs||this.mk)return;if((this.aidT-=dt)>0)return;
    if(!this.aid.length&&this.endless)this.aid=this.aidAll.slice().sort(()=>Math.random()-.5);
    this.aidT=9;for(let i=0;i<this.aid.length;i++)if(this.arriveAid(this.aid[i])){this.aid.splice(i,1);this.sfx.reinforce();this.aidT=rand(48,75);break;}}
  // ---- the mortar ----
  tubeStep(t,dt){const p=this.player,C=t.crew.filter(m=>!m.dead&&m.st!=='down');if(!C.length)return false;const far=hyp(p.x-t.x,p.z-t.z);
    if(t.n>=12||far>70&&this.hid(t)){if(t.n<12&&far>70){const[x,z]=this.rear(20);t.x=x;t.z=z;t.y=this.ter.at(x,z);t.t=5;C.forEach((m,i)=>{m.x=x-.5;m.z=z+(i?.85:-.85);m.y=t.y;});return true;}for(const m of C){m.st='go';m.re=0;m.tube=null;}this.ui.toast('The mortar team is out of rounds and is moving up with you.');return false;}
    if((t.t-=dt)>0)return true;let b=null,bs=1e9;for(const u of this.units)if(u.foe&&!u.dead&&!u.air&&u.seen){const d=hyp(u.x-t.x,u.z-t.z);if(d<22||d>120)continue;const s=hyp(u.x-p.x,u.z-p.z)+hyp(u.vx,u.vz)*9;if(s<bs&&!this.units.some(q=>!q.foe&&!q.dead&&hyp(q.x-u.x,q.z-u.z)<9)&&!this.men.some(q=>!q.foe&&!q.dead&&hyp(q.x-u.x,q.z-u.z)<7)){bs=s;b=u;}}
    if(!b){t.t=1;return true;}t.n++;t.t=rand(3,4.4);t.h=Math.atan2(b.z-t.z,b.x-t.x);const T=2.1,X=b.x+(b.vx||0)*T*.8+rand(-2.6,2.6),Z=b.z+(b.vz||0)*T*.8+rand(-2.6,2.6),y=t.y+1.1;for(const m of C)m.h=t.h;
    this.fx.muzzle(t.x,y,Math.cos(t.h)*.4,.9,.2,t.z,Math.sin(t.h)*.4,.2);for(let i=0;i<5;i++)this.fx.dust(t.x+Math.cos(t.h)*.6,t.y+1.3+i*.25,t.z+Math.sin(t.h)*.6,.7);this.sfx.shot(t.x,.3,t.z);this.fields.push({t:0,T,end:()=>{if(this.state==='play')this.explode(X,this.ter.at(X,Z)+.2,Z,BOMB,{foe:false,ally:true,x:t.x,z:t.z});}});return true;}
  // ---- the men they bring ----
  soldier(m,dt){
    if(m.st==='ride'){const u=m.on;m.t+=dt;if(!u||u.dead||!this.units.includes(u))return this.hop(m);const[a,b]=SEATS[m.seat],c=Math.cos(u.h),s=Math.sin(u.h);m.x=u.x+c*a-s*b;m.z=u.z+s*a+c*b;m.y=u.y+u.ht*.62;m.h=u.h+(m.seat%2?-.5:.5);m.mv=0;const p=this.player,d=hyp(u.x-p.x,u.z-p.z);if(this.time-u.t0>3&&(d<20||u.tgt&&!u.tgt.dead&&d<50&&hyp(u.tgt.x-u.x,u.tgt.z-u.z)<44))return this.hop(m);return true;}
    if(m.st==='crew'){m.t+=dt;m.mv=0;const g=this.ter.at(m.x,m.z);m.y=g;if(!m.tube||!this.tubes.includes(m.tube)){m.st='go';m.tube=null;}else for(const f of this.men)if(f.foe&&!f.dead&&f.seen&&hyp(f.x-m.x,f.z-m.z)<16){m.st='go';m.tube.crew=m.tube.crew.filter(q=>q!==m);m.tube=null;break;}return true;}
    if(m.at&&!m.dead&&(m.st==='go'||m.st==='kneel')&&(m.atT-=dt)<=0){m.atT=.6;let b=null,bd=42;for(const u of this.units)if(u.foe&&!u.dead&&!u.air&&u.seen){const d=hyp(u.x-m.x,u.z-m.z);if(d>9&&d<bd){bd=d;b=u;}}if(b&&this.open(m,b)){m.st='faust';m.tg=b;m.t=0;m.gone=false;m.atT=rand(6,9);this.say(m,2.6,m.at==='piat'?'PIAT':'Bazooka','#cfe6b0',.9);}}
    return super.soldier(m,dt);}
  hop(m){const u=m.on,b=m.seat%2?-1:1;if(u){m.x=u.x-Math.cos(u.h)*(u.hl*.4)-Math.sin(u.h)*b*(u.hw+1);m.z=u.z-Math.sin(u.h)*(u.hl*.4)+Math.cos(u.h)*b*(u.hw+1);}m.on=null;m.st='go';m.re=rand(0,.4);return true;}
  faust(m,q){if(m.foe||!m.at)return super.faust(m,q);const x=m.x+Math.cos(m.h)*.8,z=m.z+Math.sin(m.h)*.8,y=m.y+1.15,d=hyp(q.x-x,q.z-z),T=Math.max(.3,d/52),e=.3+d*.02,X=q.x+(q.vx||0)*T+rand(-e,e),Z=q.z+(q.vz||0)*T+rand(-e,e),Y=q.y+Math.min(1.3,q.ht*.5);this.shoot(m,ROCKET,x,y,(X-x)/T,(Y-y+.5*G*ROCKET.g*T*T)/T,z,(Z-z)/T);this.sfx.rocket(x,z);if(m.at!=='piat')for(let i=0;i<8;i++)this.fx.dust(m.x-Math.cos(m.h)*rand(.8,2.8),m.y+1.1,m.z-Math.sin(m.h)*rand(.8,2.8),.9);}
  dive(m){if(m.st==='ride'||m.st==='crew')return;super.dive(m);}
  stance(m){const t=this.time+m.ph;if(m.st==='ride')return POSES.kneel(t,0);if(m.st==='crew')return{...POSES.kneel(t,0),tool:null};if(m.at&&!m.foe&&m.st==='faust')return{...POSES.kneel(t,m.gone?.5:0),tool:m.at};const P=super.stance(m);return P;}
  paint(real){super.paint(real);const r=this.rigs;if(!r||this.state==='menu'||!this.tubes?.length)return;for(const t of this.tubes){r.push(r.tool('mortar'),M.makeRotationY(-t.h).setPosition(t.x+Math.cos(t.h)*.35,t.y,t.z+Math.sin(t.h)*.35));}r.end();}
  step(dt){super.step(dt);const p=this.player;if(this.state!=='play'||!p||p.dead||this.flat)return;this.aidStep(dt);}
}
