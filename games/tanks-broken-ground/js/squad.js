// Soldiers seen up close: a modelled face, uniforms with folds and pockets, and the gear each army really carried.
// Shapes only. rig.js moves them and colours come along as [colour, shapes, kind] lists.
// Kinds tell the shader what it is looking at: 0 cloth, 1 skin, 2 leather, 3 steel, 4 wood, 5 canvas.
import * as THREE from 'three';
import {strip,box,cylX,cylY,tube} from './vehicles.js';
const PI=Math.PI,C=h=>new THREE.Color(h),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);},gs=(x,w)=>Math.exp(-x*x/(w*w));
function grid(cols,rows,f,close){const p=[],ix=[],c=[];for(let r=0;r<=rows;r++)for(let i=0;i<cols;i++){const q=f(i/cols*PI*2,r/rows);p.push(q[0],q[1],q[2]);if(q[3])c.push(...q[3]);}
  for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){const j=(i+1)%cols,a=r*cols+i,b=r*cols+j;ix.push(a,a+cols,b,b,a+cols,b+cols);}
  if(close){const t=p.length/3,k=rows*cols,q=f(0,1);let x=0,z=0;for(let i=0;i<cols;i++){x+=p[(k+i)*3];z+=p[(k+i)*3+2];}p.push(x/cols,q[1]+close,z/cols);if(c.length)c.push(...c.slice(-3));for(let i=0;i<cols;i++)ix.push(k+i,t,k+(i+1)%cols);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(c.length)g.setAttribute('tint',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const n=g.toNonIndexed();for(const k in n.attributes)if(!['position','normal','tint'].includes(k))n.deleteAttribute(k);return n;}
// ---- the head ----
// Columns are packed towards the front, where the nose and mouth are. The tint paints cheeks, lips, stubble and sockets.
export function head(q=1){const cols=q>.9?26:q>0?18:9,rows=q>.9?36:q>0?22:7,g=grid(cols,rows,(t,v)=>{const a=t-.62*Math.sin(t),e=(v-.5)*PI*.985,y=Math.sin(e),k=Math.cos(e),x=k*Math.cos(a),z=k*Math.sin(a),az=Math.abs(z),F=ss(.1,.7,x),jaw=ss(.05,-.95,y);
    let X=x*.099,Y=y*.128,Z=z*.0805;Z*=1-.15*jaw*jaw-.05*ss(.3,1,y);X+=.02*jaw+(x<0?.018*jaw:0)-.006*ss(.3,1,y);
    X+=F*(.031*gs(z,.16)*(.25+.75*ss(.12,-.24,y))*ss(.24,.05,y)*ss(-.42,-.3,y)+.008*gs(y-.26,.1)*gs(az-.3,.32)-.017*gs(az-.38,.2)*gs(y-.07,.12)+.007*gs(az-.66,.2)*gs(y+.14,.17)-.006*gs(az-.62,.17)*gs(y+.5,.17)+.0085*gs(y+.5,.05)*gs(z,.24)+.0075*gs(y+.62,.05)*gs(z,.2)-.005*gs(y+.56,.03)*gs(z,.28)+.013*gs(y+.88,.13)*gs(z,.27)-.006*gs(y+.74,.06)*gs(z,.32));
    Z+=Math.sign(z)*F*.003*gs(az-.16,.07)*gs(y+.24,.07);
    const sock=F*gs(az-.38,.2)*gs(y-.08,.12),lip=F*gs(y+.56,.085)*gs(z,.23),slit=F*gs(y+.56,.028)*gs(z,.25)+F*.7*gs(y+.36,.05)*gs(z,.13)+F*.35*gs(az-.33,.06)*gs(y+.38,.14),chk=F*gs(az-.55,.2)*gs(y+.2,.2),nose=F*gs(z,.13)*gs(y+.2,.12),stub=ss(-.3,-.55,y)*ss(-.35,.1,x),brow=F*gs(y-.235-.05*az,.05)*ss(.1,.2,az)*ss(.62,.45,az),hair=ss(.32,.12,x-.25*ss(.2,.45,y))*ss(-.42,-.12,y+.3*ss(-.1,-.5,x));
    const m=(1-.5*sock-.26*stub-.1*ss(.2,.5,y))*(1-.5*Math.min(1,slit)),r=m*(1+.05*chk+.06*nose-.1*lip),gg=m*(1-.08*chk-.07*nose-.3*lip),b=m*(1-.14*chk-.12*nose-.26*lip+.03*stub),d=Math.max(brow*.8,hair*.85);return[X,Y,Z,[r*(1-d)+.16*d,gg*(1-d)+.12*d,b*(1-d)+.1*d]];});
  return g;}
const ear=s=>grid(8,5,(t,v)=>{const e=(v-.5)*PI,k=Math.cos(e);return[-.006+Math.cos(t)*k*.017-.004*Math.sin(e),-.012+Math.sin(e)*.031,s*(.077+Math.sin(t)*k*.009+.004)];});
const orb=(r,x,y,z,sx=1,sy=1,sz=1,n=8)=>grid(n,Math.max(3,n*.6|0),(t,v)=>{const e=(v-.5)*PI,k=Math.cos(e);return[x+Math.cos(t)*k*r*sx,y+Math.sin(e)*r*sy,z+Math.sin(t)*k*r*sz];});
// ---- cloth ----
// Rings [height, half depth, half width, forward, sideways] joined smoothly, with creases pressed in. squash>1 is boxier.
export function drape(R,n=14,fold=.03,seed=1,rows=0,sq=1,cap=0){if(cap<0){const e=R.at(-1);R=[...R,[e[0]+cap,.001,.001,e[3],e[4]]];cap=0;}const N=rows||(R.length-1)*2,up=R.at(-1)[0]>R[0][0],at=v=>{const u=v*(R.length-1),i=Math.min(R.length-2,u|0),k=u-i,a=R[i],b=R[i+1],p=R[Math.max(0,i-1)],q=R[Math.min(R.length-1,i+2)];return[0,1,2,3,4].map(j=>{const A=p[j]||0,B=a[j]||0,D=b[j]||0,E=q[j]||0;return j===0?B+(D-B)*k:.5*(2*B+(D-A)*k+(2*A-5*B+4*D-E)*k*k+(3*B-A-3*D+E)*k*k*k);});};
  return grid(n,N,(t,v)=>{const[y,a,b,dx,dz]=at(up?v:1-v),c=Math.cos(t),s=Math.sin(t),w=1+fold*(Math.sin(t*2+y*31+seed)*.6+Math.sin(t*3-y*47+seed*2.3)*.5+Math.sin(t+y*83+seed*4.1)*.35);return[dx+a*Math.sign(c)*Math.abs(c)**sq*w,y,dz+b*Math.sign(s)*Math.abs(s)**sq*w];},cap);}
// A soft packed thing: pouch, pack, bag. Corners are round but the faces are flat.
let LO=false;
export function pad(w,h,d,x=0,y=0,z=0,rz=0,ry=0,n=10,sq=.45){if(LO)return box(w*.94,h*.94,d*.94).rotateZ(rz).rotateY(ry).translate(x,y,z);const g=grid(n,6,(t,v)=>{const e=(v-.5)*PI*.98,p=q=>Math.sign(q)*Math.abs(q)**sq,k=p(Math.cos(e));return[p(Math.cos(t))*k*w/2,p(Math.sin(e))*h/2,p(Math.sin(t))*k*d/2];});return g.rotateZ(rz).rotateY(ry).translate(x,y,z);}
const both=f=>[1,-1].flatMap(f);
// What each army wore in the field. skin tones stay the same; the dirt is added by the shader.
const WEAR={
  us:{coat:0x7d7350,legs:0x5d533a,web:0x8c8460,shin:0x857c5c,boot:0x3a2618,helm:0x474a31,shins:'gaiter'},
  uk:{coat:0x6b5b3e,legs:0x665639,web:0x8e8560,shin:0x8a815c,boot:0x1c1917,helm:0x55523a,shins:'anklet'},
  su:{coat:0x7c7148,legs:0x6d633f,web:0x4c3524,shin:0x1b1816,boot:0x1b1816,helm:0x414b35,shins:'boot'},
  de:{coat:0x6a6850,legs:0x646255,web:0x1d1a17,shin:0x1b1816,boot:0x1b1816,helm:0x4b4c40,shins:'boot'},
  jp:{coat:0x897b50,legs:0x7f7249,web:0x5d4329,shin:0x746842,boot:0x3b281a,helm:0x6b6040,shins:'wrap'}};
const SKIN=C(0xb29078),DARK=C(0x1c1916),STEEL=C(0x2b2c2f),BRASS=C(0x8a6b34),WHITE=C(0x8d8478);
const HELMETS={
  us:q=>[drape([[-.028,.134,.119,-.008],[-.012,.139,.124,-.006],[.03,.138,.123,-.006],[.075,.124,.11,-.008],[.112,.092,.082,-.008],[.134,.045,.04,-.008]],q?22:8,.004,1,q?10:4,1,.004),pad(.055,.012,.17,.137,-.016,0,-.22,0,10,.8)],
  uk:q=>[drape([[.03,.182,.162,.004],[.036,.186,.166,.004],[.05,.142,.127,.0],[.078,.13,.115,-.002],[.112,.098,.087,-.002],[.134,.045,.04,-.002]],q?22:8,.002,1,q?10:4,1,.004)],
  su:q=>[drape([[-.03,.14,.124,-.008],[-.016,.143,.126,-.006],[.03,.136,.12,-.004],[.08,.121,.107,-.005],[.118,.086,.077,-.006],[.14,.04,.036,-.006]],q?22:8,.002,1,q?10:4,1,.004),pad(.05,.012,.15,.135,-.006,0,-.3,0,10,.8)],
  de:q=>[drape([[-.05,.142,.131,-.03],[-.038,.142,.13,-.026],[-.012,.133,.119,-.011],[.02,.131,.117,-.005],[.075,.121,.108,-.004],[.114,.089,.08,-.004],[.136,.043,.039,-.004]],q?22:8,.002,1,q?12:4,1,.004),pad(.06,.013,.17,.128,-.02,0,-.3,0,10,.8)],
  jp:q=>[drape([[-.02,.14,.124,-.006],[-.01,.143,.126,-.006],[.0,.13,.115,-.004],[.05,.124,.11,-.004],[.1,.094,.084,-.004],[.13,.045,.04,-.004]],q?22:8,.002,1,q?10:4,1,.004),pad(.03,.012,.12,.137,-.012,0,-.2,0,8,.8)]};
// Everything one man is made of. tank: the crew's own overalls and headgear come in through hat.
export function body(n,{tank,medic,hat,cols,q=1}={}){LO=!q;const W={...WEAR[n],...cols},coat=C(W.coat),legs=C(W.legs),web=C(W.web),boot=C(W.boot),shin=C(W.shin),dk=c=>c.clone().multiplyScalar(.82),N=q?18:7,L=q?12:5,lea=n==='su'||n==='de'||n==='jp'?2:5,add=[];
  const torso=[[coat,[drape(tank?[[-.13,.118,.166],[-.03,.125,.172],[.07,.117,.158,.004],[.2,.124,.172,.01],[.33,.128,.187,.01],[.42,.106,.182,0],[.465,.078,.135,-.006],[.5,.055,.07,-.004]]
    :[[-.2,.158,.2,.004],[-.12,.146,.19],[-.02,.126,.174],[.07,.115,.156,.004],[.2,.127,.176,.012],[.33,.131,.191,.012],[.425,.112,.196,0],[.462,.092,.158,-.006],[.485,.07,.1,-.005],[.505,.055,.07,-.004]],N,.022,n.charCodeAt(0),q?18:6)],0],
    [dk(coat),[drape([[.468,.071,.08,-.004],[.5,.066,.073,0],[.535,.059,.064,.004]],q?14:8,.02,3,4),...(q?[box(.01,.44,.022,.132,.2,0,-.035),...both(s=>[pad(.022,.095,.085,.134,.305,s*.088,-.06),pad(.026,.028,.09,.139,.342,s*.088,-.06)]),...(tank?[]:both(s=>pad(.02,.09,.09,.134,-.1,s*.105,.02))),...both(s=>pad(.05,.014,.1,-.005,.447,s*.135,0,s*.05,8))]:[])],0],
    [SKIN,[drape([[.44,.054,.054,-.004],[.54,.05,.05,.006],[.62,.054,.052,.014]],q?12:7,0,1,3)],1]];
  // Belt and what hangs from it
  const BELT=[drape([[.028,.126,.171,.002],[.05,.128,.171,.002],[.074,.124,.167,.002]],N,0,1,2)];torso.push([web,BELT,lea],[n==='de'||n==='us'?STEEL:BRASS,[box(.012,.042,.05,.131,.05,0)],3]);
  const strap=s=>LO?box(.02,.36,.03,.13,.25,s*.09):tube([[.127,.07,s*.078],[.146,.27,s*.088],[.128,.4,s*.092],[.02,.462,s*.1],[-.08,.44,s*.085],[-.128,.3,s*.05],[-.122,.07,s*.03]],.0125);
  if(!tank){const P=[];
    if(n==='us'){P.push(...[.35,.75,1.15].flatMap(a=>both(s=>pad(.03,.075,.06,Math.cos(a)*.142,.045,s*Math.sin(a)*.186,0,-s*a,8))),...both(strap),pad(.11,.24,.22,-.175,.29,0),pad(.05,.11,.2,-.24,.34,0),pad(.09,.055,.24,-.17,.44,0));add.push([shin,[pad(.075,.15,.12,-.07,-.04,-.205,0,.2),cylY(.018,.018,.03,-.07,.035,-.205,8)],5],[C(0x4a3a24),[box(.02,.2,.05,-.25,.2,0)],4]);}
    if(n==='uk'){P.push(...both(s=>[pad(.06,.17,.1,.15,.16,s*.085,-.03),pad(.022,.05,.105,.182,.222,s*.085)]),...both(strap),pad(.12,.27,.26,-.185,.29,0),pad(.035,.08,.24,-.24,.38,0));add.push([C(0x5b6238),[pad(.08,.16,.13,-.09,-.05,-.2)],5],[C(0x56583a),[cylX(.045,.045,.1,-.2,-.01,.1,10)],5]);}
    if(n==='su'){P.push(...both(s=>pad(.045,.07,.1,.135,.03,s*.09)));add.push([C(0x6a6448),[tube([[-.12,.0,-.2],[.05,.1,-.21],[.165,.27,-.07],[.13,.42,.09],[.0,.5,.15],[-.13,.42,.09],[-.175,.25,-.07],[-.13,.02,-.19]],.036)],0],[C(0x746a48),[pad(.12,.27,.24,-.2,.23,.02,0,0,10,.7)],5]);}
    if(n==='de'){P.push(...both(s=>[-1,0,1].map(k=>pad(.04,.075,.046,.14-.012*Math.abs(k+s*.6),.04,s*.095+k*.047))),...both(strap),box(.05,.34,.02,-.128,.24,0));add.push([C(0x4b5148),[cylX(.05,.05,.24,-.29,.0,-.09,12).rotateY(-.5)],3],[C(0x676347),[pad(.075,.17,.18,-.12,-.07,.12)],5],[C(0x2a2622),[pad(.085,.15,.1,-.165,-.03,.17)],2],[C(0x54594c),[pad(.07,.075,.26,-.165,.35,0)],5]);}
    if(n==='jp'){P.push(...both(s=>pad(.05,.075,.12,.14,.035,s*.085)),pad(.06,.075,.17,-.14,.035,0));add.push([C(0x83764d),[pad(.12,.28,.26,-.185,.27,0)],5],[C(0x7d7047),[pad(.09,.06,.3,-.175,.43,0)],0],[C(0x6b6140),[pad(.08,.16,.12,-.06,-.04,-.2)],5]);}
    torso.push([web,P,lea],...(q||n==='su'?add:add.slice(-1)));
    if(q&&n!=='us')torso.push([STEEL,[box(.03,.22,.02,-.02,-.11,.205,.06)],3]);}
  // Head
  const hd=[[SKIN,[head(q),...(q?both(ear):[])],1]];if(q)hd.push([WHITE,both(s=>orb(.0125,.0752,.0085,s*.0305,.75,.4,1.05,8)),1],[C(0x15110e),both(s=>orb(.0056,.0822,.0088,s*.0302,.6,.85,1,6)),2]);
  if(hat)hd.push(...hat);else hd.push([C(W.helm),HELMETS[n](q).map(g=>g.rotateZ(n==='de'?.12:.07).translate(-.006,n==='uk'?.02:.05,0)),3],[DARK,LO?[]:[tube([[.012,.03,-.092],[.03,-.05,-.08],[.055,-.112,-.045],[.072,-.137,0],[.055,-.112,.045],[.03,-.05,.08],[.012,.03,.092]],.0055)],2]);
  // Sleeves: full at the shoulder, creased at the elbow, gathered at the wrist
  const uarm=[[coat,[drape([[.046,.012,.012,0],[.034,.044,.04],[0,.06,.055],[-.05,.0645,.059],[-.13,.061,.056],[-.22,.056,.052],[-.285,.05,.047]],L,.05,2,q?12:3)],0]],
    farm=[[coat,[drape([[.03,.05,.047],[-.03,.056,.052],[-.1,.05,.046],[-.165,.041,.038]],L,.055,5,q?9:3)],0],[dk(coat),[drape([[-.158,.045,.041],[-.19,.043,.039]],L,.01,1,2)],0],
      [SKIN,[drape([[-.18,.029,.026],[-.21,.032,.024],[-.255,.04,.021,.003],[-.29,.037,.02,.006]],q?9:6,0,1,q?6:3),...(q?[...[-1,-.33,.33,1].map((k,i)=>drape([[-.28,.0098,.0105,.006+k*.026],[-.315,.0095,.012,.008+k*.025,.008],[-.335+(i===3?.012:0),.008,.01,.008+k*.022,.018]],6,0,1,3,1,-.004)),drape([[-.215,.012,.012,.034],[-.25,.0115,.012,.05,.006],[-.28,.009,.01,.052,.014]],6,0,1,3,1,-.004)]:[drape([[-.28,.035,.018,.006],[-.33,.026,.014,.008,.012]],6,0,1,2)])],1]];
  // Trousers and what they are tucked into
  const S=W.shins,T=[[0.05,.07,.07],[.0,.098,.094,-.004],[-.1,.097,.09,.002],[-.24,.085,.079,.006],[-.36,.073,.068,.004],[-.45,.066,.062]];
  const thigh=[[legs,[drape(T,q?14:7,.035,4,q?12:3)],0]];
  const sh=[];const cloth=S==='boot'?[[.045,.066,.062],[-.02,.071,.066,.002],[-.07,.074,.069,-.004],[-.105,.062,.058,-.004]]:S==='anklet'?[[.045,.066,.062],[-.04,.069,.065,-.004],[-.15,.066,.06,-.008],[-.24,.066,.062,-.004],[-.28,.052,.05]]:[[.045,.066,.062],[-.03,.069,.064,.0],[-.085,.071,.066,-.004],[-.12,.058,.055,-.004]];
  sh.push([legs,[drape(cloth,L,.045,7,q?9:3)],0]);const low=S==='boot'?[[-.085,.066,.062,-.006],[-.09,.069,.065,-.008],[-.17,.066,.06,-.012],[-.27,.052,.049,-.004],[-.33,.05,.046],[-.385,.055,.045,.006]]:S==='anklet'?[[-.255,.056,.053,-.002],[-.3,.055,.051],[-.35,.056,.05,.004]]:[[-.1,.063,.059,-.006],[-.17,.062,.056,-.012],[-.26,.051,.047,-.004],[-.33,.05,.045],[-.365,.056,.048,.01]];
  sh.push([shin,[drape(low,L,S==='wrap'?.02:.014,9,q?9:3),...(S==='wrap'&&q?[-.14,-.18,-.22,-.26,-.3].map(y=>drape([[y,.0615+(y+.14)*.07,.0555+(y+.14)*.07,-.011+(-y-.14)*.05],[y-.012,.0635+(y+.14)*.07,.0575+(y+.14)*.07,-.011+(-y-.14)*.05]],10,0,1,1)):[]),...(S==='gaiter'&&q?[box(.012,.22,.008,.0,-.23,.052)]:[])],S==='boot'?2:5]);
  // Boot: heel, instep and round toe on a separate sole
  const sole=(y0,y1,k)=>grid(q?16:8,2,(t,v)=>{const c=Math.cos(t),s=Math.sin(t),x=c>0?.158*c**.75:-.072*(-c)**.7;return[x+.008,y0+(y1-y0)*v,s*(.05+.006*c)*k];},.001);
  sh.push([boot,[grid(q?16:8,q?7:4,(t,v)=>{const c=Math.cos(t),s=Math.sin(t),h=ss(0,1,v),x=c>0?(.15-(.1*h**.6))*c**(.75+.25*h):-(.066-.014*h)*(-c)**.8;return[x+.008*(1-h),-.462+v*.108+(c>0?0:0),s*(.047-.002*h+.005*c*(1-h))];},.004)],2],[DARK,[sole(-.482,-.46,1.04),box(.055,.012,.085,-.035,-.486,0)],2]);
  if(medic){const R=C(0x1c7a3c),Wh=C(0xd9d6cc);torso.push([Wh,both(s=>pad(.11,.18,.09,-.02,-.03,s*.245)),5],[R,both(s=>[box(.022,.085,.012,-.02,-.03,s*.29),box(.07,.026,.012,-.02,-.03,s*.29)]),5]);
    const m=(x,y,z,f)=>f?[box(.012,.05,.017,x,y,z),box(.012,.017,.05,x,y,z)]:[box(.017,.05,.012,x,y,z),box(.05,.017,.012,x,y,z)];
    hd.push([Wh,[pad(.014,.075,.075,.122,.092,0,.32,0,10,.9),...both(s=>pad(.075,.075,.014,-.006,.092,s*.112,0,0,10,.9))],5],[R,[...m(.131,.09,0,1),...both(s=>m(-.006,.092,s*.12,0))],5]);
    uarm.push([Wh,[drape([[-.09,.071,.066],[-.18,.066,.062]],12,.02,2,3)],5],[R,both(s=>m(0,-.135,s*.068,0)),5]);}
  LO=false;const cut=L=>L.filter(h=>h[1].length);return{torso:cut(torso),head:cut(hd),uarm,farm,thigh,shin:sh};}
// Rifles, one per army, with sling, sights and bolt. The hand is at zero and the muzzle is ahead.
export function rifle(){const WOOD=C(0x5a3a22);return[[WOOD,[drape([[-.401,.001,.001],[-.4,.058,.019],[-.36,.06,.021,-.002],[-.22,.047,.02,-.012],[-.12,.032,.018,-.02],[-.04,.026,.018,-.03],[.04,.029,.02,-.034],[.2,.026,.021,-.036],[.42,.021,.017,-.04],[.5,.016,.014,-.042],[.502,.001,.001,-.042]],10,0,1,20,.8).rotateZ(-PI/2)],4],
  [STEEL,[cylX(.0095,.0085,.6,.32,.052,0,8),box(.21,.03,.028,.06,.058,0),cylX(.007,.007,.055,-.02,.06,0,6),cylX(.0055,.0055,.05,.0,.055,.035,6),orb(.011,.0,.045,.055),box(.006,.022,.004,.87,.07,0),box(.03,.014,.018,.2,.078,0),tube([[-.01,.005,0],[.03,-.02,0],[.07,.0,0]],.004),box(.02,.045,.024,.42,.045,0)],3],
  [C(0x4a3524),[tube([[-.32,-.055,.0],[-.1,-.085,.012],[.2,-.055,.012],[.42,.02,.0]],.007)],2]];}
export {SKIN,WEAR,orb,both};
