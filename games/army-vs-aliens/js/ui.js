// Mouse, keyboard, the command panels, hints and sound.
import { RECIPES, mix } from './sounds.js';
import { Voices, pack } from './voices.js';
import { UNITS, BUILDINGS, TECH, SIDES, BUILD_MENU, POWERS, PORTAL, RANKS, MINE, rankName } from './data.js';
import { cx, cy, hidden } from './game.js';
import { picture } from './engine.js';
import { doing } from './hunt.js';
import { goalText } from './quest.js';
import { WAVES } from './perks.js';
import { layMines, minesLeft, jobName, wrecksNear, captureWhy } from './tricks.js';

const $ = id => document.getElementById(id);
const fmt = (c, fac) => { const r = SIDES[fac].resIcon; return ['a', 'b', 'c'].filter(k => c[k]).map(k => `<i class="ic ${r[k]}"></i>${c[k]}`).join(' '); };

// line icons for orders, drawn as crisp vectors
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
// pictures for the survival bonuses that have no unit of their own
const BONUS = { drop: svg('<path d="M3 9a9 6 0 0 1 18 0zM3 9l6 7M21 9l-6 7M12 9v7M8 16h8v5H8z"/>'), aim: svg('<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'), heavy: svg('<path d="M3 17h18l-2 3H5zM6 17v-4h9v4M15 14h7M8 13v-2h5v2"/>'), eyes: svg('<path d="M8 21 10 9h4l2 12M7 9h10V5H7zM9 5l3-3 3 3M9.500 15h5"/>'), tough: svg('<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z"/>'), thick: svg('<path d="M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>'), dress: svg('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'), mend: svg('<path d="M14 6a4 4 0 0 1 5-3l-2 3 2 2 3-1a4 4 0 0 1-6 4L8 20l-4-4 9-8z"/>'), hands: svg('<path d="M4 9h16l-2 11H6zM8 9a4 4 0 0 1 8 0M12 12v5M9.500 14.500h5"/>'), fast: svg('<circle cx="12" cy="13" r="8"/><path d="M12 13V8M12 13l3 2M9 2h6"/>'), march: svg('<path d="m4 5 6 7-6 7M12 5l6 7-6 7"/>'), room: svg('<path d="M2 20 12 5l10 15zM12 5v15M9 20l3-5 3 5"/>'), vets: svg('<path d="m5 10 7-5 7 5M5 15l7-5 7 5M5 20l7-5 7 5"/>') };
const I = { mine: '<path d="M5 15a7 5 0 0 1 14 0zM3 18h18M12 10V6M7 11 5 8M17 11l2-3"/>', hunt: '<path d="M20 3c-6 2-10 6-12.500 10.500l3 3C15 14 18.500 9.500 20 3zM9 15l-5 5M6 13l5 5"/>', amove: '<path d="M4 20 15 9M12 4h8v8M20 4 11 13M5 14l5 5"/>', stop: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8 12h8"/>', hold: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>', recycle: '<path d="M9 5l3-2 3 2 2.500 4.300M19.500 7l-2 2.300-3-.8M20 14l1 2.500-2 3h-5M16 17l-2 2.500 2 2.500M8 19.500H5l-2-3L5.500 12M2.500 12.500l3-.8.9 3"/>', rally: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>', wedge: '<path d="M12 4v0M8 10v0M16 10v0M4 16v0M20 16v0"/>', line: '<path d="M3 12v0M8 12v0M12.500 12v0M17 12v0M21 12v0"/>', flankL: '<path d="M18 20C6 20 4 12 6 5M3 8l3-4 4 3"/>', flankR: '<path d="M6 20c12 0 14-8 12-15M21 8l-3-4-4 3"/>', box: '<path d="M7 7v0M12 7v0M17 7v0M7 12v0M12 12v0M17 12v0M7 17v0M12 17v0M17 17v0"/>', build: '<path d="M14 4l6 6-3 3-6-6zM12.500 8.500 4 17l3 3 8.500-8.500"/>', load: '<path d="M3 9h12v9H3zM15 12h4l2 3v3h-6M9 2v6M6 5l3 3 3-3"/><circle cx="7" cy="19" r="1.500"/><circle cx="17" cy="19" r="1.500"/>', drop: '<path d="M12 21s6-6 6-11a6 6 0 0 0-12 0c0 5 6 11 6 11z"/><circle cx="12" cy="10" r="2"/>', portal: '<ellipse cx="12" cy="12" rx="6" ry="9"/><ellipse cx="12" cy="12" rx="2.500" ry="5"/>', route: '<path d="M4 19l5-9 6 5 5-10"/><circle cx="4" cy="19" r="1.500"/><circle cx="20" cy="5" r="1.500"/>', loop: '<path d="M4 12a8 8 0 0 1 14-5M18 3v4h-4M20 12a8 8 0 0 1-14 5M6 21v-4h4"/>', home: '<path d="M3 20h18M12 3v11M7 10l5 5 5-5"/>', unload: '<path d="M4 4h16v7M4 4v16h7M12 12l8 8M20 13v7h-7"/>', main: '<path d="M10 5l-6 7 6 7M4 12h16"/>', power: '<path d="M12 2v7M12 15v7M2 12h7M15 12h7"/><circle cx="12" cy="12" r="6"/>', army: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.500"/><path d="M2 20c0-5 3-7 6-7s6 2 6 7M15 14c4-1 7 1 7 5"/>', idle: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>', tech: '<path d="M12 3v18M5 10l7-7 7 7M5 17l7-7 7 7"/>' };
const icon = c => { const [k, a] = c.split(':'); return `<svg viewBox="0 0 24 24" class="${['wedge', 'line', 'box'].includes(a) ? 'dots' : ''}">${I[k === 'power' ? 'power' : k === 'train' ? 'tech' : a] || I.tech}</svg>`; };

// how high above the ground an aircraft is drawn, so that it can be clicked where it is seen
const high = e => e.v?.alt ?? 10.5;

export class UI {
  constructor(game, rend, opts) {
    // every listener goes away with the battle
    const off = this.off = new AbortController(), addEventListener = (k, f, o = {}) => window.addEventListener(k, f, { ...o, signal: off.signal });
    this.g = game; this.r = rend; this.opts = opts; this.fac = game.fac.p; this.mouse = { x: 0, y: 0, in: false }; this.keys = {}; this.drag = null; this.mode = null; this.place = null; this.menu = 'main';
    this.snd = new Sound(); this.hintI = 0; this.hidden = false; this.gathered = { a: 0, b: 0, c: 0 }; this.toasts = []; this.alertT = 0; this.portraits = {};
    const cv = rend.cv; const P = this.P = e => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    cv.addEventListener('contextmenu', e => e.preventDefault(), { signal: off.signal });
    cv.addEventListener('mousedown', e => this.down(e), { signal: off.signal }); addEventListener('mouseup', e => this.up(e)); addEventListener('mousemove', e => this.move(e));
    cv.addEventListener('wheel', e => { e.preventDefault(); if (e.shiftKey) { this.spin((e.deltaY || e.deltaX) < 0 ? 0.2 : -0.2); return; } this.zoom(e.deltaY < 0 ? 1 : -1, P(e)); }, { passive: false, signal: off.signal });
    document.addEventListener('mouseleave', () => this.mouse.in = false, { signal: off.signal }); document.addEventListener('mouseenter', () => this.mouse.in = true, { signal: off.signal });
    this.kd = e => this.key(e, true); this.ku = e => this.key(e, false); addEventListener('keydown', this.kd); addEventListener('keyup', this.ku); addEventListener('blur', () => { this.keys = {}; this.turning = 0; });
    // turn the view: hold a button by the small map, or [ and ]
    $('turn').onmousedown = e => { const b = e.target.closest('button'); if (!b || e.button) return; e.preventDefault(); this.startTurn(+b.dataset.turn); }; addEventListener('mouseup', () => this.turning = 0);
    $('cmds').onclick = e => { const b = e.target.closest('button[data-c]'); if (b && !b.classList.contains('off')) this.cmd(b.dataset.c); else if (b) this.toast(b.dataset.why || 'Not ready'); };
    $('cmds').onmouseover = e => { const b = e.target.closest('button[data-c]'); this.tip(b); }; $('cmds').onmouseout = () => this.tip(null);
    $('cards').onclick = e => { const c = e.target.closest('[data-id]'); if (!c) return; const u = this.g.get(+c.dataset.id); if (!u) return; if (e.shiftKey) this.g.sel = this.g.sel.filter(s => s !== u); else if (e.ctrlKey) this.g.sel = this.g.sel.filter(s => s.type === u.type); else { this.g.sel = [u]; this.greet(); } this.dirty = 1; };
    $('queue').onclick = e => { const c = e.target.closest('[data-q]'); if (!c) return; const b = this.g.sel[0]; if (b) { this.g.cancel(b, +c.dataset.q); this.dirty = 1; } };
    const mm = $('mini'); const mmGo = e => { const b = mm.getBoundingClientRect(), k = this.g.map.n / b.width; const tx = (e.clientX - b.left) * k, ty = (e.clientY - b.top) * k; if (e.button === 2) { if (this.mine().length) { this.g.order(this.mine(), 'move', { x: tx, y: ty }); this.voice('move'); } } else this.r.center(tx, ty); };
    mm.onmousedown = e => { mmGo(e); this.mmDrag = e.button === 0; }; mm.oncontextmenu = e => e.preventDefault(); addEventListener('mousemove', e => { if (this.mmDrag) mmGo(e); }); addEventListener('mouseup', () => this.mmDrag = false);
    $('hintGo').onclick = () => { const h = this.curHint; if (h?.at) { const p = h.at(); if (p) this.r.center(p.x, p.y); } }; $('hintHide').onclick = () => { this.hidden = !this.hidden; this.hintT = 0; };
    game.hooks.sound = (k, e) => this.sound(k, e); game.hooks.mark = (x, y, k) => this.r.marks.push({ x, y, k, t: 0 }); game.hooks.toast = (side, t) => { if (side === 'p') this.toast(t); };
    game.hooks.gain = (u, c) => { if (u.side !== 'p') return; if (!c.found) this.gathered[c.k] += c.n; if (this.onScreen(u)) this.r.floats.push({ x: u.x, y: u.y, s: '+' + c.n, c: { a: '#ffd98a', b: '#d9c08e', c: '#8fdcff' }[c.k], t: 0 }); };
    game.hooks.attacked = e => { if (this.alertT > 0) return; this.alertT = 8; this.lastAlert = { x: cx(e), y: cy(e) }; this.toast(`${e.cls === 'bldg' ? 'Your base is' : 'Your troops are'} under attack! Press Space to look`, 'bad'); this.snd.play('alarm'); };
    game.hooks.built = b => { if (b.side === 'p') { this.toast(`${b.d.name} is ready`); this.snd.talk.work(b.type, this.fac); this.dirty = 1; } };
    game.hooks.trained = u => { if (u.side === 'p') { if (!this.snd.talk.say(pack(u), 'ready')) this.snd.talk.work(UNITS[u.type].from, this.fac); this.dirty = 1; } };
    game.hooks.levelUp = (s, l) => { if (s === 'p') { this.toast(`${BUILDINGS[SIDES[this.fac].hall].name} upgraded: ${SIDES[this.fac].levels[l - 1]}. New buildings and units unlocked`, 'good'); this.snd.talk.work(SIDES[this.fac].hall, this.fac); this.dirty = 1; } };
    game.hooks.researched = (s, k) => { if (s === 'p' && !TECH[k].level) { this.toast(`${TECH[k].name} done`, 'good'); this.snd.talk.work(TECH[k].at, this.fac); this.dirty = 1; } };
    game.hooks.captured = (b, from) => { const n = b.d.name; if (b.side === 'p') { this.toast(b.d.site ? `You hold the ${n}. ${b.d.pays ? 'It pays you as long as you keep it' : b.d.cures ? 'Troops beside it heal' : 'You can see far from here'}` : `${n} captured! It works for you now`, 'good'); this.snd.talk.work(b.type, this.fac); } else if (from === 'p') { this.toast(b.side === 'n' ? `The ${n} is shot up. Nobody holds it now` : `The enemy took your ${n}!`, 'bad'); this.lastAlert = { x: cx(b), y: cy(b) }; } this.dirty = 1; };
    $('nextWave').onclick = () => game.surv?.now(); $('picks').onclick = e => { const b = e.target.closest('[data-pick]'); if (b) this.pickBonus(+b.dataset.pick); };
    game.hooks.surge = (n, boss, from) => { this.banner(`Wave ${n} of ${WAVES}`, boss ? 'Something big is coming' : 'Here they come', `From the ${from}`); this.lastAlert = { x: game.surv.from[0].x, y: game.surv.from[0].y }; this.snd.play('alarm'); };
    game.hooks.choose = list => { const V = game.surv; $('picks').innerHTML = `<h2>Wave ${V.wave} beaten</h2><p>Pick a bonus for the rest of this try.</p><div class="deck">${list.map((c, i) => `<button data-pick="${i}"><span class="hk">${i + 1}</span>${c.unit ? `<img src="${this.img('u:' + c.unit)}" alt="">` : `<i>${BONUS[c.key] || ''}</i>`}<b>${c.name}</b><small>${c.desc}</small>${c.had ? `<em>Taken ${c.had === 1 ? 'once' : c.had + ' times'}</em>` : ''}</button>`).join('')}</div>`; $('picks').classList.add('on'); this.place = null; this.mode = null; this.snd.play('levelup'); };
    game.hooks.stage = (i, s) => { this.banner(`Step ${i + 1} of ${game.quest.list.length}`, goalText(game.L, s, this.fac), s.say || ''); this.snd.play('levelup'); this.dirty = 1; };
    game.hooks.spotted = (m, u) => { if (u.side === 'p') { this.toast(`${u.d.name} spotted a mine. Right-click it with a worker to dig it out`, 'good'); this.r.marks.push({ x: m.x, y: m.y, k: 'attack', t: 0 }); } };
    game.hooks.hunted = (u, v) => { if (u.side !== 'p') return; this.r.floats.push({ x: u.x, y: u.y, s: `${v.d.name} ambushed`, c: '#ffd24a', t: 0 }); this.dirty = 1; if (!this.hunted || performance.now() - this.hunted > 45000) { this.hunted = performance.now(); this.toast(`Your ${u.d.name} took out a ${v.d.name} and is slipping away`, 'good'); } };
    game.hooks.rank = u => { if (u.side !== 'p') return; this.r.floats.push({ x: u.x, y: u.y, s: rankName(u), c: '#ffd24a', t: 0 }); this.dirty = 1; if (!this.ranked) { this.ranked = 1; this.toast(`${u.d.name} promoted to ${rankName(u)}! Troops that fight and survive hit harder and last longer`, 'good'); } else if (u.rank === 3) this.toast(`${u.d.name} reached the top rank: ${rankName(u)}`, 'good'); if (this.onScreen(u)) this.snd.play('ready'); };
    game.hooks.wave = (n, t) => { if (t) { this.lastAlert = { x: cx(t), y: cy(t) }; } this.toast(n < 0 ? 'More enemies are coming in from the edge of the map' : 'Scouts report an enemy attack heading your way', 'bad'); };
    game.hooks.portal = p => { if (p.side === 'p') this.ported = 1; if (p.side !== 'p') { this.lastAlert = { x: p.b.x, y: p.b.y }; if (game.map.explored('p', p.b.x, p.b.y)) { this.toast('A portal is opening! Press Space to look', 'bad'); this.snd.play('alarm'); } } };
    this.panelT = 0; this.mmT = 0; this.dirty = 1;
  }
  destroy() { this.off.abort(); }
  mine() { return this.g.sel.filter(u => u.side === 'p' && u.cls === 'unit' && this.g.alive(u)); }
  onScreen(e) { const r = this.r, p = r.toScreen(cx(e), cy(e), 1); return p.z < 1 && p.x > -30 && p.x < r.W + 30 && p.y > -30 && p.y < r.H + 30; }
  zoom(d) { const r = this.r; r.cam.dist *= d > 0 ? 0.86 : 1.16; r.clampCam(); }
  // ---------- picking: what is under the mouse, judged on screen ----------
  // A unit is as tall as it looks: anywhere from the feet to the head counts, with some room around it. For a left click the player's
  // own units come first (own), because that is what a player almost always wants to pick.
  pick(px, py, own) { const g = this.g, w = this.r.toWorld(px, py); let best = null, bd = 1;
    for (const e of g.ents) { if (e.gone && !e.stump || e.dead || e.inside0) continue; if (e.side === 'e' && e.cls === 'unit' && (!g.map.seen('p', e.x, e.y) || hidden(e))) continue; if (e.cls !== 'unit' && !g.map.explored('p', e.x + 0.5, e.y + 0.5) && e.side !== 'p') continue;
      if (e.cls === 'unit') { const [a, b, rr] = this.body(e), X = b.x - a.x, Y = b.y - a.y, t = Math.max(0, Math.min(1, ((px - a.x) * X + (py - a.y) * Y) / (X * X + Y * Y || 1))), d = Math.hypot(px - a.x - X * t, py - a.y - Y * t) / rr * (own && e.side === 'p' ? 0.6 : 1); if (d < bd && Math.hypot(px - a.x - X * t, py - a.y - Y * t) < rr) { bd = d; best = e; } }
      else { const s = e.cls === 'bldg' ? e.d.size : e.size; if (w.x >= e.x - 0.2 && w.x < e.x + s + 0.2 && w.y >= e.y - 0.4 && w.y < e.y + s + 0.2) { const d = e.cls === 'node' ? 0.95 : 0.8; if (d < bd) { bd = d; best = e; } } } }
    return best; }
  /** Feet and head of a unit on the screen, and how close to that line counts as on it. */
  body(e, x = e.x, y = e.y) { const r = this.r, k = 62 / (r.sd || r.cam.dist), big = e.type === 'giant' ? 2 : e.big || e.air ? 1 : 0, up = e.air ? high(e) : 0; return [r.toScreen(x, y, up ? up - 0.6 : 0.2), r.toScreen(x, y, up ? up + 0.8 : [1.8, 2.6, 8][big]), [14, 32, 42][big] * k + 9]; }
  // ---------- the selection box ----------
  // Troops keep walking while a box is drawn. Where each one has been since the button went down is noted, so a unit that the box was
  // drawn over is picked even when it has just walked out of it.
  track(d) { for (const u of this.g.units('p')) { if (u.inside0) continue; const t = d.trail.get(u), l = t?.[t.length - 1]; if (!t) d.trail.set(u, [{ x: u.x, y: u.y }]); else if (Math.hypot(u.x - l.x, u.y - l.y) > 0.3) t.push({ x: u.x, y: u.y }); } }
  boxed(d) { const M = 7, x0 = Math.min(d.x, d.x1) - M, x1 = Math.max(d.x, d.x1) + M, y0 = Math.min(d.y, d.y1) - M, y1 = Math.max(d.y, d.y1) + M;
    const at = (u, x, y) => { const [a, b] = this.body(u, x, y); return Math.max(a.x, b.x) >= x0 && Math.min(a.x, b.x) <= x1 && Math.max(a.y, b.y) >= y0 && Math.min(a.y, b.y) <= y1 && a.z < 1; };
    const us = this.g.units('p').filter(u => !u.inside0 && (at(u, u.x, u.y) || d.trail.get(u)?.some(p => at(u, p.x, p.y)))); return us.some(u => !u.d.worker) ? us.filter(u => !u.d.worker) : us; }
  down(e) { const p = this.P(e); this.snd.resume(); const g = this.g;
    if (e.button === 1) { this.pan = { x: e.clientX, y: e.clientY, cx: this.r.cam.x, cy: this.r.cam.y, turn: e.shiftKey }; e.preventDefault(); return; }
    if (this.place) { if (e.button === 2) { this.place = null; return; } if (e.button === 0) { this.tryPlace(p, e.shiftKey); return; } }
    if (this.mode && e.button === 0) { const w = this.r.toWorld(p.x, p.y), t = this.pick(p.x, p.y);
      if (this.mode === 'amove') { if (t && t.side === 'e') g.order(this.mine(), 'attack', null, t); else g.order(this.mine(), 'amove', w, null, e.shiftKey); this.voice('attack'); }
      else if (this.mode === 'route') { this.route.push({ x: w.x, y: w.y }); this.r.marks.push({ x: w.x, y: w.y, k: 'move', t: 0 }); return; }
      else if (this.mode === 'drop') { for (const c of this.carriers()) g.unload(c, w); this.r.marks.push({ x: w.x, y: w.y, k: 'move', t: 0 }); this.voice('move'); }
      else if (this.mode === 'mine') { const no = layMines(g, this.mine(), w); if (no) { this.toast(no); this.snd.play('no'); } else { this.r.marks.push({ x: w.x, y: w.y, k: 'attack', t: 0 }); this.voice('work'); } return; }
      else if (this.mode === 'hunt') { g.hunt(this.mine(), w); this.r.marks.push({ x: w.x, y: w.y, k: 'attack', t: 0 }); this.voice('attack'); }
      else if (this.mode === 'portal') { const u = this.opener(), no = u ? g.openPortal(u, w.x, w.y, this.mine()) : 'Your Nordic is gone'; if (no) { this.toast(no); this.snd.play('no'); return; } this.toast('Opening a portal. The selected troops go through when it is ready', 'good'); }
      else if (this.mode === 'rally') { for (const b of g.sel.filter(b => b.cls === 'bldg' && b.side === 'p')) b.rally = t && t.cls === 'node' ? { x: cx(t), y: cy(t), node: t } : { x: w.x, y: w.y }; this.r.marks.push({ x: w.x, y: w.y, k: 'move', t: 0 }); }
      else if (this.mode === 'power') { if (g.map.seen('p', w.x, w.y)) { if (!g.power('p', w.x, w.y)) this.toast('Not ready yet'); } else { this.toast('You can only strike where you can see'); return; } }
      if (!e.shiftKey || this.mode !== 'amove') this.mode = null; return; }
    if (this.mode === 'route' && e.button === 2) { const w = this.r.toWorld(p.x, p.y); this.route.push({ x: w.x, y: w.y }); this.sendRoute(); return; }
    if (this.mode && e.button === 2) { this.mode = null; return; }
    if (e.button === 0) { this.drag = { x: p.x, y: p.y, x1: p.x, y1: p.y, shift: e.shiftKey, hit: this.pick(p.x, p.y, true), t: performance.now(), trail: new Map() }; this.track(this.drag); }
    if (e.button === 2) this.rightClick(p, e.shiftKey); }
  rightClick(p, shift) { const g = this.g, us = this.mine(); const w = this.r.toWorld(p.x, p.y);
    const bs = g.sel.filter(b => b.cls === 'bldg' && b.side === 'p' && b.d.trains); if (!us.length && bs.length) { const t = this.pick(p.x, p.y); for (const b of bs) b.rally = t && t.cls === 'node' ? { x: cx(t), y: cy(t), node: t } : { x: w.x, y: w.y }; this.r.marks.push({ x: w.x, y: w.y, k: 'move', t: 0 }); this.toast('Rally point set'); return; }
    if (!us.length) return; let t = this.pick(p.x, p.y); const digs = us.some(u => u.d.worker);
    if (digs && !t) { const m = g.mines.find(m => m.side === 'e' && m.spot && Math.hypot(m.x - w.x, m.y - w.y) < 0.9); if (m) { const q = us.filter(u => u.d.worker).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; q.order = { t: 'defuse', e: m }; q.target = null; g.go(q, m.x, m.y); this.voice('work'); return; } }
    if (digs && (!t || t.kind === 'tree')) { const s = wrecksNear(g, w.x, w.y, 1.6)[0]; if (s && g.map.explored('p', s.x, s.y)) { g.order(us, 'move', w, s); this.voice('work'); return; } }
    if (t && t.side === 'n' && t.cls === 'bldg') { g.order(us, 'move', w, t); this.r.marks.push({ x: cx(t), y: t.y + t.d.size + 0.6, k: 'move', t: 0 }); this.voice('move'); if (!us.some(u => !u.big && !u.air && !u.d.naval && !u.d.carry)) this.toast('Only troops on foot can take it'); return; }
    if (t && t.cls === 'node' && us.some(u => u.d.worker)) { const key = g.resKey(us.find(u => u.d.worker), t); if (!key) { this.toast(t.kind === 'oil' ? 'The Collectors have no use for oil. Dig for gold' : 'The Army doesn\'t mine gold. Pump oil from the wells'); return; } }
    if (t && t.side === 'e') { g.order(us, 'attack', null, t); this.voice('attack'); return; }
    if (t && t.side === 'p' && t.cls === 'unit' && t.d.carry && us.some(u => u !== t && g.rides(u))) { g.order(us, 'move', w, t); this.voice('move'); return; }
    if (t && (t.cls === 'node' || (t.cls === 'bldg' && t.side === 'p'))) { g.order(us, 'move', w, t, shift); this.voice(t.cls === 'node' || t.built < 1 ? 'work' : 'move'); return; }
    g.order(us, 'move', w, null, shift); this.voice('move'); }
  // ---------- carriers, scouts and portals ----------
  carriers() { return this.mine().filter(u => u.d.carry && u.inside?.length); }
  opener() { return this.mine().filter(u => u.d.portal).sort((a, b) => (a.pcd || 0) - (b.pcd || 0))[0]; }
  sendRoute() { const us = this.mine().filter(u => u.d.scout); for (const u of us) this.g.scout(u, this.route.map(p => ({ ...p })), !!this.loop); if (us.length) { this.toast(this.loop ? 'Flying the route again and again, landing to rest each time' : 'Flying the route, then coming home', 'good'); this.voice('move'); } this.route = []; this.mode = null; this.dirty = 1; }
  up(e) { if (e.button === 1) { this.pan = null; return; } if (e.button !== 0 || !this.drag) return; const d = this.drag; this.drag = null; const g = this.g;
    this.r.boxed = null; const now = performance.now(), far = Math.hypot(d.x1 - d.x, d.y1 - d.y), click = far < 9 || far < 22 && now - d.t < 220, us = click ? [] : this.boxed(d);
    // a click picks what was under the mouse when the button went down. A hand that slips a little still clicks, and so does a small box around nothing
    if (click || !us.length && far < 45) { const t = d.hit && !d.hit.gone && !d.hit.dead ? d.hit : this.pick(d.x1, d.y1, true), dbl = t && now - (this.lastClick || 0) < 350 && (this.lastHit === t || this.lastHit?.type === t.type); this.lastClick = now; this.lastHit = t;
      if (!t) { if (!d.shift) g.sel = []; this.dirty = 1; return; }
      if (dbl && t.cls === 'unit' && t.side === 'p') { g.sel = g.units('p').filter(u => u.type === t.type && !u.inside0 && this.onScreen(u)); }
      else if (d.shift && t.side === 'p' && t.cls === 'unit') { g.sel = g.sel.includes(t) ? g.sel.filter(s => s !== t) : [...g.sel.filter(s => s.cls === 'unit'), t]; }
      else g.sel = [t];
      this.greet(); this.dirty = 1; this.menu = 'main'; return; }
    if (us.length) { g.sel = d.shift ? [...new Set([...g.sel.filter(s => s.cls === 'unit'), ...us])] : us; this.greet(); } else if (!d.shift) g.sel = []; this.dirty = 1; this.menu = 'main'; }
  move(e) { const p = this.P(e); this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.in = true; this.mouse.cx = e.clientX; this.mouse.cy = e.clientY;
    if (this.pan?.turn) { this.spin((this.pan.x - e.clientX) * 0.006); this.pan.x = e.clientX; }
    else if (this.pan) { const k = this.r.cam.dist / this.r.H * 0.21, [x, y] = this.r.across((e.clientX - this.pan.x) * k, (e.clientY - this.pan.y) * k * 1.25); this.r.cam.x = this.pan.cx - x; this.r.cam.y = this.pan.cy - y; this.r.clampCam(); }
    if (this.drag && e.isTrusted && !(e.buttons & 1)) this.up({ button: 0 }); // the button was let go outside the window
    if (this.drag) { this.drag.x1 = p.x; this.drag.y1 = p.y; }
    const t = this.pick(p.x, p.y, !this.mine().length); this.r.hover = t; const cv = this.r.cv; let cur = 'default';
    if (this.place) cur = 'crosshair'; else if (this.mode) cur = 'crosshair'; else if (t && t.side === 'e' && this.mine().length) cur = 'crosshair'; else if (t && t.cls === 'node' && this.mine().some(u => u.d.worker)) cur = 'pointer'; cv.style.cursor = cur; }
  // ---------- camera ----------
  /** Turn the view by an angle. Plus turns the ground clockwise on the screen. */
  spin(a) { this.r.turn(a); this.turned = 1; }
  /** Start turning one way, or go back to the usual view with 0. Even a short tap turns it a little. */
  startTurn(d) { this.turning = d; if (d) this.spin(d * 0.2); else this.r.northUp(); }
  update(dt) { const r = this.r, sp = dt * (4 + r.cam.dist * 0.27); let mx = 0, my = 0;
    if (this.keys.ArrowLeft) mx -= 1; if (this.keys.ArrowRight) mx += 1; if (this.keys.ArrowUp) my -= 1; if (this.keys.ArrowDown) my += 1;
    // edge scrolling like the classics: push the mouse against any edge or corner. It also works while a selection box is being drawn
    const box = this.drag && Math.hypot(this.drag.x1 - this.drag.x, this.drag.y1 - this.drag.y) > 10; let edge = false;
    if (this.opts.held?.()) { const s = this.opts.edges(); if ((s.x || s.y) && !this.pan && (!this.drag || box)) { edge = true; this.push = Math.min(1, (this.push || 0.45) + dt * 2.5); mx += s.x * this.push; my += s.y * this.push; } else this.push = 0; }
    else if (this.mouse.in && !this.still && !this.drag && !this.pan && document.hasFocus()) { const W = innerWidth, H = innerHeight, x = this.mouse.cx ?? -1, y = this.mouse.cy ?? -1, B = 26;
      const k = v => Math.min(1, (B - v) / B) * 0.7 + 0.3; if (x >= 0 && x < B) mx -= k(x); if (x > W - B) mx += k(W - x); if (y >= 0 && y < B) my -= k(y); if (y > H - B) my += k(H - y); }
    if (this.turning) this.spin(this.turning * dt * 1.7); const swing = Math.abs((r.cam.rot || 0) - (r.sr || 0)) > 0.001; $('north').style.transform = `rotate(${r.sr || 0}rad)`;
    if (box && (edge || swing || this.drag.far)) { const d = this.drag; if (!d.far) d.far = r.toWorld(d.x, d.y); const p = r.toScreen(d.far.x, d.far.y); d.x = p.x; d.y = p.y; } // the first corner stays on the ground it was drawn from
    if (this.drag) { this.track(this.drag); this.r.boxed = Math.hypot(this.drag.x1 - this.drag.x, this.drag.y1 - this.drag.y) >= 9 ? this.boxed(this.drag) : null; } // the units a box would pick light up while it is drawn
    if (mx || my) { const [x, y] = r.across(mx, my); r.cam.x += x * sp; r.cam.y += y * sp; r.clampCam(); }
    this.alertT -= dt; this.panelT -= dt; if (this.panelT <= 0 || this.dirty) { this.panel(); this.panelT = 0.25; this.dirty = 0; }
    this.mmT -= dt; if (this.mmT <= 0) { this.mmT = 0.2; r.minimap($('mini')); } this.top(); this.hints(dt); this.toastTick(dt); }
  key(e, down) { if (e.target?.tagName === 'INPUT') return; const k = e.key; this.keys[k] = down; const way = { BracketLeft: -1, BracketRight: 1, Backslash: 0 }[e.code]; if (way !== undefined && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!down) { if (this.turning === way) this.turning = 0; } else if (!e.repeat) this.startTurn(way); return; } if (!down) return; const g = this.g; if (g.surv?.picking && k >= '1' && k <= '4') { this.pickBonus(+k - 1); return; }
    if (k === 'Escape') { if (this.place || this.mode) { this.place = null; this.mode = null; } else if (this.menu !== 'main') { this.menu = 'main'; this.dirty = 1; } else this.opts.pause(); return; }
    if (k === 'F10' || k === 'Pause') { e.preventDefault(); this.opts.pause(); return; }
    if (/^[0-9]$/.test(k)) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); g.groups[k] = g.sel.filter(s => s.side === 'p'); this.toast(`Group ${k} saved`); } else { const grp = (g.groups[k] || []).filter(u => g.alive(u)); if (grp.length) { const now = performance.now(); if (this.lastG === k && now - this.lastGT < 400) this.r.center(cx(grp[0]), cy(grp[0])); this.lastG = k; this.lastGT = now; g.sel = grp; this.greet(); this.dirty = 1; } } return; }
    if (k === ' ') { e.preventDefault(); if (this.lastAlert) this.r.center(this.lastAlert.x, this.lastAlert.y); else if (g.sel[0]) this.r.center(cx(g.sel[0]), cy(g.sel[0])); return; }
    if (k === '.') { this.cmd('sel:idle'); return; } if (k === '+' || k === '=') { this.zoom(1); return; } if (k === '-') { this.zoom(-1); return; }
    if (k === 'Tab') { e.preventDefault(); this.hidden = !this.hidden; return; }
    const c = this.cmdKeys?.[k.toUpperCase()]; if (c) { e.preventDefault(); const b = this.cmdList.find(x => x.c === c); if (b && b.why) this.toast(b.why); else this.cmd(c); } }
  // ---------- commands ----------
  cmd(c) { const g = this.g, [kind, key] = c.split(':'); this.snd.play('click');
    if (kind === 'menu') { this.menu = key; this.dirty = 1; return; }
    if (kind === 'build') { const w = g.why('p', 'bldg', key); if (w) { this.toast(w); return; } this.place = key; this.menu = 'main'; this.dirty = 1; return; }
    if (kind === 'train') { const bs = g.sel.filter(b => b.cls === 'bldg' && b.side === 'p' && b.built >= 1 && (b.d.trains?.includes(key) || b.d.research?.includes(key) || TECH[key]?.at === b.type)); if (!bs.length) return; const b = bs.sort((p, q) => p.queue.length - q.queue.length)[0]; const w = g.train(b, key); if (w) this.toast(w); else { this.snd.talk.warm(key); this.snd.talk.warm(key + '-w'); } this.dirty = 1; return; }
    if (kind === 'u') { const us = this.mine();
      if (key === 'route') { this.route = []; this.mode = 'route'; this.toast('Click each stop. Right-click the last one'); return; } if (key === 'loop') { this.loop = !this.loop; this.dirty = 1; return; }
      if (key === 'home') { let n = 0; for (const u of us.filter(u => u.air)) if (!u.landed && !g.home(u)) n++; if (n) this.toast(`No free place to land. Build another ${BUILDINGS[this.fac === 'army' ? 'airstrip' : 'aviary'].name}`); return; }
      if (key === 'load') { for (const c of us.filter(u => u.d.carry)) { const near = g.units('p').filter(u => g.rides(u) && !u.d.worker && !u.inside0 && u.order?.t !== 'board' && Math.hypot(u.x - c.x, u.y - c.y) < 9); if (near.length) g.board(near, c); else this.toast('No troops close by'); } return; }
      if (key === 'unload') { for (const c of this.carriers()) { if (c.d.naval) { const s = g.map.nearestWalk(Math.floor(c.x), Math.floor(c.y), c.x, c.y); if (!s || Math.hypot(s.x - c.x, s.y - c.y) > 5) { this.toast('Too far from the bank'); continue; } } g.disembark(c); } this.dirty = 1; return; }
      if (key === 'drop') { this.mode = 'drop'; this.toast('Click where to set the troops down'); return; }
      if (key === 'mine') { this.mode = 'mine'; this.toast('Click each spot for a mine. Right-click when you are done'); return; }
      if (key === 'hunt') { this.mode = 'hunt'; this.toast('Click some woods near the enemy. They look after themselves from there'); return; }
      if (key === 'portal') { this.mode = 'portal'; this.toast('Click a spot inside the circle'); return; }
      if (key === 'amove') this.mode = 'amove'; else if (key === 'stop') { g.order(us, 'stop'); this.voice('move'); } else if (key === 'hold') { g.order(us, 'hold'); this.voice('move'); } else if (key === 'rally') { if (!g.rally('p')) this.toast(g.rallyCd > 0 ? `Ready in ${Math.ceil(g.rallyCd)}s` : 'Your hero is not here'); } return; }
    if (kind === 'form') { g.formation.p = key; const us = this.mine(); if (us.length > 1) { const d = us.find(u => u.order && (u.order.t === 'move' || u.order.t === 'amove') && u.goal); const pt = d ? { x: d.goal.x, y: d.goal.y } : { x: us.reduce((s, u) => s + u.x, 0) / us.length, y: us.reduce((s, u) => s + u.y, 0) / us.length }; g.formMove(us, d?.order.t || 'move', pt); this.voice('move'); }
      this.toast({ wedge: 'Spearhead formation', line: 'Wall formation', flankL: 'Flank left: the next long move swings out to the left', flankR: 'Flank right: the next long move swings out to the right', box: 'Block formation' }[key]); this.dirty = 1; return; }
    if (kind === 'b') { const b = g.sel[0]; if (key === 'rally') this.mode = 'rally'; if (key === 'unload' && b?.inside?.length) g.eject(b);
      if (key === 'recycle' && b?.cls === 'bldg') { if (this.sure !== b.id || performance.now() > this.sureT) { this.sure = b.id; this.sureT = performance.now() + 4000; } else { this.sure = 0; const back = g.refund(b), no = g.recycle(b); this.toast(no || `${b.d.name} recycled: ${Object.entries(back).map(([k, n]) => `${n} ${SIDES[this.fac].res[k].toLowerCase()}`).join(', ')} back`, no ? 'bad' : 'good'); } this.dirty = 1; } return; }
    if (kind === 'power') { this.mode = 'power'; this.toast('Click a spot you can see'); return; }
    if (kind === 'sel') { if (key === 'idle') { const idle = g.units('p').filter(u => u.d.worker && !u.order); if (!idle.length) { this.toast('No idle workers'); return; } this.idleI = ((this.idleI || 0) + 1) % idle.length; const u = idle[this.idleI]; g.sel = [u]; this.r.center(u.x, u.y); this.greet(); this.dirty = 1; } if (key === 'army') { g.sel = g.units('p').filter(u => !u.d.worker && !u.inside0); this.greet(); this.dirty = 1; } if (key === 'hall') { const h = g.bldgs('p').find(b => b.d.hall); if (h) { g.sel = [h]; this.r.center(cx(h), cy(h)); this.greet(); this.dirty = 1; } } } }
  tryPlace(p, shift) { const g = this.g, d = BUILDINGS[this.place], w = this.r.toWorld(p.x, p.y), x = Math.floor(w.x - d.size / 2 + 0.5), y = Math.floor(w.y - d.size / 2 + 0.5);
    const no = g.siteProblem(this.place, 'p', x, y); if (no) { this.toast(no); this.snd.play('no'); return; } if (!g.map.explored('p', x + d.size / 2, y + d.size / 2)) { this.toast('Scout that area first'); return; }
    const ws = this.mine().filter(u => u.d.worker); const use = ws.length ? ws : g.units('p').filter(u => u.d.worker).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 1);
    const b = g.placeBuilding('p', this.place, x, y, use); if (!b) { this.toast(g.why('p', 'bldg', this.place) || 'Can\'t build there'); return; } this.voice('work');
    if (!(shift || d.wall) || g.why('p', 'bldg', this.place)) this.place = null; this.dirty = 1; }
  // ---------- overlay drawn inside the canvas: drag box and building ghost ----------
  overlay3d(x) { const d = this.drag; this.r.reach = this.mode === 'portal' ? this.opener() : null;
    if (this.mode === 'route') { const L = [...this.route.map(p => this.r.toScreen(p.x, p.y, 0.4)), { x: this.mouse.x, y: this.mouse.y }]; x.strokeStyle = 'rgba(120,200,255,.9)'; x.lineWidth = 1.5; x.setLineDash([7, 6]); x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.stroke(); x.setLineDash([]); L.slice(0, -1).forEach((p, i) => this.r.stop(x, p, i + 1)); }
    if (d && Math.hypot(d.x1 - d.x, d.y1 - d.y) >= 9) { x.strokeStyle = '#7dff8c'; x.lineWidth = 1.5; x.fillStyle = 'rgba(110,255,130,0.10)'; const a = Math.min(d.x, d.x1), b = Math.min(d.y, d.y1), w = Math.abs(d.x1 - d.x), h = Math.abs(d.y1 - d.y); x.fillRect(a, b, w, h); x.strokeRect(a + 0.5, b + 0.5, w, h); }
    if (this.place) { const dd = BUILDINGS[this.place], w = this.r.toWorld(this.mouse.x, this.mouse.y), tx = Math.floor(w.x - dd.size / 2 + 0.5), ty = Math.floor(w.y - dd.size / 2 + 0.5); this.r.setGhost(this.place, 'p', dd.size, tx, ty);
      const no = this.g.siteProblem(this.place, 'p', tx, ty), fits = this.g.map.canPlace(tx, ty, dd.size), z = no && fits ? 0 : 1; // the outline shows the path that stays open
      if (!dd.wall) { const q = dd.size > 2 ? 2 : 1, c = [[-q, -q], [dd.size + q, -q], [dd.size + q, dd.size + q], [-q, dd.size + q]].map(([a, b]) => this.r.toScreen(tx + a, ty + b, 0.1)); x.strokeStyle = no ? 'rgba(255,90,60,.9)' : 'rgba(140,255,150,.75)'; x.lineWidth = 1.5; x.setLineDash([7, 6]); x.beginPath(); c.forEach((p, k) => k ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); x.stroke(); x.setLineDash([]); }
      for (let j = 0; j < dd.size; j++) for (let i = 0; i < dd.size; i++) { const ok = z && this.g.map.buildable(tx + i, ty + j); const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => this.r.toScreen(tx + i + 0.06 + a * 0.88, ty + j + 0.06 + b * 0.88, 0.1)); x.fillStyle = ok ? 'rgba(90,255,120,0.26)' : 'rgba(255,50,40,0.42)'; x.beginPath(); c.forEach((p, k) => k ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); x.fill(); } }
    else this.r.setGhost(null); }
  // ---------- top bar ----------
  banner(small, big, line) { const b = $('stage'); b.innerHTML = `<small>${small}</small><b>${big}</b><span>${line}</span>`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
  pickBonus(i) { const c = this.g.surv?.picking?.[i]; if (!c || this.still) return; this.g.surv.choose(i); $('picks').classList.remove('on'); this.toast(`${c.name}: ${c.desc}`, 'good'); this.snd.play('ready'); this.dirty = 1; }
  // the mission's steps, with the one to do now in full
  steps() { const g = this.g, Q = g.quest, html = Q.list.map((s, i) => `<li class="${i < Q.i ? 'ok' : i === Q.i ? 'now' : ''}">${i === Q.i ? Q.text() : goalText(g.L, s, this.fac)}${i === Q.i && s.say ? `<small>${s.say}</small>` : ''}</li>`).join(''); if (html !== this._steps) { this._steps = html; const e = $('steps'); e.innerHTML = `<b>Mission</b><ol>${html}</ol>`; e.style.display = 'block'; } }
  top() { const g = this.g, r = g.res.p, F = SIDES[this.fac]; const pop = g.pop('p'), cap = g.popCap('p'); let goal = '';
    const L = g.L, V = g.surv; if (V) { goal = V.fight ? `Wave ${V.wave} of ${WAVES}: ${V.foes.filter(u => g.alive(u)).length} enemies left` : V.wave < WAVES ? `Wave ${V.wave + 1} of ${WAVES} in ${Math.floor(V.left / 60)}:${String(Math.floor(Math.max(0, V.left) % 60)).padStart(2, '0')}, from the ${V.sides()}` : ''; const b = $('nextWave'), on = !V.fight && !V.picking && V.wave < WAVES; if (b.hidden === on) b.hidden = !on; } else if (g.quest) { this.steps(); } else if (L.goal === 'survive') { const left = Math.max(0, L.time - g.time); goal = `Hold out: ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`; } else if (L.goal === 'kill') goal = `Destroy the enemy ${BUILDINGS[L.target].name}`; else goal = 'Destroy every enemy building';
    const html = ['a', 'b', 'c'].map(k => `<span class="res" title="${F.res[k]}"><i class="ic ${F.resIcon[k]}"></i>${Math.floor(r[k])}<small>${F.res[k]}</small></span>`).join('') + `<span class="res ${cap && pop >= cap ? 'full' : ''}" title="Room"><i class="ic pop"></i>${cap ? `${pop}/${cap}` : pop}</span>${goal ? `<span class="goal">${goal}</span>` : ''}`;
    if (html !== this._top) { $('topres').innerHTML = html; this._top = html; } }
  // ---------- bottom panel ----------
  img(key) { return picture('p:' + key.split(':')[1]); }
  panel() { const g = this.g, sel = g.sel.filter(e => !e.gone && !e.dead), F = SIDES[this.fac]; if (sel.length !== g.sel.length) g.sel = sel; const cmds = []; let info = '', cards = '', queue = '';
    const push = (c, name, hk, opts = {}) => cmds.push({ c, name, hk, ...opts });
    const mine = sel.filter(e => e.side === 'p');
    if (!sel.length) { info = `<div class="none"><b>${F.name} · ${F.levels[g.level.p - 1]}</b><p>Drag a box around your units to select them. Right-click to give orders.</p></div>`;
      push('sel:idle', 'Idle worker', '.', { ic: this.img('u:' + F.worker) }); push('sel:army', 'Whole army', 'Q'); push('sel:hall', BUILDINGS[F.hall].name, 'H', { ic: this.img('b:' + F.hall) }); }
    else if (sel.length === 1) { const e = sel[0], d = e.d; const name = e.cls === 'node' ? (e.kind === 'tree' ? (this.fac === 'army' ? 'Trees (lumber)' : 'Trees (timber)') : d?.name || (e.kind === 'oil' ? 'Oil well' : 'Gold outcrop')) : d.name;
      const pic = e.cls === 'unit' ? this.img('u:' + e.type) : e.cls === 'bldg' && e.side === 'p' ? this.img('b:' + e.type) : '';
      let stats = ''; if (e.cls === 'node') stats = e.kind === 'tree' ? this.fac === 'army' ? 'Engineers cut it for lumber.' : 'Gold moles cut it for timber.' : `${Math.floor(e.amount)} left. ${e.kind === 'oil' ? 'Army engineers pump fuel here.' : 'Gold moles drill here.'}`;
      else { stats = `<span class="hp">${Math.ceil(e.hp)}/${Math.round(e.max)}</span>`; if (d.w) stats += ` · Damage ${Math.round(d.w.dmg * (1 + RANKS.dmg * (e.rank || 0)))}${d.w.kind === 'salvo' ? '×3' : ''} · Range ${d.w.range}`; stats += ` · Armour ${g.armorOf(e)}`; if (e.cls === 'bldg' && e.d.farm) stats += ` · Stock ${Math.floor(e.store)}`; if (e.inside?.length) stats += ` · ${e.inside.length}/${e.d.garrison || e.d.carry} ${e.d.carry ? 'on board' : 'inside'}`; if (e.cls === 'unit' && !d.worker && (d.w || d.heal)) stats += e.rank === 3 ? ' · Top rank, heals itself' : ` · Next rank ${Math.floor((e.xp || 0) / (RANKS.need[e.rank || 0] * d.pop) * 100)}%`; if (jobName(e)) stats += ` · ${jobName(e)}`; if (doing(e)) stats += ` · ${doing(e)}`; if (e.score) stats += ` · ${e.score} ambushed`; if (e.carry) stats += ` · Carrying ${e.carry.n} ${F.res[e.carry.k]}`; }
      info = `<div class="one">${pic ? `<img src="${pic}">` : ''}<div><b class="${e.side === 'p' ? 'own' : e.side === 'e' ? 'foe' : ''}">${name}${e.rank ? ` <i class="rk r${e.rank}">${rankName(e)}</i>` : ''}</b><p>${d?.role || ''}</p><p class="st">${stats}</p>${e.cls === 'bldg' && e.built < 1 ? `<p>Being built: ${Math.floor(e.built * 100)}%</p>` : ''}</div></div>`;
      if (e.cls === 'bldg' && e.side === 'p' && e.queue.length) queue = e.queue.map((q, i) => `<span data-q="${i}" title="Click to cancel">${q.unit ? `<img src="${this.img('u:' + q.unit)}">` : `<b>${TECH[q.tech].name.split(' ').map(w => w[0]).join('')}</b>`}${i === 0 ? `<em style="width:${Math.floor(q.t / q.T * 100)}%"></em>` : ''}</span>`).join('');
      if (e.cls === 'bldg' && e.side === 'p' && e.built >= 1) { for (const t of d.trains || []) { const u = UNITS[t]; push('train:' + t, u.name + (u.squad ? ` ×${u.squad}` : ''), u.key, { ic: this.img('u:' + t), cost: u.cost, why: g.why('p', 'unit', t), tip: u.role + (u.squad ? `. Comes as a group of ${u.squad}` : '') }); }
        for (const [k, t] of Object.entries(TECH)) if (t.at === e.type && t.side === this.fac) { if (g.tech.p.has(k) || (t.level && g.level.p >= t.level)) continue; if (t.level && g.level.p < t.level - 1) continue; push('train:' + k, t.name, t.level ? 'U' : (d.research || []).indexOf(k) >= 0 ? 'QWERTY'[(d.research || []).indexOf(k)] : 'U', { cost: t.cost, why: g.why('p', 'tech', k), tip: t.desc, tech: 1 }); }
        if (d.trains) push('b:rally', 'Rally point', 'V', { tip: 'Where new units go. You can also right-click the ground or a tree' }); if (e.inside?.length) push('b:unload', 'Unload', 'D', { tip: 'Bring the soldiers out' }); }
      if (e.cls === 'bldg' && e.side === 'p' && !d.site) { const back = g.refund(e), sure = this.sure === e.id && performance.now() < this.sureT; push('b:recycle', sure ? 'Click again to confirm' : 'Recycle', 'Z', { cost: back, tip: e.built <= 0 ? 'Cancel this site and get everything back' : 'Take the building down and get a third of its price back, so you can build it somewhere else' }); }
    } else { const cnt = {}; for (const e of sel) cnt[e.type] = (cnt[e.type] || 0) + 1; info = `<div class="many"><b>${sel.length} selected</b><p>Click a card to pick one. Shift-click drops one. Ctrl-click keeps that kind.</p></div>`;
      cards = sel.slice(0, 27).map(e => `<div class="card ${e.side}" data-id="${e.id}" title="${e.d.name}">${e.cls === 'unit' ? `<img src="${this.img('u:' + e.type)}">` : ''}${e.rank ? `<u>${'★'.repeat(e.rank)}</u>` : ''}<em style="width:${Math.floor(e.hp / e.max * 100)}%;background:${e.hp > e.max * 0.5 ? '#54e060' : e.hp > e.max * 0.25 ? '#ffc23a' : '#ff5a3a'}"></em></div>`).join(''); }
    const us = mine.filter(e => e.cls === 'unit');
    if (us.length && this.menu === 'main') { if (us.some(u => u.d.worker)) { push('menu:build', 'Build', 'B', { tip: 'Open the building menu' }); push('u:mine', MINE.name[this.fac] + 's', 'M', { cost: MINE.cost, why: minesLeft(g, 'p') <= 0 ? `You can only have ${MINE.max} at a time` : g.canPay('p', MINE.cost) ? null : 'Not enough supplies', tip: 'Click spots to bury mines. They blow up when an enemy steps on them. Enemy workers, scouts and radar can spot them' }); }
      if (us.some(u => u.d.w && !u.d.worker)) push('u:amove', 'Attack-move', 'A', { tip: 'Move, and fight anything on the way' });
      push('u:stop', 'Stop', 'S'); if (us.some(u => u.d.w && !u.d.worker)) push('u:hold', 'Hold', 'H', { tip: 'Stay put and only shoot what comes in range' });
      if (us.filter(u => !u.d.worker).length > 1) for (const [f, n, k, t] of [['wedge', 'Spearhead', 'F', 'Point unit first, the rest fan out behind'], ['line', 'Wall', 'G', 'Side by side, so every gun faces the enemy'], ['flankL', 'Flank left', 'Z', 'Swing out left on the way, then close in'], ['flankR', 'Flank right', 'C', 'Swing out right on the way, then close in'], ['box', 'Block', 'N', 'Tight group for towns and woods']]) push('form:' + f, (g.formation.p === f ? '● ' : '') + n, k, { tip: t });
      if (us.some(u => u.d.hunter)) push('u:hunt', 'Hunt', 'J', { tip: 'Click an area. They hide in the trees there, ambush anyone on their own, blow up unguarded buildings and slip away to heal, until you give another order' });
      if (us.some(u => u.d.carry)) { push('u:load', 'Load', 'E', { tip: 'Pick up the troops close by. You can also select troops and right-click the carrier' }); const why = this.carriers().length ? null : 'Nobody on board'; push('u:unload', 'Unload here', 'D', { why, tip: 'Set everyone down right here' }); push('u:drop', 'Unload at', 'W', { why, tip: 'Click a spot. It goes there and sets everyone down' }); }
      if (us.some(u => u.d.scout)) { push('u:route', 'Set route', 'T', { tip: 'Click each stop, then right-click the last one. It flies the route and comes home to land' }); push('u:loop', (this.loop ? '● ' : '') + 'Repeat route', 'L', { tip: this.loop ? 'On. The next route is flown again and again' : 'Off. The next route is flown once' }); }
      if (us.some(u => u.air)) push('u:home', 'Return to base', 'V', { tip: 'Fly home, land, and get repaired' });
      const op = this.opener(); if (op) push('u:portal', 'Open portal', 'O', { cost: PORTAL.cost, why: op.pcd > 0 ? `Ready in ${Math.ceil(op.pcd)}s` : g.canPay('p', PORTAL.cost) ? null : 'Not enough gold', tip: `Click a spot up to ${PORTAL.range} tiles away. It opens after ${PORTAL.warn} seconds, and the enemy can see it coming. The selected troops go through` });
      if (us.some(u => u.d.hero)) push('u:rally', 'Rally!', 'R', { tip: g.rallyCd > 0 ? `Ready in ${Math.ceil(g.rallyCd)}s` : UNITS[F.hero].role, why: g.rallyCd > 0 ? `Ready in ${Math.ceil(g.rallyCd)}s` : null }); }
    if (us.some(u => u.d.worker) && this.menu === 'build') { for (const t of BUILD_MENU[this.fac]) { const b = BUILDINGS[t]; push('build:' + t, b.name, b.key, { ic: this.img('b:' + t), cost: b.cost, why: g.why('p', 'bldg', t), tip: b.role }); } push('menu:main', 'Back', 'Escape'); }
    const pw = [...g.tech.p].find(t => TECH[t].power); if (pw) push('power:x', POWERS[TECH[pw].power].name, 'X', { why: g.powerCd.p > 0 ? `Ready in ${Math.ceil(g.powerCd.p)}s` : null, tip: TECH[pw].desc });
    const key = info + cards + queue + JSON.stringify(cmds.map(c => [c.c, c.name, c.why]));
    if (key !== this._panel) { this._panel = key; $('selInfo').innerHTML = info; $('cards').innerHTML = cards; $('queue').innerHTML = queue;
      $('cmds').innerHTML = cmds.map(c => `<button data-c="${c.c}" class="${c.why ? 'off' : ''} ${c.ic ? 'pic' : ''} ${c.name[0] === '●' ? 'sel' : ''}" data-why="${c.why || ''}" data-tip="${(c.tip || '').replace(/"/g, '&quot;')}" data-name="${c.name}" data-cost='${c.cost ? fmt(c.cost, this.fac) : ''}'>${c.ic ? `<img src="${c.ic}">` : icon(c.c)}<span class="hk">${c.hk === 'Escape' ? 'Esc' : c.hk || ''}</span><b>${c.name.replace('● ', '')}</b>${c.cost ? `<small${Object.keys(c.cost).length > 2 ? ' class="tri"' : ''}>${fmt(c.cost, this.fac)}</small>` : ''}</button>`).join('');
      this.cmdKeys = {}; for (const c of cmds) if (c.hk && c.hk !== 'Escape') this.cmdKeys[c.hk] = c.c; this.cmdList = cmds; } }
  tip(b) { const t = $('tip'); if (!b) { t.style.display = 'none'; return; } t.innerHTML = `<b>${b.dataset.name}</b>${b.dataset.cost ? `<div>${b.dataset.cost}</div>` : ''}<p>${b.dataset.tip}</p>${b.dataset.why ? `<p class="why">${b.dataset.why}</p>` : ''}`; t.style.display = 'block'; const r = b.getBoundingClientRect(); t.style.left = Math.max(4, Math.min(innerWidth - 260, r.left - 60)) + 'px'; t.style.bottom = (innerHeight - r.top + 6) + 'px'; }
  // ---------- step-by-step hints ----------
  hintList() { const g = this.g, F = SIDES[this.fac], A = this.fac === 'army', B = n => BUILDINGS[n].name, has = t => g.ents.some(e => e.cls === 'bldg' && e.side === 'p' && e.type === t && !e.gone), built = t => g.has('p', t), cnt = t => g.units('p').filter(u => u.type === t).length;
    const hall = () => g.bldgs('p').find(b => b.d.hall), at = t => () => { const e = g.ents.find(e => e.cls === 'node' && e.kind === t && g.map.explored('p', e.x, e.y) && !e.stump && !e.gone); return e && { x: cx(e), y: cy(e) }; }, atB = t => () => { const e = g.bldgs('p').find(b => b.type === t); return e && { x: cx(e), y: cy(e) }; };
    const W = A ? 'engineers' : 'gold moles', fight = g.units('p').filter(u => !u.d.worker && u.d.w).length;
    const Q = g.quest, zone = () => Q.zone, S = Q ? [
      { t: `Press Q to select everyone, then press A and click the yellow ring around ${Q.zone.name.replace(/^./, c => c)}. They fight whatever they meet on the way.`, done: () => Q.i > 0 || Q.inside, at: zone },
      { t: 'Clear out every enemy inside the ring, buildings too. Then keep your troops there. Watch for a counterattack.', done: () => Q.i > 0, at: zone },
      { t: 'Send troops to the supplies marked around the camp. They pick them up by walking over them.', done: () => !Q.crates.length, show: () => Q.i > 0 && Q.crates.length > 0, at: () => Q.crates[0] },
      { t: `Select your ${W}, press Build and place a ${B(F.hall)}. Nothing else can go up before it.`, done: () => has(F.hall), at: zone },
    ] : [];
    if (g.surv) S.push({ t: 'The top line shows when the next wave comes and from where. The red circles on the small map mark the spots. Build towers and put your troops on that side.', done: () => g.surv.wave > 0, at: () => g.surv.from[0] });
    const lost = () => this.lostT ||= g.units('p').some(u => !u.air && !u.inside0 && this.r.behind(u)) ? g.time : 0;
    return [...S,
      { t: 'Troops hidden behind trees? Turn the view: hold [ or ], or the arrows above the small map. The middle button turns it back.', done: () => this.turned || this.lostT && this.lostT + 40 < g.time, show: () => g.time > 5 && lost() },
      { t: `Drag a box around your ${W}, then right-click a tree to gather ${F.res.b.toLowerCase()}. ${F.res.b} pays for buildings.`, done: () => this.gathered.b > 0, at: at('tree') },
      { t: `Build a ${B(A ? 'farm' : 'vats')}: select ${W}, press Build, then ${B(A ? 'farm' : 'vats')}. ${F.res.a} feeds every new unit.`, done: () => has(A ? 'farm' : 'vats') },
      { t: `Right-click the ${B(A ? 'farm' : 'vats')} with a worker. It carries ${F.res.a.toLowerCase()} back to your ${B(F.hall)}.`, done: () => this.gathered.a > 0, at: atB(A ? 'farm' : 'vats') },
      { t: `Send a worker to ${A ? 'an oil well' : 'a gold outcrop'} for ${F.res.c.toLowerCase()}. Vehicles and upgrades need it.`, done: () => this.gathered.c > 0, at: at(A ? 'oil' : 'gold') },
      { t: `Build ${B(F.pop)} for more room. You have ${g.pop('p')} of ${g.popCap('p')}.`, done: () => g.popCap('p') > 12 || g.pop('p') < g.popCap('p') - 2, show: () => g.pop('p') >= g.popCap('p') - 2 },
      { t: `Build a ${B(A ? 'barracks' : 'genelab')} to ${A ? 'train infantry' : 'raise your first troops'}.`, done: () => has(A ? 'barracks' : 'genelab') },
      { t: `Select the ${B(A ? 'barracks' : 'genelab')} and ${A ? 'train riflemen and machine gunners' : 'raise Greys and sloth cats'}. Build an army of 6.`, done: () => fight >= 6, at: atB(A ? 'barracks' : 'genelab') },
      { t: `Build a ${B(A ? 'depot' : 'smelter')} next to far trees or ${A ? 'oil' : 'gold'}. Shorter trips mean faster supplies.`, done: () => has(A ? 'depot' : 'smelter') },
      { t: `Upgrade your ${B(F.hall)} to ${F.levels[1]}: select it and press Upgrade. It unlocks ${A ? 'the Motor Pool, Airfield, Boathouse, Bunkers, Rocket Troopers, Snipers and Medics' : 'the Beast Works, Aviary, Tide Pool, Burrows, Reptilian Guards, Storm Eels, Chameleons and Medusa Medics'}.`, done: () => g.level.p >= 2, at: () => hall() && { x: cx(hall()), y: cy(hall()) } },
      { t: `Build a ${B(A ? 'motor' : 'works')} for ${A ? 'Motorcycles and Patrol Trucks, and later Battle Tanks' : 'Wheelhounds and Octobreakers, and later Siege Tortoises'}.`, done: () => has(A ? 'motor' : 'works') },
      { t: `Build an ${B(A ? 'airstrip' : 'aviary')} and ${A ? 'a Recon Drone' : 'raise a Spy Owl'} to find the enemy. Right-click a far spot: it looks around and flies home to land. Press T to draw a route.`, done: () => cnt(A ? 'recon' : 'owl') > 0 || g.map.explored('p', g.map.eBase.x, g.map.eBase.y), at: atB(A ? 'airstrip' : 'aviary') },
      { t: `Your ${B(A ? 'barracks' : 'genelab')} can ${A ? 'train a Jungle Fighter' : 'raise a Strangler'}. Press Hunt (J) and click some woods near the enemy. ${A ? 'They ambush' : 'It ambushes'} strays without more orders.`, done: () => cnt(A ? 'hunter' : 'strangler') > 0 || (this.loneT ||= g.time) + 60 < g.time, show: () => g.level.p >= 2 && built(A ? 'barracks' : 'genelab') },
      { t: `The ${B(A ? 'airstrip' : 'aviary')} also ${A ? 'builds Attack Helicopters' : 'raises Lancebills'}. They hover over woods and rivers, but watch out for enemy ${A ? 'Archerfish' : 'Flak Guns'}.`, done: () => cnt(A ? 'gunship' : 'lancebill') > 0 || (this.airT ||= g.time) + 60 < g.time, show: () => built(A ? 'airstrip' : 'aviary') },
      { t: `A ${A ? 'Patrol Truck or Transport Truck' : 'Grav Skiff or Armadillo Hauler'} carries troops. Select troops and right-click it to get in, then press W and click where to drop them.`, done: () => this.rode ||= g.units('p').some(u => u.inside0?.cls === 'unit'), show: () => g.units('p').some(u => u.d.carry) },
      { t: `Build a ${B(A ? 'workshop' : 'splicer')} and research upgrades. ${A ? 'Better Rifles' : 'Sharper Weapons'} makes every soldier hit harder.`, done: () => g.tech.p.size > 0 },
      { t: `Upgrade to ${F.levels[2]} for ${A ? 'Battle Tanks, Rocket Launchers, Stealth Jets and the Launch Site' : 'Siege Tortoises, Quillbacks, Giants, Nordics and the Star Caller'}.`, done: () => g.level.p >= 3, at: () => hall() && { x: cx(hall()), y: cy(hall()) } },
      { t: A ? 'Build a Launch Site and research Orbital Strike. Then press X and click a target.' : 'Build a Star Caller and research Starfall. Then press X and click a target.', done: () => [...g.tech.p].some(t => TECH[t].power) },
      { t: 'Your Nordic can open a portal. Select it with some troops, press O and click a spot past a river or a wood.', done: () => this.ported, show: () => g.units('p').some(u => u.d.portal) },
      { t: `Empty buildings like the ${BUILDINGS.station.name} help whoever holds them. Stand troops beside one to raise your flag.`, done: () => g.live.some(b => b.d.site && b.side === 'p'), show: () => fight >= 3 && g.live.some(b => b.d.site && b.side === 'n' && g.map.explored('p', b.x, b.y)), at: () => { const b = g.live.find(b => b.d.site && b.side === 'n' && g.map.explored('p', b.x, b.y)); return b && { x: cx(b), y: cy(b) }; } },
      { t: `A wreck is worth something. Right-click it with ${A ? 'an engineer' : 'a gold mole'} to strip it for parts.`, done: () => g.stats.p.salvaged > 0, show: () => g.live.some(e => e.scrap && g.map.seen('p', e.x, e.y)), at: () => { const e = g.live.find(e => e.scrap && g.map.seen('p', e.x, e.y)); return e && { x: e.x, y: e.y }; } },
      { t: `${A ? 'Engineers' : 'Gold moles'} can bury ${MINE.name[this.fac]}s (M) on the roads to your base, and capture an enemy building once it is below half health.`, done: () => g.mines.some(m => m.side === 'p') || (this.mineH ||= g.time) + 40 < g.time, show: () => g.time > 150 },
      { t: 'Misplaced a building? Select it and press Recycle. You get a third of its price back and can build it somewhere else.', done: () => (this.tipT = this.tipT || g.time) + 25 < g.time },
      { t: 'Use formations: select the army and press F for a spearhead, G for a wall, or Z and C to flank.', done: () => g.formation.p !== 'box' },
    ]; }
  hints(dt) { this.hintT = (this.hintT || 0) - dt; if (this.hintT > 0) return; this.hintT = 0.5; const box = $('hint');
    if (this.hidden) { box.classList.add('min'); $('hintText').textContent = 'Hints hidden (Tab)'; return; } box.classList.remove('min');
    const g = this.g, list = this.hintList(); let alert = null;
    const idle = g.units('p').filter(u => u.d.worker && !u.order).length; if (idle >= 2 && g.time > 20) alert = { t: `${idle} workers have nothing to do. Press . (full stop) to find them.`, idle: 1 };
    if (g.pop('p') >= g.popCap('p') && g.popCap('p') > 0) alert = { t: `No room for more troops. Build ${BUILDINGS[SIDES[this.fac].pop].name}.` };
    const up = !alert && this.sawAir ? 0 : g.units('e').some(e => e.air && e.d.w && g.map.seen('p', e.x, e.y)); if (up && !this.sawAir) { this.sawAir = g.time; this.toast('Enemy aircraft!', 'bad'); }
    const aa = this.fac === 'army' ? 'flak' : 'archer'; if (this.sawAir && g.time - this.sawAir < 40 && !g.has('p', aa)) alert = { t: `Enemy aircraft! Build ${this.fac === 'army' ? 'a' : 'an'} ${BUILDINGS[aa].name}, or raise ${UNITS[this.fac === 'army' ? 'rocket' : 'eel'].name}s. Tanks, claws and mortars can't reach them.` };
    let i = list.findIndex(h => !h.done() && (!h.show || h.show())); const h = alert || list[i]; this.curHint = h;
    if (!h) { $('hintText').textContent = 'You know the ropes. Win the battle!'; $('hintStep').textContent = ''; $('hintGo').style.display = 'none'; return; }
    $('hintText').textContent = h.t; $('hintStep').textContent = alert ? 'Heads up' : `Step ${i + 1} of ${list.length}`; $('hintGo').style.display = h.at ? '' : 'none'; box.classList.toggle('alert', !!alert); }
  toast(t, kind) { if (this.toasts.some(x => x.t === t)) return; this.toasts.push({ t, kind, life: 4 }); this.toastDirty = 1; }
  toastTick(dt) { for (const x of this.toasts) x.life -= dt; const n = this.toasts.length; this.toasts = this.toasts.filter(x => x.life > 0).slice(-4); if (n !== this.toasts.length || this.toastDirty) { this.toastDirty = 0; $('toasts').innerHTML = this.toasts.map(x => `<div class="toast ${x.kind || ''}">${x.t}</div>`).join(''); } }
  // who answers for a group: the hero, or else the kind there is most of
  speaker() { const us = this.mine(), n = {}; for (const u of us) n[u.type] = (n[u.type] || 0) + (u.d.hero ? 1e3 : 1); const t = Object.keys(n).sort((a, b) => n[b] - n[a])[0], of = us.filter(u => u.type === t); return of.length ? pack(of[Math.random() * of.length | 0]) : null; }
  voice(k) { const t = this.speaker(); if (!t || !this.snd.talk.say(t, k)) this.snd.play(k === 'attack' ? 'ack2' : 'ack'); }
  /** The sound of whatever was just selected: troops answer, a building makes its own short sound. */
  greet() { const b = this.g.sel[0]; if (!b) return; if (this.mine().length) this.voice('select'); else if (b.cls === 'bldg' && b.side !== 'e') this.snd.talk.building(b, this.fac); }
  warmUp() { const T = this.snd.talk; T.warm(this.fac === 'army' ? 'army-base' : 'alien-base'); for (const u of this.g.units('p')) T.warm(pack(u)); }
  sound(k, e) { if (e && e.x != null && !this.onScreen(e) && k !== 'strike') return; const at = e && e.x != null ? this.r.toScreen(cx(e), cy(e), 1) : null; this.snd.play(k, at && { pan: Math.max(-0.7, Math.min(0.7, (at.x / this.r.W - 0.5) * 1.4)), near: Math.max(0.45, Math.min(1, 1.25 - this.r.sd / 130)) }); }
}

// ---------- tiny synth: every sound is made on the fly, so nothing to download ----------
class Sound {
  constructor() { this.on = localStorage.getItem('ava.sound') !== '0'; this.last = {}; this.talk = new Voices(this); }
  // The first click may start sound, so the battle sounds are built then, one at a time so play never stalls.
  async bank() { if (this.shots) return; this.shots = {}; const { ZZFX } = await import('../vendor/zzfx.js'); ZZFX.audioContext.close(); for (const k in RECIPES) { const V = []; for (const p of [0.94, 1, 1.07]) { const a = mix((...q) => ZZFX.buildSamples(...q), ZZFX.sampleRate, k, p), b = this.ctx.createBuffer(1, a.length, ZZFX.sampleRate); b.copyToChannel(a, 0); V.push(b); await new Promise(f => setTimeout(f, 8)); } this.shots[k] = V; } }
  /** Play a battle sound: at = { pan: -1 to 1, near: 0 to 1 }. False when it is not built yet, and the simple version plays. */
  shot(k, at) { const V = this.shots?.[k]; if (!V) return false; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = V[Math.random() * 3 | 0]; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = at?.near ?? 1; p.pan.value = at?.pan ?? 0; s.connect(g).connect(p).connect(this.master); s.start(); return true; }
  resume() { if (!this.ctx) { try { this.ctx = new AudioContext(); this.master = this.ctx.createGain(); this.master.gain.value = 0.35; const lim = this.ctx.createDynamicsCompressor(); this.master.connect(lim).connect(this.ctx.destination); this.bank().catch(() => { }); } catch { } } this.ctx?.resume?.(); }
  noise(d) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; }
  play(k, at) { if (!this.on || !this.ctx) return; const now = this.ctx.currentTime; const gap = { bullet: 0.05, flak: 0.09, pulse: 0.06, melee: 0.08, acid: 0.09, beam: 0.08, zap: 0.08 }[k] ?? 0.04; if (now - (this.last[k] || 0) < gap) return; this.last[k] = now; const c = this.ctx; if (RECIPES[k] && this.shot(k, at)) return;
    const env = (node, v, d) => { const g = c.createGain(); g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(0.001, now + d); node.connect(g); g.connect(this.master); return g; };
    const tone = (f, d, v = 0.2, type = 'square', f2) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, now); if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + d); env(o, v, d); o.start(now); o.stop(now + d); };
    const burst = (d, v, lp) => { const s = this.noise(d), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); env(f, v, d); s.start(now); };
    switch (k) { case 'flak': case 'bullet': burst(0.07, 0.25, 3000); break; case 'rocket': case 'salvo': burst(0.4, 0.3, 900); tone(300, 0.3, 0.05, 'sawtooth', 80); break; case 'shell': burst(0.5, 0.5, 500); break; case 'acid': tone(500, 0.15, 0.08, 'sawtooth', 150); burst(0.1, 0.1, 2000); break; case 'sonic': case 'zap': case 'pulse': case 'beam': tone(1200, 0.18, 0.06, 'sine', 300); break; case 'melee': burst(0.06, 0.2, 1200); tone(200, 0.06, 0.05); break;
      case 'impact': burst(0.3, 0.3, 700); break; case 'die': tone(240, 0.2, 0.06, 'triangle', 90); break; case 'boomBig': case 'collapse': burst(1.0, 0.6, 400); break; case 'strike': tone(80, 1.2, 0.2, 'sawtooth', 40); burst(1.4, 0.5, 300); break;
      case 'click': tone(900, 0.03, 0.05); break; case 'ack': tone(520, 0.06, 0.05, 'triangle'); break; case 'ack2': tone(380, 0.08, 0.06, 'square'); break; case 'no': tone(200, 0.15, 0.08, 'square', 120); break; case 'place': burst(0.15, 0.15, 800); break;
      case 'done': tone(660, 0.1, 0.06, 'triangle'); setTimeout(() => this.play('_d2'), 90); break; case '_d2': tone(880, 0.15, 0.06, 'triangle'); break; case 'ready': tone(740, 0.07, 0.05, 'triangle'); break; case 'levelup': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => { const n = this.ctx.currentTime, o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(0.08, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.25); o.connect(g); g.connect(this.master); o.start(n); o.stop(n + 0.25); }, i * 110)); break;
      case 'alarm': tone(660, 0.18, 0.08, 'square'); setTimeout(() => this.play('_a2'), 200); break; case '_a2': tone(520, 0.2, 0.08, 'square'); break; case 'rally': tone(440, 0.3, 0.08, 'sawtooth', 880); break; case 'enter': tone(300, 0.08, 0.05); break; } }
}
