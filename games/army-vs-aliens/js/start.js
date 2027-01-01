// The start page: pick a side and a battle, and see what is won. It loads no 3D at all. Each battle is a page of its own, so the browser gives back all of its memory when it ends.
import { SIDES, BUILDINGS } from './data.js';
import { LEVELS } from '../levels/index.js';
import { won, open, record, last, forget, clock, choices, survival, buy } from './progress.js';
import { PERKS, WAVES } from './perks.js';
import { look, sway } from './look.js';

const $ = id => document.getElementById(id), show = id => { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); };
const play = (side, i) => { location.href = `play.html?side=${side}&battle=${i + 1}`; };
let side = 'army', sure = false;

function title() { show('title'); const l = last(), i = l ? Math.min(l.i === won(l.side) - 1 ? l.i + 1 : l.i, LEVELS[l.side].length - 1) : 0; $('btnOn').style.display = l ? '' : 'none'; $('btnPlay').classList.toggle('big', !l); $('btnPlay').textContent = l ? 'Choose a battle' : 'Play'; if (l) { $('btnOn').textContent = `Continue: ${LEVELS[l.side][i].name}`; $('btnOn').onclick = () => play(l.side, i); } }
function sides() { show('sides'); for (const e of document.querySelectorAll('[data-done]')) { const s = e.dataset.done, n = won(s), N = LEVELS[s].length; e.innerHTML = `<i><u style="width:${n / N * 100}%"></u></i>${n} of ${N} battles won`; } }
function campaign(s) { side = s; sure = false; const F = SIDES[s], n = won(s); show('camp'); $('campTitle').textContent = `${F.name} campaign`; $('campBlurb').textContent = F.blurb; $('wipe').textContent = 'Start this campaign over'; $('wipe').style.display = n ? '' : 'none';
  $('levels').innerHTML = LEVELS[s].map((L, i) => { const r = record(s, i), ok = open(s, i); return `<button class="lvl ${ok ? '' : 'locked'} ${i < n ? 'won' : ''}" data-i="${i}" ${ok ? '' : 'disabled'}><span>${i + 1}</span><b>${L.name}</b><small>${L.place} · ${L.note ? L.note : L.stages ? `Mission in ${L.stages} steps` : L.goal === 'survive' ? `Hold out ${L.time / 60} minutes` : L.goal === 'kill' ? `Destroy the ${BUILDINGS[L.target].name}` : 'Destroy the enemy base'}</small><i>${i < n ? `Won${r?.time ? ` · best ${clock(r.time)}` : ''}` : !ok ? 'Locked' : r?.tries ? 'Not won yet' : 'Next'}</i></button>`; }).join(''); }
function surv() { const s = survival(); show('surv'); $('medals').textContent = `${s.medals} ${s.medals === 1 ? 'medal' : 'medals'}`; for (const e of document.querySelectorAll('[data-best]')) { const b = s.best[e.dataset.best]; e.textContent = b ? `Best: ${b} of ${WAVES} waves` : 'Not tried yet'; }
  $('perks').innerHTML = Object.entries(PERKS).map(([k, p]) => { const n = s.perks[k] || 0, c = p.cost[n]; return `<button class="lvl perk ${n ? 'won' : ''}" data-perk="${k}" ${c === undefined || s.medals < c ? 'disabled' : ''}><span>${p.cost.map((_, i) => `<u class="${i < n ? 'on' : ''}"></u>`).join('')}</span><b>${p.name}</b><small>${p.desc}</small><i>${c === undefined ? 'Complete' : `${c} medals`}</i></button>`; }).join(''); }
// the address says which screen is open, so Back in the browser works and a battle can return to its campaign
function route() { const h = location.hash.slice(1); if (LEVELS[h]) campaign(h); else if (h === 'sides') sides(); else if (h === 'survival') surv(); else if (h === 'random' || h.startsWith('random=')) { show('random'); import('./wildmenu.js').then(m => m.open(h.slice(7))); } else title(); }

$('btnWild').onclick = () => { location.hash = 'random'; }; $('btnSurv').onclick = () => { location.hash = 'survival'; }; $('survBack').onclick = () => { location.hash = ''; }; $('perks').onclick = e => { const b = e.target.closest('[data-perk]'); if (b && buy(b.dataset.perk)) surv(); };
for (const b of document.querySelectorAll('[data-surv]')) b.onclick = () => { location.href = `play.html?side=${b.dataset.surv}&battle=survival`; };
$('btnPlay').onclick = () => { location.hash = 'sides'; }; $('pickArmy').onclick = () => { location.hash = 'army'; }; $('pickAliens').onclick = () => { location.hash = 'aliens'; };
$('campBack').onclick = () => { location.hash = 'sides'; }; $('sidesBack').onclick = () => { location.hash = ''; };
$('levels').onclick = e => { const b = e.target.closest('.lvl'); if (b) play(side, +b.dataset.i); };
$('wipe').onclick = () => { if (!sure) { sure = true; $('wipe').textContent = 'Click again to forget every win'; return; } forget(side); campaign(side); };
choices('diff', localStorage.getItem('ava.diff') ?? '1'); choices('gfx', localStorage.getItem('ava.gfx') || 'auto'); choices('men', look()); choices('sway', sway());
addEventListener('hashchange', route); addEventListener('pageshow', route); route();
