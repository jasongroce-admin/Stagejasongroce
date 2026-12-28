// Knocked-out vehicles. A burnt-out tank is solid: it stops shells and everyone drives round it. The next shell that hits
// it blows it into a low heap of twisted metal, which tanks can climb and shells pass over.
import * as THREE from 'three';
import {clamp,damp,rand} from './core.js';
import {Grit} from './grit.js';
import {burnt,strip,box,cylX,cylZ,tube,weld} from './vehicles.js';
const PI=Math.PI,SOFT=new Set(['truck','buggy','moto','mortar']);
// ---- the heap ----
// A plate with its corners bent out of true
function plate(w,d,x,y,z,a,bend,t=.09){const g=new THREE.BoxGeometry(w,t,d,5,1,4),P=g.attributes.position;for(let i=0;i<P.count;i++){const u=P.getX(i)/w*2,v=P.getZ(i)/d*2;P.setY(i,P.getY(i)+bend*u*u*Math.abs(u)+bend*.6*u*v+Math.sin(u*5+v*3)*.05);P.setX(i,P.getX(i)*(1-.12*v*v));}g.computeVertexNormals();return strip(g.rotateX(a[0]).rotateY(a[1]).rotateZ(a[2]).translate(x,y,z));}
const ring=(r,w,x,y,z,a)=>[strip(new THREE.CylinderGeometry(r,r,w,14).rotateX(a).rotateZ(a*.4).translate(x,y,z)),strip(new THREE.CylinderGeometry(r*.4,r*.4,w+.12,8).rotateX(a).rotateZ(a*.4).translate(x,y,z))];
const heaps={
  tank:()=>[plate(4.6,2.3,-.2,.3,0,[.05,0,.06],.22,.16),plate(2.3,1.1,1.9,.62,.75,[.5,.3,.55],.5),plate(1.9,1.2,-1.7,.6,-.6,[-.45,.2,-.35],-.45),plate(1.6,.9,.3,.75,-1.05,[1.15,.1,.2],.3),plate(1.5,.8,-.7,.6,1.25,[-1.2,.2,-.15],.35),
    box(1.2,.55,.8,-1.3,.55,.1,.2,.4,.15),cylX(.09,.07,2.5,.2,.5,-.1,10).rotateZ(.2).rotateY(.5),tube([[-2.2,.15,-1.5],[-1.2,.5,-1.62],[-.2,.12,-1.75],[1,.22,-1.55],[2.3,.08,-1.9]],.13),tube([[-2.6,.1,1.6],[-1.3,.1,1.85],[0,.42,1.7],[1.2,.1,2]],.12),
    ...Array.from({length:9},(_,i)=>box(.24,.07,.5,2.5-i*.29,.07,1.75+Math.sin(i*1.9)*.12,Math.sin(i)*.2,i*.16)),...ring(.4,.2,2.4,.2,-1.15,.25),...ring(.4,.2,-2.5,.35,.9,1.1),...ring(.4,.2,1.1,.45,1.5,.6),...ring(.4,.2,-.3,.24,-2,.12),tube([[.6,.6,.2],[.9,1.15,.35],[.75,1.45,.1]],.035),tube([[-1,.8,-.3],[-1.35,1.25,-.5],[-1.2,1.5,-.8]],.03)],
  truck:()=>[plate(3.8,1.1,-.2,.24,0,[.03,0,.05],.2,.1),plate(1.4,1.3,1.4,.55,.2,[.35,.4,.6],.4,.05),plate(1.7,1.1,-1.5,.4,-.35,[-.3,.3,-.3],-.35,.05),plate(1.1,.7,.1,.45,.8,[-1,.2,.2],.3,.05),box(.8,.5,.55,1.6,.4,-.2,.15,.3,.1),tube([[-2,.1,-.8],[-.6,.35,-.9],[1,.1,-.85]],.06),tube([[-1.6,.3,.5],[-1.5,1.05,.4],[-1.1,1.35,.05]],.03),...ring(.4,.2,2.1,.18,.95,.2),...ring(.4,.2,-1.9,.18,1.05,.15),...ring(.4,.2,-1.7,.4,-1,1.2)]};
const made={};
export function heap(k){const g=made[k]??=weld(heaps[k]()),m=new THREE.Mesh(g,burnt);m.castShadow=m.receiveShadow=true;return m;}
// ---- how far apart two hulls are ----
// Each hull counts as a line down its middle with a radius of half its width.
const near=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,k=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1)),x=px-ax-dx*k,z=pz-az-dz*k;return[x,z,Math.hypot(x,z)];};
const line=(x,z,h,l)=>{const c=Math.cos(h)*l,s=Math.sin(h)*l;return[x-c,z-s,x+c,z+s];};
function apart(a,b){let m=null;for(const[i,s]of[[0,1],[2,1]]){const q=near(a[i],a[i+1],...b);if(!m||q[2]<m[2])m=q;const r=near(b[i],b[i+1],...a);if(r[2]<m[2])m=[-r[0]*s,-r[1]*s,r[2]];}return m;}
const spine=w=>Math.max(.1,w.hl-w.hw);
export class Wrecks extends Grit{
  // Everything burnt out that is lying about: what was knocked out just now and what was there before.
  lumps(){const L=[];for(const w of this.wrecks)if(!w.air&&w.hl)L.push(w);for(const i of this.flora.props.items)if(!i.gone&&i.k.startsWith('hulk')){if(!i.hl){i.soft=/blitz|sdkfz|kubel/.test(i.k);i.hl=3;i.hw=1.6;i.ht=i.soft?1.9:2.6;i.H=i.soft?1.3:2;i.prop=true;}i.h=i.a;L.push(i);}return this.lumpL=L;}
  // How high a crushed truck or a heap lifts what drives over it.
  crest(x,z){let y=0;for(const w of this.lumpL||[])if(w.soft){const dx=x-w.x,dz=z-w.z;if(dx>6||dx<-6||dz>6||dz<-6)continue;const c=Math.cos(w.h),s=Math.sin(w.h),k=clamp((1.45-Math.max(Math.abs(dx*c+dz*s)/w.hl,Math.abs(dz*c-dx*s)/w.hw))/.8);if(k>0)y=Math.max(y,w.H*(w.sq??1)*k*k*(3-2*k));}return y;}
  // Light vehicles go round every wreck. Tanks go round other tanks but ride up over trucks, cars, motorcycles and heaps.
  heavy(u){return u===this.player||u.type==='tank'||u.type==='heavy'||u.type==='boss'||u.type==='ally'&&!u.scout&&!u.light;}
  blocked(u,x,z){const big=this.heavy(u);for(const w of this.lumpL||[]){if(big&&w.soft)continue;const dx=w.x-x,dz=w.z-z;if(dx>8||dx<-8||dz>8||dz<-8)continue;if(near(x,z,...line(w.x,w.z,w.h,spine(w)))[2]<w.hw+u.hw+.45)return true;}return false;}
  wreckHit(u,x,z,dt){if(u.air||u.type==='drone')return[x,z];const big=this.heavy(u);for(const w of this.lumpL||[]){let dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz)||.01;if(d>u.hl+w.hl+.5)continue;
      if(big&&w.soft){const c=Math.cos(w.h),s=Math.sin(w.h);if(Math.abs(dx*c+dz*s)<w.hl+u.hw*.7&&Math.abs(dz*c-dx*s)<w.hw+u.hw*.8){const v=Math.hypot(u.vx,u.vz);if(!w.crushed&&v>.5){w.crushed=true;this.sfx.clang(w.x,w.z);this.sfx.rubble(.6);for(let i=0;i<8;i++)this.fx.spark(w.x+rand(-1.5,1.5),u.y+rand(.4,1.4),w.z+rand(-1,1),2,7,.8);for(let i=0;i<4;i++)this.fx.dust(w.x+rand(-2,2),u.y+.6,w.z+rand(-2,2),1.6);if(u===this.player){this.shake=Math.max(this.shake,w.scrap?.15:.3);if(!this.overT&&!w.scrap){this.overT=1;this.ui.toast('Tanks can climb over burnt-out trucks. Go round burnt-out tanks.');}}}if(w.crushed&&!w.scrap){w.sq=damp(w.sq??1,.5,2.6,dt);if(w.prop){w.fl=w.sq;this.flora.props.dirty=1;}else w.v.g.scale.y=w.sq;}u.slow=Math.max(u.slow,w.scrap?.05:.12);}continue;}
      // Hull against hull, whichever way the two lie
      const R=(u.hw+w.hw)*.94,q0=apart(line(x,z,u.h,spine(u)),line(w.x,w.z,w.h,spine(w)));if(q0[2]>R)continue;if(q0[2]>.05){dx=q0[0];dz=q0[1];d=q0[2];}else{dx/=d;dz/=d;d=1;q0[2]=0;}
      const n=Math.min(R-q0[2],.6),deck=this.map.span&&x>108&&x<154&&Math.abs(z)<6&&big,q=deck?.75:u.type==='boss'?.9:big?.22:.04;x+=dx/d*n*(1-q);z+=dz/d*n*(1-q);if(q>.1&&!this.world.hit(w.x-dx/d*(n*q+w.hl),(w.y||0)+1.4,w.z-dz/d*(n*q+w.hl))){w.x-=dx/d*n*q;w.z-=dz/d*n*q;if(w.prop){w.y=this.ter.at(w.x,w.z);this.flora.props.dirty=1;}}
      if(u===this.player&&Math.hypot(u.vx,u.vz)>3&&(u.vx*dx+u.vz*dz)/d<-2&&this.time>(this.bumpT||0)){this.bumpT=this.time+.7;this.sfx.clang(w.x,w.z);this.shake=Math.max(this.shake,.18);u.vx*=.4;u.vz*=.4;}}
    return[x,z];}
  // ---- shells against wrecks ----
  // The wreck that a point is inside of, if any. Heaps are too low to stop anything.
  wreckAt(x,y,z){for(const w of this.lumpL||[]){if(w.scrap||w.gone)continue;const dx=x-w.x,dz=z-w.z;if(dx>5||dx<-5||dz>5||dz<-5||y>w.y+(w.ht||2)*(w.sq??1)||y<w.y-.4)continue;const c=Math.cos(w.h),s=Math.sin(w.h);if(Math.abs(dx*c+dz*s)<w.hl*.94&&Math.abs(dz*c-dx*s)<w.hw*.94)return w;}return null;}
  stopped(p,w){if(p.t<.02)return false;const q=this.wreckAt(p.x,p.y,p.z);if(!q)return false;const mine=p.o===this.player;this.sfx.clang(p.x,p.z);if(w.small||w.light){this.fx.spark(p.x,p.y,p.z,6,9);if(w.R)this.explode(p.x,p.y,p.z,w,p.o);return true;}
    this.explode(p.x,p.y,p.z,w,p.o);if(!q.scrap)this.obliterate(q);if(mine&&!this.scrapT){this.scrapT=1;this.ui.toast('That wreck stopped your shell. It is scrap now, so the next one goes through.');}return true;}
  // Nothing left but plates, wheels and track.
  obliterate(w){if(w.scrap||w.gone)return;const y=w.y+1.1,F=this.fx,truck=w.soft;F.explosion(w.x,y,w.z,truck?3:4.2);F.debris(w.x,y,w.z,truck?1.2:2);F.spark(w.x,y,w.z,truck?14:26,19,1.3);this.sfx.boom(w.x,truck?3.4:5,w.z);this.sfx.clang(w.x,w.z);this.sfx.rubble(.5);const d=Math.hypot(w.x-this.player.x,w.z-this.player.z);this.shake=Math.max(this.shake,.42*clamp(1-d/90));
    const v={g:heap(truck?'truck':'tank'),dispose(){this.g.parent?.remove(this.g);}},o={v,x:w.x,y:w.y,z:w.z,h:w.h,roll:w.roll||0,pitch:w.pitch||0,vx:0,vy:0,vz:0,yaw:w.yaw||0,l:rand(9,15),big:.8,hl:w.hl*.92,hw:w.hw*.95,ht:.7,H:.42,soft:true,scrap:true};v.g.rotation.order='YXZ';v.g.scale.set(w.hl/3,1,w.hw/1.55);this.scene.add(v.g);
    if(w.prop){w.gone=true;this.flora.props.dirty=1;}
    else{const i=this.wrecks.indexOf(w);if(i>=0)this.wrecks.splice(i,1);
      // A turret still sitting on it goes up in the air.
      if(w.t)o.t=w.t;else if(w.v.turret&&w.v.turret.parent){const t=w.v.turret;this.scene.attach(t);o.t={m:t,vx:rand(-5,5),vy:rand(11,16),vz:rand(-4,4),w:rand(-6,6)};}
      w.v.dispose();}
    w.scrap=true;this.wrecks.push(o);this.lumps();}
  // Big bombs do the same to any wreck close by, but not to one that was only just knocked out.
  explode(x,y,z,w,...a){super.explode(x,y,z,w,...a);if(w.R>=5.4&&!w.small&&!this.flat)for(const q of[...this.lumpL||[]])if(!q.scrap&&this.time-(q.at||-9)>1&&Math.hypot(q.x-x,q.z-z)<w.R*.55&&Math.abs(q.y-y)<6)this.obliterate(q);}
  kill(u,o){super.kill(u,o);const w=this.wrecks.at(-1);if(w&&w.v===u.v){w.hl=u.hl;w.hw=u.hw;w.at=this.time;w.ht=u.ht*(w.t?.66:.92);w.soft=SOFT.has(u.type)||!!u.light;w.H=clamp(u.ht*.55,.5,1.4);}
    // The oldest wrecks far behind you go first, never the one you are about to drive into.
    const max=this.low?12:18,p=this.player;while(this.wrecks.length>max){let b=0,bd=-1;this.wrecks.forEach((q,i)=>{const d=q===w?-1:Math.hypot(q.x-p.x,q.z-p.z);if(d>bd){bd=d;b=i;}});const q=this.wrecks.splice(b,1)[0];q.v.dispose();if(q.t)this.scene.remove(q.t.m);}}
}
