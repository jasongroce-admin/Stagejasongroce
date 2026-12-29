// The bomber's seat. Calling an air raid puts you at the bombsight of the lead plane: the ground slides past below,
// a ladder of rings shows where the row of bombs will land, and you line it up and let go.
import * as THREE from 'three';
import {clamp,damp,rand,save} from './core.js';
import {Troops} from './troops.js';
import {E} from './game.js';
import {G} from './weapons.js';
import {KINDS,SOON,Sortie,plane,planesFor} from './air.js';
const ALT=76,RACK=13,SPEED=20,PUSH=16,FALL=(Math.sqrt(PUSH*PUSH+2*G*(ALT-RACK))-PUSH)/G,LEAD=SPEED*FALL,N=8,GAP=5.6,RUN=190;
const BOMB={...E.raid,R:6.6,dmg:85};
const iron=new THREE.MeshStandardMaterial({color:0x2c2f2b,roughness:.55,metalness:.5});
const F='"Saira Semi Condensed",sans-serif',RED='#ff4a24',TEAL='#6fe3ff',INK='rgba(12,11,8,.75)',PALE='#f3ecd2';
export class Bomber extends Troops{
  reset(){super.reset();this.bs=null;this.mk=null;this.sorties=[];}
  load(m){this.bs=this.mk=null;this.sorties=[];super.load(m);this.sfx.prop?.(false);}
  // The first raid is ready from the start.
  begin(m,endless){this.bs=this.mk=null;this.sorties=[];this.markOff=0;super.begin(m,endless);this.charge=1;this.raidTold=false;}
  // ---- the three kinds of air support ----
  paradeMore(g){super.paradeMore?.(g);for(const k of new Set(planesFor(this.map)))g.add(plane(k));}
  get air(){return KINDS[save.air]||KINDS[0];}
  get airReady(){return this.charge>=this.air.cost-1e-6;}
  // Step to the next kind, or call off the marking.
  airNext(){if(this.bs||this.state!=='play')return;this.sfx.click();if(this.mk){this.mk=null;this.ui.toast('Called off. The planes are still ready.');return;}save.air=(save.air+1)%KINDS.length;this.raidTold=this.airReady;this.ui.airKind?.();}
  // Mark the area with the gun sight. The first call shows the ring, the second sends the planes.
  mark(){const p=this.player;if(this.mk)return this.send();if(this.state!=='play'||!p||p.dead)return;if(this.sorties.length)return this.ui.toast('The planes are still over the field.');if(!this.airReady)return;
    this.mk={kind:save.air,x:p.x,z:p.z,t:0,n:0,near:false,at:performance.now()};this.start4();this.aimMark(0);this.sfx.radio();}
  // Begin on the thickest knot of enemies within reach, or on whatever the gun is pointed at.
  start4(){const m=this.mk,p=this.player,R=KINDS[m.kind].R,L=this.units.filter(u=>u.foe&&!u.dead&&!u.air&&(u.seen||u.pier||u.inb!==undefined)&&Math.hypot(u.x-p.x,u.z-p.z)<215).map(u=>({x:u.x+(u.vx||0)*SOON*.7,z:u.z+(u.vz||0)*SOON*.7}));let b=this.ctl.lock||this.sol?.A,bs=0;for(const u of L){const d=Math.hypot(u.x-p.x,u.z-p.z),n=L.filter(q=>Math.hypot(q.x-u.x,q.z-u.z)<R).length-d*.004-(d<30?1.2:0);if(n>bs){bs=n;b=u;}}if(b)this.putMark(b.x,b.z);m.cx=(m.x*2+p.x)/3;m.cz=(m.z*2+p.z)/3;}
  putMark(x,z){const m=this.mk;m.x=clamp(x,-150,255);m.z=clamp(z,-104,104);}
  // The mouse, a finger or the driving keys slide the ring over the map.
  slide(r,u){const m=this.mk;m.tall?this.putMark(m.x+u,m.z+r):this.putMark(m.x+r,m.z-u);}
  scope(d){const m=this.mk;if(!m)return super.scope(d);m.near2=d>0;this.sfx.click();}
  mapRun(real){const m=this.mk,c=this.ctl;if(c.str||c.thr)this.slide(c.str*62*real,c.thr*62*real);c.str=c.thr=0;const g=1-Math.exp(-real*3.2),w=(m.hw||60)*.5,h=(m.hh||40)*.45,dx=m.x-m.cx,dz=m.z-m.cz;m.cx+=(dx-clamp(dx,-w,w))*g;m.cz+=(dz-clamp(dz,-h,h))*g;}
  mapView(cam,asp){const m=this.mk,tall=m.tall=asp<1,V=(tall?72:58)*(m.near2?.62:1),T=Math.tan(.349),H=V/T,y=Math.max(this.ter.at(m.cx,m.cz),this.map.water?.y??-99);m.mpp=V*2/innerHeight;m.hw=tall?V:V*asp;m.hh=tall?V*asp:V;if(cam.view?.enabled)cam.clearViewOffset();cam.lf=null;cam.near=2;cam.far=1500;cam.fov=40;cam.aspect=asp;m.y??=H*.55;m.y=damp(m.y,H,6,1/60);cam.up.set(tall?1:0,0,tall?0:-1);cam.position.set(m.cx,y+m.y,m.cz);cam.lookAt(m.cx,y,m.cz);cam.updateProjectionMatrix();
    this.player.v.g.visible=true;const c=this.cam;c.x=m.cx;c.z=m.cz;c.y=y;c.d=60;c.up=m.y;}
  aimMark(){const m=this.mk;const R=KINDS[m.kind].R;m.n=0;for(const u of this.units)if(u.foe&&!u.dead&&!u.air&&(u.seen||u.pier||u.inb!==undefined)&&(Math.hypot(u.x-m.x,u.z-m.z)<R+2||Math.hypot(u.x+(u.vx||0)*SOON-m.x,u.z+(u.vz||0)*SOON-m.z)<R))m.n++;m.near=this.units.some(u=>!u.foe&&!u.dead&&Math.hypot(u.x-m.x,u.z-m.z)<R*.5);}
  send(){const m=this.mk,K=KINDS[m.kind];if(performance.now()-m.at<280)return;if(m.near){this.sfx.click();return;}this.mk=null;this.markOff=performance.now();this.charge=Math.max(0,this.charge-K.cost);this.raidTold=false;this.raidN=(this.raidN||0)+1;this.raidEnd=this.time+19;
    const s=new Sortie(this,m.kind,m.x,m.z);this.sorties.push(s);this.sfx.radio();this.ui.toast(m.kind===1?`Smoke is out. Three ${s.name}s inbound.`:`Smoke is out. ${s.name}s coming down.`);}
  // What your planes hit does not wind the bar back up.
  byAir(u,d){const c=this.charge;this.hurt(u,d,this.player);this.charge=Math.min(this.charge,c);}
  explode(x,y,z,w,...a){const c=this.charge;this.airHit=w.light?1:0;super.explode(x,y,z,w,...a);this.airHit=0;if(w.air)this.charge=Math.min(this.charge,c);}
  zoom(dt){super.zoom(dt);if(this.sorties.some(s=>s.t>1.5&&s.t<15)&&!save.cockpit){this.skyK=damp(this.skyK||0,1,2.6,dt);this.zoomK=damp(this.zoomK||0,.8,2.2,dt);}}
  strike(){if(!this.flat&&!this.bs&&(this.mk||save.air))return this.mark();
    if(this.flat){if(this.state==='play'&&this.charge>=1&&!this.strikeAt())return this.ui.toast('No enemy in sight for the bombers yet.');return super.strike();}
    if(this.bs)return this.leave(!this.bs.row);
    const p=this.player;if(this.charge<1||this.state!=='play'||!p||p.dead)return;
    // Aim the run at what you are looking at, or at the biggest group of enemies.
    const c=this.ctl,a=this.sol?.A,near=a&&this.nearest(a.x,40,null,a.z),t=c.lock||near||this.cluster()||a||{x:p.x+60,z:p.z};
    let dx=t.x-p.x,dz=t.z-p.z,l=Math.hypot(dx,dz);if(l<14){dx=Math.cos(c.cam);dz=Math.sin(c.cam);l=1;}dx/=l;dz/=l;
    // Come in from the side that catches the most enemies in one row and keeps friendly tanks out of it.
    {let best=-1e9,b=[dx,dz];for(const r of[1.1,-1.1,.7,-.7,1.5,-1.5,.35,-.35]){const c=Math.cos(r),s=Math.sin(r),x=dx*c-dz*s,z=dx*s+dz*c;let k=rand(.2);for(const u of this.units){if(u.dead||u.air)continue;const a=(u.x-t.x)*x+(u.z-t.z)*z,l=Math.abs((u.z-t.z)*x-(u.x-t.x)*z);if(Math.abs(a)<24&&l<(u.foe?7:12))k+=u.foe?1:-2;}if(k>best){best=k;b=[x,z];}}[dx,dz]=b;}
    const lat=rand(9,17)*(Math.random()<.5?-1:1),y=Math.max(this.ter.at(t.x,t.z),this.map.water?.y??-99);
    this.bs={x:t.x,z:t.z,dx,dz,px:-dz,pz:dx,y,S:-RUN,lat,want:lat,v:0,roll:0,tilt:.53,t:0,n:0,row:null,kills:this.kills,flak:.5};
    c.zoom=0;c.lock=null;c.cruise=0;this.mgOn=false;this.ui.bombsight(true);this.sfx.radio();this.sfx.prop(true);}
  leave(turned){const b=this.bs;if(!b)return;this.bs=null;this.ui.bombsight(false);this.sfx.prop(false);if(this.state!=='play')return;
    if(turned)this.ui.toast(b.S>-40?'Too late to drop. The raid is still ready.':'Raid called off. It is still ready.');
    else{const k=this.kills-b.kills;this.charge=0;this.raidTold=false;this.ui.toast(k?`Raid over. ${k} destroyed.`:'Raid over.');}}
  // Where bomb i lands if the row is dropped now.
  hit(i,b=this.bs){const s=b.S+LEAD+i*GAP;return[b.x+b.dx*s+b.px*b.lat,b.z+b.dz*s+b.pz*b.lat];}
  release(){const b=this.bs;if(!b||b.row||b.t<.5)return;this.charge=0;b.row=[];for(let i=0;i<N;i++){const[x,z]=this.hit(i);b.row.push({x,z,y:this.ter.at(x,z),at:b.S+i*GAP,own:this.units.some(u=>!u.foe&&!u.dead&&Math.hypot(u.x-x,u.z-z)<9)});}this.ui.bombsaway();this.sfx.click();}
  fire(){if(this.bs||this.mk)this.pending=false;if(this.bs)return this.release();if(this.mk)return this.send();if(performance.now()-(this.markOff||0)<450)return;return super.fire();}
  look(dx,dy){const b=this.bs,m=this.mk;if(m){const k=(this.ctl.touch?Math.min(innerWidth,innerHeight,620)/2.3:1.15/.0021)*(m.mpp||.2);return this.slide(dx*k,-dy*k*(this.ctl.touch?1.25:1));}if(!b)return super.look(dx,dy);if(!b.row&&this.state==='play')b.want=clamp(b.want+dx*34,-48,48);}
  // Your crew stays put and buttoned up while you are in the air.
  control(p,dt){if(!this.bs)return super.control(p,dt);const c=this.ctl,a=c.thr,s=c.str;c.thr=c.str=0;super.control(p,dt);c.thr=a;c.str=s;c.lock=null;}
  hurt(u,d,...a){if((this.bs||this.mk)&&u===this.player)return;if(this.airHit&&u.foe)d*=u.type==='heavy'?.25:u.type==='boss'?.4:u.type==='tank'?.65:1;super.hurt(u,d,...a);}
  sightRun(dt){const b=this.bs;b.t+=dt;b.S+=SPEED*dt;
    if(!b.row)b.want=clamp(b.want+this.ctl.str*20*dt,-48,48);
    const v=b.row?0:clamp((b.want-b.lat)*3.2,-17,17);b.v=damp(b.v,v,5,dt);if(!b.row)b.lat+=b.v*dt;b.roll=damp(b.roll,b.v*.011,4,dt);
    // After the drop the sight swings down to watch the bombs all the way in.
    b.tilt=damp(b.tilt,b.row?.1:.53,b.row?1.1:4,dt);
    if(b.row){while(b.n<N&&b.S>=b.row[b.n].at){const q=b.row[b.n++];if(q.own)continue;const y=b.y+ALT-RACK,m=this.shoot(this.player,BOMB,q.x-b.dx*LEAD,y,b.dx*SPEED,-PUSH,q.z-b.dz*LEAD,b.dz*SPEED);m?.m.traverse(o=>{if(o.isMesh)o.material=iron;});this.sfx.release();if(b.n%3===1)this.sfx.whistle(q.x,q.z,FALL);b.kick=1;}
      if(b.S>b.row[N-1].at+LEAD+SPEED*1.5)this.leave();}
    else if(b.S>-LEAD+GAP*3)this.leave(true);
    b.kick=Math.max(0,(b.kick||0)-dt*5);
    if((b.flak-=dt)<0){b.flak=rand(.35,1.1);const s=b.S+rand(10,60),l=b.lat+rand(-34,34),x=b.x+b.dx*s+b.px*l,z=b.z+b.dz*s+b.pz*l,y=b.y+rand(26,46);
      for(let i=0;i<3;i++)this.fx.add({x:x+rand(-1,1),y,z:z+rand(-1,1),vx:rand(-1,1),vy:.4,vz:rand(-1,1),life:1.5,s0:1,s1:2.6,c:[.1,.095,.09],a:.6,drag:1,w:.4});this.fx.add({x,y,z,vx:0,vy:0,vz:0,life:.12,s0:1.6,s1:.4,c:[.3,.15,.05],a:1,heat:1.6});this.sfx.play('mid',{v:.3,rate:rand(1.2,1.5)});b.jolt=rand(.4,1);}
    b.jolt=Math.max(0,(b.jolt||0)-dt*2.5);}
  frame(real){if(this.mk&&this.state==='play')this.mapRun(Math.min(real,.05));if(this.bs&&this.state!=='pause')this.sightRun(Math.min(real,.05));super.frame(real);if((this.bs||this.mk)&&this.arrow)this.arrow.visible=false;}
  step(dt){super.step(dt);if(this.state!=='menu')this.sorties=this.sorties.filter(s=>s.step(dt));if(this.mk){if(this.state!=='play'||this.player.dead)this.mk=null;else{this.mk.t+=dt;this.aimMark();}}if(this.state!=='play'||this.flat)return;if(!this.bs)this.charge=Math.min(1,this.charge+dt/95);if(this.airReady&&!this.mk&&!this.sorties.length&&!this.raidTold&&this.t>5&&!this.bs){this.raidTold=true;this.ui.hint('raid');}}
  camera(cam,real,asp){const b=this.bs;if(this.mk&&this.player)return this.mapView(cam,asp);if(!b||!this.player){if(cam.up.y!==1)cam.up.set(0,1,0);return super.camera(cam,real,asp);}
    const t=performance.now()*.001,j=(b.jolt||0)*.35+(b.kick||0)*.12,sx=Math.sin(t*1.1)*.5+Math.sin(t*31)*j,sy=Math.sin(t*.83)*.4+Math.sin(t*37)*j,X=b.x+b.dx*b.S+b.px*(b.lat+sx),Z=b.z+b.dz*b.S+b.pz*(b.lat+sx),Y=b.y+ALT+sy,d=Math.tan(b.tilt),q=Math.tan(b.roll);
    if(cam.view?.enabled)cam.clearViewOffset();cam.lf=null;cam.near=1;cam.far=1500;cam.fov=asp<1?64:58;cam.aspect=asp;cam.position.set(X,Y,Z);cam.up.set(b.dx,0,b.dz);cam.lookAt(X+b.dx*d+b.px*q,Y-1,Z+b.dz*d+b.pz*q);cam.updateProjectionMatrix();
    this.player.v.g.visible=true;const c=this.cam;c.x=X+b.dx*(d*ALT-26);c.z=Z+b.dz*(d*ALT-26);c.y=b.y;c.d=60;}
}
// The bombsight glass, drawn over the view.
export function sightView({g,h2,W,H,pt,label}){const b=g.bs,small=Math.min(W,H)<500,D=g.ter,cx=W/2,cy=H/2,R=W<H?H*.5:H*.62;
  const gnd=(x,z)=>pt(x,Math.max(D.at(x,z),g.map.water?.y??-99)+.3,z),at=(s,l)=>gnd(b.x+b.dx*s+b.px*l,b.z+b.dz*s+b.pz*l);
  h2.lineCap='round';h2.lineJoin='round';h2.textAlign='center';
  const ring=(x,z,r)=>{h2.beginPath();for(let i=0;i<=20;i++){const a=i/20*6.2832,q=gnd(x+Math.cos(a)*r,z+Math.sin(a)*r);i?h2.lineTo(q[0],q[1]):h2.moveTo(q[0],q[1]);}};
  const row=b.row||Array.from({length:N},(_,i)=>{const[x,z]=g.hit(i);return{x,z,own:g.units.some(u=>!u.foe&&!u.dead&&Math.hypot(u.x-x,u.z-z)<9)};}),foes=g.units.filter(u=>u.foe&&!u.dead&&!u.air),on=u=>row.some(q=>!q.own&&Math.hypot(u.x-q.x,u.z-q.z)<5.6+(u.hw||1.5)),hot=foes.filter(on).length;
  // The line of flight
  const line=(s0,s1,l,c,w)=>{h2.strokeStyle=c;h2.lineWidth=w;h2.beginPath();for(let i=0;i<=16;i++){const q=at(s0+(s1-s0)*i/16,l);if(q[2])continue;i?h2.lineTo(q[0],q[1]):h2.moveTo(q[0],q[1]);}h2.stroke();};
  const s0=b.S-10,s1=b.S+150;h2.setLineDash([10,8]);line(s0,s1,b.lat,INK,4);line(s0,s1,b.lat,PALE,1.6);h2.setLineDash([]);
  // The row of bombs: a strip with one ring for each bomb
  const a0=(b.row?b.row[0].at:b.S)+LEAD-5.6,a1=a0+(N-1)*GAP+11.2,col=hot?RED:PALE;
  {const q=[at(a0,b.lat-5.6),at(a0,b.lat+5.6),at(a1,b.lat+5.6),at(a1,b.lat-5.6)];h2.beginPath();q.forEach((p,i)=>i?h2.lineTo(p[0],p[1]):h2.moveTo(p[0],p[1]));h2.closePath();h2.fillStyle=hot?'rgba(255,74,36,.2)':'rgba(243,236,210,.13)';h2.fill();h2.strokeStyle=INK;h2.lineWidth=5;h2.stroke();h2.strokeStyle=col;h2.lineWidth=2.2;h2.stroke();}
  for(const q of row){ring(q.x,q.z,2.2);h2.lineWidth=4.5;h2.strokeStyle=INK;h2.stroke();h2.lineWidth=2;h2.strokeStyle=q.own?TEAL:col;h2.stroke();}
  // Who is down there
  for(const u of g.units){if(u.dead||u.air)continue;const q=gnd(u.x,u.z);if(q[2]||q[0]<-20||q[0]>W+20||q[1]<-20||q[1]>H+20)continue;const quiet=q[1]<(small?86:104);const e=pt(u.x+b.px*(u.hl+1.4),u.y+.5,u.z+b.pz*(u.hl+1.4)),r=Math.max(11,Math.abs(e[0]-q[0])),c=u.foe?(on(u)?RED:'#ff9a78'):TEAL;
    for(const[s,w]of[[INK,5],[c,2.4]]){h2.strokeStyle=s;h2.lineWidth=w;h2.beginPath();for(const[a,d]of[[-1,-1],[1,-1],[1,1],[-1,1]]){h2.moveTo(q[0]+a*r,q[1]+d*r*.5);h2.lineTo(q[0]+a*r,q[1]+d*r);h2.lineTo(q[0]+a*r*.5,q[1]+d*r);}h2.stroke();}
    if(!quiet)label(u===g.player?'You':u.name||'Enemy',q[0],q[1]-r-6,small?12:14,c,F);}
  for(const f of g.floats){const q=pt(f.x,f.y,f.z||0);h2.globalAlpha=clamp((1.5-f.l)*2);label(String(f.t),q[0],q[1]-f.l*22,17*f.s,f.c,F);h2.globalAlpha=1;}
  // Glass: dark outside the eyepiece, fine cross hairs and drift marks
  h2.fillStyle='rgba(10,9,6,.7)';h2.beginPath();h2.rect(0,0,W,H);h2.moveTo(cx+R,cy);h2.arc(cx,cy,R,0,6.2832,true);h2.fill();const v=h2.createRadialGradient(cx,cy,R*.72,cx,cy,R);v.addColorStop(0,'rgba(10,9,6,0)');v.addColorStop(1,'rgba(10,9,6,.62)');h2.fillStyle=v;h2.beginPath();h2.arc(cx,cy,R,0,6.2832);h2.fill();
  h2.strokeStyle='rgba(243,236,210,.5)';h2.lineWidth=2;h2.beginPath();h2.arc(cx,cy,R-1,0,6.2832);h2.stroke();h2.lineWidth=1;h2.beginPath();for(let i=0;i<72;i++){const a=i/72*6.2832,k=i%6?8:16;h2.moveTo(cx+Math.cos(a)*(R-4),cy+Math.sin(a)*(R-4));h2.lineTo(cx+Math.cos(a)*(R-4-k),cy+Math.sin(a)*(R-4-k));}h2.stroke();
  const deg=(Math.atan2(b.dx,-b.dz)*57.3+360)%360|0,top=small?Math.max(26,H*.045):44;label(`Altitude ${Math.round(ALT*10)} m     Heading ${String(deg).padStart(3,'0')}°`,cx,top,small?14:16,PALE,F);
  const left=b.row?0:Math.max(0,(-LEAD+GAP*3-b.S)/SPEED),msg=b.row?(b.n<N?'Bombs away':'Watch them in'):hot?'On target. Drop now':row.some(q=>q.own)?'Friendly tanks in the row':'Line up the row';
  label(msg,cx,top+(small?26:32),small?20:26,hot&&!b.row?RED:'#fff',F);if(!b.row){const w=small?120:170,k=clamp(left/((RUN-LEAD+GAP*3)/SPEED));h2.fillStyle=INK;h2.fillRect(cx-w/2-1,top+(small?35:43),w+2,6);h2.fillStyle=PALE;h2.fillRect(cx-w/2,top+(small?36:44),w*k,4);}}
