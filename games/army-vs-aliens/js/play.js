// One battle: briefing, loading, fight, result. The address says which one, as in play.html?side=army&battle=3.
// Only that battle's own file is loaded. Leaving goes to another page, which hands all of the memory back.
import { SIDES, BUILDINGS } from './data.js';
import { LEVELS, loadLevel } from '../levels/index.js';
import { open, started, finished, record, clock, choices } from './progress.js';

const $ = id => document.getElementById(id), show = id => { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); };
const ask = new URLSearchParams(location.search), st = { side: ask.get('side') || 'army', level: (+ask.get('battle') || 1) - 1, L: null };
const go = i => { location.href = `play.html?side=${st.side}&battle=${i + 1}`; }, home = () => { location.href = `index.html#${st.side}`; };
let battle = null;

function brief() { const L = st.L; show('brief'); document.title = `${L.name} · Army vs Aliens`; $('briefTitle').textContent = `${st.level + 1}. ${L.name}`; $('briefPlace').textContent = L.place; $('briefText').innerHTML = L.story.map(s => `<p>${s}</p>`).join('');
  $('briefGoal').textContent = L.goal === 'survive' ? `Goal: hold out for ${L.time / 60} minutes.` : L.goal === 'kill' ? `Goal: destroy the enemy ${BUILDINGS[L.target].name}.` : 'Goal: destroy every enemy building.'; }
async function start(film = true) { const L = st.L; show('loading'); const bar = k => $('loadBar').style.width = Math.round(k * 100) + '%'; bar(0); $('loadName').textContent = L.name; $('loading').className = `screen on ${st.side}`; await new Promise(r => setTimeout(r, 30));
  // the ground is made to fit this map, so its size has to be known before the 3D code loads
  globalThis.FIELD ||= L.size; const [{ Game }, { Renderer }, { UI }] = await Promise.all([import('./game.js'), import('./render.js'), import('./ui.js')]);
  const diff = +(localStorage.getItem('ava.diff') ?? 1), g = new Game({ side: st.side, level: { ...L, enemy: Math.max(0, Math.min(3, (L.enemy ?? 1) + diff - 1)) }, seed: L.seed, diff });
  const r = new Renderer($('view'), g, $('ov')); await r.build(bar); show('hud'); r.resize(innerWidth, innerHeight);
  const hall = g.bldgs('p').find(b => b.d.hall); r.center(hall ? hall.x + hall.d.size / 2 : g.map.pBase.x, hall ? hall.y + hall.d.size / 2 + 2 : g.map.pBase.y);
  const ui = new UI(g, r, { pause: () => pause(true) });
  battle = { g, r, ui, speed: 1, paused: false, last: performance.now() }; $('speed').textContent = '1x'; window.AVA = battle;
  onresize = () => r.resize(innerWidth, innerHeight); if (film) opening(L); requestAnimationFrame(loop); }
// The opening cut scene: one story line per shot, over the real battlefield. Any key, click or the button skips it.
function opening(L) { const r = battle.r, hud = $('hud'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
function end(res) { const g = battle.g, L = st.L, before = record(st.side, st.level)?.time, win = res === 'win', last = st.level === LEVELS[st.side].length - 1, army = st.side === 'army'; leave(); finished(st.side, st.level, win, g.time, g.stats.p.lost);
  show('end'); $('endTitle').textContent = win ? (last ? (army ? 'Victory. The planet is safe.' : 'The gold of Earth is yours.') : 'Victory') : 'Defeat';
  const time = L.goal === 'survive' ? '' : ` Time ${clock(g.time)}${before ? g.time < before ? ', your best yet' : `, best ${clock(before)}` : ''}.`;
  $('endText').textContent = win ? (last ? (army ? 'The Mothership crater is quiet. The general pins the medal on you himself: Captain, now. A true field promotion.' : 'The holds are full and the last fort is silent. Vael looks up. There are other worlds.') : `${L.name} is won. ${g.stats.p.killed} enemies destroyed, ${g.stats.p.lost} lost.`) + time : 'The enemy held. Try a different plan: more workers early, towers at choke points, and the right counter units.';
  $('endNext').style.display = win && !last ? '' : 'none'; $('endRetry').style.display = win ? 'none' : ''; }

$('briefBack').onclick = $('quit').onclick = $('endMap').onclick = home; $('briefGo').onclick = () => { started(st.side, st.level); start(); }; $('endNext').onclick = () => go(st.level + 1); $('endRetry').onclick = () => go(st.level);
$('resume').onclick = () => pause(false); $('menuBtn').onclick = () => pause(true);
$('sndBtn').onclick = () => { const s = battle.ui.snd; s.on = !s.on; localStorage.setItem('ava.sound', s.on ? '1' : '0'); $('sndBtn').textContent = 'Sound: ' + (s.on ? 'on' : 'off'); };
$('speed').onclick = () => { if (!battle) return; battle.speed = battle.speed === 1 ? 2 : 1; $('speed').textContent = battle.speed + 'x'; };
$('fullBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
choices('gfx', localStorage.getItem('ava.gfx') || 'auto', v => battle?.r.setGfx(v));
// browsers keep the last page in memory for the Back button. Let go of the graphics memory anyway, and begin again if the player does come back.
addEventListener('pagehide', () => { const gl = $('view').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

// test hook: jump straight into any battle. The ground is made big enough for all of them.
window.AVAquick = async (side = 'army', i = 0, film = false) => { globalThis.FIELD ||= Math.max(...Object.values(LEVELS).flat().map(l => l.size)); leave(); st.side = side; st.level = i; st.L = await loadLevel(side, i); return start(film); };
if (window.AVASHOT && !ask.has('side')) show('loading'); else if (!LEVELS[st.side] || !open(st.side, st.level)) location.replace('index.html#sides'); else { st.L = await loadLevel(st.side, st.level); brief(); }
