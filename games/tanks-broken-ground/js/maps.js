// Thirteen real battles, in order of date. The ground in each comes from real elevation data (see dem.js).
// Distances are squeezed so a battle fits in a few minutes, and hills are drawn taller than life. Change numbers here to retune a battle.
import {fbm,noise2,smooth,lerp,seeded} from './core.js';
import {B,L} from './structures.js';
import {ground,DEM} from './dem.js';
import {STREETS} from './streets.js';
const STONE=[[.95,.9,.82],[.86,.82,.76],[1,.94,.86]];
// How the houses of each place are built: walls, roof, tints, share already in ruins, share of two-storey houses.
const TOWN={raseiniai:{w:[L.LOGWIN],roof:L.THATCH,t:[[.95,.86,.74],[.84,.74,.62],[1.02,.92,.8]],ruin:.05,two:0},
stalingrad:{w:[L.LOGWIN,L.BRICKWIN],roof:L.ROOF,t:[[.8,.74,.66],[.72,.6,.54],[.88,.8,.7]],ruin:.5,two:.2,hi:[1,2]},
kasserine:{w:[L.PLASTERWIN],flat:1,t:[[1,.94,.82],[.95,.88,.74],[1,.92,.78]],ruin:.15,two:.15},
prokhorovka:{w:[L.LOGWIN],roof:L.THATCH,t:[[1,.9,.78],[.86,.76,.66],[1.05,.95,.84]],ruin:.2,two:0},
hill112:{w:[L.STONEWIN],roof:L.SLATE,t:STONE,ruin:.28,two:.7},
nijmegen:{w:[L.BRICKWIN,L.BRICKWIN,L.PLASTERWIN,L.STONEWIN],roof:L.SLATE,t:[[.78,.8,.78],[.66,.68,.68],[.9,.92,.88],[.74,.8,.76]],ruin:.16,two:.9,hi:[2,2]},
troisponts:{w:[L.STONEWIN,L.PLASTERWIN,L.TIMBERWIN],roof:L.SLATE,t:[[.88,.88,.88],[.96,.94,.9],[1,.95,.86]],ruin:.06,two:.7},
bastogne:{w:[L.STONEWIN],roof:L.SLATE,t:[[.82,.82,.84],[.92,.9,.88],[.76,.76,.78]],ruin:.3,two:.65},
cologne:{w:[L.BRICKWIN,L.PLASTERWIN,L.STONEWIN],roof:L.SLATE,t:[[.92,.84,.8],[.95,.9,.8],[.8,.76,.72],[1,.94,.86],[.84,.74,.68]],ruin:.8,two:1,hi:[2,4]},
remagen:{w:[L.TIMBERWIN,L.PLASTERWIN],roof:L.SLATE,t:[[1,.96,.88],[.96,.9,.82],[.92,.86,.78]],ruin:.18,two:.85},
zossen:{w:[L.PLASTERWIN,L.BRICKWIN],roof:L.ROOF,t:[[.92,.88,.78],[.84,.72,.64],[.96,.9,.8]],ruin:.12,two:.6}};
// Lay the real streets, then put the town up along them.
function town(m,t,add){const S=STREETS[m.id],T=TOWN[m.id],r=seeded(m.seed+5),p=placer(t,add,.6,3.5);if(!S)return;for(const[w,pave,...q]of S.r){const P=[];for(let i=0;i<q.length;i+=2)P.push([q[i],q[i+1]]);T&&pave&&T.w[0]!==L.LOGWIN&&!T.flat?t.road(P,w,.3,1):t.road(P,w*(pave?1:.8),.36);}
  if(T)for(let i=0;i<S.h.length;i+=4){const[x,z,w,k]=S.h.slice(i,i+4),c=T.t[r()*T.t.length|0],wall=T.w[r()*T.w.length|0],ruin=r()<T.ruin?.35+r()*.5:0;
    if(k===1)p(B.barn,x,z,12,8,[c[0]*.72,c[1]*.68,c[2]*.62],T.roof);else if(k===2){const h=(T.hi[0]+(r()*(T.hi[1]-T.hi[0]+1)|0))*3;p(B.tower,x,z,w,7,w,h+3,7,wall===L.LOGWIN?L.BRICKWIN:wall,c,ruin?1.5+ruin*5:0);}else p(B.house,x,z,w,6,w,6,r()<T.two?2:1,wall,c,{roof:T.roof,flat:T.flat,ruin});}}
const bump=(x,z,s,k)=>(fbm(x*.06,z*.06,3,s)-.5)*k;
// Place a building on its own levelled plot.
const placer=(t,add,pad=1,soft=5)=>(f,x,z,w,d,...a)=>{const y=t.at(x+w/2,z+d/2);t.pad(x-pad,x+w+pad,z-pad,z+d+pad,y,soft);const s=f(x,y,z,...a);add(s);return s;};
// A loose row of houses: [width, storeys, gap, set back].
const row=(p,x0,z0,list,wall,tints,o)=>{let x=x0;list.forEach(([w,st,gap,dz=0,ruin=0],i)=>{p(B.house,x,z0+dz,w,6,w,6,st,wall,tints[i%tints.length],{...o,ruin});x+=w+gap;});};
// Vehicles carry their own names (see ROSTER in fleet.js); these are for the rest.
const DE={heli:'Stuka',drone:'Goliath mine',flak:'88 mm gun',launcher:'Rocket battery',boss:'Maus'};
export const MAPS=[
{id:'raseiniai',name:'Raseiniai',place:'The road near Raseiniai, Lithuania',date:'24 June 1941',tag:'Block the road. Stop the supply trucks',seed:83,zone:[-104,104],goal:'block',let:4,run:['truck'],runZ:2,playerMax:180,par:200,block:'Stop the trucks',late:'Too many trucks got through. The German spearhead has its fuel.',
 brief:'You command a lone KV-1 far behind the German lines, on the one road that feeds their spearhead. Your armor shrugs off most of what they have. Let fewer than four trucks past.',
 hist:{real:'A single KV shot up a German supply column and then stood on its road, cutting off a battle group of the 6th Panzer Division. It destroyed four 50 mm guns and an 88. On 25 June light tanks kept it busy while another 88 hit it from behind, and grenades finished it. The rest of its division was surrounded and almost wiped out.',best:'The road stays shut and the spearhead runs dry. The Germans reach the river Daugava days late, and Leningrad gets time to dig in.',win:'Hardly a truck gets by. One tank has held up a division.',lose:'The trucks roll past and the German drive north goes on.'},
 me:{kind:'kv1',mark:'red',paint:[0x46553a,0x39462f]},them:{paint:[0x4d5254,0x434849],names:DE,none:['drone','boss','launcher'],mix:{buggy:['kubel','sdkfz222','sdkfz251'],tank:['pz35t','pz35t','pz2'],heavy:['pz4d'],turret:['pak38','flak']}},
 sky:{zen:0x3f74ae,hor:0xdadfdd,gnd:0x7d7a56,sun:0xfff1d4,c1:0x97a3ae,c2:0xffffff,cloud:.42,elev:50,az:140,power:3.9,amb:.8,haze:.0026},grade:{ex:.95,sat:1.05,tint:[1,1,1]},
 ground:{uG1:0x4d6a2c,uG2:0x8d9a48,uD1:0x54402c,uD2:0x8a6d4c,uR1:0x5d574c,uR2:0x958c7c,uPatch:.7},
 flora:{bh:.6,grass:8200,g1:0x66783a,g2:0xa3a45c,gs:1,rocks:14,rockC:0x928b80,trees:44,tree:'pine',t1:0x26452a,t2:0x4c6b3a,ts:1.1,woods:[[25,-124,116,20,150],[165,-116,87,18,112],[75,128,188,16,162],[176,-36,14,8,22],[92,38,16,8,26]]},wind:[-1.4,1.4],war:.12,bedrock:-14,
 height:(x,z)=>ground('raseiniai')(x,z)+bump(x,z,13,1.2),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[-210,3],[40,2],[120,4],[200,0],[310,3]],3,.42);t.road([[120,4],[128,-40],[120,-112]],2,.34);
  row(p,62,-24,[[9,1,5],[9,1,6,2],[7,1,0]],L.LOGWIN,[[.95,.86,.74],[.84,.74,.62],[1.02,.92,.8]],{roof:L.THATCH});p(B.barn,70,18,12,8,[.72,.62,.5],L.THATCH);p(B.house,132,-18,9,6,9,6,1,L.LOGWIN,[.9,.8,.68],{roof:L.THATCH});p(B.barn,146,-26,12,8,[.66,.56,.46],L.THATCH);p(B.house,166,16,9,6,9,6,1,L.LOGWIN,[.98,.86,.74],{roof:L.THATCH});p(B.wall,50,10,8,1,8,2,L.WOOD,1);p(B.wall,150,12,8,1,8,2,L.WOOD,1);p(B.wall,106,-12,7,1,7,2,L.WOOD,1);},
 silos:[[156,-12]],turrets:[[138,24],[188,-20]],
 route:[[62,4,'The road block']],
 waves:[[['truck',2,120],['buggy',1,100]],[['truck',2],['tank',2],['moto',2]],[['tank',3],['truck',1]],[['truck',3],['heavy',1],['buggy',1]],[['tank',3],['heli',1],['truck',2],['moto',2]],[['heavy',2],['truck',3],['tank',1]]]},
{id:'stalingrad',name:'Stalingrad',place:'Dzerzhinsky Tractor Factory, Stalingrad',date:'14 October 1942',tag:'Save the Tractor Factory. Hold for 2:45',seed:97,zone:[-104,104],goal:'defend',time:165,par:999,guard:{name:'factory',lost:'The Tractor Factory has fallen.',low:.42},
 brief:'The Tractor Factory still builds T-34s, and yours has just rolled off the line without paint. The biggest attack of the battle is coming straight at its gates. Do not let them take it.',
 hist:{real:'The 14th Panzer Division and the 305th Infantry Division attacked at first light behind heavy bombing, and by dark the factory was in German hands. The Soviet 62nd Army was cut in two but clung to a strip along the Volga. In November the Soviets surrounded the whole German army in the city.',best:'The factory never stops. New tanks drive from the assembly hall straight into the fight, and the German army breaks weeks before winter.',win:'The halls are full of holes, but they are still yours.',lose:'The factory falls, as it did on 14 October 1942.'},
 me:{kind:'t34',gun:'t34-42',mark:'red',paint:[0x6d6a62,0x57524a]},them:{paint:[0x545a5c,0x494c4a],names:DE,none:['drone','boss','launcher'],mix:{buggy:['sdkfz251','kubel'],tank:['pz3','stug','pz4'],heavy:['pz4'],turret:['pak38']}},
 sky:{zen:0x56616e,hor:0xb3a89a,gnd:0x5f564c,sun:0xf6dcb8,c1:0x5d5f64,c2:0xc9c2b8,cloud:.84,elev:22,az:150,power:2.5,amb:1,haze:.0056,fog:0x9a9186,disc:.3},grade:{ex:1.02,sat:.93,tint:[1.01,1,.99]},
 ground:{uG1:0x6b6452,uG2:0x8d8468,uD1:0x40362d,uD2:0x70614f,uR1:0x57524b,uR2:0x857d70,uPatch:.5,uWet:.35},
 flora:{bd:.35,bh:.45,grass:1400,g1:0x6a6440,g2:0x968a5c,gs:.7,bare:.62,rocks:260,rockC:0x7b7268,trees:16,tree:'dead',bark:0x2b2420},weather:{kind:1,color:0xc0c4c6,count:260},wind:[-2,2],war:.9,bedrock:-16,
 height:(x,z)=>ground('stalingrad')(x,z)+bump(x,z,7,1.4),
 build(t,add){town(this,t,add);const p=placer(t,add,1,4),r=seeded(31);t.road([[14,2],[60,3],[160,2],[310,4]],4,.32);t.road([[66,-112],[68,0],[64,112]],3.4,.3);t.road([[14,-4],[310,-5]],.5,.5);t.road([[14,-6],[310,-7]],.5,.5);
  p(B.mill,30,-24,24,11,24,10,11,[.72,.58,.5]).relay=true;p(B.mill,28,16,20,9,20,10,9,[.62,.52,.46]);p(B.chimney,54,-38,4,4,26);p(B.chimney,50,34,4,4,24);p(B.wall,70,-22,9,1,9,2,L.BRICK,1);p(B.wall,70,10,9,1,9,2,L.BRICK,1);
  for(const[x,z]of[[92,-24],[112,-30],[96,16],[118,20],[140,-22],[146,18],[170,-26],[176,22]]){const w=9+(r()*3|0);p(B.tower,x,z,w,7,w,6+(r()*3|0)*3,7,r()<.5?L.BRICKWIN:L.PLASTERWIN,[.82+r()*.12,.76+r()*.1,.7],2+r()*5);}p(B.wall,128,-4,6,1,6,2,L.BRICK,1);p(B.wall,84,2,6,1,6,2,L.CONCRETE,1);},
 silos:[[62,-16],[106,2],[158,-6]],route:[[66,3,'The factory gate']],
 waves:[[['buggy',2,112],['tank',1,136],['moto',2]],[['tank',2],['heli',1]],[['tank',2],['buggy',1]],[['tank',2],['mortar',1],['moto',2]],[['heli',2],['tank',1]],[['heavy',1],['tank',2]],[['tank',3]]]},
{jeep:'star',id:'alamein',name:'El Alamein',place:'Near Tel el Aqqaqir, Egypt',date:'2 November 1942',tag:'Break the gun line at dawn',seed:11,zone:[-104,104],start:[-120,8],lead:[[-66,-10,"The minefield gap","The lane cleared through the mines. A gun is laid on it."],[-8,14,"Forward dunes","Low dunes, good for a hull-down shot."]],par:270,
 brief:'You lead a British Sherman of the 9th Armoured Brigade. German guns wait beyond the Rahman Track, and the sun is rising behind you. Break them before they pick you out.',
 hist:{real:'The 9th Armoured Brigade reached the guns just as dawn lit its tanks from behind. It lost most of them and never took the ridge, but it broke into the gun line. Rommel began to pull back that evening, and the full retreat started on 4 November.',best:'The gun line falls before sunrise and the brigade survives. Rommel never gets the two days he needed to slip away, and the war in Africa ends sooner.',win:'The gap opens at Tel el Aqqaqir and most of your crews live to drive through it.',lose:'The guns hold, as they did for most of that morning. The breakthrough costs another two days.'},
 me:{kind:'sherman',mark:'star',paint:[0xb09a6c,0x6c6a50]},them:{paint:[0xa8905e,0x7d6a45],names:DE,mix:{buggy:['kubel','sdkfz222'],tank:['pz3','m14','pz4d'],heavy:['pz4'],turret:['flak','pak38']},none:['drone','boss']},
 sky:{zen:0x31507f,hor:0xe9b98a,gnd:0x9a7a55,sun:0xffc890,c1:0x8b7f8c,c2:0xffd9b4,cloud:.3,elev:14,az:176,power:4.6,amb:.85,haze:.0026,fog:0xd2ae8c},grade:{ex:1.02,sat:.98,tint:[1.01,1,1]},
 ground:{uG1:0xa88a5e,uG2:0xc8ab7c,uD1:0x8a6c46,uD2:0xb79566,uR1:0x7d6548,uR2:0xb89a70,uStr:.3,uPatch:.6,uSl:[.2,.42]},
 flora:{bd:.16,bh:.36,b1:1.25,b2:1.15,grass:1500,g1:0x86794a,g2:0xb09c66,gs:.6,bare:.72,rocks:170,rockC:0xb09468,rs:.7},weather:{kind:4,color:0xd8b88c,count:420},wind:[-2.4,2.4],war:.35,mud:1,bedrock:-14,
 height:(x,z)=>ground('alamein')(x,z)+bump(x,z,3,1.4),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[150,-112],[143,-40],[139,0],[146,50],[141,112]],3.2,.3);t.road([[-210,3],[40,1],[139,0]],2.4,.2);
  for(const[x,z,w]of[[92,-13,7],[108,20,8],[128,-33,6],[158,11,8],[166,-26,7],[188,35,7],[204,-9,8],[60,-26,5]])p(B.wall,x,z,w,1,w,2,L.PLASTER,1);
  p(B.house,66,-40,9,6,9,6,1,L.PLASTERWIN,[1,.86,.64],{flat:1});p(B.house,80,-46,7,6,7,6,1,L.PLASTERWIN,[.96,.82,.6],{flat:1,ruin:.8});p(B.bunker,149,-8,7,6);p(B.bunker,194,14,7,6);p(B.bunker,182,-44,7,6);p(B.house,118,40,9,6,9,6,1,L.PLASTERWIN,[1,.88,.68],{flat:1,ruin:.5});p(B.wall,132,44,6,1,6,2,L.PLASTER,1);},
 silos:[[152,20],[156,24],[208,-20],[122,-14]],turrets:[[-40,-34],[-14,34],[96,-15],[113,17],[162,8],[170,-29],[210,-6]],
 route:[[58,8,'Forward line'],[96,-6,'First gun pits'],[139,10,'Rahman Track'],[205,4,'Tel el Aqqaqir']],
 waves:[[['buggy',2,95],['tank',1,128]],[['tank',2],['buggy',1],['moto',2]],[['mortar',1],['tank',2]],[['heavy',1],['buggy',2]],[['heli',1],['heavy',1],['tank',2]]]},
{jeep:'star',id:'kasserine',name:'Kasserine Pass',place:'Kasserine Pass, Tunisia',date:'19 February 1943',tag:'Hold the pass for 2:30',seed:23,zone:[-104,104],goal:'defend',time:150,par:999,guard:{name:'radio post',lost:'The radio post fell.',low:.45,hp:380},
 brief:'Your American Sherman stands in the mouth of the pass, and Rommel is coming through. Keep the radio post on the air until help arrives.',
 hist:{real:'The pass fell on the afternoon of 20 February. About 6,000 Americans were killed or wounded and 3,000 captured. The advance was stopped further on, Rommel called it off on 22 February, and the pass was back in Allied hands on the 24th.',best:'The pass never falls. The column breaks up in the narrows and thousands of green troops come home from their first big battle.',win:'You hold long enough for the guns to come up behind you. The pass is battered, but it is yours.',lose:'The radio goes silent and the pass falls, as it did on 20 February 1943.'},
 me:{kind:'sherman',mark:'star',paint:[0x5b6138,0x48452e]},them:{paint:[0x9a8558,0x6e6242],names:DE,mix:{buggy:['sdkfz251','kubel','sdkfz222'],tank:['pz3','pz4d','m14'],heavy:['pz4']},none:['drone','boss']},
 sky:{zen:0x47678c,hor:0xc9ccc9,gnd:0x8a7660,sun:0xfff0dc,c1:0x7c8690,c2:0xe6e8ea,cloud:.68,elev:34,az:118,power:3,amb:.85,haze:.0034},grade:{ex:.98,sat:.98,tint:[1,1,1.01]},
 ground:{uG1:0x7d7448,uG2:0xa39465,uD1:0x6e5138,uD2:0x9d7a55,uR1:0x6b5642,uR2:0xa88c6c,uStr:.5,uPatch:.55,uSl:[.17,.36]},
 flora:{bd:.3,bh:.4,b1:1.1,b2:1.05,grass:3400,g1:0x747442,g2:0xa29a62,gs:.7,bare:.6,rocks:190,rockC:0x9a8264,rs:1.1,trees:46,tree:'dead',bark:0x6a5a48,ts:.6},wind:[-2.6,1.6],war:.3,mud:1,bedrock:-18,
 height:(x,z)=>ground('kasserine')(x,z)+bump(x,z,5,1.6),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[14,4],[20,5],[90,1],[170,6],[310,-4]],3,.32);p(B.relay,40,-12,12,6);
  p(B.house,78,-10,9,6,9,6,1,L.PLASTERWIN,[1,.94,.82],{flat:1});p(B.house,66,22,7,6,7,6,1,L.PLASTERWIN,[.95,.88,.74],{flat:1});p(B.house,120,14,12,6,12,6,1,L.PLASTERWIN,[1,.92,.78],{flat:1});p(B.house,112,-30,9,6,9,6,1,L.PLASTERWIN,[.94,.86,.72],{flat:1,ruin:.6});p(B.wall,58,2,4,1,4,2,L.PLASTER,1);p(B.wall,58,-22,6,1,6,2,L.PLASTER,1);p(B.barn,150,-26,12,8,[.8,.7,.56]);p(B.house,170,18,9,6,9,6,2,L.PLASTERWIN,[1,.93,.8],{flat:1});p(B.wall,90,16,8,1,8,2,L.PLASTER,1);},
 silos:[[128,-4],[156,-10]],route:[[50,4,'The radio post']],
 waves:[[['buggy',2,110],['tank',1,135]],[['tank',2],['buggy',1],['moto',2]],[['tank',1],['mortar',1]],[['heli',1],['buggy',3]],[['tank',3],['moto',2]],[['heavy',1],['mortar',1]],[['heli',2],['buggy',2]],[['tank',3]]]},
{jeep:'red',id:'prokhorovka',name:'Prokhorovka',place:'Hill 252.2, near Kursk',date:'12 July 1943',tag:'Take back Hill 252.2',seed:37,zone:[-104,104],start:[-122,6],lead:[[-62,40,"Station village","The village by the station. Half-tracks use its lanes."],[6,-14,"Prokhorovka","The last houses before the open wheat."]],par:290,
 brief:'Hundreds of Soviet tanks charge through the wheat between the river and the railway. You are in one of the T-34s. Take Hill 252.2 and hold the line.',
 hist:{real:'About 500 Soviet tanks attacked from half past eight that morning. Many ran into their own anti-tank ditch, and they lost at least 340 to a far smaller German force. The Germans kept Hill 252.2 but never took Prokhorovka, and Hitler called off the Kursk offensive the next day.',best:'The charge reaches the hill in good order and takes it. The German corps is broken in a morning instead of worn down over weeks.',win:'Hill 252.2 is Soviet again and hundreds of crews are still alive to drive on.',lose:'The charge burns out in the wheat below the hill, as it did in 1943.'},
 me:{kind:'t34',mark:'red',paint:[0x4c5a34,0x39452a]},them:{paint:[0x9a8a58,0x5f6a3c],names:DE,mix:{buggy:['sdkfz251','kubel'],tank:['pz4h','pz3','stug'],heavy:['tiger'],turret:['pak40','flak']}},
 sky:{zen:0x3a6da6,hor:0xd6dadb,gnd:0x8a7a58,sun:0xfff0d2,c1:0x8f98a4,c2:0xffffff,cloud:.58,elev:44,az:112,power:3.9,amb:.75,haze:.0025},grade:{ex:.93,sat:1.04,tint:[1,1,1.01]},
 ground:{uG1:0x7f7d3a,uG2:0xb7a254,uD1:0x33291f,uD2:0x5a4835,uR1:0x57524a,uR2:0x8a8276,uPatch:.66},
 flora:{bh:.95,grass:9500,g1:0x96803c,g2:0xc8ad68,gs:1.1,rocks:16,rockC:0x8b8478,trees:26,tree:'leaf',t1:0x3f5a20,t2:0x75802f,woods:[[17,-130,64,9,75],[163,128,67,12,80],[176,-34,9,6,16],[20,58,16,7,20]]},wind:[-1.6,1.6],war:.35,bedrock:-14,
 // The railway runs along a bank on the right of the field, and the old anti-tank ditch lies across it.
 height:(x,z)=>{let h=ground('prokhorovka')(x,z)+bump(x,z,8,.8);const r=Math.abs(z-75);h+=smooth(8.5,2.6,r)*3.6*smooth(24,60,x);const c=x-96-Math.sin(z*.05)*5;return h-smooth(5.4,1.6,Math.abs(c))*2.5*smooth(60,54,Math.abs(z))+smooth(5,7,c)*smooth(12,8,c)*.9;},
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[14,-2],[60,0],[150,6],[310,2]],2.8,.4);t.road([[14,74],[310,74]],.5,.5);t.road([[14,76],[310,76]],.5,.5);
  row(p,128,-22,[[9,1,4],[12,1,4,2],[9,1,0,0,.7]],L.LOGWIN,[[1,.9,.78],[.86,.76,.66],[1.05,.95,.84]],{roof:L.THATCH});p(B.barn,136,16,12,8,[.75,.65,.52],L.THATCH);p(B.barn,156,24,12,8,[.68,.58,.48],L.THATCH);p(B.mill,120,34,16,9,16,7,9,[.8,.72,.6]);p(B.house,44,-32,9,6,9,6,1,L.LOGWIN,[.95,.84,.72],{roof:L.THATCH});p(B.house,212,-30,9,6,9,6,1,L.LOGWIN,[.9,.8,.7],{roof:L.THATCH,ruin:.5});p(B.wall,176,8,8,1,8,2,L.WOOD,1);p(B.wall,196,-14,7,1,7,2,L.WOOD,1);p(B.bunker,206,12,7,6);},
 silos:[[150,14],[118,-14]],turrets:[[-20,-6],[-44,78],[192,18],[214,-12]],
 route:[[66,6,'The wheat'],[108,-8,'Anti-tank ditch'],[146,6,'Oktyabrsky farm'],[218,2,'Hill 252.2']],
 waves:[[['tank',2,120],['buggy',1,95]],[['tank',2],['buggy',2],['moto',2]],[['heavy',1],['tank',1]],[['heli',1],['mortar',1],['tank',2]],[['tank',3],['heavy',1],['moto',2]],[['heavy',1],['tank',2],['heli',1]]]},
{jeep:'uk',id:'hill112',name:'Hill 112',place:'Near Caen, Normandy',date:'10 July 1944',tag:'Silence 3 rocket batteries',seed:41,zone:[-104,104],start:[-120,18],lead:[[-52,-6,"The Odon valley","Cross the low ground quickly."],[2,14,"Éterville","The village at the foot of the hill. Go round it or straight through."]],goal:'launchers',par:310,
 brief:'Whoever holds this low hill can see all the way to Caen. Take your Churchill up through the wheat and silence the rocket batteries on the slopes behind it.',
 hist:{real:'The 43rd Wessex Division and its Churchill tanks fought up the slope against two SS panzer divisions, Tigers and a brigade of rocket launchers. About 2,000 men fell in two days and neither side could hold the top. The British took it almost unopposed on 4 August.',best:'The rockets go quiet and the hill is taken in a day. The panzers pinned here are caught in the open, and Normandy breaks weeks early.',win:'The batteries are gone and the crest is yours before the slopes fill with dead.',lose:'The rockets keep falling and the hill stays no man’s land, as it did until August.'},
 me:{kind:'churchill',mark:'star',paint:[0x4f5636,0x3c4029]},them:{paint:[0x94845a,0x54633a],names:DE,mix:{buggy:['kubel','sdkfz251'],tank:['pz4h','stug'],heavy:['tiger','panther'],turret:['pak40']}},
 sky:{zen:0x4a6c94,hor:0xc7cfd3,gnd:0x7a7656,sun:0xfff2dc,c1:0x7b8692,c2:0xeef2f4,cloud:.72,elev:38,az:126,power:3,amb:.88,haze:.0033},grade:{ex:.98,sat:1.05,tint:[1,1,1.01]},
 ground:{uG1:0x4f6a2e,uG2:0x8a9148,uD1:0x4a3524,uD2:0x7a5e41,uR1:0x5d574c,uR2:0x958c7c,uPatch:.68},
 flora:{bh:.85,grass:9000,g1:0x7f8440,g2:0xb9a55e,gs:1,rocks:24,rockC:0x9a917f,trees:42,tree:'leaf',t1:0x35521e,t2:0x6f7d30,woods:[[206,-32,15,9,34],[60,38,14,10,30,1],[122,-46,15,8,28,1],[105,132,87,12,80],[25,-134,102,12,82]]},wind:[-1.6,2],war:.55,bedrock:-14,
 height:(x,z)=>ground('hill112')(x,z)+bump(x,z,4,1),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[14,6],[40,2],[120,8],[200,-4],[310,-6]],2.8,.42);t.road([[96,-112],[110,-20],[104,40],[116,112]],2.4,.38);
  row(p,56,-30,[[9,2,3],[7,1,4,2],[12,2,0,0,.55]],L.STONEWIN,STONE,{roof:L.SLATE});p(B.church,84,14,15,7);row(p,106,18,[[9,2,3,0,.75],[9,1,0,1]],L.STONEWIN,STONE);p(B.barn,46,18,12,8,[.6,.52,.42]);
  row(p,160,26,[[9,2,3,2],[12,2,4],[7,1,0,1]],L.STONEWIN,STONE,{roof:L.SLATE});p(B.barn,196,24,12,8,[.56,.5,.42]);p(B.house,134,-20,12,6,12,6,2,L.PLASTERWIN,[1,.95,.86],{ruin:.45});p(B.wall,150,-6,8,1,8,2,L.CONCRETE,1);p(B.bunker,182,-10,7,6);},
 silos:[[130,-8],[176,16],[222,14]],turrets:[[-14,-44],[24,46],[156,-24]],launchers:[[118,-32],[178,40],[226,-12]],
 route:[[56,6,'Start line'],[98,4,'Baron farm'],[150,8,'The crest'],[214,-2,'Far slope']],
 waves:[[['tank',1,112],['buggy',2,130]],[['tank',2],['mortar',1]],[['heli',1],['buggy',2],['moto',3]],[['drone',3],['tank',1]],[['heavy',1],['tank',1]],[['heli',1],['tank',2]]]},
{jeep:'star',id:'peleliu',name:'Peleliu',place:'Peleliu airfield, Palau',date:'15 September 1944',tag:'Stop the tank charge before it reaches the beach',seed:103,zone:[-104,104],goal:'block',let:4,run:['tank'],runZ:0,playerMax:180,par:190,block:'Guard the beach',late:'The tanks are loose among the landing beaches.',
 brief:'The Marines have been ashore since morning. At half past four, Japanese light tanks come racing across the open airfield with soldiers riding on the backs. Keep them off the beach behind you.',
 hist:{real:'About 15 Type 95 tanks charged across the airfield, too late in the day to save the beach defenses. Shermans, bazookas, small anti-tank guns and a dive bomber tore them apart. A few reached the guns behind the line before they burned. The island took more than two months to clear.',best:'Not one tank gets off the airfield. The attack is broken so fast that the Marines take the high ground before its defenders can settle in.',win:'The runway is littered with burning tanks and the beach is safe.',lose:'The tanks reach the crowded beach and the landing is thrown into chaos.'},
 me:{kind:'sherman',mark:'star',paint:[0x59603c,0x4a4c32]},them:{paint:[0x77683c,0x4d5a32],mark:'',names:DE,none:['drone','boss','heli','mortar','launcher','raid'],mix:{buggy:['hago'],tank:['hago'],heavy:['hago'],turret:['type1']}},
 sky:{zen:0x2f78b8,hor:0xd9e6e6,gnd:0xa7a48a,sun:0xfff0cf,c1:0x9fb0bb,c2:0xffffff,cloud:.5,elev:38,az:230,power:4.4,amb:.85,haze:.0024},grade:{ex:.92,sat:1.08,tint:[1,1,1]},
 ground:{uG1:0x8c8c5a,uG2:0xc2b88e,uD1:0xa89a7c,uD2:0xd8cdb2,uR1:0x9a9180,uR2:0xcfc6b2,uPatch:.62},
 flora:{bd:.5,bh:.5,grass:3200,g1:0x5c7040,g2:0x969c62,gs:.9,bare:.55,rocks:150,rockC:0xc4baa4,rs:.9,trees:26,tree:'palm',t1:0x3c6a2c,t2:0x7a9440,bark:0x6e5c46,ts:1.15,woods:[[15,-124,116,16,75],[155,-126,87,18,62],[65,128,188,16,100],[24,-34,14,10,14],[30,34,14,10,14]]},wind:[-2,2],war:.75,mud:1,bedrock:-12,
 height:(x,z)=>ground('peleliu')(x,z)+bump(x,z,15,1.5),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[66,-10],[310,14]],9,.12);t.road([[90,-60],[250,52]],5.5,.12);t.road([[-70,3],[66,2]],2.6,.3);
  p(B.house,128,-40,16,9,16,9,2,L.CONCRETE,[.86,.84,.78],{flat:1,ruin:.6});p(B.bunker,150,34,7,6);p(B.bunker,186,-34,7,6);p(B.bunker,106,-30,7,6);p(B.mill,196,30,20,9,20,8,9,[.62,.58,.5]);p(B.wall,46,-12,6,1,6,1,L.WOOD,1);p(B.wall,48,12,6,1,6,1,L.WOOD,1);p(B.wall,72,22,7,1,7,2,L.CONCRETE,1);},
 silos:[[176,38],[210,-22]],turrets:[[164,-26],[180,24]],
 route:[[60,2,'Edge of the airfield']],
 waves:[[['tank',3]],[['tank',3],['buggy',1]],[['tank',4]],[['tank',4],['buggy',2]],[['tank',6]]]},
{jeep:'uk',id:'nijmegen',name:'Nijmegen',place:'Nijmegen road bridge, Netherlands',date:'20 September 1944',tag:'Cross the bridge before they blow it',seed:109,zone:[-104,104],start:[-122,0],lead:[[-66,-8,"City streets","Three streets lead to the bridge. Use the one they are not watching."],[4,-6,"Keizer Karelplein","Every main road meets here, and so do their guns."]],goal:'through',span:1,mid:z=>waal(z),time:335,par:195,through:'Get across the bridge',late:'The charges went off and the bridge is in the river.',blow:1,
 brief:'Paratroopers are surrounded at Arnhem, ten miles up the road, and this bridge is the only way to them. It is wired to explode. Rush your Sherman across and clear the far bank.',
 hist:{real:'At about half past five, four Shermans led by Sergeant Peter Robinson charged across under fire from 88s. The Germans tried to blow the bridge and nothing happened. The far bank was won with American paratroopers, but the tanks stopped there, and the British at Arnhem were overwhelmed the next day.',best:'You cross so fast that the road beyond lies open. The tanks reach Arnhem that night, and the Allies are over the Rhine in 1944.',win:'The bridge is whole and the road to Arnhem begins on your side of the river.',lose:'The bridge falls into the Waal. Nobody is coming for the men at Arnhem.'},
 me:{kind:'sherman',mark:'star',paint:[0x505838,0x3d422b]},them:{paint:[0x8d8156,0x56643c],names:DE,none:['drone','boss','launcher'],mix:{buggy:['kubel','sdkfz222','sdkfz251'],tank:['stug','pz4h'],heavy:['panther'],turret:['flak','pak40','pak40']}},
 sky:{zen:0x51688a,hor:0xe2bd94,gnd:0x7a7258,sun:0xffd3a0,c1:0x7f7f8c,c2:0xf4dcc4,cloud:.6,elev:13,az:236,power:3.6,amb:.9,haze:.0036},grade:{ex:1.02,sat:1.04,tint:[1.01,1,1]},
 ground:{uG1:0x4c6630,uG2:0x86914a,uD1:0x4b3a2a,uD2:0x7e664a,uR1:0x5b5650,uR2:0x8e877c,uPatch:.66},
 flora:{grass:5200,g1:0x6e8438,g2:0xa8a654,gs:.9,rocks:20,rockC:0x8c857a,trees:40,tree:'leaf',t1:0x3c5a22,t2:0x7f8432,woods:[[25,-116,87,18,75],[84,34,18,8,20],[175,-118,87,16,62]]},wind:[-1.8,1.8],war:.5,bedrock:-26,
 height:(x,z)=>{const c=x-waal(z),cut=smooth(18,9.5,Math.abs(c)-Math.max(0,z-40)*.1);return lerp(Math.max(-7,ground('nijmegen')(x,z))+bump(x,z,6,1),-17,cut);},
 clear:(x,z)=>Math.abs(x-waal(z))<21,water:{y:-11.6,color:0x3a4a48},
 build(t,add){town(this,t,add);t.pad(104,115,-6,6,0,8);t.pad(147,160,-6,6,0,16);t.road([[14,2],[40,3],[112,0]],3.6,.34);t.road([[150,0],[210,0],[310,3]],3.6,.34);add(B.span(113,0,36,16,{up:11,arch:3,tint:[.5,.6,.56]}));const p=placer(t,add,1,4);
  row(p,40,-22,[[9,2,2],[12,2,3,1],[9,2,2],[9,2,0,1,.5]],L.BRICKWIN,[[.9,.78,.7],[.8,.68,.62],[1,.9,.82]],{roof:L.SLATE});row(p,44,14,[[12,2,3],[9,2,3,1,.6],[9,2,0]],L.BRICKWIN,[[.86,.74,.66],[.95,.84,.74]],{roof:L.ROOF});p(B.church,62,-44,15,7);p(B.wall,92,-9,6,1,6,2,L.BRICK,1);p(B.wall,94,8,6,1,6,2,L.CONCRETE,1);p(B.bunker,96,14,7,6);
  p(B.house,176,-22,12,6,12,6,2,L.BRICKWIN,[.92,.8,.7],{roof:L.ROOF});p(B.barn,196,12,12,8,[.6,.42,.34]);p(B.house,214,-16,9,6,9,6,2,L.BRICKWIN,[.84,.72,.64],{roof:L.ROOF,ruin:.4});p(B.bunker,164,12,7,6);p(B.wall,182,6,7,1,7,2,L.CONCRETE,1);},
 silos:[[100,-16],[190,-8]],turrets:[[-30,-26],[22,26],[166,-16],[172,6],[204,4]],
 route:[[62,2,'Hunner Park'],[106,0,'South end of the bridge'],[158,0,'The far bank'],[232,2,'The road to Arnhem']],
 waves:[[['buggy',2,98],['tank',1,108]],[['tank',1],['buggy',1],['moto',2]],[['tank',2],['heli',1]],[['heavy',1],['buggy',1]],[['tank',2],['mortar',1]]]},
{jeep:'star',id:'troisponts',name:'Trois-Ponts',place:'Trois-Ponts, Belgium',date:'18 December 1944',tag:'Drop the bridge',seed:53,zone:[-104,104],goal:'bridge',span:1,mid:z=>river(z),playerMax:106,par:150,
 brief:'Peiper’s column needs this bridge to reach the Meuse. A few American engineers and your Sherman are all that stand in its way. Break the piers.',
 hist:{real:'About 175 American engineers held the village with one anti-tank gun and eight bazookas. They blew the bridge over the Amblève at a quarter to twelve as Peiper’s tanks came up, and he turned away. His column ran short of fuel and was surrounded at La Gleize. No American tank was there. We added yours.',best:'The bridge drops at once and the column is caught nose to tail in the valley. The Bulge loses its spearhead before it is a week old.',win:'The bridge is down. The road to the Meuse is shut, just as the engineers shut it in 1944.',lose:'The column crosses. In this future the road to the Meuse lies open.'},
 me:{kind:'sherman',mark:'star',paint:[0x565b3a,0xb8bcb8]},them:{paint:[0x8f8762,0xb4b8b6],names:DE,mix:{buggy:['kubel','sdkfz251'],tank:['pz4h'],heavy:['panther','kingtiger'],turret:['pak40']}},
 sky:{zen:0x6c7d8e,hor:0xc3cbd2,gnd:0x8f979c,sun:0xf6ece0,c1:0x7e8993,c2:0xd8dde2,cloud:.86,elev:20,az:138,power:2.2,amb:1,haze:.0062,disc:.25},grade:{ex:.96,sat:.96,tint:[.99,1,1.02]},snow:.7,
 ground:{uG1:0xa9b4bd,uG2:0xd9e0e6,uD1:0x4a4037,uD2:0x83776a,uR1:0x4a4b4c,uR2:0x83868a,uSl:[.22,.46],uPatch:.86,uSnow:-50},
 flora:{bd:.4,bh:.42,b1:1.3,b2:1.2,grass:1500,g1:0x7d7650,g2:0xaaa274,gs:.7,bare:.5,rocks:60,rockC:0x777a7c,trees:70,tree:'pine',t1:0x24402c,t2:0x46603f,ts:1.1,woods:[[15,-132,130,16,138],[185,-124,87,22,112],[15,130,130,18,125],[191,120,87,20,100]]},weather:{kind:2,color:0xffffff,count:1200},wind:[-2,2],war:.3,bedrock:-26,
 height:(x,z)=>{const c=x-river(z),cut=smooth(17,9.5,Math.abs(c));return lerp(Math.max(-5,ground('troisponts')(x,z))+bump(x,z,6,1.2),-15,cut);},
 clear:(x,z)=>Math.abs(x-river(z))<18,water:{y:-10.4,color:0x26383c},
 build(t,add){town(this,t,add);t.pad(106,114,-4,4,0,6);t.pad(148,156,-4,4,0,6);t.road([[14,2],[50,2],[112,0]],3,.45);t.road([[150,0],[220,3],[310,-2]],3,.45);add(B.bridge(113,0,36,15));const p=placer(t,add,1,4);
  row(p,50,-18,[[9,2,3],[12,2,3,1],[9,2,0]],L.STONEWIN,[[.82,.82,.84],[.92,.9,.88],[.76,.76,.78]],{roof:L.SLATE});p(B.house,68,12,12,6,12,6,2,L.TIMBERWIN,[1,.97,.9],{roof:L.SLATE});p(B.house,38,14,9,6,9,6,2,L.PLASTERWIN,[1,.96,.88],{roof:L.SLATE});p(B.church,66,-36,15,7);p(B.mill,84,24,16,9,16,8,9,[.7,.68,.66]);p(B.wall,92,-10,7,1,7,2,L.CONCRETE,1);
  row(p,164,-20,[[9,2,3],[9,1,3,1],[12,2,0,0,.5]],L.STONEWIN,[[.84,.84,.86],[.92,.9,.88]],{roof:L.SLATE});p(B.house,166,12,12,6,12,6,2,L.PLASTERWIN,[1,.95,.86],{roof:L.SLATE});p(B.house,196,14,9,6,9,6,1,L.TIMBERWIN,[1,.95,.86],{roof:L.SLATE});},
 silos:[[180,-6],[88,-14]],turrets:[[168,-26]],
 route:[[48,6,'Village street'],[78,-6,'Engineer post'],[100,4,'The bridge']],
 waves:[[['buggy',2,128],['tank',1,160]],[['tank',2],['buggy',1],['moto',2]],[['mortar',1],['tank',1]],[['heavy',1],['buggy',1]],[['tank',3],['moto',2]],[['heavy',1],['mortar',1]],[['tank',3],['buggy',2]]]},
{jeep:'star',id:'bastogne',name:'Road to Bastogne',place:'Assenois, Belgium',date:'26 December 1944',tag:'Break through to Bastogne before dark',seed:113,zone:[-104,104],start:[-124,4],lead:[[-76,20,"Clochimont road","Pick up speed here. The guns have just stopped firing on Assenois."],[-24,8,"Assenois","The village itself. Drive straight through or slip round either side."]],goal:'through',time:310,par:215,through:'Reach Bastogne',late:'Night has fallen and the ring around Bastogne is still closed.',
 brief:'The 101st Airborne has been surrounded in Bastogne for days. Your Sherman, a thick-skinned Jumbo, leads the last dash. Go through Assenois, do not stop to fight, and reach the paratroopers.',
 hist:{real:'A Jumbo Sherman named Cobra King, under Lieutenant Charles Boggess, shot its way through Assenois. At ten to five that afternoon it met airborne engineers beside a small pillbox outside Bastogne. The siege was over.',best:'You are through with daylight to spare, and trucks of food and ammunition follow before the ring can close. The Bulge starts to shrink that night.',win:'A paratrooper climbs out of a foxhole and shakes your hand. Bastogne is relieved.',lose:'The road stays shut and the men in Bastogne face another night alone.'},
 me:{kind:'jumbo',wing:'sherman',mark:'star',paint:[0x555b3a,0x9a9d92]},them:{paint:[0xb9bcb8,0x8f8c72],names:DE,none:['drone','boss'],mix:{buggy:['kubel','sdkfz251'],tank:['stug','pz4h'],heavy:['panther'],turret:['pak40','flak','pak40']}},
 sky:{zen:0x5e7596,hor:0xe3bfa4,gnd:0x9aa3ab,sun:0xffd0a4,c1:0x7b8290,c2:0xf0d6c6,cloud:.55,elev:11,az:226,power:3.2,amb:1,haze:.0042,fog:0xc4b4ac},grade:{ex:.98,sat:1,tint:[1,1,1.01]},snow:.8,
 ground:{uG1:0xaeb8c1,uG2:0xdfe5ea,uD1:0x4a4037,uD2:0x83776a,uR1:0x4a4b4c,uR2:0x83868a,uSl:[.24,.5],uPatch:.88,uSnow:-50},
 flora:{bd:.45,bh:.45,b1:1.3,b2:1.2,grass:2000,g1:0x7d7650,g2:0xaaa274,gs:.7,bare:.5,rocks:20,rockC:0x777a7c,trees:50,tree:'pine',t1:0x24402c,t2:0x46603f,ts:1.1,woods:[[35,-126,145,18,162],[165,-106,58,14,75],[75,130,188,16,162],[70,40,16,8,26],[182,34,18,9,34]]},weather:{kind:2,color:0xffffff,count:400},wind:[-2,2],war:.55,bedrock:-14,
 height:(x,z)=>ground('bastogne')(x,z)+bump(x,z,17,1.1),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[14,4],[60,2],[120,4],[180,-2],[310,4]],3,.42);
  const g=[[.82,.82,.84],[.92,.9,.88],[.76,.76,.78]];row(p,82,-20,[[9,2,3],[12,2,3,1,.5],[9,2,3],[7,1,0,1]],L.STONEWIN,g,{roof:L.SLATE});row(p,84,14,[[12,2,3],[9,2,3,1],[9,2,0,0,.6]],L.STONEWIN,g,{roof:L.SLATE});p(B.church,104,-42,15,7);p(B.barn,60,16,12,8,[.6,.54,.48]);p(B.barn,130,-18,12,8,[.56,.5,.44]);p(B.wall,74,-8,7,1,7,1,L.STONE,1);p(B.wall,128,10,7,1,7,1,L.STONE,1);p(B.house,176,12,9,6,9,6,2,L.STONEWIN,g[1],{roof:L.SLATE,ruin:.5});p(B.bunker,222,10,7,6);},
 silos:[[116,-4],[164,-14]],turrets:[[-46,-6],[4,24],[-24,-26],[78,24],[116,-15],[132,20],[150,-22],[178,14],[200,18],[228,-9]],launchers:[],
 route:[[52,3,'The far end of the village'],[104,3,'Farms on the road'],[166,0,'The woods'],[218,2,'The pillbox at Bastogne']],
 waves:[[['buggy',2,96],['tank',1,128]],[['tank',1],['buggy',2],['moto',3]],[['tank',2],['mortar',1]],[['heavy',1],['tank',1]],[['tank',2],['buggy',2]]]},
{jeep:'star',id:'cologne',name:'Cologne',place:'Cologne, Germany',date:'6 March 1945',tag:'Fight through to the cathedral',seed:67,zone:[-104,104],start:[-122,6],lead:[[-64,12,"The suburbs","The outer blocks. Anti-tank guns love these corners."],[4,-4,"The ring road","The wide ring round the old city. Cross it fast."]],playerMax:226,par:315,
 brief:'The old city is rubble and a Panther waits by the cathedral. Your Pershing is one of only a handful in Europe. Clear the streets to the Rhine.',
 hist:{real:'A Pershing nicknamed Eagle 7, with Clarence Smoyer at the gun, knocked out a Panther in front of the cathedral with three shots while an army cameraman filmed it. The Germans blew the Hohenzollern Bridge that day, and the west bank was cleared on 7 March.',best:'You reach the river so fast that the bridge is still standing. The Rhine is crossed at Cologne, a day before Remagen.',win:'The Panther burns, the cathedral stands, and the west bank is yours.',lose:'The street fighting drags on around the cathedral and the bridge goes into the Rhine.'},
 me:{kind:'pershing',mark:'star',paint:[0x565c38,0x434630]},them:{paint:[0x8d8156,0x4e5a38],names:{...DE,heli:'Dive bomber'},mix:{buggy:['sdkfz251','kubel'],tank:['pz4h','stug'],heavy:['panther'],turret:['pak40','flak']}},
 sky:{zen:0x5a6a78,hor:0xb4b9ba,gnd:0x5c5a56,sun:0xf4e6d2,c1:0x666f78,c2:0xcfd3d6,cloud:.84,elev:28,az:134,power:2.4,amb:1,haze:.0048,disc:.3},grade:{ex:1.03,sat:.96,tint:[1,1,1.02]},
 ground:{uG1:0x625f59,uG2:0x86827a,uD1:0x3d3630,uD2:0x6b6055,uR1:0x55514c,uR2:0x837c73,uPatch:.58,uWet:.6},
 flora:{bd:.3,bh:.4,grass:700,g1:0x4a4a2e,g2:0x77704a,gs:.6,bare:.6,rocks:240,rockC:0x7d766c,trees:18,tree:'dead',bark:0x2b2420},weather:{kind:1,color:0xc0c4c6,count:600},wind:[-2,2],war:.85,bedrock:-14,
 height:(x,z)=>{const e=235+Math.sin(z*.02)*4,h=ground('cologne')(x,z)*.8+bump(x,z,5,1.2);return lerp(h,-9,smooth(e,e+9,x)*smooth(410,390,x));},water:{y:-4.2,color:0x35433f},clear:(x,z)=>x>228,
 build(t,add){town(this,t,add);const p=placer(t,add,1,3),r=seeded(9);t.road([[14,3],[40,3],[150,4],[232,2]],4.6,.3);t.road([[150,-112],[148,0],[152,112]],4,.28);
  const W=[L.BRICKWIN,L.PLASTERWIN,L.STONEWIN],T=[[.92,.84,.8],[.95,.9,.8],[.8,.76,.72],[1,.94,.86],[.84,.74,.68]];
  // Ruined blocks either side of the street
  for(const[z,x1]of[[-19,132],[14,206],[-41,132],[36,206]])for(let x=38+r()*6;x<x1;x+=14+r()*7){if(Math.abs(x+4-149)<11)continue;const w=9+(r()*4|0);p(B.tower,x,z+r()*3-1.5,w,7,w,9+(r()*3|0)*3,7,W[r()*3|0],T[r()*5|0],3+r()*7);}
  p(B.cathedral,166,-40,32,16);p(B.wall,136,-14,5,1,5,2,L.BRICK,1);p(B.wall,96,-6,6,1,6,2,L.BRICK,1);p(B.wall,74,8,5,1,5,2,L.BRICK,1);p(B.tower,208,-34,9,7,9,12,7,L.PLASTERWIN,[.9,.86,.8],6);},
 silos:[[118,-4],[206,-6]],turrets:[[-36,-18],[-12,26],[38,-60],[140,8],[206,6]],
 route:[[68,4,'Tram line'],[116,4,'Rubble street'],[156,-8,'Cathedral square'],[218,2,'The Rhine']],
 waves:[[['buggy',2,100],['tank',1,128]],[['tank',2],['mortar',1],['moto',2]],[['heavy',1,190],['buggy',1]],[['heli',1],['tank',2]],[['heavy',1],['tank',2]]]},
{jeep:'star',id:'remagen',name:'Remagen',place:'Ludendorff Bridge, Remagen, Germany',date:'7 March 1945',tag:'Take the bridge, then hold it for reinforcements',seed:127,zone:[-104,104],start:[-122,14],lead:[[-60,0,"The heights","From here you see the river, and the bridge is still standing."],[18,8,"The valley road","Down the slope and into the town."]],goal:'hold',span:1,mid:z=>rhine(z),time:110,pace:27,par:230,take:'Take the bridge',taken:'The bridge is yours. Hold it for 1:50 until reinforcements cross.',guard:{name:'bridge',lost:'The bridge has gone into the Rhine.',low:.34,hp:560,blow:1},
 brief:'One bridge over the Rhine is still standing. Drive down through Remagen, get across before it is blown, then keep guns and dive bombers off it until help arrives.',
 hist:{real:'The Germans set off their charges and the bridge stayed up. Infantry ran across while Pershings and Shermans fired over the river. In ten days hundreds of aircraft, heavy guns and even V-2 rockets were thrown at the bridge. It collapsed on 17 March and killed 33 American engineers, but by then an army was on the far side.',best:'The bridge never falls. Tanks pour over the Rhine from the first night, and the war in the west ends in weeks.',win:'Reinforcements roll across behind you. The last great barrier in the west is broken.',lose:'The bridge drops into the river and the Rhine is a wall again.'},
 me:{kind:'pershing',wing:'sherman',mark:'star',paint:[0x565c38,0x434630]},them:{paint:[0x8d8156,0x4e5a38],names:DE,none:['drone','boss','launcher'],mix:{buggy:['kubel','sdkfz251'],tank:['pz4h','stug'],heavy:['panther'],turret:['flak','pak40']}},
 sky:{zen:0x64727f,hor:0xc2c5c4,gnd:0x6a6a60,sun:0xf4e8d6,c1:0x737b83,c2:0xd6d9db,cloud:.82,elev:30,az:200,power:2.6,amb:1,haze:.004,disc:.3},grade:{ex:1,sat:.98,tint:[1,1,1.01]},
 ground:{uG1:0x59643a,uG2:0x868654,uD1:0x46392c,uD2:0x77654e,uR1:0x3f3d3c,uR2:0x77726c,uPatch:.62,uWet:.3},
 flora:{grass:4200,g1:0x6a7040,g2:0x9a9358,gs:.8,rocks:60,rockC:0x625e5a,trees:46,tree:'dead',bark:0x3a3029,woods:[[-5,-112,58,14,38],[185,106,58,24,62],[165,-116,72,14,38]]},weather:{kind:1,color:0xc0c4c6,count:200},wind:[-2,2],war:.45,bedrock:-28,
 height:(x,z)=>{const c=x-rhine(z),cut=smooth(19,9.5,Math.abs(c));return lerp(Math.max(-6,ground('remagen')(x,z))+bump(x,z,6,1),-18,cut);},
 clear:(x,z)=>Math.abs(x-rhine(z))<21,water:{y:-12.4,color:0x39483f},
 build(t,add){town(this,t,add);const y=Math.max(-4.5,t.at(102,0));t.pad(103,115,-6,6,y,8);t.pad(147,160,-6,6,y,9);t.road([[14,-4],[40,2],[112,0]],3.2,.36);t.road([[150,0],[176,-8],[230,-22],[310,-30]],3.2,.36);const b=B.span(113,y,36,14,{up:10,tint:[.46,.46,.45],hp:4});b.relay=true;add(b);const p=placer(t,add,1,4);
  p(B.tower,103,-13,7,7,7,12,7,L.STONE,[.5,.47,.44]);p(B.tower,103,6,7,7,7,12,7,L.STONE,[.5,.47,.44]);p(B.tower,152,-13,7,7,7,12,7,L.STONE,[.5,.47,.44],1);p(B.tower,152,6,7,7,7,12,7,L.STONE,[.5,.47,.44],1);
  row(p,56,-22,[[9,2,2],[12,2,3,1],[9,2,0,0,.5]],L.TIMBERWIN,[[1,.96,.88],[.96,.9,.82]],{roof:L.SLATE});row(p,60,14,[[9,2,3],[9,2,3,1],[7,1,0]],L.PLASTERWIN,[[1,.95,.86],[.92,.86,.78]],{roof:L.SLATE});p(B.church,70,-42,15,7);p(B.house,176,-34,9,6,9,6,2,L.TIMBERWIN,[1,.95,.86],{roof:L.SLATE});p(B.house,190,-4,12,6,12,6,2,L.STONEWIN,[.84,.82,.8],{roof:L.SLATE,ruin:.4});p(B.wall,172,-20,7,1,7,2,L.STONE,1);p(B.bunker,196,-32,7,6);},
 silos:[[92,-14],[184,-18]],turrets:[[-24,18],[40,-34],[170,-26],[186,6]],
 route:[[60,2,'Remagen'],[106,0,'West towers'],[160,-2,'The far bank']],
 waves:[[['buggy',2,96],['tank',1,102]],[['tank',1],['buggy',1],['moto',2]],[['heli',1],['tank',1]],[['tank',2],['mortar',1]],[['heli',2],['buggy',2],['moto',2]],[['heavy',1],['tank',1]],[['heli',2],['tank',2]]]},
{jeep:'red',id:'zossen',name:'Zossen',place:'Zossen and Wünsdorf, Germany',date:'April 1945',tag:'What if: stop the Maus',seed:71,zone:[-104,104],start:[-122,10],lead:[[-70,50,"Zossen","The town. Mines on tracks hide in its yards."],[6,14,"Wünsdorf camp","The army camp in the woods."]],goal:'boss',par:310,
 brief:'What if the Maus had fought? The army’s bunkers at Zossen hid the largest tank ever built. In this battle it drives out to meet your T-34.',
 hist:{real:'The Maus weighed 188 tonnes and only two were built. Neither is known to have fought. One was blown up near Zossen as the Red Army closed in, and the parts were joined into the single Maus that sits in a museum at Kubinka today.',best:'The Maus burns on its first morning out. The road to Berlin stays open and the war ends on time.',win:'The giant is stopped among the pines. Berlin has nothing left to send.',lose:'The Maus holds the road, and the war in Europe runs on past 8 May.'},
 me:{kind:'t34-85',mark:'red',paint:[0x46523a,0x39402c]},them:{paint:[0x8b7f58,0x4b5a3a],names:DE,mix:{buggy:['kubel','sdkfz251'],tank:['stug','pz4h'],heavy:['kingtiger'],turret:['flak']}},
 sky:{zen:0x46566c,hor:0xc49a7c,gnd:0x4e4a40,sun:0xffc89c,c1:0x4c5260,c2:0xd0b0a0,cloud:.7,elev:15,az:130,power:3,amb:.95,haze:.0045,fog:0x9a8478},grade:{ex:1.06,sat:1.02,tint:[1.01,1,1]},
 ground:{uG1:0x4a5230,uG2:0x77754a,uD1:0x4a3a2c,uD2:0x84694c,uR1:0x4c4842,uR2:0x7c766c,uPatch:.58},
 flora:{grass:5200,g1:0x55602e,g2:0x95904e,gs:.9,rocks:50,rockC:0x807a70,trees:110,tree:'pine',t1:0x2c4426,t2:0x52663a,ts:1.15,woods:[[75,-134,218,17,188],[75,132,218,18,188],[70,-40,16,9,26],[150,40,16,9,26]]},wind:[-1.5,1.5],war:.35,bedrock:-14,
 height:(x,z)=>ground('zossen')(x,z)+bump(x,z,9,1),
 build(t,add){town(this,t,add);const p=placer(t,add);t.road([[14,4],[50,2],[130,6],[210,0],[310,4]],3,.42);
  // The Maybach bunkers were built to look like ordinary houses from the air.
  for(const[x,z]of[[88,-20],[106,-24],[126,-20],[144,-26],[96,18],[118,22]])p(B.house,x,z,12,6,12,6,2,L.CONCRETE,[.82,.82,.76]);p(B.bunker,72,12,7,6);p(B.bunker,164,-10,7,6);p(B.bunker,176,20,7,6);p(B.wall,58,-8,8,1,8,2,L.CONCRETE,1);p(B.wall,136,-4,7,1,7,2,L.CONCRETE,1);p(B.mill,190,-34,20,9,20,9,9,[.5,.5,.46]);p(B.chimney,184,-28,4,4,20);},
 silos:[[116,-6],[160,8],[182,-8]],turrets:[[-46,64],[20,-14],[152,22]],
 route:[[64,3,'Forest road'],[112,2,'Maybach bunkers'],[160,3,'Rail yard']],
 waves:[[['buggy',2,105],['tank',1,130]],[['drone',3],['tank',2],['moto',2]],[['heavy',1],['mortar',1]],[['boss',1]]]}
];
// The Amblève, traced from the lowest ground in the elevation data.
const river=z=>{const r=DEM.troisponts.river,k=Math.min(79.99,Math.max(0,(z+160)/4)),i=k|0,f=k-i,a=r[i]+(r[i+1]-r[i])*f;return lerp(a,130.5,smooth(16,5,Math.abs(z)))+Math.sin(z*.021)*5*smooth(40,110,Math.abs(z));};
// The Waal and the Rhine, a little straighter than life so that each bridge meets its river square on.
const waal=z=>131+Math.max(0,z-16)**1.35*.9+Math.max(0,-50-z)*.35;
const rhine=z=>131+Math.sign(z)*Math.max(0,Math.abs(z)-7)*.46;
