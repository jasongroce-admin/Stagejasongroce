// One battle: briefing, loading, fight, result. The address says which one, as in play.html?side=army&battle=3.
// Only that battle's own file is loaded. Leaving goes to another page, which hands all of the memory back.
import { SIDES, BUILDINGS, UNITS, TECH, OPENS, held } from './data.js';
import { LEVELS, loadLevel } from '../levels/index.js';
import { goalText } from './quest.js';
import { open, started, finished, record, clock, choices, survival, survived } from './progress.js';
import { WAVES } from './perks.js';
import * as mouse from './grab.js';
import { look, sway } from './look.js';
import * as slides from './slides.js';

const $ = id => document.getElementById(id), show = id => { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); };
const ask = new URLSearchParams(location.search), st = { side: ask.get('side') || 'army', level: (+ask.get('battle') || 1) - 1, L: null, surv: ask.get('battle') === 'survival', rand: null };
const go = i => { location.href = `play.html?side=${st.side}&battle=${i + 1}`; }, home = () => { location.href = `index.html#${st.rand ? 'random=' + st.rand.map.code : st.surv ? 'survival' : st.side}`; };
const wild = async side => (await import('../levels/survival.js')).default(side, survival().perks, (Math.random() * 4) | 0);
let battle = null;

// a random map: built here again from the code in the address, so it is the one the player saw. Everything about it is in js/wild.js
async function roll(code) { const [W, P, book] = await Promise.all([import('./wild.js'), import('./wildplan.js'), import('./wildbook.js')]), cfg = W.decode(code) || { ...W.surprise(), seed: W.fresh() }, map = W.make(cfg); st.rand = { W, P, book, map }; st.side = cfg.side; st.L = map.L; slides.PLACE[map.L.place] = map.L.still; }
const stills = () => slides.pick(st.side, st.L.place, st.level);
// what opens for both sides in this battle, when something does
const news = L => { const what = k => UNITS[k] || (OPENS[k] > 6 && BUILDINGS[k]) || TECH[k], list = side => Object.keys(OPENS).filter(k => OPENS[k] === L.battle && !held(k, L.battle) && (UNITS[k] || TECH[k]?.power || OPENS[k] > 6) && what(k).side === side).map(k => what(k).name).join(', '), them = st.side === 'army' ? 'aliens' : 'army'; return list(st.side) ? `<p><b>New for you:</b> ${list(st.side)}.<br><b>New for the enemy:</b> ${list(them)}.</p>` : ''; };
function brief() { const L = st.L; show('brief'); slides.fetchAll(stills()); $('briefPlan').hidden = !st.rand; if (st.rand) st.rand.P.plan($('briefPlan'), st.rand.map);
  if (L.survival) { document.title = 'Survival · Army vs Aliens'; $('briefTitle').textContent = 'Survival'; $('briefPlace').textContent = L.place; $('briefText').innerHTML = `<p>Hold your ${BUILDINGS[SIDES[st.side].hall].name} through ${WAVES} waves. They come from the edges of the map, and every fifth wave brings something big.</p><p>After each wave you pick one of ${L.survival.choice ? 'four' : 'three'} random bonuses. The first wave comes after 1:40.</p><p>Every wave you beat earns a medal for lasting upgrades, also when you lose.</p>`; const b = survival().best[st.side]; $('briefGoal').textContent = b ? `Your best so far: ${b} of ${WAVES} waves.` : `Goal: beat all ${WAVES} waves.`; return; } document.title = `${L.name} · Army vs Aliens`; $('briefTitle').textContent = st.rand ? L.name : `${st.level + 1}. ${L.name}`; $('briefPlace').textContent = L.place; $('briefText').innerHTML = L.story.map(s => `<p>${s}</p>`).join('') + news(L);
  if (L.stages) $('briefGoal').innerHTML = `Your mission, in ${L.stages.length} steps:</p><ol>${L.stages.map(s => `<li>${goalText(L, s, st.side)}</li>`).join('')}</ol>`; else $('briefGoal').textContent = L.goal === 'survive' ? `Goal: hold out for ${L.time / 60} minutes.` : L.goal === 'kill' ? `Goal: destroy the enemy ${BUILDINGS[L.target].name}.` : 'Goal: destroy every enemy building.'; }
async function start(wait = true) { const L = st.L; show('loading'); const pics = wait ? slides.play($('stills'), stills(), { name: L.place, line: L.story[0] || '' }) : null; const bar = k => $('loadBar').style.width = Math.round(k * 100) + '%'; bar(0); $('loadName').textContent = L.name; $('loading').className = `screen on ${st.side}`; $('loadGo').hidden = true; $('loadBar').parentNode.hidden = $('loadWhat').hidden = false; await new Promise(r => setTimeout(r, 30));
  // the ground is made to fit this map, so its size has to be known before the 3D code loads
  globalThis.FIELD ||= L.size; const [{ Game }, { Renderer }, { UI }] = await Promise.all([import('./game.js'), import('./render.js'), import('./ui.js')]);
  const diff = L.diff ?? +(localStorage.getItem('ava.diff') ?? 1), g = new Game({ side: st.side, level: { ...L, enemy: Math.max(0, Math.min(3, (L.enemy ?? 1) + diff - 1)) }, seed: L.seed, diff, luck: (Math.random() * 1e6) | 0 });
  const r = new Renderer($('view'), g, $('ov')); await r.build(bar); $('hud').classList.add('on'); r.resize(innerWidth, innerHeight);
  const hall = g.bldgs('p').find(b => b.d.hall); const at = hall ? { x: hall.x + hall.d.size / 2, y: hall.y + hall.d.size / 2 + 2 } : g.quest?.from || g.map.pBase; r.center(at.x, at.y);
  const ui = new UI(g, r, { pause: () => pause(true), edges: mouse.edges, held: mouse.kept });
  ui.snd.resume(); ui.warmUp(); // the voices load while the battle opens
  if (wait) { await warm(r, ui); await ready(); } pics?.stop(); show('hud');
  r.eased = () => { gfxButtons(); const n = $('note'); n.textContent = 'High graphics is slow on this computer, so the game switched to Low. You can change it in the Menu.'; n.classList.remove('on'); let k = 4; const wait = () => k-- ? requestAnimationFrame(wait) : n.classList.add('on'); wait(); }; // the change itself holds the picture up for a moment, so the note comes after it
  battle = { g, r, ui, speed: 1, paused: false, last: performance.now() }; $('speed').textContent = '1x'; window.AVA = battle;
  onresize = () => r.resize(innerWidth, innerHeight); requestAnimationFrame(loop); }
// The first pictures of a battle take longest, because the graphics card is still getting ready. They are drawn behind the stills.
async function warm(r, ui) { const R = r.E.R, real = R.render, jobs = [];
  // first only ask for the shaders, which the graphics driver can prepare by itself while the stills go on, and wait until it is done
  R.render = (s, c) => { jobs.push(R.compileAsync(s, c).catch(() => 0)); }; try { r.draw(0.016, ui); } finally { R.render = real; } await Promise.race([Promise.all(jobs), new Promise(f => setTimeout(f, 60000))]);
  for (let i = 0; i < 4; i++) { r.draw(0.016, ui); await new Promise(f => setTimeout(f, 60)); } }
// The battle waits, with the stills still changing, until the player is ready. A click or any key starts it.
function ready() { const go = $('loadGo'); $('loadBar').parentNode.hidden = $('loadWhat').hidden = true; go.hidden = false; go.focus();
  return new Promise(done => { const off = new AbortController(), on = e => { if (e.repeat || ['Alt', 'Control', 'Meta', 'Shift', 'Tab'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); off.abort(); mouse.hold(e); done(); }; for (const k of ['keydown', 'click']) addEventListener(k, on, { capture: true, signal: off.signal }); }); }
function leave() { if (!battle) return; battle.ui.destroy(); battle.r.free(); onresize = null; battle = null; window.AVA = null; }
function loop(now) { if (!battle) return; const b = battle; const real = Math.min(0.25, (now - b.last) / 1000), dt = Math.min(0.05, real); b.last = now;
  if (b.r.film) { b.r.draw(dt, b.ui); if (!window.AVASHOT) requestAnimationFrame(loop); return; }
  if (!b.paused) { const n = Math.max(1, Math.ceil(real / 0.05 - 0.001)); for (let i = 0; i < n * b.speed; i++) b.g.step(real / n); } // a slow computer takes several steps, so the battle and the scrolling keep their speed
  mouse.allowScroll(!b.paused && !b.ended); b.ui.still = b.paused; b.ui.update(real); mouse.refresh(); b.r.draw(b.paused ? 0 : dt, b.ui);
  if (b.g.over && !b.ended) { b.ended = true; setTimeout(() => end(b.g.over), 1200); }
  if (!window.AVASHOT) requestAnimationFrame(loop); }
function pause(on, e) { if (!battle) return; if (on) mouse.release(); else mouse.hold(e); battle.paused = on; $('pause').classList.toggle('on', on); holdText(); $('perf').innerHTML = battle.r.report(); vox.value = Math.round(battle.ui.snd.talk.level * 100); voxText(); $('sndBtn').textContent = 'Sound: ' + (battle.ui.snd.on ? 'on' : 'off'); }
function endRun(res) { const g = battle.g, n = g.surv.beaten, { got, record: best } = survived(st.side, n); mouse.release(); mouse.allowScroll(false); leave(); show('end'); $('endTitle').textContent = res === 'win' ? 'You held the valley' : `You beat ${n} ${n === 1 ? 'wave' : 'waves'}`;
  $('endText').textContent = `${res === 'win' ? `All ${WAVES} waves are beaten. ` : `Your ${BUILDINGS[SIDES[st.side].hall].name} fell in wave ${g.surv.wave || 1}. `}${best ? 'That is your best yet. ' : ''}${got ? `You earned ${got} ${got === 1 ? 'medal' : 'medals'}. Spend them on upgrades for your next try.` : 'Beat a wave to earn medals.'} ${g.stats.p.killed} enemies destroyed in ${clock(g.time)}.`; $('endMap').textContent = 'Upgrades'; $('endNext').style.display = 'none'; $('endRetry').style.display = ''; }
function endRandom(res) { const g = battle.g, L = st.L, win = res === 'win', { map, book } = st.rand, best = win && book.won(map.code, g.time); mouse.release(); mouse.allowScroll(false); leave(); show('end'); $('endTitle').textContent = win ? 'Victory' : 'Defeat'; $('endText').textContent = win ? `${L.won} ${g.stats.p.killed} enemies destroyed, ${g.stats.p.lost} lost. ${L.goal === 'survive' ? '' : `Time ${clock(g.time)}${best ? `, best ${clock(Math.min(best, g.time))}` : ''}.`}` : `${g.lostBy || 'The enemy held.'} Play the same map again, or roll a new one with the same switches.`;
  $('endMap').textContent = 'Change the switches'; $('endRetry').textContent = 'Play it again'; $('endNext').textContent = 'New map'; $('endRetry').style.display = $('endNext').style.display = ''; }
function end(res) { if (st.rand) return endRandom(res); if (st.surv) return endRun(res); const g = battle.g, L = st.L, before = record(st.side, st.level)?.time, win = res === 'win', last = st.level === LEVELS[st.side].length - 1, army = st.side === 'army'; mouse.release(); mouse.allowScroll(false); leave(); finished(st.side, st.level, win, g.time, g.stats.p.lost);
  show('end'); $('endTitle').textContent = win ? (last ? (army ? 'Victory. The planet is safe.' : 'The gold of Earth is yours.') : 'Victory') : 'Defeat';
  const time = L.goal === 'survive' ? '' : ` Time ${clock(g.time)}${before ? g.time < before ? ', your best yet' : `, best ${clock(before)}` : ''}.`;
  $('endText').textContent = win ? (L.won || `${L.name} is won.`) + ` ${g.stats.p.killed} enemies destroyed, ${g.stats.p.lost} lost.` + time : g.lostBy ? `${g.lostBy} ${L.squad ? 'Try again: keep everyone together, strike one place at a time, and let the medics work in between.' : 'Try again: more towers and troops before they come, and the right counter units.'}` : 'The enemy held. Try a different plan: more workers early, towers at choke points, and the right counter units.';
  $('endNext').style.display = win && !last ? '' : 'none'; $('endRetry').style.display = win ? 'none' : ''; }

$('briefBack').onclick = $('quit').onclick = $('endMap').onclick = home; $('briefGo').onclick = e => { if (mouse.wanted() && !document.fullscreenElement && localStorage.getItem('ava.full') !== '0') mouse.fullscreen(e); else mouse.hold(e); if (st.rand) st.rand.book.begun(st.rand.map); else if (!st.surv) started(st.side, st.level); start(); }; $('endNext').onclick = () => { if (st.rand) { const c = { ...st.rand.map.cfg, seed: st.rand.W.fresh() }; st.rand.book.keep(c); location.href = `play.html?battle=random&map=${st.rand.W.encode(c)}`; } else go(st.level + 1); }; $('endRetry').onclick = () => { if (st.surv || st.rand) location.reload(); else go(st.level); };
$('resume').onclick = e => pause(false, e);
// Esc takes the mouse out of the game and does what Esc always does here. Leaving the window pauses the battle.
mouse.onLost(focused => { if (!battle || battle.paused || battle.ended || battle.r.film) return; if (focused) battle.ui.key({ key: 'Escape' }, true); else pause(true); });
$('hud').addEventListener('mousedown', e => { if (e.isTrusted && battle && !battle.paused && !battle.ended && e.target.id !== 'menuBtn') mouse.hold(e); }, true);
const MOUSE = { fast: ['locked', 'Mouse: fast'], locked: ['loose', 'Mouse: locked in the game'], loose: ['fast', 'Mouse: free'] }, holdText = () => { $('holdBtn').textContent = MOUSE[mouse.mode()][1]; $('paceRow').hidden = mouse.free() || !mouse.wanted(); }; holdText(); $('holdBtn').onclick = () => { mouse.setMode(MOUSE[mouse.mode()][0]); holdText(); };
let told = false; mouse.onSlip(() => { if (told || !battle || battle.paused || battle.ended || battle.r.film) return; told = true; battle.ui.toast('Your mouse is on the other screen. To keep it in the game, press Esc and set Mouse to locked'); });
 $('menuBtn').onclick = () => pause(true);
$('sndBtn').onclick = () => { const s = battle.ui.snd; s.on = !s.on; localStorage.setItem('ava.sound', s.on ? '1' : '0'); $('sndBtn').textContent = 'Sound: ' + (s.on ? 'on' : 'off'); };
// Unit voices have their own volume. Letting go of the slider plays one, so you hear what you picked.
const vox = $('vox'), voxText = () => { $('voxText').textContent = +vox.value ? vox.value + '%' : 'Off'; vox.style.setProperty('--at', vox.value + '%'); };
vox.oninput = () => { battle.ui.snd.talk.setLevel(vox.value / 100); voxText(); }; vox.onchange = () => battle.ui.snd.talk.say(battle.ui.speaker() || SIDES[st.side].worker, 'select');
vox.onpointerup = () => vox.blur(); vox.onkeydown = e => { if (e.key === 'Escape') { vox.blur(); battle.ui.key({ key: 'Escape' }, true); } };
$('speed').onclick = () => { if (!battle) return; battle.speed = battle.speed === 1 ? 2 : 1; $('speed').textContent = battle.speed + 'x'; };
$('fullBtn').onclick = e => { localStorage.setItem('ava.full', document.fullscreenElement ? '0' : '1'); mouse.fullscreen(e); };
const paceText = () => { $('pace').textContent = `${Math.round(mouse.speed() * 100)}%`; }; paceText(); for (const [id, d] of [['paceDown', -0.25], ['paceUp', 0.25]]) $(id).onclick = () => { mouse.setSpeed(mouse.speed() + d); paceText(); };
const gfxButtons = () => choices('gfx', localStorage.getItem('ava.gfx') || 'auto', v => battle?.r.setGfx(v)); gfxButtons(); choices('men', look(), v => battle?.r.setMen(v)); choices('sway', sway(), v => battle?.r.setSway(v));
// browsers keep the last page in memory for the Back button. Let go of the graphics memory anyway, and begin again if the player does come back.
addEventListener('pagehide', () => { const gl = $('view').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

// test hook: jump straight into any battle. The ground is made big enough for all of them.
window.AVAquick = async (side = 'army', i = 0, film = false) => { globalThis.FIELD ||= Math.max(...Object.values(LEVELS).flat().map(l => l.size)); leave(); st.side = side; st.level = i; st.surv = i === 'survival'; st.L = st.surv ? await wild(side) : await loadLevel(side, i); return start(film); };
if (window.AVASHOT && !ask.has('side') && !ask.has('map')) show('loading'); else if (ask.get('battle') === 'random') { await roll(ask.get('map')); brief(); } else if (st.surv && LEVELS[st.side]) { st.L = await wild(st.side); brief(); } else if (!LEVELS[st.side] || !open(st.side, st.level)) location.replace('index.html#sides'); else { st.L = await loadLevel(st.side, st.level); brief(); }
