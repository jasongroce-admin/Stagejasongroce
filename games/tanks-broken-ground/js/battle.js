// Version 3 on top of the chase game: friendly tanks that follow you and fight, a trail of checkpoints
// to each goal, and air raids from both sides. Everything here works in the side view as well.
import {sidePlane} from './garage.js';
import {build,ROSTER} from './fleet.js';
import * as THREE from 'three';
import {clamp,damp,rand,pick,save} from './core.js';
import {Chase,wrap} from './chase.js';
import {E} from './game.js';
import * as V from './vehicles.js';
import {G} from './weapons.js';
import {GFX} from './gfx.js';
import {SWAY,softU,swaying} from './sway.js';
import {Whips} from './whips.js';
const PI=Math.PI;
// Checkpoints on the road to each goal: x, z (behind-tank view), name. On maps without a set goal the last one finishes the mission.
// They come from the `route` list of each battle in maps.js.

const CALL=['Bravo','Charlie','Delta','Echo','Foxtrot','Golf'];
const GREEN='#7dffb0',TEAL='#6fe3ff';
const glass=new THREE.MeshStandardMaterial({color:0x0e1a20,roughness:.08,metalness:.4}),dark=new THREE.MeshStandardMaterial({color:0x22221f,roughness:.5,metalness:.7});
const hot=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff8a3a).multiplyScalar(3)});
// A twin-engine bomber, built along +x like the tanks.
export function plane(friend){const own=sidePlane(friend);if(own)return own;const g=new THREE.Group(),P=friend?V.paint(0x5e6a4f,0x39422f,.55,0x4a4a3a,.55):V.paint(0x4b5157,0x2a2e33,.5,0x333333,.5),add=(geo,m=P)=>{const o=new THREE.Mesh(geo,m);o.castShadow=true;g.add(o);return o;};
  add(new THREE.CylinderGeometry(.62,.5,9.4,14).rotateZ(-PI/2));add(new THREE.ConeGeometry(.62,1.9,14).rotateZ(-PI/2).translate(5.6,0,0));add(new THREE.CylinderGeometry(.5,.14,2.6,12).rotateZ(-PI/2).translate(-6,.05,0));
  add(new THREE.SphereGeometry(.55,14,10).scale(1.9,.7,.75).translate(3.2,.42,0),glass);
  const wing=s=>{const sh=new THREE.Shape([[1.5,0],[-.9,0],[-1.9,6.3*s],[-.6,6.4*s]].map(p=>new THREE.Vector2(...p)));return new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false}).rotateX(PI/2).translate(.3,.0,0);};
  add(wing(1));add(wing(-1));
  add(new THREE.BoxGeometry(1.7,.1,4.4).translate(-6.2,.2,0));add(new THREE.BoxGeometry(1.8,1.9,.14).translate(-6.3,1,0).rotateZ(0));
  for(const s of[-1,1]){add(new THREE.CylinderGeometry(.36,.42,2.9,12).rotateZ(-PI/2).translate(.7,-.3,s*2.5));add(new THREE.CylinderGeometry(.24,.24,.3,10).rotateZ(-PI/2).translate(2.2,-.3,s*2.5),dark);
    const e=add(new THREE.CircleGeometry(.26,10).rotateY(-PI/2).translate(-.78,-.3,s*2.5),hot);e.castShadow=false;}
  // markings: pale roundels on friends, a red tail band on raiders
  const mk=new THREE.MeshStandardMaterial({color:friend?0xe8eadf:0xb8261a,roughness:.6});if(friend)for(const s of[-1,1])add(new THREE.CylinderGeometry(.55,.55,.04,16).translate(-.7,.03,s*4.3),mk);else add(new THREE.BoxGeometry(.5,1.92,.17).translate(-6.4,1,0),mk);
  g.scale.setScalar(1.35);g.userData.fx=true;return g;}
// The cloth hangs on the chain of springs in js/sway.js: tied at the pole, free at the far end.
const wave=s=>{Object.assign(s.uniforms,softU);s.vertexShader=SWAY+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  if(uSoft>.5){float u=position.x/2.4,k=(flagAt(u+.08).z-flagAt(u-.08).z)/.16/2.4;objectNormal=normalize(vec3(-k,0.,1.));}`).replace('#include <begin_vertex>',`#include <begin_vertex>
  if(uSoft>.5){float u=position.x/2.4;vec3 c=flagAt(u),h=puffAt((modelMatrix*vec4(0.,0.,0.,1.)).xz)*mat3(modelMatrix);transformed.z+=c.z+h.z*u*.5;transformed.y+=c.y*.7;transformed.x-=c.z*c.z*u*.35;}`);};
// A pole and a flag that waves. Nothing bright and nothing wide, so it never hides what is behind it.
export function beacon(){const g=new THREE.Group();g.userData.fx=true;
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,7.5,8).translate(0,3.75,0),dark);pole.castShadow=true;g.add(pole);
  const fg=new THREE.PlaneGeometry(2.4,1.4,12,1).translate(1.2,6.6,0),fm=new THREE.MeshStandardMaterial({color:0xd8dccb,roughness:.8,side:THREE.DoubleSide,emissive:new THREE.Color(GREEN),emissiveIntensity:.2});
  const flag=new THREE.Mesh(fg,fm);flag.castShadow=true;if(GFX.sway){fm.onBeforeCompile=wave;fm.customProgramCacheKey=()=>'cpflag';flag.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});flag.customDepthMaterial.onBeforeCompile=wave;}g.add(flag);g.flag=flag;g.base=fg.attributes.position.array.slice();return g;}
export class Battle extends Chase{
  reset(){super.reset();this.raids=[];this.cps=[];this.cpI=0;this.allyN=0;}
  load(m){super.load(m);this.raids=[];this.cps=[];}
  begin(m,endless){super.begin(m,endless);this.mgOn=false;this.mgHint=false;this.zoomK=0;this.skyK=0;this.allyN=0;this.lastHelp=0;this.helpMsg=null;this.clearT=0;this.nudged=false;this.player.base=this.player.speed;this.raids=[];this.raidT=rand(70,90)*(save.level===0?1.4:1);this.helpT=rand(60,85);
    this.raider={foe:true,type:'raid',x:0,y:0,z:0,ht:0};
    const p=this.player;this.ally(p.x-10,this.flat?0:p.z+7);if(m.jeep&&!endless)this.scout(p.x-8,this.flat?0:p.z-7);if(m.them.none?.includes('raid'))this.raidT=1e9;
    this.route(m);this.convT=rand(26,40);this.feed=1;this.t=0;if(this.cps[0]&&!endless)this.lurk(this.cps[0],0);this.director(m);}
  paradeMore(g){super.paradeMore?.(g);g.add(plane(true),plane(false),beacon());}
  get allies(){return this.units.filter(u=>u.ally&&!u.dead);}
  // ---- friendly tanks ----
  // A jeep that scouts beside you. No armor and only a machine gun, but it is quick.
  scout(x,z){const u=this.ally(x,z,this.map.scout||'jeep');u.scout=true;u.name=ROSTER[this.map.scout]?.[0]||'Jeep';u.base=Math.min(11.5,(ROSTER[this.map.scout]?.[2]||12)*.95);u.hp=u.max=95;u.crush=d=>this.hurt(u,d*.2,null,true);return u;}
  ally(x,z,car){const i=this.allyN++,name=CALL[i%CALL.length];if(!this.flat)[x,z]=this.spot(clamp(x,-145,240),clamp(z,this.zone[0]+5,this.zone[1]-4));
    const v=build(V.paint(...this.map.me.paint,.6,this.dirt()),car||this.map.me.wing||this.map.me.kind,car?this.map.jeep||this.map.me.mark:this.map.me.mark),u=this.make('ally',x,v,{hp:save.level===2?150:180,speed:9.6,name,high:60},this.flat?0:z);
    u.ally=true;u.crush=d=>this.hurt(u,d*.2,null,true);u.slot=i;u.base=9.6;u.h=0;u.face=1;u.cool=rand(2,4);u.tt=0;u.mgT=0;this.pose(u,0);return u;}
  // Enemies go after you first, but a friendly tank close by is fair game.
  aimAt(u){const p=this.player;if(!p||p.dead)return p;if(u.tg&&!u.tg.dead&&this.time<u.tgT)return u.tg;let b=p,bd=Math.hypot(p.x-u.x,this.flat?0:p.z-u.z);
    if(u.type!=='boss')for(const a of this.units)if(a.ally&&!a.dead){const d=Math.hypot(a.x-u.x,this.flat?0:a.z-u.z)*1.3;if(d<bd){bd=d;b=a;}}u.tg=b;u.tgT=this.time+rand(2,3.5);return b;}
  allyThink(u,dt){const p=this.player;u.cool-=dt;u.mgT-=dt;
    if((u.tt-=dt)<=0){u.tt=1.1;let b=null,bd=72;for(const f of this.units)if(f.foe&&!f.dead){const d=Math.hypot(f.x-u.x,this.flat?(f.y-u.y)*.5:f.z-u.z)+(f.air?6:0);if(d<bd){bd=d;b=f;}}u.tgt=b;}
    const t=u.tgt&&!u.tgt.dead&&this.units.includes(u.tgt)?u.tgt:null,td=t?Math.hypot(t.x-u.x,this.flat?0:t.z-u.z):1e9;
    if(this.flat)this.allyFlat(u,dt,p,t,td);else this.ally3(u,dt,p,t,td);
    if(u.dead)return;
    // Close-in machine gun against buggies, drones and anything that strays too near
    if(t&&td<(u.scout||u.light?38:24)&&u.mgT<=0){this.mg(u,t,td,(t.type==='drone'||t.type==='buggy'||t.type==='moto'||t.type==='truck'?1.4:.4));u.mgT=.13;}
    this.pose(u,dt);}
  ally3(u,dt,p,t,td){const c=Math.cos(p.h),s=Math.sin(p.h),sl=[[-10,7.5],[-10,-7.5],[-17,0]][u.slot%3];let gx=p.x+c*sl[0]-s*sl[1],gz=p.z+s*sl[0]+c*sl[1];const dp=Math.hypot(p.x-u.x,p.z-u.z);
    // Too far behind and out of sight: catch up off camera.
    if(dp>(this.bridge&&(u.x<112)!==(p.x<112)&&p.x>150?46:115)){const[x,z]=this.spot(clamp(p.x-c*24,-145,240),clamp(p.z-s*24,this.zone[0]+5,this.zone[1]-4));u.x=x;u.z=z;u.y=this.world.floor(x,60,z);u.vx=u.vz=0;}
    if(u.order){gx=u.order.x;gz=u.order.z;}else if(t&&td<48&&dp<38){if(td<15){gx=u.x-(t.x-u.x)/td*8;gz=u.z-(t.z-u.z)/td*8;}else{gx=(gx+u.x*2)/3;gz=(gz+u.z*2)/3;}}
    const dx=gx-u.x,dz=gz-u.z,d=Math.hypot(dx,dz);let want=0,head;u.speed=u.base*(dp>30?1.4:1)*(1+.08*save.up.engine);
    if(d>3.5){head=this.steer(u,Math.atan2(dz,dx),dt);const off=Math.abs(wrap(head-u.h));want=clamp(d/10,.35,1)*(off>1.2?.2:1);
      if(off>2.3&&d<14){want=-.6;head=u.h;}// back up rather than turning on the spot
      for(const q of this.units)if(q!==u&&!q.air&&!q.dead){const a=q.x-u.x,b=q.z-u.z;if(Math.hypot(a,b)<u.hl+q.hl+1.5&&Math.cos(wrap(Math.atan2(b,a)-u.h))>.6){want*=.25;break;}}}
    this.drive(u,want,dt,want>0?head:undefined);if(u.dead)return;
    if(t){const lead=td/42,A={x:t.x+(t.vx||0)*lead,y:t.y+(t.air?.4:t.ht*.45),z:t.z+(t.vz||0)*lead},to=Math.atan2(A.z-u.z,A.x-u.x),dh=A.y-u.y-2.3,deg=Math.atan2(dh,td)*57.3+7+td*.1,el=deg*PI/180;
      u.ax=damp(u.ax,Math.cos(to)*Math.cos(el),5,dt);u.az=damp(u.az,Math.sin(to)*Math.cos(el),5,dt);u.ay=damp(u.ay,Math.sin(el),5,dt);
      if(!u.scout&&!u.quiet&&td<64&&u.cool<=0&&u.ty!==undefined&&Math.abs(wrap(to-u.ty))<.18){const e=rand(-1.4,1.4)*(1+td/45),a=this.lob3(u,{x:A.x+e,y:A.y,z:A.z+rand(-1.4,1.4)},deg,E.ally);
        if(a){this.shoot(u,E.ally,a.mx,a.my,a.ax*a.v,a.ay*a.v,a.mz,a.az*a.v);this.fx.muzzle(a.mx,a.my,a.ax,a.ay,.8,a.mz,a.az,.5);this.sfx.shot(u.x,.5,u.z);u.recoil=1;u.cool=rand(3.4,5)*(save.level===0?.85:1);}else u.cool=.5;}}
    else{u.ax=damp(u.ax,Math.cos(u.h)*.97,2,dt);u.az=damp(u.az,Math.sin(u.h)*.97,2,dt);u.ay=damp(u.ay,.12,2,dt);}}
  allyFlat(u,dt,p,t,td){const gx=p.x-(9+u.slot*7)*p.face;let want=Math.abs(gx-u.x)>3?Math.sign(gx-u.x):0;u.speed=u.base*(Math.abs(p.x-u.x)>30?1.4:1);
    if(t&&td<32&&Math.sign(want)===Math.sign(t.x-u.x))want=0;if(Math.abs(p.x-u.x)>120){u.x=p.x-30*p.face;u.y=this.world.floor(u.x,60);}
    this.drive(u,want,dt);if(u.dead)return;u.face=t?Math.sign(t.x-u.x)||1:want||u.face;
    if(!u.scout&&t&&td<80&&u.cool<=0){const a=this.lob(u,t.x+(t.vx||0)*.8+rand(-2,2),t.y+1,rand(26,40),E.ally);if(a){u.ax=a.ax;u.ay=a.ay;this.shoot(u,E.ally,a.mx,a.my,a.ax*a.v,a.ay*a.v);this.fx.muzzle(a.mx,a.my,a.ax,a.ay,.8);this.sfx.shot(u.x,.5);u.recoil=1;u.cool=rand(3.6,5.2);}else u.cool=.6;}
    else if(t){u.ax=damp(u.ax,u.face*.8,3,dt);u.ay=damp(u.ay,.55,3,dt);}}
  kill(u,o){if(u.scout)this.scoutDown=true;const ally=u.ally&&!u.dead,was=u.dead;super.kill(u,o);
    if(u.load&&!was&&this.state==='play'){if(u.load==='ammo'){this.fields.push({t:0,T:.35,end:()=>{this.explode(u.x,u.y+1.5,u.z,{R:7.5,depth:1.6,dmg:80},this.player);for(let i=0;i<14;i++)this.fx.debris(u.x,u.y+2,u.z,1);}});this.ammo=this.ammo.map((a,j)=>j&&a<99?a+2:a);this.ui.rack();this.say(u,8,'Ammunition captured','#ffe08a',1.3);}else{this.charge=Math.min(1,this.charge+.35);this.say(u,8,'Air raid +35%','#9fe0ff',1.3);}}if(ally&&this.state==='play'){this.ui.toast(u.name+' is down');this.sfx.radio();}}
  // ---- checkpoints ----
  route(m){this.cps=[];this.cpI=0;if(this.endless)return;for(const[x,z0,name]of[...m.lead||[],...m.route||[]]){let z=this.flat?0:z0;if(!this.flat)for(let k=0;k<8&&this.world.hit(x,this.ter.at(x,z)+1.5,z);k++)z+=2.5;
      const y=Math.max(this.ter.at(x,z),this.map.water?.y??-99),b=beacon();b.position.set(x,y,z);this.scene.add(b);this.cps.push({x,z,y,name,b,done:false});}}
  routeDone(){return!this.cps?.length||this.cpI>=this.cps.length;}
  get cp(){return this.cps?.[this.cpI]||null;}
  // A checkpoint counts the moment you drive past it, near or wide, and stays marked off. Passing a later one marks the earlier ones too.
  passed(i){const c=this.cps[i],p=this.player,d=this.flat?Math.abs(p.x-c.x):Math.hypot(p.x-c.x,p.z-c.z);if(d<16)return true;if(this.flat||this.cps.length<2)return false;
    const a=this.cps[i-1]||this.from,b=this.cps[i+1]||c;let dx=b.x-a.x,dz=b.z-a.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const s=(p.x-c.x)*dx+(p.z-c.z)*dz,w=Math.abs((p.z-c.z)*dx-(p.x-c.x)*dz);return s>-3&&s<70&&w<(this.map.span&&c.x>95&&c.x<165?30:36);}
  march(){let j=-1;for(let i=this.cpI;i<this.cps.length;i++)if(this.passed(i))j=i;while(this.cpI<=j){const c=this.cp;this.reach(c,this.cpI<j);}}
  reach(c,quick){const p=this.player,i=this.cpI;c.done=true;this.due=(this.due||0)+1;if(this.scoutDown&&!this.allies.some(a=>a.scout)&&!quick){this.scoutDown=false;this.scout(p.x-14,(p.z||0)+rand(-8,8));}this.cpI++;const last=this.cpI>=this.cps.length;
    const heal=Math.min(30,p.max-p.hp);p.hp+=heal;this.ammo=this.ammo.map((a,j)=>j>5?Math.min(a+1,99):j>0?a+2:a);this.earn(25);this.ui.rack();
    for(const a of this.allies)a.hp=Math.min(a.max,a.hp+50);
    let extra='';if(this.allies.length<1){const a=this.ally(c.x-16,c.z+rand(-6,6));extra=` ${a.name} joins you.`;this.sfx.reinforce();}
    this.ui.toast(`Checkpoint: ${c.name}.${heal>1?' Armor +'+Math.round(heal)+'.':''}${extra}`);this.say(c,9,'Checkpoint','#9dffc0',1.35);this.sfx.checkpoint();
    for(let k=0;k<26;k++)this.fx.add({x:c.x+rand(-1,1),y:c.y+rand(0,2),z:c.z+rand(-1,1),vx:rand(-3,3),vy:rand(6,15),vz:rand(-3,3),life:rand(.8,1.6),s0:.18,s1:.05,c:[.3,1,.55],a:1,heat:.2,g:9,drag:.5,str:1.2});
    const n=this.cps[this.cpI];
    if(n)this.lurk(n,i+1);
    if(i>=1){this.helpT=Math.min(this.helpT,2.2);this.helpMsg='Allied bombers are hitting the road ahead';}
    if(last&&!this.map.goal&&this.W)this.waveI=Math.max(this.waveI,this.W.length-1);if(last&&!this.map.goal)this.ui.toast(`${c.name} taken. Finish off what is left.`);}
  // Enemies hide near a checkpoint, off to its sides and out of your sight, and come out when you get close.
  lurk(c,i){const m=this.map;const held=['defend','block','bridge'].includes(m.goal);if(held&&i>=(m.lead?.length||0))return;const k=held?1+save.level:save.level+(m.goal==='through'?1:0)+(i?0:-1),types=['tank','buggy','tank','moto'].filter(t=>!m.them.none?.includes(t)&&this.kinds(t));for(let j=0;j<k;j++){const q=this.cover(c.x+rand(0,16),c.z,32,40),u=this.foe(types[(i+j)%types.length],q[0],99,q[1]);u.wait=rand(34,48);u.h=Math.atan2(c.z-u.z,c.x-u.x);}}
  // ---- the director: what sets off the next fight ----
  // Nothing on screen tells you which of these is armed. Waves come by the clock, when you cross a hidden line, when a certain
  // building falls or when you pass a checkpoint, and the order and the make-up change every time you play.
  director(m){this.due=0;this.hush=false;this.mopT=0;this.mopSaid=false;this.from={x:this.player.x,z:this.player.z||0};this.wires=[];this.traps=[];this.whim=rand(35,70);this.W=null;if(this.endless)return;
    const W=m.waves.map(w=>w.map(g=>[...g])),mid=W.slice(1,-1);for(let i=mid.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[mid[i],mid[j]]=[mid[j],mid[i]];}if(!m.goal||m.goal==='launchers'||m.goal==='boss')for(let i=0;i<2;i++)mid.splice(Math.random()*(mid.length+1)|0,0,pick(m.waves.slice(1,-1)).map(g=>[...g]));this.W=[W[0],...mid,W[W.length-1]];
    const swap={buggy:'moto',moto:'buggy',tank:'mortar',mortar:'tank'},ok=t=>!m.them.none?.includes(t)&&this.kinds(t);for(const w of this.W.slice(1))for(const g of w)if(!m.run?.includes(g[0])&&swap[g[0]]&&ok(swap[g[0]])&&Math.random()<.3)g[0]=swap[g[0]];
    const L=this.world.list.filter(s=>!s.bridge&&!s.relay&&s.x>this.from.x+12&&Math.abs(s.z)<70),big=[...L].sort((a,b)=>b.c.length-a.c.length)[0];if(big)this.wires.push({s:big,h:big.health,big:1});for(let i=0;i<5&&L.length;i++){const s=pick(L);if(!this.wires.some(w=>w.s===s))this.wires.push({s,h:s.health});}
    const pts=[this.from,...this.cps];if(pts.length>2)for(let i=0;i<4;i++){const j=Math.random()*(pts.length-1)|0,k=rand(.25,.85),A=pts[j],B=pts[j+1];this.traps.push({x:A.x+(B.x-A.x)*k,z:A.z+(B.z-A.z)*k,R:rand(16,34)});}}
  // Arm the next wave. The clock is only the longest it can take.
  arm(){const m=this.map,on=this.cpI<this.cps.length&&this.cps.length>1,kinds=['time','time',...on?['line','line','cp']:[],...this.wires.length&&m.goal!=='block'?['fall']:[]],k=pick(kinds),p=this.player,c=this.cp;this.trig={k};if(k==='line'&&c)this.trig.at=rand(.3,.8)*Math.hypot(c.x-p.x,c.z-p.z);return k==='time'?rand(16,46):rand(42,66);}
  // A few enemies who were never on any plan.
  surprise(x,z,n,msg){if(this.fighting.length>=[8,10,12][save.level])return false;const m=this.map,t=['buggy','moto','tank','tank','mortar'].filter(t=>!m.them.none?.includes(t)&&this.kinds(t)&&!m.run?.includes(t));if(!t.length)return false;for(let i=0;i<n;i++){const u=this.arrive(pick(t),Math.atan2(z-this.player.z,x-this.player.x));u.cool=rand(1.5,3.5);}if(msg)this.ui.toast(msg);this.sfx.radio();return true;}
  direct(dt){if(this.endless||this.state!=='play')return;const p=this.player,T=this.trig,over=this.cps.length>0&&this.routeDone();
    if(T&&!T.done&&this.waveT>4){const c=this.cp;if(T.k==='line'&&(!c||Math.hypot(c.x-p.x,c.z-p.z)<T.at)){T.done=true;this.waveT=rand(.5,3);}}
    for(const w of this.wires)if(!w.off&&w.s.health<w.h*.55){w.off=true;if(T?.k==='fall'&&!T.done){T.done=true;this.waveT=Math.min(this.waveT,rand(1.5,4));}else if(!over&&(w.big||Math.random()<.6))this.surprise(w.s.x+w.s.nx/2+22,w.s.z+w.s.nz/2,w.big&&save.level?2:1,w.big?'That was heard for miles. They are coming to look.':pick(['Somebody heard that. They are on their way.','The noise has drawn them out.']));}
    // Once the way to the goal is yours, no more patrols or ambushes wander in.
    if(over)return this.mopUp(dt);
    for(const t of this.traps)if(!t.off&&Math.hypot(p.x-t.x,p.z-t.z)<t.R){t.off=true;if(Math.random()<.75){const w=this.whichWay(),a=this.bearing(w);this.surprise(p.x+Math.cos(a)*60,p.z+Math.sin(a)*60,save.level===2?2:1,this.hail(w)||'Contact ahead! They have heard us.');}}
    if((this.whim-=dt)<=0){this.whim=rand(45,95);if(this.fighting.length<4&&!this.holding&&this.map.goal!=='block'){const w=this.whichWay(),a=this.bearing(w);this.surprise(p.x+Math.cos(a)*60,p.z+Math.sin(a)*60,1,this.hail(w)||'A patrol is coming this way.');};}}
  // Who still stands between you and the win, once the last checkpoint and the last wave are behind you.
  leftover(){const g=this.map.goal,W=this.W||this.map.waves;if(this.endless||this.state!=='play'||!this.routeDone()||!this.cps.length)return[];if(g==='bridge')return this.cut?this.fighting.filter(u=>u.x<112||u.air):[];if(g==='launchers')return this.fighting.filter(u=>u.goal);if(this.waveI<W.length)return[];return g==='boss'?this.fighting.filter(u=>u.type==='boss'):g==='block'?this.fighting.filter(u=>u.speed):g?[]:this.fighting;}
  // The last of them stay marked. With no goal but to clear the field, those far away and out of sight give up and leave.
  mopUp(dt){const L=this.leftover();if(!L.length){this.mopT=0;return;}const p=this.player;for(const u of L)u.seen=this.time;this.mopT=(this.mopT||0)+dt;
    if(!this.mopSaid){this.mopSaid=true;this.sfx.radio();this.ui.toast(L.length===1?'One enemy left. It is marked for you.':`${L.length} enemies left. They are marked for you.`);}
    if(this.map.goal||this.mopT<5)return;const go=L.filter(u=>Math.hypot(u.x-p.x,u.z-p.z)>80&&u!==this.ctl.lock&&this.time-(u.hitAt||-99)>6);if(!go.length)return;this.mopT=2;
    for(const u of go){u.dead=true;u.v.dispose();}this.units=this.units.filter(u=>!go.includes(u));this.ui.toast(go.length===1?'An enemy far behind has given up and pulled out.':`${go.length} enemies far behind have given up and pulled out.`);}
  // Does this army have such a vehicle in this battle?
  kinds(t){const T=this.map.them;return t!=='moto'&&t!=='truck'||T.mark!==''||!!(t==='truck'?T.loads:T.mix?.moto);}
  // ---- trucks that make a run for it ----
  // Ammunition or infantry breaks cover ahead of you and heads for the far end of the field. Stop it, or pay for it later.
  convoy(){const p=this.player,m=this.map,x=p.x+rand(46,60);if(x>214)return;const two=m.them.loads||['blitz-ammo','blitz-troops'],load=pick(two),n=save.level===2?2:1;for(let i=0;i<n;i++){const q=this.cover(x+i*4,p.z+rand(-14,14),18,38);if(m.span&&(q[0]>92&&q[0]<166||m.clear?.(q[0],q[1])))return;const u=this.foe('truck',q[0],99,q[1],load);u.flee=true;u.exit=rand(-20,20);u.h=0;u.load=load===two[0]?'ammo':'troops';u.seen=this.time+6;}
    this.sfx.radio();this.ui.toast(load===two[0]?'Ammunition truck making a run for it. Stop it!':'Troop truck pulling out. Stop it before it digs in ahead!');}
  gone(u){if(u.x<250)return false;u.dead=true;this.units=this.units.filter(q=>q!==u);u.v.dispose();
    if(u.load==='troops'){const c=this.cps[this.cps.length-1]||{x:225,z:0},[x,z]=this.cover(Math.min(236,c.x+10),c.z,20,30);this.foe('turret',x,99,z);this.ui.toast('The troop truck got away. They have dug in a gun near '+(c.name||'the goal')+'.');}else{this.feed=1.18;this.ui.toast('The ammunition got through. Their guns will fire faster.');}return true;}
  objective(){const base=super.objective(),c=this.cp;{const L=this.state==='play'&&this.player&&!this.flat?this.leftover():[];if(L.length&&(!this.map.goal||this.map.goal==='block')){const p=this.player,d=Math.round(Math.min(...L.map(u=>Math.hypot(u.x-p.x,u.z-p.z))));return[L.length===1?`Last enemy, ${d} m`:`${L.length} enemies left, nearest ${d} m`,base[1]];}}if(!c||this.endless||this.state==='menu'||!this.player)return base;const p=this.player,d=Math.round(this.flat?Math.abs(c.x-p.x):Math.hypot(c.x-p.x,c.z-p.z));
    return[`Checkpoint ${this.cpI+1} of ${this.cps.length}: ${c.name}, ${d} m`,this.cpI/this.cps.length,base[0]];}
  // ---- air raids ----
  // Densest group of enemies, for allied bombers.
  cluster(){let b=null,bs=0;const p=this.player;for(const u of this.units)if(u.foe&&!u.dead&&u.type!=='drone'&&Math.hypot(u.x-p.x,this.flat?0:u.z-p.z)>24){let s=0;for(const q of this.units)if(q.foe&&!q.dead&&Math.hypot(q.x-u.x,this.flat?0:q.z-u.z)<16)s+=q.type==='boss'?4:q.air?.5:1;if(s>bs){bs=s;b=u;}}return b;}
  call(side,t,msg){t=t||(side==='ally'?this.cluster():this.player);if(!t)return false;this.raid(side,t.x,this.flat?0:t.z,msg);return true;}
  strike(){if(this.charge<1||this.state!=='play')return;const t=this.strikeAt();if(!t)return;this.charge=0;this.say(t,8,'Air strike inbound','#fff',1.2);this.raid('ally',t.x,this.flat?0:t.z,'Bombers on your mark');}
  raid(side,tx,tz,msg){const foe=side==='foe',flat=this.flat,a=flat?(Math.random()<.5?0:PI):rand(0,PI*2),dx=Math.cos(a),dz=flat?0:Math.sin(a),px=-dz,pz=dx;
    const n=foe?2:3,nb=6,sp=foe?7.5:6.5,h=foe?40:42,y=Math.max(this.ter.at(tx,tz),this.map.water?.y??-99)+h,v=foe?46:50,tf=Math.sqrt(2*h/G),S0=-(v*tf+170);
    const r={side,foe,x:tx,z:tz,dx,dz,px,pz,y,v,S:S0,tf,planes:[],drops:[],heard:false,owner:foe?this.raider:this.player};
    for(let i=0;i<n;i++){const k=i-(n-1)/2,lo=flat?0:k*15,bo=flat?-i*30:-Math.abs(k)*12,g=plane(!foe);this.scene.add(g);r.planes.push({g,lo,bo,hp:foe?40:30,max:foe?40:30,dead:false,vy:0,y,x:0,z:0,spin:rand(-1,1)});
      for(let j=0;j<nb;j++){const s=(j-(nb-1)/2)*sp+(flat?k*sp*.5:0),ix=tx+dx*s+px*lo,iz=tz+dz*s+pz*lo;
        // allied crews hold their bombs over friendly tanks
        if(!foe&&this.units.some(u=>!u.foe&&!u.dead&&Math.hypot(u.x-ix,flat?0:u.z-iz)<12))continue;r.drops.push({pl:i,at:s-v*tf-bo,x:ix,z:iz,done:false});
        if(foe){const T=(s-v*tf-bo-S0)/v+tf;this.marks.push({x:ix,y:this.ter.at(ix,iz),z:iz,l:T,T,R:E.raid.R});}}}
    this.raids.push(r);
    if(foe){this.sfx.siren();this.ui.toast(msg||'Air raid. Bombers inbound, get clear of the red rings.');}else{this.sfx.radio();if(msg)this.ui.toast(msg);}
    return r;}
  raidStep(r,dt){r.S+=r.v*dt;const p=this.player,L=this.sfx;
    for(const q of r.planes){if(q.dead){q.vy-=G*dt;q.x+=r.dx*r.v*.8*dt;q.z+=r.dz*r.v*.8*dt;q.y+=q.vy*dt;q.g.position.set(q.x,q.y,q.z);q.g.rotation.z-=dt*.5;q.g.rotation.x+=q.spin*dt*2;if(Math.random()<dt*40)this.fx.flame(q.x,q.y,q.z,1.6);
        if(q.y<this.ter.at(q.x,q.z)+.5&&!q.gone){q.gone=true;this.scene.remove(q.g);this.explode(q.x,this.ter.at(q.x,q.z),q.z,{R:5,depth:2,dmg:50},this.player);}continue;}
      const s=r.S+q.bo;q.x=r.x+r.dx*s+r.px*q.lo;q.z=r.z+r.dz*s+r.pz*q.lo;q.y=r.y+Math.sin(this.time*1.3+q.lo)*.4;q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(Math.sin(this.time*.9+q.bo)*.06,-Math.atan2(r.dz,r.dx),0);
      if(Math.random()<dt*9){const bx=q.x-r.dx*8.5,bz=q.z-r.dz*8.5;for(const e of[-1,1])this.fx.add({x:bx+r.px*e*3.4,y:q.y-.35,z:bz+r.pz*e*3.4,vx:0,vy:0,vz:0,life:1.6,s0:.3,s1:1.4,c:[.85,.85,.85],a:.16,drag:.6,w:.3});}
      // Your roof gun and shells can bring a raider down.
      if(r.foe&&p&&!p.dead){const d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);if(d<46&&Math.random()<dt*10){this.tracers.push({x0:p.x-.4,y0:p.y+3.3,z0:p.z,x1:q.x+rand(-1,1),y1:q.y,z1:q.z+rand(-1,1),l:0});this.sfx.mg(p.x,p.z);q.hp-=1.5*(1+.3*save.up.roof);}
        for(const sh of this.shots)if(sh.o&&!sh.o.foe&&Math.hypot(sh.x-q.x,sh.y-q.y,sh.z-q.z)<4.5){q.hp=0;break;}
        // friendly tanks join in
        for(const a of this.units)if(a.ally&&!a.dead&&Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z)<50&&Math.random()<dt*6){this.tracers.push({x0:a.x,y0:a.y+2.6,z0:a.z,x1:q.x+rand(-1,1),y1:q.y,z1:q.z,l:0});q.hp-=1.2;}
        if(q.hp<=0){q.dead=true;q.vy=-2;this.fx.explosion(q.x,q.y,q.z,3.6);this.sfx.boom(q.x,4,q.z);this.earn(40);this.say({x:q.x,y:q.y,z:q.z},2,'Bomber down +'+Math.round(40*this.lv.pay),'#ffcf9f',1.3);}}
      // Enemy guns put up flak against allied bombers
      if(!r.foe){let n=0;for(const u of this.units)if(u.foe&&!u.dead&&u.type!=='drone'&&Math.hypot(u.x-q.x,this.flat?0:u.z-q.z)<85)n++;if(n&&Math.random()<dt*Math.min(6,n*1.6)){const fx=q.x+rand(-7,7),fy=q.y+rand(-3,4),fz=q.z+rand(-7,7);this.fx.add({x:fx,y:fy,z:fz,vx:0,vy:.4,vz:0,life:1.6,s0:1.2,s1:2.6,c:[.08,.075,.07],a:.7,drag:1,w:.5});this.fx.add({x:fx,y:fy,z:fz,vx:0,vy:0,vz:0,life:.12,s0:1.4,s1:.4,c:[.3,.15,.05],a:1,heat:1.6});if(this.sfx.gate('flak',90))this.sfx.noise(1800,200,.25,.18,'lowpass',.7,0,this.sfx.place(fx,fz));q.hp-=1.8;}
        if(q.hp<=0){q.dead=true;q.vy=-2;this.fx.explosion(q.x,q.y,q.z,3.6);this.sfx.boom(q.x,4,q.z);this.say({x:q.x,y:q.y,z:q.z},2,'Allied bomber hit','#9fd8ff',1.2);this.sfx.radio();}}}
    for(const d of r.drops){const q=r.planes[d.pl];if(d.done||q.dead||r.S<d.at)continue;d.done=true;const y=q.y-.8;this.shoot(r.owner,E.raid,q.x,y,r.dx*r.v,0,q.z,r.dz*r.v);if(r.foe&&p&&Math.hypot(d.x-p.x,d.z-p.z)<30)L.whistle(d.x,d.z,r.tf);}
    // the roar peaks as they pass the listener
    if(!r.heard){const lx=L.x-r.x,lz=(L.z||0)-r.z,pr=lx*r.dx+lz*r.dz;if(r.S>pr-r.v*2.2){r.heard=true;const a=pr-r.v*2.2,b=pr+r.v*2.2;L.jet(r.x+r.dx*a,r.z+r.dz*a,r.x+r.dx*b,r.z+r.dz*b,4.4);}}
    if(r.S>240){for(const q of r.planes)if(!q.dead)this.scene.remove(q.g);return r.planes.some(q=>q.dead&&!q.gone);}return true;}
  // ---- your machine gun: hold G or the MG button ----
  gun(dt){const p=this.player;if(!this.mgOn||!p||p.dead||this.state!=='play')return;this.mgUsed=true;if((this.mgT2=(this.mgT2||0)-dt)>0)return;this.mgT2=.075;const R=75,d=u=>Math.hypot(u.x-p.x,(u.y-p.y)*.6,this.flat?0:u.z-p.z);
    let t=null,bd=R;const lock=!this.flat&&this.ctl?.lock;if(lock&&!lock.pier&&!lock.dead&&d(lock)<R)t=lock;else for(const u of this.units)if(u.foe&&!u.dead){const k=d(u)-(u.air?25:0);if(k<bd){bd=k;t=u;}}
    if(t){this.mg(p,t,d(t),(t.type==='drone'||t.type==='buggy'||t.type==='moto'||t.type==='truck'?2.6:t.air?1.6:.7)*(1+.3*save.up.roof));return;}
    for(const r of this.raids)if(r.foe)for(const q of r.planes)if(!q.dead&&Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<90){this.tracers.push({x0:p.x-.4,y0:p.y+3.3,z0:p.z,x1:q.x+rand(-1.5,1.5),y1:q.y+rand(-1,1),z1:q.z+rand(-1.5,1.5),l:0});this.sfx.mg(p.x,p.z);q.hp-=.55*(1+.3*save.up.roof);return;}
    // nothing in range: spray where the gun points so you can see it working
    const A=this.flat?{x:p.x+Math.cos(this.ang)*40,y:p.y+3+Math.sin(this.ang)*40,z:0}:this.sol?.A;if(A){this.tracers.push({x0:p.x-.4,y0:p.y+3.3,z0:p.z,x1:A.x+rand(-1,1),y1:A.y+rand(0,1.5),z1:A.z+rand(-1,1),l:0});this.sfx.mg(p.x,p.z);}}
  // ---- camera: pull back when the fight spreads out, and further for flyovers ----
  zoom(dt){const p=this.player;if(!p)return;let s=0;for(const u of this.units)if(u.foe&&!u.dead){const d=Math.hypot(u.x-p.x,this.flat?0:u.z-p.z);if(d<85)s=Math.max(s,d);}
    let sky=0;for(const r of this.raids||[])for(const q of r.planes)if(!q.dead&&Math.hypot(q.x-p.x,this.flat?0:q.z-p.z)<230)sky=1;
    const want=Math.max(clamp((s-24)/52)*.75,sky);this.zoomK=damp(this.zoomK||0,save.cockpit?0:want,want>(this.zoomK||0)?1.6:.8,dt);this.skyK=damp(this.skyK||0,sky,1.4,dt);}
  // ---- frame ----
  // Come to a hole you cannot get around, or fall through one, and you would be stuck for good. After a moment the engineers winch you up
  // to the next sound stretch of deck, on the side you were heading for.
  winch(dt){const p=this.player;if(this.flat||!this.map.span||!p||p.dead||p.x<92||p.x>166){this.sunk=0;return;}const down=p.y<-2.5,edge=!down&&Math.abs(this.ctl.thr)>.3&&this.time-(this.edgeT??-9)<.5&&this.world.floor(p.x,p.y+1.5,p.z)>this.ter.at(p.x,p.z)+2;if(!down&&!edge){this.sunk=Math.max(0,(this.sunk||0)-dt*.4);return;}if((this.sunk=(this.sunk||0)+dt)<(edge?1.4:2.5))return;this.sunk=0;const s=edge?Math.sign(Math.cos(p.h)*this.ctl.thr)||1:this.cp&&this.cp.x<p.x?-1:1,z=clamp(p.z,-2,2);
    for(let i=edge?6:1;i<80;i++){const x=p.x+s*i;if([-3,-1,1,3].every(d=>Math.abs(this.world.floor(x+d,60,z))<2.5)){p.x=x;p.z=z;p.y=this.world.floor(x,60,z)+.3;p.vx=p.vz=0;if(down)p.h=s>0?0:PI;this.sfx.reinforce();this.ui.toast(down?'The engineers winched you back onto the bridge.':'The engineers got you across the gap.');return;}}}
  step(dt){super.step(dt);const p=this.player;this.gun(dt);if(this.state==='play')this.winch(dt);this.zoom(dt);
    if(this.state==='play'&&p&&!p.dead&&!this.mgUsed&&!this.mgHint&&this.units.some(u=>u.type==='drone'&&!u.dead&&Math.hypot(u.x-p.x,this.flat?0:u.z-p.z)<45)){this.mgHint=true;this.ui.hint?.('mg');}
    if(this.state==='play'&&p){for(const u of[...this.units])if(u.ally&&!u.dead)this.allyThink(u,dt);
      const c=this.cp;if(c&&!p.dead)this.march();this.direct(dt);
      const live=this.fighting.length,on=this.endless?this.waveI>=2:this.t>60&&(this.cpI>0||!this.cps.length);
      if(on&&(this.raidT-=dt)<=0){this.raidT=rand(95,130)*(save.level===0?1.3:save.level===2?.8:1);this.call('foe');}
      // Help you move along: a faster road march when nothing is close, and a nudge once the area is clear.
      const near=this.units.some(u=>u.foe&&!u.dead&&Math.hypot(u.x-p.x,this.flat?0:u.z-p.z)<55);p.speed=(p.base||p.speed)*(near?1:1.3);
      const mob=this.fighting.some(u=>u.speed&&!u.dead);const nc=this.cp;if(!mob&&nc&&!this.endless){if((this.clearT+=dt)>2.5&&!this.nudged){this.nudged=true;this.ui.toast(`Area clear. Move up to ${nc.name}.`);this.sfx.radio();}}else{this.clearT=0;if(mob)this.nudged=false;}
      if(!this.endless&&!(this.cps.length&&this.routeDone())&&this.map.goal!=='block'&&this.map.goal!=='bridge'&&this.kinds('truck')&&(this.convT-=dt)<=0){this.convT=rand(55,80);this.convoy();}
      if((this.helpT-=dt)<=0){this.helpT=rand(70,100);if(live>=(this.helpMsg?2:3))this.call('ally',null,this.helpMsg||'Allied bombers inbound');this.helpMsg=null;}
      if(this.endless&&this.waveI>(this.lastHelp||0)+3&&this.allies.length<1){this.lastHelp=this.waveI;const a=this.ally(p.x-14,this.flat?0:p.z+6);this.ui.toast(a.name+' joins you');this.sfx.reinforce();}}
    if(this.state!=='menu')this.raids=this.raids.filter(r=>this.raidStep(r,dt));
    // flags
    for(const[i,c]of(this.cps||[]).entries()){const b=c.b;b.flag.material.emissive.set(c.done?'#000':GREEN);b.flag.material.color.set(c.done?0x3b4034:0xd8dccb);if(swaying()){if(!b.flat){b.flat=true;b.flag.geometry.attributes.position.copyArray(b.base).needsUpdate=true;}continue;}b.flat=false;const A=b.flag.geometry.attributes.position,o=b.base;for(let k=0;k<A.count;k++){const x=o[k*3]/2.4;A.array[k*3+2]=Math.sin(x*4-this.time*6+i)*.22*x;}A.needsUpdate=true;}
    if(GFX.sway)(this.whips??=new Whips(this.scene,V.bare)).update(dt,this.units);}
}
