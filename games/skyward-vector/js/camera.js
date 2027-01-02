// The chase camera: behind, left or right, with lag, lean, pull-back and shake like a camera ship. Plus the pilot's own seat.
import * as THREE from 'three';
import {cl,mix} from './game.js';
export const VIEWS=['center','left','right','cockpit'],VNAME={center:'Chase, behind',left:'Chase, from the left',right:'Chase, from the right',cockpit:'Cockpit'};
const ex=(k,dt)=>1-Math.exp(-k*dt);
export class Cam{
  constructor(){this.c=new THREE.PerspectiveCamera(60,1,1,16000);this.c.rotation.order='YXZ';this.mode='center';this.cut();this.t=0;this.calm=false;}
  cut(){this.q=null;}
  next(){this.mode=VIEWS[(VIEWS.indexOf(this.mode)+1)%4];this.cutT=.45;return this.mode;}
  size(w,h){this.asp=w/h;this.c.aspect=w/h;}
  fov(v){const a=this.asp;if(a<1.25){const hf=mix(62,80,cl((1.25-a)/.8,0,1))*.5,t=Math.tan(Math.min(hf,a<.8?31:40)*Math.PI/180)/a;v=Math.min(a<.8?96:82,Math.max(v,2*Math.atan(t)*180/Math.PI));}this.c.fov=v;this.c.updateProjectionMatrix();this.ty=Math.tan(v*Math.PI/360);this.tx=this.ty*a;}
  update(g,dt,T){const p=g.p,c=this.c,R=g.R;this.t+=dt;const sh=this.calm?0:g.shake*g.shake,tt=this.t*31,n=(a)=>Math.sin(tt*a)+.5*Math.sin(tt*a*2.3+a);const bo=cl((p.sp-185)/77,-.75,1);
    if(g.state==='win'){ // a wide shot from the side: the fortress goes up and you fly out of the fire
      if(!this.win){const a=p.t+1.15*(p.u>0?-1:1);this.win=[g.B.x+Math.sin(a)*1150,g.B.z-Math.cos(a)*1150];}const k=cl(g.endT/5.2,0,1),X=mix(this.win[0],g.B.x,.10*k),Z=mix(this.win[1],g.B.z,.10*k);this.fov(50);c.position.set(X+sh*n(1)*3,Math.max(T.height(X,Z)+40,g.B.y+190+50*k)+sh*n(1.3)*3,Z);c.up.set(0,1,0);c.lookAt(g.B.x,g.B.y+95,g.B.z);c.updateMatrixWorld();this.q=null;return;}
    this.win=null;if(g.state==='over'){this.fov(60);c.position.y+=dt*9;c.updateMatrixWorld();this.q=null;return;}
    if(this.mode==='cockpit'){this.fov(64+bo*6);const lag=this.q||(this.q={v:0,y:0});c.position.set(p.x,p.y+1.35,p.z);const fx=p.fx,fz=p.fz;c.position.x+=fx*2.2;c.position.z+=fz*2.2;c.rotation.set(p.pitch+sh*n(1.1)*.012,-(p.t+p.yaw)+sh*n(1.3)*.012,p.roll+sh*n(.9)*.02);c.updateMatrixWorld();return;}
    const side={center:0,left:-1,right:1}[this.mode],port=this.asp<.8;let d=(port?31:26.5)+bo*6.5,up=7.4+(side?-1.4:0),sd=side*(port?4.5:10.5);if(side)d*=.92;
    // the camera keeps its own place across the channel and catches up late, so the ship slides on the screen
    let q=this.q;if(!q||Math.abs(q.s-p.s)>200)q=this.q={u:p.u,y:p.y,s:p.s,d,sd,up,lx:0,ly:0,r:0,f:62};q.s=p.s;const follow=this.precision?6:4.8;const drift=this.precision?4.5:8;q.u+=(p.u-q.u)*ex(follow,dt);q.y+=(p.y-q.y)*ex(follow,dt);q.u=cl(q.u,p.u-drift,p.u+drift);q.y=cl(q.y,p.y-(this.precision?1.6:2.2),p.y+(this.precision?2.6:3.6));q.d+=(d-q.d)*ex(2.2,dt);q.sd+=(sd-q.sd)*ex(4.5,dt);q.up+=(up-q.up)*ex(3,dt);q.r+=((this.calm?0:p.bank*(this.precision?.16:.29))-q.r)*ex(4.4,dt);q.f+=(61+bo*11-q.f)*ex(2.5,dt);this.fov(q.f);
    const h=p.t+p.yaw*.35,fx=Math.sin(h),fz=-Math.cos(h),rx=Math.cos(h),rz=Math.sin(h);const ou=(q.u-p.u)*.92;let X=p.x-fx*q.d+Math.cos(p.t)*ou+rx*q.sd,Z=p.z-fz*q.d+Math.sin(p.t)*ou+rz*q.sd,Y=p.y+(q.y-p.y)*.9+q.up;
    // stay out of the cliff: slide in toward the ship, then up
    for(let i=0;i<6;i++){const gr=T.height(X,Z)+3.5;if(gr<Y)break;X+=(p.x-fx*9-X)*.3;Z+=(p.z-fz*9-Z)*.3;Y+=Math.min(2.5,Math.max(0,gr-Y)*.2);}const gr=Math.max(0,T.height(X,Z))+3;if(Y<gr)Y=gr;
    X+=rx*sh*n(1)*1.1;Z+=rz*sh*n(1)*1.1;Y+=sh*n(1.4)*1.1+(this.calm?0:bo>0?bo*Math.sin(tt*1.7)*.035:0);
    c.position.set(X,Y,Z);const L=side?70:95,lx=p.x+Math.sin(p.t+p.yaw*.8)*L+Math.cos(p.t)*ou*.25+rx*q.sd*.42,lz=p.z-Math.cos(p.t+p.yaw*.8)*L+Math.sin(p.t)*ou*.25+rz*q.sd*.42,ly=p.y+p.pitch*L*.62+(port?-6:-3.2);
    const dx=lx-X,dy=ly-Y,dz=lz-Z;c.rotation.set(Math.atan2(dy,Math.hypot(dx,dz))+sh*n(.8)*.01,Math.atan2(-dx,-dz),q.r+sh*n(1.2)*.018);c.updateMatrixWorld();}
  // where the gun sight on the screen points, as a direction from the ship
  ray(nx,ny,p){const c=this.c,v=new THREE.Vector3(nx,ny,.5).unproject(c).sub(c.position).normalize(),D=this.mode==='cockpit'?900:820;const x=c.position.x+v.x*D-p.x,y=c.position.y+v.y*D-p.y,z=c.position.z+v.z*D-p.z,l=Math.hypot(x,y,z);return [x/l,y/l,z/l];}
  screen(x,y,z,o={}){const v=this._v||(this._v=new THREE.Vector3());v.set(x,y,z).applyMatrix4(this.c.matrixWorldInverse);o.b=v.z>-1;o.d=-v.z;v.applyMatrix4(this.c.projectionMatrix);o.x=v.x;o.y=v.y;return o;}
}
