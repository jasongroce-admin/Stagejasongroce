// The newer vehicles. Each was modeled in Blender from its published measurements and packed into one small file in
// models/, which is fetched only when a battle needs it. Every part comes in two levels: bevelled and riveted up close, and
// a light one for further away that also throws the shadow.
import * as THREE from 'three';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {steel,trackM,weld as edged} from './vehicles.js';
import {Veh,SIZE,enlist} from './fleet.js';
import {flat,cloth,many,SHADE} from './slim.js';
import {crew,men,KIT} from './people.js';
import {ROSTER,build} from './fleet.js';
import * as V from './vehicles.js';
// Plain materials: colour, second colour for cloth and wood, roughness, shine.
const LOOK={steel:[0x2f2e2c,0,.52,.7],rubber:[0x1b1a19,0,.95,0],glass:[0x2c3536,0,.08,.2],grille:[0x0c0b0a,0,.9,0],brass:[0x9a7a3a,0,.4,.8],canvas:[0x736b4c,0x5c543b],wood:[0x7a5a34,0x5e4124],leather:[0x4a3322,0x38261a],track:[0x4b443c,0x57432f]};
const shade=new THREE.MeshBasicMaterial(),files=new Map(),ready=new Map();
const fill=(n,k,v)=>{const a=new Float32Array(n*k);for(let i=0;i<n;i++)for(let j=0;j<k;j++)a[i*k+j]=v[j];return new THREE.BufferAttribute(a,k);};
// Read one file: a header with the sizes of everything, then the corner points.
function open(buf){const n=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));let o=4+n;const take=(T,l)=>{const a=new T(buf,o,l);o+=a.byteLength+3&~3;return a;},sec={};
  for(const[s,mat,lod,nv,ni,x,y,z,a,b,c]of H.parts){const q=take(Uint16Array,nv*3),m=take(Int8Array,nv*4),I=take(Uint16Array,ni),P=new Float32Array(ni*3),N=new Float32Array(ni*3),O=new Float32Array(ni);
    for(let i=0;i<ni;i++){const j=I[i];P[i*3]=x+q[j*3]/65535*a;P[i*3+1]=y+q[j*3+1]/65535*b;P[i*3+2]=z+q[j*3+2]/65535*c;N[i*3]=m[j*4]/127;N[i*3+1]=m[j*4+1]/127;N[i*3+2]=m[j*4+2]/127;O[i]=m[j*4+3]/127;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.aO=O;((sec[s]??=[[],[]])[lod]).push([mat,g]);}
  return{H,sec};}
// Weld the parts of one section into as few shapes as possible: paint, plain colours and cloth.
function weld(list,high){const sets={p:[],flat:[],cloth:[]};for(const[mat,g]of list){const n=g.attributes.position.count,o=g.aO;if(mat==='p'){sets.p.push([g,o]);continue;}
    const L=mat[0]==='#'?[parseInt(mat.slice(1),16),0,.8,0]:LOOK[mat]||LOOK.steel,c=new THREE.Color(L[0]),q=g.clone(),col=new Float32Array(n*3);for(let i=0;i<n;i++){const k=1-.55*o[i];col[i*3]=c.r*k;col[i*3+1]=c.g*k;col[i*3+2]=c.b*k;}q.setAttribute('color',new THREE.BufferAttribute(col,3));
    if(L[1]){const d=new THREE.Color(L[1]);q.setAttribute('aC2',fill(n,3,[d.r,d.g,d.b]));sets.cloth.push(q);}else{q.setAttribute('aRM',fill(n,2,[L[2],L[3]]));sets.flat.push(q);}}
  const out={};if(sets.p.length){const G=edged(sets.p.map(q=>q[0].clone())),n=G.attributes.position.count,a=new Float32Array(n);let k=0;for(const[g,o]of sets.p){a.set(o,k);k+=g.attributes.position.count;}G.setAttribute('aA',new THREE.BufferAttribute(a,1));G.setAttribute('aL',new THREE.BufferAttribute(new Float32Array(n).fill(high),1));out.p=G;}
  if(sets.flat.length)out.flat=mergeGeometries(sets.flat);if(sets.cloth.length)out.cloth=mergeGeometries(sets.cloth);return out;}
const bare=g=>{const q=g.clone();for(const k in q.attributes)if(k!=='position')q.deleteAttribute(k);return q;};
class Tk extends Veh{
  // hi and lo hold the two levels of every section. Only one of them shows at a time.
  put(par,key,T){const[hi,lo]=this.src[key]||[];if(!hi)return;const A=new THREE.Group(),B=new THREE.Group(),mat={p:this.paint,flat,cloth};for(const[G,set]of[[A,hi],[B,lo]])for(const k in set){const m=new THREE.Mesh(set[k],mat[k]);m.receiveShadow=true;G.add(m);this.meshes.push(m);}B.visible=false;par.add(A,B);this.hi.push(A);this.lo.push(B);
    const dark=Object.values(lo).map(bare);if(dark.length){const m=new THREE.Mesh(T.dark[key]??=mergeGeometries(dark),shade);m.castShadow=true;m.layers.set(SHADE);m.userData.shade=1;par.add(m);this.meshes.push(m);}}
  level(far){if(far===this.isFar)return;this.isFar=far;for(const g of this.hi)g.visible=!far;for(const g of this.lo)g.visible=far;}}
// Put a vehicle together from its file.
function assemble(T,p,mark,k){const v=new Tk(),H=T.H,G=H.gun;v.paint=p;v.wmat=p;v.mk=mark;v.src=T.set;v.hi=[];v.lo=[];v.put(v.g,'hull',T);
  let t=null;if(T.set.turret||T.set.barrel||H.belt||G.L){t=v.gun(G.tx,G.ty);t.position.z=G.tz||0;v.put(t,'turret',T);v.put(v.barrel,'barrel',T);}
  // A second gun low in the hull, with its own small swing
  if(T.set.gun2){const q=H.gun2,y=new THREE.Group(),e=new THREE.Group();y.position.set(q.x,q.y,q.z);y.add(e);v.g.add(y);v.put(e,'gun2',T);v.gun2={yaw:y,tip:e,...q};}
  for(const w of H.wheels){const set=T.set[w.sec];if(!set)continue;for(const k in set[0]){const im=new THREE.InstancedMesh(set[0][k],many({p,flat,cloth}[k]),w.list.length*w.zs.length);im.castShadow=k===Object.keys(set[0])[0];im.receiveShadow=true;im.frustumCulled=false;v.g.add(im);(v.wh??=[]).push({im,list:w.list,r:w.r,zs:w.zs});}}
  if(H.belt){if(T.link){v.linkG=T.link;v.pitch=H.link.pitch;}v.belt(H.belt);}
  for(const[par,...at]of H.whips||[])v.whip(par==='hull'?v.g:t,steel,at);
  for(const c of H.men||[])men(v,c.on==='turret'?t:v.g,c.n,c.list);
  if(HATCH[k]&&t&&/^(it|pl|cn|fi|fr|au|ca|in|jp|us|uk|star)$/.test(mark))crew(v,t,mark,...HATCH[k],KIT[mark]?mark:'us');
  v.roll(0);if(!v.barrel){v.arm=0;v.hl=G.len/2*SIZE;v.hw=G.wid/2*SIZE;v.ht=G.high*SIZE;v.mh=1.6;v.muzzle=1;v.scale=SIZE;v.g.scale.setScalar(SIZE);return v;}
  v.arm(G.tx,G.ty,G.bx,G.by,G.L,G.len,G.wid,G.high);if(G.fixed)v.fixed=G.fixed;if(G.open)v.open=1;if(G.low)v.low=1;if(G.still){v.muzzle=1;v.mh=1.6;}return v;}
const base=new URL('../models/',import.meta.url);
async function read(k){const u=new URL(k+'.tk',base),r=await fetch(u);if(!r.ok)throw new Error(k+' '+r.status);const s=r.body.pipeThrough(new DecompressionStream('gzip'));return new Response(s).arrayBuffer();}
// Aeroplanes come from the same kind of file: a body, a propeller for each engine and the marks of the air force that flies it.
// name, toughness, speed, strength of its gun, and plate in millimetres with slope counted (front, side, rear)
const KINDS={b1bis:['Char B1 bis',170,5.4,.9,[72,60,55]],vickers:['Vickers 6-ton',54,7.2,.5,[17,13,8]],'7tp':['7TP',58,7.4,.55,[20,17,13]],t26:['T-26',56,6.8,.62,[18,15,15]],bt7:['BT-7',58,9.6,.62,[24,13,13]],t28:['T-28',118,6,.8,[34,24,20]],
  m13:['M13/40',74,6.4,.62,[40,26,25]],crusader:['Crusader',72,8.6,.55,[42,22,20]],stuart:['Stuart',66,9,.5,[46,26,25]],lee:['M3 Lee',118,6.4,.85,[62,38,38]],r35:['Renault R35',66,4.6,.38,[44,42,40]],type89:['Type 89',56,5.2,.5,[18,17,14]],hago2:['Ha-Go',44,8.4,.45,[14,13,12]],
  pz1:['Panzer I',30,8,.3,[15,14,13]],tks:['TKS tankette',28,8.6,.4,[10,9,8]],cv33:['L3 tankette',28,8.6,.45,[13,9,8]],tk94:['Type 94 tankette',28,8.6,.4,[12,9,8]],t20:['Komsomolets tractor',34,8.8,.4,[10,8,7]],
  ba10:['BA-10 armored car',46,9.4,.6,[14,11,8]],p178:['Panhard 178',48,10.4,.55,[17,14,8]],ab41:['AB 41 armored car',44,10.6,.5,[15,9,8]],kurogane:['Kurogane scout car',24,11.5,.5,[3,3,3]],trialce:['Gun tricycle',17,14,.7,[1,1,1]],
  gaz:['GAZ truck',40,9,0,[2,2,2]],t94truck:['Type 94 truck',42,9,0,[2,2,2]],lancia:['Lancia truck',48,8.2,0,[2,2,2]],lancia90:['90 mm gun truck',60,7,1.15,[5,3,3]],cmp:['CMP truck',42,9,0,[2,2,2]],
  g45:['45 mm anti-tank gun',44,0,.6,[7,4,3]],g47:['47 mm anti-tank gun',42,0,.58,[6,4,3]],g37:['37 mm anti-tank gun',38,0,.45,[6,4,3]],g70:['70 mm battalion gun',36,0,.6,[6,4,3]],g25:['25-pounder',60,0,.95,[9,4,3]],g2:['2-pounder',42,0,.5,[8,4,3]]};
const FILE={hago2:'hago'};
// Where the commander stands in the open hatch: measured on the turret.
const HATCH={b1bis:[-.5,.44,0],vickers:[-.16,.5,-.24],'7tp':[-.18,.54,.26],t26:[-.16,.56,-.28],m13:[-.2,.56,-.19],stuart:[-.3,.74,0],lee:[-.18,.8,.12],type89:[-.12,.72,-.18],bt7:[-.14,.56,-.25]};
Object.assign(ROSTER,KINDS);
// Aircraft: paint, and whose marks they wear where there is a choice.
const PLANES={c202:[0xa08a5c,0x5b6140,.36],sm79:[0xa08a5c,0x5b6140,.45,0x6c5236],zero:[0x3c4a38,0x35412f,.3],ki43:[0x4a5638,0x6a6a45,.35],val:[0x3c4a38,0x35412f,.3],bf109:[0x59615a,0x454e46,.45],fw190:[0xa89468,0x5c6142,.3],hs129:[0x59615a,0x454e46,.45],p38:[0x55563c,0x4c4d35,.3],b25:[0x55563c,0x4c4d35,.3],beau:[0x4a5340,0x565b5a,.45],d520:[0x5b6a5a,0x6b5440,.4,0x59616a]};
const coat=k=>{const[a,b,c,d]=PLANES[k];return V.paint(a,b,c,a,.6,d?{c3:d,k3:.22}:undefined);};
let side=null;export const setSides=m=>{side=m;};
export const flyer=k=>airplane(k,coat(k),side?.marks?.[k]);
// The plane of the battle that bombs or drops for either side, if it has one of its own.
export const sidePlane=friend=>{const k=friend?side?.me.bomber:side?.them.bomber;return k&&ready.has(k)?flyer(k):null;};
const NAME={il2:'Il-2',i16:'I-16',yak:'Yak',hurricane:'Hurricane',p40:'Kittyhawk',typhoon:'Typhoon',spitfire:'Spitfire',f4u:'Corsair',f6f:'Hellcat',p47:'Thunderbolt',p51:'Mustang',karas:'PZL.23 Karaś',p11:'PZL P.11',ki27:'Ki-27',ki30:'Ki-30',fokker:'Fokker D.XXI',i16cn:'I-16',d520:'D.520',c202:'C.202',sm79:'SM.79',b25:'B-25',beau:'Beaufighter',p38:'P-38',ki43:'Ki-43',zero:'Zero',val:'Val',bf109:'Bf 109',fw190:'Fw 190',hs129:'Hs 129'};
export const planeName=k=>NAME[k];
// An enemy that dives at you. It looks like a vehicle to the rest of the game. A battle can name several types, which take turns.
let turn=0;
export function foeDive(){const L=[side?.them.dive||[]].flat(),k=L[turn++%L.length];if(!k||!ready.has(k))return null;const g=flyer(k),v=new Veh();v.plane=k;g.scale.setScalar(1);g.position.y=1.2;g.userData={};v.g.add(g);g.traverse(o=>{if(o.isMesh)v.meshes.push(o);});v.rotor=g.prop;v.tail=new THREE.Group();v.disc=new THREE.Mesh();v.hl=4.4;v.ht=2.6;v.scale=1;v.g.scale.setScalar(1.15);return v;}
// Muzzle of the big gun low in the hull.
export function big(u){const G=u.v.gun2,s=u.v.scale,c=Math.cos(u.h),q=Math.sin(u.h),L=G.L+.3;return[u.x+(G.x*c-G.z*q)*s+u.ax*L*s,u.y+G.y*s+u.ay*L*s,u.z+(G.x*q+G.z*c)*s+u.az*L*s];}
const blur=new THREE.MeshBasicMaterial({color:0x20201e,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide});
export const hasPlane=k=>ready.has(k);
export function airplane(k,p,who){const T=ready.get(k),H=T.H,g=new THREE.Group(),b=new THREE.Group(),mat={p,flat,cloth};g.add(b);const lay=(key,par,cast)=>{const q=T.set[key]?.[0];for(const m in q||{}){const o=new THREE.Mesh(q[m],mat[m]);o.castShadow=cast;par.add(o);}};lay('hull',b,true);if(who)lay('m_'+who,b,false);
  const ps=H.props.map(([x,y,z])=>{const q=new THREE.Group(),d=new THREE.Mesh(T.disc??=new THREE.CircleGeometry(H.disc||1.6,24).rotateY(Math.PI/2),blur);q.position.set(x,y,z);d.position.set(x+.02,y,z);lay('prop',q,false);b.add(q,d);return q;});
  // one turning number drives every propeller
  g.prop={rotation:{get x(){return ps[0].rotation.x;},set x(v){ps.forEach((q,i)=>q.rotation.x=v+i*.7);}}};g.scale.setScalar(SIZE*1.05);g.rotation.order='YZX';g.userData.fx=true;g.len=H.gun.len;return g;}
// Fetch whatever a battle needs. Each file is fetched once.
export const fetchModels=ks=>Promise.all([...new Set(ks)].map(k=>files.get(k)||files.set(k,read(k).then(b=>{const T=open(b);T.set={};T.dark={};if(T.sec.link)T.link=edged(T.sec.link[0].filter(q=>q[0]==='track').map(q=>q[1].clone()));for(const s in T.sec)T.set[s]=T.sec[s].map(l=>weld(l,s==='hull'||s[0]==='w'?0:2));if(!T.set.hull)throw new Error(k);T.sec=null;ready.set(k,T);return T;}).catch(e=>{files.delete(k);throw e;})).get(k)));
export const garage=ROSTER=>{for(const k in ROSTER)enlist(k,(p,mark)=>{const T=ready.get(ROSTER[k].file||k);if(!T)throw new Error('Model not loaded: '+k);return assemble(T,p,mark,k);});};

garage(Object.fromEntries(Object.keys(KINDS).map(k=>[k,{file:FILE[k]}])));
// Which files a list of vehicles and planes needs.
export const filesOf=ks=>ks.map(k=>KINDS[k]?FILE[k]||k:PLANES[k]?k:null).filter(Boolean);
