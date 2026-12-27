// Screens and flow: title, pick a side, campaign map, briefing, battle, result.
import { SIDES, CAMPAIGN, UNITS, BUILDINGS } from './data.js';
import { bakeAll, portrait } from './bake.js';
import { Game } from './game.js';
import { Renderer } from './render3d.js';
import { icons } from './render.js';
import { UI } from './ui.js';

const $ = id => document.getElementById(id), show = id => { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); };
const KEY = 'ava.progress', prog = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { army: 0, aliens: 0 }; } catch { return { army: 0, aliens: 0 }; } }, save = p => localStorage.setItem(KEY, JSON.stringify(p));
const st = { side: 'army', level: 0, diff: +(localStorage.getItem('ava.diff') ?? 1) };
let battle = null;

// title art: a few baked units on the title screen
async function titleArt() { const sides = { p: 'army', e: 'aliens' }; const art = await bakeAll(pick(UNITS, ['rifleman', 'tank', 'gunner', 'rocket']), {}, sides); const art2 = await bakeAll(pick(UNITS, ['brute', 'spitter', 'behemoth', 'skitter']), {}, { p: 'aliens', e: 'army' });
  const draw = (id, A, list, flip) => { const cv = $(id), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; let px = 4; list.forEach((k) => { const s = A.units['p:' + k]; if (!s) return; const d = flip ? 6 : 2, w = s.cw > 50 ? 70 : 34; x.drawImage(s.img, s.frames.shoot.c0 * s.cw, d * s.ch, s.cw, s.ch, px + w / 2 - s.ax, 84 - s.ay, s.cw, s.ch); px += w + 8; }); };
  draw('artA', art, ['rifleman', 'gunner', 'rocket', 'tank']); draw('artB', art2, ['skitter', 'spitter', 'brute', 'behemoth'], true); }
const pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]));

function sidePick() { show('sides'); }
function campaign(side) { st.side = side; const P = prog(), list = CAMPAIGN[side], F = SIDES[side]; show('camp'); $('campTitle').textContent = `${F.name} campaign`; $('campBlurb').textContent = F.blurb;
  $('levels').innerHTML = list.map((L, i) => `<button class="lvl ${i > P[side] ? 'locked' : ''} ${i < P[side] ? 'won' : ''}" data-i="${i}"><span>${i + 1}</span><b>${L.name}</b><small>${L.place} · ${L.goal === 'survive' ? `Hold out ${L.time / 60} minutes` : L.goal === 'kill' ? `Destroy the ${BUILDINGS[L.target].name}` : 'Destroy the enemy base'}</small>${i < P[side] ? '<i>Won</i>' : i > P[side] ? '<i>Locked</i>' : ''}</button>`).join('');
  $('levels').onclick = e => { const b = e.target.closest('.lvl'); if (!b || b.classList.contains('locked')) return; brief(+b.dataset.i); }; }
function brief(i) { st.level = i; const L = CAMPAIGN[st.side][i]; show('brief'); $('briefTitle').textContent = `${i + 1}. ${L.name}`; $('briefPlace').textContent = L.place; $('briefText').innerHTML = L.story.map(s => `<p>${s}</p>`).join('');
  $('briefGoal').textContent = L.goal === 'survive' ? `Goal: hold out for ${L.time / 60} minutes.` : L.goal === 'kill' ? `Goal: destroy the enemy ${BUILDINGS[L.target].name}.` : 'Goal: destroy every enemy building.'; }
async function start() { show('loading'); $('loadBar').style.width = '0%'; const L = CAMPAIGN[st.side][st.level]; const sides = { p: st.side, e: st.side === 'army' ? 'aliens' : 'army' };
  const art = await bakeAll(UNITS, BUILDINGS, sides, k => $('loadBar').style.width = Math.round(k * 80) + '%', true); art.icons = icons();
  const seed = 101 + st.level * 17 + (st.side === 'aliens' ? 5 : 0); const g = new Game({ side: st.side, level: { ...L, enemy: Math.max(0, Math.min(3, (L.enemy ?? 1) + st.diff - 1)) }, seed, diff: st.diff });
  show('hud'); const cv = $('view'); const size = () => ({ w: innerWidth, h: innerHeight - $('top').offsetHeight - $('panel').offsetHeight });
  const r = new Renderer(cv, g, art, $('ov')); r.resize(size().w, size().h);
  const hall = g.bldgs('p').find(b => b.d.hall); r.center(hall ? hall.x + hall.d.size / 2 : g.map.pBase.x, hall ? hall.y + hall.d.size / 2 + 2 : g.map.pBase.y);
  const ui = new UI(g, r, art, { w: () => size().w, h: () => size().h, pause: () => pause(true) });
  battle = { g, r, ui, speed: 1, paused: false, last: performance.now() }; window.AVA = battle;
  onresize = () => r.resize(size().w, size().h); requestAnimationFrame(loop); }
function loop(now) { if (!battle) return; const b = battle; const dt = Math.min(0.05, (now - b.last) / 1000); b.last = now;
  if (!b.paused) { const steps = b.speed; for (let i = 0; i < steps; i++) b.g.step(dt); }
  b.ui.update(dt); b.r.draw(b.paused ? 0 : dt, b.ui);
  if (b.g.over && !b.ended) { b.ended = true; setTimeout(() => end(b.g.over), 1200); }
  requestAnimationFrame(loop); }
function pause(on) { if (!battle) return; battle.paused = on; $('pause').classList.toggle('on', on); $('sndBtn').textContent = 'Sound: ' + (battle.ui.snd.on ? 'on' : 'off'); }
function end(res) { const g = battle.g; const L = CAMPAIGN[st.side][st.level]; battle.ui.destroy(); const P = prog(); if (res === 'win' && P[st.side] <= st.level) { P[st.side] = Math.min(CAMPAIGN[st.side].length, st.level + 1); save(P); }
  battle = null; show('end'); const last = st.level === CAMPAIGN[st.side].length - 1; $('endTitle').textContent = res === 'win' ? (last ? (st.side === 'army' ? 'Victory. The planet is safe.' : 'The world belongs to the swarm.') : 'Victory') : 'Defeat';
  $('endText').textContent = res === 'win' ? (last ? (st.side === 'army' ? 'The Mothership crater is quiet. The general pins the medal on you himself: Captain, now. A true field promotion.' : 'One mind. One swarm. One green world.') : `${L.name} is won. ${g.stats.p.killed} enemies destroyed, ${g.stats.p.lost} lost.`) : 'The enemy held. Try a different plan: more workers early, towers at choke points, and the right counter units.';
  $('endNext').style.display = res === 'win' && !last ? '' : 'none'; $('endRetry').style.display = res === 'win' ? 'none' : ''; }

$('btnPlay').onclick = sidePick; $('pickArmy').onclick = () => campaign('army'); $('pickAliens').onclick = () => campaign('aliens');
$('campBack').onclick = sidePick; $('sidesBack').onclick = () => show('title'); $('briefBack').onclick = () => campaign(st.side); $('briefGo').onclick = start;
$('resume').onclick = () => pause(false); $('quit').onclick = () => { if (battle) { battle.ui.destroy(); battle = null; } campaign(st.side); };
$('sndBtn').onclick = () => { const s = battle.ui.snd; s.on = !s.on; localStorage.setItem('ava.sound', s.on ? '1' : '0'); $('sndBtn').textContent = 'Sound: ' + (s.on ? 'on' : 'off'); };
$('speed').onclick = () => { if (!battle) return; battle.speed = battle.speed === 1 ? 2 : 1; $('speed').textContent = battle.speed + 'x'; };
$('menuBtn').onclick = () => pause(true); $('endNext').onclick = () => { brief(st.level + 1); }; $('endRetry').onclick = () => brief(st.level); $('endMap').onclick = () => campaign(st.side);
$('fullBtn').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
for (const b of document.querySelectorAll('[data-diff]')) { b.classList.toggle('on', +b.dataset.diff === st.diff); b.onclick = () => { st.diff = +b.dataset.diff; localStorage.setItem('ava.diff', st.diff); for (const c of document.querySelectorAll('[data-diff]')) c.classList.toggle('on', c === b); }; }
show('title'); titleArt().catch(() => {});
// test hook: jump straight into a level
window.AVAquick = (side = 'army', i = 0) => { st.side = side; st.level = i; return start(); };
