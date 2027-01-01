// More kinds of mission stages, and the outposts and patrols that go with them. js/quest.js plays them in order.
//   go      bring n units to a place
//   free    break open the buildings where your people or beasts are held. They join you
//   escort  see a convoy along its road (map.exit in the battle's file) to the edge of the map. need: how many must make it
//   hold    keep a place or a building for so many seconds while waves come in
//   haul    bring home n of supply k while waves come in
//   smash   destroy the buildings of the camps with this tag
//   stop    stop the enemy's trucks on their road (map.track in the battle's file). runs: when each convoy sets out, and who is in it. max: how many may get away
//   race    destroy the buildings of the camps with this tag before each one's own clock runs out (times, one for each). max: how many may get away
//   guard   keep at least `need` of your outposts (`posts` in the battle's file) standing for so many seconds while waves go for each of them
// A camp can also have hp, how much its first building can take.
// A place is [x, y] as shares of the map, so [0.5, 0.5] is the middle. No drawing here.
// The battle's own file can also set:
//   camps    outposts that stand there from the start: { at, bldg, units, tag, name, held, answer }. The first building is the one that counts. held: who is locked up inside. answer: who comes when it falls
//   patrols  small groups that walk a round: { units, way }
//   squad    no base and no workers: lost when nobody is left. need: how many of your own have to live
//   drops    on a camp: { first, every, units }. As long as its first building stands it keeps sending attacks, each a little bigger
//   posts    your own outposts that stand there from the start: { at, bldg, hp, name, units }
//   grid     on a camp: when its first building falls, every laser on the map with that grid goes dark
//   limit    seconds until it is too late, with `late` to say why and `clock` to name it. keep: a building type you may not lose, and keepHp how much it can take
//   night    how far each side sees compared with daylight: { p, e }
import { BUILDINGS, SIDES } from './data.js';
import { cx, cy } from './game.js';

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = b => ({ x: cx(b), y: cy(b) }), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const list = u => Array.isArray(u) ? u : Object.entries(u || {}).flatMap(([k, n]) => Array(n).fill(k));
/** Recruit meets a third fewer, Veteran a third more. */
const many = (g, units) => list(units).flatMap((t, i, a) => g.diff === 0 ? i % 3 === 2 && a.length > 2 ? [] : [t] : g.diff === 2 && i % 3 === 2 ? [t, t] : [t]);
const fights = u => u.d.w && !u.d.worker && !u.led && !u.held;
export const place = (g, [x, y]) => g.map.spread(x * g.map.n, y * g.map.n, 1)[0] || { x: x * g.map.n, y: y * g.map.n };
const site = (g, type, side, p) => { const s = BUILDINGS[type].size / 2; for (let r = 0; r < 16; r += 0.7) for (let k = 0, n = Math.max(1, Math.round(r * 5)); k < n; k++) { const a = k / n * 6.283, x = Math.round(p.x + Math.cos(a) * r - s), y = Math.round(p.y + Math.sin(a) * r - s); if (!g.siteProblem(type, side, x, y)) return g.addBldg(type, side, x, y, true); } return null; };
const land = (g, side, units, p) => { const us = list(units), at = g.map.spread(p.x, p.y, us.length * 2); return us.map((t, i) => { const q = at[i * 2 % Math.max(1, at.length)] || p; return g.addUnit(t, side, q.x, q.y); }); };
/** An attack from a spot the player can't see into, if there is one close by. */
const strike = (g, units, p, to) => { const us = land(g, 'e', many(g, units), p); if (us.length) g.order(us, 'amove', { x: to.x, y: to.y }); return us; };

// ---------- what stands and walks there from the start ----------
export function settle(q) { const g = q.g, L = g.L; q.pens = []; q.camps = []; q.rounds = []; q.foes = [];
  for (const c of L.camps || []) { const p = place(g, c.at), bs = list(c.bldg).map(t => site(g, t, 'e', p)).filter(Boolean); if (bs[0]) { bs[0].tag = c.tag; if (c.hp) bs[0].hp = bs[0].max = c.hp; } for (const b of bs) b.post = true; q.camps.push({ c, p, bs });
    if (c.held && bs[0]) { const b = bs[0]; b.pen = c.name; for (const t of list(c.held)) { const u = g.addUnit(t, 'p', cx(b), cy(b)); u.held = true; u.inside0 = b; b.inside.push(u); } q.pens.push({ b, c, p: mid(b), us: b.inside.slice() }); }
    land(g, 'e', many(g, c.units), p); }
  q.posts = (L.posts || []).map(o => { const p = place(g, o.at), bs = list(o.bldg).map(t => site(g, t, 'p', p)).filter(Boolean); if (o.hp && bs[0]) bs[0].hp = bs[0].max = o.hp; land(g, 'p', o.units, p); return { o, b: bs[0], p: bs[0] ? mid(bs[0]) : p }; });
  for (const r of L.patrols || []) { const way = r.way.map(w => place(g, w)); q.rounds.push({ us: land(g, 'e', many(g, r.units), way[0]), way, i: 0 }); }
  if (L.camps) for (const b of g.live) if (b.d.site) b.post = true; // and a place they took is not worth their whole army
  if (L.keepHp) { const b = g.bldgs('p').find(b => b.type === L.keep); if (b) b.hp = b.max = L.keepHp; }
  if (L.limit) q.clock = L.limit; }

/** Runs four times a second, whatever the stage is. */
export function watch(q) { const g = q.g, L = g.L;
  // patrols walk on together once everyone has arrived. Whoever met somebody fights first
  for (const r of q.rounds) { const us = r.us = r.us.filter(u => g.alive(u)); if (us.length && us.every(u => !u.order && !g.alive(u.target)) && (r.wait = (r.wait ?? 2) - 0.25) <= 0) { r.wait = 3; r.i = (r.i + 1) % r.way.length; g.order(us, 'amove', r.way[r.i]); } }
  // doors broken open
  for (const p of q.pens) if (!p.open && !p.us.some(u => u.inside0 && q.g.alive(u))) { p.open = true; for (const u of p.us) { u.held = false; u.show = 1; } g.map.reveal('p', p.p.x, p.p.y, 5, 1); const alive = p.us.filter(u => g.alive(u)).length; g.hooks.freed?.(p.c.name, alive, p.p); if (p.c.answer) { q.foes.push(...strike(g, p.c.answer.units, place(g, p.c.answer.from), p.p)); g.hooks.wave?.(-1, null); } }
  // landers keep sending more
  for (const c of q.camps) { const d = c.c.drops; if (!d || !c.bs[0] || !g.alive(c.bs[0]) || c.bs[0].side !== 'e') continue; c.dt = (c.dt ?? d.first) - 0.25; if (c.dt > 0) continue; c.dt = d.every * [1.25, 1, 0.9][g.diff]; const n = c.dn = (c.dn || 0) + 1, us = list(d.units), t = aim(q); if (t && q.foes.length < 40) { q.foes.push(...strike(g, us.concat(us.slice(0, Math.min(us.length, Math.floor((n - 1) * 1.5)))), c.p, t)); g.hooks.incoming?.(c.p, t); } }
  // an outpost that falls can bring others running, or buy time
  for (const c of q.camps) if (!c.down && c.bs.length && !c.c.held && !(g.alive(c.bs[0]) && c.bs[0].side === 'e')) { c.down = true; if (c.c.grid) dark(q, c.c.grid); if (c.c.more && q.clock) { q.clock += c.c.more; g.hooks.toast?.('p', c.c.say || `${clock(c.c.more)} more on the clock`); } if (c.c.answer) q.foes.push(...strike(g, c.c.answer.units, place(g, c.c.answer.from), c.p)); }
  // attackers who lost their way go on
  if ((q.herd = (q.herd || 0) - 0.25) <= 0) { q.herd = 4; q.foes = q.foes.filter(u => g.alive(u)); const t = aim(q); if (t) for (const u of q.foes) if (!u.order && !g.alive(u.target)) g.order([u], 'amove', t); }
  if (L.need && g.units('p').filter(u => !u.led && !u.d.air).length < L.need) g.lose('Too few are left to finish the job.');
  if (q.clock !== undefined && (q.clock -= 0.25) <= 0) { q.clock = 0; g.lose(L.late || 'You ran out of time.'); } }

// what an attack goes for
const aim = q => { const g = q.g, c = q.convoy, s = q.now; if (c) { const t = c.trucks.find(t => g.alive(t.u)); if (t) return { x: t.u.x, y: t.u.y }; } if (q.spot && s.t === 'hold') return q.spot; const h = g.bldgs('p').find(b => b.d.hall) || g.bldgs('p')[0]; if (h) return { x: cx(h), y: h.y + h.d.size + 1 }; const u = g.units('p').find(fights); return u && { x: u.x, y: u.y }; };

// the power goes out: every laser on this grid stops for good
function dark(q, k) { const g = q.g; let n = 0; for (const c of q.camps) if (c.c.on === k) for (const b of c.bs) if (g.alive(b) && b.side === 'e' && (b.type === 'laser' || b.type === 'prism')) { b.dark = true; n++; g.fx.push({ k: 'warp', x: cx(b), y: cy(b), t: 0, T: 0.3, side: 'e' }); } if (n) g.hooks.toast?.('p', 'The power is out. Their lasers are dark'); }

// waves: { first, every, from: [places], mix: [who comes, wave by wave. The last one repeats and grows] }
function waves(q, s) { const g = q.g, w = s.waves; if (!w) return; q.wt = (q.wt ?? w.first) - 0.25; if (q.wt > 0) return; const i = q.wi = (q.wi ?? -1) + 1; q.wt = w.every * [1.15, 1, 0.9][g.diff]; const t = aim(q); if (!t) return; const over = Math.max(0, i - w.mix.length + 1), us = list(w.mix[Math.min(i, w.mix.length - 1)]), all = us.concat(us.slice(0, Math.floor(us.length * over * 0.15))), from = w.from[i % w.from.length];
  const p = place(g, from); q.foes.push(...strike(g, all, p, t)); g.hooks.incoming?.(p, t); }

// ---------- a convoy on its road ----------
class Convoy { constructor(q, s) { const g = q.g, P = g.map.track, h = g.map.pBase; this.q = q; this.need = s.need; this.home = 0; this.speed = s.speed || 2.1; this.pts = P; this.len = [0]; for (let i = 1; i < P.length; i++) this.len.push(this.len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.end = this.len[this.len.length - 1]; const i0 = P.findIndex(p => Math.hypot(p[0] - h.x, p[1] - h.y) > 6.5), us = list(s.units), s0 = this.len[Math.max(0, i0)] + (us.length - 1) * 3.2;
    this.trucks = us.map((t, i) => { const a = this.at(s0 - i * 3.2), u = g.addUnit(t, 'p', a.x, a.y); u.led = true; u.rot = a.r; if (s.hp) u.hp = u.max = s.hp; return { u, s: s0 - i * 3.2 }; }); this.raids = (s.ambush || []).map(a => ({ ...a })); this.why = ''; }
  at(s) { const L = this.len, P = this.pts; s = Math.max(0, Math.min(this.end - 0.01, s)); let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } const k = (s - L[a]) / Math.max(1e-6, L[b] - L[a]); return { x: P[a][0] + (P[b][0] - P[a][0]) * k, y: P[a][1] + (P[b][1] - P[a][1]) * k, r: Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]) }; }
  get alive() { return this.trucks.filter(t => this.q.g.alive(t.u)); }
  get part() { const l = this.alive[0]; return l ? l.s / this.end : 1; }
  // four times a second: may they drive on? They wait for an escort, and stop when the enemy is close
  think() { const g = this.q.g, T = this.alive; if (!T.length) return; const l = T[0].u, us = g.units('p').filter(u => fights(u) && !u.inside0), near = us.some(u => D(u, l) < 10), foe = g.live.some(e => e.side === 'e' && g.alive(e) && !e.inside0 && e.d.w && !e.d.worker && !(e.d.w.air) && g.map.seen('p', cx(e), cy(e)) && T.some(t => D(t.u, mid(e)) < (e.cls === 'bldg' ? 10.5 : 8.5)));
    this.why = foe ? 'halted, the enemy is close' : near ? '' : 'waiting for an escort';
    for (const a of this.raids) if (!a.done && this.part >= a.at) { a.done = true; const s = T[0].s, c = this.at(s + 3), to = { x: l.x, y: l.y }; for (const side of a.both ? [1, -1] : [a.left ? 1 : -1]) { let p = null; for (let off = 10; off < 18 && !p; off++) { const x = c.x + Math.cos(c.r + side * 1.571) * off, y = c.y + Math.sin(c.r + side * 1.571) * off, k = g.map.spread(x, y, 1)[0]; if (k && !g.map.seen('p', k.x, k.y)) p = k; } p ||= place(g, [c.x / g.map.n, (c.y - 12 * side) / g.map.n]); this.q.foes.push(...strike(g, a.units, p, to)); } g.hooks.ambush?.(to); }
    if (T.length + this.home < this.need) g.lose('Too many trucks were lost.'); }
  drive(dt) { const g = this.q.g; if (this.why) { for (const t of this.trucks) t.u.moving = false; return; } let front = 1e9; for (const t of this.alive) { const go = Math.min(this.speed * dt, front - 3.2 - t.s); if (go > 0) { t.s += go; const a = this.at(t.s); t.u.x = a.x; t.u.y = a.y; t.u.rot = a.r; t.u.moving = true; t.u.anim += go; } else t.u.moving = false; front = t.s; if (t.s >= this.end - 1.5) { t.u.gone = true; this.home++; g.hooks.gain?.(t.u, { k: 'a', n: 0, found: 1, say: 'Through!' }); } } } }

// ---------- enemy trucks on their road ----------
class Run { constructor(q, s) { this.q = q; this.s = s; this.pts = q.g.map.track; this.len = [0]; const P = this.pts; for (let i = 1; i < P.length; i++) this.len.push(this.len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.end = this.len[P.length - 1]; this.t = 0; this.trucks = []; this.away = 0; this.stopped = 0; this.next = 0; this.all = s.runs.reduce((n, r) => n + r.trucks, 0); this.at = Convoy.prototype.at; }
  think() { const { g } = this.q, { runs, hp, max } = this.s; this.t += 0.25; const r = runs[this.next];
    if (r && (this.t >= r.at || this.next && !this.trucks.length && this.t > r.at - 40)) { this.next++; const own = []; for (let i = 0; i < r.trucks; i++) { const s = (r.trucks - i) * 3.4, a = this.at(s), u = g.addUnit('transport', 'e', a.x, a.y); u.led = true; u.rot = a.r; u.hp = u.max = hp; own.push({ u, s }); } this.trucks.push(...own); const a = this.at(2), lead = own[0]; own.guard = land(g, 'e', many(g, r.guard), a); for (const u of own.guard) u.with = lead; g.hooks.incoming?.(a, this.at(20)); }
    const T = this.trucks; for (const t of T.slice()) if (!g.alive(t.u)) { this.stopped++; T.splice(T.indexOf(t), 1); } else if (t.s >= this.end - 1.5) { t.u.gone = true; this.away++; T.splice(T.indexOf(t), 1); }
    for (const u of g.units('e')) if (u.with && !g.alive(u.target)) { const t = T.includes(u.with) ? u.with : T[0]; if (t && (!u.order || D(u.goal || u, t.u) > 9)) { const a = this.at(t.s + 7); g.order([u], 'amove', { x: a.x, y: a.y }); } }
    if (this.away > max) g.lose('Too many trucks got away.'); return this.next >= runs.length && !T.length; }
  drive(dt) { let front = 1e9; for (const t of this.trucks) { const go = Math.min((this.s.speed || 1.5) * (t.u.stun > 0 ? 0.3 : 1) * dt, front - 3.2 - t.s); if (t.u.stun > 0) t.u.stun -= dt; if (go > 0) { t.s += go; const a = this.at(t.s); t.u.x = a.x; t.u.y = a.y; t.u.rot = a.r; t.u.moving = true; t.u.anim += go; } else t.u.moving = false; front = t.s; } } }
const upright = q => q.posts.filter(p => p.b && q.g.alive(p.b) && p.b.side === 'p');

// ---------- the kinds of stages ----------
export const KINDS = {
  go: { goal: s => `${s.home ? 'Bring' : 'Lead'} ${s.n} ${s.home ? 'home to' : 'of yours to'} ${s.name}`, begin(q, s) { q.spot = { ...place(q.g, s.at), r: s.r || 5, name: s.name }; },
    step(q, s) { q.near = q.g.units('p').filter(u => !u.led && !u.held && !u.air && D(u.inside0 || u, q.spot) < q.spot.r).length; return q.near >= s.n; }, text: (q, s, t) => `${t} (${Math.min(s.n, q.near || 0)} of ${s.n})`, spots: q => [q.spot] },
  free: { goal: s => s.goal, step: q => q.pens.every(p => p.open), text: (q, s, t) => q.pens.length > 1 ? `${t} (${q.pens.filter(p => p.open).length} of ${q.pens.length})` : t, spots: q => q.pens.filter(p => !p.open).map(p => ({ ...p.p, r: 3.2, name: p.c.name })) },
  escort: { goal: s => `See ${s.need} of ${list(s.units).length} trucks to ${s.to}`, begin(q, s) { q.convoy = new Convoy(q, s); }, step(q) { q.convoy.think(); return q.convoy.home >= q.convoy.need && !q.convoy.alive.length; },
    text: (q, s, t) => { const c = q.convoy; return `${t}: ${Math.round(c.part * 100)}% of the way, ${c.alive.length + c.home} left${c.why ? `. The convoy is ${c.why}` : ''}`; }, spots: q => { const c = q.convoy, l = c.alive[0], e = c.at(c.end); return [...(l ? [{ x: l.u.x, y: l.u.y, r: 2.6, name: 'Convoy' }] : []), { x: e.x, y: e.y, r: 4, name: q.now.to }]; } },
  hold: { goal: s => `${s.goal || `Hold ${s.name}`} for ${s.time >= 120 ? `${s.time / 60} minutes` : `${s.time} seconds`}`, begin(q, s) { const b = s.type && q.g.bldgs('p').find(b => b.type === s.type), p = b ? mid(b) : s.at ? place(q.g, s.at) : q.g.map.pBase; q.spot = { ...p, r: s.r || 4, name: s.name }; q.left = s.time; q.wt = undefined; q.wi = undefined; },
    step(q, s) { waves(q, s); q.left -= 0.25; if (s.type && !q.g.has('p', s.type)) q.g.lose(`You lost the ${BUILDINGS[s.type].name}.`); if (q.left > 0) return false; if (s.gift && !q.g.tech.p.has(s.gift)) q.g.finishTech('p', s.gift); return true; }, text: (q, s) => `${s.goal || `Hold ${s.name}`}: ${clock(Math.max(0, q.left))}`, spots: q => [q.spot] },
  haul: { goal: (s, side) => `Bring ${s.n} ${SIDES[side].res[s.k].toLowerCase()} home`, begin(q, s) { q.had = q.g.brought.p[s.k]; q.wt = undefined; q.wi = undefined; }, step(q, s) { waves(q, s); return q.g.brought.p[s.k] - q.had >= s.n; }, text: (q, s, t) => `${t}: ${Math.min(s.n, Math.floor(q.g.brought.p[s.k] - q.had))} of ${s.n}`, spots: () => [] },
  stop: { goal: s => s.goal, begin(q, s) { q.run = new Run(q, s); }, step: q => q.run.think(), text: (q, s, t) => { const r = q.run; return `${t}: ${r.stopped} of ${r.all} stopped, ${r.away} got away (${s.max} may)`; }, spots: q => { const r = q.run, e = r.at(r.end), seen = r.trucks.filter(t => q.g.map.seen('p', t.u.x, t.u.y)); return [...seen.slice(0, 1).map(t => ({ x: t.u.x, y: t.u.y, r: 2.6, name: 'Convoy' })), { x: e.x, y: e.y, r: 4, name: 'Their way out' }]; } },
  race: { goal: s => s.goal, begin(q, s) { q.race = q.camps.filter(c => c.c.tag === s.tag).map((c, i) => ({ c, b: c.bs[0], left: s.times[i] * [1.2, 1, 0.9][q.g.diff], gone: false })); },
    step(q, s) { const g = q.g; for (const r of q.race) if (!r.gone && g.alive(r.b) && (r.left -= 0.25) <= 0) { r.gone = true; g.fx.push({ k: 'burst', x: r.c.p.x, y: r.c.p.y, r: 4, t: 0, T: 0.7, side: 'e' }); g.hooks.sound?.('strike', r.b); g.hooks.toast?.('p', s.late); } if (q.race.filter(r => r.gone).length > s.max) g.lose(s.lost); return q.race.every(r => r.gone || !g.alive(r.b)); },
    text: (q, s, t) => { const on = q.race.filter(r => !r.gone && q.g.alive(r.b)).sort((a, b) => a.left - b.left); return `${t}: ${q.race.filter(r => !r.gone && !q.g.alive(r.b)).length} of ${q.race.length}${on.length ? `. Next one leaves in ${clock(Math.max(0, on[0].left))}` : ''}`; },
    spots: q => q.race.filter(r => !r.gone && q.g.alive(r.b)).map(r => ({ ...mid(r.b), r: r.b.d.size * 0.75 + 0.8, name: `${r.c.c.name} ${clock(Math.max(0, r.left))}` })) },
  guard: { goal: s => s.goal, begin(q, s) { q.left = s.time; q.wt = s.waves.first; q.wi = -1; },
    step(q, s) { const g = q.g, up = upright(q); if ((q.wt -= 0.25) <= 0 && q.left > 40) { const w = s.waves, i = ++q.wi, k = [0, 1, 2, 1, 0, 2][i % 6] % q.posts.length, to = q.posts[k], from = (w.from[k] || w.from[0]), t = up.includes(to) ? to : up[0]; q.wt = w.every * [1.2, 1, 0.9][g.diff]; if (t) { const p = place(g, from); q.foes.push(...strike(g, w.mix[Math.min(i, w.mix.length - 1)], p, { x: t.p.x, y: t.p.y + 2 })); g.hooks.incoming?.(p, t.p); } }
      if (up.length < s.need) g.lose(s.lost); q.left -= 0.25; return q.left <= 0; },
    text: (q, s, t) => `${t}: ${clock(Math.max(0, q.left))}, ${upright(q).length} standing (keep ${s.need})`, spots: q => upright(q).map(p => ({ ...p.p, r: 3.4, name: p.o.name })) },
  smash: { goal: s => s.goal, step: (q, s) => !left(q, s).length, text: (q, s, t) => { const n = left(q, s).length, a = q.camps.filter(c => c.c.tag === s.tag).length; return a > 1 ? `${t} (${a - n} of ${a})` : t; }, spots: (q, s) => left(q, s).map(b => ({ ...mid(b), r: b.d.size * 0.75 + 0.8, name: s.mark || b.d.name })) },
};
const left = (q, s) => q.camps.filter(c => c.c.tag === s.tag).map(c => c.bs[0]).filter(b => q.g.alive(b) && b.side === 'e');
