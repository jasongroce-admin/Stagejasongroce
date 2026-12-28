// Modern army: vehicles and buildings, built with the Tanks part kit.
import * as THREE from 'three';
import {strip,box,cylX,cylY,cylZ,side,top,ball,tube,steel,rubber,glass,grille,canvas,wood,weld,paint,lamp,roll,bolts,aerial} from '../tbg/vehicles.js';
import {loft,cast,tubeGun,Veh,tyre,both,mirror,ring} from '../tbg/fleet.js';
import {slim} from '../tbg/slim.js';
const PI=Math.PI;
export const glow=(c,k=4)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)});
const optic=new THREE.MeshStandardMaterial({color:0x2a1408,roughness:.05,metalness:.6,emissive:0x552200,emissiveIntensity:.25});
// Team paint: blue for the player, red for the enemy. Set it before building a model.
export const PAINTS={p:paint(0x1d4f96,0x1a4688,.4,0x4d4a44,.6),e:paint(0x9c241a,0x861d15,.4,0x4d4a44,.6)};let TEAM=PAINTS.p;export const setTeam=s=>{TEAM=PAINTS[s];};
const red=glow(0xff2a10,3),warm=glow(0xffd9a0,1.7),blue=glow(0x58b8ff,3);
const L=(P0,y0,P1,y1)=>loft(P0,y0,P1,y1);
const sidePlates=(x0,x1,n,y,h,z)=>both(s=>Array.from({length:n},(_,i)=>box((x1-x0)/n-.03,h,.07,x0+(i+.5)*(x1-x0)/n,y,s*z,0,0,s*-.03)));
// remote weapon station
const rws=(x,y,z)=>[cylY(.2,.17,.16,x,y,z,14),box(.3,.26,.16,x,y+.3,z),box(.34,.2,.14,x+.02,y+.3,z+.2),cylX(.028,.022,.95,x+.1,y+.36,z,8),box(.2,.18,.2,x,y+.3,z-.2)];
const smoke=(x,y,z,s)=>[0,1,2,3].map(i=>cylX(.055,.055,.26,x+i*.02,y+(i%2)*.13,z+s*(i>1?.13:0),8).rotateY?box(.2,.1,.1,x+(i>>1)*.13,y+(i%2)*.13,z,.5,-s*.6):null);
export function abrams(p){const v=new Veh();v.wmat=p;const W=1.83;
  v.add(v.g,p,[side([[-3.75,.5],[-3.95,.95],[-3.9,1.5],[3.0,1.5],[3.85,1.12],[3.9,.95],[3.3,.45]],2.2,.03),
    L([[-3.95,-W],[2.6,-W],[2.6,W],[-3.95,W]],1.2,[[-3.95,-W],[2.35,-W],[2.35,W],[-3.95,W]],1.62),
    L([[2.4,-W],[3.95,-W*.98],[3.95,W*.98],[2.4,W]],1.06,[[2.3,-W],[3.9,-W*.98],[3.9,W*.98],[2.3,W]],[1.62,1.2,1.2,1.62]),
    ...both(s=>[box(6.7,.05,.02,-.4,1.64,s*W),box(.7,.06,.62,3.6,1.12,s*1.5,-.25)]),box(1.7,.16,2.6,-3,1.68),box(.14,.62,3,-3.98,1.3)]);
  v.add(v.g,p,sidePlates(-3.9,3.2,7,1.02,.72,W+.03));
  v.add(v.g,grille,[...Array.from({length:9},(_,i)=>box(.02,.05,2.4,-4.06,1.08+i*.06,0)),box(1.3,.02,2.2,-2.9,1.77)]);
  v.add(v.g,p,[...Array.from({length:11},(_,i)=>box(.05,.05,2.3,-3.5+i*.12,1.79,0,.5))]);
  v.add(v.g,steel,[...both(s=>[box(.2,.2,.08,3.88,.75,s*.7),cylZ(.05,.2,3.95,.75,s*.7,8)]),tube([[3.2,1.42,-1],[3.3,1.44,-.3],[3.2,1.45,.4],[3.3,1.42,1]],.03),box(.3,.05,.5,2.6,1.6,0,-.24)]);
  v.add(v.g,glass,[-.2,0,.2].map(z=>box(.05,.1,.16,2.45,1.68,z,-.2)));v.add(v.g,warm,both(s=>[box(.03,.09,.2,3.92,1.24,s*1.35)]));
  v.belt({x0:-2.7,x1:2.55,f:[3.3,.72,.3],r:[-3.45,.75,.33],up:[[2,1.05],[0,1.05],[-2,1.05]],z:1.47,w:.62});v.rw([-2.7,-1.8,-.95,-.1,.75,1.6,2.5].map(x=>[x,.38]),.33,[-1.47,1.47],.46);v.rw([[3.3,.72]],.31,[-1.47,1.47],.4);v.rw([[-3.45,.75]],.33,[-1.47,1.47],.5,'spk');
  const t=v.gun(-.25,1.62),P=(a)=>mirror(a);
  v.add(t,p,[L(P([[2.35,.42],[1.95,1.62],[-1.2,1.72],[-2.75,1.45]]),.08,P([[1.75,.42],[1.45,1.3],[-1.2,1.42],[-2.75,1.32]]),[.72,.78,.84,.84,.84,.84,.78,.72]),cylY(1.15,1.1,.12,0,-.02,0,28),box(.5,.5,.72,2.2,.4),
    ring(-.35,.86,.58,.34,.05),cylY(.34,.32,.08,-.35,.84,.58,20),ring(-.45,.86,-.55,.3,.045),cylY(.3,.28,.07,-.45,.84,-.55,20),box(.5,.22,.42,.85,.9,.62),cylY(.17,.17,.3,.75,.8,-.7,16),box(.26,.2,.3,.76,1.14,-.7)]);
  v.add(t,optic,[box(.02,.13,.3,1.11,.92,.62),box(.02,.12,.18,.9,1.14,-.7)]);
  v.add(t,steel,[...rws(-.3,.9,.62),...both(s=>[...[0,1,2].map(i=>tube([[-2.7,.25+i*.22,s*1.5],[-3.35,.25+i*.22,s*1.35]],.022)),box(.04,.6,.04,-3.35,.45,s*1.35)]),...[0,1,2].map(i=>tube([[-3.35,.25+i*.22,-1.35],[-3.36,.25+i*.22,0],[-3.35,.25+i*.22,1.35]],.022)),aerial(-2.4,.8,.9),aerial(-2.4,.8,-.9),...both(s=>[0,1,2].flatMap(i=>[0,1].map(k=>cylX(.06,.06,.28,.95-i*.2,.42+k*.15,s*1.62,8).rotateY(0))))]);
  v.add(t,canvas,[box(.45,.4,.9,-3.05,.48,.75),box(.45,.34,.8,-3.05,.44,-.2),roll(-3.05,.5,-.95,.7,.18)]);v.add(t,TEAM,[...both(s=>box(.95,.2,.02,-1.75,.5,s*1.62,0,-s*.17)),box(.7,.012,1.1,-1.75,.85,0)]);
  const G=5;v.add(v.barrel,p,[box(.7,.44,.62,-.1),...tubeGun([[.2,.17],[.7,.15],[.72,.1],[2.3,.095],[2.32,.14],[3.1,.14],[3.12,.09],[G-.12,.08],[G-.1,.1],[G,.1]]),box(.12,.08,.06,G-.1,.12)]);v.add(v.barrel,grille,[cylX(.06,.06,.012,G,0,0,14)]);
  return v.arm(-.25,1.62,2.3,.42,G,8,3.7,2.6);}
export function rockets(p){const v=new Veh();v.wmat2=p;
  v.add(v.g,steel,[box(6.6,.22,.9,-.2,.95),...[2.5,-1.2,-2.5].map(x=>cylZ(.1,2,x,.62,0,10)),box(.8,.5,.4,.7,.8,1),box(.8,.5,.4,.7,.8,-1),cylZ(.22,.9,.0,.85,0)]);
  v.add(v.g,p,[side([[1.25,1.05],[1.25,2.55],[1.5,2.72],[2.6,2.72],[3.1,1.95],[3.75,1.75],[3.8,1.0]],2.3,.05),box(.16,.4,2.4,3.88,.95),...both(s=>[box(1.3,.08,.5,2.5,1.25,s*1.12),box(1.7,.42,.5,-.1,1.25,s*.95),box(2.6,.07,.5,-1.85,1.3,s*1.08)]),box(4.1,.14,2.2,-1.5,1.12)]);
  v.add(v.g,glass,[box(.03,.62,1.9,2.87,2.33,0,.58),...both(s=>[box(.75,.5,.03,2.1,2.3,s*1.16)])]);v.add(v.g,grille,[box(.03,.42,1.5,3.8,1.42)]);v.add(v.g,warm,both(s=>[box(.04,.13,.2,3.96,1.02,s*.92)]));v.add(v.g,TEAM,both(s=>[box(.7,.22,.02,2.1,1.72,s*1.17)]));
  tyre(v,[[2.5,.6],[-1.2,.6],[-2.5,.6]],.6,[-1.02,1.02],.4);
  const t=v.gun(-1.75,1.25);v.add(t,p,[cylY(.8,.75,.3,0,0,0,24),...both(s=>[side([[-.5,.2],[-.4,1.1],[.3,1.0],[.6,.2]],.12,.02,s*1.0)])]);v.barrel.position.set(-.3,.95,0);v.barrel.rotation.z=.62;
  const pod=[];for(let i=0;i<3;i++)for(let j=0;j<2;j++)pod.push([.24+j*.42,(i-1)*.62]);
  v.add(v.barrel,p,[box(4.1,.1,2.05,1.1,0),box(4.1,.1,2.05,1.1,.94),...both(s=>box(4.1,.94,.08,1.1,.47,s*1)),box(.1,.94,2,-.92,.47),...[-.4,.6,1.6,2.6].map(x=>box(.08,1.02,2.12,x,.47,0)),...pod.map(([y,z])=>cylX(.2,.2,4,-.86,y,z,16))]);v.add(v.barrel,grille,pod.map(([y,z])=>cylX(.165,.165,.012,3.15,y,z,16)));v.add(v.barrel,new THREE.MeshStandardMaterial({color:0xc8c4b8,roughness:.5}),pod.map(([y,z])=>cylX(.13,.01,.3,2.92,y,z,14)));
  return v.arm(-1.75,1.25,-.3,.95,3,7.6,2.5,3.2);}
export function jet(p){const v=new Veh();const P=[[8.2,0],[4.6,.75],[2.8,1.1],[1.9,1.9],[-2.2,5.6],[-3.9,5.6],[-3.7,2.6],[-4.6,2.3],[-6.6,3.4],[-7.4,3.2],[-6.6,1.15],[-6.3,.0]];const full=[...P,...P.slice(1,-1).reverse().map(([x,z])=>[x,-z])];const sh=(k,dx=0)=>full.map(([x,z])=>[x*k+dx,z*k]);
  v.add(v.g,p,[L(sh(.86),-.42,sh(1),0),L(sh(1),0,sh(.94),.13),cast([[0,6.6,1.25,.2,1],[.32,5.4,1,.2,1],[.62,3.4,.62,.6,1],[.8,1.4,.4,2,1]]),...both(s=>[L([[-3.6,s*1.5],[-6.6,s*1.75],[-6.6,s*1.85],[-3.6,s*1.62]],.1,[[-5.6,s*2.7],[-6.9,s*2.8],[-6.9,s*2.84],[-5.6,s*2.76]],2.1),box(2.4,.75,.95,1.6,-.42,s*1.05,0,-s*.06),box(1.6,.5,.8,-6.0,.02,s*.62)])]);
  v.add(v.g,glass,[ball(.62,3.7,.62,0,2.4,.8,.85,20)]);v.add(v.g,grille,both(s=>[box(.03,.6,.8,2.82,-.4,s*1.0,.3)]));v.add(v.g,glow(0xff9040,5),both(s=>[box(.04,.32,.6,-6.82,.02,s*.62)]));v.add(v.g,TEAM,both(s=>[box(.9,.02,.5,-2.6,.15,s*3.6)]));v.g.scale.setScalar(1.15);return v;}
export function drone(p){const v=new Veh();v.add(v.g,p,[cast([[-.4,2.9,.32,0,1],[-.1,3.5,.42,.1,1],[.2,3.2,.36,.3,1],[.42,1.6,.3,1.3,1]]),L([[.7,-7.6],[.2,-7.6],[-.6,0],[.2,7.6],[.7,7.6],[1,0]],.12,[[.6,-7.5],[.25,-7.5],[-.5,0],[.25,7.5],[.6,7.5],[.9,0]],.22),...both(s=>box(1.0,.06,1.7,-3.1,.55,s*.72,0,0,-s*.7))]);v.add(v.g,steel,[box(.05,1.7,.12,-3.6,0,0),ball(.26,2.3,-.5,0),...both(s=>cylX(.08,.02,1.5,.0,-.25,s*2.4,10))]);v.add(v.g,optic,[ball(.14,2.48,-.56,0)]);v.add(v.g,TEAM,both(s=>[box(.6,.03,1.6,.25,.235,s*5.4)]));return v;}
// ---------- buildings (metres, y up, front faces +x) ----------
const conc=paint(0x8b8a82,0x77766e,.45,0x5a5142,.9),dark=paint(0x35383b,0x2b2d30,.4,0x453d31,.6),white=paint(0xc9ccc8,0xb4b7b2,.3,0x6a5f4d,.5),haz=paint(0xa87a1c,0x8c6414,.4,0x4a3b2c,.7);
export class Bld{constructor(){this.g=new THREE.Group();this.m=new Map();}
  add(mat,...gs){const l=this.m.get(mat)||this.m.set(mat,[]).get(mat);l.push(...gs.flat(3));return this;}
  done(){for(const[mat,gs]of this.m){const g=weld(gs);const n=g.attributes.position.count;const hi=mat.userData.hi??0;g.setAttribute('aL',new THREE.BufferAttribute(new Float32Array(n).fill(hi),1));const o=new THREE.Mesh(g,mat);o.castShadow=!(mat.isMeshBasicMaterial);o.receiveShadow=true;this.g.add(o);}return this.g;}}
const oct=(r,c=.42,sx=1)=>[[r*sx,r*c],[r*c*sx,r],[-r*c*sx,r],[-r*sx,r*c],[-r*sx,-r*c],[-r*c*sx,-r],[r*c*sx,-r],[r*sx,-r*c]];
const rect=(a,b)=>[[a,b],[-a,b],[-a,-b],[a,-b]];
const rail=(x0,z0,x1,z1,y,n=8)=>{const o=[];for(let i=0;i<=n;i++){const k=i/n;o.push(cylY(.03,.03,1,x0+(x1-x0)*k,y,z0+(z1-z0)*k,5));}for(const h of[.5,1])o.push(tube([[x0,y+h,z0],[(x0+x1)/2,y+h,(z0+z1)/2],[x1,y+h,z1]],.03));return o;};
const hvac=(x,y,z,w=1.6,d=1.2)=>[box(w,.9,d,x,y+.45,z),cylY(.42,.42,.08,x,y+.9,z,18)];
export function dish(b,x,y,z,r=1.9,p=white,ry=.5){const d=new THREE.LatheGeometry(Array.from({length:9},(_,i)=>new THREE.Vector2(r*i/8+.01,(i/8)**2*r*.34)),28);const q=strip(d).rotateZ(-.8).rotateY(ry).translate(x,y+r*.55,z);const back=strip(new THREE.LatheGeometry(Array.from({length:9},(_,i)=>new THREE.Vector2(r*(8-i)/8+.01,((8-i)/8)**2*r*.34-.05)),28)).rotateZ(-.8).rotateY(ry).translate(x,y+r*.55,z);b.add(p,q,back);const c=Math.cos(ry),s=Math.sin(ry);b.add(steel,cylY(.14,.12,r*.6,x,y,z,10),tube([[x,y+r*.55,z],[x+c*r*.35,y+r*.95,z-s*r*.35],[x+c*r*.72,y+r*1.25,z-s*r*.72]],.05),ball(.16,x+c*r*.72,y+r*1.25,z-s*r*.72));}
// Town hall: an armoured command centre with a control tower and a landing pad.
// Launch pad with a tall rocket and its gantry.
// Supply depot: a sunk pad with crates, containers and fuel pods.
export function pump(p){const b=new Bld();b.add(conc,box(8,.8,5,0,0));b.add(p,box(1.6,1.8,1.6,-2.8,1.3,0));b.add(steel,...both(s=>[tube([[-.9,.4,s*.8],[0,4.4,s*.15]],.13),tube([[.9,.4,s*.8],[0,4.4,s*.15]],.13)]),box(6.2,.4,.35,.2,4.6,0,.14),cylY(.05,.05,4,3.0,.8,0),box(.3,1.5,.5,-2.6,3.4,0,.1));b.add(haz,side([[2.7,4.2],[3.5,4.5],[3.45,6],[2.7,5.7]],.4,.03));b.add(dark,cylZ(1,.35,-2.4,1.7,1.1,20),cylZ(1,.35,-2.4,1.7,-1.1,20));b.add(white,cylY(1.1,1.1,2.6,2.6,.4,-1.6+3.6,20),cylY(1.1,1.1,2.6,.2,.4,2.0,20));return b.done();}
export {oct,rect,rail,hvac,L as slab,rws,optic,conc,dark,white,haz,warm,red,blue};
