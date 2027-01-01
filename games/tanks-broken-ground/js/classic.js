// Classic mode: the shells each tank really carried, and how armor stands up to them.
// `rated` is the published armor figure at about 500 m. `p` is the same shell put on one common scale for the game,
// because the sources quote different plate angles. Speeds follow the real muzzle velocities (v = metres a second / 600).
import {clamp,rand,save} from './core.js';
import {WEAPONS} from './weapons.js';
const WILD=[...WEAPONS],INF=Infinity;
const apc=(o)=>({type:'apc',short:'APC',ammo:INF,reload:2,R:1.7,depth:.4,dmg:80,g:.9,pierce:3,...o}),sol=o=>({type:'sol',short:'AP',ammo:18,reload:1.8,R:1.3,depth:.3,dmg:62,g:.9,pierce:5,...o}),core=o=>({type:'core',short:'HVAP',ammo:8,reload:2.1,R:1.1,depth:.2,dmg:64,g:.55,pierce:6,...o}),
  hx=o=>({type:'hx',short:'HE',ammo:INF,reload:2.1,R:4.6,depth:2.5,dmg:58,g:1,...o}),wp=o=>({type:'wp',short:'WP',ammo:6,reload:2.4,R:4,depth:.5,dmg:24,g:1,...o}),smk=o=>({type:'smk',short:'SMOKE',ammo:6,reload:2.2,R:2,depth:.1,dmg:5,g:1,...o}),can=o=>({type:'can',short:'CANISTER',ammo:8,reload:1.9,R:.8,depth:0,dmg:12,v:.95,g:1.2,...o});
export const GUNS={
  sherman:{gun:'75 mm gun M3',shells:[
    apc({id:'us-apc',name:'M61 armor-piercing',v:1.03,p:88,rated:66,text:'Capped shot that bursts inside. The everyday tank killer.'}),
    hx({id:'us-he',name:'M48 high explosive',v:.99,text:'For guns, trucks and houses. Weak against thick armor.'}),
    sol({id:'us-ap',name:'M72 solid shot',v:1.03,p:101,rated:76,text:'Plain steel. Bites deeper up close, no burst inside.'}),
    wp({id:'us-wp',name:'M64 white phosphorus',v:.99,text:'Burning white smoke. Blinds crews and lights fires.'}),
    smk({id:'us-smk',name:'M89 smoke',v:.85,text:'A thick screen. Tanks cannot shoot at what they cannot see.'}),
    can({id:'us-can',name:'T30 canister',text:'A giant shotgun. Shreds soft targets close in.'})]},
  churchill:{gun:'75 mm QF gun',shells:[
    apc({id:'uk-apc',name:'M61 armor-piercing',v:1.03,p:88,rated:68,text:'Capped shot that bursts inside. Aim for the side of a Tiger.'}),
    hx({id:'uk-he',name:'M48 high explosive',v:1.03,dmg:62,text:'What the Churchill did best: guns, houses and trenches.'}),
    sol({id:'uk-ap',name:'M72 solid shot',v:1.03,p:101,rated:76,text:'Plain steel. Bites deeper up close, no burst inside.'}),
    smk({id:'uk-smk',name:'Smoke shell',v:.85,ammo:9,text:'Hide the climb. Tanks cannot shoot at what they cannot see.'})]},
  t34:{gun:'76 mm gun F-34',shells:[
    apc({id:'su-apc',name:'BR-350A armor-piercing',v:1.09,p:90,rated:69,text:'Blunt shot with a charge inside. The everyday tank killer.'}),
    hx({id:'su-he',name:'OF-350 high explosive',v:1.13,text:'For guns, trucks and houses. Throws wide splinters.'}),
    core({id:'su-core',name:'BR-350P tungsten core',short:'APCR',v:1.6,p:120,rated:92,ammo:6,text:'New at Kursk and very scarce. Fast, but fades with distance.'}),
    can({id:'su-can',name:'Sh-354T shrapnel',short:'SHRAPNEL',text:'Bursts into a cone of steel balls. For soft targets close in.'}),
    smk({id:'su-smk',name:'D-350A smoke',v:1.1,text:'A thick screen. Tanks cannot shoot at what they cannot see.'})]},
  't34-85':{gun:'85 mm gun ZIS-S-53',shells:[
    apc({id:'su-apc',name:'BR-365A armor-piercing',v:1.32,p:128,rated:124,dmg:104,reload:2.4,text:'Capped shot that bursts inside. Good at any range.'}),
    hx({id:'su-he',name:'O-365K high explosive',v:1.31,R:5,dmg:66,reload:2.4,text:'For guns, trucks and houses. Throws wide splinters.'}),
    sol({id:'su-ap',name:'BR-365K sharp-nosed',short:'APHE',v:1.32,p:138,rated:126,dmg:92,reload:2.4,text:'Pointed shot. Bites deeper up close, fades sooner.'}),
    core({id:'su-core',name:'BR-365P tungsten core',short:'APCR',v:1.75,p:165,rated:154,dmg:82,reload:2.4,text:'Thin, fast core for the thickest plate at short range.'})]},
  pershing:{gun:'90 mm gun M3',shells:[
    apc({id:'us-apc',name:'M82 armor-piercing',v:1.35,p:150,rated:150,dmg:116,reload:2.7,text:'Capped shot that bursts inside. Stops a Panther.'}),
    hx({id:'us-he',name:'M71 high explosive',v:1.37,R:5.4,dmg:72,reload:2.7,text:'A heavy shell for guns, trucks and city blocks.'}),
    sol({id:'us-ap',name:'T33 solid shot',v:1.42,p:190,rated:193,dmg:98,reload:2.7,text:'Hardened steel that beats sloped plate.'}),
    core({id:'us-core',name:'T30E16 tungsten core',v:1.7,p:270,rated:278,dmg:88,reload:2.7,text:'Goes through any plate on the field. Very scarce.'}),
    wp({id:'us-wp',name:'M313 white phosphorus',v:1.36,text:'Burning white smoke. Blinds crews and lights fires.'})]}};
Object.assign(GUNS,{
  matilda:{gun:'2-pounder gun',shells:[
    sol({id:'uk-ap',name:'2-pounder solid shot',ammo:INF,reload:1.25,v:1.3,p:64,rated:52,dmg:56,R:1,text:'The only shell you have. No burst, so hit what you aim at.'}),
    smk({id:'uk-smk',name:'Smoke launcher',v:.7,ammo:8,text:'Two tubes on the turret. Gunners cannot shoot at what they cannot see.'})]},
  firefly:{gun:'17-pounder gun',shells:[
    sol({id:'uk-ap',name:'Mk VIII capped shot',short:'APCBC',ammo:INF,reload:2.5,v:1.47,p:152,rated:163,dmg:112,pierce:4,text:'The one shell here that goes through the front of a Tiger.'}),
    hx({id:'uk-he',name:'17-pounder high explosive',v:1.45,dmg:50,R:4.2,reload:2.5,text:'A small charge. Good enough for guns and trucks.'}),
    smk({id:'uk-smk',name:'Smoke launcher',v:.7,ammo:6,text:'Break their aim, then move to another corner.'})]},
  hellcat:{gun:'76 mm gun M1A1',shells:[
    apc({id:'us-apc',name:'M62 armor-piercing',v:1.32,p:118,rated:93,dmg:92,reload:1.9,text:'Capped shot that bursts inside. Aim for the side of a Panther.'}),
    hx({id:'us-he',name:'M42 high explosive',v:1.33,R:4,dmg:50,reload:1.9,text:'For guns, trucks and houses.'}),
    core({id:'us-core',name:'T4 tungsten core',v:1.7,p:172,rated:157,dmg:84,reload:1.9,ammo:6,text:'Brand new and very scarce. Goes through most things up close.'}),
    smk({id:'us-smk',name:'M88 smoke',v:.85,text:'Hide and move. You have speed and no armor.'})]}});
// The same guns with the shells of an earlier year, or in another tank.
GUNS.jumbo=GUNS.sherman;
GUNS['t34-42']={gun:GUNS.t34.gun,shells:GUNS.t34.shells.filter(s=>s.type!=='core')};
GUNS.kv1={gun:'76 mm gun F-32',shells:GUNS['t34-42'].shells.map(s=>({...s,v:s.v*.93,...(s.p?{p:86}:{})}))};
const smoke=(o={})=>smk({id:'uk-smk',name:'Smoke',v:.7,text:'A thick screen. Gunners cannot shoot at what they cannot see.',...o}),shot=o=>sol({id:'us-ap',ammo:INF,...o}),burst=o=>hx({id:'uk-he',text:'For guns, trucks and houses.',...o});
Object.assign(GUNS,{
  type89:{gun:'57 mm gun Type 90',shells:[burst({name:'57 mm high explosive',v:.63,R:4,dmg:50,reload:1.9,text:'What this gun was made for: guns, trucks and men in trenches.'}),shot({name:'57 mm armor-piercing',v:.58,p:42,rated:20,dmg:62,reload:1.9,text:'Slow and short-ranged. Get close and hit the side.'}),smoke()]},
  '7tp':{gun:'37 mm Bofors gun wz. 37',shells:[shot({name:'37 mm armor-piercing',v:1.35,p:66,rated:48,dmg:58,reload:1.35,R:1,text:'One of the best tank guns of 1939. It goes through any German tank here.'}),burst({name:'37 mm high explosive',v:1.3,R:2.8,dmg:32,reload:1.35,text:'A small shell. Good enough for guns and trucks.'}),smoke()]},
  t26:{gun:'45 mm gun 20-K',shells:[shot({name:'45 mm armor-piercing',v:1.26,p:64,rated:43,dmg:62,reload:1.6,R:1.1,text:'Goes through every Japanese tank in China at any range you will meet them.'}),burst({name:'45 mm high explosive',v:.56,R:3.4,dmg:40,reload:1.6,text:'For guns, trucks and houses. Aim a little high.'}),can({id:'us-can',name:'45 mm canister',text:'A giant shotgun for soft targets close in.'}),smoke()]},
  vickers:{gun:'37 mm Bofors gun 37 Psv.K/36',shells:[shot({name:'37 mm armor-piercing',v:1.35,p:66,rated:48,dmg:58,reload:1.4,R:1,text:'Goes through a T-26 from the front. For a T-28, aim at the side.'}),burst({name:'37 mm high explosive',v:1.3,R:2.8,dmg:32,reload:1.4,text:'A small shell. Good enough for guns and trucks.'}),smoke()]},
  b1bis:{gun:'47 mm SA 35, and a 75 in the hull',shells:[shot({name:'47 mm armor-piercing',v:1.1,p:78,rated:55,dmg:70,reload:1.7,R:1.1,text:'From the turret. Goes through any German tank of 1940.'}),burst({name:'75 mm hull gun',hull:1,v:.78,R:5,dmg:78,reload:2.6,text:'The big gun low in the hull. It only points forward, so turn the whole tank.'}),burst({id:'us-he',name:'47 mm high explosive',v:.98,R:3,dmg:36,reload:1.7,text:'From the turret, for guns and trucks at the side.'}),smoke()]},
  m13:{gun:'47 mm gun 47/32',shells:[shot({name:'47 mm armor-piercing',v:1.05,p:62,rated:43,dmg:66,reload:1.6,R:1.1,text:'Good against a Crusader at normal range.'}),burst({name:'47 mm high explosive',v:.42,R:3.4,dmg:42,reload:1.6,text:'For guns and trucks. It flies slowly, so aim high.'}),sol({id:'us-core',name:'47 mm shaped charge',short:'HEAT',ammo:8,v:.65,p:84,rated:75,dmg:60,reload:1.7,text:'Issued later than 1941 in most units. Goes deeper, flies slower.'}),smoke()]},
  stuart:{gun:'37 mm gun M5',shells:[shot({name:'37 mm armor-piercing',v:1.47,p:66,rated:46,dmg:56,reload:1.25,R:1,text:'Goes through a log bunker’s slit, and through any Japanese tank.'}),burst({name:'37 mm high explosive',v:1.32,R:2.9,dmg:38,reload:1.25,text:'A small shell. Fire several into the same slit.'}),can({id:'us-can',name:'37 mm canister',text:'122 steel balls. Cuts through brush and the men behind it.'}),smoke()]},
  lee:{gun:'75 mm M2 in the hull, 37 mm on top',shells:[burst({name:'75 mm high explosive',hull:1,v:.99,R:5,dmg:66,reload:2.1,text:'The big gun in the right side of the hull. It swings only a little, so turn the tank.'}),shot({name:'37 mm armor-piercing',v:1.47,p:66,rated:46,dmg:56,reload:1.25,R:1,text:'From the turret on top, in any direction.'}),can({id:'us-can',name:'37 mm canister',text:'From the turret. Clears the ground close to you.'}),sol({id:'uk-ap',name:'75 mm solid shot',hull:1,v:.98,p:98,rated:60,dmg:78,reload:2.1,text:'For brick walls and gates. Points forward only.'}),smoke()]}});
// Fill the shell rack for this tank. Returns the name of the gun, or '' for the fooling-around rack.
export function arm(kind){const g=GUNS[kind]||GUNS.sherman,l=save.wild?WILD:g.shells;WEAPONS.splice(0,WEAPONS.length,...l);return save.wild?'':g.gun;}
// Plate in millimetres, slope included: front, side, rear.
const PLATE={truck:[2,2,2],buggy:[14,9,9],mortar:[14,9,9],heli:[4,4,4],drone:[10,10,10],turret:[12,6,6],launcher:[10,8,8],boss:[175,142,118]};
const plates=(g,u)=>u.plate||PLATE[u.type]||PLATE.buggy;
// Which face a shot coming along (dx,dz) meets: 0 front, 1 side, 2 rear.
export function face(g,u,dx,dz){let a=g.flat?(Math.sign(-dx)===u.face?0:Math.PI):Math.atan2(-dz,-dx)-u.h;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));return a<.87?0:a>2.3?2:1;}
const reach=(w,d)=>w.p*(1+(50-Math.min(d,110))/50*(w.type==='core'?.26:w.type==='sol'?.14:.08));
// How a shot stands against a target: above 1 it goes through. Also used to colour the sight.
export function odds(g,u,w){if(!w.p||u.pier)return null;const p=g.player,dx=u.x-p.x,dz=u.z-p.z;return reach(w,Math.hypot(dx,dz))/plates(g,u)[face(g,u,dx,dz)];}
const soft=(g,u)=>{const s=plates(g,u)[1];if(g.flat)return s<20?1.2:.9;return s<20?1.15:s<40?.62:s<100?.42:.5;};
const SIDE=['front','side','rear'];
export const HIT={
  // Armor-piercing: through the plate or off it.
  shot(g,x,y,z,o,w,u){const F=g.fx,c=g.cur||{vx:1,vy:0,vz:0},l=Math.hypot(c.vx,c.vy,c.vz)||1,mul=1+.12*save.up.charge,gy=g.ter.at(x,z);
    if(!u){const wat=g.map.water;if(wat&&y<=wat.y+.4&&gy<wat.y-1){F.splash(x,wat.y,z,1.6);return;}
      F.spark(x,y,z,9,13,.9);F.light(x,y,z,120);for(let i=0;i<9;i++)F.dust(x+rand(-.5,.5),y+.2,z+rand(-.5,.5),1.5);if(y-gy<1.5){g.ter.crater(x,Math.min(y,gy+.3),z,w.R*(w.type==='apc'?1.25:1),w.depth);for(let i=0;i<14;i++){const v=rand(5,15);F.add({x,y:y+.2,z,vx:-c.vx/l*v*.35+rand(-3,3),vy:v,vz:-c.vz/l*v*.35+rand(-3,3),life:rand(.6,1.4),s0:rand(.06,.2),c:F.soil,a:1,g:16,drag:.2,clod:1});}}
      if(w.type==='apc'){F.explosion(x,y,z,1.5);g.sfx.boom(x,1.5,z);}else g.sfx.thud(x,z);g.world.blast(x,y,z,w.R,w.dmg*.9,1);return;}
    const d=g.player?Math.hypot(u.x-o.x,u.z-o.z):50,f=face(g,u,c.vx,c.vz),mm=plates(g,u)[f],k=reach(w,d)*rand(.94,1.06)/mm;
    if(k>=1){if(f>0&&o===g.player&&g.bonus?.side)g.tally(1);const thin=mm<20&&w.type!=='apc',m=(f===2?1.6:f===1?1.28:1)*(thin?.75:1);g.say(u,u.ht+3.4,thin?'Straight through':f===2?'Rear hit':f===1?'Side hit':'Penetrated','#ffd79a',1.05);
      for(let i=0;i<26;i++){const a=rand(6.28),v=rand(5,17);F.add({x,y,z,vx:-c.vx/l*v+Math.cos(a)*v*.7,vy:rand(1,10),vz:-c.vz/l*v+Math.sin(a)*v*.7,life:rand(.4,1.1),s0:rand(.05,.11),s1:.02,c:[6,2.6,.6],a:1,str:.45,g:15,drag:.4});}F.add({x,y,z,vx:0,vy:0,vz:0,life:.1,s0:1.7,s1:.5,c:[6,4.4,2.4],a:1,str:.0001,drag:0});F.spark(x,y,z,22,20,1.2);F.light(x,y,z,420);F.shock(x,y,z,1.8);for(let i=0;i<5;i++)F.flame(x+rand(-.3,.3),y+rand(-.2,.5),z+rand(-.3,.3),1.1);for(let i=0;i<4;i++)F.smoke(x,y,z,1.3,2,.07,.5,2);
      if(w.type==='apc')setTimeout(()=>{if(g.state==='play'){F.explosion(u.x,u.y+u.ht*.6,u.z,2.1);g.sfx.boom(u.x,2,u.z);}},90);
      g.hurt(u,w.dmg*mul*m,o,false,x,y,z);g.rock(u,c.vx/l,g.flat?0:c.vz/l,.9);}
    else{g.say(u,u.ht+3.4,k>.8?'Not quite through':'Ricochet','#cfe0ea',1.05);g.sfx.clang(u.x,u.z);g.sfx.rico(u.x,u.z);
      F.spark(x,y,z,16,24,.9);const n=rand(-.5,.5);{const q=rand(28,44);for(let i=0;i<5;i++)F.later.push({t:i*.018,f:()=>F.add({x:x+c.vx/l*i*.5,y:y+i*.45,z:z+c.vz/l*i*.5+n*i*.4,vx:c.vx/l*q*.6,vy:q*.75,vz:c.vz/l*q*.6+n*q,life:.55,s0:.14,s1:.04,c:[7,3,1],a:1,str:.09,drag:.1,g:8})});}for(let i=0;i<6;i++)F.add({x,y,z,vx:-c.vx*.12+rand(-3,3),vy:rand(14,26),vz:-c.vz*.12+n*16,life:.35,s0:.09,s1:.03,c:[5,3,1],a:1,str:1.6,drag:.2,g:9});
      g.hurt(u,w.dmg*mul*(k>.8?.3:.16),o,false,x,y,z);g.rock(u,c.vx/l,g.flat?0:c.vz/l,.5);if(o===g.player&&!u.told&&k<.8&&f===0){u.told=true;g.ui.toast?.(`${Math.round(mm)} mm on the front. Go for the side or rear.`);}}},
  wp(g,x,y,z,o,w){const F=g.fx;g.sfx.boom(x,2.4,z);g.sfx.noise(5200,1800,1.4,.3,'highpass');F.light(x,y,z,900,0xfff2d8);g.ter.scorch?.(x,z,4,.35);
    for(let i=0;i<30;i++){const a=rand(6.28),e=rand(.35,1.35),v=rand(8,19);F.add({x,y:y+.4,z,vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.sin(a)*Math.cos(e)*v,life:rand(.9,1.7),s0:.22,s1:.08,c:[5,4.6,3.6],a:1,str:.5,g:11,drag:.5,plume:1});}
    for(const u of g.units)if(!u.dead&&Math.hypot(u.x-x,u.z-z)<6.5&&Math.abs(u.y-y)<6)g.hurt(u,w.dmg*(u===o?.2:u.foe?soft(g,u)*1.5:.3),o);
    for(let i=0;i<8;i++){const a=i*2.4,r=1.3*Math.sqrt(i);g.fires.push({x:x+Math.cos(a)*r,z:g.flat?rand(-1.5,1.5):z+Math.sin(a)*r,l:rand(3.5,6),o});}
    g.flora.blast(x,y,z,4,true);screen(g,x,z,6.5,9,[1.02,1,.95]);},
  smk(g,x,y,z,o,w){g.sfx.noise(1400,300,1.6,.35,'lowpass');g.fx.spark(x,y,z,6,8,.6);screen(g,x,z,9,17,[.74,.75,.76]);}};
// A smoke screen: thick cloud that also blocks the enemy's view.
export function screen(g,x,z,R,T,c){const q={x,z,R:R*.3,full:R,T,t:0};g.smokes.push(q);g.field({T,n:0,step(f,dt){q.R=R*clamp(.3+f.t*.45)*clamp((T-f.t)/4);f.n+=dt*(f.t<2.5?30:f.t<T-3.5?11:0);while(f.n>1){f.n--;const a=rand(6.28),r=q.R*.75*Math.sqrt(Math.random()),X=x+Math.cos(a)*r,Z=g.flat?rand(-3,3):z+Math.sin(a)*r;g.fx.add({x:X,y:g.ter.at(X,Z)+rand(.4,1.6),z:Z,vx:rand(-.5,.5),vy:rand(.5,1.5),vz:rand(-.5,.5),life:rand(3.2,5),s0:1.4,s1:rand(3,4.4),c,a:.62,drag:.5,w:.35,keep:1});}},end(){g.smokes=g.smokes.filter(s=>s!==q);}});}
// Does smoke lie between a and b?
export function veiled(g,a,b){for(const s of g.smokes){if(s.R<2)continue;const dx=b.x-a.x,dz=g.flat?0:b.z-a.z,l=dx*dx+dz*dz||1,k=clamp(((s.x-a.x)*dx+(g.flat?0:s.z-a.z)*dz)/l),ex=a.x+dx*k-s.x,ez=g.flat?0:a.z+dz*k-s.z;if(ex*ex+ez*ez<s.R*s.R*.8)return true;}return false;}
export const softness=soft;
const PEL={R:.7,depth:.1,dmg:11,v:1,g:1.2,small:1,pel:1,type:'pel',text:'pellet',id:'pel'};
export function canister(g,p,w,x,y,z,ax,ay,az,v){for(let i=0;i<18;i++){const s=.085,u=rand(-s,s),e=rand(-s*.55,s*.55),h=Math.hypot(ax,az)||1,q=v*rand(.8,1.05);g.shoot(p,PEL,x+ax*rand(1),y,(ax-az/h*u)*q,(ay+e)*q,z,g.flat?0:(az+ax/h*u)*q);}g.sfx.thud(x,z,.4);}
HIT.pel=(g,x,y,z,o,w,u)=>{g.fx.spark(x,y,z,3,8,.8);if(u){g.hurt(u,w.dmg*(1+.12*save.up.charge)*(plates(g,u)[1]<20?1.2:.12),o,false,x,y,z);}else{g.fx.dust(x,y+.1,z,.8);if(Math.random()<.5)g.world.blast(x,y,z,1,18,.6);g.flora.blast(x,y,z,1.2,false);}};
HIT.apc=HIT.sol=HIT.core=HIT.shot;
