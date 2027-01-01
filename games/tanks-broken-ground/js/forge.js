// The random map generator. A code of eight letters and numbers holds everything a map is made from: what was picked from
// the switches and the number its land grows from. The same code always gives the same land, towns, sides and goal.
// Nothing here uses the clock or Math.random, except roll(), which picks a new code.
import {clamp,fbm,lerp,seeded,smooth} from './core.js';
import {B,L} from './structures.js';
import {TOWN,placer} from './lay.js';
const hyp=Math.hypot,PI=Math.PI;
// ---------------------------------------------------------------- the switches
// Every group is a row of switches. Whatever is lit can turn up. ids are positions in the code, so add new ones at the end.
export const GROUPS=[
  {id:'land',name:'Landscape',on:[['farm','Farmland'],['woods','Forest'],['steppe','Steppe'],['hills','Hills'],['dry','Dry coast'],['desert','Desert'],['palms','Jungle'],['snow','Snow']]},
  {id:'town',name:'Buildings',on:[['open','Open country'],['farms','Farms'],['village','Village'],['town','Town'],['ruins','Ruined town']]},
  {id:'water',name:'Water',on:[['none','Dry land'],['river','River and bridge'],['lake','Lake']]},
  {id:'wx',name:'Weather',on:[['clear','Clear'],['cloud','Clouds'],['wet','Rain or snow'],['fog','Fog'],['storm','Storm']]},
  {id:'time',name:'Time of day',on:[['dawn','Dawn'],['day','Day'],['dusk','Dusk'],['night','Night']]},
  {id:'us',name:'You fight for',on:[['us','United States'],['uk','Britain'],['su','Soviet Union'],['ca','Canada'],['au','Australia'],['in','India'],['fr','France'],['pl','Poland'],['fi','Finland'],['cn','China'],['it','Italy'],['jp','Japan']]},
  {id:'foe',name:'Against',on:[['de','Germany'],['it','Italy'],['jp','Japan'],['su','Soviet Union'],['uk','Britain']]},
  {id:'goal',name:'Goal',on:[['push','Clear the way'],['through','Break through'],['column','Stop the trucks'],['tally','Tank battle'],['hunt','Hunt big tanks'],['launchers','Silence the guns'],['block','Hold the line'],['hold','Take the hill'],['defend','Guard the radio post'],['bridge','Blow the bridge'],['boss','Stop the Maus']]},
  {id:'size',name:'Number of enemies',on:[['few','Few'],['some','Some'],['many','Many']]},
  {id:'extra',name:'Also',on:[['planes','Enemy planes'],['mines','Mines']],any:1}];
const G=Object.fromEntries(GROUPS.map(g=>[g.id,g.on.map(o=>o[0])]));
export const ALL=()=>Object.fromEntries(GROUPS.map(g=>[g.id,g.on.map(o=>o[0])]));
// Everything lit, but without the crowds: those have to be asked for.
export const USUAL=()=>({...ALL(),size:['few','some']});
// Keep only what exists, so that an old save can never break the screen.
export const tidy=s=>{const d=USUAL(),o={};for(const g of GROUPS){const L=Array.isArray(s?.[g.id])?G[g.id].filter(k=>s[g.id].includes(k)):null;o[g.id]=L||d[g.id];}return o;};
// ---------------------------------------------------------------- who fought whom, when, and in what
const COAT={type89:[0x7c7046,0x4b4b2e,.38,0x8c8260,.62,{c3:0x5f4029,k3:.3,line:1,c4:0xc2a24a}],'7tp':[0x6f6c44,0x52402c,.42,0x8a7a58,.62,{c3:0xa08e62,k3:.25}],t26:[0x50563a,0x434a31,.3,0x7c6c4e,.62],vickers:[0xd6d9d7,0x646a4c,.2,0x9a968a,.8],vickersS:[0x5c6344,0x4a4f36,.3,0x7c6c4e,.62],b1bis:[0x4d5837,0x6f5e47,.46,0x6a664b,.62,{c3:0x8f7d57,k3:.3,line:1,c4:0x171614}],m13:[0xb59b69,0x6c6c48,.24,0xb9a67c,.7],stuart:[0x55563a,0x47492f,.35,0x6a5a3c,.62],lee:[0x504f35,0x45452d,.3,0x8a6e4a,.62],olive:[0x565a3a,0x45492f],brit:[0x4f563a,0x3c4029],sand:[0xb0996c,0x6c6a50],russ:[0x4c5a3c,0x3a4a2c],tunis:[0x5b6140,0x48452e]};
const us=(kind,o={})=>({kind,mark:'star',paint:COAT.olive,...o}),gb=(kind,o={})=>({kind,mark:'star',paint:COAT.brit,...o}),su=(kind,o={})=>({kind,mark:'red',paint:COAT.russ,...o});
const MIX={
  de39:{mix:{buggy:['sdkfz222','kubel','sdkfz251'],tank:['pz1','pz2','pz1','pz35t'],turret:['pak36'],mortar:['mortar251']},none:['heavy'],big:['pz4d','Panzer IV'],dive:null,paint:[0x4d5254,0x434849]},
  de40:{mix:{buggy:['sdkfz251','sdkfz222','kubel'],tank:['pz38t','pz2','pz38t','pz4d'],turret:['pak36','pak36','flak']},none:['heavy','mortar'],big:['pz4d','Panzer IV'],dive:'bf109',paint:[0x4d5254,0x434849]},
  de41:{mix:{buggy:['kubel','sdkfz222','sdkfz251'],tank:['pz35t','pz3','pz2'],heavy:['pz4d'],turret:['pak38','pak36']},none:[],big:['pz4d','Panzer IV'],paint:[0x4d5254,0x434849]},
  de42:{mix:{buggy:['kubel','sdkfz222'],tank:['pz3','pz4d'],heavy:['pz4'],turret:['flak','pak38']},none:[],big:['pz4','Panzer IV'],paint:[0x6a6a58,0x55543f]},
  da42:{mix:{buggy:['kubel','sdkfz222'],tank:['pz3','m14','pz4d'],heavy:['pz4'],turret:['flak','pak38']},none:[],big:['pz4','Panzer IV'],paint:[0xb39a66,0x8a7a52]},
  de43:{mix:{buggy:['sdkfz251','kubel'],tank:['pz4h','pz3','stug'],heavy:['tiger'],turret:['pak40','pak38']},none:[],big:['tiger','Tiger'],dive:'hs129',paint:[0xa08a58,0x5f6038]},
  de44:{mix:{buggy:['kubel','sdkfz251'],tank:['pz4h','stug'],heavy:['panther'],turret:['pak40']},none:[],big:['tiger','Tiger'],paint:[0xa08a58,0x5f6038]},
  de45:{mix:{buggy:['kubel','sdkfz251'],tank:['stug','pz4h'],heavy:['panther'],turret:['pak40','flak']},none:[],big:['panther','Panther'],boss:1,paint:[0x8c7c52,0x54563a]},
  it:{mark:'it',army:'it',mix:{buggy:['cv33','ab41'],tank:['m13','r35','m13'],turret:['g47'],truck:['lancia'],moto:['trialce']},loads:['lancia','lancia'],none:['heavy','mortar'],big:['m13','M13/40'],dive:'fw190',names:{heli:'Fw 190',flak:'88 mm gun',launcher:'Gun battery'},paint:[0xa8925f,0x6a6a44]},
  itA:{mark:'it',army:'it',mix:{buggy:['cv33','ab41'],tank:['m13'],turret:['g47'],truck:['lancia'],moto:['trialce']},loads:['lancia','lancia'],none:['heavy','mortar','heli'],big:['m13','M13/40'],names:{flak:'88 mm gun',launcher:'Gun battery'},paint:[0xb59b69,0x8a7c54]},
  jp39:{mark:'',army:'jp',mix:{buggy:['tk94'],tank:['hago2','type89','hago2'],turret:['g37'],launcher:['g70'],truck:['t94truck']},loads:['t94truck','t94truck'],none:['heavy','moto','mortar'],big:['type89','Type 89'],dive:null,names:{heli:'Val',launcher:'Battalion gun'},paint:[0x7c7046,0x4b4b2e]},
  jp42:{mark:'',army:'jp',mix:{buggy:['tk94'],tank:['hago2','chiha','hago2'],turret:['g37','g70'],launcher:['g70'],truck:['t94truck']},loads:['t94truck','t94truck'],none:['heavy','moto','mortar'],big:['chiha','Chi-Ha'],dive:['val','zero'],names:{heli:'Val',launcher:'Battalion gun'},paint:[0x6f6a42,0x4c4a2e]},
  jp44:{mark:'',army:'jp',mix:{buggy:['hago'],tank:['chiha','shinhoto','chiha','hago'],heavy:['shinhoto'],turret:['type1'],launcher:['g70'],truck:['t94truck']},loads:['t94truck','t94truck'],none:['moto','mortar'],big:['shinhoto','Chi-Ha'],dive:'ki43',names:{heli:'Ki-43',launcher:'Battalion gun'},paint:[0x6f6a42,0x4c4a2e]},
  su39:{mark:'red',army:'su',mix:{buggy:['ba10'],tank:['t26','bt7','t26'],heavy:['t28'],turret:['g45'],launcher:['g70'],truck:['gaz'],moto:['moto']},loads:['gaz','gaz'],none:['heli','mortar'],big:['t28','T-28'],names:{launcher:'Gun battery'},paint:[0x4a5638,0x3e4a30]},
  uk41:{mark:'uk',army:'uk',mix:{buggy:['carrier'],tank:['crusader'],turret:['g2','g25'],launcher:['g25'],truck:['cmp']},loads:['cmp','cmp'],none:['heli','heavy','mortar','moto'],big:['crusader','Crusader'],names:{flak:'Bofors gun',launcher:'25-pounder'},paint:[0xc0ab7c,0x7d8068]}};
const DEN={heli:'Stuka',drone:'Goliath mine',flak:'88 mm gun',launcher:'Gun battery',boss:'Maus'};
// Each pairing: you, the enemy, and the times it happened with your tanks and theirs. lands: where that fight took place.
// wing: your planes. aid: who comes to help. Add new pairings at the end, because codes count them.
const AID={us:[['team','Men with a bazooka are moving up to you.',{at:'bazooka'}],['m3','Armored infantry coming up in a half-track.',{at:'bazooka'}],['mortar','Mortars are in place behind you.']],uk:[['carrier','A carrier is bringing up a PIAT team.',{at:'piat'}],['mortar','Three-inch mortars are ready behind you.']],ukE:[['carrier','Bren carriers are scouting ahead for you.'],['team','Infantry with anti-tank rifles are moving up.']],su:[['riders','A tank is coming up with submachine gunners on its back.'],['mortar','A mortar team is setting up behind you.']],plain:[['team','Infantry with grenades are moving up beside you.'],['mortar','A mortar team is digging in behind you.']]};
const PAIRS=[
  {us:'us',foe:'de',lands:['farm','woods','hills','snow'],wing:['p47','p51'],aid:'us',jeep:'star',eras:[[1943,11,1944,5,'de43',[us('sherman',{tough:1})]],[1944,6,1944,12,'de44',[us('sherman'),us('hellcat',{wing:'sherman',pace:1.25,tough:1.2}),us('jumbo',{wing:'sherman'})]],[1945,1,1945,4,'de45',[us('pershing',{wing:'sherman'}),us('sherman'),us('jumbo',{wing:'sherman'})]]]},
  {us:'us',foe:'de',lands:['desert','dry','hills'],wing:['hurricane','p40'],aid:'us',jeep:'star',eras:[[1943,1,1943,5,'da42',[us('sherman',{paint:COAT.tunis})]]]},
  {us:'uk',foe:'de',lands:['farm','hills','woods','snow'],wing:['typhoon','spitfire'],aid:'uk',jeep:'uk',army:'uk',eras:[[1944,6,1945,3,'de44',[gb('churchill'),gb('firefly',{wing:'sherman'}),gb('sherman')]]]},
  {us:'uk',foe:'de',lands:['farm','dry'],wing:['hurricane','hurricane'],aid:'ukE',army:'uk',eras:[[1940,5,1940,6,'de40',[gb('matilda',{mark:'none',pace:.85,tough:.3,paint:[0x4d5146,0x3a3e34]})]]]},
  {us:'uk',foe:'de',lands:['desert'],wing:['hurricane','p40'],aid:'uk',jeep:'star',army:'uk',eras:[[1942,10,1943,3,'da42',[gb('sherman',{paint:COAT.sand})]]]},
  {us:'su',foe:'de',lands:['steppe','farm','snow','woods','hills'],wing:['il2','i16'],aid:'su',jeep:'red',eras:[[1941,6,1941,12,'de41',[su('kv1'),su('t34',{gun:'t34-42'})]],[1942,7,1943,2,'de42',[su('t34',{gun:'t34-42'})]]]},
  {us:'su',foe:'de',lands:['steppe','farm','woods','snow','hills'],wing:['il2','yak'],aid:'su',jeep:'red',eras:[[1943,7,1944,2,'de43',[su('t34')]],[1944,6,1945,4,'de45',[su('t34-85')]]]},
  {us:'ca',foe:'de',lands:['dry','farm','hills'],wing:['typhoon','spitfire'],aid:'uk',jeep:'star',scout:'carrier',army:'ca',eras:[[1943,12,1944,12,'de43',[gb('sherman',{mark:'ca',army:'ca',tough:.95})]]]},
  {us:'fr',foe:'de',lands:['farm','woods','hills'],wing:['d520','d520'],aid:'plain',scout:'p178',army:'fr',eras:[[1940,5,1940,6,'de40',[{kind:'b1bis',mark:'fr',army:'fr',pace:1,tough:.3,paint:COAT.b1bis}]]]},
  {us:'pl',foe:'de',lands:['farm','steppe','woods'],wing:['karas','p11'],aid:'plain',jeep:'pl',scout:'tks',army:'pl',eras:[[1939,9,1939,9,'de39',[{kind:'7tp',mark:'pl',army:'pl',tough:1,paint:COAT['7tp']}]]]},
  {us:'fi',foe:'su',lands:['snow','woods'],wing:['fokker','fokker'],aid:'plain',army:'fi',eras:[[1940,1,1940,3,'su39',[{kind:'vickers',mark:'fi',army:'fi',pace:1.05,tough:.9,paint:COAT.vickers}]]]},
  {us:'us',foe:'it',lands:['dry','hills','desert'],wing:['p38','p38'],aid:'us',jeep:'star',eras:[[1943,2,1943,8,'it',[us('sherman',{paint:COAT.tunis,bomber:'b25'})]]]},
  {us:'uk',foe:'it',lands:['desert','dry'],wing:['hurricane','p40'],aid:'ukE',army:'uk',eras:[[1940,12,1941,2,'itA',[gb('matilda',{mark:'none',pace:.85,tough:.3,paint:COAT.sand})]]]},
  {us:'us',foe:'jp',lands:['palms','hills','dry'],wing:['f4u','f6f'],aid:'us',jeep:'star',eras:[[1944,6,1945,6,'jp44',[us('sherman',{tough:.95})]]]},
  {us:'au',foe:'jp',lands:['palms','hills'],wing:['b25','beau'],aid:'plain',scout:'carrier',army:'au',eras:[[1942,11,1943,1,'jp42',[{kind:'stuart',mark:'au',army:'au',pace:.9,tough:.8,paint:COAT.stuart}]]]},
  {us:'in',foe:'jp',lands:['palms','hills','farm','dry'],wing:['b25','beau'],aid:'plain',scout:'carrier',army:'in',eras:[[1944,3,1945,4,'jp42',[{kind:'lee',mark:'in',army:'in',pace:1,tough:.9,paint:COAT.lee,bomber:'b25'}]]]},
  {us:'cn',foe:'jp',lands:['hills','farm','palms','woods'],wing:['i16cn','i16cn'],aid:'plain',jeep:'cn',scout:'cv33',army:'cn',eras:[[1938,4,1940,2,'jp39',[{kind:'t26',mark:'cn',army:'cn',pace:1.05,tough:1,paint:COAT.t26}]]]},
  {us:'su',foe:'jp',lands:['steppe','hills'],wing:['il2','i16'],aid:'su',army:'su',eras:[[1939,7,1939,8,'jp39',[su('t26',{army:'su',paint:COAT.t26,pace:1.05})]]]},
  {us:'jp',foe:'su',lands:['steppe','hills','woods'],wing:['ki30','ki27'],aid:'plain',jeep:'jp',scout:'kurogane',army:'jp',eras:[[1939,5,1939,8,'su39',[{kind:'type89',mark:'jp',army:'jp',pace:1.12,tough:1,paint:COAT.type89}]]]},
  {us:'it',foe:'uk',lands:['desert','dry'],wing:['sm79','c202'],aid:'plain',jeep:'it',scout:'ab41',army:'it',eras:[[1941,11,1942,6,'uk41',[{kind:'m13',mark:'it',army:'it',pace:1,tough:1,paint:COAT.m13}]]]}];
export const meets=(u,f)=>PAIRS.some(p=>p.us===u&&p.foe===f);
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
// ---------------------------------------------------------------- the looks of each landscape
// Colours and plants come from the hand-made battles, so a made-up map sits well beside them. hill: how high and how wide the
// ground rolls. style: how the houses are built.
const col=(a,b,c,d,e,f,o)=>({uG1:a,uG2:b,uD1:c,uD2:d,uR1:e,uR2:f,...o});
const LAND={
  farm:{hill:[15,.011],fields:1,hills:22,styles:['arras','villers','arracourt','raseiniai'],grounds:[col(0x4d6a3c,0x8d9a58,0x54402c,0x8a6d4c,0x5d5750,0x958b7c,{uPatch:.7}),col(0x53703c,0x93a058,0x5e4c36,0xa08c6c,0x7a746a,0xb4ac98,{uPatch:.66}),col(0x667640,0xb4aa58,0x8a7450,0xc4ac7c,0x8c8068,0xbcae8e,{uPatch:.62})],flora:{bh:.75,grass:7800,g1:0x66783a,g2:0xa4a45c,gs:1,rocks:12,rockC:0xa89f8e,trees:46,tree:'leaf',t1:0x38562a,t2:0x6f843c},woods:5,hedge:1},
  woods:{hill:[14,.013],hills:30,styles:['zossen','raseiniai','remagen','troisponts'],grounds:[col(0x4a5230,0x77753a,0x4a3a2c,0x846a4c,0x4c4842,0x7c7464,{uPatch:.6}),col(0x425634,0x74803e,0x50402e,0x886e50,0x55504a,0x8a8272,{uPatch:.64})],flora:{bh:.6,grass:5600,g1:0x55602e,g2:0x959056,gs:.9,rocks:46,rockC:0x807a70,trees:110,tree:'pine',t1:0x2c442a,t2:0x526a3a,ts:1.15},woods:13,mixed:1},
  steppe:{hill:[11,.008],fields:1,hills:16,styles:['prokhorovka'],grounds:[col(0x7f7d3a,0xb7a354,0x33291f,0x5a4835,0x575252,0x8a827a,{uPatch:.66}),col(0x6e7340,0xa09a5c,0x6a583a,0xa48d62,0x7a6c50,0xa89a78,{uPatch:.6})],flora:{bh:.95,grass:9400,g1:0x92823a,g2:0xc4b472,gs:1.1,rocks:14,rockC:0x8b8478,trees:16,tree:'leaf',t1:0x3f5a30,t2:0x757e3f},woods:3},
  hills:{hill:[46,.0078],hills:95,styles:['hill112','stonne','bastogne'],grounds:[col(0x3f5f3c,0x7f8e46,0x7a4c30,0xa8785c,0x6f705a,0xb0af94,{uStr:.35,uPatch:.66,uSl:[.3,.58]}),col(0x7d7448,0xa39465,0x6e5138,0x9d7a55,0x6b5642,0xa88c6c,{uStr:.5,uPatch:.55,uSl:[.26,.5]})],flora:{bh:.8,grass:7200,g1:0x56783a,g2:0x989f50,gs:1.05,rocks:120,rockC:0x9c9884,rs:1.1,trees:52,tree:'leaf',t1:0x2c5226,t2:0x5c7a3c},woods:6},
  dry:{hill:[15,.011],fields:1,hills:40,styles:['ortona','arracourt'],grounds:[col(0x8a8346,0xc2ac62,0x9c7f54,0xd8c090,0x8c7c60,0xc2ae8c,{uPatch:.52}),col(0x7f7f4a,0xaea062,0x8a6c4a,0xbfa076,0x82786a,0xb4a88e,{uPatch:.58})],flora:{bd:.5,bh:.7,grass:5200,g1:0x8a8448,g2:0xc4b068,gs:.9,bare:.45,rocks:60,rockC:0xc0ac86,trees:30,tree:'leaf',t1:0x4c6234,t2:0x8a9450,ts:.8},woods:4,rows:1},
  desert:{hill:[13,.01],hills:30,styles:['kasserine'],grounds:[col(0x9c8654,0xc4ac74,0xa8865a,0xd6b888,0x8c7858,0xbca780,{uStr:.25,uPatch:.5}),col(0xa88a5e,0xc8ab7c,0x8a6b46,0xb7956e,0x7d6548,0xb89970,{uStr:.3,uPatch:.6,uSl:[.2,.42]})],flora:{bd:.25,bh:.36,b1:1.15,b2:1.1,grass:1500,g1:0x807a4a,g2:0xa89c66,gs:.6,bare:.74,rocks:180,rockC:0xb4a080,rs:.8,trees:12,tree:'dead',bark:0x6e5e48,ts:.45},woods:0},
  palms:{hill:[12,.012],hills:60,styles:['sanmanuel'],grounds:[col(0x46663c,0x8c9c48,0x8a7650,0xd0bc8c,0x7c7460,0xb4aa8c,{uPatch:.64}),col(0x566a34,0x8d8f40,0x54422e,0x8a7050,0x605a50,0x928a7a,{uPatch:.6})],flora:{bh:1.05,grass:9600,g1:0x5c7c34,g2:0x9ca854,gs:1.3,rocks:16,rockC:0x9a927e,trees:54,tree:'palm',t1:0x2e5a24,t2:0x6c8a36,bark:0x7a6a54,ts:1.35},woods:8},
  snow:{hill:[15,.012],hills:45,styles:['troisponts','bastogne','raseiniai'],snow:.85,grounds:[col(0xaeb8c1,0xdfe5ea,0x4a4037,0x83776a,0x4a4b4c,0x83857a,{uSl:[.24,.5],uPatch:.88,uSnow:-50})],flora:{bd:.42,bh:.43,b1:1.3,b2:1.2,grass:1700,g1:0x7d7660,g2:0xaaa384,gs:.7,bare:.5,rocks:40,rockC:0x777a7c,trees:84,tree:'pine',t1:0x244034,t2:0x46604a,ts:1.15},woods:7}};
// Houses of a few countries that build in their own way.
const HOME={jp:null,cn:{make:B.hall,tints:[[.66,.72,.76],[.8,.78,.72],[.58,.63,.66]],two:0},fi:{make:B.cabin,tints:[[.72,.23,.17],[.62,.3,.2],[.8,.62,.42]],two:0},palms:{make:B.hut,tints:[[1,.86,.62],[.88,.76,.56],[.95,.84,.66]],two:0},steppeE:{make:B.yurt}};
// ---------------------------------------------------------------- the sky
// Four times of day, then five kinds of weather on top.
const SKY={
  day:{zen:0x3a73b4,hor:0xdfe0d4,gnd:0x807a58,sun:0xfff0d2,c1:0xa0a8ac,c2:0xffffff,cloud:.26,elev:46,power:4,amb:.82,haze:.0026,grade:{ex:.95,sat:1.05,tint:[1,1,.99]}},
  dawn:{zen:0x46688c,hor:0xe6c6a4,gnd:0x7a7058,sun:0xffd2a0,c1:0x80807f,c2:0xf6dcc0,cloud:.4,elev:16,power:3.9,amb:1.12,haze:.0036,mist:.8,grade:{ex:1.08,sat:1,tint:[1.01,1,1.01]}},
  dusk:{zen:0x51688a,hor:0xe2bc94,gnd:0x7a7258,sun:0xffd2a0,c1:0x7f7f7c,c2:0xf4dcbc,cloud:.5,elev:15,power:3.9,amb:1.15,haze:.0037,mist:.4,grade:{ex:1.12,sat:1.04,tint:[1.02,1,.99]}},
  night:{zen:0x0a1426,hor:0x1c2c44,gnd:0x10161e,sun:0xa9c4ee,c1:0x1a2638,c2:0x50627c,cloud:.34,elev:52,power:2.4,amb:1.6,haze:.0034,fog:0x1a2942,star:1,disc:.4,mist:.3,grade:{ex:1.52,sat:.84,tint:[.94,1,1.1]}}};
const mixC=(a,b,k)=>[16,8,0].reduce((s,n)=>s|Math.round(lerp(a>>n&255,b>>n&255,k))<<n,0);
function heaven(time,wx,land,r){const s={...SKY[time]},g={...s.grade,tint:[...s.grade.tint]},N=time==='night',snow=land==='snow',dry=land==='desert',low=time==='dawn'||time==='dusk',o={};delete s.grade;
  s.az=low?(time==='dawn'?170:230)+r()*20|0:120+r()*110|0;
  if(dry&&!N){s.gnd=0xa08a5c;s.hor=mixC(s.hor,0xe8d8b4,.6);s.power+=.3;g.sat*=.88;}
  if(snow&&!N){s.gnd=0xa4a8aa;s.amb+=.12;s.power-=.5;s.elev=Math.min(s.elev,24);}
  const grey=k=>{s.zen=mixC(s.zen,N?0x10161e:0x66747f,k);s.hor=mixC(s.hor,N?0x222c38:0xc0c4c2,k);s.c1=mixC(s.c1,N?0x161c26:0x70767a,k);s.c2=mixC(s.c2,N?0x3c4654:0xd4d4d0,k);s.sun=mixC(s.sun,N?0xa9c4ee:0xf4e8d4,k);};
  if(wx==='cloud'){grey(.5);s.cloud=.7;s.power*=.76;s.amb+=.1;s.haze*=1.18;s.disc=.5;g.sat*=.97;}
  if(wx==='wet'){grey(.8);s.cloud=.85;s.power*=.66;s.amb+=.16;s.haze*=1.45;s.disc=.28;if(N)s.star=0;g.sat*=.95;g.ex*=1.03;o.weather=snow?{kind:2,color:0xffffff,count:700}:{kind:1,color:N?0x9fb0c0:0xc0c4c6,count:420};if(!snow)o.wet=.45;}
  if(wx==='fog'){grey(.6);s.cloud=.6;s.power*=.72;s.amb+=.12;s.mist=1.2;s.disc=.4;g.sat*=.94;o.murk={from:N?.011:.0155,hold:60,T:90};}
  if(wx==='storm'){grey(1);s.cloud=.92;s.power*=.58;s.amb+=.2;s.haze*=1.7;s.disc=0;s.star=0;g.sat*=.9;g.ex*=1.05;o.weather=snow?{kind:2,color:0xffffff,count:1200}:dry?{kind:4,color:0xd8b88c,count:900}:{kind:1,color:N?0x9fb0c0:0xb4bcc2,count:900};if(!snow&&!dry)o.wet=.6;if(dry){s.hor=mixC(s.hor,0xcaa877,.6);s.zen=mixC(s.zen,0xa08a68,.5);s.haze*=1.3;}o.wind=[-3.4,3.4];}
  if(N){s.zen=mixC(s.zen,0x0a1426,.4);if(wx==='storm'&&!snow&&!dry){o.flare=[3.5,8];o.bolts=1;}else o.flare=[9,15];}
  s.power=+s.power.toFixed(2);s.haze=+s.haze.toFixed(4);return{sky:s,grade:g,...o};}
// ---------------------------------------------------------------- codes
// Eight characters without the ones that look alike. 26 bits of picks and 14 bits of seed, shuffled so that codes look different.
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',BITS=[['land',3],['town',3],['water',2],['wx',3],['time',2],['pair',5],['goal',4],['size',2],['planes',1],['mines',1]];
const mash=(n,k)=>{let h=Math.imul(n^k*0x9E3779B1,0x85EBCA6B);h=Math.imul(h^h>>>13,0xC2B2AE35);return(h^h>>>16)>>>0;};
const swirl=(a,b,dir)=>{for(let i=0;i<4;i++){const k=dir>0?i:3-i;if(k%2)b=(b^mash(a,k+7)&0xFFFFF)>>>0;else a=(a^mash(b,k+7)&0xFFFFF)>>>0;}return[a,b];};
function encode(p,seed){let v=0;for(const[k,n]of BITS)v=v*2**n+p[k];v=v*16384+seed;const[a,b]=swirl(Math.floor(v/1048576),v%1048576,1),s=n=>[15,10,5,0].map(q=>ABC[n>>q&31]).join('');return s(a)+s(b);}
export const pretty=c=>c.slice(0,4)+'-'+c.slice(4);
export const clean=t=>{const s=String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/0/g,'O').replace(/1/g,'I');return s.length===8&&[...s].every(c=>ABC.includes(c))?s:null;};
// What a code stands for, or null when no map has it.
export function decode(code){const c=clean(code);if(!c)return null;const n=[c.slice(0,4),c.slice(4)].map(t=>[...t].reduce((v,q)=>v*32+ABC.indexOf(q),0)),[a,b]=swirl(n[0],n[1],-1);let v=a*1048576+b;const seed=v%16384;v=Math.floor(v/16384);const p={};for(const[k,w]of[...BITS].reverse()){p[k]=v%2**w;v=Math.floor(v/2**w);}
  if(p.town>=G.town.length||p.water>=G.water.length||p.wx>=G.wx.length||p.pair>=PAIRS.length||p.goal>=G.goal.length||p.size>=G.size.length)return null;
  const q={land:G.land[p.land],town:G.town[p.town],water:G.water[p.water],wx:G.wx[p.wx],time:G.time[p.time],pair:PAIRS[p.pair],goal:G.goal[p.goal],size:G.size[p.size],planes:!!p.planes,mines:!!p.mines,seed,code:c};
  return fits(q)?q:null;}
// A few goals need something: the bridge needs its river, the Maus needs the last year of the war, and the line you hold has to be dry.
const MAUS=p=>p.eras.some(e=>MIX[e[4]].boss),fits=q=>!(q.goal==='bridge'&&q.water!=='river')&&!(q.goal==='boss'&&!MAUS(q.pair))&&!(q.goal==='block'&&q.water==='river');
// Why a set of switches cannot make a map, in words, or nothing when it can.
export function trouble(s){const no=GROUPS.find(g=>!g.any&&!s[g.id].length);if(no)return`Turn on at least one under ${no.name}.`;const P=PAIRS.filter(p=>s.us.includes(p.us)&&s.foe.includes(p.foe));if(!P.length)return'Those sides never met. Turn on another enemy or another side to fight for.';
  const g=s.goal.filter(k=>!(k==='bridge'&&!s.water.includes('river'))&&!(k==='boss'&&!P.some(MAUS))&&!(k==='block'&&s.water.every(w=>w==='river')));
  if(g.length)return'';return s.goal.includes('bridge')&&!s.water.includes('river')?'Blow the bridge needs a river. Turn on River and bridge.':s.goal.includes('boss')&&!P.some(MAUS)?'The Maus needs Germany as the enemy, and the United States or the Soviet Union on your side.':'Hold the line needs a map without a river. Turn on Dry land or Lake.';}
// Pick one of everything that is lit. A landscape that suits the two sides is preferred when one is lit.
export function roll(s,rnd=Math.random){if(trouble(s))return null;const one=L=>L[Math.floor(rnd()*L.length)];
  for(let n=0;n<400;n++){const goal=one(s.goal),water=goal==='bridge'?'river':one(s.water),us=one(s.us),P=PAIRS.filter(p=>p.us===us&&s.foe.includes(p.foe));if(!P.length)continue;const foe=one([...new Set(P.map(p=>p.foe))]),Q=P.filter(p=>p.foe===foe),F=Q.filter(p=>p.lands.some(l=>s.land.includes(l))),pair=one(F.length?F:Q),ok=pair.lands.filter(l=>s.land.includes(l));if(!ok.length&&n<250)continue;const land=one(ok.length?ok:s.land);
    const q={goal,water,pair,land};if(!s.water.includes(water)||!fits(q))continue;
    return encode({land:G.land.indexOf(land),town:G.town.indexOf(one(s.town)),water:G.water.indexOf(water),wx:G.wx.indexOf(one(s.wx)),time:G.time.indexOf(one(s.time)),pair:PAIRS.indexOf(pair),goal:G.goal.indexOf(goal),size:G.size.indexOf(one(s.size)),planes:s.extra.includes('planes')&&rnd()<.75?1:0,mines:s.extra.includes('mines')&&rnd()<.75?1:0},Math.floor(rnd()*16384));}
  return null;}
// ---------------------------------------------------------------- laying out the land
const curve=(P,n=6)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[i-1]||P[i],b=P[i],c=P[i+1],d=P[i+2]||c;for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([f(0),f(1)]);}}o.push(P.at(-1));return o;};
// Points every two metres or so along a road, with the way it runs.
const walk=(P,d=2)=>{const o=[];for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,e]=P[i],l=hyp(c-a,e-b)||1,n=Math.max(1,Math.round(l/d));for(let k=0;k<n;k++)o.push([a+(c-a)*k/n,b+(e-b)*k/n,(c-a)/l,(e-b)/l]);}const q=o.at(-1);o.push([...P.at(-1),q[2],q[3]]);return o;};
const gapTo=(q,x,z)=>hyp(Math.max(q.x-x,0,x-q.x-q.w),Math.max(q.z-z,0,z-q.z-q.d));
const CELL=2,X0=-212,Z0=-164,NX=264,NZ=165;
// One try at a battlefield. Returns everything that stands on it, and the height of every place.
function plot(q,k){const r=seeded(mash(q.seed+1,k*97+q.code.length)^mash(G.land.indexOf(q.land)*64+G.goal.indexOf(q.goal)*8+G.town.indexOf(q.town),k+3)),T=LAND[q.land],river=q.water==='river',lake=q.water==='lake',goal=q.goal,any=(a,b)=>a+r()*(b-a),one=L=>L[r()*L.length|0],noise=1+(r()*9000|0);
  // ---- the river runs across the field and is crossed at one place
  const bend=[any(.0016,.0042)*(r()<.5?-1:1),any(.0016,.0042)*(r()<.5?-1:1),any(.02,.035),any(0,6)],mid=z=>{const a=Math.abs(z),e=Math.max(0,a-18);return 131+clamp(bend[z<0?0:1]*e*e,-34,34)+Math.sin(z*bend[2]+bend[3])*5*smooth(30,80,a);};
  // ---- the main road, from your edge of the map to theirs
  const sz=any(-26,26),N=[[-214,sz+any(-14,14)],[-166,sz+any(-10,10)],[-124,sz]];let z=sz;const end=goal==='bridge'?104:228,wob=q.land==='desert'||q.land==='steppe'?24:34;for(let x=-84;x<=310;x+=any(38,50)){if(river&&x>62&&x<176){if(N.at(-1)[0]<62)N.push([78,z*.35],[104,0],[131,0],[158,0]);z=0;x=184;}z=clamp(z+any(-wob,wob)-z*.22,-44,44);N.push([x,z]);}N.push([314,clamp(z+any(-10,10),-50,50)]);
  const main=curve(N),W=walk(main),at=x=>{let b=0,d=1e9;for(let i=0;i<W.length;i++){const e=Math.abs(W[i][0]-x);if(e<d){d=e;b=i;}}return b;},on=x=>{const p=W[at(x)];return[+p[0].toFixed(1),+p[1].toFixed(1)];};
  const big=q.town==='town'||q.town==='ruins',roads=[{p:main,w:big?3.6:3,k:.4,main:1}];
  // ---- side roads: each one crosses the main road and runs on off the map, to the towns you see on the horizon
  const xs=[],ends=[],cross=(x,w=2.4)=>{const[mx,mz]=on(x),s=any(-1,1),P=[[mx+s*any(34,64),-172],[mx+s*any(18,44),-112],[mx+s*any(0,26),mz-46],[mx+s*2,mz-12],[mx-s*2,mz+12],[mx-s*any(0,26),mz+46],[mx-s*any(18,44),112],[mx-s*any(34,64),172]];if(river)for(const c of P)c[0]=x<100?Math.min(c[0],mid(c[1])-34):Math.max(c[0],mid(c[1])+34);const p=curve(P);roads.push({p,w,k:.36});xs.push(x);ends.push(P[0],P.at(-1));return p;};
  let col=null;const X1=any(-74,-40);cross(X1);if(goal==='column')col=cross(river?any(46,60):any(84,100),2.8);else cross(river?any(36,54):any(44,84),big?2.8:2.4);if(!river||end>200)cross(river?any(206,222):any(150,196));
  // ---- a lake off to one side
  let pond=null;if(lake){for(let n=0;n<60&&!pond;n++){const c={x:any(-60,190),z:(r()<.5?-1:1)*any(58,78),rx:any(28,42),rz:any(18,26),a:any(-.5,.5),p:any(0,6)};if(roads.every(d=>walk(d.p,4).every(p=>lakeD(c,p[0],p[1])>1.5)))pond=c;}
    // No room beside the roads: bend the picture, not the promise. The lake goes where the side roads are furthest apart.
    if(!pond){let b=null,bs=-1;for(let x=-90;x<200;x+=6)for(const s of[-72,72]){let d=1e9;for(const w of roads)for(const p of walk(w.p,6))d=Math.min(d,hyp(p[0]-x,(p[1]-s)*1.3));if(d>bs){bs=d;b=[x,s];}}pond={x:b[0],z:b[1],rx:Math.max(11,Math.min(34,bs*.72)),rz:Math.max(9,Math.min(22,bs*.5)),a:0,p:1};}}
  const wet=(x,z,m=0)=>river&&Math.abs(x-mid(z))<21+m||!!pond&&lakeD(pond,x,z)<1.06+m/pond.rz;
  // ---- houses
  const box=[],all=()=>roads.map(d=>({w:d.w,pts:walk(d.p,2)})),keep=[[-124,sz,17]];let net=all();
  const clear=(b,g=1.6)=>{if(b.x<-150||b.x+b.w>246||b.z<-100||b.z+b.d>100)return false;const cx=b.x+b.w/2,cz=b.z+b.d/2;if(wet(cx,cz,9)||keep.some(k=>hyp(k[0]-cx,k[1]-cz)<k[2]+b.w*.4))return false;if(box.some(o=>b.x<o.x+o.w+g&&b.x+b.w+g>o.x&&b.z<o.z+o.d+g&&b.z+b.d+g>o.z))return false;const R=hyp(b.w,b.d)/2+5;for(const n of net)for(const p of n.pts)if(Math.abs(p[0]-cx)<R+n.w&&Math.abs(p[1]-cz)<R+n.w&&gapTo(b,p[0],p[1])<n.w+1.1)return false;return true;};
  const put=(f,b,g)=>{if(!clear(b,g))return false;box.push({f,...b});return true;};
  const style=TOWN[q.pair.us==='it'||q.pair.foe==='it'&&q.land!=='desert'?q.land==='desert'?'kasserine':'ortona':one(T.styles)],home=q.pair.us==='cn'?HOME.cn:q.pair.us==='fi'?HOME.fi:q.land==='palms'?HOME.palms:q.land==='steppe'&&q.pair.foe==='jp'||q.land==='steppe'&&q.pair.us==='jp'?HOME.steppeE:null,wrecked=q.town==='ruins'?.72:q.town==='town'?.12:.05;
  const tint=()=>{const c=one(home?.tints||style.t),j=any(.95,1.05);return c.map(v=>+(v*j).toFixed(3));},broken=()=>r()<wrecked?+any(.35,.85).toFixed(2):0;
  const house=(w,tall)=>{const c=tint(),ruin=broken(),st=r()<(home?home.two:style.two)||tall?2:1,wall=one(style.w),v=r()*3|0;if(home===HOME.steppeE)return['yurt',7,7,[v]];if(home===HOME.palms)return['hut',Math.min(w,9),5,[1,0,c]];if(home===HOME.cn)return['hall',w,6,[1,0,c,{ruin}]];if(home===HOME.fi)return['cabin',Math.min(w,9),6,[1,0,c,{ruin}]];if(style.make&&style.w[0]===L.PLASTERWIN)return['palazzo',Math.min(w,10),7,[big?one([2,3]):2,wall,c,{ruin}]];if(tall&&style.hi)return['tower',w,7,[style.hi[0]*3+3+(style.hi[1]>style.hi[0]&&r()<.5?3:0),7,wall===L.LOGWIN?L.BRICKWIN:wall,c,ruin?1.5+ruin*5:0]];return['house',w,6,[st,wall,c,{roof:style.roof,flat:style.flat,ruin}]];};
  // Houses face the road on both sides, closer together towards the middle of the place.
  const line=(P,cx,cz,R,o={})=>{let n=0;for(const s of[-1,1]){let left=any(1,4);for(let i=1;i<P.length;i++){left-=hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(left>0)continue;const[x,z,dx,dz]=P[i],d=hyp(x-cx,z-cz);if(d>R){left=2;continue;}if(r()<(o.miss??.1)+d/R*.3){left=6;continue;}
      const core=d<R*.5,[f,w,dd,a]=house(one([7,9,9,12]),big&&core&&r()<.55),set=(o.w||3)+1.5+(core?any(0,1):any(1,4)),flat=Math.abs(dx)>.72;let X,Z,step;if(flat){X=x-w/2;Z=z+s*(set+dd/2)-dd/2;step=w+any(1.5,core?3:7);}else if(Math.abs(dz)>.72){X=x+s*(set+w/2)-w/2;Z=z-dd/2;step=dd+any(1.5,core?3:7);}else{const u=set+hyp(w,dd)/2;X=x-dz*s*u-w/2;Z=z+dx*s*u-dd/2;step=w+2;}
      const b={x:Math.round(X),z:Math.round(Z),w,d:dd,a};if(put(f,b)){n++;left=step;}else left=2;}}return n;};
  const near=(cx,cz,a,b,w,d,n=40)=>{for(let i=0;i<n;i++){const t=r()*6.28,e=any(a,b),X=Math.round(cx+Math.cos(t)*e-w/2),Z=Math.round(cz+Math.sin(t)*e-d/2);if(clear({x:X,z:Z,w,d},2.5))return{x:X,z:Z,w,d};}return null;};
  const places=[];
  // The thing you guard goes down first, so that the place grows round it.
  const posts=goal==='defend'?[on(river?58:62)]:[];if(goal==='defend'){const[x,z]=posts[0];let b=null;for(const s of[-1,1])for(const e of[9,12,15,19])if(!b){const c={x:Math.round(x-14),z:Math.round(s<0?z-e-6:z+e),w:12,d:6};if(clear(c))b=c;}b??=near(x,z,10,24,12,6);if(b)box.push({f:'relay',...b,a:[]});}
  if(goal==='hold')keep.push([...on(river?64:70),15]);if(goal==='launchers')for(const x of river?[60,100,196]:[70,134,206])keep.push([...on(x),9]);
  const village=(x,R,o={})=>{const[cx,cz]=on(x),n0=box.length;const back=[];
    // A street or two behind the main one, joined to it at both ends
    if(o.back)for(const s of r()<.5?[-1,1]:[1,-1]){const e=any(23,29)*s,i0=at(cx-R*.62),i1=at(cx+R*.62),P=[];for(let i=i0;i<=i1;i+=5)P.push([W[i][0],W[i][1]+e*smooth(0,4,Math.min((i-i0)/5,(i1-i)/5))]);P.push([W[i1][0],W[i1][1]]);if(P.length>4&&P.every(p=>!wet(p[0],p[1],6))&&!box.some(b=>P.some(p=>gapTo(b,p[0],p[1])<4))){const d={p:P,w:2.3,k:.34};roads.push(d);back.push(d);net=all();}if(!o.both)break;}
    // A church, a hall or a shrine close to the crossing, before the houses take the room
    if(home!==HOME.steppeE&&home!==HOME.palms&&home!==HOME.fi&&q.land!=='desert'){const b=near(cx,cz,13,26,15,7);if(b)box.push({f:home===HOME.cn?'hall':'church',...b,a:home===HOME.cn?[1,0,[.8,.5,.42],{}]:[]});}
    line(W,cx,cz,R,{w:roads[0].w});for(const d of roads)if(!d.main)line(walk(d.p,2),cx,cz,d.w<2.35?R*1.1:R*.8,{w:d.w,miss:.08});
    for(let i=0;i<(o.barns||1);i++){const b=near(cx,cz,R*.55,R*1.05,12,8);if(b&&q.land!=='desert'&&home!==HOME.steppeE&&home!==HOME.palms){const c=tint();box.push({f:'barn',...b,a:[[c[0]*.72,c[1]*.68,c[2]*.62],home===HOME.cn?L.THATCH:style.roof]});}}
    places.push({x:cx,z:cz,R,n:box.length-n0});};
  // A farm: a house, a barn and a wall round a yard, at the end of its own lane.
  const farm=(x,s)=>{const d=one(roads.slice(0,4)),P=walk(d.p,2),c=P.filter(p=>Math.abs(p[0]-x)<30&&Math.abs(p[1])<70);if(!c.length)return;const p=one(c),e=any(17,30),X=p[0]-p[3]*s*e,Z=p[1]+p[2]*s*e;if(Math.abs(Z)>88||wet(X,Z,12)||box.some(b=>gapTo(b,X,Z)<13)||net.some(n=>n.pts.some(u=>hyp(u[0]-X,u[1]-Z)<12)))return;
    roads.push({p:[[p[0],p[1]],[lerp(p[0],X,.55)+any(-2,2),lerp(p[1],Z,.55)+any(-2,2)],[X,Z]],w:1.5,k:.34,lane:1});net=all();const n0=box.length;const h=house(one([9,12]));put(h[0],{x:Math.round(X+(r()<.5?3:-3-h[1])),z:Math.round(Z+s*3.4-(s<0?h[2]:0)),w:h[1],d:h[2],a:h[3]});if(q.land!=='desert'&&home!==HOME.steppeE&&home!==HOME.palms){const b=near(X,Z,9,17,12,8,24);if(b){const t=tint();box.push({f:'barn',...b,a:[[t[0]*.72,t[1]*.68,t[2]*.62],home===HOME.cn?L.THATCH:style.roof]});}}else{const u=house(7),b=near(X,Z,8,15,u[1],u[2],24);if(b)box.push({f:u[0],...b,a:u[3]});}
    if(r()<.6){const w=7+(r()*4|0),b={x:Math.round(X-w/2),z:Math.round(Z+s*13),w,d:1};if(clear(b,1))box.push({f:'wall',...b,a:[2,one([L.STONE,L.BRICK,L.WOOD])]});}if(box.length>n0)places.push({x:X,z:Z,R:14,n:box.length-n0});};
  net=all();const C=xs[1]??60,lvl=G.town.indexOf(q.town);
  if(lvl>=2)village(C,lvl===2?42:72,{back:lvl>2,both:lvl>2,barns:lvl===2?2:1});if(lvl===3||lvl===4)village(xs[0],32,{barns:1});if(lvl===2&&r()<.7)village(xs[2]??xs[0],24,{barns:1});
  {let n=lvl===0?0:lvl===1?7:lvl===2?3:2;for(let i=0;i<n*5&&n>0;i++){const b=box.length;farm(any(-100,river&&goal==='bridge'?90:226),r()<.5?-1:1);if(box.length>b)n--;}}
  // Open country keeps a lonely shed or a wall to hide behind.
  if(lvl===0)for(let i=0;i<5;i++){const[x,zz]=on(any(-70,210)),b=near(x,zz,14,34,7,5,10);if(b)box.push(r()<.5&&home!==HOME.steppeE?{f:'wall',x:b.x,z:b.z+2,w:7,d:1,a:[2,one([L.STONE,L.WOOD,L.BRICK])]}:{f:home===HOME.steppeE?'yurt':'hut',...b,w:7,d:home===HOME.steppeE?7:5,a:home===HOME.steppeE?[1]:[1,0,tint()]});}
  // ---- gun positions: off the road, with a clear line to it
  const guns=[],free=(x,z,g=6)=>!wet(x,z,7)&&Math.abs(z)<94&&box.every(b=>gapTo(b,x,z)>g-1)&&net.every(n=>n.pts.every(p=>hyp(p[0]-x,p[1]-z)>n.w+3.4))&&guns.every(o=>hyp(o[0]-x,o[1]-z)>17)&&!keep.some(k=>hyp(k[0]-x,k[1]-z)<k[2]*.6);
  const nest=(x,a,b,n=60)=>{for(let i=0;i<n;i++){const p=W[at(x+any(-9,9))],s=r()<.5?-1:1,e=any(a,b+i*.3),X=p[0]-p[3]*s*e,Z=p[1]+p[2]*s*e;if(free(X,Z)){const o=[Math.round(X),Math.round(Z)];guns.push(o);return o;}}return null;};
  const size=G.size.indexOf(q.size),batt=goal==='launchers'?(river?[66,98,198]:[74,136,208]).map(x=>nest(x,17,30)).filter(Boolean):[],lastX=goal==='bridge'?84:['block','tally','hunt','hold','defend','column'].includes(goal)?176:214,firstX=['defend','block','hold'].includes(goal)?118:36,tur=[];
  for(let i=0,n=(goal==='bridge'?1:3)+size;i<n;i++){let x=lerp(firstX,lastX,n>1?i/(n-1):.5);if(river&&x>100&&x<164)x=x<131?92:172;const o=nest(x,15,26);if(o)tur.push(o);}
  const silos=[];for(let i=0;i<2;i++){const o=nest(river?one([88,186]):any(110,200),12,22);if(o)silos.push(o);}
  // ---- where the big tanks wait
  const dens=[];if(goal==='hunt')for(const x of river?[26,62,88,54]:[76,126,176,206,110])for(let i=0;i<50;i++){const p=W[at(x+any(-10,10))],s=r()<.5?-1:1,e=any(14,46),X=p[0]-p[3]*s*e,Z=p[1]+p[2]*s*e;if(!wet(X,Z,8)&&Math.abs(Z)<88&&box.every(b=>gapTo(b,X,Z)>4)&&dens.every(o=>hyp(o[0]-X,o[1]-Z)>24)){dens.push([Math.round(X),Math.round(Z)]);break;}}
  // ---- height: rolling ground, smoothed along every road so a tank can always drive it
  const[A,S]=T.hill,a2=noise+31,raw=(x,z)=>(fbm(x*S,z*S,3,noise)-.5)*A*2.1+(fbm(x*.045,z*.045,2,a2)-.5)*Math.min(5.5,A*.34);
  // A tank that drives off a bank gets hurt, so the whole field is made gentler until no slope on it is too steep.
  let most=0;for(let z=-104;z<=104;z+=4)for(let x=-144;x<=244;x+=4){const h=raw(x,z);most=Math.max(most,Math.abs(raw(x+4,z)-h)/4,Math.abs(raw(x,z+4)-h)/4);}
  const ease=Math.min(1,(q.land==='hills'?.5:.4)/most),roll=(x,z)=>raw(x,z)*ease,yW=river?-11.5:pond?shore(pond,roll):-7,knoll=goal==='hold'?[...on(river?64:70),30,clamp(A*.55,7,13)]:null;
  const floor=river?-5:lake?yW+1.3:-40,base=(x,z)=>{let h=roll(x,z);if(knoll){const d=hyp(x-knoll[0],z-knoll[1])/knoll[2];if(d<1.6)h=lerp(knoll[3]+Math.max(0,h)*.3,h,smooth(.3,1.6,d));}return Math.max(floor+Math.max(0,h-floor)*.02,h);};
  const cw=new Float32Array(NX*NZ),ch=new Float32Array(NX*NZ);
  for(const d of[...roads].sort((a,b)=>(b.main||0)-(a.main||0))){const P=walk(d.p,2);let H=P.map(p=>{let h=base(p[0],p[1]);if(river&&!d.lane){const e=Math.abs(p[0]-131);if(Math.abs(p[1])<24&&e<46)h=lerp(0,h,smooth(20,46,e));}return h;});
    // A side road meets the main one at the same height.
    if(!d.main)H=H.map((h,i)=>{const[x,z]=P[i],c=Math.round((x-X0)/CELL),e=Math.round((z-Z0)/CELL),o=e*NX+c;return cw[o]>.5?lerp(h,ch[o],cw[o]):h;});
    for(let n=0;n<(d.main?14:10);n++)H=H.map((h,i)=>(H[Math.max(0,i-1)]+h*2+H[Math.min(H.length-1,i+1)])/4);const R=d.w+(d.lane?4:10);
    P.forEach((p,i)=>{const i0=Math.max(0,Math.ceil((p[0]-R-X0)/CELL)),i1=Math.min(NX-1,Math.floor((p[0]+R-X0)/CELL)),j0=Math.max(0,Math.ceil((p[1]-R-Z0)/CELL)),j1=Math.min(NZ-1,Math.floor((p[1]+R-Z0)/CELL));for(let j=j0;j<=j1;j++)for(let c=i0;c<=i1;c++){const e=hyp(X0+c*CELL-p[0],Z0+j*CELL-p[1]),w=smooth(R,d.w+1.5,e),o=j*NX+c;if(w>cw[o]){cw[o]=w;ch[o]=H[i];}}});}
  const grid=(A,x,z)=>{const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,o=j*NX+i;return lerp(lerp(A[o],A[o+1],f),lerp(A[o+NX],A[o+NX+1],f),g);};
  const inG=(x,z)=>x>X0&&x<X0+(NX-1)*CELL&&z>Z0&&z<Z0+(NZ-1)*CELL;
  const height=(x,z)=>{let h=base(x,z);if(inG(x,z)){const w=grid(cw,x,z);if(w>.002){const i=clamp(Math.round((x-X0)/CELL),0,NX-1),j=clamp(Math.round((z-Z0)/CELL),0,NZ-1);let s=0,t=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const o=clamp(j+b,0,NZ-1)*NX+clamp(i+a,0,NX-1),e=cw[o]/(1+(X0+(i+a)*CELL-x)**2+(Z0+(j+b)*CELL-z)**2);s+=e;t+=ch[o]*e;}if(s>0)h=lerp(h,t/s,w);}}
    if(river){const c=Math.abs(x-mid(z));h=lerp(Math.max(-4.5,h),-17,smooth(18,9.5,c));}
    if(pond){// The ground slopes down to the water over a long stretch, so the lake lies in the land and not in a hole.
      const d=lakeD(pond,x,z),w=inG(x,z)?grid(cw,x,z):0,dry=Math.max(h,yW+1.1);h=d<1?lerp(yW+.5,yW-4,smooth(1,.5,d)):lerp(yW+.5+(d-1)*1.6,dry,Math.max(smooth(1,2.5,d),w*smooth(1,1.25,d)));}return h;};
  return{r,T,q,roads,net,box,places,tur,batt,silos,dens,guns,mid,pond,wet,height,on,W,at,sz,xs,ends,col,yW,home,style,river,noise,knoll,lvl,any,one};}
function lakeD(c,x,z){const X=x-c.x,Z=z-c.z,s=Math.sin(c.a),k=Math.cos(c.a);const u=(X*k+Z*s)/c.rx,v=(Z*k-X*s)/c.rz,t=Math.atan2(v,u);return hyp(u,v)/(1+.13*Math.sin(t*2+c.p)+.08*Math.sin(t*3-c.p*1.7)+.05*Math.sin(t*5+c.p*.6)-.06);}
// The water stands a little below the ground around it.
function shore(c,f){let s=0,n=0;for(let i=0;i<24;i++){const t=i*PI/12;s+=f(c.x+Math.cos(t)*c.rx*1.3,c.z+Math.sin(t)*c.rz*1.3);n++;}return +clamp(s/n-2.6,-9,3).toFixed(2);}
// ---------------------------------------------------------------- can it be won?
// Flood the field from where you start, over ground a tank can climb, round every building and over the bridge, and see
// whether each place you have to reach is part of it.
export function reach(D,want){const S=3,x0=-150,z0=-102,nx=Math.ceil((246-x0)/S),nz=Math.ceil(204/S),H=new Float32Array(nx*nz),bad=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*S,z=z0+j*S,o=j*nx+i,deck=D.river&&Math.abs(z)<4.5&&Math.abs(x-131)<22;H[o]=deck?0:D.height(x,z);if(!deck&&(D.wet(x,z)||D.box.some(b=>gapTo(b,x,z)<1.4)))bad[o]=1;}
  const id=(x,z)=>clamp(Math.round((z-z0)/S),0,nz-1)*nx+clamp(Math.round((x-x0)/S),0,nx-1),st=[id(-124,D.sz)];seen[st[0]]=1;while(st.length){const o=st.pop(),i=o%nx,j=o/nx|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const c=i+a,d=j+b;if(c<0||d<0||c>=nx||d>=nz)continue;const n=d*nx+c;if(seen[n]||bad[n]||Math.abs(H[n]-H[o])>S*.62)continue;seen[n]=1;st.push(n);}}
  const miss=want.filter(([x,z,R=5])=>{const k=Math.ceil(R/S),c=Math.round((x-x0)/S),d=Math.round((z-z0)/S);for(let b=-k;b<=k;b++)for(let a=-k;a<=k;a++){const i=c+a,j=d+b;if(i>=0&&j>=0&&i<nx&&j<nz&&seen[j*nx+i])return false;}return true;});
  let n=0;for(const v of seen)n+=v;return{ok:!miss.length,miss,share:n/seen.length};}
// ---------------------------------------------------------------- words
const WORDA=['Copper','Silent','Iron','Amber','Winter','Broken','Gray','Scarlet','Long','Hidden','Northern','Quiet','Steel','Golden','Black','Distant','Rolling','Bitter','Lucky','Thunder'],WORDB=['Fox','Harvest','Lantern','Anvil','Falcon','River','Hammer','Crossing','Wolf','Meadow','Arrow','Shepherd','Badger','Candle','Compass','Orchard','Saddle','Heron','Furrow','Bell'];
const LANDN={farm:'farmland',woods:'forest',steppe:'open steppe',hills:'hill country',dry:'dry coast country',desert:'desert',palms:'jungle',snow:'snowbound country'},TOWNN={open:'almost no houses',farms:'scattered farms',village:'a village',town:'a town',ruins:'a ruined town'},WXN={clear:{day:'under a clear sky'},cloud:{},wet:{},fog:{},storm:{}};
const WHO={us:'American',uk:'British',su:'Soviet',ca:'Canadian',au:'Australian',in:'Indian',fr:'French',pl:'Polish',fi:'Finnish',cn:'Chinese',it:'Italian',jp:'Japanese',de:'German'};
const GOALS={
  push:['Fight down the road to the far side','Clear this road from end to end. Every checkpoint you pass opens the next stretch.'],
  through:['Get to the far side before time runs out','You have seven minutes to reach the far end of this road. You do not have to beat everyone.'],
  column:['Wreck 8 trucks on the side road','Their supplies use the side road that crosses here. Wreck eight trucks before time runs out.'],
  tally:['Knock out 10 tanks','Their tanks are coming to this crossroads. Knock out ten of them.'],
  hunt:['Hunt down 3 big tanks','Three of their biggest tanks are hidden on this field. Hunt them down one at a time.'],
  launchers:['Silence every gun battery','Their gun batteries stand beside this road. Silence them all.'],
  block:['Get to the line and stop their tanks','Reach the line before they do, then turn your front to them. Stop them before four get past.'],
  hold:['Take the hill and hold it','Get to the top of this hill. Then hold it until help arrives.'],
  defend:['Reach the radio post and guard it','This radio post keeps the whole front talking. Get to it, then keep it standing.'],
  bridge:['Blow the bridge before they cross','Bring this bridge down before their tanks cross it. Break the piers and the deck falls.'],
  boss:['Break the escort and stop the Maus','Somewhere down this road is a tank of 188 tonnes. Break its escort, then stop it.']};
const AFTER={push:['The road is open, and supplies reach the front by nightfall.','You clear some of the road, but they dig in again behind you.'],through:['You are through, and the units cut off ahead of you are saved.','The way closes before you reach the far side.'],column:['Their supplies burn on the road, and their attack stops for want of fuel.','The trucks get through, and their guns keep firing for another week.'],tally:['The crossroads is full of burning tanks, and the rest turn back.','Their tanks take the crossroads and push on.'],hunt:['Their best tanks are gone, and the crews that follow lose heart.','The big tanks are still out there, and nobody wants to go first.'],launchers:['The guns fall silent, and the infantry can move at last.','The guns go on firing, and nobody can cross the open ground.'],block:['The line holds, and their attack is called off.','Tanks break through the line and spread out behind it.'],hold:['From the hill you can see every move they make.','They keep the hill, and every road below it is watched.'],defend:['The radio never stops, and every unit knows where to go.','The radio falls silent, and the front loses touch with itself.'],bridge:['The bridge is in the river, and their tanks are on the wrong side of it.','Their tanks are across, and the far bank is theirs.'],boss:['The monster is a wreck beside the road, and there will not be another.','The Maus rolls on, and nothing in its way can stop it.']};
const ahead={farm:['The crossroads','The long field','The far farms'],woods:['The clearing','The firebreak','The edge of the trees'],steppe:['The low rise','The open ground','The last rise'],hills:['The first slope','The saddle','The far slope'],dry:['The olive road','The dry stream','The far fields'],desert:['The first ridge','The flat','The last dune'],palms:['The edge of the palms','The clearing','The far grove'],snow:['The snowed-in lane','The white field','The far woods']};
// ---------------------------------------------------------------- putting it together
const COUNT=['no','one','two','three','four'];
function armies(q,r,many){const era=q.goal==='boss'?q.pair.eras.find(e=>MIX[e[4]].boss):q.pair.eras[r()*q.pair.eras.length|0],[y0,m0,y1,m1,key,tanks]=era,X=MIX[key],snow=q.land==='snow';
  // A winter battle falls in a winter month when the years allow it, and a summer landscape stays out of winter.
  const M=[];for(let n=y0*12+m0-1;n<=y1*12+m1-1;n++)M.push(n);const W=M.filter(n=>[11,0,1,2].includes(n%12)),s=q.land==='desert'||q.land==='palms'||q.land==='dry'?M:snow?W.length?W:M:M.filter(n=>![11,0,1].includes(n%12)),n=(s.length?s:M)[r()*(s.length?s:M).length|0];
  const me={...tanks[r()*tanks.length|0]},them={paint:snow?X.paint.map(c=>mixC(c,0xc8cccc,.45)):X.paint,mix:X.mix,names:X.names||DEN,none:[...new Set(['drone',...X.boss&&q.goal==='boss'?[]:['boss'],...q.goal==='launchers'||X.mix.launcher?[]:['launcher'],...X.none,...q.planes?[]:['heli','raid']])]};
  for(const k of['mark','army','loads'])if(k in X)them[k]=X[k];if('dive'in X)them.dive=q.planes?X.dive:null;if(snow&&me.kind!=='vickers')me.paint=[mixC(me.paint[0],0xd4d8d8,.35),...me.paint.slice(1)];if(!snow&&me.kind==='vickers')me.paint=COAT.vickersS;
  return{me,them,X,date:`${1+(r()*28|0)} ${MONTH[n%12]} ${n/12|0}`};}
function waves(q,T,r){const can=t=>!T.none.includes(t),n=G.size.indexOf(q.size),out=[[['buggy',n>1?2:1,104],...n?[['tank',1,126]]:[]]],rounds=q.goal==='boss'?2+n:3+n;let big=0,sky=0;
  for(let i=0;i<rounds;i++){let left=2+n*.75+(i===rounds-1?.6:0);const w=[],add=(t,k)=>{const o=w.find(g=>g[0]===t);o?o[1]+=k:w.push([t,k]);};if(i>0&&!big&&can('heavy')&&r()<.35+n*.15){add('heavy',1);left-=1.7;big=1;}else big=0;if(can('heli')&&sky<1+n&&r()<.45){add('heli',1);left-=1;sky++;}if(can('mortar')&&r()<.25){add('mortar',1);left-=.9;}
    while(left>.45){const t=r()<.55?'tank':can('moto')&&r()<.5?'moto':'buggy';add(t,1);left-=t==='tank'?1:.6;}out.push(w);}
  if(q.goal==='boss')out.push([['boss',1]]);return out;}
// Build the battle a code stands for. It comes back ready for the game, with side tables for the horizon, the props and the radio.
export function make(code){const q=decode(code);if(!q)return null;let D,tries=0,good;
  // A map that cannot be won is thrown away and grown again from the next number. Everyone who types the code gets the same one.
  for(;tries<24;tries++){D=plot(q,tries);good=stage(q,D);if(good.R.ok&&good.R.share>.3&&(q.goal!=='defend'||D.box.some(b=>b.f==='relay'))&&(q.goal!=='launchers'||D.batt.length>1)&&(q.goal!=='hunt'||D.dens.length>2)&&(q.town==='open'||D.box.length>(q.town==='farms'?5:q.town==='village'?12:24)))break;}
  return good.finish(tries);}
function stage(q,D){const{on,river,r}=D,goal=q.goal,N=ahead[q.land],V=D.lvl>1,lead=[[...on(-66),D.lvl===3||D.lvl===4?'The outlying houses':'Form-up point','Drive down the road from here. Scouts may be about.'],[...on(-8),'The second bend','Look over the next rise before you cross it.']];
  const one=(x,n)=>[...on(x),n],road=river?[one(58,V?D.lvl===2?'The village':'The town':N[0]),one(104,'The bridge'),one(160,'The far bank'),one(222,N[2])]:[one(D.xs[1],V?D.lvl===2?'The village':'The town':N[0]),one(138,N[1]),one(218,N[2])];
  const route=goal==='column'?[[...on(D.xs[1]-(river?16:20)),'The side road']]:goal==='tally'?[one(river?54:56,'The crossroads')]:goal==='hunt'?[one(river?40:60,V?'The first houses':N[0])]:goal==='block'?[one(56,'The line')]:goal==='hold'?[one(river?64:70,'The hilltop')]:goal==='defend'?[one(river?58:62,'The radio post')]:goal==='bridge'?[one(44,V?'The village':N[0]),one(78,'The river road'),one(99,'The bridge')]:road;
  const want=[...lead,...route].map(p=>[p[0],p[1],5]);for(const p of[...D.batt,...D.dens])want.push([...p,14]);if(D.col)for(const p of D.col.filter(p=>Math.abs(p[1])<90))want.push([p[0],p[1],4]);if(!river||goal!=='bridge')want.push([...on(river?104:214),6]);const R=reach(D,want);
  return{R,finish:tries=>finish(q,D,{lead,route,R,tries,r,N})};}
function finish(q,D,{lead,route,R,tries,r,N}){const{T,river,on}=D,goal=q.goal,A=armies(q,r),H=heaven(q.time,q.wx,q.land,r),n=G.size.indexOf(q.size),pick=L=>L[r()*L.length|0],any=(a,b)=>a+r()*(b-a),id='made-'+q.code.toLowerCase(),name=`${pick(WORDA)} ${pick(WORDB)}`,F=T.flora,us=WHO[q.pair.us],foe=WHO[q.pair.foe],snow=T.snow;
  // ---- woods: thick away from the roads, never on them
  const woods=[],W2=D.net.flatMap(w=>w.pts.filter((_,i)=>i%4===0).map(p=>[...p,w.w]));const gap=(x,z)=>W2.reduce((m,p)=>Math.min(m,hyp(p[0]-x,p[1]-z)-p[4]),1e9);
  for(let i=0,c=0;i<200&&c<T.woods;i++){const x=any(-140,240),z=any(-112,112),g=gap(x,z);if(g<13||D.wet(x,z,10)||D.box.some(b=>gapTo(b,x,z)<8)||D.guns.some(o=>hyp(o[0]-x,o[1]-z)<14)||hyp(x+124,z-D.sz)<30)continue;const k=Math.min(g*.85,30),rx=k*any(.8,1.3),rz=k*any(.6,1);woods.push([Math.round(x),Math.round(z),Math.round(rx),Math.round(rz),Math.round(clamp(rx*rz*.055,8,46))]);c++;}
  // An orchard or an olive grove in straight rows beside a farm
  if((T.hedge||T.rows)&&D.places.length)for(let i=0,c=0;i<60&&c<2;i++){const P=pick(D.places),x=P.x+any(-46,46),z=P.z+any(-46,46);if(gap(x,z)<15||Math.abs(z)>90||D.wet(x,z,16)||D.box.some(b=>gapTo(b,x,z)<14)||D.guns.some(o=>hyp(o[0]-x,o[1]-z)<16))continue;woods.push([Math.round(x),Math.round(z),13,10,30,1]);c++;}
  for(let i=0;i<4;i++)woods.push([Math.round(-170+i*130+any(-20,20)),Math.round((i%2?-1:1)*any(126,140)),Math.round(any(40,70)),14,q.land==='desert'?0:Math.round(any(20,50))]);
  // ---- small things: trenches by the guns, wire, hay, carts, wrecks left from an earlier fight
  const P={poles:q.land==='desert'||q.land==='palms'||q.land==='hills'&&r()<.5?0:1,fences:['farm','woods','snow','steppe'].includes(q.land)?14+(r()*10|0):q.land==='dry'?8:0,wood:['farm','woods','snow','steppe','hills'].includes(q.land)?1:0,pits:[],trench:[],wire:[],hogs:[],hay:[],carts:[],barrels:[],signs:[],hulks:[],cans:[]};
  for(const[x,z]of[...D.tur,...D.batt]){P.pits.push([x-3,z+7],[x+2,z-7]);if(r()<.6)P.trench.push([[x-5,z-10],[x-3,z],[x-5,z+10]].slice(0,2+(r()*2|0)));if(r()<.5)P.wire.push([[x-13,z-9],[x-11,z+6]]);}
  for(const c of D.places){if(r()<.9)P.carts.push([c.x+any(-9,9),c.z+any(-9,9),+any(0,3).toFixed(1)]);P.barrels.push([c.x+any(-14,14),c.z+any(-12,12)]);if(P.wood)for(let i=0;i<3;i++)P.hay.push([c.x+any(-22,22),c.z+any(-22,22)]);}
  for(const x of D.xs){const[a,b]=on(x);P.signs.push([a-6,b-6]);if(D.lvl>2)P.hogs.push([a+14,b-7],[a+15,b+7]);}for(let i=0;i<4;i++){const[a,b]=on(any(-20,210));if(D.wet(a,b,8))continue;const L=[A.me.wing||A.me.kind,...A.them.mix.tank,...A.them.mix.truck||['blitz']];P.hulks.push([pick(L),Math.round(a),Math.round(b+(r()<.5?-1:1)*any(7,13)),+any(0,6).toFixed(1)]);}{const[a,b]=on(-108);P.cans.push([a,b+9],[a+4,b-9]);}
  // ---- the horizon: a town where each side road leaves the map, and one at the end of the main road
  const near={arras:'brick',villers:'stone',arracourt:'stone',raseiniai:'log',zossen:'brick',remagen:'plaster',troisponts:'stone',prokhorovka:'log',hill112:'stone',stonne:'stone',bastogne:'stone',ortona:'italy',kasserine:'desert',sanmanuel:'hut'},key=Object.keys(TOWN).find(k=>TOWN[k]===D.style),look=D.home===D.style?'log':q.pair.us==='cn'?'cathay':q.pair.us==='fi'?'falu':q.land==='palms'?'hut':D.lvl===4?'ruin':near[key]||'stone',crowd=D.lvl>2?1.5:D.lvl>0?1:.6,far=[];
  for(const[x,z]of D.ends)if(r()<.75)far.push([Math.round(x+any(-16,16)),Math.round(z+Math.sign(z)*any(24,60)),Math.round(any(38,54)),Math.round(any(20,40)*crowd),look==='ruin'?'stone':look,D.lvl>2?2:1]);{const e=D.W.at(-1);far.push([344,Math.round(e[1]),54,Math.round(44*crowd),look,D.lvl>2?2:1]);}
  const marks=[],smoke=[];for(const t of far){if(look==='desert'){if(r()<.5)marks.push(['mosque',t[0]+10,t[1],+any(.9,1.4).toFixed(2),0]);}else if(look!=='hut'&&look!=='cathay'){marks.push(['church',t[0]+any(-10,10)|0,t[1]+4,+any(1,1.4).toFixed(2),+any(0,3).toFixed(1)]);if(r()<.25)marks.push([pick(['mill','tank','silo','castle']),t[0]+any(24,40)|0,t[1]-10,1.2,.3]);}if(r()<.5)smoke.push([t[0]+any(-20,20)|0,t[1]]);}
  const ground={...pick(T.grounds)};if(H.wet&&!snow)ground.uWet=H.wet;
  // ---- the goal and its numbers
  const [tag,text]=GOALS[goal],[win,lose]=AFTER[goal],last=route.at(-1),o={};
  if(goal==='through')Object.assign(o,{through:'Reach the far side',time:420,late:'Time is up, and the way through is closed.'});
  if(goal==='column')Object.assign(o,{time:400,late:'The trucks are through. Their front has its fuel.',column:{need:8,gap:[7,12],cars:A.them.loads?[...A.them.loads,A.them.mix.buggy.at(-1),...A.them.loads]:['blitz','blitz-ammo',A.them.mix.buggy.at(-1),'blitz-troops','blitz'],path:D.col.filter((p,i)=>Math.abs(p[1])<108&&(i%3===0)).map(p=>[Math.round(p[0]),Math.round(p[1])])}});
  if(goal==='tally')Object.assign(o,{tally:{need:8+n*2,say:`${foe} tanks knocked out`,gap:[12,18],type:'tank',n:1,from:river?['ahead']:['ahead','ahead','left','right']},playerMax:river?106:216});
  if(goal==='hunt')Object.assign(o,{prey:3,huntKind:A.X.big[0],huntName:A.X.big[1],dens:D.dens,...river?{playerMax:106}:{}});
  if(goal==='launchers')Object.assign(o,{launchers:D.batt,launchSay:'Gun batteries',take:'Drive on to the far side'});
  if(goal==='block')Object.assign(o,{let:4,run:['tank'],runZ:Math.round(last[1]),playerMax:180,block:'Hold the line',late:'Four of them are past you, and the line is broken.',take:'Get to the line'});
  if(goal==='hold')Object.assign(o,{time:110,pace:26,near:46,spot:'hill',relief:'Another tank has reached the hill.',rush:[[['buggy',1],['tank',1]],[['tank',1]],[['tank',1+(n>0?1:0)]],[['buggy',2]],[['tank',1+(n>1?1:0)]]],rushSay:['Engines at the foot of the hill.','More of them, climbing the slope.','Here they come again.'],take:'Get to the top of the hill',taken:'The hill is yours. Hold it for 1:50.',...river?{playerMax:106}:{}});
  if(goal==='defend')Object.assign(o,{time:120,guard:{name:'radio post',lost:'The radio post fell.',low:.45,hp:400},take:'Reach the radio post',taken:'You are at the radio post. Hold it for 2:00.',...river?{playerMax:106}:{}});
  if(goal==='bridge')Object.assign(o,{playerMax:106,take:'Get down to the river'});
  const when={dawn:'at dawn',day:'in daylight',dusk:'at dusk',night:'at night'}[q.time],air={clear:'',cloud:', under gray clouds',wet:snow?', in falling snow':', in the rain',fog:', in fog that lifts as you fight',storm:snow?', in a blizzard':q.land==='desert'?', in a sandstorm':', in a storm'}[q.wx],water={none:'',river:', with a river and one bridge',lake:', beside a lake'}[q.water];
  const S={events:[['guns','Their guns have found you. Keep moving!',{foe:1}],['guns','Your own artillery is firing ahead of you.'],['join','Another tank of your battalion has caught up.'],['men','Infantry are coming up behind you.'],...D.lvl?[['burst','There is a tank behind that wall!']]:[],...q.planes?[['air','A plane is hit. Look out below!']]:[],...q.mines?[['mines','Mines! Stop and look before you drive on.'],['mines','More mines ahead. Go round the dark patches.']]:[],...q.wx==='fog'?[]:[['veil',q.land==='desert'?'Dust is blowing across the field.':'Smoke is drifting over the field.',{haze:.011,tint:[1.02,.98,.93]}]]],
    units:AID[q.pair.aid],wing:q.pair.wing,vista:{hills:T.hills,near:[D.lvl>2?44:D.lvl?26:8,look==='ruin'?'stone':look],towns:far,marks,smoke},props:P,
    plan:{goal:text,stops:route.map((c,i)=>goal==='bridge'?['Keep to cover on the way down.','A clear shot at the first pier.','Close enough to finish it. Do not drive onto the deck.'][i]:i===route.length-1?{push:'The end of the road. Take it and clear what is left.',through:'Reach this place and you are through.',column:'From here you can see the side road both ways. Trucks come from either end.',tally:'Make your stand here. They come from several sides.',hunt:'Start looking here. They wait for you to come close.',launchers:'The last stretch, behind their guns.',block:'Turn your front to the far side and hold.',hold:'The top of the hill. They will climb toward you.',defend:'Stay close to the post. They will aim for it, not for you.',boss:'This is where it comes out to meet you.'}[goal]:c[2]==='The bridge'?'There is no cover on the bridge, so cross it at speed.':c[2]==='The far bank'?'Expect guns on both sides of the road.':'Use the ground and the buildings for cover.'),
      watch:q.time==='night'?'You see far only when a light goes up. Muzzle flashes give them away.':q.wx==='fog'?'The fog hides you both, and it is lifting.':q.mines?'They have laid mines. Dark patches of earth give them away.':A.them.none.includes('heavy')?'Guns beside the road cover the long stretches. Go round and take them from the side.':'Their heavy tanks are weak in the side. Keep moving and get round them.'}};
  const m={made:q.code,id,name,place:`Made-up ${LANDN[q.land]}`,date:A.date,tag,seed:1000+q.seed,zone:[-104,104],start:[-124,D.sz],lead,route,par:{through:280,column:280,bridge:220,hold:270,defend:999,block:280}[goal]||320,
    brief:`${us} tanks against ${/^[AI]/.test(foe)?'an':'a'} ${foe} force ${when}${air}. The ground is ${LANDN[q.land]} with ${TOWNN[q.town]}${water}. ${tag}.`,
    hist:{real:`Nothing. The game made this battlefield up from your switches, and its name too. ${us} and ${foe} forces did fight each other in the year on the map, and the vehicles are real ones from those years. Map code ${pretty(q.code)}.`,best:win,win,lose},
    ...goal==='push'?{}:{goal},...o,
    me:A.me,them:A.them,army:q.pair.army,jeep:q.pair.jeep,scout:q.pair.scout,sky:H.sky,grade:H.grade,ground,...snow?{snow}:{},...q.wx==='wet'&&!snow?{mud:.5}:q.wx==='storm'&&!snow&&q.land!=='desert'?{mud:.7}:q.land==='desert'?{mud:1}:{},
    flora:{...F,woods},...H.weather?{weather:H.weather}:{},wind:H.wind||[-1.6,1.6],war:D.lvl===4?.8:+any(.15,.45).toFixed(2),...T.fields?{fields:1}:{},...H.murk?{murk:H.murk}:{},...H.flare?{flare:H.flare}:{},...H.bolts?{bolts:1}:{},bedrock:river?-28:lakeBed(D)?-20:-14,hills:T.hills,
    height:D.height,...river?{span:1,mid:D.mid,clear:(x,z)=>Math.abs(x-D.mid(z))<21,water:{y:-11.5,color:q.time==='night'?0x141f2c:snow?0x28404a:0x36504c}}:D.pond?{clear:(x,z)=>lakeD(D.pond,x,z)<1.05,water:{y:D.yW,color:q.time==='night'?0x141f2c:q.land==='palms'||q.land==='dry'?0x2a6070:0x304c50}}:{},
    build(t,add){const put=placer(t,add,.8,4);if(river){t.pad(104,115,-6,6,0,8);t.pad(147,160,-6,6,0,12);}
      const paved=(D.lvl>2)&&D.style.w[0]!==L.LOGWIN&&!D.style.flat&&!D.home;for(const d of D.roads){if(!river){t.road(d.p,d.w,d.k,paved&&!d.lane?1:0);continue;}let run=[];const end=()=>{if(run.length>1)t.road(run,d.w,d.k,paved&&!d.lane?1:0);run=[];};for(const p of d.p){if(Math.abs(p[0]-D.mid(p[1]))<17)end();else run.push(p);}end();}
      if(river){t.road([[92,0],[113,0]],3,.45);t.road([[149,0],[170,0]],3,.45);add(goal==='bridge'?B.bridge(113,0,36,15):B.span(113,0,36,16,{up:r2(q.seed,1)<.5?8:11,arch:3,tint:r2(q.seed,2)<.5?[.5,.6,.56]:[.62,.58,.52],hp:60}));}
      for(const b of D.box){if(b.f==='barn')put(B.barn,b.x,b.z,12,8,...b.a);else if(b.f==='church')put(B.church,b.x,b.z,15,7);else if(b.f==='relay')put(B.relay,b.x,b.z,12,6);else if(b.f==='wall')put(B.wall,b.x,b.z,b.w,1,b.w,...b.a);else if(b.f==='yurt')put(B.yurt,b.x,b.z,7,7,...b.a);else if(b.f==='tower')put(B.tower,b.x,b.z,b.w,7,b.w,...b.a);else put(B[b.f],b.x,b.z,b.w,b.d,b.w,b.d,...b.a);}},
    silos:D.silos,turrets:D.tur,waves:waves(q,A.them,r)};
  for(const k of['army','jeep','scout'])if(!m[k])delete m[k];
  Object.defineProperties(m,{side:{value:S},facts:{value:{q,tries,share:R.share,boxes:D.box.length,D}}});return m;}
const r2=(s,k)=>mash(s,k)/4294967296,lakeBed=D=>!!D.pond;
