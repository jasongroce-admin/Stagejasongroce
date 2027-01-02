// Free driving in every direction, four cameras that follow the gun, and enemies that manoeuvre.
import {CUT} from './structures.js';
import * as THREE from 'three';
import {clamp,damp,rand,pick,save} from './core.js';
import {Game,E} from './game.js';
import {odds} from './classic.js';
import {WEAPONS,G} from './weapons.js';
const PI=Math.PI,HALF=PI/2;
export const wrap=a=>{a%=PI*2;return a>PI?a-PI*2:a<-PI?a+PI*2:a;};
const dampAng=(a,b,k,dt)=>a+wrap(b-a)*(1-Math.exp(-k*dt));
// How far the player may drive either side of the road, and where the bridge can be shot out.
const ZONE=[-56,56];
// Preferred fighting distance and longest shot, in metres.
const FIGHT={truck:[0,0],buggy:[17,30],moto:[14,25],tank:[33,54],heavy:[30,52],mortar:[45,72],heli:[25,42],drone:[0,0],turret:[95,64],launcher:[200,80],boss:[36,74]};
// Tank guns shoot flat and fast; this scales gravity for the player's shells.
const FLAT=.6,ZOOMS=[1,2.5,5];
// Each view: how far the line of sight passes above the tank, how far back the camera sits on it, how steeply it looks
// when a battle starts, and how far it can tilt down. Top down works differently: see sight().
export const VIEWS=[{name:'First',up:4.15,back:0,pitch:-.05,low:-.5},{name:'Third',up:4.5,back:19,pitch:-.13,low:-.75},{name:'High',up:7,back:30,pitch:-.33,low:-1.05},{name:'Top',top:76,pitch:-.05,low:-.5}];
export class Chase extends Game{
  load(m){this.flat=false;super.load(m);this.zone=m.zone||ZONE;this.ctl={cam:0,pitch:VIEWS[save.view].pitch,tx:34,tz:0,thr:0,str:0,brake:false,cruise:0,zoom:0,free:false,touch:this.ctl?.touch??false,lock:null,lost:0,dist:1,py:null,disp:.02,ar:40,gun:null,over:null};this.hitT=0;this.sol=null;}
  begin(m,endless){super.begin(m,endless);if(this.flat)return;const p=this.player;p.x=m.start?.[0]??22;p.z=m.start?.[1]??5.5;p.y=this.world.floor(p.x,60,p.z);p.h=0;for(const u of this.units)if(u.foe)u.h=PI;p.speed*=1.18;p.gy=0;p.ge=.02;p.om=p.lean=0;this.pose(p,0);
    if(this.bridge&&!endless)this.bridge.hp=this.bridge.hp.map(v=>v*2.3);
    this.piers=m.goal==='bridge'&&!endless?[.3,.68].map(k=>({x:this.bridge.x+Math.floor(this.bridge.nx*k)+1,y:this.bridge.top-4,z:0,ht:3,pier:true})):[];this.control(p,.001);}
  // A white arrow above the tank, pointing at the next checkpoint. Hidden when there is none.
  nose(dt=0){let m=this.arrow;if(!m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([2.6,0,0,-.5,0,1.9,.4,0,0,2.6,0,0,.4,0,0,-.5,0,-1.9],3));m=this.arrow=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,side:2,depthWrite:false,fog:false}));m.renderOrder=5;m.rotation.order='YXZ';this.scene.add(m);}
    const p=this.player,c=this.cp,on=!!c&&this.chasing&&this.state==='play'&&!p.dead&&!save.cockpit&&!this.ctl.zoom;m.visible=on;if(!on){this.arrowH=undefined;return;}
    const want=Math.atan2(c.z-p.z,c.x-p.x);this.arrowH=this.arrowH===undefined?want:dampAng(this.arrowH,want,10,dt||.016);
    m.position.set(p.x,p.y+(p.ht||3)+.85,p.z);m.rotation.set(0,-this.arrowH,0);m.material.opacity=this.ctl.face?1:.6;}
  get chasing(){return!this.flat&&this.state!=='menu'&&!!this.player;}
  // An open patch of ground near a line across the field.
  spot(x,z){const[a,b]=this.zone,L=this.world.list;for(let i=0;i<30;i++){const X=x+(i?rand(-5,5):0),pz=this.player?.z||0,Z=i||z===undefined?rand(Math.max(a+5,pz-38),Math.min(b-4,pz+38)):z;if(L.some(s=>X>s.x-4&&X<s.x+s.nx+4&&Z>s.z-3&&Z<s.z+s.nz+3))continue;const h=this.ter.at(X,Z);if(Math.abs(this.ter.at(X+3,Z)-h)+Math.abs(this.ter.at(X,Z+3)-h)>3||this.map.water&&h<this.map.water.y+.5||this.map.clear?.(X,Z))continue;return[X,Z];}return[x,z??2];}
  foe(type,x,high,z,kind){const fixed=type==='turret'||type==='launcher';if(!fixed)[x,z]=this.spot(x,z);const u=super.foe(type,x,fixed?high:this.ter.at(x,z)+1,z||0,kind);
    u.h=PI;u.az=0;{const k=type==='boss'?1.3:1;u.hp*=k;u.max=u.hp;if(type==='boss'){u.cannon*=1.1;u.rackHp*=1.1;u.cMax=u.cannon;u.rMax=u.rackHp;}}u.range=FIGHT[type][0]*rand(.86,1.14);u.reach=FIGHT[type][1];u.sd=pick([-1,1]);u.shift=rand(2,6);if(u.air){u.z=(this.player?.z||0)+rand(-30,30);u.x+=Math.sign(x-(this.player?.x||0))*40;u.y=this.ter.at(x,z)+24;}this.pose(u,0);return u;}
  // ---- arrivals ----
  // Which side the next group comes from. Seldom the same side twice, and more often from behind the further you have got.
  whichWay(){const p=this.player,far=clamp((p.x+120)/330),W={ahead:p.x>200?.1:1,left:.55,right:.55,behind:.2+.7*far},L=this.ways||(this.ways=[]);if(L[0])W[L[0]]*=.35;if(L[0]==='ahead'&&L[1]==='ahead')W.ahead=0;
    let k=Math.random()*Object.values(W).reduce((a,b)=>a+b,0),w='ahead';for(const n in W)if((k-=W[n])<=0){w=n;break;}L.unshift(w);L.length=Math.min(L.length,3);return w;}
  bearing(side){if(typeof side==='number')return side;const p=this.player,c=this.cp,h=c?Math.atan2(c.z-p.z,c.x-p.x):p.x>200?PI:0;return h+{ahead:0,left:-HALF,right:HALF,behind:PI}[side];}
  // A place to drive in from on that side: far off, on your side of a river, and where you can't see anyone appear.
  entry(side,lo=128,hi=185){const p=this.player,M=this.map,base=this.bearing(side),[za,zb]=this.zone,mid=M.span&&M.mid,mine=mid&&p.x>mid(p.z),wet=mid&&Math.abs(p.x-mid(p.z))<26;let b=null,bs=-1e9;
    for(let i=0;i<34||!b&&i<90;i++){const a=base+rand(-.5,.5)*(1+i/10),d=rand(lo,hi),[X,Z]=this.spot(clamp(p.x+Math.cos(a)*d,-146,250),clamp(p.z+Math.sin(a)*d,za+6,zb-6));if(M.clear?.(X,Z)||mid&&!wet&&X>mid(Z)!==mine)continue;
      const D=Math.hypot(X-p.x,Z-p.z),to=Math.atan2(Z-p.z,X-p.x),inView=this.top?D<95:Math.abs(wrap(to-this.ctl.cam))<.95,hid=!this.sees(p,X,Z);let s=Math.min(D,lo)*.3-Math.abs(wrap(to-base))*7+(hid?14:inView?(D>120?2:-22):9);if(D<lo*.6)continue;for(const u of this.units)if(!u.dead&&Math.hypot(u.x-X,u.z-Z)<9)s-=6;if(s>bs){bs=s;b=[X,Z];}}
    return b||this.cover(p.x+Math.cos(base)*lo*.8,p.z+Math.sin(base)*lo*.8,30,60);}
  // Someone drives in. They show on the radar from the start, by the sound of their engines.
  arrive(type,side,kind){const slow=type==='boss'||type==='drone',q=slow?this.entry(side,62,90):this.entry(side),u=this.foe(type,q[0],99,q[1],kind),p=this.player;u.h=Math.atan2(p.z-u.z,p.x-u.x);u.inb=this.time;return u;}
  hail(side){const s=typeof side==='string'?side:'ahead';if(s==='ahead')return'';return{left:pick(['Engines on our left!','They are coming in from the left.']),right:pick(['Engines on our right!','They are coming in from the right.']),behind:pick(['Engines behind us! Turn and hold them off.','They have got round behind us!'])}[s];}
  // Hurry while still far off. Anyone who gets lost on the way, out of your sight, tries another road.
  comeOn(u,ad){const far=ad>(u.rush?100:112);if(far!==!!u.rush){u.rush=far;u.speed*=far?1.6:1/1.6;}if(u.seen)u.inb=this.time;else if(ad>64&&this.time-u.inb>44&&u.type!=='boss'){const q=this.entry(this.whichWay());u.x=q[0];u.z=q[1];u.y=this.world.floor(u.x,60,u.z);u.vx=u.vz=0;u.inb=this.time;}}
  pose(u,dt){if(this.flat)return super.pose(u,dt);const g=u.v.g;g.position.set(u.x,u.y,u.z);g.rotation.set(u.roll+(u.rr||0),-u.h,u.pitch+(u.lean||0)+(u.rk||0));if(!u.v.turret||u.v.rackOnly)return;
    // Far off, the plain version of a vehicle is drawn. Through the scope it has to be further still.
    if(u.v.level&&u!==this.player&&this.player){const d=Math.hypot(u.x-this.player.x,u.z-this.player.z);u.v.level(d>(u.v.isFar?48:54)*(this.ctl?.zoom?2.6:1));}
    const want=Math.atan2(u.az,u.ax),el=Math.asin(clamp(u.ay,-1,1));u.ty=u.ty===undefined||!dt||u===this.player?want:u.ty+clamp(wrap(want-u.ty)*9,-4.2,4.2)*dt;if(u.v.fixed)u.ty=u.h+clamp(wrap(u.ty-u.h),-u.v.fixed,u.v.fixed);const d=u.ty-u.h,b=u.v.barrel,l=el-(u.pitch*Math.cos(d)-u.roll*Math.sin(d));u.v.turret.rotation.y=-d;
    if(!(u.type==='boss'&&u.cannon<=0))b.rotation.z=dt&&u!==this.player?damp(b.rotation.z,l,12,dt):l;u.recoil=Math.max(0,u.recoil-dt*3);b.userData.x??=b.position.x;b.position.x=b.userData.x-u.recoil*u.recoil*.72;}
  hurt(u,d,...a){super.hurt(u,!this.flat&&u===this.player?d*(save.level===2?.52:.74)*(a[0]?.type==='boss'?.72:1):d,...a);if(!this.flat&&u.foe&&a[0]===this.player&&d>4){this.hitT=.3;this.hitKill=u.dead;}}
  // ---- driving ----
  // want: -1 to 1 along the hull. to: heading to turn towards.
  drive(u,want,dt,to){if(this.flat)return super.drive(u,want,dt);const W=this.world,me=u===this.player,w=this.map.water;
    // The player steers like a real tracked vehicle: throttle along the hull, tracks turn it on the spot.
    if(me){const c=this.ctl,r=1.12*(u.slow>0?.6:1);u.om=damp(u.om,c.str*r,c.str?6:10,dt);u.h=wrap(u.h+u.om*dt);if(!want)u.v.roll(Math.abs(u.om)*dt*1.2);}
    if(to!==undefined&&u.speed){const r=me?2.7:u.type==='boss'?.4:u.type==='buggy'?2.8:u.type==='moto'?3.4:1.5,s=clamp(wrap(to-u.h)*5,-r,r)*(u.slow>0?.6:1)*dt;u.h=wrap(u.h+s);if(!want)u.v.roll(Math.abs(s)*1.2);}
    const c=Math.cos(u.h),s=Math.sin(u.h),L=u.hl*.6,H=u.hw*.75,fl=(a,b)=>{const X=u.x+c*a-s*b,Z=u.z+s*a+c*b;return W.floor(X,u.y,Z)+(this.crest?.(X,Z)||0);},f=fl(L,0),b=fl(-L,0),r=fl(0,H),l=fl(0,-H),m=fl(0,0),slope=(f-b)/(L*2);
    let sp=u.speed*want*(u.slow>0?.35:1)*clamp(1-slope*Math.sign(want)*.95,.32,1.2);u.slow-=dt;const ground=u.y<=m+.25;
    // Nobody drives off a cliff or into the sea on purpose.
    if(ground&&want){const e=Math.sign(want),k=e>0?f:b,a=fl(e*(u.hl+1.3),0);if(k-a>4.2||w&&a<w.y-.3&&a<k-.3)sp=0;}
    if(me&&ground){const v=u.vx*c+u.vz*s,top=sp*(sp<0?.55:1)*(1-.18*Math.abs(this.ctl.str)),stop=this.ctl.brake?20:top*v<0?17:!top?7:Math.abs(top)<Math.abs(v)?9:7.5,n=v+clamp((this.ctl.brake?0:top)-v,-stop*dt,stop*dt),side=(u.vz*c-u.vx*s)*Math.exp(-9*dt);u.vx=c*n-s*side;u.vz=s*n+c*side;u.lean=damp(u.lean,clamp((n-v)/Math.max(dt,.004)*.0045,-.075,.05),5,dt);}
    else if(ground){const k=2.2;u.vx=damp(u.vx,c*sp,k,dt);u.vz=damp(u.vz,s*sp,k,dt);}
    const[za,zb]=this.zone,wide=me?0:4;let x=clamp(u.x+u.vx*dt,me?(this.map.x0??-140):-160,me?(this.map.playerMax&&!this.endless?this.map.playerMax:240):264),z=clamp(u.z+u.vz*dt,za-wide,zb+(wide?Math.min(wide,2):0));
    for(const q of this.units)if(q!==u&&!q.air&&!q.dead){const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz)||1,R=(u.hl+q.hl)*.66;if(d<R&&Math.abs(q.y-u.y)<3){const n=(R-d)*(q.type==='boss'||q.type==='turret'?1:.5);x+=dx/d*n;z+=dz/d*n;}}
    for(const q of this.silos)if(!q.dead){const dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz)||1,R=2.4+u.hw;if(d<R){x=q.x+dx/d*R;z=q.z+dz/d*R;}}
    if(this.wreckHit)[x,z]=this.wreckHit(u,x,z,dt);
    if(me&&this.map.span&&u.vy<=0&&this.brink(u,x-u.x,z-u.z)){x=u.x;z=u.z;u.vx=u.vz=0;this.edgeT=this.time;const deck=this.world.floor(u.x,u.y+1.5,u.z)>this.ter.at(u.x,u.z)+2;if(this.time>(this.brinkT||0)){this.brinkT=this.time+8;this.ui.toast(deck?'A hole in the bridge. Steer around it, or push on and the engineers will help you across.':'River ahead. Use the bridge.');}}
    const go=(x-u.x)*c+(z-u.z)*s;u.x=x;u.z=z;
    if(Math.abs(go)>.001){u.v.roll(go);const e=Math.sign(go),v=Math.abs(go)/dt;if(u.type!=='drone')for(const q of[-1.46,1.46])if(this.ter.print(x-c*u.hl*.5*e-s*q,z-s*u.hl*.5*e+c*q))this.ter.dirty=true;
      if(Math.random()<v*dt*2.4){const q=pick([-1.4,1.4]);this.fx.dust(x-c*u.hl*.8*e-s*q,u.y+.3,z-s*u.hl*.8*e+c*q,1.1+v*.06);}
      const X=x+c*e*u.hl*.8,Z=z+s*e*u.hl*.8;this.flora.ram(X,2.2,Z);const big=this.flora.smash(X,Z,1.7,.8);if(big){if(big>1.5)u.slow=Math.max(u.slow,.25);for(let i=0;i<6;i++)this.fx.dust(X+rand(-1,1),u.y+rand(0,1.4),Z+rand(-1,1),big);if(big>1.2)this.sfx.rubble(.4);}
      this.ram(u,e);}
    const gy=Math.max(m,(f+b)/2-.4);
    if(u.y>gy+.12||u.vy>0){u.fall=Math.max(u.fall,u.y);u.vy-=G*1.5*dt;u.y+=u.vy*dt;if(u.y<=gy){const h=u.fall-gy;u.y=gy;u.vy=0;u.fall=-99;if(h>6.5||u.type==='turret'&&h>1.6)this.hurt(u,u.type==='turret'?300:(h-5)*16,u.foe?this.player:null,true);if(h>1.5){for(let i=0;i<7;i++)this.fx.dust(x+rand(-3,3),gy+.3,z+rand(-2,2),2);this.shake=Math.max(this.shake,me?.2:.08);}}}
    else{u.y=damp(u.y,gy,16,dt);u.vy=0;u.fall=-99;}
    if(w&&u.y<w.y-1&&!u.dead&&this.ter.start(x,z)<w.y-1)this.hurt(u,400,u.foe?this.player:null,true);
    u.pitch=damp(u.pitch,Math.atan(slope),9,dt);u.roll=damp(u.roll,Math.atan((l-r)/(H*2)),9,dt);}
  // The crew stops at a river bank instead of driving over it. The bridge deck counts as ground, holes in it do not.
  brink(u,dx,dz){const l=Math.hypot(dx,dz),w=this.map.water;if(!w||l<1e-4)return false;const a=dx/l,b=dz/l,X=u.x+a*u.hl*.7,Z=u.z+b*u.hl*.7;return this.world.floor(X,u.y+1.5,Z)<u.y-1.9&&(this.ter.start(X,Z)<w.y-1||this.ter.start(u.x+a*9,u.z+b*9)<w.y-1);}
  // Tracked vehicles drive straight through walls, at a price in speed.
  ram(u,e){if(this.flat)return super.ram(u,e);if(u.type==='turret'||u.type==='launcher'||this.time-(u.rt||0)<.05)return;u.rt=this.time;const c=Math.cos(u.h),s=Math.sin(u.h),R=u.hl+1,W=u.hw,v=new THREE.Vector3(),w=new THREE.Vector3();let n=0;
    for(const t of this.world.list){if(t.bridge||t.relay||u.x+R<t.x||u.x-R>t.x+t.nx||u.z+R<t.z||u.z-R>t.z+t.nz)continue;let k=0;
      for(let ix=Math.max(0,Math.floor(u.x-R-t.x));ix<=Math.min(t.nx-1,u.x+R-t.x);ix++)for(let iz=Math.max(0,Math.floor(u.z-R-t.z));iz<=Math.min(t.nz-1,u.z+R-t.z);iz++){const dx=t.x+ix+.5-u.x,dz=t.z+iz+.5-u.z,a=(dx*c+dz*s)*e,b=dz*c-dx*s;if(a<-u.hl*.6||a>u.hl+.5||Math.abs(b)>W+.35)continue;
        for(let iy=Math.max(0,Math.ceil(u.y+1.16-t.y-1));iy<u.y+u.ht-t.y;iy++){const i=t.idx(ix,iy,iz);if(i<0||!t.c[i]||t.y+iy+1<=u.y+1.16)continue;const f=rand(2,6);v.set(c*e*f+rand(-2,2),rand(0,3),s*e*f+rand(-2,2));w.set(rand(-4,4),rand(-3,3),rand(-4,4));t.eject(i,ix,iy,iz,v,w,0,rand(.5,.9));k++;}}
      if(k){t.edges(u.x+c*e*u.hl-t.x,u.y+2-t.y,u.z+s*e*u.hl-t.z,4);t.recheck=t.recheck>0?t.recheck:.25;n+=k;}}
    if(n){u.slow=u.type==='boss'?.1:.35;this.sfx.rubble(.7);if(u===this.player)this.shake=Math.max(this.shake,.16);for(let i=0;i<5;i++)this.fx.dust(u.x+c*e*u.hl,u.y+rand(1,3),u.z+s*e*u.hl+rand(-1,1),2.2);}}
  // ---- the player's gun ----
  control(p,dt){if(this.flat)return super.control(p,dt);const c=this.ctl,thr=c.thr||[-.5,0,.35,.65,1][c.cruise+1];const s0=c.str;if(c.face){const d=wrap(c.cam-p.h);if(s0||Math.abs(d)<.03)c.face=false;else c.str=clamp(d*3.2,-1,1);}this.drive(p,thr,dt);c.str=s0;if(p.dead)return;c.py=c.py===null?p.y:damp(c.py,p.y,9,dt);this.track(p,dt);this.lay(p,dt);}
  // Things the gun can lock on to.
  marksFor(){return[...this.units.filter(u=>u.foe&&!u.dead&&u.seen),...(this.cut?[]:this.piers||[])];}
  // The line of sight through the middle of the reticle. The camera always sits somewhere on this line.
  // In the top view the reticle is a point on the ground, (tx,tz) away from the tank, and the line runs down to it.
  get top(){return save.view===3&&!this.ctl.zoom&&!this.player?.dead;}
  // Which way is up on the screen.
  get heading(){return this.top?0:this.ctl.cam;}
  overhead(){const p=this.player,c=this.ctl,H=VIEWS[3].top*(this.tall?1.12:1)*(1+(this.zoomK||0)*.3);return[p.x+(c.sx??c.tx)*.24-H*.3,(c.py??p.y)+H,p.z+(c.sz??c.tz)*.24];}
  // Turn the sight so that it rests on a point, whatever view is in use.
  repoint(A){const p=this.player,c=this.ctl;if(!A||!p)return;c.tx=A.x-p.x;c.tz=A.z-p.z;c.sx=c.tx;c.sz=c.tz;if(this.top){this.rein();return;}for(let i=0;i<4;i++){const s=this.sight(),x=A.x-s[0],z=A.z-s[2];c.cam=Math.atan2(z,x);c.pitch=clamp(Math.atan2(A.y-s[1],Math.hypot(x,z)),VIEWS[c.zoom?0:save.view].low,.62);}}
  // Keep the top view's reticle on the screen.
  // Aim help: the sight holds on to an enemy it touches and follows it while you drive, whatever you steer with.
  // A flick lets go. After a kill it swings on to the next one, unless you move the mouse.
  get sticky(){return this.ctl.touch||save.assist;}
  // The nearest enemy to where you look, for swinging the sight round.
  next(max=1.15,far=100){let b=null,m=max;for(const u of this.marksFor()){if(u.pier)continue;const q=this.gap(u),a=q.a+q.l*.003;if(q.l<far&&a<m&&this.clear(u)){m=a;b=u;}}return b;}
  // Ease the sight towards a target.
  lean(u,k,dt){const c=this.ctl,p=this.player,f=1-Math.exp(-k*dt);if(this.top){c.tx+=(u.x-p.x-c.tx)*f;c.tz+=(u.z-p.z-c.tz)*f;this.rein();return;}const q=this.gap(u);c.cam=wrap(c.cam+wrap(q.yaw-c.cam)*f);c.pitch=clamp(c.pitch+(q.el-c.pitch)*f,VIEWS[c.zoom?0:save.view].low,.62);}
  rein(){const c=this.ctl,H=VIEWS[3].top,X=H*(this.tall?.52:.44),Z=H*.5*Math.min(1.5,Math.max(.5,this.asp||1)),a=c.tx<0?X*.7:X,l=Math.hypot(c.tx/a,c.tz/Z);if(l>1){c.tx/=l;c.tz/=l;}}
  setView(v){const A=this.sol?.A;save.view=v;const c=this.ctl;if(!this.player||this.state==='menu')return;c.zoom=0;if(A&&Math.hypot(A.x-this.player.x,A.z-this.player.z)<120)this.repoint(A);else c.pitch=VIEWS[v].pitch;c.dist=null;}
  sight(){const p=this.player,c=this.ctl;if(this.top){const o=this.overhead(),X=p.x+c.tx,Z=p.z+c.tz,Y=Math.max(this.ter.at(X,Z),this.map.water?.y??-99)+1,l=Math.hypot(X-o[0],Y-o[1],Z-o[2]);return[...o,(X-o[0])/l,(Y-o[1])/l,(Z-o[2])/l];}
    const f=Math.cos(c.pitch),dx=Math.cos(c.cam)*f,dy=Math.sin(c.pitch),dz=Math.sin(c.cam)*f,a=Math.cos(c.cam),b=Math.sin(c.cam),y=c.py??p.y;if(c.zoom)return[p.x+a*.4,y+3.05,p.z+b*.4,dx,dy,dz];if(save.cockpit)return[p.x-a*.35-b*.95,y+4.15,p.z-b*.35+a*.95,dx,dy,dz];return[p.x,y+VIEWS[save.view].up,p.z,dx,dy,dz];}
  // Follow a line, or a shell's path when given a speed, to the first thing it meets.
  cast(x,y,z,dx,dy,dz,V=0,g=0,max=170){const U=this.units.filter(u=>u.foe&&!u.dead),st=.7,wa=this.map.water,x0=x,y0=y,z0=z,T=st/(V||1);let vy=V*dy;for(let d=st;d<max;d+=st){x+=dx*st;z+=dz*st;if(V){vy-=g*T;y+=vy*T;}else y+=dy*st;
      for(const u of U){const e=u.type==='drone'?.8:.35;if(y>u.y-.3&&y<u.y+u.ht+e){const[a,b]=this.off(u,x,z);if(Math.abs(a)<u.hl+e&&Math.abs(b)<u.hw+e)return{x,y,z,u,d,hit:true};}}
      if(this.wreckAt?.(x,y,z))return{x,y,z,d,hit:true,wreck:true};if(y<this.ter.at(x,z)||wa&&y<wa.y||this.world.hit(x,y,z))return{x,y,z,d,hit:true};}return{x,y,z,d:max};}
  // Angle between the reticle and a target, seen along the line of sight.
  gap(u,s=this.sight()){const x=u.x-s[0],y=u.y+u.ht*.5-s[1],z=u.z-s[2],l=Math.hypot(x,y,z)||1;return{a:Math.acos(clamp((x*s[3]+y*s[4]+z*s[5])/l,-1,1)),l,yaw:Math.atan2(z,x),el:Math.asin(y/l)};}
  clear(u){if(this.top)return true;const s=this.sight(),q=this.gap(u,s),f=Math.cos(q.el),h=this.cast(s[0],s[1],s[2],Math.cos(q.yaw)*f,Math.sin(q.el),Math.sin(q.yaw)*f,0,0,q.l);return!h.hit||h.u||h.wreck||q.l-h.d<5;}
  // Auto-aim. With a mouse it is switched on and off; on a touch screen it takes hold when the reticle passes over an enemy.
  auto(){const c=this.ctl;if(c.lock&&(c.hard||!save.assist)){c.lock=null;c.hard=false;c.off2=.8;return;}if(save.assist){const b=c.lock||this.next(3.2,130);if(b){c.lock=b;c.hard=true;c.lost=0;c.quiet=9;this.sfx.click();}return;}let b=null,m=.2;for(const u of this.marksFor()){const q=this.gap(u);if(q.a<m&&q.l<130){m=q.a;b=u;}}if(b){c.lock=b;c.lost=0;this.sfx.click();}}
  track(p,dt){const c=this.ctl;if(this.top)c.cam=Math.atan2(c.tz,c.tx);const all=this.marksFor();c.quiet=(c.quiet??9)+dt;c.off2=Math.max(0,(c.off2||0)-dt);if(c.lock&&!all.includes(c.lock)){if(c.lock.dead&&save.assist){c.swing=1.6;c.keep=c.hard;}c.lock=null;c.hard=false;}
    if(c.swing>0){c.swing-=dt;if(c.quiet<.25||c.lock)c.swing=0;else if(c.quiet>.3){const n=c.nx&&all.includes(c.nx)?c.nx:c.nx=this.next();if(n){this.lean(n,3.4,dt);if(c.keep){c.lock=n;c.hard=true;c.lost=0;c.was=null;c.swing=0;}}else c.swing=0;}}else c.nx=null;
    const hold=u=>Math.atan(((u.hl||2.5)+1.4)/Math.max(6,this.gap(u).l))+(c.zoom?.004:.02);
    if(c.lock){const q=this.gap(c.lock);if((c.seek=(c.seek||0)-dt)<=0){c.seek=.25;c.lost=this.clear(c.lock)?0:c.lost+.25;}if(c.lost>1.6||q.l>135||this.sticky&&!c.hard&&q.a>hold(c.lock)*1.7){c.lock=null;c.hard=false;}else if(c.hard&&save.assist&&c.quiet>.35)this.lean(c.lock,4.5,dt);
      if(!c.lock);else if(c.was===c.lock&&this.top){c.tx+=c.lock.x-p.x-c.lx;c.tz+=c.lock.z-p.z-c.lz;}else if(this.sticky&&!c.hard&&c.was===c.lock){c.cam=wrap(c.cam+wrap(q.yaw-c.wy));c.pitch=clamp(c.pitch+q.el-c.we,VIEWS[c.zoom?0:save.view].low,.62);}if(c.lock){const q=this.gap(c.lock);c.wy=q.yaw;c.we=q.el;c.lx=c.lock.x-p.x;c.lz=c.lock.z-p.z;}}
    if(this.sticky&&!c.lock&&!(c.off2>0)){let b=null,m=1;for(const u of all){const q=this.gap(u),k=q.a/hold(u)*(u.pier?1.6:1);if(q.l<115&&k<m){m=k;b=u;}}if(b&&this.clear(b)){const q=this.gap(b);c.lock=b;c.lost=0;c.wy=q.yaw;c.we=q.el;c.lx=b.x-p.x;c.lz=b.z-p.z;}}
    c.was=c.lock;this.target=c.lock;}
  speedOf(w){return w.ray?90:w.id==='wa'?52:95*w.v;}
  // Swing the turret and barrel towards the reticle at a real rate, and grow or settle the aiming circle.
  lay(p,dt){const c=this.ctl,w=WEAPONS[this.w],V=this.speedOf(w),g=G*w.g*FLAT,s=this.sight();
    if(!c.free||!this.sol){const r=this.cast(...s),t=c.lock;c.over=r.u||null;let A=r;if(t){const T=save.level===2||t.pier?0:Math.min(2,Math.hypot(t.x-p.x,t.z-p.z)/V);A={x:t.x+(t.vx||0)*T,y:t.y+t.ht*.45,z:t.z+(t.vz||0)*T};}else if(r.u)A={x:r.x,y:clamp(r.y,r.u.y+.3,r.u.y+r.u.ht),z:r.z};this.sol={A};}
    const A=this.sol.A,m=this.muzzle(p,Math.cos(p.gy)*Math.cos(p.ge),Math.sin(p.ge),Math.sin(p.gy)*Math.cos(p.ge)),l=p.v.muzzle*.9+.9,d=Math.max(2,Math.hypot(A.x-p.x,A.z-p.z)-l),h=A.y-(p.y+(p.v.mh?p.v.mh*p.v.scale:2.25))-Math.sin(p.ge)*l,q=V**4-g*(g*d*d+2*h*V*V),el=clamp(!g?Math.atan2(h,d):q<0?.8:Math.atan((V*V-Math.sqrt(q))/(g*d)),-.45,1.1);
    const rate=save.assist?2.7:2.5,dy=wrap(Math.atan2(A.z-p.z,A.x-p.x)-p.gy),sy=clamp(dy,-rate*dt,rate*dt);p.gy=wrap(p.gy+sy);p.ge+=clamp(el-p.ge,-1.3*dt,1.3*dt);c.off=Math.abs(dy);this.swing=Math.min(1,Math.abs(sy)/Math.max(dt,.001)/rate);
    if(p.v.gun2){const G=p.v.gun2,y=clamp(wrap(p.gy-p.h),-G.turn,G.turn);G.yaw.rotation.y=-y;G.tip.rotation.z=clamp(p.ge-(p.pitch||0),-.2,.4);}
    p.ax=Math.cos(p.gy)*Math.cos(p.ge);p.az=Math.sin(p.gy)*Math.cos(p.ge);p.ay=Math.sin(p.ge);
    const run=Math.min(1,Math.hypot(p.vx,p.vz)/p.speed),want=.0045+(save.assist?.0075:.016)*run+(save.assist?.005:.010)*Math.min(1,Math.abs(p.om))+.010*Math.min(1,Math.abs(sy)/Math.max(dt,.001)/rate);c.disp=damp(c.disp,want,want>c.disp?9:2*(1+.22*save.up.optics),dt);
    c.gun=this.cast(...m,p.ax,p.ay,p.az,V,g);c.ar=Math.hypot(A.x-p.x,A.z-p.z);}
  aimed(w){if(this.flat)return super.aimed(w);const p=this.player,r=this.ctl.disp*Math.random(),a=rand(PI*2),y=p.gy+Math.cos(a)*r/Math.max(.3,Math.cos(p.ge)),e=p.ge+Math.sin(a)*r;return{ax:Math.cos(y)*Math.cos(e),ay:Math.sin(e),az:Math.sin(y)*Math.cos(e),v:this.speedOf(w)};}
  shoot(o,w,...a){const s=super.shoot(o,w,...a);if(s&&this.firing){s.gk=FLAT;if(w.id==='cl')s.split=Math.max(.08,(this.ctl.gun.d-9)/this.speedOf(w));}return s;}
  // The shell leaves along the barrel, wherever that points right now. A press just before the reload ends still counts.
  fire(){if(this.flat)return super.fire();if(this.state!=='play'||!this.player||this.player.dead)return;{const p=this.player,G=p.v.gun2;if(G&&WEAPONS[this.w].hull&&Math.abs(wrap(p.gy-p.h))>G.turn){this.pending=false;if(this.time>(this.noH||0)){this.noH=this.time+3;this.ui.toast('The 75 points forward. Turn the tank toward the target, or press T.');}return;}}if(this.reload>0){this.pending=this.reload<.35;return;}this.pending=false;const n=this.shotsFired;this.firing=true;super.fire();this.firing=false;if(this.shotsFired>n){this.ctl.disp+=.02;}}
  // Will the loaded shell go through what the gun is on? 2 yes, 1 maybe, 0 no, null when it does not apply.
  through(){const u=this.ctl.lock||this.ctl.over;if(!u||!u.foe)return null;const k=odds(this,u,WEAPONS[this.w]);return k===null?null:k>1.07?2:k>.93?1:0;}
  strikeAt(){return this.flat?super.strikeAt():this.ctl.lock||this.sol?.A;}
  dropAt(p){if(this.flat)return super.dropAt(p);const a=this.ctl.cam+rand(-.7,.7),d=rand(14,36);let[x,z]=this.spot(clamp(p.x+Math.cos(a)*d,12,this.map.playerMax||230),clamp(p.z+Math.sin(a)*d,this.zone[0]+4,this.zone[1]-3));return[x,z];}
  // ---- enemies ----
  lob3(u,A,deg,w){const a=deg*PI/180,h=Math.atan2(A.z-u.z,A.x-u.x),ax=Math.cos(a)*Math.cos(h),az=Math.cos(a)*Math.sin(h),ay=Math.sin(a),[mx,my,mz]=this.muzzle(u,ax,ay,az),d=Math.hypot(A.x-mx,A.z-mz),k=d*Math.tan(a)-(A.y-my);if(k<=.5)return null;return{ax,ay,az,mx,my,mz,v:Math.min(64,Math.sqrt(G*w.g*d*d/(2*Math.cos(a)**2*k)))};}
  warn(f,R){if(f.hit)this.marks.push({x:f.x,y:f.y,z:f.z,l:f.t,T:f.t,R});}
  shootAt(u,w,A,deg,spread){const e=spread*this.lv.aim*u.err,a=this.lob3(u,{x:A.x+rand(-e,e)*.85,y:A.y,z:A.z+rand(-e,e)*.85},deg,w);if(!a)return;u.ax=a.ax;u.ay=a.ay;u.az=a.az;this.shoot(u,this.load1(w,u),a.mx,a.my,a.ax*a.v,a.ay*a.v,a.mz,a.az*a.v);this.warn(this.fly(a.mx,a.my,a.ax*a.v,a.ay*a.v,w,9,a.mz,a.az*a.v),w.R);u.recoil=1;u.err=Math.max(.4,u.err*.82);this.fx.muzzle(a.mx,a.my,a.ax,a.ay,w.miss?.6:u.type==='boss'?2:1,a.mz,a.az);w.miss?this.sfx.rocket(u.x,u.z):this.sfx.shot(u.x,.7,u.z);}
  // Swing the heading round buildings, drops and the edge of the field.
  steer(u,to,dt){if(this.map.mid&&!this.cut&&!u.ally){const mid=this.map.mid,q=this.player,a=u.x>mid(u.z),b=u.flee?true:u.run?false:q.x>mid(q.z),on=u.x>111&&u.x<152&&Math.abs(u.z)<3;if(on||a!==b){const E=b?158:105,W=a?158:105;if(on)to=Math.atan2(-u.z*.6,b?9:-9);else if(Math.hypot(u.x-W,u.z)<5)to=Math.atan2(-u.z,E-u.x);else to=Math.atan2(-u.z,W-u.x);}}u.nav=(u.nav||0)-dt;if(u.nav>0)return to+u.turn;u.nav=.3;u.turn=0;const[za,zb]=this.zone,y0=u.y;for(const o of[0,.45,-.45,.9,-.9,1.4,-1.4,2,-2]){let ok=true,y=y0;for(const d of[u.hl+2,u.hl+6,u.hl+11]){const x=u.x+Math.cos(to+o)*d,z=u.z+Math.sin(to+o)*d,g=this.ter.at(x,z);if(z<za-3||z>zb+1.5||y-g>4||g-y>6||this.world.hit(x,g+1.6,z)||this.silos.some(s=>!s.dead&&Math.hypot(s.x-x,s.z-z)<4.5)||this.blocked?.(u,x,z)){ok=u.x>104&&u.x<156&&this.bridge&&!this.cut&&Math.abs(z)<2.4;if(!ok)break;}y=g;}if(ok){u.turn=o;break;}}return to+u.turn;}
  // Most attackers head for whatever you are guarding, and only turn on you when you get close to them.
  prize(u){const r=this.relay,q=this.player;if(!this.holding||u.air||u.type==='buggy'||u.type==='moto'||u.type==='drone'||u.ph<2.2||Math.hypot(q.x-u.x,q.z-u.z)<24)return null;return{x:r.x+r.nx*(.25+.5*((u.ph*5)%1)),y:r.y+Math.min(6,r.ny*.4),z:r.z+r.nz/2,vx:0,vz:0,ht:3};}
  // Can one point see another past the ground and the buildings?
  los(ax,ay,az,bx,by,bz){const d=Math.hypot(bx-ax,by-ay,bz-az),n=Math.ceil(d/2.1);for(let i=1;i<n;i++){const k=i/n,x=ax+(bx-ax)*k,y=ay+(by-ay)*k,z=az+(bz-az)*k;if(y<this.ter.at(x,z)||this.world.hit(x,y,z))return false;}return true;}
  sees(q,x,z,h=2){return this.los(q.x,q.y+3.2,q.z,x,this.ter.at(x,z)+h,z);}
  // Open ground near (x,z) that you cannot see from where you are, next to a building or behind a fold in the land.
  cover(x,z,R=26,min=46){const p=this.player;let b=null,bs=-1e9;for(let i=0;i<22;i++){const a=rand(PI*2),r=R*Math.sqrt(rand(.15,1)),[X,Z]=this.spot(clamp(x+Math.cos(a)*r,-150,252),clamp(z+Math.sin(a)*r,this.zone[0]+4,this.zone[1]-3)),d=Math.hypot(X-p.x,Z-p.z);let s=rand(2)-(d<min?(min-d)*.4:0);if(!this.sees(p,X,Z))s+=16;for(const w of this.world.list)if(!w.bridge&&X>w.x-9&&X<w.x+w.nx+9&&Z>w.z-9&&Z<w.z+w.nz+9){s+=3;break;}for(const c of this.cps||[])if(!c.done&&Math.hypot(X-c.x,Z-c.z)<14)s-=5;for(const u of this.units)if(Math.hypot(u.x-X,u.z-Z)<9)s-=4;if(s>bs){bs=s;b=[X,Z];}}return b;}
  // Which enemies your side can make out: in plain sight, close by, or giving themselves away by firing.
  spotting(dt){if((this.spT=(this.spT||0)-dt)>0)return;this.spT=.3;const p=this.player,eyes=[p,...this.units.filter(u=>u.ally&&!u.dead)];
    for(const u of this.units)if(u.foe&&!u.dead){let s=u.air||u.type==='boss'||u.recoil>.2||u.hp<u.max&&this.time-(u.hitAt||0)<6;if(!s)for(const q of eyes){const d=Math.hypot(q.x-u.x,q.z-u.z);if(d<26||d<(q===p?this.seeTo||205:Math.min(130,this.seeTo||130))&&this.los(q.x,q.y+3.4,q.z,u.x,u.y+u.ht*.75,u.z)){s=true;break;}}
      if(s){if(!u.seen&&u.wait===undefined&&u.type==='turret'&&this.t>3)this.sfx.click?.();u.seen=this.time;}else if(u.seen&&this.time-u.seen>4.5)u.seen=0;}}
  think(u,dt){const p=this.prize(u)||this.aimAt(u),dx=p.x-u.x,dz=p.z-u.z,ad=Math.hypot(dx,dz)||1,to=Math.atan2(dz,dx);u.cool-=dt*(this.feed||1);this.blind(u,p);const lead=rand(.1,1);let A={x:p.x+p.vx*lead,y:p.y+1,z:p.z+p.vz*lead};
    if(u.air)return this.stuka(u,dt,this.bombAt(u,p));if(u.run&&this.slipped(u))return;if(u.type==='drone')return this.creep(u,dt,p);if(u.flee&&this.gone(u))return;if(u.wait){const q=this.player,d=Math.hypot(q.x-u.x,q.z-u.z);if(d<u.wait||u.hp<u.max){u.wait=0;u.cool=Math.min(u.cool,1.2);if(d<70&&this.time>(this.ambT||0)){this.ambT=this.time+14;this.ui.toast('Ambush! '+u.name+' out of hiding.');this.sfx.radio();}}else{this.drive(u,0,dt);if(!u.dead)this.pose(u,dt);return;}}
    if(u.inb!==undefined&&!u.flee)this.comeOn(u,ad);
    let want=0,head=u.h;const t=u.type;
    // Reverse without turning tail when too close.
    const back=()=>{want=-.8;head=to;};
    if(u.run){want=1;const r=this.map.runZ||0;head=this.steer(u,Math.atan2(clamp(r-u.z,-8,8),-14),dt);}
    else if(this.map.goal==='bridge'&&!this.cut&&!this.endless&&u.x>104&&u.speed){// Line up with the bridge and cross it.
      want=1;head=u.x>156?Math.atan2(-u.z,152-u.x):Math.atan2(-u.z*.7,-5);if(u.x>156)head=this.steer(u,head,dt);if(ad<20)want=0;}
    else if(u.flee){want=1;head=this.steer(u,Math.atan2(clamp((u.exit||0)-u.z,-10,10),16),dt);}
    else if(t==='buggy'||t==='moto'){want=1;if(ad>u.range+6)head=this.steer(u,to,dt);else{if((u.st-=dt)<=0){u.st=rand(2,4.5);u.sd*=pick([1,1,-1]);}head=this.steer(u,to+u.sd*(HALF+clamp((u.range-ad)*.07,-.7,.7)),dt);}}
    else if(t==='boss'){if(ad>u.range){want=1;head=to;}else if(ad<u.range*.55)back();else head=to;}
    else if(u.speed){if(ad>u.range){want=1;head=this.steer(u,to,dt);}else if(ad<u.range*.45)back();else if((u.shift-=dt)<0){want=.8;head=this.steer(u,to+u.sd*HALF,dt);if(u.shift<-2.2){u.shift=rand(3,7);u.sd=pick([-1,1]);}}else head=u.v.fixed?to:to+u.sd*.5;}if(u.v.low)u.h=wrap(u.h+clamp(wrap(to-u.h),-.5*dt,.5*dt));
    if(want>0)for(const q of this.units)if(q!==u&&q.foe&&!q.air){const a=q.x-u.x,b=q.z-u.z;if(Math.hypot(a,b)<u.hl+q.hl+1&&Math.cos(wrap(Math.atan2(b,a)-u.h))>.6){want*=.25;break;}}
    const off=Math.abs(wrap(head-u.h));this.drive(u,want*(off>1.2?.15:1),dt,head);if(u.dead)return;
    // Weapons
    if(t==='truck'){this.pose(u,dt);return;}
    const level=(k,el)=>{u.ax=damp(u.ax,Math.cos(to)*Math.cos(el),k,dt);u.az=damp(u.az,Math.sin(to)*Math.cos(el),k,dt);u.ay=damp(u.ay,Math.sin(el),k,dt);};
    if(t==='buggy'||t==='moto'){level(9,clamp((p.y+1-u.y-2)/ad,-.4,.5));if(ad<u.reach&&u.cool<=0){u.burst=(u.burst??9)-1;u.cool=u.burst>0?.09:rand(1.3,2.4);if(u.burst<=0)u.burst=9;this.mg(u,p,ad,(t==='moto'?.42:.6)*this.lv.dmg);}}
    else if(t==='boss')this.bossFire(u,dt,A,ad,level,p);
    else{const arc=t==='mortar'||t==='launcher',w=t==='heavy'?E.heavy:t==='mortar'?E.mortar:t==='launcher'?E.salvo:E.shell,n=arc?3:t==='heavy'?2:1;
      if(ad<u.reach&&u.cool<=0){this.shootAt(u,w,A,arc?rand(56,66):rand(13,23),t==='mortar'?9:t==='launcher'?10:7);u.burst=(u.burst??n)-1;u.cool=u.burst>0?.45:(t==='launcher'?9:t==='heavy'?6:t==='turret'?7:5.6)+rand(0,1.6);if(u.burst<=0)u.burst=n;}
      else if(u.cool>1.2||ad>=u.reach)level(3,arc?1:.35);}
    this.pose(u,dt);}
  bossFire(u,dt,A,ad,level,p=this.player){const c=Math.cos(u.h),s=Math.sin(u.h);if(u.cool>1.5)level(1.6,.4);
    if(u.cannon>0&&u.cool<=0&&ad<u.reach){u.burst=(u.burst??3)-1;this.shootAt(u,E.boss,A,rand(22,34),8);u.cool=u.burst>0?.6:rand(4,5.4);if(u.burst<=0)u.burst=3;}
    if((u.cool2-=dt)<=0)this.barrage(u,p);
    if(u.cannon<=0&&u.rackHp<=0&&ad<36&&Math.random()<dt*9)this.mg(u,p,ad,1.1*this.lv.dmg);
    if(Math.random()<dt*9)this.fx.smoke(u.x-6.6*c,u.y+7.4,u.z-6.6*s,1.2,3,.05,.5,3.5);if(u.hp<u.max*.5&&Math.random()<dt*14)this.fx.flame(u.x+rand(-5,5),u.y+rand(4,6.5),u.z+rand(-3,3),1.3);}
  spawnWave(list){if(this.flat)return super.spawnWave(list);const p=this.player,bridge=this.map.goal==='bridge'&&!this.endless;let k=0;
    const X0=(this.map.start?.[0]??22)-22,span=this.map.span&&!bridge&&p.x>35&&p.x<118&&!this.endless,back=!bridge&&this.map.goal!=='block'&&this.map.goal!=='hold'&&p.x>200,s=back?-1:1;
    // Most of a group comes from one side. A bigger one may split up.
    const drive=this.t>3&&!bridge&&this.map.goal!=='block'&&(!span||Math.random()<.4),way=drive?this.whichWay():null,size=list.reduce((a,q)=>a+q[1],0),other=drive&&size>2&&Math.random()<.45?pick(['left','right','behind','ahead'].filter(w=>w!==way)):way;this.way=way;
    // Elite sends more of them.
    const more={buggy:1,tank:1,drone:1,mortar:1};for(const[type,n0,at]of list)for(let i=0,n=n0+(this.endless||at&&type!=='tank'||save.level<2?0:more[type]||0);i<n;i++){if(drive&&type!=='heli'){this.arrive(type,k++%3===2?other:way);continue;}let x=at?(X0?p.x+(at-22)*.68:p.x+(at-p.x)*.68)+i*6:p.x+s*(64+k*5+rand(8));if((bridge||span||this.map.goal==='block')&&!at)x=200+k*8+rand(6);else if(bridge&&x>100&&x<166)x=166+k*7;k++;const X=clamp(x,-150,this.map.span&&!bridge&&!span&&p.x<=35?88:255),c=at||span||bridge||this.map.goal==='block'||['heli','drone','boss'].includes(type)?null:this.cover(X,p.z,30,52);c?this.foe(type,c[0],99,c[1]):this.foe(type,X);}
    {const s=way&&this.hail(way!=='ahead'?way:other);if(s&&this.waveI>0){this.ui.toast(s);this.warned=true;}}
    if(this.waveI>0){this.sfx.alarm();if(p.hp<p.max){const r=Math.min(18,p.max-p.hp);p.hp+=r;this.say(p,6,'Field repair +'+Math.ceil(r),'#d8f0c0',1.1);}}}
  // ---- camera ----
  frame(real){this.nose(real);if(this.state==='play'&&this.player)this.spotting(real);this.hitT=Math.max(0,(this.hitT||0)-real);super.frame(real);}
  scope(d){const c=this.ctl,z=clamp(c.zoom+d,0,ZOOMS.length-1);if(z!==c.zoom){const A=this.sol?.A,far=A&&Math.hypot(A.x-this.player.x,A.z-this.player.z)>8,in_=!z!==!c.zoom;c.zoom=z;if(in_&&far)this.repoint(A);if(in_)c.dist=null;this.sfx.click();}}
  look(dx,dy){const c=this.ctl;if(this.state!=='play')return;if(Math.abs(dx)+Math.abs(dy)>.0005)c.quiet=0;if(save.assist&&c.lock&&!c.hard&&!c.touch){const s=Math.hypot(dx,dy)<.03?.62:1;dx*=s;dy*=s;}if(this.top){const k=46;c.tz+=dx*k;c.tx-=dy*k;this.rein();return;}const k=(c.fov||50)/50;c.cam=wrap(c.cam+dx*k);c.pitch=clamp(c.pitch-dy*k,VIEWS[c.zoom?0:save.view].low,.62);}
  camera(cam,real,asp){if(this.flat||this.state==='menu'||!this.player){CUT.uCa.value.w=0;if(this.player)this.player.v.g.visible=true;return super.camera(cam,real,asp);}
    const p=this.player,c=this.ctl,tall=asp<1;this.tall=tall;this.asp=asp;if(p.dead)c.zoom=0;const top=this.top,V=VIEWS[save.view===0||save.view===3?1:save.view];const ck=save.cockpit&&!p.dead,eye=ck||c.zoom>0,lift=((this.lift||.2)-(tall?.09:.14))*(tall?.5:.36);p.v.g.visible=!c.zoom||p.dead;if(p.v.crew)p.v.crew.visible=!ck;
    if(c.py===null)c.py=p.y;c.sx=damp(c.sx??c.tx,c.tx,5,real);c.sz=damp(c.sz??c.tz,c.tz,5,real);let[ox,oy,oz,dx,dy,dz]=this.sight();if(top){dx=.3;dy=-.954;dz=0;}const s=this.shake*this.shake*(eye?.35:.9),t=performance.now()*.03,j=(Math.sin(t*1.7)+Math.sin(t*2.9))*s*.5,k=(Math.sin(t*2.3)+Math.cos(t*3.3))*s*.5;let f=0;
    if(!eye&&!top){const back=V.back*(tall?1.12:1)*(1+(this.zoomK||0)*.3);// In front of a wall the camera jumps in at once, so it is never inside one. Over rising ground it eases in, and it always eases back out.
      const blocked=i=>{const x=ox-dx*i,y=oy-dy*i,z=oz-dz*i;return this.world.hit(x,y,z)||i>1.4&&(this.world.hit(x-dz*.4,y,z+dx*.4)||this.world.hit(x+dz*.4,y,z-dx*.4));};
      let q=back,wall=back;for(let i=1;i<=back;i+=.6)if(blocked(i)){let a=i-.6,b=i;for(let k=0;k<4;k++){const m=(a+b)/2;blocked(m)?b=m:a=m;}wall=Math.max(1.3,a-.35);break;}
      for(let i=1.5;i<=back;i+=.7)if(oy-dy*i<this.ter.at(ox-dx*i,oz-dz*i)+.9){q=Math.max(back*.55,i-.9);break;}
      c.dist=Math.min(wall,c.dist>1?damp(c.dist,q,q<c.dist?16:3,real):q);f=c.dist;}
    this.kick=Math.max(0,(this.kick||0)-real*3.6);const kk=this.kick*this.kick,base=c.fov=damp(c.fov??50,(ck?(tall?62:48):(tall?60:50)+(this.skyK||0)*5)/ZOOMS[c.zoom],14,real),fov=base*(1+kk*(c.zoom?.02:.055));if(Math.abs(cam.fov-fov)>.01||cam.near!==.25||cam.asp!==asp||cam.lf!==lift){cam.fov=fov;cam.near=.25;cam.asp=asp;cam.lf=lift;cam.setViewOffset(asp*1000,1000,0,lift*1000,asp*1000,1000);}
    cam.position.set(ox-dx*f-j*dz,Math.max(oy-dy*f,eye||top?-99:this.ter.at(ox-dx*f,oz-dz*f)+.8)+k,oz-dz*f+j*dx);{const n=eye?p.rk||0:0,m=eye?p.rr||0:0,q=(n*Math.cos(c.cam-p.h)+m*Math.sin(c.cam-p.h))*(c.zoom?18/ZOOMS[c.zoom]:26)+(top?0:kk*(c.zoom?.5/ZOOMS[c.zoom]:.9));cam.lookAt(cam.position.x+dx*50,cam.position.y+dy*50+q,cam.position.z+dz*50);}cam.far=1500;
    CUT.uCa.value.set(cam.position.x,cam.position.y,cam.position.z,eye||top||p.dead?0:1.9);CUT.uCb.value.set(p.x,p.y+1.6,p.z);this.cam.x=p.x;this.cam.y=p.y;this.cam.z=p.z;this.cam.d=30;this.cam.up=top?cam.position.y-p.y:0;}
}
