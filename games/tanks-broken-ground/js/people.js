// Soldiers of the period: bodies with real proportions, and each army's own headgear, coat and webbing.
import * as THREE from 'three';
import {strip,box,cylX,ball,tube,rubber,skin,brass,wood} from './vehicles.js';
import {NOISE,BUMP} from './core.js';
import {GFX} from './gfx.js';
import {head as sculpt,drape,orb} from './squad.js';
const PI=Math.PI,V3=(a)=>new THREE.Vector3(...a);
// Wool and cotton: a fine weave, soft creases and a little road dust. No scratches or shine, unlike the vehicles.
const dye=(a,b)=>{const m=new THREE.MeshStandardMaterial({color:a,roughness:.97});m.userData.c2=b;m.onBeforeCompile=s=>{s.uniforms.uN={value:NOISE};s.uniforms.uC2={value:new THREE.Color(b)};s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader='varying vec3 vO;uniform sampler2D uN;uniform vec3 uC2;float cB;'+BUMP+'\n'+s.fragmentShader.replace('#include <map_fragment>',`vec2 u=vec2(vO.x+vO.z,vO.y);vec4 f=texture2D(uN,u*vec2(1.6,1.3)),w=texture2D(uN,u*6.);cB=f.r*.016+f.b*.01+w.a*.002;diffuseColor.rgb=mix(diffuseColor.rgb,uC2,smoothstep(.35,.65,f.g))*(.74+.36*f.r+.16*w.g);`).replace('#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,cB,1.);');};return m;};
// coat, trousers, headgear, webbing, colour of the trim on the collar
const KIT={
  us:{coat:dye(0x6f6845,0x5c5638),legs:dye(0x55573a,0x474a30),web:dye(0x857a55,0x746a48),trim:dye(0x4b4a30,0x3c3b28),hat:dye(0x5a4630,0x46361f)},
  uk:{coat:dye(0x665539,0x54452d),legs:dye(0x5c4c33,0x4c3f2a),web:dye(0x8c8059,0x786d4b),trim:dye(0x4f4129,0x3f3421),hat:dye(0x1c1b1c,0x161516)},
  su:{coat:dye(0x33343a,0x292a2e),legs:dye(0x3b3b34,0x2f2f2a),web:dye(0x4a3524,0x3a2a1c),trim:dye(0x25252a,0x1e1e22),hat:dye(0x25221f,0x1b1917)},
  de:{coat:GFX.men?dye(0x6a6850,0x5a5844):dye(0x565c4e,0x474d41),legs:GFX.men?dye(0x646255,0x545248):dye(0x4f5450,0x424743),web:dye(0x1e1b18,0x171412),trim:dye(0x2f3a30,0x273028),hat:dye(0x4c5247,0x3b4038)},
  jp:{coat:dye(0x84784d,0x72673f),legs:dye(0x786c45,0x665b39),web:dye(0x5b4128,0x46311d),trim:dye(0x6a5f3b,0x574e30),hat:dye(0x6d6239,0x57502e)},
  // Italy: grey-green wool or sand linen; Poland: khaki wool; China: blue-grey cotton; Finland: grey wool under a white smock
  it:{coat:dye(0x8f8560,0x7c7350),legs:dye(0x7f7757,0x6d6648),web:dye(0x6d7058,0x5b5e48),trim:dye(0x5d6650,0x4c5442),hat:dye(0x26231f,0x1c1a17)},
  pl:{coat:dye(0x6b6544,0x585338),legs:dye(0x5f5a3d,0x4e4a32),web:dye(0x6a4a2c,0x533820),trim:dye(0x544f34,0x454029),hat:dye(0x1c1b1c,0x161516)},
  cn:{coat:dye(0x6c7680,0x5a636c),legs:dye(0x626b74,0x525a62),web:dye(0x8a7f58,0x746a48),trim:dye(0x565f68,0x484f57),hat:dye(0x555a4a,0x45493c)},
  fi:{coat:dye(0xcfd0cc,0xb2b3ae),legs:dye(0xc2c3be,0xa3a49e),web:dye(0x4c3524,0x3a281a),trim:dye(0x6f7270,0x5c5f5d),hat:dye(0x2a2622,0x201d1a)},
  fr:{coat:dye(0x3b2a1e,0x2f2117),legs:dye(0x6e6648,0x5b543b),web:dye(0x6a4a2c,0x533820),trim:dye(0x4c3a2a,0x3d2e20),hat:dye(0x4f5540,0x404633)}};
KIT.au={...KIT.uk,coat:dye(0x5d6142,0x4c5036),legs:dye(0x575b3d,0x474b31)};KIT.ca={...KIT.uk,coat:dye(0x565437,0x46442c),legs:dye(0x504e33,0x413f29)};KIT.in={...KIT.uk,coat:dye(0x565b3c,0x464a30),legs:dye(0x50553a,0x41452e)};
// Rounded slices stacked on each other: [height, half depth, half width, shift forward].
function stack(R,n=12){const p=[],ix=[];for(const[y,a,b,d=0]of R)for(let i=0;i<n;i++){const t=i/n*PI*2;p.push(d+a*Math.cos(t),y,b*Math.sin(t));}
  for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const j=(i+1)%n,a=r*n+i,b=r*n+j;ix.push(a,a+n,b,b,a+n,b+n);}
  const top=p.length/3,T=R.at(-1);p.push(T[3]||0,T[0]+.004,0);for(let i=0;i<n;i++)ix.push((R.length-1)*n+i,top,(R.length-1)*n+(i+1)%n);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return strip(g);}
const UP=new THREE.Vector3(0,1,0);
// A sleeve or trouser leg between two joints, fuller in the middle, with a rounded joint at the start.
function limb(a,b,r1,r2,n=8){const A=V3(a),d=V3(b).sub(A),l=d.length();
  if(GFX.men){const g=drape([[r1*.75,r1*.2,r1*.2],[r1*.45,r1*.8,r1*.76],[0,r1,r1*.95],[-l*.3,(r1*.65+r2*.35)*1.04,r1*.62+r2*.38],[-l*.75,r1*.2+r2*.84,r1*.2+r2*.78],[-l,r2,r2*.95]],n,l>.12?.05:.01,a[2]*9+l*20,l>.12?8:5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.normalize().negate())).translate(...a);return[strip(g)];}
  const g=new THREE.CylinderGeometry(r2,r1,l,n,2);{const p=g.attributes.position;for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i))<l*.2){p.setX(i,p.getX(i)*1.1);p.setZ(i,p.getZ(i)*1.1);}}
  g.computeVertexNormals();g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.normalize())).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);return[strip(g),ball(r1,...a,1,1,1,8)];}
// A hand: palm and curled fingers, pointing on from the forearm.
const hand=(e,h)=>{const d=V3(h).sub(V3(e)).normalize(),q=k=>[h[0]+d.x*k,h[1]+d.y*k,h[2]+d.z*k];return[...limb(h,q(.075),.036,.04,7),...limb(q(.075),q(.12),.036,.022,7)];};
// Joints for each way of sitting or standing. Hips are at zero. L and R: elbow and hand. K and F: knee and foot, left then right.
const POSE={
  hatch:{lean:.04,L:[[.05,.24,.31],[.25,.06,.33]],R:[[.16,.24,-.27],[.3,.36,-.07]],glasses:1},
  sit:{lean:-.08,L:[[.12,.25,.24],[.36,.24,.15]],R:[[.12,.25,-.24],[.36,.24,-.15]],K:[[.42,.06,.11],[.42,.06,-.11]],F:[[.5,-.36,.11],[.5,-.36,-.11]]},
  gun:{lean:.18,L:[[.2,.3,.25],[.42,.42,.07]],R:[[.14,.27,-.25],[.34,.4,-.05]],K:[[.12,-.4,.12],[.02,-.42,-.12]],F:[[.02,-.82,.13],[-.1,-.82,-.13]]},
  kneel:{lean:.22,L:[[.24,.24,.22],[.46,.28,.1]],R:[[.2,.22,-.24],[.44,.26,-.1]],K:[[.36,.02,.12],[.1,-.36,-.12]],F:[[.36,-.4,.12],[-.3,-.38,-.12]]},
  ride:{lean:.2,L:[[.28,.26,.33],[.52,.24,.31]],R:[[.28,.26,-.33],[.52,.24,-.31]],K:[[.34,-.04,.2],[.34,-.04,-.2]],F:[[.16,-.4,.2],[.16,-.4,-.2]]},
  pillion:{lean:.1,L:[[.16,.24,.25],[.36,.2,.16]],R:[[.16,.24,-.25],[.36,.2,-.16]],K:[[.3,-.02,.24],[.3,-.02,-.24]],F:[[.14,-.38,.24],[.14,-.38,-.24]],rifle:1},
  bench:{lean:.05,L:[[.14,.24,.2],[.32,.2,.05]],R:[[.14,.24,-.2],[.32,.34,-.05]],K:[[.4,.04,.1],[.4,.04,-.1]],F:[[.44,-.38,.1],[.44,-.38,-.1]],upright:1}};
// Headgear, drawn round a head whose centre is at zero.
const HATS={
  // American tanker's helmet: ribbed crown, padded ear flaps, goggles pushed up
  us:()=>({hat:[stack([[-.005,.118,.1,-.008],[.05,.124,.106,-.008],[.1,.108,.094,-.008],[.137,.066,.058,-.008]],14),...[-.05,0,.05].map(z=>tube([[-.125,.02,z],[-.07,.125,z*.9],[.035,.128,z*.9],[.11,.03,z]],.013)),...[1,-1].flatMap(s=>[box(.1,.12,.03,0,-.035,s*.098),cylEar(s,.044)])],goggles:1}),
  // Soviet padded helmet: three thick rolls over the crown and long ear pieces
  su:()=>({hat:[stack([[-.02,.12,.102,-.008],[.05,.126,.106,-.008],[.11,.1,.088,-.008],[.13,.06,.052,-.008]],14),...[-.052,0,.052].map(z=>tube([[-.128,-.02,z],[-.1,.09,z],[-.01,.145,z],[.09,.09,z],[.118,.03,z]],.021)),tube([[.1,.04,-.095],[.128,.05,0],[.1,.04,.095]],.02),...[1,-1].flatMap(s=>[box(.115,.17,.035,-.005,-.05,s*.1),cylEar(s,.05)])],goggles:1}),
  // Royal Armoured Corps beret with a headset over it
  uk:()=>({hat:[stack([[.045,.113,.097,-.004],[.07,.124,.106,-.006],[.1,.134,.118,-.012],[.122,.108,.1,-.018],[.128,.05,.05,-.02]],16),ball(.045,-.05,.09,-.115,1.5,.6,.9,8)],set:1,badge:1}),
  // German steel helmet: flared over the ears and neck, short peak
  de:()=>({hat:[stack([[-.045,.15,.132,-.012],[-.035,.146,.128,-.012],[.012,.13,.116,-.006],[.07,.122,.11,-.004],[.115,.092,.084,-.004],[.14,.05,.046,-.004]],16),box(.07,.012,.17,.135,.008,0,-.35)],strap:1}),
  cap:()=>({hat:[stack([[.03,.114,.098,-.004],[.1,.112,.094,-.012],[.125,.1,.07,-.014],[.132,.06,.03,-.014]],14),box(.085,.012,.13,.13,.034,0,-.2)],goggles:0,badge:1}),
  jp:()=>({hat:[stack([[.0,.132,.116,-.004],[.03,.126,.11,-.004],[.08,.115,.102,-.004],[.12,.08,.072,-.004],[.137,.04,.036,-.004]],16),box(.02,.09,.13,-.12,-.05,0,.15)],strap:1})};
// Italian tanker's leather helmet with its padded roll, the French one with a pad across the brow, and soft caps
HATS.it=()=>({hat:[stack([[.0,.12,.102,-.006],[.05,.122,.104,-.008],[.1,.1,.088,-.008],[.132,.055,.05,-.008]],14),stack([[.018,.13,.112,-.006],[.035,.142,.124,-.006],[.06,.142,.124,-.006],[.075,.128,.11,-.006]],16),box(.05,.15,.19,-.1,-.05,0,.12)],goggles:1});
HATS.fr=()=>({hat:[stack([[.0,.126,.11,-.006],[.05,.126,.11,-.006],[.1,.104,.092,-.008],[.136,.05,.046,-.008]],16),box(.035,.055,.17,.125,.035,0,-.1),box(.18,.02,.016,-.01,.135,0)],strap:1});
HATS.fi=()=>({hat:[stack([[-.02,.12,.102,-.008],[.05,.124,.106,-.008],[.11,.1,.088,-.008],[.13,.06,.052,-.008]],14),...[1,-1].map(s=>box(.1,.15,.025,-.005,-.045,s*.1))],goggles:1});
HATS.cn=()=>HATS.de();HATS.pl=HATS.uk;HATS.au=HATS.uk;HATS.ca=HATS.uk;HATS.in=HATS.uk;
HATS.jpcap=()=>({hat:[stack([[.02,.118,.102,-.006],[.06,.118,.102,-.006],[.1,.104,.09,-.008],[.125,.06,.054,-.008]],14),box(.075,.01,.13,.132,.03,0,-.2)],goggles:1});
HATS.itcap=()=>({hat:[stack([[.025,.118,.1,-.006],[.08,.122,.09,-.01],[.13,.1,.03,-.012],[.137,.05,.01,-.012]],14)],goggles:0,badge:1});
// Gun crews of these armies wear the infantry's coat and helmet, not the tanker's
KIT.sui={...KIT.su,coat:dye(0x6d6440,0x5a5336),legs:dye(0x5c5437,0x4b452d),hat:dye(0x414b35,0x343c2a)};KIT.uki={...KIT.uk,coat:dye(0x8a7c58,0x766a4a),legs:dye(0x82754f,0x6e6343),hat:dye(0x6a6544,0x575338)};KIT.iti={...KIT.it,hat:dye(0x6b6c50,0x585a42)};
HATS.suh=HATS.sui=()=>({hat:[stack([[-.02,.142,.126,-.006],[.05,.132,.116,-.006],[.1,.108,.096,-.006],[.14,.055,.05,-.006]],16)],strap:1});HATS.uki=()=>({hat:[stack([[.03,.185,.165,0],[.04,.187,.167,0],[.052,.14,.124,0],[.09,.122,.108,0],[.122,.07,.062,0]],18)],strap:1});HATS.iti=()=>({hat:[stack([[-.03,.136,.12,-.006],[.03,.134,.118,-.004],[.09,.114,.102,-.004],[.14,.05,.045,-.004]],16)],strap:1});
const cylEar=(s,r)=>strip(new THREE.CylinderGeometry(r,r*.9,.03,12).rotateX(PI/2).translate(-.005,-.03,s*.122));
// A face with a jaw, nose, brow, ears and eyes instead of a plain ball.
const FACE=()=>GFX.men?{skin:[strip(sculpt(.5)),ball(.02,-.004,-.012,.078,.8,1.5,.5,6),ball(.02,-.004,-.012,-.078,.8,1.5,.5,6)],dark:[1,-1].flatMap(s=>[strip(orb(.0075,.079,.0085,s*.0302,.8,.6,1.3,6)),box(.006,.007,.034,.093,.032,s*.031,0,0,s*.12)])}:({skin:[stack([[-.125,.05,.036,.03],[-.105,.076,.056,.018],[-.055,.093,.071,.006],[0,.1,.079,0],[.05,.1,.08,-.004],[.1,.08,.068,-.008],[.13,.045,.04,-.01]],14),box(.03,.05,.024,.103,-.02,0,-.32),ball(.014,.108,-.042,0,1,.8,1.5,6),box(.02,.014,.1,.09,.024,0),...[1,-1].flatMap(s=>[ball(.026,-.008,-.012,s*.08,.75,1.25,.45,7),ball(.02,.07,-.045,s*.042,1,1,1,6)]),box(.012,.011,.042,.093,-.071,0)],dark:[...[1,-1].map(s=>ball(.0105,.092,.003,s*.033,.7,.75,1.35,6)),box(.01,.006,.04,.0985,-.0705,0)]});
const spin=(gs,y,x=0,ty=0,z=0,rz=0)=>gs.map(g=>g.rotateZ(rz).rotateY(y).translate(x,ty,z));
// One man, as lists of shapes by material. o: {pose, x,y,z, turn, hat, look}
function figure(n,o){const P=POSE[o.pose||'sit'],K=KIT[n],out={coat:[],legs:[],web:[],trim:[],hat:[],skin:[],dark:[],metal:[],wood:[]},add=(k,...g)=>out[k].push(...g.flat()),bend=P.lean;
  // Coat: skirt, waist, chest, sloping shoulders
  add('coat',stack([[-.09,.13,.18],[-.02,.127,.172],[.09,.112,.152,.004],[.2,.12,.17,.01],[.32,.128,.19,.012],[.41,.112,.192,.004],[.46,.085,.15,-.004],[.49,.06,.085,-.004]],16));
  add('trim',stack([[.462,.07,.078,-.002],[.515,.062,.066,.002],[.53,.056,.06,.004]],12),box(.012,.4,.03,.128,.22,.0,-.04));
  // Belt, braces and pouches
  add('web',stack([[.045,.127,.168,.002],[.092,.126,.166,.002]],16),...[1,-1].flatMap(s=>[tube([[.125,.09,s*.075],[.142,.3,s*.09],[.07,.462,s*.1],[-.06,.455,s*.09],[-.125,.3,s*.05],[-.12,.09,s*.03]],.013)]),box(.05,.085,.075,.125,.045,.1),box(.05,.085,.075,.125,.045,-.1));add('metal',box(.012,.04,.05,.131,.068,0));
  add('metal',...[.14,.21,.28,.35].map(y=>ball(.007,.137,y,.0,.6,1,1,5)));
  for(const[s,A]of[[1,P.L],[-1,P.R]]){const S=[0,.405,s*.185];add('coat',limb(S,A[0],.068,.052),limb(A[0],A[1],.05,.038));add('trim',limb([A[1][0]*.9+A[0][0]*.1,A[1][1]*.9+A[0][1]*.1,A[1][2]*.9+A[0][2]*.1],A[1],.043,.043,8));add('skin',hand(A[0],A[1]));}
  add('skin',limb([0,.47,0],[.012,.585,0],.056,.052));
  if(P.glasses){const[x,y,z]=[.34,.4,-.03];add('dark',...[1,-1].flatMap(s=>[cylX(.024,.031,.1,x-.02,y,z+s*.034,10),cylX(.017,.02,.05,x-.07,y,z+s*.032,8)]),box(.05,.018,.07,x,y+.01,z),tube([[x-.02,y,z],[.17,.33,-.06],[.02,.5,-.08]],.006));}
  if(P.rifle){add('wood',box(.05,.95,.04,-.17,.24,.03,.0,0,.45));add('metal',box(.022,.4,.022,-.17,.62,.24,0,0,.45));}
  // Tilt everything above the belt, then add the legs, which do not tilt.
  for(const k in out)out[k]=out[k].map(g=>g.rotateZ(-bend));
  if(P.K&&!o.half)for(const i of[0,1]){const s=i?-1:1,k=P.K[i],f=P.F[i],d=V3(f).sub(V3(k)),m=[k[0]+d.x*.45,k[1]+d.y*.45,k[2]+d.z*.45];add('legs',limb([0,-.05,s*.09],k,.088,.066),limb(k,m,.066,.056));add('dark',limb(m,f,.06,.05),stack([[0,.13,.045,.055],[.045,.125,.044,.05],[.085,.06,.045,0]],10).translate(f[0],f[1]-.075,f[2]));}
  // Head on top of the leaning neck
  const c=Math.cos(bend),s=Math.sin(bend),hx=.02*c+.69*s,hy=.69*c-.02*s,head={skin:[],hat:[],dark:[],metal:[],glass:[]},F=FACE(),H=HATS[o.hat||n]();if(GFX.men){const up=(o.hat||n)==='de'?.045:.026;H.hat=H.hat.map(g=>g.rotateZ(.08).translate(-.005,up,0));}
  head.skin.push(...F.skin);head.dark.push(...F.dark);head.hat.push(...H.hat);
  if(H.goggles)head.dark.push(tube([[.06,.045,-.105],[.115,.075,-.05],[.125,.078,0],[.115,.075,.05],[.06,.045,.105]],.012),...[1,-1].map(k=>cylX(.028,.03,.02,.108,.078,k*.036,10)));
  if(H.set)head.dark.push(tube([[0,-.02,-.1],[-.01,.1,-.11],[-.012,.142,0],[-.01,.1,.11],[0,-.02,.1]],.009),cylEar(1,.036),cylEar(-1,.036));
  if(H.strap)head.dark.push(tube([[.02,.0,-.092],[.05,-.09,-.055],[.06,-.135,0],[.05,-.09,.055],[.02,0,.092]],.006));
  if(H.badge)head.metal.push(ball(.014,.122,.085,.03,.4,1.2,1,6));
  return{out,head,neck:[hx,hy-.1,0]};}
const MAT=K=>({coat:K.coat,legs:K.legs,web:K.web,trim:K.trim,hat:K.hat,skin,dark:rubber,metal:brass,wood});
// Put a group of men on part of a vehicle. Shapes of the same material are welded together to keep drawing cheap.
export function men(v,par,n,list){const all={},M=MAT(KIT[n]),put=(k,g)=>(all[k]??=[]).push(...g);
  for(const o of list){const f=figure(n,o),T=o.turn||0,pos=[o.x,o.y,o.z];for(const k in f.head)f.head[k]=spin(f.head[k],o.look||0,f.neck[0],f.neck[1]+.1,0);for(const src of[f.out,f.head])for(const k in src)if(src[k].length)put(k,spin(src[k],T,...pos));}
  for(const k in all)v.add(par,M[k],all[k]).userData.man=1;}
// The commander, standing in the open hatch with field glasses. The head is a part of its own so that it can look about.
export function crew(v,t,mark,x,y,z,kind){const n=kind||(KIT[mark]&&mark!=='uk'&&mark)||(mark==='red'?'su':v.uk?'uk':'us'),c=new THREE.Group(),K=MAT(KIT[n]),f=figure(n,{pose:'hatch'}),h=new THREE.Group();c.position.set(x,y-.02,z);c.scale.setScalar(.98);t.add(c);for(const k in f.out)if(f.out[k].length)v.add(c,K[k],f.out[k]);h.position.set(...f.neck);c.add(h);for(const k in f.head)if(f.head[k].length)v.add(h,K[k],f.head[k].map(g=>g.translate(0,.1,0)));v.crew=c;v.head=h;v.army=n;}
export {KIT,HATS,FACE,stack,limb,hand};
