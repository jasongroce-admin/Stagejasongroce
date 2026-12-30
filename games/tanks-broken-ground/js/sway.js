// What the wind, a blast or a hard stop does to soft things: leaves, grass, flags, nets and whip antennas.
// A few linked springs run here on the processor. The graphics card bends every leaf and flag from them, so a whole
// forest costs the same few sums as one tree. The springs themselves are in softbody.js.
import * as THREE from 'three';
import {Springs,Bank,calm} from './softbody.js';
const PUFFS=4,LINKS=6;
// One gust travels over the field through eight springs.
const bank=new Bank({count:8,span:64,hz:.7,zeta:.13,couple:.45,limit:2.2,amp:.4});
// Blasts: each shoves the leaves and grass round it away, and they swing back.
const puffs=Array.from({length:PUFFS},()=>new Springs({hz:1.15,zeta:.17,limit:2.4,step:1/120})),at=new Float32Array(PUFFS*4);
// One flag cloth as a chain from the pole to its free end. All flags follow it, each a little differently.
const chain=new Springs({at:Array.from({length:LINKS},(_,i)=>[(i+1)/LINKS,0,0]),links:Array.from({length:LINKS - 1},(_,i)=>[i,i+1]),reach:.17,hz:1.7,zeta:.14,couple:.35,limit:.5,step:1/240,wind:{push:[0,0,.05],flutter:[0,.05,.55],rate:7.5,lag:[.95,0,0]}});
export const softU={uBank:{value:bank.out},uPuff:{value:at},uFlag:{value:chain.out},uSoft:{value:1},uLeaf:{value:1}};
const all=[bank,chain,...puffs];
let on=true,level=true;const less=calm();
/** The switch, and whether the graphics level allows moving leaves too. On Smooth only the flags and antennas ride the springs: they cost almost nothing. */
export function setSway(want,fits=level){on=want;level=fits;softU.uSoft.value=less?2:on?1:0;softU.uLeaf.value=less?2:on&&level?1:0;}
if(less){for(const q of all)q.still=true;setSway(true);} // the device asks for less motion: leaves and flags hang still
export const swaying=()=>softU.uSoft.value===1;
export function stepSway(dt,wind=0){if(!swaying())return;const a=Math.min(4,Math.abs(wind)),s=Math.sign(wind)||1;bank.wind.push[0]=s*(.16+.17*a);bank.wind.push[2]=.08+.05*a;bank.wind.flutter[0]=.10+.05*a;bank.wind.flutter[2]=.08+.03*a;chain.wind.flutter[2]=.42+.07*a;for(const q of all)q.advance(dt);puffs.forEach((p,i)=>{at[i*4+3]=p.out[0];});}
/** A blast of radius R metres at x, z. */
export function puff(x,z,R){if(!swaying()||R<1.5)return;let k=0,least=1e9;puffs.forEach((p,i)=>{const e=p.energy();if(e<least){least=e;k=i;}});const p=puffs[k];p.reset();at[k*4]=x;at[k*4+1]=z;at[k*4+2]=R*2.6;p.poke([0,0,0],[Math.min(16,4+R*1.7),0,0]);}
/** give(xz): how far the wind and any blast push something that stands at xz, as a share of its own reach. flagAt(u): the cloth at u along a flag. */
export const SWAY=`uniform vec3 uBank[8],uFlag[${LINKS}];uniform vec4 uPuff[${PUFFS}];uniform float uSoft,uLeaf;
vec3 puffAt(vec2 p){vec3 d=vec3(0.);for(int i=0;i<${PUFFS};i++){vec2 r=p-uPuff[i].xy;float q=dot(r,r)/max(1.,uPuff[i].z*uPuff[i].z);if(q<5.)d.xz+=r/(length(r)+.4)*uPuff[i].w*exp(-q);}return d;}
vec3 bankAt(vec2 p){float j=fract(sin(dot(floor(p*2.),vec2(12.99,78.23)))*43758.55),f=(p.x*.8+p.y*.6)/${bank.span.toFixed(1)}*8.+j*.9,q=floor(f);return mix(uBank[int(mod(q,8.))],uBank[int(mod(q+1.,8.))],smoothstep(0.,1.,f-q));}
vec3 gust(vec2 p){float f=(p.x*.8+p.y*.6)/${bank.span.toFixed(1)}*8.,q=floor(f);return mix(uBank[int(mod(q,8.))],uBank[int(mod(q+1.,8.))],smoothstep(0.,1.,f-q));} // the same wind with no jump between neighbors, for one piece of cloth
vec3 give(vec2 p){return bankAt(p)+puffAt(p);}
vec3 flagAt(float u){float f=clamp(u,0.,1.)*${LINKS}.;int i=int(min(floor(f),${LINKS - 1}.));vec3 a=i>0?uFlag[i-1]:vec3(0.);return mix(a,uFlag[i],f-float(i));}
`;
