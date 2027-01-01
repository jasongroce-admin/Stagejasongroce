// The setup screen for a random map: switches on one side, a plan of the map on the other. Every change builds the map again, so what you see is what you play.
import { LANDS, SKIES, FEATS, FORCES, GOALS, SIZES, SUPPLY, FOES, STARTS, nameOf, plain, surprise, fresh, encode, decode, make } from './wild.js';
import { plan } from './wildplan.js';
import { played, keep, kept } from './wildbook.js';
import { clock } from './progress.js';

const $ = id => document.getElementById(id), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let cfg = null, map = null, due = 0;

// one answer out of a few, or any number of switches that are on or off
const one = (k, title, L) => ({ k, title, L }), many = (k, title, L, note) => ({ k, title, L, many: true, note });
const GROUPS = [one('side', 'Your side', [{ v: 'army', name: 'The Army' }, { v: 'aliens', name: 'The Collectors' }]), one('goal', 'Goal', GOALS), one('size', 'Map size', SIZES),
  many('lands', 'Land', LANDS, 'Each map picks one that is on'), many('skies', 'Light and weather', SKIES, 'Each map picks one that is on'), many('feats', 'On the map', FEATS), many('forces', 'Both sides may use', FORCES),
  one('start', 'Both sides start with', STARTS), one('supply', 'Supplies', SUPPLY), one('foe', 'Enemy', FOES)];
const WORD = { lands: 'kind of land', skies: 'kind of weather' };

function draw() { $('wildSet').innerHTML = GROUPS.map(g => `<fieldset data-k="${g.k}"><legend>${g.title}${g.note ? `<small>${g.note}</small>` : ''}</legend><div>${g.L.map((o, i) => { const on = g.many ? cfg[g.k] >> i & 1 : cfg[g.k] === (o.v ?? i), dim = o.needs && !(cfg[g.k] >> g.L.findIndex(q => q.key === o.needs) & 1); return `<button type="button" data-i="${i}" class="${g.many ? 'sw' : 'op'}${on ? ' on' : ''}" aria-pressed="${!!on}"${dim ? ' disabled' : ''}>${nameOf(o, cfg.side)}</button>`; }).join('')}</div></fieldset>`).join('') + shelf(); }
// maps played before, newest first
function shelf() { const L = played(); return L.length ? `<fieldset id="wildShelf"><legend>Maps you played</legend>${L.map(p => `<button type="button" class="old" data-code="${esc(p.code)}"><b>${esc(p.name)}</b><small>${esc(p.place)}</small><i class="${p.won ? 'won' : ''}">${p.won ? `Won in ${clock(p.won)}` : 'Not won yet'}</i></button>`).join('')}</fieldset>` : ''; }
const say = (t, bad) => { $('wildSay').textContent = t; $('wildSay').className = bad ? 'bad' : ''; };

// the page gets to show the pressed switch first, then the map is built
function build(wait = 30) { clearTimeout(due); keep(cfg); $('wildPic').classList.add('wait'); $('wildGo').disabled = true; due = setTimeout(() => { try { map = make(cfg); } catch (e) { console.warn(e); cfg.seed = fresh(); return build(0); }
  plan($('wildCv'), map); $('wildPic').classList.remove('wait'); $('wildGo').disabled = false; $('wildName').textContent = map.L.name; $('wildPlace').textContent = map.L.place; $('wildGoal').innerHTML = `<b>Goal:</b> ${esc(goalLine())}`; $('wildFacts').textContent = map.facts.join(' · '); $('wildCode').value = map.code; $('wildCv').setAttribute('aria-label', `Plan of ${map.L.name}. ${map.L.place}. ${map.facts.join(', ')}.`);
  $('wildKey').innerHTML = `<span><i class="sq you"></i>You</span><span><i class="sq foe"></i>Enemy</span><span><i class="dot ${cfg.side}"></i>${cfg.side === 'army' ? 'Oil' : 'Gold'}</span>${map.g.live.some(b => b.d?.site) ? '<span><i class="dia"></i>Place to capture</span>' : ''}${map.L.camps ? '<span><i class="ring"></i>Outpost</span>' : ''}`; history.replaceState(null, '', `#random=${map.code}`); }, wait); }
function goalLine() { const g = nameOf(GOALS[map.goal], cfg.side).toLowerCase(); return (map.goal === 3 ? `hold out for ${map.L.time / 60} minutes` : map.goal === 4 ? 'clear three outposts, then strike their main building' : g).replace(/^./, c => c.toUpperCase()).replace('ark', 'Ark').replace('command post', 'Command Post'); }

/** Shows the screen. code: a map to start with, as in the address or a link from a friend. */
export function open(code) { const c = code && decode(decodeURIComponent(code)); cfg = c || kept() || plain(); if (!c) cfg.seed = fresh(); say(code && !c ? 'That code has a typing mistake in it, so here is a new map.' : '', true); draw(); build(); $('random').scrollTop = 0; }

$('wildSet').onclick = e => { const old = e.target.closest('[data-code]'); if (old) { open(old.dataset.code); return; } const b = e.target.closest('button[data-i]'); if (!b) return; const g = GROUPS.find(g => g.k === b.closest('fieldset').dataset.k), i = +b.dataset.i;
  if (g.many) { const v = cfg[g.k] ^ 1 << i; if (!v && WORD[g.k]) { say(`Leave at least one ${WORD[g.k]} on.`, true); return; } cfg[g.k] = v; } else cfg[g.k] = g.L[i].v ?? i; say(''); const at = [g.k, i]; draw(); document.querySelector(`[data-k="${at[0]}"] [data-i="${at[1]}"]`)?.focus({ preventScroll: true }); build(); };
$('wildNew').onclick = () => { cfg.seed = fresh(); say(''); build(); };
$('wildAny').onclick = () => { cfg = surprise(); say('Every switch was thrown at random.'); draw(); build(); };
$('wildGo').onclick = () => { if (map) location.href = `play.html?battle=random&map=${map.code}`; };
$('wildBack').onclick = () => { location.hash = ''; };
$('wildCodeRow').onsubmit = e => { e.preventDefault(); const c = decode($('wildCode').value); if (!c) { say('That is not a map code. Check it for typing mistakes.', true); return; } cfg = c; say('Map loaded.'); draw(); build(); };
$('wildCopy').onclick = async () => { try { await navigator.clipboard.writeText(map.code); say('Copied. Send it to a friend and they get the same map.'); } catch { $('wildCode').select(); say('Press Ctrl+C to copy the code.'); } };
$('wildCode').onfocus = () => $('wildCode').select();
