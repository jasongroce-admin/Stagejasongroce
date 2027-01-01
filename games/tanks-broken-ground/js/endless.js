// Endless mode. Waves have a plan instead of a random list, small tasks turn up between them, the weather changes, and every
// second or third wave you choose a field upgrade that lasts until the run ends. Battles are not touched by any of this.
import * as V from './vehicles.js';
import {build} from './fleet.js';
import {clamp,damp,rand,save,seeded,store} from './core.js';
import {wrap} from './chase.js';
import {beacon} from './battle.js';
import {Command} from './brief.js';
import {E} from './game.js';
import {G,LEVELS} from './weapons.js';
const PI=Math.PI;
// ---- the wave plans ----
// need: vehicles that have to exist on this field. min: first wave it can turn up in. plan(g,b,r) returns the attackers, where b
// is what the wave may cost, r is the random source and a is an angle round the player.
const COST={moto:.8,buggy:1,drone:.7,tank:2,mortar:2,heli:3,heavy:4.2,turret:2,truck:.7,boss:14};
const THEMES=[
  {id:'scouts',name:'Scout rush',min:1,say:'Fast scouts are racing in from two sides.',plan(g,b,r){const a=r()*7,o=[];for(let i=0;b>.5&&i<10;i++){const t=g.has(r()<.5?'moto':'buggy','buggy');o.push({t,a:a+(i%2?2.1:0)+(r()-.5)*.5,d:66});b-=COST[t];}return o;}},
  {id:'fist',name:'Armored fist',min:2,say:'Heavy armor up the middle, with light vehicles round both flanks.',plan(g,b,r){const a=r()*7,o=[];let i=0;if(b>6&&g.may('heavy')){o.push({t:'heavy',a,d:72});b-=4.2;}while(b>2.4&&i++<6){o.push({t:'tank',a:a+(r()-.5)*.4,d:70+i*4});b-=2;}for(const s of[-1,1])if(b>0||s<0){o.push({t:'buggy',a:a+s*1.4,d:60});b-=1;}return o;}},
  {id:'ambush',name:'Ambush',min:3,say:'It has gone quiet. They are hiding close by.',plan(g,b,r){const o=[];const a=r()*7;for(let i=0;b>.8&&i<8;i++){const t=b>2&&r()<.6?'tank':'buggy';o.push({t,a:a+i*2.4,d:44+r()*10,wait:rand(30,42)});b-=COST[t]*1.15;}return o;}},
  {id:'guns',name:'Gun line',min:3,need:'turret',say:'They are digging in guns. Get round the side of them.',plan(g,b,r){const a=r()*7,o=[],n=Math.min(4,1+(b/4|0));for(let i=0;i<n;i++)o.push({t:'turret',a:a+(i-(n-1)/2)*.34,d:58+(i%2)*8});b-=n*1.6;for(let i=0;b>1.4&&i<4;i++){o.push({t:'tank',a:a+(r()-.5)*.5,d:74});b-=2;}if(!o.some(q=>q.t==='tank'))o.push({t:'buggy',a,d:70});return o;}},
  {id:'mortars',name:'Mortar barrage',min:4,need:'mortar',say:'Shells are falling. Hunt down the mortars that fire them.',plan(g,b,r){const a=r()*7,o=[];g.shelling(6+Math.min(10,g.waveI));const n=Math.min(4,1+(b/4|0));for(let i=0;i<n;i++)o.push({t:'mortar',a:a+(i-(n-1)/2)*.6,d:74});b-=n*2;for(let i=0;b>.8&&i<5;i++){o.push({t:'buggy',a:a+PI*.8+(r()-.5),d:62});b-=1;}return o;}},
  {id:'convoy',name:'Supply convoy',min:2,need:'truck',say:'A supply convoy is running for the far end of the field. Stop it.',plan(g,b,r){const o=[],n=2+Math.min(3,g.waveI/4|0);for(let i=0;i<n;i++)o.push({t:'truck',k:r()<.5?'blitz-ammo':'blitz-troops',road:i});b-=n*.5;for(let i=0;b>.8&&i<6;i++){const t=b>3&&r()<.5?'tank':g.has('moto','buggy');o.push({t,a:(r()-.5)*1.6,d:56});b-=COST[t];}return o;}},
  {id:'dive',name:'Dive bombers',min:3,need:'heli',say:'Dive bombers overhead. Keep moving and use the machine gun.',plan(g,b,r){const o=[],n=Math.min(4,1+(b/4|0));for(let i=0;i<n;i++)o.push({t:'heli',a:r()*7,d:70,gap:3});b-=n*2.6;for(let i=0;b>.8&&i<4;i++){o.push({t:'buggy',a:r()*7,d:62});b-=1;}return o;}},
  {id:'mines',name:'Goliath swarm',min:3,need:'drone',say:'Goliath mines from every side. Machine gun them.',plan(g,b,r){const o=[],n=Math.min(9,3+(b/2|0));const a=r()*7;for(let i=0;i<n;i++)o.push({t:'drone',a:a+i*6.28/n,d:58+r()*12});if(b>4)o.push({t:'tank',a,d:72});return o;}},
  {id:'men',name:'Infantry assault',min:2,need:'men',say:'Infantry are creeping up with grenades, and armor is behind them.',plan(g,b,r){const a=r()*7,o=[],n=Math.min(4,1+(b/4|0));for(let i=0;i<n;i++)o.push({men:4,a:a+(i-(n-1)/2)*.8,d:48});b-=n*1.6;for(let i=0;b>1.2&&i<5;i++){const t=b>2.5?'tank':'buggy';o.push({t,a:a+(r()-.5)*.6,d:72});b-=COST[t];}if(!o.some(q=>q.t))o.push({t:'buggy',a,d:70});return o;}},
  {id:'ace',name:'The ace',min:5,say:'',plan(g,b,r){const a=r()*7,o=[{t:g.may('heavy')?'heavy':'tank',a,d:76,ace:1}];b-=6;for(let i=0;b>1&&i<4;i++){o.push({t:'tank',a:a+(i%2?1.1:-1.1),d:70});b-=2;}g.warnAce=true;return o;}}];
// More tanks for the later waves that have a fixed cast.
const extra=(b,a)=>Array.from({length:Math.max(0,Math.min(6,b/2.4|0))},(_,i)=>({t:'tank',a:a+1.7+i*.9,d:70}));
const BOSS={id:'boss',name:'The giant',say:'The Maus is here, with an escort. Aim for its cannon and its radio mast.',plan(g,b,r){const a=r()*7;return[{t:'boss',a,d:84},{t:'tank',a:a+1,d:72},...b>16?[{t:'heavy',a:a-1,d:72}]:[{t:'buggy',a:a-1,d:66}],...extra(b-20,a)];}};
const GUARD={id:'guard',name:'The old guard',say:'Two aces at once. They will try to catch you between them.',plan(g,b,r){const a=r()*7,t=g.may('heavy')?'heavy':'tank';return[{t,a,d:76,ace:1},{t,a:a+2.4,d:76,ace:1},{t:'buggy',a:a+1.2,d:64},...extra(b-9,a)];}};
// ---- what the sky can do ---- ex: brightness, sat: color, tint, haze: extra fog, sun and amb: light, rain, blur: how much worse enemies aim
const MOODS={clear:{ex:1,sat:1,tint:[1,1,1],haze:0,sun:1,amb:1,rain:0,blur:0},
  night:{ex:.62,sat:.78,tint:[.8,.94,1.22],haze:.002,sun:.3,amb:.55,rain:0,blur:.45,say:'Night is falling. Muzzle flashes give them away.'},
  fog:{ex:.98,sat:.8,tint:[.99,1,1.01],haze:.0115,sun:.45,amb:1.05,rain:0,blur:.6,say:'Fog is rolling in. Nobody can see far, and that includes them.'},
  rain:{ex:.84,sat:.84,tint:[.95,1,1.05],haze:.0045,sun:.4,amb:.9,rain:1,blur:.3,say:'Rain is moving in from the hills.'}};
// ---- field upgrades ----
export const PERKS=[
  {id:'loader',max:3,name:'Second loader',text:'The main gun reloads 20% faster.'},
  {id:'plate',max:3,name:'Spare track on the hull',text:'Every hit you take does 18% less damage.'},
  {id:'wing',max:2,name:'Call in a wingman',text:'Another friendly tank joins you now, and is replaced two waves after you lose it.',do(g){g.wingman();}},
  {id:'rounds',max:3,name:'Full ammunition racks',text:'Six more of every limited shell now, and one of each after every wave.',do(g){g.stock(6);}},
  {id:'air',max:2,name:'Direct line to the airfield',text:'Air support is ready now and comes back much faster.',do(g){g.charge=1;}},
  {id:'kit',max:1,name:'Emergency repair kit',text:'Restores half your armor once it falls below a quarter. Refilled every third wave.',do(g){g.kitAt=0;}},
  {id:'twin',max:1,name:'Twin machine guns',text:'The machine gun hits a second target at the same time.'},
  {id:'ram',max:1,name:'Ram plate',text:'You drive 15% faster and crush light vehicles by hitting them at speed.',do(g){g.player.base*=1.15;}},
  {id:'scav',max:2,name:'Scavengers',text:'Every vehicle you destroy patches up 5 armor.'},
  {id:'charge',max:3,name:'Bigger charges',text:'Your shells hit 12% harder over a wider area.'},
  {id:'shock',max:1,name:'Shell shock',text:'A hard hit stops that crew from firing for three seconds.'},
  {id:'fifth',max:1,name:'Ready rack',text:'Every fourth shot is followed by an instant reload.'},
  {id:'drops',max:1,name:'Supply line',text:'Supply crates are dropped twice as often.'}];
const day=()=>new Date().toISOString().slice(0,10),hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
// The run of the day: everyone who plays on this date (UTC) gets the same field, plans, weather and offers.
export const dailyRun=n=>{const d=day(),h=hash('tanks '+d);return{date:d,seed:h%1e6,map:(h>>>8)%n};};
export class Endless extends Command{
  reset(){super.reset();this.task=null;this.offer=null;this.mood=null;this.pend=[];}
  begin(m,endless,daily=null){this.daily=endless?daily:null;this.seed=daily?daily.seed:Math.random()*1e6|0;this.perks={};this.pend=[];this.task=null;this.offer=null;super.begin(m,endless);if(!endless)return;
    this.lv={...this.lv};this.phase='rest';this.past3=[];this.plan=null;this.waveT=5;this.offerAt=2;this.offerT=0;this.doneTasks=0;this.aces=0;this.taskIds=[];this.sky2='clear';this.skyAt=4+(this.dice(0)()*2|0);this.mood={...MOODS.clear,tint:[1,1,1]};this.wet0=this.ter.u.uWet.value;this.kitAt=0;this.shotN=0;
    this.cps=[];this.cpI=0;this.flagpole=beacon();this.flagpole.visible=false;this.scene.add(this.flagpole);}
  // A random source that depends only on the run and the wave, so a daily run is the same for everyone.
  dice(k){return seeded(this.seed*31+k*7919);}
  may(t){return t==='men'?!!this.squad:!this.map.them.none?.includes(t)&&this.kinds(t);}
  has(t,other){return this.may(t)?t:other;}
  // Rain and the friendly truck have to be met before the shooting starts, like everything else.
  parade(){const off=super.parade();if(!this.endless)return off;const W=this.weather,M=this.map;if(!M.weather)W.set({kind:1,color:0xb9c4cc,count:1500});return()=>{off();W.set(M.weather);};}
  paradeMore(g){super.paradeMore?.(g);if(!this.endless)return;for(const k of['blitz-ammo','jeep']){const v=this.ours(k);g.add(v.g);}}
  ours(k){return build(V.paint(...this.map.me.paint,.6,this.dirt()),k,this.map.jeep||this.map.me.mark);}
  // ---- the run ----
  march(){if(!this.endless)super.march();}
  progress(dt){if(!this.endless)return super.progress(dt);const mob=this.units.filter(u=>u.foe&&!u.dead&&u.speed);this.waveT-=dt;this.release1(dt);
    if(this.offer)return;
    if(this.phase==='fight'){
      // Nobody hides for ever.
      if(this.waveT<34)for(const u of mob)if(u.wait)u.wait=0;
      if(!mob.length&&!this.pend.length)this.cleared();else if(this.waveT<=0){if(mob.length<this.cap()+2)this.start();else this.waveT=6;}}
    else{if(this.offerT>0&&(this.offerT-=dt)<=0)this.propose();else if(this.waveT<=0)this.start();}
    this.taskStep(dt);}
  start(){const n=++this.waveI,r=this.dice(n);this.phase='fight';this.waveT=74;this.feed=1+Math.min(.9,Math.max(0,n-3)*.06);
    let T;if(n%8===0)T=this.may('boss')?BOSS:GUARD;else{const L=THEMES.filter(t=>t.min<=n&&(!t.need||this.may(t.need))&&!this.past3.includes(t.id)),q=L.length?L:THEMES.slice(0,2);T=q[r()*q.length|0];}
    this.past3=[...this.past3,T.id].slice(-3);this.plan=T;this.warnAce=false;const b=Math.min(40,2.6+n*1.35+Math.max(0,n-9)*1.1)*[.8,1,1.2][save.level],L=T.plan(this,b,r).slice(0,16);this.hard=1+Math.max(0,n-7)*.075;this.lv.dmg=LEVELS[save.level].dmg*(1+Math.max(0,n-4)*.09);this.pend=L;this.pendT=.1;this.wave0=L.length;
    const A=L.find(q=>q.a!==undefined&&!q.wait),dir=A&&T.id!=='mines'&&T.id!=='dive'?this.whence(A.a):'';this.sfx.alarm();this.ui.toast(`Wave ${n}: ${T.name}${dir?', '+dir:''}`);if(this.waveI>1){const p=this.player,k=Math.min(18,p.max-p.hp);if(k>0){p.hp+=k;this.say(p,6,'Field repair +'+Math.ceil(k),'#d8f0c0',1.1);}}
    if(this.perks.rounds)this.stock(this.perks.rounds);if(n===this.skyAt)this.turn(r);
    if(T.id==='ace'||T.id==='guard')this.sfx.radio();this.brag=T.say?2.6:0;}
  // Which way that is from where you are looking.
  whence(a){const d=wrap(a-(this.top?0:this.ctl.cam));if(this.top)return['from the top','from the right','from below','from the left'][Math.round(((d+PI*2)%(PI*2))/(PI/2))%4];return Math.abs(d)<.8?'straight ahead':Math.abs(d)>2.35?'from behind':d>0?'from the right':'from the left';}
  // Attackers arrive one at a time, so a big wave never costs a frame.
  release1(dt){if(this.brag>0&&(this.brag-=dt)<=0&&this.plan?.say)this.ui.toast(this.plan.say);if(!this.pend.length||(this.pendT-=dt)>0)return;const q=this.pend.shift(),p=this.player;this.pendT=q.gap||.28;
    if(q.road!==undefined){const back=p.x>140,x=clamp(back?p.x-64-q.road*9:p.x+44+q.road*9,-140,205),s=this.bank(x),c=this.cover(s,p.z+(q.road%2?18:-18),16,34),u=this.foe('truck',c[0],99,c[1],q.k);u.flee=true;u.exit=rand(-20,20);u.h=0;u.load=q.k==='blitz-ammo'?'ammo':'troops';u.seen=this.time+6;this.harden(u);return;}
    let a=q.a,x,z;for(let i=0;i<8;i++){x=this.bank(clamp(p.x+Math.cos(a)*q.d,-146,250));z=clamp(p.z+Math.sin(a)*q.d,this.zone[0]+8,this.zone[1]-8);if(Math.hypot(x-p.x,z-p.z)>Math.min(q.d,56)*.8)break;a+=.8;}
    if(q.men){this.squad?.(true,x,z,q.men);return;}
    const u=q.t==='heli'||q.wait?this.foe(q.t,...(c=>[c[0],99,c[1]])(q.wait?this.cover(x,z,20,36):[x,z])):this.arrive(q.t,q.a);u.h=Math.atan2(p.z-u.z,p.x-u.x);this.harden(u);if(q.wait)u.wait=q.wait;
    if(q.ace){u.ace=1;u.name+=' ace';u.hp*=1.7;u.max*=1.7;u.speed*=1.25;u.pay*=3;u.err=.5;u.seen=this.time+5;this.ui.toast(`${u.name} on the field. Its crew aims better and takes more hits. Go for the side.`);}}
  harden(u){u.hp*=this.hard;u.max*=this.hard;}
  // Keep attackers on your side of a river.
  bank(x){if(!this.map.span||!this.map.mid)return x;return this.player.x<130?Math.min(x,86):Math.max(x,166);}
  cleared(){const n=this.waveI,r=this.dice(n+500);this.phase='rest';this.waveT=this.breath()+7;this.earn(10+n*4);this.sfx.checkpoint();this.ui.toast(`Wave ${n} beaten`);
    if(this.perks.wing&&n%2===0&&this.allies.length<1+this.perks.wing)this.wingman();if(n%3===0)this.kitAt=0;
    if(n>=this.offerAt){this.offerAt=n+(r()<.5?2:3);this.offerT=1.6;this.waveT+=4;}
    if(!this.task&&n>1&&r()<.72)this.give(r);}
  think(u,dt){super.think(u,dt);if(!this.endless||u.dead)return;if(u.ace)u.cool-=dt*.45;const b=this.mood?.blur||0;if(b&&!u.air)u.err=Math.max(u.err,u.ace?.5:.4+b);}
  // Shells from guns beyond the edge of the map.
  shelling(n){for(let i=0;i<n;i++)this.field({T:.9+i*.42,end:()=>{const p=this.player;if(this.state!=='play'||!p||p.dead)return;const X=p.x+p.vx*1.6+rand(-15,15),Z=p.z+p.vz*1.6+rand(-15,15),y=this.ter.at(X,Z),h=62,vy=-14,T=(Math.sqrt(vy*vy+2*G*h)+vy)/G;this.shoot(this.raider,this.falling??={...E.salvo,miss:0,bomb:1},X-9*T,y+h,9,vy,Z,0);this.marks.push({x:X,y,z:Z,l:T,T,R:3});if(i%3===0)this.sfx.whistle(X,Z,T);}});}
  // ---- weather ----
  turn(r){const now=this.sky2,L=now!=='clear'?['clear']:['night','fog',...this.map.snow?[]:['rain']];this.sky2=L[r()*L.length|0];this.skyAt=this.waveI+(this.sky2==='clear'?2:2+(r()*2|0));this.sayMood=5.5;}
  moodStep(dt){const M=this.mood,T=MOODS[this.sky2],k=.35;if(!M)return;for(const q of['ex','sat','haze','sun','amb','rain','blur'])M[q]=damp(M[q],T[q],k,dt);for(let i=0;i<3;i++)M.tint[i]=damp(M.tint[i],T.tint[i],k,dt);
    const s=this.map.sky;this.sky.sun.intensity=s.power*M.sun;this.scene.environmentIntensity=s.amb*M.amb;
    if(!this.map.snow){this.ter.u.uWet.value=Math.max(this.wet0,M.rain*.75);if(this.map.weather?.kind!==1)V.WEATHER.wet.value=M.rain;}
    if(!this.map.weather){const n=M.rain*1500|0,on=n>40;if(on!==!!this.raining){this.raining=on;this.weather.set(on?{kind:1,color:0xb9c4cc,count:n}:null);}else if(on)this.weather.geo.instanceCount=n;}
    if(this.sayMood>0&&(this.sayMood-=dt)<=0)this.ui.toast(T.say||'The sky is clearing.');}
  // ---- tasks between waves ----
  place(r,lo,hi,score){const p=this.player;let b=null,bs=-1e9;for(let i=0;i<26;i++){const a=r()*7,d=lo+r()*(hi-lo),x=this.bank(clamp(p.x+Math.cos(a)*d,-130,232)),z=clamp(p.z+Math.sin(a)*d,this.zone[0]+14,this.zone[1]-14),[X,Z]=this.spot(x,z),k=Math.hypot(X-p.x,Z-p.z),s=(score?score(X,Z):0)-(k<lo*.7?40:0);if(s>bs){bs=s;b=[X,Z];}}return b;}
  give(r){const L=['radio','ridge','rescue','gun','escort'].filter(t=>!this.taskIds.slice(-2).includes(t)&&(t!=='rescue'||this.allies.length<3)&&(t!=='gun'||this.may('turret'))),id=L[r()*L.length|0],q={id,t:0,k:0,T:80};let at;
    if(id==='ridge'){at=this.place(r,38,85,(x,z)=>this.ter.at(x,z));q.name='The ridge';q.text='Take the ridge';q.say='Take that high ground and hold it for ten seconds.';q.need=10;}
    else if(id==='radio'){at=this.place(r,36,75);q.name='Radio jeep';q.text='Guard the radio jeep';q.say='A radio jeep is calling for bombers. Stay beside it until it gets through.';q.need=15;q.u=this.parked('jeep',at,'Radio jeep',120);}
    else if(id==='rescue'){at=this.place(r,42,85);q.name='Stranded tank';q.text='Reach the stranded tank';q.say='One of ours has thrown a track. Cover the crew while they fix it.';q.need=6;q.u=this.parked(null,at,'Stranded tank',170);}
    else if(id==='gun'){at=this.place(r,58,95);q.name='Dug-in gun';q.text='Destroy the dug-in gun';q.say='A dug-in gun is covering that ground. Get round behind it.';q.T=100;q.u=this.foe('turret',at[0],99,at[1]);q.u.hp*=1.5;q.u.max*=1.5;q.u.goal=true;}
    else{at=this.place(r,30,55);q.u=this.parked('blitz-ammo',at,'Ammunition truck',130);q.to=this.place(r,70,115);q.name='Ammunition truck';q.text='Meet the ammunition truck';q.say='An ammunition truck needs an escort. It only moves while you are close.';q.T=125;}
    this.taskIds.push(id);this.task=q;this.flag2(...at,q.name);this.waveT=Math.max(this.waveT,30);this.sfx.radio();this.taskSay=this.offerT>0?this.offerT+2:2.4;}
  flag2(x,z,name){const y=Math.max(this.ter.at(x,z),this.map.water?.y??-99),b=this.flagpole;b.position.set(x,y,z);b.visible=true;this.cps=[{x,z,y,name,b,done:false}];this.cpI=0;}
  // Something of ours that stays where it is.
  parked(car,[x,z],name,hp){const u=car&&car!=='jeep'?this.hauler(x,z):this.ally(x,z,car||undefined);u.park=true;u.name=name;u.hp=u.max=hp;if(car)u.scout=true;return u;}
  hauler(x,z){const v=this.ours('blitz-ammo'),u=this.make('ally',x,v,{hp:130,speed:8,name:'Truck',high:60},z);u.ally=true;u.crush=d=>this.hurt(u,d*.2,null,true);u.slot=9;u.base=8;u.face=1;u.cool=9;u.tt=9;u.mgT=9;u.tgt=null;this.pose(u,0);return u;}
  allyThink(u,dt){if(!u.park)return super.allyThink(u,dt);const q=this.task;let want=0,to;if(q?.u===u&&q.go){const p=this.player,d=Math.hypot(q.to[0]-u.x,q.to[1]-u.z),near=Math.hypot(p.x-u.x,p.z-u.z)<34;if(near&&d>4){to=this.steer(u,Math.atan2(q.to[1]-u.z,q.to[0]-u.x),dt);want=Math.abs(wrap(to-u.h))>1.2?.3:.85;}}
    this.drive(u,want,dt,want?to:undefined);if(!u.dead)this.pose(u,dt);}
  taskStep(dt){const q=this.task,p=this.player;if(this.taskSay>0&&(this.taskSay-=dt)<=0&&q)this.ui.toast(q.say);if(!q||p.dead)return;q.t+=dt;const c=this.cps[0],d=Math.hypot(p.x-c.x,p.z-c.z);
    if(q.id==='gun'){if(q.u.dead)return this.won(q);}
    else if(q.u?.dead)return this.lost(q,q.name+' was destroyed.');
    if(q.id==='escort'){if(!q.go){if(d<13){q.go=true;q.text='Escort the truck';this.flag2(...q.to,'Drop-off');this.ui.toast('Stay close and clear the way.');q.d0=Math.hypot(q.to[0]-q.u.x,q.to[1]-q.u.z);}}else{const l=Math.hypot(q.to[0]-q.u.x,q.to[1]-q.u.z);q.k=clamp(1-l/q.d0);if(l<8)return this.won(q);}}
    else if(q.need){if(d<14){if(!q.k){q.k=.001;const r=this.dice(this.waveI+900);if(q.id!=='rescue')this.pend.push({t:'buggy',a:r()*7,d:58},...this.waveI>5?[{t:'tank',a:r()*7,d:66}]:[]);}q.k=Math.min(1,q.k+dt/q.need);}if(q.k>=1)return this.won(q);}
    if(q.t>q.T&&!(q.need&&d<14))this.lost(q,'Too late. '+q.name+(q.id==='gun'?' is still firing.':' is out of reach.'));}
  close(q){this.task=null;const c=this.cps[0];if(c)c.done=true;this.cpI=1;if(q.u&&!q.u.dead&&q.id==='gun')q.u.goal=false;}
  lost(q,msg){this.close(q);const u=q.u;if(u&&!u.dead&&u.ally){u.dead=true;this.units=this.units.filter(o=>o!==u);u.v.dispose();}this.ui.toast(msg);this.sfx.radio();}
  won(q){this.close(q);this.doneTasks++;this.earn(45+this.waveI*3);const p=this.player,u=q.u;let m;
    if(q.id==='ridge'){this.charge=1;m='High ground taken. Air support is ready.';}
    else if(q.id==='radio'){this.helpT=3;this.helpMsg='The radio got through. Bombers inbound';this.charge=Math.min(1,this.charge+.4);u.park=false;u.name='Jeep';u.base=11.5;m='The call got through. Bombers will hit the next group, and the jeep joins you.';}
    else if(q.id==='rescue'){u.park=false;u.hp=u.max;u.name='Rescued tank';m='Track fixed. That tank fights beside you now.';}
    else if(q.id==='gun'){this.stock(3);m='Gun destroyed. You took its ammunition: three more of every limited shell.';}
    else{this.stock(4);p.hp=Math.min(p.max,p.hp+45);u.dead=true;this.units=this.units.filter(o=>o!==u);u.v.dispose();m='The truck made it. You are rearmed and patched up.';}
    this.ui.toast(m);this.sfx.reinforce();}
  // ---- upgrades ----
  stock(n){this.ammo=this.ammo.map((a,i)=>i&&a!==Infinity?Math.min(99,a+(save.wild&&i>5?Math.ceil(n/3):n)):a);this.ui.rack();}
  wingman(){const p=this.player,u=this.ally(p.x-Math.cos(p.h)*14,p.z-Math.sin(p.h)*14);this.ui.toast(u.name+' joins you');this.sfx.reinforce();}
  propose(){const r=this.dice(this.waveI+200),L=PERKS.filter(k=>(this.perks[k.id]||0)<k.max),o=[];while(o.length<3&&L.length)o.push(L.splice(r()*L.length|0,1)[0]);if(!o.length)return;this.offer=o;this.sfx.pickup();this.ui.offer?.(o,this.perks);}
  choose(i){const k=this.offer?.[i];if(!k)return false;this.perks[k.id]=(this.perks[k.id]||0)+1;this.offer=null;k.do?.(this);this.sfx.load();this.ui.offer?.(null);this.ui.toast(k.name);this.waveT=Math.max(this.waveT,this.task?26:6);return true;}
  fire(){const n=this.shotsFired;super.fire();if(!this.endless||this.shotsFired===n)return;const k=this.perks;if(k.loader){const f=.8**k.loader;this.reload*=f;this.reloadMax*=f;}if(k.fifth&&++this.shotN%4===0){this.reload=.12;this.say(this.player,6,'Ready rack','#ffe08a',1.1);}}
  explode(x,y,z,w,o,direct){if(this.endless&&this.perks.charge&&o===this.player&&!w.bomb){const n=this.perks.charge,m=this.big??=new Map(),key=w;let q=m.get(key);if(!q||q.n!==n){q={n,w:{...w,R:w.R*1.1**n,dmg:w.dmg*1.12**n}};m.set(key,q);}w=q.w;}super.explode(x,y,z,w,o,direct);}
  hurt(u,d,o,...a){if(this.endless&&this.state==='play'){const k=this.perks;if(u===this.player){if(this.offer)return;if(k.plate)d*=.82**k.plate;}else if(k.shock&&u.foe&&o===this.player&&d>18)u.cool=Math.max(u.cool,3);}
    super.hurt(u,d,o,...a);const p=this.player;if(u===p&&this.endless&&this.perks.kit&&!p.dead&&!this.kitAt&&p.hp<p.max*.25){this.kitAt=1;p.hp=Math.min(p.max,p.hp+p.max*.5);this.say(p,7,'Repair kit','#9dffc0',1.4);this.sfx.reinforce();}}
  kill(u,o){const was=u.dead;super.kill(u,o);if(!this.endless||was||!u.foe||this.state!=='play')return;const p=this.player;if(this.perks.scav&&!p.dead&&o===p)p.hp=Math.min(p.max,p.hp+5*this.perks.scav);if(u.ace){this.aces++;this.charge=1;this.ui.toast(`${u.name} destroyed. Air support is ready.`);}}
  gun(dt){const t0=this.mgT2||0;super.gun(dt);if(!this.endless||!this.perks.twin||!this.mgOn||this.state!=='play'||t0-dt>0)return;const p=this.player,L=this.units.filter(u=>u.foe&&!u.dead&&u!==this.ctl.lock).map(u=>[Math.hypot(u.x-p.x,u.z-p.z)-(u.air?25:0),u]).filter(q=>q[0]<75).sort((a,b)=>a[0]-b[0]),q=L[this.ctl.lock?0:1];if(q)this.mg(p,q[1],Math.max(1,q[0]),(['drone','buggy','moto','truck'].includes(q[1].type)?2.6:q[1].air?1.6:.7)*(1+.3*save.up.roof));}
  step(dt){super.step(dt);if(!this.endless||this.state==='menu')return;this.moodStep(dt);const p=this.player,k=this.perks;if(this.state!=='play'||!p||p.dead)return;
    if(k.air)this.charge=Math.min(1,this.charge+dt*k.air/85);if(k.drops)this.supply-=dt;
    if(k.ram&&Math.hypot(p.vx,p.vz)>5)for(const u of[...this.units])if(u.foe&&!u.dead&&['buggy','moto','truck','drone'].includes(u.type)&&Math.hypot(u.x-p.x,u.z-p.z)<p.hl+u.hl+.9&&this.time>(u.rammed||0)){u.rammed=this.time+.6;this.hurt(u,70,p);this.sfx.clang(u.x,u.z);this.shake=Math.max(this.shake,.35);}}
  objective(){if(!this.endless||this.state==='menu'||!this.player)return super.objective();const n=Math.max(1,this.waveI),q=this.task,p=this.player,left=this.units.filter(u=>u.foe&&!u.dead&&u.speed).length+this.pend.length;
    const w=this.phase==='rest'||!this.plan?`Wave ${this.waveI+1} in ${Math.max(0,Math.ceil(this.waveT))} s`:`Wave ${n}: ${this.plan.name}, ${left} left`;
    if(q&&this.cps[0]){const c=this.cps[0],d=Math.round(Math.hypot(c.x-p.x,c.z-p.z));return[`${q.text}, ${d} m`,q.id==='gun'?1-clamp(q.u.hp/q.u.max):q.k,w];}
    return[w,this.phase==='fight'?1-clamp(left/Math.max(1,this.wave0)):null];}
  finish(win,why){const live=this.state==='play';super.finish(win,why);if(!live||!this.endless||!this.result)return;const id=this.map.id,R=this.result,b=save.high[id]||0;R.run={tasks:this.doneTasks,aces:this.aces,perks:Object.entries(this.perks).map(([k,n])=>PERKS.find(q=>q.id===k).name+(n>1?' ×'+n:'')),best:save.best[id]||R.wave,high:Math.max(b,R.score),fresh:R.score>b&&b>0,daily:this.daily?.date};if(!this.map.made)save.high[id]=Math.max(b,R.score);
    if(this.daily){const o=save.daily;if(o.d!==this.daily.date){o.d=this.daily.date;o.score=0;o.wave=0;}o.score=Math.max(o.score,R.score);o.wave=Math.max(o.wave,R.wave);R.run.dayBest=o.score;}store();}
}
