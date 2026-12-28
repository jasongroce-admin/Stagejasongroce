// Screens and flow: title, side choice, story, campaign map, briefing, battle and debrief.
import * as THREE from 'three';
import { NATIONS, BATTLES, RANKS, STORY } from './data.js';
import { Game } from './game.js';
import { BattleUI } from './ui.js';
import { CampaignMap, campaignBattles } from './campaign.js';
import { Sound } from './fx.js';
import { Comic } from './comic.js';
import { look } from './world.js';
import { RealView } from './real/army.js';
import { shadeOnly } from '../tbg/slim.js';

const $ = (id) => document.getElementById(id);
const KEY = 'fieldPromotion.save.v1';
const snd = new Sound();
let save = load(), map = null, battle = null, quick = false, renderer = null, diff = 0;

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
function rankName(s, i = s.done.length) { const L = RANKS[s.nation] || RANKS.default; return L[Math.min(L.length - 1, i)]; }
function fullName(s, i) { return `${rankName(s, i)} ${s.name}`; }
function show(id) { $('title').style.display = id === 'title' ? 'flex' : 'none'; for (const s of ['title', 'side', 'story', 'map', 'brief', 'hud', 'endcard']) $(s).classList.toggle('show', s === id); if (id !== 'map' && map) { map.stop(); map = null; } }

// ---------- title ----------
$('titleButtons').addEventListener('click', (e) => { const a = e.target.closest('button')?.dataset.act; if (!a) return; snd.resume(); snd.play('click');
  if (a === 'new') { quick = false; sideScreen(); }
  if (a === 'continue') { if (save) { quick = false; openMap(); } else sideScreen(); }
  if (a === 'skirmish') { quick = true; sideScreen(); } });
if (!save) document.querySelector('[data-act=continue]').style.display = 'none';

function sideScreen() {
  show('side'); const mk = (side) => Object.entries(NATIONS).filter(([, n]) => n.side === side).map(([k, n]) => {
    const count = campaignBattles(k).length; return `<button class="nation" data-n="${k}"><span class="flag">${chip(k, n)}</span><b>${n.name}</b><small>${count} battle${count === 1 ? '' : 's'} · ${n.names.tank}</small></button>`; }).join('');
  $('alliesList').innerHTML = mk('allies'); $('axisList').innerHTML = mk('axis');
  const sheet = $('side').querySelector('.sheet'); let nm = sheet.querySelector('#officerName');
  if (!nm) { sheet.querySelector('.sub').insertAdjacentHTML('afterend', `<label class="namefield">Your name <input id="officerName" maxlength="28" placeholder="Leave blank for a name from your nation"></label>`); }
  $('side').querySelector('h2').textContent = quick ? 'Quick battle: choose a nation' : 'Choose your side';
  $('side').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; snd.play('click'); if (b.dataset.act === 'back') return show('title'); const k = b.dataset.n; if (!k) return;
    const n = NATIONS[k], typed = $('officerName').value.trim(); const name = typed || n.officer.replace(/^Lt\. /, '');
    if (quick) { save = save || null; quickPick(k, name); return; }
    const begin = () => {
    save = { nation: k, side: n.side, name, done: [], started: Date.now() }; store();
    const first = campaignBattles(k)[0]; storyScreen(STORY.intro(n.side, k, fullName(save, 0), first), first.date, () => openMap()); };
    if (save && save.done.length) ask('Start a new campaign? Your current campaign progress will be replaced.', 'Start new campaign', begin); else begin(); };
}
// A question inside the game's own page: some places the game is shown in do not allow the browser's pop-up.
function ask(text, yes, then) {
  const o = document.createElement('div'); o.className = 'overlay show'; o.style.zIndex = 30; o.innerHTML = '<div class="sheet small"><p></p><div class="row"><button class="ghost">Cancel</button><button></button></div></div>';
  o.querySelector('p').textContent = text; const [no, ok] = o.querySelectorAll('button'); ok.textContent = yes; no.onclick = () => o.remove(); ok.onclick = () => { o.remove(); then(); }; document.body.append(o); ok.focus();
}
let quickSave = null;
function quickPick(nation, name) { quickSave = { nation, side: NATIONS[nation].side, name, done: [] }; openMap(true); }

function chip(k, n) { if (k === 'germany') return '<i style="background:#5d6152;display:grid;place-items:center;color:#111;font-size:22px;line-height:1">✚</i>'; if (k === 'japan') return '<i style="background:#fff;display:grid;place-items:center"><b style="width:14px;height:14px;border-radius:50%;background:#bc002d;display:block"></b></i>'; if (k === 'ussr') return '<i style="background:#cc0000;color:#ffd700;font-size:12px;padding:2px 0 0 4px">★</i>'; if (k === 'china') return '<i style="background:linear-gradient(#000095 0 50%,#fe0000 50%);"></i>'; return n.flag.map(c => `<i style="background:${c}"></i>`).join(''); }
function storyScreen(lines, date, next) { show('story'); $('storyDate').textContent = date || ''; const box = $('storyText'); box.innerHTML = ''; let i = 0;
  const step = () => { if (i < lines.length) { const p = document.createElement('p'); p.textContent = lines[i++]; box.appendChild(p); requestAnimationFrame(() => p.classList.add('in')); $('storyNext').textContent = i < lines.length ? 'Continue' : 'To the map'; } else next(); };
  $('storyNext').onclick = () => { snd.play('click'); step(); }; step(); }

// ---------- campaign map ----------
function openMap(isQuick) {
  quick = !!isQuick; const s = quick ? quickSave : save; show('map');
  $('mapRank').textContent = quick ? 'Quick battle' : fullName(s); $('mapName').textContent = `· ${NATIONS[s.nation].name}`;
  $('mapStats').textContent = quick ? 'Pick any battle' : `Battles won: ${s.done.length} of ${campaignBattles(s.nation).length}`;
  const view = quick ? { ...s, done: [] } : s;
  map = new CampaignMap($('mapCanvas'), view, (b, st) => { if (quick || st === 'next' || st === 'done') brief(b); else snd.play('click'); });
  if (quick) map.state = () => 'next';
  $('map').querySelector('[data-act=menu]').onclick = () => show('title');
}

// ---------- briefing ----------
function brief(b) {
  const s = quick ? quickSave : save; show('brief'); const mySide = s.side, enemySide = mySide === 'allies' ? 'axis' : 'allies';
  const enemy = b[enemySide][0], attack = b.attacker === mySide; diff = diff ?? 1;
  $('briefDate').textContent = `${b.date} · ${b.place}`; $('briefTitle').textContent = b.name;
  $('briefText').textContent = `${b.text} You command ${NATIONS[s.nation].name} forces against ${NATIONS[enemy].name}.`;
  $('briefGoals').innerHTML = (attack ? [`Destroy the enemy command post.`, `Build farms and supply houses, and send engineers to the drop points for munitions and fuel.`, `Pick up supply crates in the field for an edge.`] : [`Hold out until relief arrives, or destroy the enemy command post.`, `Your bunkers are already dug in. Strengthen the line before the first attack.`, `Keep food coming in from the farms.`]).map(t => `<li>${t}</li>`).join('') + `<li class="hist">History: ${b.won === mySide ? 'your side won this battle.' : 'your side lost this battle. You can change that.'}</li>`;
  let dsel = $('brief').querySelector('.diff'); if (!dsel) { $('briefGoals').insertAdjacentHTML('afterend', `<div class="diff">Difficulty: <label><input type="radio" name="diff" value="0"> Recruit (best to start)</label><label><input type="radio" name="diff" value="1"> Veteran</label><label><input type="radio" name="diff" value="2"> Elite</label></div>`); dsel = $('brief').querySelector('.diff'); }
  dsel.querySelector(`input[value="${diff}"]`).checked = true; dsel.onchange = (e) => diff = +e.target.value;
  $('brief').querySelector('[data-act=tomap]').onclick = () => openMap(quick);
  $('briefGo').onclick = () => { snd.play('click'); startBattle(b, enemy); };
}

// ---------- battle ----------
function startBattle(b, enemy) {
  const s = quick ? quickSave : save; show('hud'); snd.resume();
  const coarse = matchMedia('(pointer:coarse)').matches, quality = coarse ? 0.6 : 1;
  if (renderer && renderer.comic !== look.comic) { renderer.dispose(); renderer.forceContextLoss(); renderer = null; }
  if (!renderer) { renderer = new THREE.WebGLRenderer({ antialias: look.comic && !coarse, powerPreference: 'high-performance' }); renderer.comic = look.comic; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // The realistic look does its own film grade at the end, so the renderer hands over plain light values.
    if (look.comic) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace; } else { renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; shadeOnly(renderer); } }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.25 : 1.75)); renderer.setSize(innerWidth, innerHeight); $('gl').innerHTML = ''; $('gl').appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 1, 1400);
  const toasts = $('toasts'); toasts.innerHTML = '';
  const hooks = {
    toast: (t, kind) => { const d = document.createElement('div'); d.className = 'toast ' + (kind || ''); d.textContent = t; toasts.prepend(d); while (toasts.children.length > 4) toasts.lastChild.remove(); setTimeout(() => d.classList.add('out'), 4200); setTimeout(() => d.remove(), 4800); },
    sound: (k, e) => snd.play(k, e && battle ? Math.hypot(e.x - battle.ui.t.x, e.z - battle.ui.t.z) + battle.ui.dist * 0.4 : 0),
    say: (t) => snd.say(t),
    end: (win, why, stats) => setTimeout(() => debrief(b, win, why, stats), 2600),
  };
  const g = new Game({ battle: b, nation: s.nation, enemyNation: enemy, side: s.side, difficulty: diff, rank: quick ? 2 : s.done.length, scene, quality, renderer, View: look.comic ? null : RealView, hooks, seed: (b.id.length * 7919 + (quick ? Date.now() % 997 : s.done.length * 31)) });
  const ui = new BattleUI(g, renderer, camera, snd); ui.officerName = fullName(s); ui.onPause = () => pause(!battle.paused);
  battle = { g, ui, scene, camera, last: performance.now(), paused: false, speed: 1, b, pipe: look.comic ? comicPipe(scene, camera) : realPipe(g.view, camera) };
  hooks.toast(`${b.name}, ${b.date}`); setTimeout(() => hooks.toast(g.defendTime ? 'Hold the line. Relief is coming.' : 'Your orders: take the enemy command post.'), 1500);
  setTimeout(() => hooks.toast('Tip: select engineers and right-click a drop point to haul supplies.'), 6000);
  const resize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); battle?.pipe.resize(); }; addEventListener('resize', resize); battle.resize = resize;
  $('btnPause').onclick = () => pause(!battle.paused); $('btnFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); }; $('btnMenu').onclick = () => pause(true);
  $('btnSpeed').onclick = () => { battle.speed = battle.speed === 1 ? 1.5 : battle.speed === 1.5 ? 2 : 1; $('btnSpeed').textContent = battle.speed + 'x'; };
  $('pausecard').onclick = (e) => { const a = e.target.closest('button')?.dataset.act; if (a === 'resume') pause(false); if (a === 'quit') { ask('Leave this battle? It will count as a retreat.', 'Leave battle', endBattle); } if (a === 'sound') { snd.on = !snd.on; e.target.textContent = 'Sound: ' + (snd.on ? 'on' : 'off'); } if (a === 'look') { look.comic = !look.comic; try { localStorage.setItem('fieldPromotion.look2', look.comic ? 'comic' : 'real'); } catch (err) {} e.target.textContent = 'Look: ' + (look.comic ? 'comic' : 'realistic') + ' (next battle)'; } if (a === 'voice') { snd.voice = !snd.voice; e.target.textContent = 'Voices: ' + (snd.voice ? 'on' : 'off'); } };
  if (!$('pausecard').querySelector('[data-act=sound]')) $('pausecard').querySelector('.row').insertAdjacentHTML('beforeend', '<button class="ghost" data-act="sound">Sound: on</button><button class="ghost" data-act="voice">Voices: on</button><button class="ghost" data-act="look">Look: ' + (look.comic ? 'comic' : 'realistic') + '</button>');
  requestAnimationFrame(frame);
}
// How a finished frame reaches the screen in each look.
function comicPipe(scene, camera) { const c = new Comic(renderer); return { render: () => c.render(scene, camera), resize: () => c.resize(), dispose: () => c.dispose() }; }
function realPipe(view, camera) { return { render: (dt) => view.render(camera, dt), resize: () => view.resize(innerWidth, innerHeight), pace: (ms) => view.pace(ms), dispose: () => view.dispose() }; }
function pause(p) { if (!battle) return; battle.paused = p; $('pausecard').classList.toggle('show', p); $('btnPause').textContent = p ? '▶' : 'II'; }
function frame(now) {
  if (!battle) return; const B = battle; const ms = now - B.last; let dt = Math.min(0.05, ms / 1000); B.last = now;
  if (!B.paused) { const steps = B.speed > 1 ? 2 : 1; for (let i = 0; i < steps; i++) B.g.update(dt * B.speed / steps); }
  B.ui.update(B.paused ? 0 : dt); snd.ambience(B.g.ents.filter(e => e.side === 'e' && e.cls === 'unit' && !e.dead && B.g.world.visible(e.x, e.z)).length * 0.01);
  B.pipe.render(dt); B.pipe.pace?.(ms); requestAnimationFrame(frame);
}
// Hands the battle's memory back, so a long campaign does not grow heavier with every map.
function closeBattle() { battle.pipe.dispose(); battle.ui.dispose(); removeEventListener('resize', battle.resize); battle.scene.traverse(o => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) if (m) { for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) m[k]?.dispose(); m.dispose(); } if (o.isLight || o.isInstancedMesh) o.dispose(); }); battle = null; }
function endBattle() { if (!battle) return; closeBattle(); pause(false); $('pausecard').classList.remove('show'); openMap(quick); }
function debrief(b, win, why, stats) {
  if (!battle) return; const s = quick ? quickSave : save, wasRank = fullName(s);
  closeBattle(); show('endcard');
  $('endTitle').textContent = win ? 'Victory' : 'Defeat'; const mins = Math.floor((stats.time || 0) / 60);
  $('endText').innerHTML = `${why}<br><br>Enemy losses: ${stats.kills} · Your losses: ${stats.lost} · Buildings raised: ${stats.built} · Crates found: ${stats.loot}`;
  $('endGo').onclick = () => { snd.play('click');
    if (quick) return openMap(true);
    if (win && !s.done.includes(b.id)) { s.done.push(b.id); store(); }
    const all = campaignBattles(s.nation); if (win && s.done.length >= all.length) return storyScreen(STORY.finale(fullName(s)), '1945', () => openMap());
    storyScreen(STORY.after(win, b, fullName(s), s.nation), '', () => openMap()); };
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('brief').classList.contains('show')) openMap(quick); });
// handy for testing from the browser console: FP.quick('normandy', 'us')
window.FP = { quick(id, nation = 'us') { const b = BATTLES.find(x => x.id === id); quickSave = { nation, side: NATIONS[nation].side, name: 'Test', done: [] }; quick = true; const es = NATIONS[nation].side === 'allies' ? 'axis' : 'allies'; startBattle(b, b[es][0]); }, get battle() { return battle; }, draw(dt = 0.016) { battle.pipe.render(dt); }, end: endBattle };
