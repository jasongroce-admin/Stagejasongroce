// Start-up, input, HUD and menus.
import * as THREE from 'three';
import {clamp,save,store,UPGRADES,upgradeCost} from './core.js';
import {Sky,Water,Weather,Post} from './sky.js';
import {Terrain,Flora} from './terrain.js';
import {World} from './structures.js';
import {FX} from './fx.js';
import {Sfx} from './audio.js';
import {sightView} from './bomber.js';
import {Command,rankOf} from './brief.js';
import {overlay3,planView} from './overlay.js';
import {MAPS} from './maps.js';
import {WEAPONS,LEVELS} from './weapons.js';
import {drawFrame,setup} from './cockpit.js';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const canvas=$('view'),hud=$('over'),h2=hud.getContext('2d');
const low=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<600;
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});}catch(e){$('load').textContent='This browser could not start 3D graphics. Try another browser or turn on hardware acceleration.';throw e;}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.info.autoReset=true;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,1,1500),post=new Post(renderer,low);
const sky=new Sky(renderer,scene),water=new Water(scene),weather=new Weather(scene),ter=new Terrain(scene),fx=new FX(scene,ter,low),sfx=new Sfx(),flora=new Flora(scene,ter),world=new World(scene,ter,fx,low);
let W=1,H=1,D=1,scale=low?.8:1;
function size(){W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2);const k=Math.min(D,1.75)*scale;renderer.setPixelRatio(1);renderer.setSize(Math.max(2,W*k|0),Math.max(2,H*k|0),false);post.size(Math.max(2,W*k|0),Math.max(2,H*k|0));hud.width=W*D;hud.height=H*D;cam.aspect=W/H;cam.updateProjectionMatrix();layout();}
function layout(){document.body.dataset.v='chase';document.body.dataset.view=save.view;const h=$('bottom').offsetHeight,on=document.body.dataset.ck==='1';game.lift=(h||.2*H)/H;game.fit(W/H,on?(Math.min(W,H)<500?18:60)/W:0);const sm=Math.min(W,H)<500;if(on&&h)drawFrame($('frame'),W,H,D,W<H?156:sm?22:142);}
addEventListener('resize',size);
// ---- HUD ----
const SHELL={ic:'<path d="M15 3h2v26h-2zM4 9l1-2 23 16-1 2zM27 7l1 2L5 25l-1-2z"/><path d="M11 4l5 5 5-5v3l-5 5-5-5zM11 28l5-5 5 5v-3l-5-5-5 5z"/>',em:'<path d="M16 9a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/><path d="M5 5l4 1-3 3zM27 5l-4 1 3 3zM5 27l4-1-3-3zM27 27l-4-1 3-3zM15 1h2v5h-2zM15 26h2v5h-2zM1 15h5v2H1zM26 15h5v2h-5z"/>',ac:'<path d="M13 3c4 6 8 9 8 14a8 8 0 0 1-16 0c0-5 4-8 8-14z"/><circle cx="25" cy="11" r="3"/><circle cx="26" cy="22" r="4"/>',li:'<path d="M19 1L6 18h8l-3 13 15-18h-9z"/>',ra:'<path d="M1 15h30v2H1z"/><path d="M4 9h12v3H4zM4 20h12v3H4zM20 11l11 5-11 5z"/>',qu:'<circle cx="16" cy="16" r="6"/><path d="M16 3a13 13 0 0 1 13 13h-3A10 10 0 0 0 16 6zM16 29A13 13 0 0 1 3 16h3a10 10 0 0 0 10 10z"/>',me:'<circle cx="21" cy="21" r="8"/><path d="M2 2l14 11-4 4zM12 2l9 9-4 1zM2 12l9 9 1-4z"/>',bb:'<circle cx="26" cy="8" r="5"/><path d="M2 28c1-9 5-9 6 0h2c1-14 7-14 8 0h2c0-7 2-13 4-14l-1-2c-3 1-5 6-5 10-2-8-8-8-10-1-2-5-7-4-8 7z"/>',fl:'<path d="M16 1l8 10h-5v7h-6v-7H8z"/><path d="M4 22h24v3H4zM8 28h16v3H8z"/>',vo:'<path d="M11 14h10l9 16H2z"/><path d="M15 1h2v10h-2zM8 4l5 7-2 1zM24 4l-5 7 2 1z"/>',tw:'<path d="M3 3h26v4H3zM6 9h20v4H6zM10 15h13v4H10zM12 21h8v4h-8zM15 27h4v4h-4z"/>',nu:'<path d="M16 2c7 0 12 4 12 8s-4 6-8 6l1 9 5 5H6l5-5 1-9c-4 0-8-2-8-6s5-8 12-8z"/>',he:'<path d="M6 12h13c5 0 9 2 11 4-2 2-6 4-11 4H6z"/><path d="M2 11h3v10H2z"/>',ap:'<path d="M3 14h16l12 2-12 2H3z"/><path d="M2 11h4v10H2z"/>',cl:'<circle cx="9" cy="10" r="4"/><circle cx="19" cy="9" r="4"/><circle cx="14" cy="18" r="4"/><circle cx="25" cy="17" r="4"/><circle cx="7" cy="24" r="3"/>',mo:'<path d="M2 11h12v10H2z"/><path d="M15 10l16 6-16 6z"/>',fi:'<path d="M16 3c1 6 8 8 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 4 2-3 0-7 2-12z"/>',wa:'<path d="M7 13h15c4 0 7 1.500 9 3-2 1.500-5 3-9 3H7z"/><path d="M8 13L3 7h6l5 6zM8 19l-5 6h6l5-6z"/>'};
const DRAW={apc:'<path d="M4 11h13c6 0 10 3 12 5-2 2-6 5-12 5H4z"/><path d="M8 11h2v10H8z" fill="#0006"/>',sol:'<path d="M4 12h16l9 4-9 4H4z"/>',core:'<path d="M3 14.500h18l9 1.500-9 1.500H3z"/><path d="M9 9h5l3 5H9zM9 23h5l3-5H9z"/>',hx:'<path d="M6 10h11c6 0 10 3 12 6-2 3-6 6-11 6H6z"/><path d="M2 9h3v14H2z"/>',wp:'<circle cx="16" cy="17" r="5"/><path d="M15 2h2v7h-2zM4 7l2-1 5 6-1 1zM28 7l-2-1-5 6 1 1zM2 19h7v2H2zM23 19h7v2h-7zM8 28l4-6 1 1-3 6zM24 28l-4-6-1 1 3 6z"/>',smk:'<circle cx="10" cy="19" r="6"/><circle cx="18" cy="14" r="7"/><circle cx="24" cy="20" r="5.500"/><path d="M8 20h18v5H8z"/>',can:'<path d="M2 11h8v10H2z"/><circle cx="15" cy="16" r="2"/><circle cx="20" cy="11" r="2"/><circle cx="20" cy="21" r="2"/><circle cx="26" cy="7" r="2"/><circle cx="26" cy="16" r="2"/><circle cx="26" cy="25" r="2"/>'};
const icon=w=>`<svg viewBox="0 0 32 32" aria-hidden="true">${DRAW[w.type]||SHELL[w.id]}</svg>`;
let toastT=0,page=0,popT=0;const last6=[0,6,12];const WILDPAGES=['Standard','Exotic','Outrageous'];let PAGES=WILDPAGES;
const ui={
  rack(keep){if(!keep)page=game.w/6|0;document.querySelectorAll('#rack [data-i]').forEach((b,i)=>{b.hidden=(i/6|0)!==page;const a=game.ammo[i];b.classList.toggle('on',i===game.w);b.disabled=a<=0;b.querySelector('b').textContent=a===Infinity?'∞':a;});for(const b of $('banks').children)if(b.dataset.k){const k=+b.dataset.k;b.setAttribute('aria-pressed',k===page);b.disabled=!game.ammo.slice(k*6,k*6+6).some(a=>a>0);}last6[game.w/6|0]=game.w;$('wname').textContent=WEAPONS[game.w].name;$('wtext').textContent=WEAPONS[game.w].text;},
  bombsaway(){$('bhow').hidden=$('bback').hidden=$('drop').hidden=true;},
  // Into and out of the bomber's seat
  bombsight(v){picker(false);hold=false;for(const k in keys)keys[k]=0;document.body.dataset.bs=v?'1':'0';$('bomb').hidden=!v;$('bhow').hidden=$('bback').hidden=$('drop').hidden=false;$('toast').classList.remove('on');$('strike').classList.remove('pulse');document.activeElement?.blur?.();if(v)capture();post.out.uniforms.sat.value=game.map.grade.sat*(v?.55:1);},
  hint(k){if(k==='raid'){ui.toast(coarse?'Air raid ready. Tap Air raid to fly it.':'Air raid ready. Press V to fly it.');$('strike').classList.add('pulse');setTimeout(()=>$('strike').classList.remove('pulse'),7000);}if(k==='mg'){ui.toast(coarse?'Goliath mines! Hold the MG button to stop them.':'Goliath mines! Hold G to stop them with the machine gun.');$('mgb').classList.add('pulse');setTimeout(()=>$('mgb').classList.remove('pulse'),6000);}},
  toast(t){$('toast').textContent=t;$('toast').classList.add('on');toastT=Math.max(2.6,t.length*.06);},
  // A quick card over the rack whenever the shell changes
  pop(i){const w=WEAPONS[i],a=game.ammo[i],e=$('pop');e.innerHTML=`${icon(w)}<b>${esc(w.name)}</b><span>${a===Infinity?'Unlimited':a+' left'}</span>`;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(popT);popT=setTimeout(()=>e.classList.remove('on'),1100);if(!$('picker').hidden)grid();},
  // The flight over the field before a battle
  briefing(T){const s=T.S[T.i],last=T.i===T.S.length-1;document.body.dataset.s='brief';$('plan').hidden=false;$('ph').textContent=s.h;$('pt').textContent=s.t;$('pdots').innerHTML=T.S.map((_,i)=>`<i class="${i===T.i?'on':i<T.i?'was':''}"></i>`).join('');$('pnext').hidden=last;$('pback').disabled=!T.i;},
  deployed(){$('plan').hidden=true;document.body.dataset.s='play';layout();ui.toast(game.map.tag);mouse.in=false;capture();},
  results(r){picker(false);{const a=rankOf(r.xp0),b=rankOf(save.xp);$('rank').innerHTML=`<b>${b.name}</b><span>${b.next?`${Math.round((1-b.k)*100)}% to ${b.next}`:'Highest rank'}</span><i><u style="transform:scaleX(${a.r===b.r?a.k:0})"></u></i>${a.r!==b.r?'<em>Promoted</em>':''}${r.bonus?`<em>Bonus: ${esc(r.bonus)}</em>`:''}`;setTimeout(()=>{const u=$('rank').querySelector('u');if(u)u.style.transform=`scaleX(${b.k})`;},60);}document.body.dataset.s='end';const mm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
    const h=game.map.hist;$('rt').textContent=r.endless?`Held for ${r.wave} wave${r.wave===1?'':'s'}`:r.win?r.st===3?'You changed the future':'You changed the battle':'History holds its course';$('rw').textContent=r.endless?game.map.name+', '+game.map.date:r.win?`${game.map.name}, ${game.map.date}. Battle won.`:r.why;$('future').hidden=!!r.endless;$('hreal').textContent=h.real;$('hyou').textContent=r.win?r.st===3?h.best:h.win:h.lose;$('hmore').hidden=!r.win||r.st===3;$('rs').innerHTML=r.endless?'':[1,2,3].map(i=>`<i class="${i<=r.st?'on':''}"></i>`).join('');$('rs').setAttribute('aria-label',r.st+' of 3 medals');
    $('rl').innerHTML=[['Time',mm(r.t)],['Vehicles destroyed',r.kills],['Shots on target',Math.round(r.acc*100)+'%'],['Buildings brought down',r.collapses],['Salvage earned',r.score]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    const i=MAPS.indexOf(game.map);$('next').hidden=!(r.win&&!r.endless&&i<MAPS.length-1);show('result');}
};
const game=new Command({scene,ter,world,fx,sfx,sky,water,weather,flora,ui,low});
const dials=setup(game,{elev:$('elev'),charge:$('chg'),fire:$('firebtn')});
const NAMES=['First','Third','High','Top'];
// Switch between first person, third person, high third person and top down.
function view(v){game.setView(v);document.body.dataset.ck=v===0?'1':'0';layout();}
function show(id){for(const s of document.querySelectorAll('.sheet'))s.hidden=s.id!==id;}
// Lay out the rack for this battle: the tank's own shells, or the three wild banks.
ui.arms=()=>{page=0;last6.splice(0,3,0,6,12);const c=!save.wild;PAGES=c?[game.gunName]:WILDPAGES;document.body.dataset.arms=c?'classic':'wild';$('gunname').textContent=game.gunName||'';$('rack').style.setProperty('--n',Math.min(6,WEAPONS.length));$('rack').innerHTML=WEAPONS.map((w,i)=>`<button type="button" id="w-${w.id}" data-i="${i}" title="${w.name}: ${w.text}" aria-label="${w.name}">${icon(w)}<span>${w.short}</span><b></b><u></u></button>`).join('');};
// Open a shell bank and load the shell last used from it, or the first one that still has rounds.
const bank=k=>{let i=last6[k];if(!(game.ammo[i]>0))i=[0,1,2,3,4,5].map(j=>k*6+j).find(j=>game.ammo[j]>0);if(i===undefined)return false;if(i===game.w){page=k;ui.rack(true);}else game.pick(i);return true;};
const flip=()=>{if(!save.wild)return game.cycle(1);for(let d=1;d<3;d++)if(bank((page+d)%3))return;};
$('banks').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled||game.state!=='play')return;sfx.start();b.dataset.k?bank(+b.dataset.k):game.cycle(b.id==='gnext'?1:-1);});
$('banks').addEventListener('keydown',e=>{const b=e.target.closest('button');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();b.dataset.k?bank(+b.dataset.k):game.cycle(b.id==='gnext'?1:-1);}});
// The shell picker: every shell on one card, grouped by kind. Time slows while it is open.
function grid(){$('pkgrid').innerHTML=PAGES.map((n,k)=>`<h3>${n}</h3><div>${WEAPONS.slice(k*6,k*6+6).map((w,j)=>{const i=k*6+j,a=game.ammo[i];return`<button type="button" data-p="${i}" class="${i===game.w?'on':''}" ${a>0?'':'disabled'}>${icon(w)}<b>${esc(w.name)}</b><span>${esc(w.text)}${w.rated?` Rated ${w.rated} mm at 500 m.`:''}</span><em>${a===Infinity?'∞':a}</em></button>`;}).join('')}</div>`).join('');}
function picker(v){const was=game.picking;if(v&&game.state!=='play')return;game.picking=v;$('picker').hidden=!v;document.body.classList.toggle('picking',v);if(v){hold=false;mouse.free=true;document.exitPointerLock?.();}else if(was)capture();if(v){grid();sfx.click();$('pkgrid').querySelector('.on')?.focus({preventScroll:true});}}
$('pkgrid').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!b.disabled){game.pick(+b.dataset.p);picker(false);}});
$('pkx').onclick=()=>picker(false);$('picker').addEventListener('pointerdown',e=>{if(e.target.id==='picker')picker(false);});
$('winfo').addEventListener('click',()=>picker(true));$('allsh').addEventListener('click',e=>{e.stopPropagation();picker(!game.picking);});
// Swipe sideways across the rack to step through shells on a touch screen.
{let sx=null;$('rack').addEventListener('pointerdown',e=>{sx=e.clientX;});$('rack').addEventListener('pointerup',e=>{if(sx!==null&&Math.abs(e.clientX-sx)>48)game.cycle(e.clientX<sx?1:-1);sx=null;});}
$('rack').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-i]');if(b&&!b.disabled)game.pick(+b.dataset.i);});
// ---- menu ----
let sel=0,endless=false,busy=false;
function cards(){$('cards').innerHTML=MAPS.map((m,i)=>`<button type="button" id="m-${m.id}" class="card" data-i="${i}" aria-pressed="${i===sel}"><strong>${esc(m.name)}</strong><span>${esc(endless?'Best: '+(save.best[m.id]?'wave '+save.best[m.id]:'not played'):m.date)}</span><em aria-label="${save.stars[m.id]||0} of 3 medals">${[1,2,3].map(k=>`<i class="${k<=(save.stars[m.id]||0)?'on':''}"></i>`).join('')}</em></button>`).join('');
  const m=MAPS[sel];$('mname').textContent=m.name;$('mdate').textContent=`${m.place}, ${m.date}`;$('mbrief').textContent=endless?'Endless waves on this battlefield, with a Maus every eighth.':m.brief;$('sal').textContent=save.salvage;$('myrank').textContent=rankOf(save.xp).name;
  for(const b of $('mode').children)b.setAttribute('aria-pressed',(b.dataset.v==='1')===endless);for(const b of $('cam').children)b.setAttribute('aria-pressed',+b.dataset.v===save.view);for(const b of $('level').children)b.setAttribute('aria-pressed',+b.dataset.v===save.level);for(const b of $('arms').children)b.setAttribute('aria-pressed',(b.dataset.v==='1')===save.wild);$('snd').textContent=save.sound?'Sound on':'Sound off';}
function preview(i){if(busy||i===sel&&game.map)return;sel=i;cards();busy=true;$('fade').classList.add('on');setTimeout(()=>{setMap(MAPS[i]);game.load(MAPS[i]);game.cam.x=112;$('fade').classList.remove('on');busy=false;},240);}
function setMap(m){const u=post.out.uniforms;u.ex.value=m.grade.ex;u.sat.value=m.grade.sat;u.tint.value.set(...m.grade.tint);}
$('cards').addEventListener('click',e=>{const b=e.target.closest('.card');if(b){sfx.start();sfx.click();preview(+b.dataset.i);b.isConnected&&b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});$('m-'+MAPS[+b.dataset.i].id)?.focus({preventScroll:true});}});
$('mode').addEventListener('click',e=>{if(e.target.dataset.v){endless=e.target.dataset.v==='1';cards();}});
$('cam').addEventListener('click',e=>{if(e.target.dataset.v){view(+e.target.dataset.v);store();cards();}});
$('arms').addEventListener('click',e=>{if(e.target.dataset.v){save.wild=e.target.dataset.v==='1';store();cards();}});
$('level').addEventListener('click',e=>{if(e.target.dataset.v){save.level=+e.target.dataset.v;store();cards();}});
function play(i=sel,fly=false){if(busy)return;if(game.bs)ui.bombsight(false);game.bs=null;sfx.prop(false);sel=i;sfx.start();busy=true;$('fade').classList.add('on');setTimeout(()=>{picker(false);setMap(MAPS[i]);game.begin(MAPS[i],endless);document.body.dataset.s='play';show('');layout();const flying=fly&&game.brief();$('plan').hidden=!flying;ui.rack();$('fade').classList.remove('on');busy=false;$('hint').hidden=save.seen;$('turn').hidden=W>H;$('h3').textContent=coarse?'Left stick: forward, reverse and turn. Swipe the right side to aim. The sight sticks to an enemy when it passes over one. The green arrow leads to the next checkpoint. Red rings show where shells and bombs will land.':'W and S drive, A and D turn. Move the mouse to aim, left click fires. Shift zooms in, right click locks on, hold G for the machine gun. The green arrow leads to the next checkpoint.';if(flying)return;ui.toast(endless?'Survive':MAPS[i].tag);mouse.in=false;capture();},240);}
function menu(){if(game.bs)ui.bombsight(false);game.bs=null;sfx.prop(false);document.body.dataset.s='menu';$('plan').hidden=true;show('menu');game.load(game.map);cards();}
$('go').onclick=()=>play(sel,true);$('pnext').onclick=()=>game.next();$('pback').onclick=()=>game.next(-1);$('pgo').onclick=()=>game.deploy();$('again').onclick=()=>play();$('retry').onclick=()=>play();$('next').onclick=()=>play(Math.min(MAPS.length-1,sel+1),true);
for(const b of document.querySelectorAll('[data-menu]'))b.onclick=menu;
let from='menu';for(const b of document.querySelectorAll('[data-shop]'))b.onclick=()=>{from=document.body.dataset.s==='end'?'result':'menu';shop();show('shop');};$('shopx').onclick=()=>{show(from);cards();};
$('how').onclick=()=>show('manual');$('manx').onclick=()=>show('menu');
function shop(){$('shopsal').textContent=save.salvage;$('ups').innerHTML=UPGRADES.map(u=>{const l=save.up[u.id],c=upgradeCost(l);return`<li><div><strong>${u.name}</strong><span>${u.text}</span></div><em aria-label="Level ${l} of 4">${[0,1,2,3].map(i=>`<i class="${i<l?'on':''}"></i>`).join('')}</em><button type="button" id="u-${u.id}" data-u="${u.id}" ${l>=4||save.salvage<c?'disabled':''}>${l>=4?'Maxed':c}</button></li>`;}).join('');}
$('ups').addEventListener('click',e=>{const id=e.target.dataset.u;if(!id)return;const c=upgradeCost(save.up[id]);if(save.up[id]<4&&save.salvage>=c){save.salvage-=c;save.up[id]++;store();sfx.pickup();shop();$('u-'+id)?.focus();}});
$('snd').onclick=()=>{sfx.start();sfx.mute(!save.sound);store();cards();};
function pause(v){if(v&&game.state==='play'){picker(false);game.state='pause';show('pause');}else if(!v&&game.state==='pause'){game.state='play';show('');capture();}}
// View buttons
// On a small screen only the current view shows, and tapping it moves on to the next.
const see=v=>{if(game.state!=='play')return;sfx.click();if(v==='scope')game.scope(ctl().zoom===2?-9:1);else{view(v);store();}document.activeElement?.blur?.();},turnView=()=>{see((save.view+1)%4);ui.toast(['First person','Third person','High third person','Top down'][save.view]);};
for(const b of $('views').querySelectorAll('[data-v]'))b.onclick=()=>+b.dataset.v===save.view&&!ctl().zoom?turnView():see(+b.dataset.v);$('vz').onclick=()=>see('scope');
const face=()=>{if(game.state==='play'){ctl().face=true;ctl().cruise=0;sfx.click();}};$('front').onclick=()=>{face();$('front').blur();};$('pz').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});
$('full').onclick=()=>{const d=document;d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen?.().catch(()=>{});};if(!document.fullscreenEnabled)$('full').hidden=true;
// ---- controls ----

$('strike').addEventListener('pointerdown',()=>{sfx.start();game.strike();});$('drop').addEventListener('pointerdown',e=>{e.preventDefault();game.release();});$('bback').onclick=()=>{if(game.bs)game.leave(true);};
// Hold to fire the machine gun: the MG button, G, or the right mouse button.
{const b=$('mgb'),on=v=>{game.mgOn=v;b.classList.toggle('on',v);};b.addEventListener('pointerdown',e=>{sfx.start();b.setPointerCapture(e.pointerId);on(true);});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>on(false));
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='g'&&game.state==='play'&&!game.bs)on(true);});addEventListener('keyup',e=>{if(e.key.toLowerCase()==='g')on(false);});addEventListener('blur',()=>on(false));}
// Behind the tank. Computer: W S throttle, A D turn the hull, the mouse swings the view and the turret follows.
// Touch: stick on the left, swipe anywhere else to aim, fire buttons on both sides.
const coarse=matchMedia('(pointer:coarse)').matches,ctl=()=>game.ctl,mouse={locked:false,soft:false,tries:0,free:false,x:0,y:0,in:false,out:0,ox:0,oy:0,down:0,moved:0};
let hold=false;const steer=(x,y)=>{const c=ctl();c.thr=Math.abs(y)<.22?0:Math.sign(y)*Math.min(1,(Math.abs(y)-.22)/.6);const t=Math.abs(x)<.2?0:Math.sign(x)*Math.min(1,(Math.abs(x)-.2)/.65);c.str=c.thr<0?-t:t;if(c.thr)c.cruise=0;};
const stick={id:null,el:$('stick'),x:0,y:0};
{const s=stick.el,n=s.firstElementChild,end=e=>{if(e.pointerId!==stick.id)return;stick.id=null;steer(0,0);n.style.transform='';s.style.transform='';};
  stick.move=e=>{const R=s.offsetWidth/2;let x=(e.clientX-stick.x)/(R*.72),y=(stick.y-e.clientY)/(R*.72);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}steer(x,y);n.style.transform=`translate(${x*R*.55}px,${-y*R*.55}px)`;};
  stick.start=(e,float)=>{sfx.start();ctl().touch=true;const r=s.getBoundingClientRect(),R=r.width/2;stick.id=e.pointerId;stick.x=r.left+R;stick.y=r.top+R;if(float){s.style.transform=`translate(${e.clientX-stick.x}px,${e.clientY-stick.y}px)`;stick.x=e.clientX;stick.y=e.clientY;}stick.move(e);};
  s.addEventListener('pointerdown',e=>{if(stick.id!==null)return;s.setPointerCapture(e.pointerId);stick.start(e);});s.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)stick.move(e);});for(const k of['pointerup','pointercancel','lostpointercapture'])s.addEventListener(k,end);stick.end=end;}
// A finger that is aiming: anywhere on the field, or sliding off a fire button.
const swipe={id:null,x:0,y:0};const swipeTo=e=>{const k=2.3/Math.min(W,H,620);game.look((e.clientX-swipe.x)*k,(e.clientY-swipe.y)*k*.8);swipe.x=e.clientX;swipe.y=e.clientY;};
// The browser can refuse to hold the mouse for a moment, for example just after Esc. That is never final: the cursor
// steers by itself meanwhile (mouse.soft), and the next click or a short wait asks again.
const loose=()=>{if(mouse.locked)return;mouse.soft=true;document.body.classList.add('soft');clearTimeout(mouse.again);if(++mouse.tries<4)mouse.again=setTimeout(()=>{if(!mouse.free&&!game.picking)capture();},1400);};
function capture(){if(coarse||mouse.locked||game.state!=='play')return;mouse.free=false;try{const r=canvas.requestPointerLock?.();if(r?.catch)r.catch(loose);else if(!canvas.requestPointerLock)loose();}catch{loose();}}
document.addEventListener('pointerlockerror',()=>{if(!mouse.soft)loose();});
document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===canvas;if(mouse.locked&&!on&&!mouse.free&&game.state==='play')pause(true);mouse.locked=on;if(on){mouse.soft=false;mouse.tries=0;mouse.out=0;clearTimeout(mouse.again);document.body.classList.remove('soft');}if(!on){hold=false;ctl().free=false;}});
const mlook=(x,y)=>{ctl().touch=false;game.look(x*.0021,y*.0021);};
const mdown=b=>{if(b===0){hold=true;game.fire();seen();}else if(b===2&&!game.bs){mouse.down=performance.now();mouse.moved=0;ctl().free=true;}};
const mup=b=>{if(b===0)hold=false;else if(b===2){ctl().free=false;if(performance.now()-mouse.down<260&&mouse.moved<14&&game.state==='play')game.auto();}};
document.addEventListener('mousemove',e=>{if(game.state!=='play'||!mouse.locked)return;mouse.moved+=Math.abs(e.movementX)+Math.abs(e.movementY);mlook(e.movementX,e.movementY);});
document.addEventListener('mousedown',e=>{if(mouse.locked&&game.state==='play')mdown(e.button);});document.addEventListener('mouseup',e=>{mup(e.button);});
addEventListener('wheel',e=>{if(game.state==='play'&&!game.bs&&!game.picking&&performance.now()-(mouse.wh||0)>130){mouse.wh=performance.now();game.scope(e.deltaY<0?1:-1);}},{passive:true});
function down3(e){if(e.pointerType==='mouse'){if(mouse.locked)return;const fire=mouse.soft&&!mouse.free;if(fire)hud.setPointerCapture(e.pointerId);if(!fire||performance.now()-(mouse.ask||0)>1500){mouse.ask=performance.now();capture();}if(fire)mdown(e.button);return;}
  ctl().touch=true;hud.setPointerCapture(e.pointerId);if(W>H&&e.clientX<W*.4&&e.clientY>H*.4&&stick.id===null)return stick.start(e,true);if(swipe.id===null){swipe.id=e.pointerId;swipe.x=e.clientX;swipe.y=e.clientY;}}
// Without mouse capture the cursor steers by its movement, keeps turning while it rests near any edge, and carries on
// for a moment when it slips out of the window, so the sight never stops dead at the top.
function move3(e){if(e.pointerType==='mouse'){if(mouse.locked||!mouse.soft||mouse.free)return;if(mouse.in){mouse.moved+=Math.abs(e.clientX-mouse.x)+Math.abs(e.clientY-mouse.y);mlook(e.clientX-mouse.x,e.clientY-mouse.y);}mouse.in=true;mouse.out=0;mouse.x=e.clientX;mouse.y=e.clientY;return;}if(e.pointerId===stick.id)stick.move(e);else if(e.pointerId===swipe.id)swipeTo(e);}
function up3(e){if(e.pointerId===stick.id)stick.end(e);if(e.pointerId===swipe.id)swipe.id=null;}
const rim=(v,size,m)=>v<m?Math.max(-1,v/m-1):v>size-m?Math.min(1,1-(size-v)/m):0;
function edge(dt){if(!mouse.soft||mouse.free||game.picking||game.state!=='play')return;let x,y;if(mouse.in){x=rim(mouse.x,W,W*.1);y=rim(mouse.y,H,H*.1);}else if(mouse.out>0){mouse.out-=dt;x=mouse.ox;y=mouse.oy;}else return;if(x||y)game.look(x*dt*2.6*50/(ctl().fov||50),y*dt*.9);}
function seen(){if(!save.seen){save.seen=true;store();setTimeout(()=>$('hint').hidden=true,1500);}}
for(const id of['firebtn','fire2']){const b=$(id);let me=null;b.addEventListener('pointerdown',e=>{if(game.state!=='play')return;sfx.start();if(e.pointerType!=='mouse')ctl().touch=true;me=e.pointerId;b.setPointerCapture(me);hold=true;if(id==='fire2')game.fire();seen();if(swipe.id===null){swipe.id=me;swipe.x=e.clientX;swipe.y=e.clientY;}});
  b.addEventListener('pointermove',e=>{if(e.pointerId===me&&swipe.id===me)swipeTo(e);});for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>{if(e.pointerId!==me)return;me=null;hold=false;if(swipe.id===e.pointerId)swipe.id=null;});}
$('scope').addEventListener('pointerdown',()=>{if(game.state==='play')game.scope(ctl().zoom?-9:1);});
document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse'||!mouse.in)return;mouse.in=false;mouse.out=.7;mouse.ox=rim(e.clientX,W,W*.1);mouse.oy=rim(e.clientY,H,H*.1);});
hud.addEventListener('pointerdown',e=>{sfx.start();if(game.state==='play')down3(e);});hud.addEventListener('pointermove',move3);hud.addEventListener('pointerup',up3);
hud.addEventListener('pointercancel',up3);hud.addEventListener('contextmenu',e=>e.preventDefault());
const keys={};addEventListener('keydown',e=>{if(e.target.closest?.('input'))return;const k=e.key.toLowerCase();if(game.picking&&(k==='escape'||k==='tab')){e.preventDefault();return picker(false);}if((k==='escape'||k==='p')&&game.state!=='brief')return pause(game.state==='play');if(game.state==='brief'){if(k==='enter'||k===' '){e.preventDefault();if(!e.repeat)game.deploy();}else if(k==='arrowright'||k==='d')game.next();else if(k==='arrowleft'||k==='a')game.next(-1);return;}if(game.state!=='play')return;if(game.bs){if(!e.repeat&&(k===' '||k==='enter'))game.release();else if(!e.repeat&&k==='v')game.strike();else keys[k]=1;if([' ','enter','tab','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();return;}if(k==='tab'){e.preventDefault();return picker(true);}if(k==='z'&&!e.repeat)game.swap();keys[k]=1;if(k>='1'&&k<='6')game.pick(page*6+ +k-1);if(k==='x'&&!e.repeat)flip();chaseKey(k,e.repeat);if(k==='c'&&!e.repeat)turnView();if([' ','tab','enter','arrowup','arrowdown','arrowleft','arrowright'].includes(k)||e.ctrlKey&&'wasdrefgvzxqt'.includes(k))e.preventDefault();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=0;});addEventListener('blur',()=>{mouse.in=false;for(const k in keys)keys[k]=0;hold=false;});
function keyDrive(dt){const c=ctl(),x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);if(stick.id===null){c.thr=y;c.str=x;if(y)c.cruise=0;}c.brake=!!keys[' '];if(c.brake)c.cruise=0;edge(dt);if(hold&&!game.bs&&game.reload<=0&&game.state==='play')game.fire();if(document.pointerLockElement&&game.state!=='play'){mouse.free=true;document.exitPointerLock();}}
const chaseKey=(k,rep)=>{const c=ctl();if(rep)return;if(k==='shift')game.scope(c.zoom?-9:1);else if(k==='e')game.auto();else if(k==='q')game.cycle(1);else if(k==='t')face();else if(k==='r')c.cruise=Math.min(3,c.cruise+1);else if(k==='f')c.cruise=Math.max(-1,c.cruise-1);else if(k==='v')game.strike();else if(k==='control'){mouse.free=true;document.exitPointerLock?.();}else if(k==='enter'){sfx.start();game.fire();}};
// ---- overlay drawing ----
// Screen position of a world point. The third value says it is behind the camera.
const v3=new THREE.Vector3(),pt=(x,y,z=0)=>{v3.set(x,y,z).project(cam);return[(v3.x*.5+.5)*W,(-v3.y*.5+.5)*H,v3.z>1];};
// Centre and size of the tank picture, kept under the goal plate; the button over it follows.
function mini(){const small=Math.min(W,H)<500,r=$('front').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width/2,small];}
function overlay(dt){const small=Math.min(W,H)<500;h2.setTransform(D,0,0,D,0,0);h2.clearRect(0,0,W,H);if(game.state==='brief')return planView({g:game,h2,W,H,pt,label,ter});if(game.state!=='play'&&game.state!=='end')return;if(game.bs)return sightView({g:game,h2,W,H,pt,label});overlay3({g:game,h2,W,H,pt,label,cam,ter,top:$('top').offsetHeight,lift:$('bottom').offsetHeight,small:Math.min(W,H)<500,busy:!$('hint').hidden,mini:mini()});}
function label(t,x,y,s,c,F){h2.font=`600 ${s}px ${F}`;h2.lineWidth=3.5;h2.strokeStyle='rgba(20,16,12,.7)';h2.lineJoin='round';h2.strokeText(t,x,y);h2.fillStyle=c;h2.fillText(t,x,y);}
function dash(){const p=game.player;if(!p)return;if(save.cockpit)dials();const[t,k,sub]=game.objective();if($('obj').textContent!==t)$('obj').textContent=t;const z=ctl().zoom;for(const b of $('views').querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',+b.dataset.v===save.view);$('vz').setAttribute('aria-pressed',!!z);const zt=z?'x'+[1,2.5,5][z]:'Scope';if($('vz').children[1].textContent!==zt)$('vz').children[1].textContent=zt;const s2=sub||'';if($('obj2').textContent!==s2){$('obj2').textContent=s2;$('obj2').hidden=!s2;}$('goal').classList.toggle('cp',!!sub);$('objbar').hidden=k===null;$('objbar').firstElementChild.style.width=clamp(k||0)*100+'%';
  $('hp').style.width=clamp(p.hp/p.max)*100+'%';$('hpn').textContent=Math.ceil(Math.max(0,p.hp));$('hpw').classList.toggle('low',p.hp<p.max*.3);$('sc').textContent=game.score;
  const b=$('rack').children[game.w];for(const c of $('rack').children)if(c.dataset.i)c.lastElementChild.style.transform='scaleY(0)';if(game.reload>0)b.lastElementChild.style.transform=`scaleY(${clamp(game.reload/game.reloadMax)})`;const s=$('strike');s.disabled=game.charge<1;{const t=game.charge<1?Math.floor(game.charge*100)+'%':'Ready';if($('stk').textContent!==t)$('stk').textContent=t;}s.style.setProperty('--k',game.charge*100+'%');}
// ---- loop ----
let last=0,slowT=0,fastT=0,run=true;
function tick(real){keyDrive(real);game.frame(real);if(toastT>0&&(toastT-=real)<=0)$('toast').classList.remove('on');}
const LOOKDIR=new THREE.Vector3();
// Where detail matters most: under the camera on the ground, or further along its view when it looks down from high up.
function eyeOf(){const p=cam.position,d=cam.getWorldDirection(LOOKDIR),h=p.y-game.ter.at(p.x,p.z),l=Math.hypot(d.x,d.z)||1,t=h>18&&d.y<-.05?Math.min(260,h/-d.y):0;game.eye={x:p.x+d.x*t,z:p.z+d.z*t,dx:t?0:d.x/l,dz:t?0:d.z/l};}
function draw(real){game.camera(cam,real,W/H);cam.updateMatrixWorld();eyeOf();const c=game.cam;scene.fog.density=game.map.sky.haze*(game.bs?.3:game.state==='brief'?.32:game.chasing?.8:Math.min(1,58/c.d));{const f=scene.fog;f.base??=f.color.clone();if(f.for!==game.map){f.for=game.map;}f.color.copy(f.base);if(game.state!=='menu')game.haze.apply(f,f.base,game.bs?.25:game.state==='brief'?0:game.top?.5:1);fx.u.uFog.value.copy(f.color);}fx.u.uFd.value=scene.fog.density;if(game.chasing){const f=v3.set(0,0,-1).transformDirection(cam.matrixWorld);if(game.bs){f.set(game.bs.dx,0,game.bs.dz);}sky.follow(c.x+f.x*26,c.y,game.bs||game.cam.up>80?95:58,game.time,c.z+f.z*26);weather.update(game.time,new THREE.Vector3(cam.position.x+f.x*34,c.y+10,cam.position.z+f.z*34),game.wind);}else sky.follow(c.x,ter.at(c.x),c.d*Math.max(.8,Math.min(1.6,W/H)),game.time);sky.dome.position.copy(cam.position);water.u.uT.value=game.time;if(!game.chasing)weather.update(game.time,v3.set(c.x,c.y+c.d*.1,Math.min(14,c.d-34)+Math.max(0,c.d-90)*.5).clone(),game.wind);fx.update(game.state==='pause'?0:Math.min(real,.05)*game.ts,cam);
  const u=post.out.uniforms;u.hurt.value=game.hurtK*.7;u.foc.value=clamp((1-game.ts)*1.25);u.ex.value=game.map.grade.ex*(game.bs?game.map.snow?.95:1.6:1)*(1+game.flash*2.6);u.tm.value=game.time%7;u.asp.value=W/H;{const sw=u.sw.value;for(const q of sw)q.w=0;let i=0;const rx=v3.set(1,0,0).transformDirection(cam.matrixWorld).clone();
    for(const w of fx.waves.slice(-4)){const a=pt(w.x,w.y,w.z);if(a[2])continue;const k=w.t/.85,rr=w.R*(1.1+w.t*30),b=pt(w.x+rx.x*rr,w.y+rx.y*rr,w.z+rx.z*rr),d=cam.position.distanceTo(v3.set(w.x,w.y,w.z));
      sw[i++].set(a[0]/W,1-a[1]/H,Math.hypot(b[0]-a[0],b[1]-a[1])/H,clamp(w.R/5,.4,2.2)*.011*(1-k)*(1-k)*clamp(70/d,.3,1.4));}}
  post.render(scene,cam,fx,sky.dir,game.bs?0:game.map.sky.disc??1);overlay(real);if(game.state!=='menu'&&game.state!=='brief')dash();}
function loop(t){requestAnimationFrame(loop);const real=Math.min(.1,(t-last)/1000||.016);last=t;if(!run||busy)return;tick(real);draw(real);
  // Trade a little sharpness for speed on slower devices.
  if(real>.024){slowT+=real;fastT=0;}else{slowT=Math.max(0,slowT-real*2);if(real<.0175)fastT+=real;}if(slowT>1.6){fx.cap=Math.max(500,fx.cap*.8|0);if(scale<=.76&&post.quality)post.quality--;else if(scale>.5){scale=Math.max(.5,scale-.12);size();}slowT=0;}else if(fastT>14){fx.cap=Math.min(fx.N,fx.cap+200);if(scale<(low?.9:1)){scale=Math.min(1,scale+.08);size();}fastT=0;}}
size();view(save.view);setMap(MAPS[0]);
requestAnimationFrame(()=>setTimeout(()=>{game.load(MAPS[0]);game.cam.x=112;cards();show('menu');document.body.dataset.s='menu';$('load').hidden=true;requestAnimationFrame(loop);},30));
window.BG={game,MAPS,world,ter,save,play,tick,draw,cam,fx,setMap,size,stop(){run=false;},go(){run=true;},ui,THREE};
