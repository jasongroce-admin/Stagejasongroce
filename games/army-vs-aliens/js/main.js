// Screens and flow: title, pick a side, campaign map, briefing, battle, result.
import { SIDES, CAMPAIGN, UNITS, BUILDINGS } from './data.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';

const $ = id => document.getElementById(id), show = id => { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); };
const KEY = 'ava.progress', prog = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { army: 0, aliens: 0 }; } catch { return { army: 0, aliens: 0 }; } }, save = p => localStorage.setItem(KEY, JSON.stringify(p));
const st = { side: 'army', level: 0, diff: +(localStorage.getItem('ava.diff') ?? 1) };
let battle = null;

function sidePick() { show('sides'); }
function campaign(side) { st.side = side; const P = prog(), list = CAMPAIGN[side], F = SIDES[side]; show('camp'); $('campTitle').textContent = `${F.name} campaign`; $('campBlurb').textContent = F.blurb;
  $('levels').innerHTML = list.map((L, i) => `<button class="lvl ${i > P[side] ? 'locked' : ''} ${i < P[side] ? 'won' : ''}" data-i="${i}"><span>${i + 1}</span><b>${L.name}</b><small>${L.place} · ${L.goal === 'survive' ? `Hold out ${L.time / 60} minutes` : L.goal === 'kill' ? `Destroy the ${BUILDINGS[L.target].name}` : 'Destroy the enemy base'}</small>${i < P[side] ? '<i>Won</i>' : i > P[side] ? '<i>Locked</i>' : ''}</button>`).join('');
  $('levels').onclick = e => { const b = e.target.closest('.lvl'); if (!b || b.classList.contains('locked')) return; brief(+b.dataset.i); }; }
function brief(i) { st.level = i; const L = CAMPAIGN[st.side][i]; show('brief'); $('briefTitle').textContent = `${i + 1}. ${L.name}`; $('briefPlace').textContent = L.place; $('briefText').innerHTML = L.story.map(s => `<p>${s}</p>`).join('');
  $('briefGoal').textContent = L.goal === 'survive' ? `Goal: hold out for ${L.time / 60} minutes.` : L.goal === 'kill' ? `Goal: destroy the enemy ${BUILDINGS[L.target].name}.` : 'Goal: destroy every enemy building.'; }
async function start(film = true) { show('loading'); const bar = k => $('loadBar').style.width = Math.round(k * 100) + '%'; bar(0); const L = CAMPAIGN[st.side][st.level]; $('loadName').textContent = L.name; $('loading').className = `screen on ${st.side}`; await new Promise(r => setTimeout(r, 30));
  const seed = 101 + st.level * 17 + (st.side === 'aliens' ? 5 : 0); const g = new Game({ side: st.side, level: { ...L, enemy: Math.max(0, Math.min(3, (L.enemy ?? 1) + st.diff - 1)) }, seed, diff: st.diff });
  const r = new Renderer($('view'), g, $('ov')); await r.build(bar); show('hud'); r.resize(innerWidth, innerHeight);
  const hall = g.bldgs('p').find(b => b.d.hall); r.center(hall ? hall.x + hall.d.size / 2 : g.map.pBase.x, hall ? hall.y + hall.d.size / 2 + 2 : g.map.pBase.y);
  const ui = new UI(g, r, { pause: () => pause(true) });
  battle = { g, r, ui, speed: 1, paused: false, last: performance.now() }; $('speed').textContent = '1x'; window.AVA = battle;
  onresize = () => r.resize(innerWidth, innerHeight); if (film) opening(L); requestAnimationFrame(loop); }
// The opening cut scene: one story line per shot, over the real battlefield. Any key, click or the button skips it. Shown once per battle until the page is reloaded.
const seen = new Set();
function opening(L) { const id = st.side + st.level, r = battle.r, hud = $('hud'); if (seen.has(id) || matchMedia('(prefers-reduced-motion: reduce)').matches) return; seen.add(id);
  const off = new AbortController(), say = i => { const p = $('filmText'); p.textContent = L.story[i] || ''; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; };
  const skip = e => { e.preventDefault(); e.stopPropagation(); r.endFilm(); };
  r.intro(() => { off.abort(); hud.classList.remove('film'); if (battle) battle.last = performance.now(); }); if (!r.film) return; hud.classList.add('film'); $('filmPlace').textContent = `${L.name} · ${L.place}`; say(0); r.film.cut = say;
  for (const k of ['keydown', 'pointerdown']) addEventListener(k, skip, { capture: true, signal: off.signal }); }
function leave() { if (!battle) return; battle.ui.destroy(); battle.r.free(); onresize = null; battle = null; window.AVA = null; }
function loop(now) { if (!battle) return; const b = battle; const dt = Math.min(0.05, (now - b.last) / 1000); b.last = now;
  if (b.r.film) { b.r.draw(dt, b.ui); if (!window.AVASHOT) requestAnimationFrame(loop); return; }
  if (!b.paused) { const steps = b.speed; for (let i = 0; i < steps; i++) b.g.step(dt); }
  b.ui.update(dt); b.r.draw(b.paused ? 0 : dt, b.ui);
  if (b.g.over && !b.ended) { b.ended = true; setTimeout(() => end(b.g.over), 1200); }
  if (!window.AVASHOT) requestAnimationFrame(loop); }
function pause(on) { if (!battle) return; battle.paused = on; $('pause').classList.toggle('on', on); $('sndBtn').textContent = 'Sound: ' + (battle.ui.snd.on ? 'on' : 'off'); }
function end(res) { const g = battle.g; const L = CAMPAIGN[st.side][st.level]; leave(); const P = prog(); if (res === 'win' && P[st.side] <= st.level) { P[st.side] = Math.min(CAMPAIGN[st.side].length, st.level + 1); save(P); }
  show('end'); const last = st.level === CAMPAIGN[st.side].length - 1; $('endTitle').textContent = res === 'win' ? (last ? (st.side === 'army' ? 'Victory. The planet is safe.' : 'The gold of Earth is yours.') : 'Victory') : 'Defeat';
  $('endText').textContent = res === 'win' ? (last ? (st.side === 'army' ? 'The Mothership crater is quiet. The general pins the medal on you himself: Captain, now. A true field promotion.' : 'The holds are full and the last fort is silent. Vael looks up. There are other worlds.') : `${L.name} is won. ${g.stats.p.killed} enemies destroyed, ${g.stats.p.lost} lost.`) : 'The enemy held. Try a different plan: more workers early, towers at choke points, and the right counter units.';
  $('endNext').style.display = res === 'win' && !last ? '' : 'none'; $('endRetry').style.display = res === 'win' ? 'none' : ''; }

$('btnPlay').onclick = sidePick; $('pickArmy').onclick = () => campaign('army'); $('pickAliens').onclick = () => campaign('aliens');
$('campBack').onclick = sidePick; $('sidesBack').onclick = () => show('title'); $('briefBack').onclick = () => campaign(st.side); $('briefGo').onclick = () => start();
$('resume').onclick = () => pause(false); $('quit').onclick = () => { leave(); $('pause').classList.remove('on'); campaign(st.side); };
$('sndBtn').onclick = () => { const s = battle.ui.snd; s.on = !s.on; localStorage.setItem('ava.sound', s.on ? '1' : '0'); $('sndBtn').textContent = 'Sound: ' + (s.on ? 'on' : 'off'); };
$('speed').onclick = () => { if (!battle) return; battle.speed = battle.speed === 1 ? 2 : 1; $('speed').textContent = battle.speed + 'x'; };
$('menuBtn').onclick = () => pause(true); $('endNext').onclick = () => { brief(st.level + 1); }; $('endRetry').onclick = () => brief(st.level); $('endMap').onclick = () => campaign(st.side);
$('fullBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
for (const b of document.querySelectorAll('[data-diff]')) { b.classList.toggle('on', +b.dataset.diff === st.diff); b.onclick = () => { st.diff = +b.dataset.diff; localStorage.setItem('ava.diff', st.diff); for (const c of document.querySelectorAll('[data-diff]')) c.classList.toggle('on', c === b); }; }
for (const b of document.querySelectorAll('[data-gfx]')) { const now = localStorage.getItem('ava.gfx') || 'auto'; b.classList.toggle('on', b.dataset.gfx === now); b.onclick = () => { localStorage.setItem('ava.gfx', b.dataset.gfx); battle?.r.setGfx(b.dataset.gfx); for (const c of document.querySelectorAll('[data-gfx]')) c.classList.toggle('on', c.dataset.gfx === b.dataset.gfx); }; }
show('title');
// test hook: jump straight into a level
window.AVAquick = (side = 'army', i = 0, film = false) => { st.side = side; st.level = i; return start(film); };
