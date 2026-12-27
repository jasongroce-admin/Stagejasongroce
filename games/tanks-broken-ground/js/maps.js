// Seven real battles, in order of date. The ground in each comes from real elevation data (see dem.js).
// Distances are squeezed so a battle fits in a few minutes, and hills are drawn taller than life. Change numbers here to retune a battle.
import {fbm,noise2,smooth,lerp,seeded} from './core.js';
import {B,L} from './structures.js';
import {ground,DEM} from './dem.js';
const bump=(x,z,s,k)=>(fbm(x*.06,z*.06,3,s)-.5)*k;
// Place a building on its own levelled plot.
const placer=(t,add,pad=1,soft=5)=>(f,x,z,w,d,...a)=>{const y=t.at(x+w/2,z+d/2);t.pad(x-pad,x+w+pad,z-pad,z+d+pad,y,soft);const s=f(x,y,z,...a);add(s);return s;};
// A loose row of houses: [width, storeys, gap, set back].
const row=(p,x0,z0,list,wall,tints,o)=>{let x=x0;list.forEach(([w,st,gap,dz=0,ruin=0],i)=>{p(B.house,x,z0+dz,w,6,w,6,st,wall,tints[i%tints.length],{...o,ruin});x+=w+gap;});};
const DE={buggy:'Armored half-track',tank:'Panzer IV',heavy:'Tiger',mortar:'Mortar half-track',heli:'Stuka',drone:'Goliath mine',turret:'88 mm gun',launcher:'Rocket battery',boss:'Maus'};
const STONE=[[.95,.9,.82],[.86,.82,.76],[1,.94,.86]];
export const MAPS=[
{id:'alamein',name:'El Alamein',place:'Near Tel el Aqqaqir, Egypt',date:'2 November 1942',tag:'Break the gun line at dawn',seed:11,zone:[-60,60],par:210,
 brief:'You lead a British Sherman of the 9th Armoured Brigade. German guns wait beyond the Rahman Track, and the sun is rising behind you. Break them before they pick you out.',
 hist:{real:'The 9th Armoured Brigade reached the guns just as dawn lit its tanks from behind. It lost most of them and never took the ridge, but it broke into the gun line. Rommel began to pull back that evening, and the full retreat started on 4 November.',best:'The gun line falls before sunrise and the brigade survives. Rommel never gets the two days he needed to slip away, and the war in Africa ends sooner.',win:'The gap opens at Tel el Aqqaqir and most of your crews live to drive through it.',lose:'The guns hold, as they did for most of that morning. The breakthrough costs another two days.'},
 me:{kind:'sherman',mark:'star',paint:[0xb09a6c,0x6c6a50]},them:{paint:[0xa8905e,0x7d6a45],tank:'pz4',heavy:'pz4',names:{...DE,heavy:'Long-gun Panzer IV'}},
 sky:{zen:0x31507f,hor:0xe9b98a,gnd:0x9a7a55,sun:0xffc890,c1:0x8b7f8c,c2:0xffd9b4,cloud:.3,elev:14,az:176,power:4.6,amb:.85,haze:.0026,fog:0xd2ae8c},grade:{ex:1.02,sat:.98,tint:[1.01,1,1]},
 ground:{uG1:0xa88a5e,uG2:0xc8ab7c,uD1:0x8a6c46,uD2:0xb79566,uR1:0x7d6548,uR2:0xb89a70,uStr:.3,uPatch:.6,uSl:[.2,.42]},
 flora:{grass:1500,g1:0x86794a,g2:0xb09c66,gs:.6,bare:.6,rocks:170,rockC:0xb09468,rs:.7},weather:{kind:4,color:0xd8b88c,count:420},wind:[-2.4,2.4],war:.35,mud:1,bedrock:-14,
 height:(x,z)=>ground('alamein')(x,z)+bump(x,z,3,1.4),
 build(t,add){const p=placer(t,add);t.road([[150,-112],[143,-40],[139,0],[146,50],[141,112]],3.2,.3);t.road([[-70,3],[40,1],[139,0]],2.4,.2);
  for(const[x,z,w]of[[92,-13,7],[108,20,8],[128,-33,6],[158,11,8],[166,-26,7],[188,35,7],[204,-9,8],[60,-26,5]])p(B.wall,x,z,w,1,w,2,L.PLASTER,1);
  p(B.house,66,-40,9,6,9,6,1,L.PLASTERWIN,[1,.86,.64],{flat:1});p(B.house,80,-46,7,6,7,6,1,L.PLASTERWIN,[.96,.82,.6],{flat:1,ruin:.8});p(B.bunker,149,-8,7,6);p(B.bunker,194,14,7,6);p(B.bunker,182,-44,7,6);p(B.house,118,40,9,6,9,6,1,L.PLASTERWIN,[1,.88,.68],{flat:1,ruin:.5});p(B.wall,132,44,6,1,6,2,L.PLASTER,1);},
 silos:[[152,20],[156,24],[208,-20],[122,-14]],turrets:[[96,-15],[113,17],[162,8],[170,-29],[210,-6]],
 route:[[58,8,'Forward line'],[96,-6,'First gun pits'],[139,10,'Rahman Track'],[205,4,'Tel el Aqqaqir']],
 waves:[[['buggy',2,95],['tank',1,128]],[['tank',2],['buggy',1]],[['mortar',1],['tank',2]],[['heavy',1],['buggy',2]],[['heli',1],['heavy',1],['tank',2]]]},
{id:'kasserine',name:'Kasserine Pass',place:'Kasserine Pass, Tunisia',date:'19 February 1943',tag:'Hold the pass for 2:30',seed:23,zone:[-56,58],goal:'defend',time:150,par:999,
 brief:'Your American Sherman stands in the mouth of the pass, and Rommel is coming through. Keep the radio post on the air until help arrives.',
 hist:{real:'The pass fell on the afternoon of 20 February. About 6,000 Americans were killed or wounded and 3,000 captured. The advance was stopped further on, Rommel called it off on 22 February, and the pass was back in Allied hands on the 24th.',best:'The pass never falls. The column breaks up in the narrows and thousands of green troops come home from their first big battle.',win:'You hold long enough for the guns to come up behind you. The pass is battered, but it is yours.',lose:'The radio goes silent and the pass falls, as it did on 20 February 1943.'},
 me:{kind:'sherman',mark:'star',paint:[0x5b6138,0x48452e]},them:{paint:[0x9a8558,0x6e6242],tank:'pz4',heavy:'pz4',names:{...DE,heavy:'Long-gun Panzer IV'}},
 sky:{zen:0x47678c,hor:0xc9ccc9,gnd:0x8a7660,sun:0xfff0dc,c1:0x7c8690,c2:0xe6e8ea,cloud:.68,elev:34,az:118,power:3,amb:.85,haze:.0034},grade:{ex:.98,sat:.98,tint:[1,1,1.01]},
 ground:{uG1:0x7d7448,uG2:0xa39465,uD1:0x6e5138,uD2:0x9d7a55,uR1:0x6b5642,uR2:0xa88c6c,uStr:.5,uPatch:.55,uSl:[.17,.36]},
 flora:{grass:3400,g1:0x747442,g2:0xa29a62,gs:.7,bare:.5,rocks:190,rockC:0x9a8264,rs:1.1,trees:46,tree:'dead',bark:0x6a5a48,ts:.6},wind:[-2.6,1.6],war:.3,mud:1,bedrock:-18,
 height:(x,z)=>ground('kasserine')(x,z)+bump(x,z,5,1.6),
 build(t,add){const p=placer(t,add);t.road([[-70,4],[20,5],[90,1],[170,6],[310,-4]],3,.32);p(B.relay,40,-12,12,6);
  p(B.house,78,-10,9,6,9,6,1,L.PLASTERWIN,[1,.94,.82],{flat:1});p(B.house,66,22,7,6,7,6,1,L.PLASTERWIN,[.95,.88,.74],{flat:1});p(B.house,120,14,12,6,12,6,1,L.PLASTERWIN,[1,.92,.78],{flat:1});p(B.house,112,-30,9,6,9,6,1,L.PLASTERWIN,[.94,.86,.72],{flat:1,ruin:.6});p(B.wall,58,2,4,1,4,2,L.PLASTER,1);p(B.wall,58,-22,6,1,6,2,L.PLASTER,1);p(B.barn,150,-26,12,8,[.8,.7,.56]);p(B.house,170,18,9,6,9,6,2,L.PLASTERWIN,[1,.93,.8],{flat:1});p(B.wall,90,16,8,1,8,2,L.PLASTER,1);},
 silos:[[128,-4],[156,-10]],route:[[50,4,'The radio post']],
 waves:[[['buggy',2,110],['tank',1,135]],[['tank',2],['buggy',1]],[['tank',1],['mortar',1]],[['heli',1],['buggy',3]],[['tank',3]],[['heavy',1],['mortar',1]],[['heli',2],['buggy',2]],[['tank',3]]]},
{id:'prokhorovka',name:'Prokhorovka',place:'Hill 252.2, near Kursk',date:'12 July 1943',tag:'Take back Hill 252.2',seed:37,zone:[-60,62],par:220,
 brief:'Hundreds of Soviet tanks charge through the wheat between the river and the railway. You are in one of the T-34s. Take Hill 252.2 and hold the line.',
 hist:{real:'About 500 Soviet tanks attacked from half past eight that morning. Many ran into their own anti-tank ditch, and they lost at least 340 to a far smaller German force. The Germans kept Hill 252.2 but never took Prokhorovka, and Hitler called off the Kursk offensive the next day.',best:'The charge reaches the hill in good order and takes it. The German corps is broken in a morning instead of worn down over weeks.',win:'Hill 252.2 is Soviet again and hundreds of crews are still alive to drive on.',lose:'The charge burns out in the wheat below the hill, as it did in 1943.'},
 me:{kind:'t34',mark:'red',paint:[0x4c5a34,0x39452a]},them:{paint:[0x9a8a58,0x5f6a3c],tank:'pz4',heavy:'tiger',names:DE},
 sky:{zen:0x3a6da6,hor:0xd6dadb,gnd:0x8a7a58,sun:0xfff0d2,c1:0x8f98a4,c2:0xffffff,cloud:.58,elev:44,az:112,power:3.9,amb:.75,haze:.0025},grade:{ex:.93,sat:1.04,tint:[1,1,1.01]},
 ground:{uG1:0x7f7d3a,uG2:0xb7a254,uD1:0x33291f,uD2:0x5a4835,uR1:0x57524a,uR2:0x8a8276,uPatch:.66},
 flora:{grass:9500,g1:0xa38f3e,g2:0xdcc06a,gs:1.1,rocks:16,rockC:0x8b8478,trees:26,tree:'leaf',t1:0x3f5a20,t2:0x75802f,woods:[[62,-84,44,9,60],[208,82,46,12,64],[176,-34,9,6,16],[20,58,16,7,20]]},wind:[-1.6,1.6],war:.35,bedrock:-14,
 // The railway runs along a bank on the right of the field, and the old anti-tank ditch lies across it.
 height:(x,z)=>{let h=ground('prokhorovka')(x,z)+bump(x,z,8,.8);const r=Math.abs(z-75);h+=smooth(8.5,2.6,r)*3.6;const c=x-96-Math.sin(z*.05)*5;return h-smooth(5.4,1.6,Math.abs(c))*2.5*smooth(60,54,Math.abs(z))+smooth(5,7,c)*smooth(12,8,c)*.9;},
 build(t,add){const p=placer(t,add);t.road([[-70,-2],[60,0],[150,6],[310,2]],2.8,.4);t.road([[-70,74],[310,74]],.5,.5);t.road([[-70,76],[310,76]],.5,.5);
  row(p,128,-22,[[9,1,4],[12,1,4,2],[9,1,0,0,.7]],L.LOGWIN,[[1,.9,.78],[.86,.76,.66],[1.05,.95,.84]],{roof:L.THATCH});p(B.barn,136,16,12,8,[.75,.65,.52],L.THATCH);p(B.barn,156,24,12,8,[.68,.58,.48],L.THATCH);p(B.mill,120,34,16,9,16,7,9,[.8,.72,.6]);p(B.house,44,-32,9,6,9,6,1,L.LOGWIN,[.95,.84,.72],{roof:L.THATCH});p(B.house,212,-30,9,6,9,6,1,L.LOGWIN,[.9,.8,.7],{roof:L.THATCH,ruin:.5});p(B.wall,176,8,8,1,8,2,L.WOOD,1);p(B.wall,196,-14,7,1,7,2,L.WOOD,1);p(B.bunker,206,12,7,6);},
 silos:[[150,14],[118,-14]],turrets:[[192,18],[214,-12]],
 route:[[66,6,'The wheat'],[108,-8,'Anti-tank ditch'],[146,6,'Oktyabrsky farm'],[218,2,'Hill 252.2']],
 waves:[[['tank',2,120],['buggy',1,95]],[['tank',2],['buggy',2]],[['heavy',1],['tank',1]],[['heli',1],['mortar',1],['tank',2]],[['tank',3],['heavy',1]],[['heavy',1],['tank',2],['heli',1]]]},
{id:'hill112',name:'Hill 112',place:'Near Caen, Normandy',date:'10 July 1944',tag:'Silence 3 rocket batteries',seed:41,zone:[-60,60],goal:'launchers',par:240,
 brief:'Whoever holds this low hill can see all the way to Caen. Take your Churchill up through the wheat and silence the rocket batteries on the slopes behind it.',
 hist:{real:'The 43rd Wessex Division and its Churchill tanks fought up the slope against two SS panzer divisions, Tigers and a brigade of rocket launchers. About 2,000 men fell in two days and neither side could hold the top. The British took it almost unopposed on 4 August.',best:'The rockets go quiet and the hill is taken in a day. The panzers pinned here are caught in the open, and Normandy breaks weeks early.',win:'The batteries are gone and the crest is yours before the slopes fill with dead.',lose:'The rockets keep falling and the hill stays no man’s land, as it did until August.'},
 me:{kind:'churchill',mark:'star',paint:[0x4f5636,0x3c4029]},them:{paint:[0x94845a,0x54633a],tank:'pz4',heavy:'tiger',names:DE},
 sky:{zen:0x4a6c94,hor:0xc7cfd3,gnd:0x7a7656,sun:0xfff2dc,c1:0x7b8692,c2:0xeef2f4,cloud:.72,elev:38,az:126,power:3,amb:.88,haze:.0033},grade:{ex:.98,sat:1.05,tint:[1,1,1.01]},
 ground:{uG1:0x4f6a2e,uG2:0x8a9148,uD1:0x4a3524,uD2:0x7a5e41,uR1:0x5d574c,uR2:0x958c7c,uPatch:.68},
 flora:{grass:9000,g1:0x8a923e,g2:0xc9b45c,gs:1,rocks:24,rockC:0x9a917f,trees:42,tree:'leaf',t1:0x35521e,t2:0x6f7d30,woods:[[206,-32,15,9,34],[60,38,14,10,30,1],[122,-46,15,8,28,1],[150,86,60,12,64],[70,-88,70,12,66]]},wind:[-1.6,2],war:.55,bedrock:-14,
 height:(x,z)=>ground('hill112')(x,z)+bump(x,z,4,1),
 build(t,add){const p=placer(t,add);t.road([[-70,6],[40,2],[120,8],[200,-4],[310,-6]],2.8,.42);t.road([[96,-112],[110,-20],[104,40],[116,112]],2.4,.38);
  row(p,56,-30,[[9,2,3],[7,1,4,2],[12,2,0,0,.55]],L.STONEWIN,STONE,{roof:L.SLATE});p(B.church,84,14,15,7);row(p,106,18,[[9,2,3,0,.75],[9,1,0,1]],L.STONEWIN,STONE);p(B.barn,46,18,12,8,[.6,.52,.42]);
  row(p,160,26,[[9,2,3,2],[12,2,4],[7,1,0,1]],L.STONEWIN,STONE,{roof:L.SLATE});p(B.barn,196,24,12,8,[.56,.5,.42]);p(B.house,134,-20,12,6,12,6,2,L.PLASTERWIN,[1,.95,.86],{ruin:.45});p(B.wall,150,-6,8,1,8,2,L.CONCRETE,1);p(B.bunker,182,-10,7,6);},
 silos:[[130,-8],[176,16],[222,14]],turrets:[[156,-24]],launchers:[[118,-32],[178,40],[226,-12]],
 route:[[56,6,'Start line'],[98,4,'Baron farm'],[150,8,'The crest'],[214,-2,'Far slope']],
 waves:[[['tank',1,112],['buggy',2,130]],[['tank',2],['mortar',1]],[['heli',1],['buggy',2]],[['heavy',1],['tank',1]],[['heli',1],['tank',2]]]},
{id:'troisponts',name:'Trois-Ponts',place:'Trois-Ponts, Belgium',date:'18 December 1944',tag:'Drop the bridge',seed:53,zone:[-46,46],goal:'bridge',playerMax:106,par:150,
 brief:'Peiper’s column needs this bridge to reach the Meuse. A few American engineers and your Sherman are all that stand in its way. Break the piers.',
 hist:{real:'About 175 American engineers held the village with one anti-tank gun and eight bazookas. They blew the bridge over the Amblève at a quarter to twelve as Peiper’s tanks came up, and he turned away. His column ran short of fuel and was surrounded at La Gleize. No American tank was there. We added yours.',best:'The bridge drops at once and the column is caught nose to tail in the valley. The Bulge loses its spearhead before it is a week old.',win:'The bridge is down. The road to the Meuse is shut, just as the engineers shut it in 1944.',lose:'The column crosses. In this future the road to the Meuse lies open.'},
 me:{kind:'sherman',mark:'star',paint:[0x565b3a,0xb8bcb8]},them:{paint:[0x8f8762,0xb4b8b6],tank:'pz4',heavy:'panther',names:{...DE,heavy:'Panther'}},
 sky:{zen:0x6c7d8e,hor:0xc3cbd2,gnd:0x8f979c,sun:0xf6ece0,c1:0x7e8993,c2:0xd8dde2,cloud:.86,elev:20,az:138,power:2.2,amb:1,haze:.0062,disc:.25},grade:{ex:.96,sat:.96,tint:[.99,1,1.02]},snow:.7,
 ground:{uG1:0xa9b4bd,uG2:0xd9e0e6,uD1:0x4a4037,uD2:0x83776a,uR1:0x4a4b4c,uR2:0x83868a,uSl:[.22,.46],uPatch:.86,uSnow:-50},
 flora:{grass:1500,g1:0x7d7650,g2:0xaaa274,gs:.7,bare:.5,rocks:60,rockC:0x777a7c,trees:70,tree:'pine',t1:0x24402c,t2:0x46603f,ts:1.1,woods:[[60,-86,90,16,110],[230,-78,60,22,90],[60,84,90,18,100],[236,74,60,20,80]]},weather:{kind:2,color:0xffffff,count:1200},wind:[-2,2],war:.3,bedrock:-26,
 height:(x,z)=>{const c=x-river(z),cut=smooth(17,9.5,Math.abs(c));return lerp(Math.max(-5,ground('troisponts')(x,z))+bump(x,z,6,1.2),-15,cut);},
 clear:(x,z)=>Math.abs(x-river(z))<18,water:{y:-10.4,color:0x26383c},
 build(t,add){t.pad(106,114,-4,4,0,6);t.pad(148,156,-4,4,0,6);t.road([[-70,2],[50,2],[112,0]],3,.45);t.road([[150,0],[220,3],[310,-2]],3,.45);add(B.bridge(113,0,36,15));const p=placer(t,add,1,4);
  row(p,50,-18,[[9,2,3],[12,2,3,1],[9,2,0]],L.STONEWIN,[[.82,.82,.84],[.92,.9,.88],[.76,.76,.78]],{roof:L.SLATE});p(B.house,68,12,12,6,12,6,2,L.TIMBERWIN,[1,.97,.9],{roof:L.SLATE});p(B.house,38,14,9,6,9,6,2,L.PLASTERWIN,[1,.96,.88],{roof:L.SLATE});p(B.church,66,-36,15,7);p(B.mill,84,24,16,9,16,8,9,[.7,.68,.66]);p(B.wall,92,-10,7,1,7,2,L.CONCRETE,1);
  row(p,164,-20,[[9,2,3],[9,1,3,1],[12,2,0,0,.5]],L.STONEWIN,[[.84,.84,.86],[.92,.9,.88]],{roof:L.SLATE});p(B.house,166,12,12,6,12,6,2,L.PLASTERWIN,[1,.95,.86],{roof:L.SLATE});p(B.house,196,14,9,6,9,6,1,L.TIMBERWIN,[1,.95,.86],{roof:L.SLATE});},
 silos:[[180,-6],[88,-14]],turrets:[[168,-26]],
 route:[[48,6,'Village street'],[78,-6,'Engineer post'],[100,4,'The bridge']],
 waves:[[['buggy',2,128],['tank',1,160]],[['tank',2],['buggy',1]],[['mortar',1],['tank',1]],[['heavy',1],['buggy',1]],[['tank',3]],[['heavy',1],['mortar',1]],[['tank',3],['buggy',2]]]},
{id:'cologne',name:'Cologne',place:'Cologne, Germany',date:'6 March 1945',tag:'Fight through to the cathedral',seed:67,zone:[-52,50],playerMax:226,par:240,
 brief:'The old city is rubble and a Panther waits by the cathedral. Your Pershing is one of only a handful in Europe. Clear the streets to the Rhine.',
 hist:{real:'A Pershing nicknamed Eagle 7, with Clarence Smoyer at the gun, knocked out a Panther in front of the cathedral with three shots while an army cameraman filmed it. The Germans blew the Hohenzollern Bridge that day, and the west bank was cleared on 7 March.',best:'You reach the river so fast that the bridge is still standing. The Rhine is crossed at Cologne, a day before Remagen.',win:'The Panther burns, the cathedral stands, and the west bank is yours.',lose:'The street fighting drags on around the cathedral and the bridge goes into the Rhine.'},
 me:{kind:'pershing',mark:'star',paint:[0x565c38,0x434630]},them:{paint:[0x8d8156,0x4e5a38],tank:'pz4',heavy:'panther',names:{...DE,heavy:'Panther',heli:'Dive bomber'}},
 sky:{zen:0x5a6a78,hor:0xb4b9ba,gnd:0x5c5a56,sun:0xf4e6d2,c1:0x666f78,c2:0xcfd3d6,cloud:.84,elev:28,az:134,power:2.4,amb:1,haze:.0048,disc:.3},grade:{ex:1.03,sat:.96,tint:[1,1,1.02]},
 ground:{uG1:0x625f59,uG2:0x86827a,uD1:0x3d3630,uD2:0x6b6055,uR1:0x55514c,uR2:0x837c73,uPatch:.58,uWet:.6},
 flora:{grass:700,g1:0x4a4a2e,g2:0x77704a,gs:.6,bare:.6,rocks:240,rockC:0x7d766c,trees:18,tree:'dead',bark:0x2b2420},weather:{kind:1,color:0xc0c4c6,count:600},wind:[-2,2],war:.85,bedrock:-14,
 height:(x,z)=>{const e=235+Math.sin(z*.02)*4,h=ground('cologne')(x,z)*.8+bump(x,z,5,1.2);return lerp(h,-9,smooth(e,e+9,x)*smooth(410,390,x));},water:{y:-4.2,color:0x35433f},clear:(x,z)=>x>228,
 build(t,add){const p=placer(t,add,1,3),r=seeded(9);t.road([[-70,3],[40,3],[150,4],[232,2]],4.6,.3);t.road([[150,-112],[148,0],[152,112]],4,.28);
  const W=[L.BRICKWIN,L.PLASTERWIN,L.STONEWIN],T=[[.92,.84,.8],[.95,.9,.8],[.8,.76,.72],[1,.94,.86],[.84,.74,.68]];
  // Ruined blocks either side of the street
  for(const[z,x1]of[[-19,132],[14,206],[-41,132],[36,206]])for(let x=38+r()*6;x<x1;x+=14+r()*7){if(Math.abs(x+4-149)<11)continue;const w=9+(r()*4|0);p(B.tower,x,z+r()*3-1.5,w,7,w,9+(r()*3|0)*3,7,W[r()*3|0],T[r()*5|0],3+r()*7);}
  p(B.cathedral,166,-40,32,16);p(B.wall,136,-14,5,1,5,2,L.BRICK,1);p(B.wall,96,-6,6,1,6,2,L.BRICK,1);p(B.wall,74,8,5,1,5,2,L.BRICK,1);p(B.tower,208,-34,9,7,9,12,7,L.PLASTERWIN,[.9,.86,.8],6);},
 silos:[[118,-4],[206,-6]],turrets:[[140,8],[206,6]],
 route:[[68,4,'Tram line'],[116,4,'Rubble street'],[156,-8,'Cathedral square'],[218,2,'The Rhine']],
 waves:[[['buggy',2,100],['tank',1,128]],[['tank',2],['mortar',1]],[['heavy',1,190],['buggy',1]],[['heli',1],['tank',2]],[['heavy',1],['tank',2]]]},
{id:'zossen',name:'Zossen',place:'Zossen and Wünsdorf, Germany',date:'April 1945',tag:'What if: stop the Maus',seed:71,zone:[-60,60],goal:'boss',par:240,
 brief:'What if the Maus had fought? The army’s bunkers at Zossen hid the largest tank ever built. In this battle it drives out to meet your T-34.',
 hist:{real:'The Maus weighed 188 tonnes and only two were built. Neither is known to have fought. One was blown up near Zossen as the Red Army closed in, and the parts were joined into the single Maus that sits in a museum at Kubinka today.',best:'The Maus burns on its first morning out. The road to Berlin stays open and the war ends on time.',win:'The giant is stopped among the pines. Berlin has nothing left to send.',lose:'The Maus holds the road, and the war in Europe runs on past 8 May.'},
 me:{kind:'t34-85',mark:'red',paint:[0x46523a,0x39402c]},them:{paint:[0x8b7f58,0x4b5a3a],tank:'pz4',heavy:'kingtiger',names:{...DE,heavy:'Tiger II'}},
 sky:{zen:0x46566c,hor:0xc49a7c,gnd:0x4e4a40,sun:0xffc89c,c1:0x4c5260,c2:0xd0b0a0,cloud:.7,elev:15,az:130,power:3,amb:.95,haze:.0045,fog:0x9a8478},grade:{ex:1.06,sat:1.02,tint:[1.01,1,1]},
 ground:{uG1:0x4a5230,uG2:0x77754a,uD1:0x4a3a2c,uD2:0x84694c,uR1:0x4c4842,uR2:0x7c766c,uPatch:.58},
 flora:{grass:5200,g1:0x55602e,g2:0x95904e,gs:.9,rocks:50,rockC:0x807a70,trees:110,tree:'pine',t1:0x2c4426,t2:0x52663a,ts:1.15,woods:[[120,-88,150,17,150],[120,86,150,18,150],[70,-40,16,9,26],[150,40,16,9,26]]},wind:[-1.5,1.5],war:.35,bedrock:-14,
 height:(x,z)=>ground('zossen')(x,z)+bump(x,z,9,1),
 build(t,add){const p=placer(t,add);t.road([[-70,4],[50,2],[130,6],[210,0],[310,4]],3,.42);
  // The Maybach bunkers were built to look like ordinary houses from the air.
  for(const[x,z]of[[88,-20],[106,-24],[126,-20],[144,-26],[96,18],[118,22]])p(B.house,x,z,12,6,12,6,2,L.CONCRETE,[.82,.82,.76]);p(B.bunker,72,12,7,6);p(B.bunker,164,-10,7,6);p(B.bunker,176,20,7,6);p(B.wall,58,-8,8,1,8,2,L.CONCRETE,1);p(B.wall,136,-4,7,1,7,2,L.CONCRETE,1);p(B.mill,190,-34,20,9,20,9,9,[.5,.5,.46]);p(B.chimney,184,-28,4,4,20);},
 silos:[[116,-6],[160,8],[182,-8]],turrets:[[152,22]],
 route:[[64,3,'Forest road'],[112,2,'Maybach bunkers'],[160,3,'Rail yard']],
 waves:[[['buggy',2,105],['tank',1,130]],[['drone',3],['tank',2]],[['heavy',1],['mortar',1]],[['boss',1]]]}
];
// The Amblève, traced from the lowest ground in the elevation data.
const river=z=>{const r=DEM.troisponts.river,k=Math.min(55.99,Math.max(0,(z+112)/4)),i=k|0,f=k-i,a=r[i]+(r[i+1]-r[i])*f;return lerp(a,130.5,smooth(16,5,Math.abs(z)))+Math.sin(z*.021)*5*smooth(40,110,Math.abs(z));};
