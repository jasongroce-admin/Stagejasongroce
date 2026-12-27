// Shells and enemy stats. Change numbers here to rebalance.
export const G=16,VMAX=47;
export const WEAPONS=[
  {id:'he',name:'High explosive',short:'HE',ammo:Infinity,reload:1.7,R:4.3,depth:2.5,dmg:46,text:'Dependable. Digs a real crater.',v:1,g:1},
  {id:'ap',name:'Sabre',short:'AP',ammo:12,reload:1.4,R:1.6,depth:.5,dmg:82,text:'Flat and fast. Punches through walls.',v:1.75,g:.55,pierce:6},
  {id:'cl',name:'Hailstorm',short:'CLUSTER',ammo:7,reload:2.4,R:2.6,depth:1,dmg:20,text:'Splits at the top of its arc.',v:1,g:1},
  {id:'mo',name:'Burrower',short:'BURROW',ammo:5,reload:3,R:7.6,depth:4.8,dmg:95,text:'Digs in, then heaves the ground up.',v:.95,g:1},
  {id:'fi',name:'Emberfall',short:'FIRE',ammo:6,reload:2.4,R:2.6,depth:.6,dmg:16,text:'Pools of fire that keep burning.',v:1,g:1},
  {id:'wa',name:'Wasp',short:'SEEKER',ammo:6,reload:2.6,R:3,depth:1.2,dmg:58,text:'Hunts the nearest target on the way down.',v:.95,g:1},
  // Exotic: back from version 2
  {id:'ic',name:'Freeze Bomb',short:'FREEZE',ammo:3,reload:2.4,R:7,depth:0,dmg:14,text:'Flash-freezes a crowd. Frozen armor takes double.',v:1,g:1},
  {id:'em',name:'EMP Bomb',short:'EMP',ammo:3,reload:2.4,R:20,depth:0,dmg:12,text:'Kills engines and drops aircraft.',v:1,g:1},
  {id:'ac',name:'Acid Splash',short:'ACID',ammo:3,reload:2.4,R:6,depth:0,dmg:0,text:'Eats armor, walls and the ground itself.',v:1,g:1},
  {id:'li',name:'Lightning Shot',short:'BOLT',ammo:3,reload:2.4,R:3,depth:0,dmg:68,text:'Leaps from enemy to enemy.',v:1.1,g:1},
  {id:'ra',name:'Rail Lance',short:'RAIL',ammo:4,reload:2.8,R:2,depth:0,dmg:120,text:'Dead straight, through everything.',v:1,g:0,ray:1},
  {id:'qu',name:'Quantum Obliterator',short:'VOID',ammo:2,reload:3.4,R:9,depth:0,dmg:150,text:'Opens a black hole. Then it bursts.',v:.95,g:1},
  // Outrageous: new
  {id:'me',name:'Skyfall',short:'METEOR',ammo:2,reload:3,R:11,depth:0,dmg:165,text:'Marks a spot for a meteor.',v:1,g:1},
  {id:'bb',name:'Jackrabbit',short:'BOUNCE',ammo:3,reload:2.6,R:3,depth:0,dmg:30,text:'Bounces five times, bigger each time.',v:.9,g:1},
  {id:'fl',name:'Moonshot',short:'FLOAT',ammo:2,reload:3,R:12,depth:0,dmg:0,text:'Turns gravity off, then back on.',v:1,g:1},
  {id:'vo',name:'Volcano Seed',short:'ERUPT',ammo:2,reload:3.2,R:9,depth:0,dmg:26,text:'Grows a volcano. It erupts.',v:1,g:1},
  {id:'tw',name:'Twister',short:'TWISTER',ammo:2,reload:3.2,R:6,depth:0,dmg:20,text:'A tornado that keeps walking forward.',v:1,g:1},
  {id:'nu',name:'The Big One',short:'BIG ONE',ammo:1,reload:4,R:13.5,depth:0,dmg:260,text:'Stand very far back.',v:1.05,g:1}];
export const FOES={
  buggy:{hp:38,speed:12,pay:12,range:15,name:'Half-track'},
  moto:{hp:15,speed:17,pay:14,range:14,name:'Sidecar motorcycle'},
  tank:{hp:92,speed:5.5,pay:28,range:56,name:'Panzer IV'},
  heavy:{hp:210,speed:3.6,pay:60,range:50,name:'Tiger'},
  truck:{hp:42,speed:8.6,pay:16,range:0,name:'Supply truck'},
  mortar:{hp:58,speed:7,pay:30,range:82,name:'Mortar half-track'},
  heli:{hp:80,speed:13,pay:45,range:34,name:'Stuka'},
  drone:{hp:13,speed:9,pay:12,range:0,name:'Goliath mine'},
  turret:{hp:75,speed:0,pay:30,range:95,name:'88 mm gun'},
  launcher:{hp:140,speed:0,pay:55,range:200,name:'Rocket battery'},
  boss:{hp:900,speed:1.7,pay:400,range:46,name:'Maus'}};
export const LEVELS=[{name:'Recruit',dmg:.5,hp:.8,aim:1.6,pay:.8},{name:'Veteran',dmg:.72,hp:1,aim:1,pay:1},{name:'Elite',dmg:1.1,hp:1.25,aim:.6,pay:1.4}];
