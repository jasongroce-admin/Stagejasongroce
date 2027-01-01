// Before the battle: a flight over the field that shows the way in, what waits there and what has to be done.
// Also the running extras that belong to the whole battle: battle smoke, streaks and the bonus task.
import * as THREE from 'three';
import {clamp,damp,pick,rand,save} from './core.js';
import {Bomber} from './bomber.js';
import {Haze} from './haze.js';
import {pull} from './nations.js';
// What the briefing officer says. goal: the task. stops: one line for each checkpoint. watch: the thing to look out for.
const PLAN={
  arras:{goal:'The supply columns of Rommel’s division use this road. Wreck twelve vehicles before the dive bombers arrive at six.',stops:['From here you can see the road both ways. They come in groups, from either end.'],watch:'Small guns cannot hurt you. The 88 near Mercatel can. Your gun has no explosive shell, so aim well.'},
  villers:{goal:'Four Tigers are in and around this town. Hunt them down one at a time.',stops:['The town square. Side streets lead off in every direction.'],watch:'Your gun can go through a Tiger from any side. Your armor cannot stop anything. Shoot first, then move.'},
  arracourt:{goal:'Get to this ridge before the Panthers do. Then hold it.',stops:['The top of the ridge. They will climb toward you from the valley.'],watch:'The fog hides you both, and it is lifting. Panthers are weak in the side, and nothing here is as fast as you.'},
  sanmanuel:{goal:'Get to the foxhole line at the edge of town, then stop the tanks there before three get through.',stops:['The line. Turn your front to the town and hold.'],watch:'You see little in the dark. Star shells light the field for a few seconds at a time. Muzzle flashes give them away.'},
  raseiniai:{goal:'Slip out of the forest, cross the farms and block this road. Every supply truck comes this way, and only three may slip by.',stops:['Make your stand here. The trucks come down the road from the far end.'],watch:'Two anti-tank guns cover the road further up. Your front plate is your friend.'},
  stalingrad:{goal:'This is the Tractor Factory. Fight your way back to it, then keep it standing until the clock runs out.',stops:['Fight from the gate. You can see down the street from here and fall back behind the halls.'],watch:'Half-tracks come first, then tanks, then dive bombers. Their shells wear the factory down.'},
  alamein:{goal:'Break the gun line along the Rahman Track and take Tel el Aqqaqir behind it.',stops:['Form up here with the sun at your back.','The first gun pits. Take them from the side.','The Track itself. Guns on both flanks look straight along it.','The low rise beyond. Take it and the line is open.'],watch:'The 88 can kill you from the far side of the map. Use the folds in the sand.'},
  kasserine:{goal:'This radio post keeps the whole pass talking. Get to it, then keep it on the air.',stops:['Stay close to the post. They will aim for it, not for you.'],watch:'They come up the middle and round both slopes at once.'},
  prokhorovka:{goal:'Drive through the wheat, over the ditch and past the farm, and take Hill 252.2.',stops:['Tall wheat hides you as well as it hides them.','The anti-tank ditch. Cross it at speed.','Use the barns for cover, or go round.','From the top you can see everything, and so can they.'],watch:'Tigers stand off at long range. Close in fast and shoot their sides.'},
  hill112:{goal:'Three rocket batteries sit on the slopes behind the crest. Silence all three.',stops:['Form up here, below the wheat.','A gun watches the open side.','Do not stop on the skyline.','The far slope, with the last battery.'],watch:'You can hear rockets coming. Drive clear of the red rings.'},
  peleliu:{goal:'Cross the island from the beach to the airfield, then stop the tanks there before four get through.',stops:['The edge of the airfield. Turn your front to the runway and hold.'],watch:'Their armor is thin. High explosive and the machine gun both work.'},
  nijmegen:{goal:'Get across this bridge before the charges go off, then clear the road to Arnhem.',stops:['Hunner Park, dug in on the near side.','The south end of the bridge. No cover once you are on it.','The far bank, with guns on both sides.','The road north. Reach it and the paratroopers have a chance.'],watch:'The clock is running from the moment you move.'},
  troisponts:{goal:'Get down the valley and bring this bridge down before the column crosses it. Break the piers and the deck falls.',stops:['The village street gives you cover.','The engineer post. A clear shot at the first pier.','Close enough to finish it. Do not drive onto the deck.'],watch:'King Tigers lead this column. Shoot the bridge, not them.'},
  bastogne:{goal:'One road runs from here to the men in Bastogne. Reach them before dark.',stops:['Go straight in behind the artillery.','Guns wait between the houses.','Expect an ambush on both sides.','Paratroopers hold the ground beyond it.'],watch:'You do not have to beat everyone. You have to get through.'},
  cologne:{goal:'Fight through the ruins to the cathedral, and on to the Rhine.',stops:['Watch the side streets.','Climb the heaps or smash a way round.','The Panther knows you are coming.','The river. Reach it and the city is taken.'],watch:'Walls do not stop you. Drive through a building to come out where they are not looking.'},
  remagen:{goal:'Take this bridge in one piece, then keep it standing until help crosses.',stops:['Clear the street down to the river.','The west towers. They may try to blow it as you arrive.','The far bank. Hold here with your back to the bridge.'],watch:'Once the bridge is yours, dive bombers will go for it. Shoot them down.'},
  zossen:{goal:'Somewhere in here is a tank of 188 tonnes. Break its escort, then stop it.',stops:['The forest road, with mines on tracks.','The bunkers. Good walls to hide behind.','The rail yard, where it comes out to meet you.'],watch:'Aim high. Knock out its cannon and its radio mast before you go for the hull.'}};
Object.assign(PLAN,pull('plan',PLAN));
const BONUS=[{t:'Destroy 3 motorcycles',n:3,f:u=>u.type==='moto'},{t:'Stop a truck that is running away',n:1,f:u=>!!u.load},{t:'Hit 3 enemies from the side or rear',n:3,side:1},{t:'Bring down 3 buildings',n:3,fall:1},{t:'Destroy 2 anti-tank guns',n:2,f:u=>u.type==='turret'},{t:'Destroy 3 enemies in one air raid',n:3,raid:1}];
export const RANKS=['Recruit','Private','Corporal','Sergeant','Staff Sergeant','Lieutenant','Captain','Major','Colonel','General'];
// Experience needed for each rank grows as you go.
export const rankOf=xp=>{let r=0;while(r<RANKS.length-1&&xp>=need(r+1))r++;return{r,name:RANKS[r],k:r===RANKS.length-1?1:(xp-need(r))/(need(r+1)-need(r)),next:RANKS[r+1]};},need=r=>150*r*(r+1);
export class Command extends Bomber{
  load(m){super.load(m);this.tour=null;this.haze??=new Haze();this.haze.size(-210,310,160);}
  begin(m,endless){this.streak=0;this.streakT=0;super.begin(m,endless);const none=m.them.none||[],can=b=>b.f?b.t.includes('motor')?this.kinds('moto'):b.t.includes('truck')?this.kinds('truck')&&!['block','bridge'].includes(m.goal):(m.turrets||[]).length>1:true;this.bonus={...pick(BONUS.filter(can)),got:0};}
  // ---- the flight ----
  brief(){const m=this.map,P=PLAN[m.id],p=this.player,S=[];if(!P||this.endless)return false;const G=this.bridge&&['bridge','through','hold'].includes(m.goal)&&m.span?{x:this.bridge.x+this.bridge.nx/2,z:0}:this.relay?{x:this.relay.x+this.relay.nx/2,z:this.relay.z+this.relay.nz/2}:m.goal==='launchers'?{x:m.launchers[1][0],z:m.launchers[1][1]}:this.cps.at(-1)||p;
    S.push({kind:'far',x:p.x>0?110:60,z:0,h:`${m.name}, ${m.date}`,t:m.brief,T:7.5});S.push({x:G.x,z:G.z,h:'Your objective',t:P.goal,T:6.5,mark:1});
    const L=m.lead?.length||0;this.cps.forEach((c,i)=>S.push({x:c.x,z:c.z,h:c.name,t:i<L?m.lead[i][3]:P.stops[i-L]||'',T:4.6,cp:i}));
    S.push({kind:'map',x:(p.x+Math.max(...this.cps.map(c=>c.x),G.x))/2,z:0,h:'The plan',t:P.watch+' Bonus task: '+this.bonus.t.toLowerCase()+'.',T:14});
    this.tour={S,i:0,t:0,e:null};this.goalAt=G;this.state='brief';this.ui.briefing(this.tour);return true;}
  next(d=1){const T=this.tour;if(!T||this.state!=='brief')return;if(T.i+d>=T.S.length)return this.deploy();T.i=clamp(T.i+d,0,T.S.length-1);T.t=0;this.ui.briefing(T);}
  deploy(){if(this.state!=='brief')return;this.state='play';this.tour=null;this.ctl.dist=null;this.ui.deployed();}
  frame(real){if(this.state==='brief'){const T=this.tour,s=T.S[T.i];if((T.t+=real)>s.T&&T.i<T.S.length-1)this.next();}super.frame(real);if(this.state==='brief'&&this.arrow)this.arrow.visible=false;}
  camera(cam,real,asp){if(this.state!=='brief')return super.camera(cam,real,asp);const T=this.tour,s=T.S[T.i],p=this.player,k=T.t;let e,l,u=[0,1,0];p.v.g.visible=true;if(p.v.crew)p.v.crew.visible=true;const tall=asp<1,far=tall?1.5:1;
    if(s.kind==='map'){const X=p.x>0?135:205,Z=100,H=Math.max(tall?X:Z,(tall?Z:X)/asp)/Math.tan(.436)*(tall?1.42:1.16);e=[s.x+(tall?-H*.13:0),this.ter.at(s.x,0)+H,tall?0:H*.16];l=[s.x+(tall?-H*.13:0),this.ter.at(s.x,0),0];l[tall?0:2]+=tall?-H*.05:H*.1;u=tall?[1,0,0]:[0,0,-1];}
    else if(s.kind==='far'){const a=-2.5+k*.05;e=[s.x+Math.cos(a)*165*far,82*far,s.z-Math.sin(a)*140*far];l=[s.x+10,0,s.z];}
    else{const a=-2.35+k*.07,R=(s.mark?42:36)*far;e=[s.x+Math.cos(a)*R,0,s.z-Math.sin(a)*R];l=[s.x,this.ter.at(s.x,s.z)+2,s.z];e[1]=Math.max(this.ter.at(e[0],e[2])+9,l[1]+R*.52);}
    const g=T.e?1-Math.exp(-real*(s.kind==='map'?2.2:1.7)):1;T.e=T.e?T.e.map((v,i)=>v+(e[i]-v)*g):e;T.l=T.l?T.l.map((v,i)=>v+(l[i]-v)*g):l;T.u=T.u?T.u.map((v,i)=>v+(u[i]-v)*g):u;
    if(cam.fov!==50||cam.lf!==-1){cam.fov=50;cam.near=.5;cam.asp=0;cam.lf=-1;cam.setViewOffset(asp*1000,1000,0,(tall?.12:.1)*1000,asp*1000,1000);}
    const fl=this.ter.at(T.e[0],T.e[2])+5;cam.up.set(...T.u).normalize();cam.position.set(T.e[0],Math.max(T.e[1],fl),T.e[2]);cam.lookAt(...T.l);cam.far=1500;this.cam.x=T.l[0];this.cam.y=T.l[1];this.cam.z=T.l[2];this.cam.d=30;this.cam.up=s.kind==='map'?200:60;}
  // ---- battle smoke ----
  explode(x,y,z,w,...a){super.explode(x,y,z,w,...a);this.haze?.add(x,z,clamp((w.R||2)*.013,.01,.16),10+(w.R||2)*1.6);}
  fire(){const n=this.shotsFired;super.fire();if(this.shotsFired>n){const p=this.player;this.haze.add(p.x+p.ax*7,p.z+p.az*7,.022,11);}}
  think(u,dt){super.think(u,dt);if(!u.dead&&u.foe&&!u.air)u.err=Math.max(u.err,.4+this.haze.at(u.x,u.z)*1.1);}
  step(dt){super.step(dt);if(this.state==='play'){this.haze.step(this,dt);if(this.streakT>0&&(this.streakT-=dt)<=0)this.streak=0;}}
  // ---- streaks, bonus task ----
  tally(n){const b=this.bonus;if(!b||b.done||this.endless||this.state!=='play')return;b.got+=n;if(b.got>=b.n){b.done=true;this.earn(60);this.ui.toast('Bonus task done: '+b.t+'. +'+Math.round(60*this.lv.pay)+' salvage.');this.sfx.pickup();}}
  earn(n){super.earn(n*(1+Math.min(4,Math.max(0,(this.streak||0)-1))*.25));}
  kill(u,o){const was=u.dead;if(u.foe&&!was&&this.state==='play'&&(o===this.player||o===undefined||o===null)){this.streak=this.streakT>0?this.streak+1:1;this.streakT=9;const n=this.streak;if(n>1){this.say(this.player,8,n===2?'Double':n===3?'Triple':n+' in a row','#ffd34a',1.1+Math.min(.6,n*.08));this.sfx.streak?.(n);}
      if(this.bonus?.f?.(u))this.tally(1);if(this.bonus?.raid){if(this.bs?.row||this.raidEnd>this.time){this.bonus.got=(this.bonus.rt===this.raidN?this.bonus.got:0);this.bonus.rt=this.raidN;this.tally(1);}}
      this.charge=Math.min(1,this.charge+.05);if(u.type==='boss')this.stop=.12;}super.kill(u,o);}
  release(){const b=this.bs,r=b?.row;super.release();if(b&&!r&&b.row){this.raidN=(this.raidN||0)+1;this.raidEnd=this.time+14;}}
}
