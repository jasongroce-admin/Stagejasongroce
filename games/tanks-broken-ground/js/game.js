// Rules: driving, aiming, shells, enemy behaviour, waves, winning and losing.
import * as THREE from 'three';
import {clamp,lerp,damp,smooth,rand,pick,save,store} from './core.js';
import * as V from './vehicles.js';
import {dense,horizon,hillsOf} from './vista.js';
import {many} from './slim.js';
import {build,ROSTER} from './fleet.js';
import {LAND,rail,freeze,rockMesh} from './shells.js';
import {LOOK,lookOf,shellBody,trail,barrelBlast,launch} from './looks.js';
import {foeDive,planeName,setSides,big} from './garage.js';
import {WEAPONS,FOES,LEVELS,G,VMAX} from './weapons.js';
import {arm,HIT,canister,veiled,softness} from './classic.js';
const PI=Math.PI,FWD=new THREE.Vector3(1,0,0),DIR=new THREE.Vector3();
// The enemy vehicle for each role, in the paint and markings of the battle.
const MODEL={launcher:P=>V.nebel(P),heli:P=>foeDive()||V.attacker(P,true),drone:P=>V.goliath(P),flak:P=>V.flak(P),boss:P=>V.maus(P)};
// Used where a battle does not name its own.
const MIX={buggy:['sdkfz251'],tank:['pz4'],heavy:['tiger'],mortar:['mortar251'],turret:['flak'],truck:['blitz'],moto:['moto'],heli:['heli'],drone:['drone'],launcher:['launcher'],boss:['boss']},mixOf=(m,t)=>m.them.mix?.[t]||MIX[t],loads=T=>T.loads||(T.mark===''?[]:['blitz-ammo','blitz-troops']),model=(P,k,mark)=>MODEL[k]?MODEL[k](P):build(P,k,mark);
export const E={shell:{R:3.1,depth:1.5,dmg:13,v:1,g:1},heavy:{R:3.4,depth:1.7,dmg:15,v:1,g:1},mortar:{R:3.3,depth:1.7,dmg:12,v:1,g:1},rocket:{R:2.4,depth:.8,dmg:7,v:1,g:.35,miss:1},salvo:{R:3,depth:1.2,dmg:11,v:1,g:1,miss:1},boss:{R:4.4,depth:2.4,dmg:18,v:1,g:1},bomb:{R:5,depth:3,dmg:80,v:1,g:1,bomb:1},stuka:{R:3.6,depth:1.4,dmg:13,v:1,g:1,bomb:1},raid:{R:5.6,depth:1.7,dmg:50,v:1,g:1,bomb:1},ally:{ally:1,R:3.2,depth:.5,dmg:26,v:1,g:1},frag:{R:2.6,depth:1,dmg:20,v:1,g:1,small:1}};
export class Game{
  constructor(c){Object.assign(this,c);this.units=[];this.shots=[];this.wrecks=[];this.fires=[];this.crates=[];this.silos=[];this.marks=[];this.floats=[];this.tracers=[];this.bolts=[];this.rings=[];this.fields=[];this.flash=0;this.state='menu';this.viewW=90;this.flat=true;this.near=1;this.side=0;this.time=0;this.shake=0;this.cam={x:60,y:8,z:0,d:52};this.input={dir:0,aim:null};this.world.onCollapse=(s,n)=>{this.shake=Math.max(this.shake,clamp(n/260,.15,.8));if(this.state==='play'&&!s.relay){this.collapses++;if(this.bonus?.fall)this.tally(1);this.say({x:s.x+s.nx/2,y:s.y,z:this.flat?0:s.z+s.nz/2},6,n>140?'Total collapse':'Collapse','#fff');this.earn(n>140?12:5);}};}
  reset(){this.smokes=[];for(const m of this.scene.children.filter(c=>c.userData.fx))this.scene.remove(m);this.fields=[];this.bolts=[];this.rings=[];this.flash=0;for(const u of this.units)u.v.dispose();for(const w of this.wrecks)w.v?w.v.dispose():this.scene.remove(w.m);for(const s of this.shots)this.scene.remove(s.m);for(const c of this.crates)this.scene.remove(c.g);for(const s of this.silos)this.scene.remove(s.g);this.units=[];this.shots=[];this.wrecks=[];this.fires=[];this.crates=[];this.silos=[];this.marks=[];this.floats=[];this.tracers=[];this.player=null;}
  load(m){setSides(m);this.reset();this.map=m;const t=this.ter,w=this.world;w.clear();w.map=m;m.hills??=hillsOf(m);t.build(m,this.flat);w.look(m.night||0,m.snow||0,m.war??.3,m.mud||0);m.build(t,s=>{if(!this.flat||s.z<3||s.relay)w.add(s);});if(!this.flat)dense(m,t,w.list,s=>w.add(s));for(const[x,z]of m.silos)t.pad(x-2.5,x+2.5,z-2.5,z+2.5,t.at(x,z),3);this.flora.props.barns=w.list.filter(s=>s.barn);this.flora.props.carve(m,w.list);t.finish();if(this.vista){this.scene.remove(this.vista);this.vista.geometry.dispose();}this.vista=this.flat?null:horizon(m,t.land);if(this.vista)this.scene.add(this.vista);w.settleIn(m.start?.[0]??22,m.start?.[1]??5);
    for(const[x,z]of m.silos){const g=V.silo();g.position.set(x,t.at(x,z)-.1,z);this.scene.add(g);this.silos.push({g,x,z,y:t.at(x,z),hp:30});}
    V.WEATHER.wet.value=m.weather?.kind===1?1:0;V.WEATHER.snow.value=m.snow?1:0;this.sky.set(m);this.water.set(m.water);this.weather.set(m.weather);this.fx.setup(m,this.sky);this.flora.build(m,[...w.list.map(s=>[s.x-1,s.x+s.nx+1,s.z-1,s.z+s.nz+1]),...m.silos.map(([x,z])=>[x-3,x+3,z-3,z+3])],this.low,!this.flat);
    // Build this battle's vehicles now, so the first one to appear does not cause a stutter.
    {const T=m.them,P=V.paint(...T.paint,.5,this.dirt());for(const k of new Set([...Object.keys(MIX).filter(t=>!T.none?.includes(t)).flatMap(t=>mixOf(m,t)),...loads(T)]))model(P,k,T.mark).dispose();}this.mixI={};
    this.wind=0;this.windT=0;this.state='menu';}
  begin(m,endless){this.load(m);this.gunName=arm(m.me.gun||m.me.kind);this.ui.arms?.();this.state='play';this.endless=endless;this.lv=LEVELS[save.level];const u=save.up;
    this.score=0;this.kills=0;this.shotsFired=0;this.hits=0;this.collapses=0;this.t=0;this.waveI=0;this.waveT=2.5;this.warned=false;this.supply=24;this.focus=1;this.ts=1;this.ammo=WEAPONS.map(w=>w.ammo);this.w=this.flat&&WEAPONS[1].type==='hx'?1:0;this.reload=0;this.charge=0;this.ang=.78;this.pow=.7;this.keyShow=0;this.pending=false;this.endT=0;this.result=null;this.cut=false;this.past=0;this.heldAt=undefined;this.halfway=false;this.target=null;this.hurtK=0;this.last=null;
    const p=this.player=this.make('player',26,build(V.paint(...m.me.paint,.45,this.dirt()),m.me.kind,m.me.mark),{hp:100+25*u.armor,speed:10.5*(1+.14*u.engine),name:'You'});p.face=1;p.ax=Math.cos(.5);p.ay=Math.sin(.5);
    this.relay=this.world.list.find(s=>s.relay);this.bridge=this.world.list.find(s=>s.bridge);
    for(const[x,z]of m.turrets||[])if(!this.flat||z<14)this.foe('turret',x,99,z);if(!endless)for(const[x,z]of m.launchers||[])this.foe('launcher',x,99,z).goal=true;
    this.cam.x=p.x+12;this.cam.y=p.y+4;this.wind=rand(...m.wind);}
  dirt(){return new THREE.Color(this.map.ground.uD2).getHex();}
  make(type,x,v,st,z=0){const u={type,x,z,h:0,roll:0,v,y:this.world.floor(x,st.high||60,z),vx:0,vy:0,vz:0,az:0,hw:v.hw?v.hw:type==='boss'?4.3:type==='heli'?4:type==='drone'?.8:type==='launcher'?1.6:type==='buggy'||type==='moto'||type==='mortar'?1.4:type==='turret'?1.5:1.95,yaw:0,pitch:0,face:1,hl:v.hl,ht:v.ht,hp:st.hp,max:st.hp,speed:st.speed,name:st.name,ax:1,ay:.3,cool:rand(1.5,3.5),st:0,err:1,recoil:0,slow:0,fall:0,flash:0,dead:false,ph:rand(6)};u.yaw=0;u.crush=d=>this.hurt(u,d*(type==='player'?.09:type==='boss'?.4:1.6),null,true);v.g.rotation.order=this.flat?'ZYX':'YZX';this.scene.add(v.g);this.units.push(u);this.pose(u,0);return u;}
  foe(type,x,high,z=0,kind){const T=this.map.them,P=V.paint(...T.paint,.5,this.dirt()),L=mixOf(this.map,type),n=kind?0:this.mixI[type]=(this.mixI[type]??-1)+1,k=kind||L[n%L.length],R=ROSTER[k],f={...FOES[type],name:R?R[0]:T.names[k]??T.names[type]},v=model(P,k,T.mark);if(v.plane)f.name=planeName(v.plane);if(R){f.hp=R[1]*(type==='heavy'&&R[1]<120?1.5:1);f.speed=R[2];}if(this.flat)z=0;
    const u=this.make(type,x,v,{...f,hp:f.hp*(type==='boss'?Math.sqrt(this.lv.hp):this.lv.hp),high},z);u.foe=true;u.kind=k;u.plate=R?.[4];u.dm=R?R[3]:1;u.run=!!this.map.run?.includes(type)&&!this.endless;u.pay=f.pay;u.range=Math.max(type==='heli'?20:type==='boss'?31:Math.min(13,f.range),f.range*rand(.85,1.12)*(type==='buggy'?1:this.near));if(this.near<1&&u.range>this.viewW-20)u.range=Math.max(13,this.viewW-20);u.face=-1;u.yaw=PI;u.ax=-1;u.air=type==='heli';
    if(u.air){u.y=this.ter.at(x,z)+rand(16,24);u.alt=type==='heli'?rand(15,20):rand(13,19);}if(type==='boss'){u.cannon=260*this.lv.hp;u.rackHp=200*this.lv.hp;u.cMax=u.cannon;u.rMax=u.rackHp;u.cool=4;u.cool2=7;}this.pose(u,0);return u;}
  // One of everything that can turn up in this battle, for the first hidden frame, so the graphics card has met it all
  // before the shooting starts and never has to stop and prepare something in the middle of a fight.
  parade(){const m=this.map,T=m.them,P=V.paint(...T.paint,.5,this.dirt()),g=new THREE.Group(),vs=[],p=this.player;for(const k of new Set([...Object.keys(MIX).filter(t=>!T.none?.includes(t)).flatMap(t=>mixOf(m,t)),...loads(T)]))vs.push(model(P,k,T.mark));
    vs.forEach((v,i)=>{if(i%2)v.g.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});v.g.position.set((i%5)*2,0,(i/5|0)*2);g.add(v.g);});const w=vs[0]&&new THREE.Mesh(new THREE.BoxGeometry(1,1,1),V.burnt);if(w){g.add(w);const I=new THREE.InstancedMesh(w.geometry,many(V.burnt),1);I.setMatrixAt(0,new THREE.Matrix4());I.castShadow=I.receiveShadow=true;g.add(I);}g.add(V.crate());for(const s of WEAPONS){const l=lookOf(s);if(l)g.add(shellBody(l));}g.add(V.shellMesh('shell'),V.shellMesh('miss'));this.paradeMore?.(g);this.nose?.();if(this.arrow)this.arrow.visible=true;g.traverse(o=>{o.frustumCulled=false;});g.position.set(p.x+16,p.y+1,p.z);this.scene.add(g);return()=>{this.scene.remove(g);for(const v of vs)v.dispose();};}
  // Who an enemy goes after. Battle overrides this once friendly tanks join.
  aimAt(u){return this.player;}
  routeDone(){return true;}
  // Seconds of quiet after a wave is beaten, and the most vehicles allowed on the move at once.
  breath(){return[12,9,6][save.level];}
  cap(){return[5,7,9][save.level];}
  // Smoke between a gun and its target holds its fire. Rockets and mortars shoot over it.
  blind(u,p){if(!this.smokes.length||u.air||u.type==='mortar'||u.type==='launcher')return;if(veiled(this,u,p)){u.cool=Math.max(u.cool,.7);u.err=1.4;if(!(u.vs>0)){this.say(u,u.ht+3,'Blinded','#e8eef0');}u.vs=3;}else u.vs=(u.vs||0)-.016;}
  field(f){f.t=0;this.fields.push(f);}
  say(o,dy,t,c='#fff',s=1){this.floats.push({x:o.x,y:o.y+dy,z:o.z||0,t,c,s,l:0});if(this.floats.length>14)this.floats.shift();}
  earn(n){this.score+=Math.round(n*this.lv.pay);}
  // ---- flight maths ----
  // Where (x,z) lies along and across a vehicle's hull.
  off(u,x,z){const dx=x-u.x;if(this.flat)return[dx,0];const dz=z-u.z,c=Math.cos(u.h),s=Math.sin(u.h);return[dx*c+dz*s,dz*c-dx*s];}
  muzzle(u,ax=u.ax,ay=u.ay,az=u.az){if(u===this.player&&u.v.gun2&&WEAPONS[this.w].hull)return big(u,ax,ay,az);const s=u.v.scale||1,h=u.v.mh?u.v.mh:u.type==='turret'?1:u.type==='boss'?5.35:u.type==='launcher'?2.6:2.2,l=(u.v.muzzle||1)*.9+(u.type==='boss'?2:.9),off=0,c=this.flat?u.face:Math.cos(u.h),q=this.flat?0:Math.sin(u.h);return[u.x+off*c+ax*l*s,u.y+h*s+ay*l*s,u.z+off*q+az*l*s];}
  fly(x,y,vx,vy,w,T=8,z=0,vz=0){const pts=[[x,y,z]],dt=.04,W=w.ray||!this.flat?0:this.wind*.55;if(w.ray){const l=Math.hypot(vx,vy,vz);vx*=90/l;vy*=90/l;vz*=90/l;T=1.7;}for(let t=0;t<T;t+=dt){vy-=G*w.g*dt;vx+=W*dt;x+=vx*dt;y+=vy*dt;z+=vz*dt;pts.push([x,y,z]);if(y<this.ter.at(x,z))return{pts,x,y,z,t,hit:true};if(this.world.hit(x,y,z+.01))return{pts,x,y,z,t,hit:true};if(x<-65||x>300)break;}return{pts,x,y,z,t:T};}
  lob(u,tx,ty,deg,w){const a=deg*PI/180,s=Math.sign(tx-u.x)||1,ax=Math.cos(a)*s,ay=Math.sin(a);let[mx,my]=this.muzzle(u,ax,ay),v=30;let dx=Math.abs(tx-mx);for(let i=0;i<4;i++){const d=dx*Math.tan(a)-(ty-my);if(d<=.5)return null;v=Math.sqrt(G*w.g*dx*dx/(2*Math.cos(a)**2*d));const T=dx/(v*Math.cos(a));dx=Math.max(2,Math.abs(tx-mx)-s*this.wind*.275*T*T);}return{ax,ay,v:Math.min(v,64),mx,my};}
  shoot(o,w,x,y,vx,vy,z=0,vz=0){if(this.shots.length>70)return;const look=w.rock||w.miss&&!w.text||w.bomb?null:lookOf(w),m=w.rock?rockMesh():look?shellBody(look):V.shellMesh(w.miss?'miss':'shell');m.scale.setScalar(w.rock?w.rock:w.small?1:w===E.boss||w.bomb?2.2:look?(w.text&&!w.type?1.35:.62)*(LOOK[look].size||1):1.2);this.scene.add(m);const p={look,o,w,x,y,z,vx,vy,vz,m,t:0,tr:0,pierce:w.pierce||0};this.shots.push(p);return p;}
  aimed(w){return{ax:Math.cos(this.ang),ay:Math.sin(this.ang),az:0,v:VMAX*w.v*(.25+.75*this.pow)};}
  fire(){const w=WEAPONS[this.w],p=this.player;if(this.reload>0){this.pending=true;return;}if(this.ammo[this.w]<=0){this.pick(0);return;}
    this.pending=false;this.ammo[this.w]--;this.reload=this.reloadMax=w.reload*Math.pow(.88,save.up.loader);const{ax,ay,az,v}=this.aimed(w),[x,y,z]=this.muzzle(p,ax,ay,az);p.ax=ax;p.ay=ay;p.az=az;
    if(w.ray)rail(this,x,y,z,ax,ay,az,p,w);else if(w.type==='can')canister(this,p,w,x,y,z,ax,ay,az,v);else this.shoot(p,w,x,y,ax*v,ay*v,z,az*v);this.last={ang:this.ang,pow:this.pow};this.shotsFired++;p.recoil=1;p.vx-=ax*3.3;p.vz-=az*3.3;this.shake=Math.max(this.shake,.5);this.kick=1;barrelBlast(this.fx,w.id,x,y,z,ax,ay,az,w.id==='nu'?1.7:1.05,.9,save.view===0||this.ctl.zoom?.45:1.3);this.rock(p,-ax,-az,w.id==='nu'?2:1.45);this.sfx.shot(x,1.15,z);launch(this.sfx,w.id,x,z,w.type);this.sfx.breech(this.reload);this.ui.rack();if(this.ammo[this.w]<=0){this.say(p,6,'Last round fired');this.pick(0);}}
  pick(i){if(this.ammo[i]>0){if(i!==this.w)this.prevW=this.w;this.w=i;this.ui.rack();this.sfx.load();this.ui.pop?.(i);}}
  // Step through every shell that still has rounds, in either direction.
  cycle(d){const n=WEAPONS.length;for(let k=1;k<n;k++){const i=((this.w+d*k)%n+n)%n;if(this.ammo[i]>0){this.pick(i);return;}}}
  swap(){const i=this.prevW??0;if(i!==this.w&&this.ammo[i]>0)this.pick(i);else if(this.w!==0)this.pick(0);}
  strikeAt(){return this.nearest(this.player.x+30);}
  strike(){if(this.charge<1||this.state!=='play')return;const t=this.strikeAt();if(!t)return;const[cx,cz]=this.flat?[1,0]:[Math.cos(this.ctl.cam),Math.sin(this.ctl.cam)];this.charge=0;this.say(t,8,'Air strike inbound','#fff',1.2);this.sfx.rocket(t.x);for(let i=0;i<7;i++)setTimeout(()=>{if(this.state==='play'){const k=(i-3)*5.2,x=t.x+k*cx,z=t.z+k*cz+(this.flat?0:rand(-3,3));this.shoot(this.player,E.bomb,x-26*cx,this.ter.at(x,z)+46,24*cx,-26,z-26*cz+rand(-1,1),24*cz);}},380+i*140);}
  nearest(x,max=1e9,fn,z=0){let b=null,d=max;for(const u of this.units)if(u.foe&&!u.dead&&(!fn||fn(u))){const k=Math.hypot(u.x-x,u.z-z);if(k<d){d=k;b=u;}}return b;}
  // ---- damage ----
  explode(x,y,z,w,o,direct){if(HIT[w.type]){HIT[w.type](this,x,y,z,o,w,direct);return;}if(LAND[w.id]&&w.text){const wt=this.map.water,gy=this.ter.at(x,z);if(!(wt&&gy<wt.y-1&&y<=wt.y+.4)){LAND[w.id](this,x,y,z,o,w,direct);return;}}const mine=o===this.player,mul=mine?1+.12*save.up.charge:1,R=w.R*(mine?1+.05*save.up.charge:1),g=this.ter.at(x,z),wat=this.map.water;
    if(wat&&y<=wat.y+.4&&g<wat.y-1){this.fx.splash(x,wat.y,z,R*.55);if(wat.lava)this.fx.explosion(x,wat.y,z,R*.7);this.sfx.boom(x,R*.6,z);return;}
    this.fx.explosion(x,y,z,R*(w.small?.85:1),{dirt:w.id==='mo'});this.sfx.boom(x,R,z);const dc=Math.hypot(x-this.cam.x,this.flat?0:z-this.cam.z);this.shake=Math.max(this.shake,clamp(R*.11*(1-dc/110),0,.9));if(R>=4.5)this.flash=Math.max(this.flash,clamp((R-3.5)*.05*(1-dc/90),0,.32));if(y-g<R*.6&&!w.small)this.ter.scorch?.(x,z,R*1.15,.55);
    if(y-g<R*.75){this.ter.crater(x,Math.min(y,g+.4),z,R,w.depth*clamp(1-(y-g)/R,.3,1));this.world.undermine(x,R*1.6,this.flat?undefined:z);}
    this.wear(x,y,z,w,o);this.world.hostile=!!o?.foe;this.world.blast(x,y,z,R*1.05,w.dmg*(w.id==='ap'?.9:1.75)*(w.id==='mo'?1.3:1)*mul,R/4.5);this.world.hostile=false;this.flora.blast(x,y,z,R,w.id==='fi');
    for(const u of[...this.units]){if(u.dead||w.bomb&&o&&!o.foe&&!u.foe)continue;const[al,ac]=this.off(u,x,z),dx=Math.max(0,Math.abs(al)-u.hl*.6),dy=Math.max(0,Math.abs(u.y+u.ht/2-y)-u.ht*.4),d=Math.hypot(dx,dy,Math.max(0,Math.abs(ac)-u.hw*.6)),L=R*1.35;let k=u===direct?1:d<L?(1-d/L)*.85:0;if(k<=0)continue;if(u===o)k*=.16;else if(o?.foe&&u.foe)k*=.35;else if(o&&!o.foe&&!u.foe)k*=u===this.player?.25:.35;const dm=w.dmg*k*mul*(o?.foe&&!u.foe?this.lv.dmg:1)*(w.type&&u.foe?softness(this,u):1);this.hurt(u,dm,o,false,x,y,z);if(!u.air){const L=Math.hypot(u.x-x,this.flat?0:u.z-z)||1;this.rock(u,(u.x-x)/L,this.flat?0:(u.z-z)/L,k*Math.min(1.7,R*.34)*(u.type==='boss'?.2:1));}if(!u.air&&u.type!=='boss'&&u.type!=='turret'){const L=Math.hypot(u.x-x,this.flat?0:u.z-z)||1;u.vx+=(u.x-x)/L*k*R*.7;if(!this.flat)u.vz+=(u.z-z)/L*k*R*.7;if(k>.45)u.vy+=k*R*.7;}}
    for(const s of this.silos)if(!s.dead&&Math.hypot(s.x-x,Math.max(0,Math.abs(s.y+2.5-y)-2.5),(s.z-z)*.8)<R*1.1+2.2){s.hp-=w.dmg;if(s.hp<=0&&!s.dead){s.dead=true;s.fuse=.08+Math.random()*.2;}}
    const nf=w.fires||(w.id==='fi'?11:0);for(let i=0;i<nf;i++){const a=i*2.4,r=1.35*Math.sqrt(i);this.fires.push(this.flat?{x:x+(i-(nf-1)/2)*1.25+rand(-.4,.4),z:rand(-1.6,1.6),l:rand(5,7.5),o}:{x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,l:rand(5,7.5),o});}}
  // A push at turret height sets the hull rocking on its springs. (dx,dz): which way the push goes.
  rock(u,dx,dz,k){const c=this.flat?u.face:Math.cos(u.h),s=this.flat?0:Math.sin(u.h);u.rkv=(u.rkv||0)-(dx*c+dz*s)*k;u.rrv=(u.rrv||0)+(dz*c-dx*s)*k*.8;}
  springs(dt){for(const u of this.units){if(!u.rkv&&!u.rk&&!u.rrv&&!u.rr)continue;for(let n=0;n<2;n++){const h=dt/2;u.rkv+=(-62*(u.rk||0)-3.6*u.rkv)*h;u.rk=clamp((u.rk||0)+u.rkv*h,-.17,.17);u.rrv+=(-62*(u.rr||0)-3.6*u.rrv)*h;u.rr=clamp((u.rr||0)+u.rrv*h,-.15,.15);}if(Math.abs(u.rk)+Math.abs(u.rkv)+Math.abs(u.rr)+Math.abs(u.rrv)<.002)u.rk=u.rkv=u.rr=u.rrv=0;}}
  // Which plate took the hit: front, right, rear, left or turret. Only for the damage picture; armor is still one number.
  plate(p,d,o,x,y,z){const Z=p.zones??=[1,1,1,1,1];let i=-1;if(x===undefined&&o&&o.x!==undefined){x=o.x;z=o.z;y=p.y+1;}if(x!==undefined){const[a,b]=this.flat?[(x-p.x)*p.face,0]:this.off(p,x,z);i=y>p.y+2.2&&Math.hypot(a,b)<3?4:Math.abs(b)>Math.abs(a)*.62?(b>0?1:3):a>0?0:2;}
    const k=d/p.max;if(i<0)for(let j=0;j<5;j++)Z[j]=Math.max(.04,Z[j]-k);else{Z[i]=Math.max(.04,Z[i]-k*1.9);for(let j=0;j<5;j++)if(j!==i)Z[j]=Math.max(.04,Z[j]-k*.45);(p.zf??=[0,0,0,0,0])[i]=1;if(d>3&&o?.x!==undefined&&o!==p)p.from={x:o.x,z:o.z,t:1.6};}
    if(d>3)this.sfx.hull(Math.min(1.3,d/14));}
  // Repairs lift every plate towards whole in step with the armor.
  mend(p,dt){const Z=p.zones??=[1,1,1,1,1];if(p.hpWas!==undefined&&p.hp>p.hpWas){const r=(p.hp-p.hpWas)/Math.max(1,p.max-p.hpWas);for(let j=0;j<5;j++)Z[j]+=(1-Z[j])*r;p.fixT=1.6;}p.hpWas=p.hp;if(p.zf)p.zf=p.zf.map(v=>Math.max(0,v-dt*1.6));p.fixT=Math.max(0,(p.fixT||0)-dt);if(p.from&&(p.from.t-=dt)<=0)p.from=null;
    const k=p.hp/p.max;if(!p.dead&&k<.5){if(Math.random()<dt*(k<.25?14:6))this.fx.smoke(p.x+rand(-1,1)-2*Math.cos(p.h),p.y+2,p.z+rand(-.6,.6)-2*Math.sin(p.h),k<.25?1.5:1,2.4,k<.25?.05:.2,.4,2.4);if(k<.25&&Math.random()<dt*7)this.fx.flame(p.x-2.2*Math.cos(p.h)+rand(-.5,.5),p.y+1.9,p.z-2.2*Math.sin(p.h)+rand(-.5,.5),.8);if(k<.25)this.sfx.warnTone();}}
  hurt(u,d,o,crush,x,y,z){if(u.dead||this.state==='menu')return;if(u.frz>0&&u.type!=='boss')d*=2;
    if(u.type==='boss'){const lx=this.flat?((x??u.x)-u.x)*u.face:this.off(u,x??u.x,z??u.z)[0],[bx,bz]=this.flat?[u.face,0]:[Math.cos(u.h),Math.sin(u.h)];if(!crush&&y>u.y+4.9&&lx>-1.5&&u.cannon>0){u.cannon-=d;d*=.25;if(u.cannon<=0){this.say(u,11,'Cannon destroyed','#ffd0c0',1.3);this.fx.explosion(u.x+4*bx,u.y+6,u.z+4*bz+1,5);this.sfx.boom(u.x,6);u.v.barrel.rotation.z=-.35;}}
      else if(!crush&&y>u.y+4.9&&u.rackHp>0){u.rackHp-=d;d*=.25;if(u.rackHp<=0){this.say(u,11,'Radio mast down','#ffd0c0',1.3);this.fx.explosion(u.x-3*bx,u.y+7,u.z-3*bz+1,5);this.sfx.boom(u.x,6);u.v.rackM.forEach(m=>m.material=V.burnt);}}
      else if(u.cannon>0||u.rackHp>0)d*=.6;}
    if(o===this.player&&u.foe){this.charge=Math.min(1,this.charge+d/330);if(d>6)this.say(u,u.ht+rand(1.2,2.2),Math.round(d),'#fff',clamp(.75+d/90,.8,1.5));}
    if(u===this.player&&d>1){this.hurtK=Math.min(1,(this.hurtK||0)+d/28);}if(u===this.player&&d>0)this.plate(u,d,o,x,y,z);
    u.hp-=d;u.flash=1;u.hitAt=this.time;if(u.hp<=0)this.kill(u,o);}
  kill(u,o){u.dead=true;u.hp=0;const y=u.y+u.ht*.4;this.fx.explosion(u.x,y,u.z+.5,u.type==='boss'?10:u.type==='drone'?1.7:u.type==='buggy'?3:u.type==='moto'?2.1:4.4);this.sfx.boom(u.x,u.type==='boss'?11:4.6,u.z);if(u.type!=='drone')this.fx.debris?.(u.x,y,u.z,u.type==='boss'?3:1);this.shake=Math.max(this.shake,.35);
    if(u.foe){this.kills++;this.earn(u.pay);this.say(u,u.ht+3,'+'+Math.round(u.pay*this.lv.pay),'#ffcf9f',1.15);}
    if(u.type==='boss')for(let i=0;i<9;i++)setTimeout(()=>{if(this.map&&this.state!=='menu'){const x=u.x+rand(-7,7);this.fx.explosion(x,u.y+rand(1,7),u.z+rand(-2,3),rand(4,7));this.sfx.boom(x,6);this.shake=.7;}},200+i*230);
    this.units=this.units.filter(q=>q!==u);
    if(u.type==='drone'){u.v.dispose();return;}
    u.v.burn();const w={v:u.v,x:u.x,y:u.y,z:u.z,h:u.h,roll:u.roll,vz:u.air?u.vz*.7:0,vy:u.air?1:0,vx:u.air?u.vx*.7:0,air:u.air,pitch:u.pitch,l:u.type==='boss'?999:rand(14,24),yaw:u.yaw,big:u.type==='boss'?3:1};this.wrecks.push(w);if(u.v.disc)u.v.disc.visible=false;
    // Turrets blow off.
    if(u.v.turret&&!u.air&&u.type!=='boss'&&Math.random()<.75){const t=u.v.turret;this.scene.attach(t);w.t={m:t,vx:rand(-4,4),vy:rand(9,15),vz:rand(-1,2),w:rand(-5,5)};}
    if(this.wrecks.length>40){const q=this.wrecks.shift();q.v.dispose();if(q.t)this.scene.remove(q.t.m);}}
  // ---- movement ----
  pose(u,dt){const g=u.v.g;g.position.set(u.x,u.y,0);const ty=u.face>0?0:PI;u.yaw=dt?damp(u.yaw,ty,u.air?3:5,dt):ty;g.rotation.set(0,u.yaw,u.pitch+(u.rk||0));
    if(u.v.turret&&!u.v.rackOnly){const af=u.ax>=0?0:PI;u.ty=u.ty===undefined?af:damp(u.ty,af,8,dt);u.v.turret.rotation.y=u.ty-u.yaw;const el=Math.asin(clamp(u.ay,-1,1)),hp=u.pitch*(u.ax>=0?1:-1);if(!(u.type==='boss'&&u.cannon<=0))u.v.barrel.rotation.z=dt?damp(u.v.barrel.rotation.z,el-hp,12,dt):el-hp;u.recoil=Math.max(0,u.recoil-dt*3);const b=u.v.barrel;b.userData.x??=b.position.x;b.position.x=b.userData.x-u.recoil*u.recoil*.5;}}
  drive(u,want,dt){const acc=u.type==='player'?3.2:2.2;const f=this.world.floor(u.x+u.hl*.6,u.y),b=this.world.floor(u.x-u.hl*.6,u.y),c=this.world.floor(u.x,u.y);const slope=(f-b)/(u.hl*1.2);
    const sp=u.speed*(u.slow>0?.35:1)*clamp(1-slope*Math.sign(want)*.95,.32,1.2);u.slow-=dt;const grounded=u.y<=c+.25;u.vx=grounded?damp(u.vx,want*sp,acc,dt):u.vx;const nx=clamp(u.x+u.vx*dt,u===this.player?8:-60,u===this.player?(this.map.playerMax&&!this.endless?this.map.playerMax:236):262);const d=nx-u.x;u.x=nx;
    if(Math.abs(d)>.001){u.v.roll(d*u.face);if(Math.random()<Math.abs(u.vx)*dt*2.2)this.fx.dust(u.x-u.hl*u.face*.8,u.y+.3,rand(-1,2.4),1.2+Math.abs(u.vx)*.06);this.flora.ram(u.x+u.face*u.hl*.7,1.6);this.ram(u,Math.sign(d));}
    const gy=Math.max(c,(f+b)/2-.4);if(u.y>gy+.12||u.vy>0){u.fall=Math.max(u.fall,u.y);u.vy-=G*1.5*dt;u.y+=u.vy*dt;if(u.y<=gy){const h=u.fall-gy;u.y=gy;u.vy=0;u.fall=-99;if(h>6.5||u.type==='turret'&&h>1.6){this.hurt(u,u.type==='turret'?300:(h-5)*16,u.foe?this.player:null,true);}if(h>1.5){for(let i=0;i<7;i++)this.fx.dust(u.x+rand(-3,3),gy+.3,rand(0,2),2);this.shake=Math.max(this.shake,.12);}}}else{u.y=damp(u.y,gy,16,dt);u.vy=0;u.fall=-99;}
    const w=this.map.water;if(w&&u.y<w.y-1&&!u.dead&&this.ter.start(u.x)<w.y-1)this.hurt(u,400,u.foe?this.player:null,true);
    u.pitch=damp(u.pitch,Math.atan(slope),9,dt);}
  // Tracked vehicles drive straight through walls, at a price in speed.
  ram(u,s){if(!s||u.type==='turret'||this.time-(u.rt||0)<.05)return;u.rt=this.time;const x=u.x+s*(u.hl-.2),W=this.world,hz=u.type==='boss'?4:1.9;let n=0;for(const t of W.list){if(x<t.x-1||x>t.x+t.nx+1)continue;const v=new THREE.Vector3(),w=new THREE.Vector3();for(let ix=Math.floor(x-t.x-.6);ix<=Math.floor(x-t.x+.6);ix++)for(let iy=Math.max(0,Math.ceil(u.y+1.16-t.y-1));iy<u.y+u.ht-t.y;iy++)for(let iz=Math.floor(-hz-t.z);iz<=hz-t.z;iz++){const i=t.idx(ix,iy,iz);if(i<0||!t.c[i]||t.y+iy+1<=u.y+1.16)continue;v.set(s*rand(2,6),rand(0,3),rand(-2,3));w.set(rand(-4,4),rand(-3,3),rand(-4,4));t.eject(i,ix,iy,iz,v,w,0,rand(.5,.9));n++;}
      if(n){t.edges(x-t.x,u.y+2-t.y,t.nz/2,4);t.recheck=t.recheck>0?t.recheck:.25;}}
    if(n){u.slow=u.type==='boss'?.1:.35;this.sfx.rubble(.7);this.shake=Math.max(this.shake,.1);for(let i=0;i<4;i++)this.fx.dust(x,u.y+rand(1,3),rand(0,2),2.4);}}
  mg(u,t,d,dmg){const f=this.flat?u.face:Math.cos(u.h),[x,y]=u===this.player?[u.x-.4,u.y+3.3]:[u.x+f*.9,u.y+(u.v.mh?u.v.mh*u.v.scale:2.2)],e=rand(-1,1);this.tracers.push({x0:x,y0:y,z0:u.z,x1:t.x+e,y1:t.y+t.ht*.5+rand(-.5,.7),z1:t.z,l:0});this.sfx.mg(x,u.z);this.fx.light(x,y,u.z,40);this.hurt(t,dmg,u===this.player?null:u);if(Math.random()<.5)this.fx.spark(t.x+e,t.y+t.ht*.5,t.z+1,2,7,.9);if(t.dead&&u===this.player)this.charge=Math.min(1,this.charge+.03);}
  enemyFire(u,w,tx,ty,deg,spread,tz=0){const e=spread*this.lv.aim*u.err,a=this.lob(u,tx+rand(-e,e),ty,deg,w);if(!a)return false;u.ax=a.ax;u.ay=a.ay;const sh=this.shoot(u,w,a.mx,a.my,a.ax*a.v,a.ay*a.v),f=this.fly(a.mx,a.my,a.ax*a.v,a.ay*a.v,w,9);if(sh&&tz)sh.vz=tz/(Math.abs(tx-a.mx)/Math.max(1,Math.abs(a.ax*a.v)));if(f.hit)this.marks.push({x:f.x,y:f.y,l:f.t,T:f.t,R:w.R});u.recoil=1;u.err=Math.max(.4,u.err*.82);this.fx.muzzle(a.mx,a.my,a.ax,a.ay,w.miss?.6:u.type==='boss'?2:1);w.miss?this.sfx.rocket(u.x):this.sfx.shot(u.x,.7);return true;}
  think(u,dt){const p=this.aimAt(u),d=p.x-u.x,ad=Math.abs(d),s=Math.sign(d);u.cool-=dt;this.blind(u,p);let tx=p.x+p.vx*rand(.4,1.4),ty=p.y+1,tz=0;
    if(this.holding&&u.ph>2.2){tx=this.relay.x+this.relay.nx/2+rand(-4,4);ty=this.relay.y+2;tz=-4;}
    if(u.air)return this.stuka(u,dt,this.bombAt(u,p));
    if(u.type==='drone')return this.creep(u,dt,p);if(u.run&&this.slipped(u))return;
    let want=0;const ahead=u.x+s*(u.hl+3.5),drop=this.world.floor(u.x,u.y)-this.world.floor(ahead,u.y)>5;
    if(u.type==='buggy'){if(ad>u.range)want=s;else if(u.st>0)want=u.sd;else if(Math.random()<dt*.6){u.st=rand(.8,1.8);u.sd=pick([-1,1]);}u.st-=dt;u.ax=s*.99;u.ay=clamp((p.y-u.y)/20,-.3,.5);if(ad<30){if(u.cool<=0){u.burst=(u.burst??9)-1;u.cool=u.burst>0?.09:rand(1.3,2.4);if(u.burst<=0)u.burst=9;this.mg(u,p,ad,.75*this.lv.dmg);}}}
    else if(u.type==='boss'){want=ad>u.range?s*1:ad<Math.min(26,u.range-8)?-s*.4:0;if(u.x-p.x<-4)want=-1;
      if(u.cannon>0){if(u.cool<=0){u.burst=(u.burst??3)-1;this.enemyFire(u,E.boss,tx,ty,rand(26,42),9);u.cool=u.burst>0?.6:rand(4,5.4);if(u.burst<=0)u.burst=3;}}
      if((u.cool2-=dt)<=0){this.barrage(u,p);}
      if(u.cannon<=0&&u.rackHp<=0&&ad<34&&Math.random()<dt*9)this.mg(u,p,ad,1.1*this.lv.dmg);if(Math.random()<dt*9)this.fx.smoke(u.x-6.6*u.face,u.y+7.4,-1.2,1.2,3,.05,.5,3.5);if(u.hp<u.max*.5&&Math.random()<dt*14)this.fx.flame(u.x+rand(-6,4),u.y+rand(4,6.5),2,1.3);}
    else{const far=u.type==='mortar'||u.type==='turret'||u.type==='launcher';if(u.speed){want=ad>u.range?s:ad<u.range*.45?-s:0;}
      if(this.map.goal==='bridge'&&!this.endless&&u.x>108&&!this.cut||u.run)want=-1;
      const k=u.type==='heavy'?E.heavy:u.type==='mortar'?E.mortar:u.type==='launcher'?E.salvo:E.shell;const max=u.type==='launcher'?105:u.type==='turret'?84:u.type==='mortar'?112:78,reach=Math.min(max,this.near<1?this.viewW-14:max);
      if(u.type!=='truck'&&ad<reach&&u.cool<=0){const deg=u.type==='mortar'||u.type==='launcher'?rand(58,70):rand(30,48);this.enemyFire(u,this.load1(k,u),tx,ty,deg,u.type==='mortar'?10:u.type==='launcher'?11:8,tz);const n=u.type==='mortar'||u.type==='launcher'?3:u.type==='heavy'?2:1;u.burst=(u.burst??n)-1;u.cool=u.burst>0?.45:(u.type==='launcher'?9:u.type==='heavy'?6:u.type==='turret'?7:5.6)+rand(0,1.6);if(u.burst<=0)u.burst=n;}
      else if(u.cool>1.2){const a=u.type==='mortar'||u.type==='launcher'?1:.5;u.ax=damp(u.ax,s*Math.cos(a),3,dt);u.ay=damp(u.ay,Math.sin(a),3,dt);}}
    if(drop&&want===s&&!u.run&&!(u.type==='buggy'&&this.bridge&&!this.cut))want=0;
    // Keep some room between friends.
    for(const q of this.units)if(q!==u&&q.foe&&!q.air&&Math.abs(q.x-u.x)<u.hl+q.hl&&Math.sign(q.x-u.x)===Math.sign(want)&&q.type!=='turret')want*=.15;
    if(want)u.face=Math.sign(want)===s||u.type==='boss'?s:-Math.sign(-want)||s;else u.face=s;if(u.type==='boss')u.face=-1;
    this.drive(u,want,dt);if(!u.dead)this.pose(u,dt);}
  // While its mast stands, the Maus calls in artillery: shells fall from off the map, with the rings showing where.
  barrage(u,p){u.cool2=u.rackHp>0?rand(9,11):11;if(u.rackHp<=0)return;this.sfx.radio?.();for(let i=0;i<8;i++)setTimeout(()=>{if(u.dead||u.rackHp<=0||this.state!=='play')return;const X=p.x+(this.flat?(i-3.5)*4.6+rand(-1,1):rand(-14,14)),Z=this.flat?0:p.z+rand(-14,14),y=this.ter.at(X,Z),h=62,vy=-14,T=(Math.sqrt(vy*vy+2*G*h)+vy)/G,vx=u.x>p.x?-9:9;this.shoot(u,{...E.salvo,miss:0,bomb:1},X-vx*T,y+h,vx,vy,Z,0);this.marks.push({x:X,y,z:Z,l:T,T,R:3});if(i%3===0)this.sfx.whistle(X,Z,T);},i*190);}
  // A dive bomber: it runs in, picks a spot, dives with its siren going, lets go of two bombs and circles back for more.
  stuka(u,dt,p){const flat=this.flat,sp=27;u.v.rotor.rotation.x+=dt*40;let dx=p.x-u.x,dz=flat?0:p.z-u.z,d=Math.hypot(dx,dz)||1,to=flat?(dx>=0?0:PI):Math.atan2(dz,dx);u.mode??='in';u.mt=(u.mt||0)-dt;
    if(u.fh===undefined)u.fh=to;const g=Math.max(this.ter.at(u.x,u.z),this.ter.at(u.x+Math.cos(u.fh)*14,u.z+Math.sin(u.fh)*14));let want=g+24;
    if(u.mode==='in'){if(d<62&&Math.cos(to-u.fh)>.93){u.mode='dive';const T=(d-6)/sp;u.aim={x:p.x+p.vx*T*.6+rand(-2.5,2.5)*this.lv.aim,z:flat?0:p.z+p.vz*T*.6+rand(-2.5,2.5)*this.lv.aim,n:0};u.aim.y=this.ter.at(u.aim.x,u.aim.z);const l=(Math.hypot(u.aim.x-u.x,u.aim.z-u.z))/sp;for(const k of[0,5])this.marks.push({x:u.aim.x+Math.cos(to)*k,y:u.aim.y,z:flat?0:u.aim.z+Math.sin(to)*k,l:l+k/sp+.05,T:l+k/sp,R:3.6});this.sfx.dive?.(u.x,u.z,l);}}
    else if(u.mode==='dive'){dx=u.aim.x-u.x;dz=u.aim.z-u.z;d=Math.hypot(dx,dz);to=flat?u.fh:Math.atan2(dz,dx);want=u.aim.y+8+d*.27;const h=u.y-1-u.aim.y,tf=Math.sqrt(2*Math.max(1,h)/G);
      if(d<=sp*tf+.6||Math.cos((flat?(dx>=0?0:PI):to)-u.fh)<0){const c=Math.cos(u.fh),s=flat?0:Math.sin(u.fh);for(const k of[0,5])this.shoot(u,E.stuka,u.x+c*k,u.y-1,c*sp,0,u.z+s*k,s*sp);u.mode='out';u.mt=(u.runs=(u.runs||0)+1)>3?99:rand(3.4,5);}}
    else{to=u.fh;want=g+22;if(u.mt<=0)u.mode='in';else if(u.runs>3&&d>125){u.dead=true;this.units=this.units.filter(q=>q!==u);u.v.dispose();this.ui.toast(u.name+' out of bombs. It has turned for home.');return;}}
    if(flat){if(u.mode==='in'&&to!==u.fh)u.fh=to;}else if(u.mode!=='out'){const w=Math.atan2(Math.sin(to-u.fh),Math.cos(to-u.fh)),t=clamp(w*2.2,-1,1)*(u.mode==='dive'?.8:1.05);u.fh+=t*dt;u.roll=damp(u.roll,t*.75,3,dt);}else u.roll=damp(u.roll,0,3,dt);
    const vy=clamp((want-u.y)*1.6,-13,11);u.vy=damp(u.vy||0,vy,3,dt);u.vx=Math.cos(u.fh)*sp;u.vz=flat?0:Math.sin(u.fh)*sp;u.x+=u.vx*dt;u.z+=u.vz*dt;u.y+=u.vy*dt;u.h=u.fh;u.face=Math.cos(u.fh)>=0?1:-1;u.pitch=damp(u.pitch,Math.atan2(u.vy,sp),4,dt);
    if(u.y<g+2.5)u.y=g+2.5;this.pose(u,dt);}
  // A tracked mine crawls straight at you and goes off when it gets there.
  creep(u,dt,p){const dx=p.x-u.x,d=Math.hypot(dx,this.flat?0:p.z-u.z);if(this.flat){u.face=Math.sign(dx)||1;this.drive(u,u.face,dt);}else this.drive(u,1,dt,this.steer(u,Math.atan2(p.z-u.z,dx),dt));if(u.dead)return;if(d<3.6&&Math.abs(p.y-u.y)<4){this.explode(u.x,u.y+.6,u.z,{R:3.6,depth:1.2,dmg:17},u);if(!u.dead){u.pay=0;this.kill(u);}return;}this.pose(u,dt);}
  // Frozen, shut down or in the grip of a strange shell: physics only.
  stunned(u,dt){const f=u.frz>0;u.frz=(u.frz||0)-dt;u.emp=(u.emp||0)-dt;const held=u.hold>0;u.hold=(u.hold||0)-dt;if(f&&u.frz<=0)freeze(u,false);if(u.emp>0&&Math.random()<dt*5)this.fx.spark(u.x+rand(-u.hl,u.hl)*.6,u.y+rand(u.ht),u.z+1,3,6,.8);
    if(u.air){if(!held){u.vy=(u.vy||0)-G*dt;u.y+=u.vy*dt;u.x+=u.vx*dt;u.z+=u.vz*dt;u.pitch+=dt*.8;const g=this.world.floor(u.x,u.y+1,u.z);if(u.y<=g+.3){this.explode(u.x,g,u.z,{R:4,depth:1.6,dmg:40},this.player);if(!u.dead)this.kill(u,this.player);return;}}}
    else if(u.type==='boss'){this.drive(u,0,dt);}else{const tilt=u.pitch;this.drive(u,0,dt);if(held&&!u.dead)u.pitch=tilt;}
    if(!u.dead)this.pose(u,dt);}
  // ---- waves ----
  spawnWave(list){const p=this.player;for(const[type,n,at]of list)for(let i=0;i<n;i++){let x=at?p.x+(at-p.x)*this.near+i*9:p.x+Math.max(this.viewW+4,102*this.near)+rand(0,14)+i*9;if(this.map.goal==='bridge'&&!this.endless&&!at)x=205+i*10+rand(6);if(x>250)x=Math.max(p.x+70,250)+i*3;if(!at&&!this.map.span&&(p.x>150&&this.map.goal!=='bridge'||this.waveI>2&&Math.random()<.18&&p.x>95))x=p.x-Math.max(this.viewW+4,100*this.near)-i*8;this.foe(type,clamp(x,-55,262));}if(this.waveI>0){this.sfx.alarm();if(p.hp<p.max){const r=Math.min(18,p.max-p.hp);p.hp+=r;this.say(p,6,'Field repair +'+Math.ceil(r),'#d8f0c0',1.1);}}}
  endlessWave(n){let b=2.4+n*1.7;const cost={moto:.8,buggy:1,drone:.7,tank:2,mortar:2,heli:3,heavy:4.2,boss:16},o=[];if(n&&n%8===0&&!this.map.them.none?.includes('boss')){o.push(['boss',1]);b-=10;}const k=['buggy','moto','tank'];if(n>1)k.push('drone','mortar');if(n>2)k.push('heli');if(n>3)k.push('heavy');for(const t of this.map.them.none||[])if(k.includes(t))k.splice(k.indexOf(t),1);while(b>.6&&o.length<9){const t=pick(k);if(cost[t]>b+.5)continue;o.push([t,1]);b-=cost[t];}return o;}
  progress(dt){let live=this.fighting,mob=live.filter(u=>u.speed),m=this.map,W=this.W||m.waves;this.waveT-=dt;
    if(m.goal==='bridge'&&!this.endless&&!this.cut){const b=this.bridge;for(let x=1;x<b.nx-1;x++)if(![2,3].some(z=>b.c[b.idx(x,b.ny-1,z)])){this.cut=true;this.earn(80);this.say({x:b.x+18,y:b.y+b.ny},4,'Bridge down','#ffd0c0',1.7);this.ui.toast('Bridge down. They are coming around behind you.');for(const[t,x]of[['tank',-14],['buggy',-28],['tank',-46]])this.arrive&&this.player.x<112?this.arrive(t,'behind'):this.foe(t,x);this.foe('heli',220);break;}}
    if(this.endless){if(mob.length===0&&this.t>3&&this.waveT>this.breath())this.waveT=this.breath();if(this.waveT<=0){if(mob.length>=this.cap())this.waveT=4;else{this.waveI++;this.spawnWave(this.endlessWave(this.waveI));this.waveT=48;this.ui.toast('Wave '+this.waveI);}}return;}
    // On the way to a place you have to hold, the big attack waits until you are there.
    if(this.arrived===false)this.waveT=Math.max(this.waveT,3);else if(this.arrived&&!this.wasThere&&m.lead){this.wasThere=true;if(m.goal==='block'){this.due=0;this.waveT=6;}}
    const can=!(m.goal==='bridge'&&this.cut)&&this.arrived!==false,hold=this.holding;
    // Take and hold: the clock starts once the last checkpoint is yours.
    if((m.goal==='hold'||m.goal==='defend'&&m.lead)&&this.heldAt===undefined&&this.routeDone()){this.heldAt=this.t;this.waveT=Math.min(this.waveT,5);this.due=0;this.sfx.radio();this.ui.toast(m.taken);}
    if(m.goal==='hold'&&hold&&!this.halfway&&this.t-this.heldAt>m.time*.5){this.halfway=true;this.sfx.radio();this.ui.toast('The first reinforcements are here');this.ally(this.player.x-14,(this.player.z||0)+4);}
    // Pace: a short breather once a wave is beaten, and never more than a handful of vehicles on the move at once.
    if(can&&this.waveI>0&&!hold&&mob.length<=1&&!this.hush){this.hush=true;this.waveT=Math.min(this.waveT,this.breath()*rand(.5,2.6));}
    // Every checkpoint you pass lets another group loose, ready or not. Rush past several and they all come at once.
    // They hold back while the field is already full, and you hear them coming first.
    const most=[9,11,13][save.level];if(can&&this.due>0&&this.waveI>0&&live.length<most&&this.waveT>1.2){this.due--;this.waveT=rand(.4,1.2);this.rushed=true;}
    if(can&&this.waveT<=0&&(mob.length>=this.cap()+(this.rushed?3:0)||this.waveI>0&&live.length>=most))this.waveT=3;
    else if(can&&this.waveT<=0&&this.waveI>0&&!this.warned&&(this.waveI<W.length||m.goal&&!['block','boss','defend','column','hunt','tally'].includes(m.goal))){this.warned=true;this.waveT=4.5;this.sfx.radio();this.ui.toast(this.waveI===W.length-1&&!m.goal?'Everything they have left is on its way':pick(['Engines ahead. The next group is close.','Dust on the horizon. Get ready.','The scouts report more of them coming.']));}
    else if(can&&this.waveT<=0){if(this.waveI<W.length||m.goal==='launchers'||m.goal==='through'||hold||m.goal==='hold'||m.goal==='bridge'){this.spawnWave(this.waveI<W.length?W[this.waveI]:[[pick(['tank','mortar','heli'].filter(t=>!m.them.none?.includes(t))),1],['buggy',1]]);if(this.waveI>0&&!this.warned)this.ui.toast(pick(['Enemy reinforcements','Here they come','More tracks on the move','They have found us']));this.waveI++;this.hush=this.rushed=this.warned=false;const armed=this.arm?.()??62;this.waveT=hold?(m.pace||32)*rand(.7,1.3):m.goal==='through'?Math.min(armed,rand(22,40)):armed;}else if(this.rushed){this.rushed=false;this.waveT=62;this.surprise?.(this.player.x+44,this.player.z,1+save.level,'More of them, straight ahead!');}}
    live=this.fighting;let won=false;if(!m.goal)won=this.waveI>=W.length&&live.length===0&&this.routeDone();else if(m.goal==='bridge')won=this.cut&&!live.some(u=>u.x<112||u.air);else if(m.goal==='launchers')won=!live.some(u=>u.goal)&&this.routeDone();else if(m.goal==='defend')won=m.lead?this.heldAt!==undefined&&this.t-this.heldAt>=m.time:this.t>=m.time;else if(m.goal==='hold')won=this.heldAt!==undefined&&this.t-this.heldAt>=m.time;else if(m.goal==='through')won=this.routeDone();else if(m.goal==='block')won=this.waveI>=W.length&&!live.some(u=>u.speed);else if(m.goal==='boss')won=this.waveI>=W.length&&!live.some(u=>u.type==='boss');
    if(won)this.finish(true);else if(hold&&this.guardK<=0){this.finish(false,m.guard?.lost||'The radio post fell.');if(m.guard?.blow)this.blow();}else if(m.goal==='through'&&this.t>m.time){this.finish(false,m.late);if(m.blow)this.blow();}else if(m.goal==='block'&&this.past>=m.let)this.finish(false,m.late);}
  // Enemies that count towards finishing a fight: not the ones still in hiding, nor trucks running away.
  get fighting(){return this.units.filter(u=>u.foe&&!u.wait&&!u.flee);}
  // ---- goals ----
  // True while there is something to protect.
  get holding(){const g=this.map.goal;return!!this.relay&&!this.endless&&(g==='defend'&&!this.map.lead||(g==='hold'||g==='defend')&&this.heldAt!==undefined);}
  // How much of it is left, 1 to 0: enemy hits wear it down, and so does losing its walls.
  get guardK(){const r=this.relay,f=this.map.guard?.low||.45;return Math.min(clamp((r.health-f)/((r.k0??=r.health)-f)),clamp(1-(r.worn||0)/(this.map.guard?.hp||600)));}
  wear(x,y,z,w,o){const r=this.relay;if(!o?.foe||!this.holding)return;const d=Math.hypot(Math.max(r.x-x,0,x-r.x-r.nx),Math.max(r.y-y,0,y-r.y-r.ny),this.flat?0:Math.max(r.z-z,0,z-r.z-r.nz));if(d<w.R)r.worn=(r.worn||0)+w.dmg*(1-d/w.R*.6);}
  // The same shell from a smaller gun hits less hard.
  load1(w,u){const k=u.dm??1;return k===1?w:(u.shell??={})[w.dmg]??=({...w,dmg:w.dmg*k,R:w.R*(k<.6?.75:1),depth:w.depth*(k<.6?.6:1)});}
  bombAt(u,p){if(!this.holding||u.ph<2)return p;const r=this.relay;return{x:r.x+r.nx*(.2+.6*((u.ph*7)%1)),y:r.top,z:r.z+r.nz/2,vx:0,vz:0};}
  // Something meant to be stopped has reached our end of the road.
  // Only one that has driven in from far off counts. One that starts on your side of the road block stands and fights.
  slipped(u){u.far??=u.x>45;if(!u.far)u.run=false;if(u.x>9||u.dead||!u.run)return false;this.past=(this.past||0)+1;u.dead=true;this.units=this.units.filter(q=>q!==u);u.v.dispose();this.sfx.alarm();this.ui.toast(`${u.name} got past you. ${Math.max(0,this.map.let-this.past)} more and the road is lost.`);return true;}
  // The charges under a bridge go off, one span after another.
  blow(){const b=this.bridge;if(!b)return;for(let i=0;i<b.hp.length;i++)b.hp[i]=Math.min(b.hp[i],120);for(let i=0;i<7;i++)setTimeout(()=>{const x=b.x+b.nx*(.15+i*.115),y=b.top-3;this.world.hostile=true;this.world.blast(x,y,b.z+b.nz/2,5,900,2);this.fx.explosion(x,y,b.z+b.nz/2,6);this.sfx.boom(x,6,0);this.shake=1;},i*170);}
  objective(){const m=this.map,live=this.units.filter(u=>u.foe);if(this.endless)return['Endless, wave '+Math.max(1,this.waveI),null];if(m.goal==='bridge')return this.cut?['Clear your side: '+live.filter(u=>u.x<112||u.air).length+' left',1]:['Drop the bridge',1-this.bridge.health<.005?0:clamp((1-this.bridge.health)*4,0,.95)];if(m.goal==='launchers'){const n=live.filter(u=>u.goal).length;return[n?`${m.launchSay||'Rocket batteries'} left: ${n}`:m.take||'Take the far slope',1-n/Math.max(1,(m.launchers||[]).length)];}
    const clock=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
    if(this.holding){const h=this.guardK;return[`Hold ${clock(m.time-this.t+(this.heldAt||0))}, ${m.guard?.name||'radio post'} ${Math.round(h*100)}%`,h];}
    if(m.goal==='hold'||this.arrived===false)return[m.take,this.cpI/Math.max(1,this.cps.length)];if(m.goal==='through')return[`${m.through} ${clock(m.time-this.t)}`,clamp(1-this.t/m.time)];
    if(m.goal==='block')return[`${m.block}: ${this.past||0} of ${m.let} got past`,1-(this.past||0)/m.let];
    const b=live.find(u=>u.type==='boss');if(m.goal==='boss')return b?['Stop the Maus',b.hp/b.max]:['Break the escort',this.waveI/(this.W||m.waves).length];return[`Wave ${Math.max(1,Math.min(this.waveI,(this.W||m.waves).length))} of ${(this.W||m.waves).length}, ${live.length} hostile`,(this.waveI-1+(live.length?0:1))/(this.W||m.waves).length];}
  finish(win,why=''){if(this.state!=='play')return;this.state='end';this.endT=win?2.6:2.2;const p=this.player,hp=p&&!p.dead?p.hp/p.max:0,st=win?1+(hp>.5)+(this.t<this.par()):0;const bonus=win?Math.round((60+st*30)*this.lv.pay):0;this.score+=bonus;save.salvage+=this.score;const xp0=save.xp;save.xp+=this.score;const id=this.map.id;
    if(this.map.made);else if(!this.endless&&win)save.stars[id]=Math.max(save.stars[id]||0,st);if(this.endless&&!this.map.made)save.best[id]=Math.max(save.best[id]||0,this.waveI);store();this.result={win,why,st,bonus,hp,t:this.t,score:this.score,kills:this.kills,acc:this.shotsFired?Math.min(1,this.hits/this.shotsFired):0,collapses:this.collapses,wave:this.waveI,endless:this.endless,xp0,bonus:this.bonus?.done?this.bonus.t:''};win?this.sfx.win():this.sfx.lose();}
  par(){return this.map.par;}
  // ---- frame ----
  control(p,dt){if(this.input.aim||this.keyShow>0){p.ax=Math.cos(this.ang);p.ay=Math.sin(this.ang);}const dir=this.input.dir;if(dir)p.face=dir;this.drive(p,dir,dt);}
  step(dt){this.time+=dt;const p=this.player;
    if(this.state==='play'){this.t+=dt;
      this.windT-=dt;if(this.windT<0){this.windT=rand(9,16);this.windTo=rand(...this.map.wind);}
      this.wind=damp(this.wind,this.windTo??0,.4,dt);
      this.reload-=dt;if(this.reload<=0&&this.pending)this.fire();
      this.springs(dt);this.control(p,dt);if(!p.dead)this.pose(p,dt);this.mend(p,dt);this.flyby(p);
      if((this.mgT=(this.mgT||0)-dt)<=0&&!p.dead){let t=null,bd=27;for(const u of this.units)if(u.foe){const d=Math.hypot(u.x-p.x,(u.y-p.y)*.8,u.z-p.z)-(u.type==='drone'?9:0);if(d<bd){bd=d;t=u;}}if(t){this.mg(p,t,bd,(t.type==='drone'||t.type==='buggy'||t.type==='moto'?1.7:.55)*(1+.55*save.up.roof));this.mgT=.1;}else this.mgT=.25;}
      for(const u of[...this.units])if(u.foe&&!u.dead){if(u.frz>0||u.emp>0||u.hold>0)this.stunned(u,dt);else this.think(u,dt);}
      if((this.supply-=dt)<=0){this.supply=rand(30,40);const[x,z]=this.dropAt(p),g=V.crate();g.position.set(x,this.ter.at(x,z)+44,z);this.scene.add(g);this.crates.push({g,x,z,y:g.position.y});this.ui.toast('Supply drop incoming');}
      if(p.dead)this.finish(this.map.goal==='x','Your tank was destroyed.');else this.progress(dt);
    }else if(this.state==='end'){for(const u of this.units)if(!u.air)this.drive(u,0,dt);if(this.endT>0&&(this.endT-=dt)<=0)this.ui.results(this.result);}
    this.updateShots(dt);this.updateBits(dt);{const c=this.eye;c?this.world.focus(c.x,c.z,c.dx,c.dz):this.player&&this.world.focus(this.player.x,this.player.z);}this.world.update(dt,this.units,this.sfx);this.flora.sow(this.eye?this.eye.x+this.eye.dx*34:this.player?.x||0,this.eye?this.eye.z+this.eye.dz*34:this.player?.z||0,1400);this.flora.update(dt,this.time,this.wind,this.fx);this.fx.wind=this.wind;this.ter.flush();}
  // Shells that pass close by crack through the air.
  flyby(p){for(const s of this.shots)if(!s.heard&&s.o!==p&&!s.w.rock&&s.t>.2&&Math.hypot(s.x-p.x,s.y-p.y-2,s.z-p.z)<13){s.heard=true;this.sfx.whizz(s.x,s.z);}}
  touch(u,x,z){const[a,c]=this.off(u,x,z);return Math.abs(a)<u.hl+.25&&Math.abs(c)<u.hw+.25;}
  updateShots(dt){const out=[];for(const p of[...this.shots]){this.cur=p;const w=p.w;p.t+=dt;let done=false;const n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vy,p.vz||0)*dt/.65)),h=dt/n;
      for(let i=0;i<n&&!done;i++){if(p.bur!==undefined){p.x+=p.vx*h*.35;p.y+=p.vy*h*.35;p.z+=p.vz*h*.35;p.bur-=h;if(p.bur<=0){const g=this.ter.at(p.x,p.z);this.explode(p.x,Math.max(p.y,g-3),p.z,w,p.o);done=true;}continue;}
        p.vy-=G*w.g*(p.gk||1)*h;if(this.flat)p.vx+=this.wind*.55*h;
        if(w.id==='wa'&&(p.vy<4||p.t>1.1)){const t=this.nearest(p.x,70,null,p.z);if(t){const dx=t.x-p.x,dz=t.z-p.z,dy=t.y+t.ht*.5-p.y,L=Math.hypot(dx,dy,dz)||1,s=Math.max(30,Math.hypot(p.vx,p.vy,p.vz)),k=1-Math.exp(-4.2*h);p.vx=lerp(p.vx,dx/L*s,k);if(!this.flat)p.vz=lerp(p.vz,dz/L*s,k);p.vy=lerp(p.vy,dy/L*s,k)+G*h*.9;}}
        p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h;
        if(w.id==='cl'&&(p.split?p.t>=p.split:p.vy<=0&&p.t>.3)){if(p.split){p.vx*=.3;p.vz*=.3;}for(let j=0;j<8;j++){const k=.72+j*.08,s=this.flat?0:3.4;this.shoot(p.o,E.frag,p.x,p.y,p.vx*k+rand(-1-s,1+s),rand(-1,4),p.z+rand(-.8,.8),p.vz*k+rand(-s,s));}this.fx.spark(p.x,p.y,p.z,14,9);this.sfx.thud(p.x,p.z,.35);done=true;break;}
        const u=this.units.find(u=>u!==p.o&&!u.dead&&!(p.o&&!p.o.foe===!u.foe)&&p.y>u.y-.2&&p.y<u.y+u.ht+.25&&this.touch(u,p.x,p.z));
        if(u){if(p.o===this.player&&!w.small)this.hits++;this.sfx.clang(u.x,u.z);this.explode(p.x,p.y,p.z,w,p.o,u);done=true;break;}
        if(!p.o?.foe&&!w.rock){const s=this.silos.find(s=>!s.dead&&Math.abs(s.x-p.x)<2.4&&Math.abs(this.flat?s.z:(s.z-p.z)*1.6)<4&&p.y<s.y+5.6);if(s){this.explode(p.x,p.y,p.z,w,p.o);done=true;break;}}
        if(this.stopped?.(p,w)){done=true;break;}
        if(this.world.hit(p.x,p.y,p.z+.01)){if(p.pierce>0){p.pierce--;this.world.blast(p.x,p.y,p.z,1.75,95,1.5);this.fx.spark(p.x,p.y,p.z,7,12);this.sfx.clang(p.x);p.vx*=.93;p.vy*=.93;p.vz*=.93;p.x+=p.vx*h*1.5;p.y+=p.vy*h*1.5;p.z+=p.vz*h*1.5;}else{if(w.id==='mo'){p.bur=.05;continue;}this.explode(p.x,p.y,p.z,w,p.o);done=true;break;}}
        const g=this.ter.at(p.x,p.z),wa=this.map.water;if(p.y<g||wa&&p.y<wa.y){if(w.id==='mo'&&!(wa&&p.y<wa.y)){p.bur=.32;{const l=Math.hypot(p.vx,p.vy,p.vz)/40;if(l>1){p.vx/=l;p.vy/=l;p.vz/=l;}}this.fx.muzzle(p.x,g+.3,0,1,.8,p.z);this.sfx.thud(p.x,p.z);continue;}this.explode(p.x,Math.max(p.y,Math.min(g,p.y+1)),p.z,w,p.o);done=true;break;}
        if(p.x<-205||p.x>305||p.t>12)done=true;}
      if(done){this.scene.remove(p.m);continue;}
      p.m.visible=p.bur===undefined;p.m.position.set(p.x,p.y,p.z);if(w.rock)p.m.rotation.z=p.t*3;else p.m.quaternion.setFromUnitVectors(FWD,DIR.set(p.vx,p.vy,p.vz).normalize());if(p.look&&p.m.visible)trail(this.fx,p,dt);else p.tr-=dt;if(w.rock){const k=w.rock;for(let i=0;i<(k>1?4:1);i++)this.fx.flame(p.x+rand(-k,k)*.6,p.y+rand(-k,k)*.6,p.z,k>1?2.6:.8);if(k>1)this.fx.smoke(p.x,p.y,p.z,3,3,.06,.6,1);}
      if(!p.look&&p.tr<=0&&p.m.visible){p.tr=.015;const miss=w.miss||w.id==='wa';this.fx.add({x:p.x-p.vx*.015,y:p.y-p.vy*.015,z:p.z-p.vz*.015,vx:0,vy:.3,vz:0,life:miss?1.1:.55,s0:miss?.34:.22,s1:miss?.9:.5,c:miss?[.7,.68,.65]:[.55,.52,.48],a:miss?.26:.13,drag:1,w:.6});if(miss||w.id==='fi')this.fx.add({x:p.x,y:p.y,z:p.z,vx:0,vy:0,vz:0,life:.1,s0:.42,s1:.1,c:[.3,.1,.05],a:1,heat:1.25});}
      out.push(p);}
    this.shots=this.shots.filter(p=>out.includes(p)||p.t===0);}
  updateBits(dt){const F=this.fx;for(const f of[...this.fields]){f.t+=dt;f.step?.(f,dt);}const over=this.fields.filter(f=>f.t>=f.T);this.fields=this.fields.filter(f=>f.t<f.T);for(const f of over)f.end?.();
    this.bolts=this.bolts.filter(b=>(b.l+=dt)<b.T);this.rings=this.rings.filter(r=>(r.l+=dt)<r.T);
    for(const s of this.silos)if(s.dead&&!s.gone&&(s.fuse-=dt)<=0){s.gone=true;this.scene.remove(s.g);if(s.bell){this.bellGone(s);continue;}this.explode(s.x,s.y+1,s.z,{R:7.2,depth:2.6,dmg:85,id:'fi'},this.player);this.say(s,8,'Fuel tank','#ffd0c0',1.1);for(let i=0;i<16;i++)F.flame(s.x+rand(-3,3),s.y+rand(0,5),s.z+1,2.4);}
    this.fires=this.fires.filter(f=>{f.l-=dt;const y=this.world.floor(f.x,this.ter.at(f.x,f.z)+.5,this.flat?0:f.z);if(Math.random()<dt*13)F.flame(f.x,y+.3,f.z,1.15);if(Math.random()<dt*2.4){this.ter.scorch(f.x,f.z,1.7,.12);for(const u of this.units)if(!u.air&&Math.abs(u.y-y)<3&&this.touch(u,f.x,f.z))this.hurt(u,(u===this.player?.22:3.1)*(u.type==='boss'?.6:1),f.o);if(Math.random()<.16)this.world.blast(f.x,y+1.5,f.z,1.8,13,.3);}return f.l>0;});
    for(const w of this.wrecks){const g=this.ter.at(w.x,w.z);const fl=w.air?g:Math.max(g,this.world.floor(w.x,w.y,w.z));if(w.y>fl+.05){w.vy-=G*dt;w.y+=w.vy*dt;w.x+=w.vx*dt;w.z+=w.vz*dt;if(w.air){w.pitch-=dt*1.1*(w.vx<0?-1:1);w.yaw+=dt*3.4;w.h-=dt*3.4;if(Math.random()<dt*30)F.flame(w.x,w.y+1.5,w.z,1.2);}if(w.y<=fl){w.y=fl-(w.air?.3:0);w.vy=0;w.vx=w.vz=0;if(w.air){w.air=false;this.explode(w.x,fl,w.z,{R:4,depth:1.6,dmg:45},this.player);w.pitch=.3;}}}else if(w.y<fl-.4)w.y=fl;w.v.g.position.set(w.x,w.y,w.z);if(this.flat)w.v.g.rotation.set(0,w.yaw,w.pitch);else w.v.g.rotation.set(w.roll,-w.h,w.pitch);
      if(w.l>0){w.l-=dt;if(Math.random()<dt*7*w.big)F.flame(w.x+rand(-1.5,1.5)*w.big,w.y+1.8*w.big,w.z+.6,1.1*w.big);if(Math.random()<dt*5)F.smoke(w.x,w.y+2.6*w.big,w.z,1.5*w.big,4,.045,.5,3);}
      const t=w.t;if(t&&!t.done){t.vy-=G*dt;t.m.position.x+=t.vx*dt;t.m.position.y+=t.vy*dt;t.m.position.z+=t.vz*dt;t.m.rotation.z+=t.w*dt;const h=this.ter.at(t.m.position.x,t.m.position.z);if(t.m.position.y<h+.2){t.m.position.y=h+.2;if(Math.abs(t.vy)<4){t.done=true;t.m.rotation.z=Math.round(t.m.rotation.z/PI)*PI+.15;}t.vy=-t.vy*.25;t.vx*=.5;t.w*=.4;}}}
    const p=this.player;this.crates=this.crates.filter(c=>{const g=this.world.floor(c.x,c.y,c.z);if(c.y>g+.05){c.y=Math.max(g,c.y-7.5*dt);c.g.rotation.z=Math.sin(this.time*1.6)*.1;if(c.y<=g+.05){c.g.chute.forEach(m=>m.visible=false);c.g.rotation.z=0;}}else c.y=g;c.g.position.y=c.y;
      if(p&&!p.dead&&Math.hypot(p.x-c.x,p.z-c.z)<(this.flat?4:4.8)&&c.y<p.y+4){const need=p.hp<p.max*.55||Math.random()<.4;if(need){p.hp=Math.min(p.max,p.hp+40);this.say(c,5,'+40 armor','#d8f0c0',1.2);}else{this.ammo=this.ammo.map((a,i)=>i>5?Math.min(a+1,WEAPONS[i].ammo+1):Math.min(a+(i===1?4:2),WEAPONS[i].ammo+4));this.say(c,5,'Ammo restocked','#d8f0c0',1.2);}this.earn(10);this.sfx.pickup();this.ui.rack();this.scene.remove(c.g);return false;}return true;});
    this.marks=this.marks.filter(m=>(m.l-=dt)>0);this.tracers=this.tracers.filter(t=>(t.l+=dt)<.07);for(const f of this.floats)f.l+=dt;this.floats=this.floats.filter(f=>f.l<1.5);for(const u of this.units)u.flash=Math.max(0,u.flash-dt*5);if(this.keyShow>0)this.keyShow-=dt;}
  dropAt(p){return[clamp(p.x+rand(-16,34),12,this.map.playerMax||230),0];}
  // real = wall-clock step; game time slows while aiming
  frame(real){const aim=this.input.aim&&this.input.aim.on&&this.state==='play';const cap=1+.25*save.up.optics;let slow=this.picking&&this.state==='play'?.3:1;if(aim&&this.focus>0){slow=.24;this.focus=Math.max(0,this.focus-real/4.2);}else if(this.state==='play'&&!aim)this.focus=Math.min(cap,this.focus+real*.24);if(this.bs&&this.state==='play')slow=this.bs.row?1:.15;else if(this.mk&&this.state==='play')slow=.12;if(this.stop>0){this.stop-=real;slow=.12;}if(this.state==='end')slow=this.endT>1.1?.35:1;
    this.ts=damp(this.ts??1,slow,11,real);// A slow computer draws fewer pictures, but the battle keeps real time: long gaps are played in several short steps.
    const n=Math.max(1,Math.ceil(real/.05-.01));for(let i=0;i<n&&this.state!=='pause';i++)this.step(Math.min(real/n,.05)*this.ts);this.hurtK=Math.max(0,(this.hurtK||0)-real*1.8);this.flash=Math.max(0,this.flash-real*1.7);this.shake=Math.max(0,this.shake-real*1.5);this.sfx.slow(1-this.ts);const p=this.player;this.sfx.listen(this.cam.x,this.cam.z||0,this.ctl?.cam||0,this.flat);this.sfx.traverse(this.state==='play'&&p&&!p.dead&&!this.flat?this.swing||0:0);this.sfx.engine(p?Math.hypot(p.vx,p.vz)/p.speed:0,this.state==='play'&&p&&!p.dead);}
  // How much of the field this screen can show, and how close enemies fight because of it.
  fit(asp,side){this.side=side;this.viewW=clamp(asp<1?134*asp:46*asp,58,104)*(1-side*.5);this.near=clamp(this.viewW/92,.5,1);}
  pickTarget(){const p=this.player;let t=this.target;if(t&&(t.dead||!this.units.includes(t)))t=null;const n=this.nearest(p.x,110,u=>u.type!=='drone')||this.nearest(p.x,60);if(!t||n&&Math.abs(n.x-p.x)<Math.abs(t.x-p.x)-9||Math.abs(t.x-p.x)>116)t=n;this.target=t;
    if(this.map.goal==='bridge'&&!this.endless&&!this.cut&&(!t||Math.abs(t.x-p.x)>this.viewW))return{x:125,y:0,z:0};return t;}
  camera(cam,real,asp){const p=this.player,c=this.cam;let x,y,d;
    if(this.state==='menu'||!p){const t=this.time*.03;x=112+Math.sin(t)*66;y=this.ter.at(x)+7;d=50;}
    else{// Frame your tank together with the target, the aim point and any shell in the air.
      const aim=this.input.aim?.on||this.keyShow>0,t=this.pickTarget(),pts=[];if(aim&&this.pred)pts.push(this.pred.x);if(t)pts.push(t.x);
      const s=this.shots.find(s=>s.o===p&&!s.w.small&&!s.w.bomb);if(s&&!aim)pts.push(s.x);if(!pts.length)pts.push(p.x+24*p.face);
      const full=this.viewW,side=this.side||0,m=Math.min(10,full*.13);let a=p.x-m,b=p.x+m;
      for(const q of pts){const na=Math.min(a,q-m),nb=Math.max(b,q+m);if(nb-na<=full){a=na;b=nb;}else if(q>p.x&&a>=p.x-m-.01)b=a+full;else if(q<p.x&&b<=p.x+m+.01)a=b-full;}
      const wide=Math.max(b-a,Math.min(full,asp<1?34:52));x=(a+b)/2;if(b-a<wide&&!t)x=p.x+(wide/2-m)*p.face;d=wide/(.611*asp*(1-side))*(1+.45*(this.skyK||0)+.15*(this.zoomK||0));y=p.y+4+(this.skyK||0)*9;if(t)y+=clamp((Math.min(t.y,t.air?p.y+12:t.y)-p.y)*.35,-6,7);if(s&&!aim)y+=clamp((s.y-p.y)*.1,-3,5);}
    const k=this.state==='menu'?2:2.6;c.x=damp(c.x,x,k,real);c.y=damp(c.y,y,k,real);c.d=damp(c.d,d,k,real);
    const s=this.shake*this.shake*2.4,t=performance.now()*.03;const sx=(Math.sin(t*1.7)+Math.sin(t*2.9))*s*.5,sy=(Math.sin(t*2.3)+Math.cos(t*3.3))*s*.5;
    if(cam.fov!==34||cam.view?.enabled){cam.fov=34;cam.near=1;cam.clearViewOffset();}
    cam.position.set(c.x-c.d*.11+sx,c.y+c.d*.155+sy,c.d);const fg=this.ter.at(cam.position.x,c.d)+2.5;if(cam.position.y<fg)cam.position.y=fg;cam.lookAt(c.x+sx*.6,c.y+c.d*(.08-(this.lift||.2)*.24)+sy*.6,-4);cam.far=1500;}
}
