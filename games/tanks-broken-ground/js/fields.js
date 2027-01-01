// Rules that only some battles need: a slow tank that shrugs off small guns or a fast one with no armor, a convoy crossing
// the field, Tigers to hunt through a town, a hill to win in a race and hold, fog that lifts, and star shells at night.
import {clamp,rand,pick,save,lerp,smooth} from './core.js';
import {Support} from './support.js';
import {wrap} from './chase.js';
const PI=Math.PI,hyp=Math.hypot;
const clock=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
const COUNT=['None','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'];
export class Fields extends Support{
  reset(){super.reset();this.murk=0;this.seeTo=0;this.star=null;this.bag=0;this.dens=null;this.stalkT=0;this.wrecked=0;this.colT=0;this.colN=0;this.race=null;this.rushI=0;this.rushT=0;this.offT=0;}
  begin(m,...a){super.begin(m,...a);const p=this.player,k=m.me.pace||1;p.speed*=k;p.base=(p.base||p.speed/k)*k;
    this.murk=m.murk&&!this.endless?m.murk.from:0;this.lifting=false;this.starT=m.flare?rand(3,5):1e9;this.starN=0;this.eyes();
    if(this.endless)return;
    if(m.goal==='hunt'){this.dens=m.dens.slice();this.stalk(0);}
    if(m.race)this.race='on';}
  ally(x,z,car){const u=super.ally(x,z,car);if(!car&&this.map.me.pace)u.base*=this.map.me.pace;return u;}
  // ---- how thick the skin is ----
  // tough below 1: shells from guns too small for this armor bounce. Above 1: everything hurts more.
  hurt(u,d,o,crush,...r){const k=this.map?.me?.tough;if(k&&!crush&&o?.foe&&(u===this.player||u.ally&&!u.light&&!u.scout)){if(k>1)d*=k;else if((o.dm??1)<.8){d*=k;if(u===this.player&&d>.4&&this.time>(this.pingT||0)){this.pingT=this.time+1.2;this.say(u,u.ht+3.2,'Bounced off','#cfe0ea',1.05);this.sfx.rico?.(u.x,u.z);}}}
    // The targets that decide a battle are yours to stop. Your friends only wear them down.
    if(u.foe&&o&&o!==this.player&&!crush){if(u.prey)d*=.3;else if(u.col||u.run&&this.map.flare)d*=.45;}
    super.hurt(u,d,o,crush,...r);}
  // ---- what anyone can see ----
  eyes(){const m=this.map;if(m.flare)this.seeTo=58+147*(this.glow||0);else this.seeTo=this.murk>.0005?Math.min(205,1.4/((m.sky.haze+this.murk)*.8)):0;}
  think(u,dt){if(u.col)return this.haul(u,dt);super.think(u,dt);if(!u.dead&&!u.air&&(this.murk>.002||this.map.flare))u.err=Math.max(u.err,this.map.flare?1.25-.45*(this.glow||0):.8+this.murk*55);}
  // ---- the convoy ----
  truckIn(){const C=this.map.column,back=(this.colN/4|0)%2===1,P=back?[...C.path].reverse():C.path,k=C.cars[this.colN%C.cars.length],u=this.foe('truck',P[0][0],99,P[0][1],k);u.x=P[0][0];u.z=P[0][1];u.y=this.ter.at(u.x,u.z);u.h=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]);u.col=P;u.ci=1;u.flee=true;u.speed*=.82;if(k==='blitz-ammo')u.load='ammo';else if(k==='blitz-troops')u.load='troops';u.seen=this.time+5;this.pose(u,0);this.colN++;}
  haul(u,dt){const q=u.col[u.ci],d=hyp(q[0]-u.x,q[1]-u.z);if(d<7&&++u.ci>=u.col.length||Math.abs(u.z)>this.zone[1]+3&&u.ci>1){u.dead=true;this.units=this.units.filter(x=>x!==u);u.v.dispose();return;}
    const t=u.col[u.ci],head=this.steer(u,Math.atan2(t[1]-u.z,t[0]-u.x),dt);let want=1;for(const o of this.units)if(o!==u&&o.foe&&!o.air){const a=o.x-u.x,b=o.z-u.z;if(hyp(a,b)<u.hl+o.hl+2&&Math.cos(wrap(Math.atan2(b,a)-u.h))>.6){want=.3;break;}}
    this.drive(u,want*(Math.abs(wrap(head-u.h))>1.2?.3:1),dt,head);if(!u.dead)this.pose(u,dt);}
  kill(u,o){const was=u.dead,col=u.col,prey=u.prey;super.kill(u,o);if(was||this.state!=='play')return;
    if(col){const n=this.map.column.need,k=++this.wrecked;if(k<n&&(k===n-1||k===n>>1))this.ui.toast(k===n-1?'One more truck.':`${COUNT[k]} trucks burning. ${COUNT[n-k]} to go.`);}
    if(this.map.goal==='tally'&&!this.endless&&u.foe&&/^(tank|heavy)$/.test(u.type)){const n=this.map.tally.need,k=++this.bag;if(k<n&&(k===n-1||k===n>>1))this.ui.toast(k===n-1?'One more.':`${COUNT[k]||k} knocked out. ${COUNT[n-k]||n-k} to go.`);}
    if(prey){const n=this.map.prey;this.bag++;if(this.bag<n){this.stalkT=rand(4,7);this.sfx.radio();this.ui.toast(n-this.bag===1?`${this.quarry} down. One left.`:`${this.quarry} down. ${COUNT[n-this.bag]} left.`);}}}
  // ---- the hunt ----
  // The next Tiger starts where you cannot see it. It waits for you, but not for ever.
  stalk(i){const p=this.player,L=this.dens;let b=i??0,bs=-1e9;if(i===undefined)L.forEach(([x,z],j)=>{const d=hyp(x-p.x,z-p.z),s=(d<55?-200:0)-Math.abs(d-90)+(this.sees(p,x,z)?-60:0);if(s>bs){bs=s;b=j;}});
    const[x,z]=L.splice(b,1)[0],u=this.foe('heavy',x,99,z,this.map.huntKind||'tiger');u.goal=u.prey=true;u.wait=46;u.h=Math.atan2(p.z-u.z,p.x-u.x);u.born=this.t;this.pose(u,0);if(i===undefined){const w=this.way2(u);this.ui.toast(`${this.quarry} engine ${w}.`);}return u;}
  way2(u){const p=this.player,a=wrap(Math.atan2(u.z-p.z,u.x-p.x)-p.h);return Math.abs(a)<.7?'ahead':Math.abs(a)>2.4?'behind you':a>0?'on your right':'on your left';}
  // ---- keeping score ----
  get quarry(){return this.map.huntName||'Tiger';}
  get ridge(){const m=this.map;return m.goal==='hold'&&!m.guard&&!this.endless;}
  progress(dt){const m=this.map,p=this.player;if(this.endless)return super.progress(dt);
    if(m.goal==='column'){if(this.cpI>=m.lead.length&&(this.colT-=dt)<=0){this.colT=rand(...m.column.gap);if(this.units.filter(u=>u.col).length<(this.low?3:4))this.truckIn();}
      if(this.wrecked>=m.column.need)return this.finish(true);if(this.t>m.time)return this.finish(false,m.late);}
    if(m.goal==='tally'){const T=m.tally;if(this.bag>=T.need)return this.finish(true);if(this.cpI>=m.lead.length&&(this.colT-=dt)<=0){this.colT=rand(...T.gap);if(this.fighting.filter(u=>u.speed).length<this.cap())for(let i=0;i<(T.n||1);i++)this.arrive(T.type||'tank',pick(T.from||['ahead']));}}
    if(m.goal==='hunt'){const q=this.units.find(u=>u.prey);if(this.bag>=m.prey)return this.finish(true);if(!q){if((this.stalkT-=dt)<=0)this.stalk();}else if(q.wait&&this.t-q.born>(this.bag?38:75)){q.wait=0;this.ui.toast(`The ${this.quarry} is moving, ${this.way2(q)}.`);}}
    if(this.race==='on'){const c=this.cps.at(-1);if(this.routeDone()){this.race='won';this.earn(80);this.say(c,10,'First to the ridge','#9dffc0',1.5);}else if(this.t>m.race){this.race='lost';this.sfx.radio();this.ui.toast('Panthers have reached the ridge. Take it from them.');for(const s of[-9,9]){const u=this.foe('heavy',c.x+6,99,c.z+s);u.cool=rand(2,4);}}}
    if(this.ridge&&this.heldAt!==undefined){const c=this.cps.at(-1),off=hyp(p.x-c.x,p.z-c.z)>(m.near||46);this.waveT=99;this.due=0;
      if(off){this.heldAt+=dt;if((this.offT+=dt)>1.5&&!this.offSaid){this.offSaid=true;this.ui.toast(`You are off the ${m.spot||'ridge'}. The clock has stopped.`);}}else{this.offT=0;this.offSaid=false;}
      if(!this.halfway&&this.t-this.heldAt>m.time*.5){this.halfway=true;this.sfx.reinforce();this.ui.toast(m.relief||'A Sherman of C Company has reached the ridge.');this.ally(p.x-14,p.z+5);}
      if(this.rushI<m.rush.length&&(this.rushT-=dt)<=0){if(this.fighting.filter(u=>u.speed).length>=this.cap()-1)this.rushT=4;else{const w=m.rush[this.rushI++];for(const[t,n]of w)for(let i=0;i<n;i++)this.arrive(t,rand(-.55,.55));this.rushT=m.pace*rand(.85,1.15);this.sfx.radio();this.ui.toast(pick(m.rushSay||['Engines down in the valley.','More of them, climbing the slope.','Here they come again, up from Bezange.']));}}}
    super.progress(dt);}
  mine(){const m=this.map;if(m.goal==='column')return[`Trucks wrecked: ${this.wrecked} of ${m.column.need}, ${clock(m.time-this.t)} left`,this.wrecked/m.column.need];
    if(m.goal==='tally')return[`${m.tally.say}: ${this.bag} of ${m.tally.need}`,this.bag/m.tally.need];
    if(m.goal==='hunt'){const q=this.units.find(u=>u.prey),p=this.player;return[q?`${this.quarry} ${this.bag+1} of ${m.prey}: ${Math.round(hyp(q.x-p.x,q.z-p.z))} m, ${this.way2(q)}`:`${this.quarry}s destroyed: ${this.bag} of ${m.prey}`,this.bag/m.prey];}
    if(this.ridge){if(this.heldAt!==undefined)return[this.offT>1?`Get back to the ${m.spot||'ridge'}`:`Hold the ${m.spot||'ridge'} ${clock(m.time-this.t+this.heldAt)}`,clamp((this.t-this.heldAt)/m.time)];return[this.race==='on'?`Panthers reach the ridge in ${clock(m.race-this.t)}`:m.take,this.cpI/Math.max(1,this.cps.length)];}return null;}
  objective(){const o=super.objective();if(this.endless||this.state==='menu'||!this.player)return o;const q=this.mine();return q?this.cp?[o[0],o[1],q[0]]:q:o;}
  // ---- fog and star shells ----
  step(dt){super.step(dt);const m=this.map,p=this.player;if(this.state==='menu'||!p)return;
    if(m.murk&&!this.endless){const k=smooth(m.murk.hold,m.murk.hold+m.murk.T,this.t);this.murk=m.murk.from*(1-k);if(k>.02&&!this.lifting){this.lifting=true;this.sfx.radio();this.ui.toast('The fog is lifting. You can see further, and so can they.');}}
    if(m.flare)this.night(dt);this.eyes();}
  night(dt){const S=this.star,p=this.player,s=this.map.sky,M=this.endless?this.mood:null;
    if(this.map.bolts){if(S){S.t+=dt;const k=S.t;this.glow=k<.09?1:k<.17?.25:k<.3?1.15:Math.max(0,1-(k-.3)/.9);if(!S.boom&&k>S.late){S.boom=1;this.sfx.thud?.(S.x,S.z);}if(k>S.T){this.star=null;this.glow=0;this.starT=rand(...this.map.flare);}}
      else if((this.starT-=dt)<=0){this.star={x:p.x+rand(-80,80),z:p.z+rand(-60,60),y:200,t:0,T:2.4,late:rand(.5,1.9)};if(!this.starN++&&this.state==='play')this.ui.toast('Lightning! You can see them while it lasts, and they can see you.');}}
    else if(S){S.t+=dt;S.y-=dt*2.6;S.x+=dt*(this.wind||0)*.4;const up=clamp(S.t/.5),dn=clamp((S.T-S.t)/2.2);this.glow=up*dn*(.9+.1*Math.sin(S.t*23)*Math.sin(S.t*7.3));
      if(!this.low||(S.n=(S.n||0)+1)%2)this.fx.add({x:S.x,y:S.y,z:S.z,vx:0,vy:0,vz:0,life:.1,s0:1.5*this.glow+.3,s1:1.1,c:[9,8.4,6.8],a:1,heat:1.5,drag:0});if(Math.random()<dt*9)this.fx.add({x:S.x,y:S.y+.6,z:S.z,vx:0,vy:1.2,vz:0,life:2.4,s0:.4,s1:1.6,c:[.5,.5,.48],a:.28,drag:.6,w:.5});
      if(S.t>S.T){this.star=null;this.glow=0;this.starT=rand(...this.map.flare);}}
    else if((this.starT-=dt)<=0&&this.state==='play'){const a=p.h+rand(-.5,.5),d=rand(44,70),x=clamp(p.x+Math.cos(a)*d,-130,235),z=clamp(p.z+Math.sin(a)*d,this.zone[0],this.zone[1]);this.star={x,z,y:this.ter.at(x,z)+44,t:0,T:13};this.sfx.thud?.(x,z);if(!this.starN++)this.ui.toast('Star shell! Pick your targets while the light lasts.');}
    const g=this.glow||0;this.sky.sun.intensity=s.power*(M?.sun??1)+g*2.1;this.scene.environmentIntensity=s.amb*(M?.amb??1)*(1+g*1.1);}
}
