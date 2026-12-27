// What makes each battle its own: solid wrecks, the journey from a start to an end place, and a set of surprises that
// belong to that battle alone. They come in a different order, at different times and places, every time you play.
import {clamp,damp,rand,pick,save} from './core.js';
import {wrap} from './chase.js';
import {plane} from './battle.js';
import {crate} from './vehicles.js';
import {Grit} from './grit.js';
import {E} from './game.js';
import {G} from './weapons.js';
import {smokeOf} from './vista.js';
const PI=Math.PI,SOFT=new Set(['truck','buggy','moto','mortar']);
// kind, what the crew says, and options for that kind.
const EVENTS={
raseiniai:[['burst','They hid a tank in that barn!'],['air','Bomber overhead, and it is on fire. It is coming down!'],['guns','Their guns have found you. Keep moving!',{foe:1}],['join','Another KV has found its way back to you.'],['veil','Smoke from the burning fields is drifting over the road.',{haze:.009,tint:[1,.97,.9]}],['drop','A supply plane got through. Crates coming down.']],
stalingrad:[['fall','That building is coming down!'],['guns','Rockets from across the Volga. Heads down!',{rocket:1}],['burst','Tank inside that building!'],['veil','Brick dust and smoke. Hold on.',{haze:.013,tint:[1,.95,.88]}],['men','Factory workers with rifles are coming to help.'],['air','A dive bomber is hit. Look out below!']],
alamein:[['veil','Sandstorm! Nobody can see far, and neither can they.',{haze:.02,tint:[1.04,.93,.76],T:26}],['guns','The Eighth Army’s guns open up ahead of you.'],['mines','Mines! Stop and look before you drive on.'],['air','A Stuka is hit and coming down!'],['join','Another Sherman from the brigade joins you.'],['guns','Counter-battery fire. Get out of the open!',{foe:1}]],
kasserine:[['veil','Dust is blowing through the pass.',{haze:.014,tint:[1.03,.96,.85]}],['guns','Their artillery is walking up the pass.',{foe:1}],['drop','Supplies dropping in the pass. Grab them.'],['burst','They got a tank into that house!'],['join','A tank from the next company has reached you.'],['air','That bomber will not make it over the mountains!']],
prokhorovka:[['train','Armored train on the bank! Knock it out before it gets away.',{z:75}],['guns','Katyushas! Rockets going over.',{rocket:1}],['burst','Tank in the barn!'],['join','T-34s from the next battalion are charging with you.',{n:2}],['air','A bomber is going down in the wheat!'],['veil','The wheat is burning. Smoke everywhere.',{haze:.013,tint:[1,.95,.86]}]],
hill112:[['guns','Rocket salvo on the slope. Get clear!',{foe:1,rocket:1}],['fall','The steeple is going!'],['guns','The Royal Artillery is firing ahead of you.'],['burst','Panzer in that farmhouse!'],['veil','Smoke shells. The whole hill has gone white.',{haze:.017,tint:[1,1,1]}],['air','An aircraft is coming down on the hill!']],
peleliu:[['guns','The battleships are firing over your head!',{big:1}],['men','More Marines are coming up from the beach.'],['guns','Mortars on the ridge have your range!',{foe:1}],['air','A plane is down over the airfield!'],['drop','Landing craft crews sent up ammunition.'],['mines','Buried bombs in the coral. Watch the ground!']],
nijmegen:[['burst','They have a gun in that house!'],['fall','The church tower is coming down!'],['drop','Dakotas overhead, dropping supplies.'],['join','Another Sherman of the Grenadier Guards joins you.'],['veil','They have set the old town on fire. Smoke!',{haze:.012,tint:[1.02,.94,.84]}],['mines','The road is mined. Go round!']],
troisponts:[['veil','Snow squall. Watch the road.',{haze:.018,tint:[1,1.01,1.04]}],['burst','They are already in that house!'],['men','The engineers have sent men down to you.'],['guns','Shells on the village. Move!',{foe:1}],['fall','That roof is going!'],['mines','Mines in the snow. Look for the dark patches.']],
bastogne:[['drop','C-47s, right overhead! Supplies for Bastogne.'],['veil','Fog is rolling out of the woods.',{haze:.017,tint:[1,1,1.03]}],['burst','Tank behind that wall!'],['guns','Our own barrage is still falling on Assenois!'],['mines','Teller mines on the road!'],['join','Another Sherman from the 37th Tank Battalion catches up.']],
cologne:[['fall','The front of that block is coming down!'],['burst','Tank in the shop front!'],['veil','Dust from the ruins. You can hardly see the street.',{haze:.014,tint:[1,.97,.92]}],['mines','They have mined the street!'],['air','One of theirs is hit. It is coming down over the city!'],['join','Another Pershing turns in behind you.']],
remagen:[['mines','They are blowing the road in front of you!'],['burst','Tank behind the shutters!'],['guns','Guns on the far bank are firing at you!',{foe:1}],['air','Dive bomber hit! It is going into the valley.'],['men','Riflemen of the 27th Armored are right behind you.'],['veil','White phosphorus. The bank is covered in smoke.',{haze:.015,tint:[1,1,1]}]],
zossen:[['train','A train is leaving with ammunition. Stop it!',{z:-72}],['burst','That house was a bunker!'],['guns','Katyushas on the camp!',{rocket:1}],['veil','Forest fire. Smoke between the trees.',{haze:.014,tint:[1.02,.94,.84]}],['mines','Mines among the pines!'],['join','Another T-34 has broken through to you.']]};
export class Story extends Grit{
  reset(){super.reset();if(this.rail)this.scene.remove(this.rail.g);this.rail=null;for(const q of this.falls||[])this.scene.remove(q.g);this.falls=[];this.mined=[];this.veil=null;this.mood=null;}
  begin(m,...a){super.begin(m,...a);this.wasThere=false;this.deck=null;this.nextE=rand(18,32);this.plume=0;if(!this.endless&&EVENTS[m.id]){const D=EVENTS[m.id].map(e=>({k:e[0],say:e[1],...e[2]}));for(let i=D.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[D[i],D[j]]=[D[j],D[i]];}this.deck=D;}}
  // ---- solid wrecks ----
  // Everything burnt out that is lying about: what was knocked out just now and what was there before.
  lumps(){const L=[];for(const w of this.wrecks)if(!w.air&&w.hl)L.push(w);for(const i of this.flora.props.items)if(!i.gone&&i.k.startsWith('hulk')){if(!i.hl){i.soft=/blitz|sdkfz|kubel/.test(i.k);i.hl=3;i.hw=1.6;i.H=i.soft?1.3:2;i.prop=true;}i.h=i.a;L.push(i);}return this.lumpL=L;}
  // How high a crushed truck lifts what drives over it.
  crest(x,z){let y=0;for(const w of this.lumpL||[])if(w.soft){const dx=x-w.x,dz=z-w.z;if(dx>6||dx<-6||dz>6||dz<-6)continue;const c=Math.cos(w.h),s=Math.sin(w.h),k=clamp((1.45-Math.max(Math.abs(dx*c+dz*s)/w.hl,Math.abs(dz*c-dx*s)/w.hw))/.8);if(k>0)y=Math.max(y,w.H*(w.sq??1)*k*k*(3-2*k));}return y;}
  // Light vehicles go round every wreck. Tanks go round other tanks but ride up over trucks, cars and motorcycles.
  heavy(u){return u===this.player||u.type==='tank'||u.type==='heavy'||u.type==='boss'||u.type==='ally'&&!u.scout;}
  blocked(u,x,z){const big=this.heavy(u);for(const w of this.lumpL||[])if(!(big&&w.soft)&&Math.abs(w.x-x)<4.2&&Math.abs(w.z-z)<4.2)return true;return false;}
  wreckHit(u,x,z,dt){if(u.air||u.type==='drone')return[x,z];const big=this.heavy(u);for(const w of this.lumpL||[]){const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz)||.01,R=(u.hl+w.hl)*(big&&w.soft?.8:.62);if(d>R)continue;
      if(big&&w.soft){const c=Math.cos(w.h),s=Math.sin(w.h);if(Math.abs(dx*c+dz*s)<w.hl+u.hw*.7&&Math.abs(dz*c-dx*s)<w.hw+u.hw*.8){const v=Math.hypot(u.vx,u.vz);if(!w.crushed&&v>.5){w.crushed=true;this.sfx.clang(w.x,w.z);this.sfx.rubble(.6);for(let i=0;i<8;i++)this.fx.spark(w.x+rand(-1.5,1.5),u.y+rand(.4,1.4),w.z+rand(-1,1),2,7,.8);for(let i=0;i<4;i++)this.fx.dust(w.x+rand(-2,2),u.y+.6,w.z+rand(-2,2),1.6);if(u===this.player){this.shake=Math.max(this.shake,.3);if(!this.overT){this.overT=1;this.ui.toast('Tanks can climb over burnt-out trucks. Go round burnt-out tanks.');}}}if(w.crushed){w.sq=damp(w.sq??1,.5,2.6,dt);if(w.prop){w.fl=w.sq;this.flora.props.dirty=1;}else w.v.g.scale.y=w.sq;}u.slow=Math.max(u.slow,.12);}continue;}
      const n=R-d,q=u.type==='boss'?.9:big?.22:.04;x+=dx/d*n*(1-q);z+=dz/d*n*(1-q);if(q>.1&&!this.world.hit(w.x-dx/d*(n*q+w.hl),(w.y||0)+1.4,w.z-dz/d*(n*q+w.hl))){w.x-=dx/d*n*q;w.z-=dz/d*n*q;if(w.prop){w.y=this.ter.at(w.x,w.z);this.flora.props.dirty=1;}}
      if(u===this.player&&Math.hypot(u.vx,u.vz)>3&&this.time>(this.bumpT||0)){this.bumpT=this.time+.7;this.sfx.clang(w.x,w.z);this.shake=Math.max(this.shake,.18);u.vx*=.4;u.vz*=.4;}}
    return[x,z];}
  kill(u,o){const n=this.wrecks.length;super.kill(u,o);const w=this.wrecks.at(-1);if(w&&w.v===u.v){w.hl=u.hl;w.hw=u.hw;w.soft=SOFT.has(u.type);w.H=clamp(u.ht*.55,.5,1.4);}
    // The oldest wrecks far behind you go first, never the one you are about to drive into.
    const max=this.low?12:18,p=this.player;while(this.wrecks.length>max){let b=0,bd=-1;this.wrecks.forEach((q,i)=>{const d=q===w?-1:Math.hypot(q.x-p.x,q.z-p.z);if(d>bd){bd=d;b=i;}});const q=this.wrecks.splice(b,1)[0];q.v.dispose();if(q.t)this.scene.remove(q.t.m);}}
  // ---- the journey ----
  reach(c,quick){super.reach(c,quick);if(quick||this.endless||this.state!=='play')return;const n=this.cp;if(n)this.ui.toast(`${c.name} reached. Next: ${n.name}.`);else if(this.map.arrive)this.ui.toast(this.map.arrive);}
  // On maps where you stand and hold a place, the fight for it starts when you get there.
  get arrived(){return this.endless||!this.map.lead||!['defend','block','bridge'].includes(this.map.goal)||this.cpI>=(this.map.goal==='bridge'?this.map.lead.length:this.cps.length);}
  // ---- surprises ----
  step(dt){this.lumps();super.step(dt);if(this.state==='menu')return;const p=this.player;
    // Tall smoke on the horizon
    if(!this.low&&(this.plume-=dt)<=0){this.plume=.55;const S=smokeOf(this.map);if(S.length){const[x,z]=S[(this.time*2|0)%S.length],g=.2+Math.random()*.08;this.fx.add({x:x+rand(-6,6),y:8,z:z+rand(-6,6),vx:rand(2,4),vy:rand(6,8),vz:0,life:11,s0:9,s1:34,c:[g,g*.96,g*.92],a:.34,drag:.02,w:.3,vr:rand(-.1,.1),keep:1});}}
    if(this.rail)this.railStep(dt);if(this.falls.length)this.falls=this.falls.filter(q=>this.fallStep(q,dt));
    if(this.veil){const v=this.veil,M=this.mood;v.t+=dt;const k=Math.min(1,v.t/5,Math.max(0,v.T-v.t)/6);if(M){M.haze=v.haze*k;M.sat=1-.15*k;M.ex=1-.04*k;for(let i=0;i<3;i++)M.tint[i]=1+(v.tint[i]-1)*k;}if(v.t>v.T){this.veil=null;this.mood=null;}}
    if(this.state!=='play'||!p||p.dead)return;
    for(const q of this.mined)if(!q.off){if(q.wait>0){q.wait-=dt;continue;}for(const u of this.units)if(!u.air&&!u.dead&&Math.hypot(u.x-q.x,u.z-q.z)<2.3+u.hw*.4){q.off=true;this.explode(q.x,q.y+.2,q.z,{R:3.6,depth:1.5,dmg:u===p?22:60},u.foe?p:this.raider);if(u===p&&!this.broken&&Math.random()<.45)this.wreckPart('track');break;}if(!q.off&&this.shots.some(s=>s.o===p&&Math.hypot(s.x-q.x,s.z-q.z)<2.5&&s.y<q.y+2.5)){q.off=true;this.explode(q.x,q.y+.2,q.z,{R:3.6,depth:1.5,dmg:60},p);}}
    if(this.deck?.length&&!this.bs&&!this.mk&&(this.nextE-=dt)<=0){for(let i=0;i<this.deck.length;i++){const e=this.deck[i];if(this.stage(e)){this.deck.splice(i,1);break;}}this.nextE=rand(20,38);}}
  think(u,dt){super.think(u,dt);if(this.veil&&!u.dead&&!u.air)u.err=Math.max(u.err,1+(this.mood?.haze||0)*60);}
  // A spot in front of you, d metres off, a to the side.
  ahead(d,a=0){const p=this.player,c=this.cp;let h=Math.atan2(p.az,p.ax);const v=Math.hypot(p.vx,p.vz);if(v>3)h=Math.atan2(p.vz,p.vx);else if(c)h=Math.atan2(c.z-p.z,c.x-p.x);return[clamp(p.x+Math.cos(h)*d-Math.sin(h)*a,-140,this.map.playerMax||238),clamp(p.z+Math.sin(h)*d+Math.cos(h)*a,this.zone[0]+4,this.zone[1]-4),h];}
  tell(t){this.sfx.radio();this.ui.toast(t);}
  stage(e){const p=this.player;return this['do_'+e.k]?.(e,p)||false;}
  // Shells walk across the ground in front of you: theirs come towards you, yours fall on them.
  do_guns(e,p){let x,z,h;if(e.foe)[x,z,h]=this.ahead(24);else{const t=this.cluster?.()||this.nearest(p.x+40,150,u=>u.speed,p.z);if(!t||Math.hypot(t.x-p.x,t.z-p.z)<30)return false;x=t.x;z=t.z;h=Math.atan2(z-p.z,x-p.x);}if(this.bridge&&x>100&&x<165)return false;
    this.tell(e.say);const n=e.big?6:e.rocket?14:9,o=e.foe?this.raider:p,W=e.big?{...E.raid,R:7,depth:2.4,dmg:70}:{...E.raid,R:3.4,depth:1.3,dmg:e.foe?14:34,rocket:e.rocket},c=Math.cos(h),s=Math.sin(h);
    for(let i=0;i<n;i++){const T0=1.4+i*(e.rocket?.17:e.big?.75:.45),k=e.foe?(n/2-i)*4.6:rand(-13,13),a=rand(-13,13),X=x+c*k-s*a,Z=z+s*k+c*a;this.fields.push({t:0,T:T0,end:()=>{if(this.state!=='play')return;const y=this.ter.at(X,Z),H=70,vy=-20,T=(Math.sqrt(vy*vy+2*G*H)-20)/G,d=e.foe?-1:1,vx=c*22*d,vz=s*22*d;if(!e.foe&&[p,...this.allies].some(u=>Math.hypot(u.x-X,u.z-Z)<W.R*2+5))return;this.shoot(o,W,X-vx*T,y+H,vx,vy,Z-vz*T,vz);if(e.foe)this.marks.push({x:X,y,z:Z,l:T,T,R:W.R});if(i%3===0)this.sfx.whistle(X,Z,T);}});}return true;}
  // A tank that was parked inside a building drives out through the wall.
  do_burst(e,p){if(this.fighting.length>[8,10,12][save.level])return false;const L=this.world.list.filter(s=>{if(s.bridge||s.relay||s.nx<8||s.nz<6||s.health<.8)return false;const d=Math.hypot(s.x+s.nx/2-p.x,s.z+s.nz/2-p.z);return d>24&&d<62&&!(this.map.span&&s.x>92&&s.x<166);});if(!L.length)return false;const s=pick(L),x=s.x+s.nx/2,z=s.z+s.nz/2,t=this.map.them.none?.includes('tank')?'buggy':'tank',u=this.foe(t,x,99,z);u.x=x;u.z=z;u.y=s.y+.1;u.h=Math.atan2(p.z-z,p.x-x);u.cool=2.4;u.seen=this.time+4;u.vx=Math.cos(u.h)*7;u.vz=Math.sin(u.h)*7;this.pose(u,0);
    const c=Math.cos(u.h),q=Math.sin(u.h),k=Math.min(s.nx/2/Math.max(.01,Math.abs(c)),s.nz/2/Math.max(.01,Math.abs(q)));this.world.blast(x+c*k,s.y+1.4,z+q*k,3,400,2);for(let i=0;i<14;i++)this.fx.dust(x+c*k+rand(-2,2),s.y+rand(.5,4),z+q*k+rand(-2,2),2.6);this.sfx.rubble(1);this.sfx.boom(x,2,z);this.shake=Math.max(this.shake,.25);this.tell(e.say);return true;}
  // A tall building ahead loses its footing.
  do_fall(e,p){const L=this.world.list.filter(s=>!s.bridge&&!s.relay&&s.ny>9&&s.health>.6&&(d=>d>20&&d<75)(Math.hypot(s.x+s.nx/2-p.x,s.z+s.nz/2-p.z))).sort((a,b)=>b.ny-a.ny);if(!L.length)return false;const s=L[Math.random()*Math.min(3,L.length)|0],x=s.x+s.nx/2,z=s.z+s.nz/2,near=p.z<z?-1:1;this.tell(e.say);
    for(let i=0;i<4;i++)this.fields.push({t:0,T:.7+i*.35,end:()=>{const X=s.x+s.nx*(i+.5)/4,Z=z+near*s.nz*.4;this.explode(X,s.y+1.6,Z,{R:4.6,depth:.7,dmg:20},this.raider);this.world.blast(X,s.y+2,Z,4.2,600,1.4);}});return true;}
  // Weather and smoke close in for a while.
  do_veil(e){if(this.veil||this.mood)return false;this.tell(e.say);this.mood={haze:0,ex:1,sat:1,tint:[1,1,1]};this.veil={t:0,T:e.T||22,haze:e.haze,tint:e.tint};return true;}
  // A burning bomber passes low and ploughs into the ground ahead of you.
  do_air(e,p){const[x,z,h]=this.ahead(rand(48,66),rand(-16,16));if(this.map.span&&x>92&&x<166)return false;const a=h+pick([-1,1])*rand(.9,1.5),g=plane(false),D=150;this.scene.add(g);this.falls.push({g,x:x-Math.cos(a)*D,z:z-Math.sin(a)*D,y:this.ter.at(x,z)+46,a,D,T:D/44,t:0,y1:this.ter.at(x,z),y0:this.ter.at(x,z)+46});this.sfx.dive?.(x,z,3.2);this.tell(e.say);return true;}
  fallStep(q,dt){q.t+=dt;const k=Math.min(1,q.t/q.T),v=44;q.x+=Math.cos(q.a)*v*dt;q.z+=Math.sin(q.a)*v*dt;q.y=q.y0+(q.y1-q.y0)*k*k;q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(Math.sin(q.t*2.2)*.5,-q.a,-.1-k*.38);for(let i=0;i<2;i++)this.fx.flame(q.x+rand(-1,1),q.y+rand(-.5,.8),q.z+rand(-1,1),2);this.fx.smoke(q.x,q.y,q.z,3,5,.08,.5,2);
    if(k<1)return true;this.scene.remove(q.g);this.explode(q.x,q.y1+.5,q.z,{R:6,depth:2.2,dmg:45},this.raider);for(let i=1;i<5;i++)this.fields.push({t:0,T:i*.13,end:()=>{const X=q.x+Math.cos(q.a)*i*4.4,Z=q.z+Math.sin(q.a)*i*4.4;this.explode(X,this.ter.at(X,Z)+.4,Z,{R:3.2,depth:.9,dmg:22},this.raider);this.fires.push({x:X,z:Z,l:rand(14,26),o:null});}});return false;}
  // Friends turn up.
  do_join(e,p){if(this.allies.filter(a=>!a.scout).length>=(this.low?2:3))return false;for(let i=0;i<(e.n||1);i++)this.ally(p.x-Math.cos(p.h)*26-i*7,clamp(p.z-Math.sin(p.h)*26+(i?9:-6),this.zone[0]+5,this.zone[1]-5));this.sfx.reinforce();this.ui.toast(e.say);return true;}
  do_men(e,p){this.squad(false,p.x-Math.cos(p.h)*18,p.z-Math.sin(p.h)*18,5);this.tell(e.say);return true;}
  // Transport planes pass over and leave crates behind them.
  do_drop(e,p){const[x,z,h]=this.ahead(34);this.tell(e.say);const a=h+PI/2,n=this.low?2:3;for(let i=0;i<n;i++){const g=plane(true);this.scene.add(g);const q={g,t:0};this.fields.push({t:0,T:7.5,step:f=>{const s=-190+f.t*50,X=x+Math.cos(a)*s+Math.cos(h)*(i-1)*24,Z=z+Math.sin(a)*s+Math.sin(h)*(i-1)*24;g.position.set(X,this.ter.at(x,z)+52,Z);g.rotation.set(0,-a,0);},end:()=>this.scene.remove(g)});this.fields.push({t:0,T:3.7+i*.2,end:()=>{if(this.state!=='play')return;const X=clamp(x+Math.cos(h)*(i-1)*13,-140,236),Z=clamp(z+Math.sin(h)*(i-1)*13+rand(-6,6),this.zone[0]+4,this.zone[1]-4),c=crate();c.position.set(X,this.ter.at(X,Z)+46,Z);this.scene.add(c);this.crates.push({g:c,x:X,z:Z,y:c.position.y});}});}this.sfx.jet?.(x-Math.cos(a)*120,z-Math.sin(a)*120,x+Math.cos(a)*120,z+Math.sin(a)*120,5);return true;}
  // A belt of mines across the way ahead. They show as dark, turned earth, and a shell sets them off.
  do_mines(e,p){const[x,z,h]=this.ahead(38);if(this.map.span&&x>88&&x<170)return false;const c=Math.cos(h),s=Math.sin(h);let n=0;for(let i=0;i<9;i++){const a=(i-4)*4.6+rand(-1.2,1.2),k=rand(-5,5),X=x+c*k-s*a,Z=z+s*k+c*a;if(Math.abs(Z)>101||this.world.hit(X,this.ter.at(X,Z)+.6,Z)||this.units.some(u=>Math.hypot(u.x-X,u.z-Z)<7))continue;const y=this.ter.at(X,Z);this.ter.scorch(X,Z,1.5,.9);this.mined.push({x:X,y,z:Z,wait:.4});n++;}if(!n)return false;
    if(e.say.includes('blowing'))this.fields.push({t:0,T:.9,end:()=>{this.explode(x,this.ter.at(x,z),z,{R:6.5,depth:2.4,dmg:30},this.raider);this.shake=.6;}});this.tell(e.say);return true;}
  // ---- the train ----
  paradeMore(g){super.paradeMore?.(g);g.add(crate());if(EVENTS[this.map.id]?.some(e=>e[0]==='train')){const t=train();t.cars.slice(0,2).forEach((c,i)=>{c.position.set(this.player.x+14,this.player.y+1,this.player.z+i*4);c.traverse(o=>{if(i&&o.isMesh)o.material=o.userData.dark;});});g.add(t);}}
  do_train(e,p){if(this.rail)return false;const g=this.trainMesh();this.scene.add(g);const d=p.x>60?-1:1;this.rail={g,z:e.z,d,x:d>0?-205:300,v:13,cars:g.cars,hp:g.cars.map((_,i)=>i?70:130),t:0};this.sfx.alarm?.();this.tell(e.say);return true;}
  // The locomotive and wagons are put together from the shapes the battle already has loaded.
  trainMesh(){return train();}
  railStep(dt){const R=this.rail;R.t+=dt;if(R.hp[0]<=0)R.v=Math.max(0,R.v-dt*5);R.x+=R.v*R.d*dt;const at=x=>(this.ter.at(x-4,R.z)+this.ter.at(x+4,R.z))/2+.25;
    R.cars.forEach((c,i)=>{const x=R.x-R.d*i*11.6;c.X=x;c.position.set(x,damp(c.position.y,at(x),R.t<.2?1e3:6,dt),R.z);c.rotation.set(0,R.d>0?0:PI,0);c.visible=x>-208&&x<305;if(R.hp[i]<=0&&c.visible&&Math.random()<dt*9)this.fx.flame(x+rand(-3,3),c.position.y+2,R.z,1.8);});if(R.hp[0]>0&&Math.random()<dt*14)this.fx.smoke(R.x+R.d*3,R.cars[0].position.y+4.6,R.z,2.2,4,.05,.35,2);
    for(const s of[...this.shots]){if(s.o?.foe)continue;for(let i=0;i<R.cars.length;i++){const c=R.cars[i];if(R.hp[i]>0&&Math.abs(s.x-c.X)<5.6&&Math.abs(s.z-R.z)<1.9&&s.y>c.position.y-.4&&s.y<c.position.y+4){R.hp[i]-=(s.w.dmg||20);this.explode(s.x,s.y,s.z,s.w,s.o);this.shots=this.shots.filter(q=>q!==s);this.scene.remove(s.m);if(R.hp[i]<=0){this.explode(c.X,c.position.y+2,R.z,{R:i?7:4,depth:1.4,dmg:60},this.player);this.earn(45);this.say({x:c.X,y:c.position.y,z:R.z},6,i?'Ammunition wagon':'Locomotive','#ffcf9f',1.3);c.traverse(o=>{if(o.isMesh)o.material=o.userData.dark;});}break;}}}
    if(R.d>0?R.x-R.cars.length*11.6>310:R.x+R.cars.length*11.6<-210){this.scene.remove(R.g);this.rail=null;}}
}
import * as THREE from 'three';
import {box,cylX,cylY,cylZ,strip} from './vehicles.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
let TR=null;
function train(){if(!TR){const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.7,metalness:.3}),dark=new THREE.MeshStandardMaterial({color:0x14110f,roughness:1}),W=(n,x0,d)=>Array.from({length:n},(_,i)=>[-1,1].map(e=>cylZ(.52,.16,x0+i*d,.55,e*.78,14))).flat(),J=l=>mergeGeometries(l.map(strip));
    TR={dark,loco:[[mat(0x23262a),J([...W(5,-3.4,1.5),cylX(.98,.98,6.2,-2.2,2.3,0,18),cylY(.26,.34,1.1,3.2,3.1,0,12),cylY(.42,.42,.6,.8,3.1,0,12),box(3,.5,2.4,3.4,1,0),box(10,.3,2.3,0,1,0)])],[mat(0x4a5144),J([box(2.6,2.6,2.7,-3.6,2.4,0),box(3,.14,3,-3.6,3.75,0),box(9.6,.9,.12,.2,1.3,1.25),box(9.6,.9,.12,.2,1.3,-1.25)])]],car:[[mat(0x23262a),J([...W(2,-3.6,1.3),...W(2,2.4,1.3),box(10.4,.3,2.4,0,1.05,0)])],[mat(0x5a4a38),J([box(9.6,2.1,2.5,0,2.2,0),box(9.9,.16,2.8,0,3.3,0),box(1.8,1.9,2.62,0,2.15,0)])]]};}
  const g=new THREE.Group();g.userData.fx=true;g.cars=[];for(let i=0;i<6;i++){const c=new THREE.Group();for(const[m,q]of i?TR.car:TR.loco){const o=new THREE.Mesh(q,m);o.castShadow=o.receiveShadow=true;o.userData.dark=TR.dark;c.add(o);}g.add(c);g.cars.push(c);}return g;}
