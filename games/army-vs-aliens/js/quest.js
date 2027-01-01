// Missions in stages. A battle's file lists them under `stages`, and they are played in order:
//   take    clear a place and hold it. guards wait there, a counterattack may come. Until it is taken the enemy base sleeps
//           and every bridge is barricaded, so nobody can walk round the place to the enemy base.
//   camp    workers arrive and supplies lie around. Build the main building.
//   army    gather n fighting units, and reach base level lvl if it is given
//   smash   destroy every enemy building of one type
//   go, free, escort, hold, haul, stop, race, guard and smash with a tag: see js/errands.js
//   finish  the battle's own goal, from levels/index.js
// Any stage can have arrive: { at, units }, friends who join you when it begins.
// Any stage can have mend: which of the blown bridges is laid again when it begins.
// No drawing here. Once the place is taken, the battle can be won early by reaching its own goal. A battle whose goal is 'mission' is won with its last stage.
import { BUILDINGS, SIDES, UNITS } from './data.js';
import { T } from './map.js';
import { cx, cy, edgeDist } from './game.js';
import { KINDS, list, place, settle, watch } from './errands.js';

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ZONE = 6.5, HOLD = 20, LOOT = [{ b: 70 }, { a: 70 }, { c: 45 }];
const kind = s => s.t === 'smash' && !s.tag ? null : KINDS[s.t]; // the stages that errands.js looks after
const fights = u => u.d.w && !u.d.worker;

/** What a stage asks for, in one line. */
export function goalText(L, s, side) { const F = SIDES[side]; if (kind(s)) return kind(s).goal(s, side); switch (s.t) {
  case 'take': return `Take ${s.name} and hold it`;
  case 'camp': return `Set up camp: build a ${BUILDINGS[F.hall].name}`;
  case 'army': return `Gather an army of ${s.n}${s.lvl ? ` and upgrade to a ${F.levels[s.lvl - 1]}` : ''}`;
  case 'smash': return `Destroy their ${BUILDINGS[s.type].name}`;
  default: return L.goal === 'kill' ? `Destroy the enemy ${BUILDINGS[L.target].name}` : L.goal === 'survive' ? 'Hold out' : 'Destroy every enemy building'; } }

/** Where a small force sets out from: open ground, a fair walk from the camp site and well away from the enemy. */
export function landing(M) { const p = M.pBase, e = M.eBase, far = D(p, e); let best = null, bs = -1e9;
  for (let y = 5; y < M.n - 5; y += 2) for (let x = 5; x < M.n - 5; x += 2) { const q = { x, y }, d = D(q, p); if (d < 22 || d > 34 || D(q, e) < far * 0.62 || !M.walk(x, y)) continue; let free = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) free += M.walk(x + i, y + j); if (free < 50) continue;
    const way = M.path(x, y, p.x, p.y), end = way[way.length - 1]; if (!end || D(end, p) > 4) continue; let w = 0, a = q; for (const b of way) { w += D(a, b); a = b; } if (w > 52) continue; const s = free - Math.abs(w - 30) * 1.5; if (s > bs) { bs = s; best = q; } }
  return best || { x: p.x + 14, y: p.y }; }

export class Quest {
  constructor(g, from) { this.g = g; this.list = g.L.stages; this.i = 0; this.t = 0; this.hold = 0; this.crates = []; const s = this.list[0], p = s.t === 'take' && s.at ? place(g, s.at) : g.map.pBase; this.from = from; this.zone = { x: p.x, y: p.y, r: ZONE, name: s.name };
    for (const k of s.guard?.bldg || []) { let b = null; for (let r = 3; r < 7 && !b; r++) for (let a = 0; a < 16 && !b; a++) { const w = Math.atan2(from.y - p.y, from.x - p.x) + a * 2.4, x = Math.round(p.x + Math.cos(w) * r) - 1, y = Math.round(p.y + Math.sin(w) * r) - 1; if (!g.siteProblem(k, 'e', x, y)) b = g.addBldg(k, 'e', x, y, true); } if (b && s.at) b.post = true; }
    const us = list(s.guard?.units), at = g.map.spread(p.x, p.y, us.length * 3); this.guards = us.map((t, i) => { const q = at[i * 3 % at.length]; return g.addUnit(t, 'e', q.x, q.y); }); this.close(); settle(this); this.begin(s); }
  // a row of walls across every bridge, in the enemy's own style. They belong to nobody, so nothing can shoot them down
  close() { const g = this.g, M = g.map, type = g.fac.e === 'army' ? 'sandbags' : 'fence'; this.gates = []; if (!this.asleep) return;
    for (const b of M.bridges) { const o = Math.floor((b.a + b.b) / 2); for (let k = 0; k < 3; k++) { const x = b.vert ? b.s + k : o, y = b.vert ? o : b.s + k; if (M.walk(x, y)) this.gates.push(g.addBldg(type, 'n', x, y, true)); } }
    // the ground on our side of the river, trees and houses included
    const N = M.n, near = this.near = new Uint8Array(N * N), todo = [Math.floor(this.zone.y) * N + Math.floor(this.zone.x)]; near[todo[0]] = 1;
    while (todo.length) { const c = todo.pop(), x = c % N, y = (c / N) | 0; for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + d) * N + x + a; if (M.in(x + a, y + d) && !near[k] && M.t[k] !== T.WATER && M.block[k] !== 4) { near[k] = 1; todo.push(k); } } } }
  /** Is this spot behind the barricades? */
  shut(p) { return !!p && this.gates.length > 0 && this.g.map.in(Math.floor(p.x), Math.floor(p.y)) && !this.near[Math.floor(p.y) * this.g.map.n + Math.floor(p.x)]; }
  /** Do the barricades keep these two apart? Then only a shot across the river will do, and nobody goes looking for a way round. */
  parted(u, e) { return this.gates.length > 0 && this.shut(u) !== this.shut({ x: cx(e), y: cy(e) }) && edgeDist(u, e) > u.d.w.range; }
  unlock() { const g = this.g; for (const b of this.gates) { b.gone = true; g.map.mark(b.x, b.y, b.d.size, 0, -1); g.sel = g.sel.filter(s => s !== b); g.fx.push({ k: 'salvage', x: b.x + 0.5, y: b.y + 0.5, t: 0, T: 0.6, ent: b }); } this.gates = []; }
  get now() { return this.list[this.i]; }
  get asleep() { return this.now.t === 'take' && !this.now.awake; }                       // the enemy base waits until the place is taken
  get quiet() { return this.asleep || !!this.g.L.squad; }                // and in a battle without bases it never does anything
  get fuelling() { return this.now.gift; }
  get calm() { return this.asleep || this.now.calm || this.now.t === 'camp' && this.t < 240; } // no attack waves while the camp goes up
  get count() { return this.g.units('p').filter(fights).length; }
  // one line with the numbers in it, for the list on screen
  text() { const s = this.now, base = goalText(this.g.L, s, this.g.fac.p); if (kind(s)) return kind(s).text(this, s, base); if (s.t === 'take') return this.inside ? `${base}: ${this.foe ? 'enemies are still there' : `${Math.floor(this.hold)} of ${HOLD} seconds`}` : base; if (s.t === 'army') return `${base} (${Math.min(s.n, this.count)} of ${s.n})`; return base; }
  /** The places the stage is about, for the rings on the ground and on the small map. */
  spots() { const k = kind(this.now); return k ? k.spots(this, this.now) : []; }
  get part() { return this.hold / HOLD; }
  step(dt) { this.t += dt; this.loot(); if (this.now.t === 'escort') this.convoy.drive(dt); if (this.now.t === 'stop') this.run.drive(dt); if ((this.tick = (this.tick || 0) - dt) > 0) return; this.tick = 0.25; const g = this.g, s = this.now, z = this.zone; let done = false;
    watch(this); if (g.over) return; if (kind(s)) done = kind(s).step(this, s); else if (s.t === 'take') { this.inside = g.units('p').some(u => fights(u) && !u.air && !u.inside0 && D(u, z) < z.r); this.foe = g.units('e').some(u => !u.air && D(u, z) < z.r + 2) || g.bldgs('e').some(b => !b.d.site && D({ x: b.x + b.d.size / 2, y: b.y + b.d.size / 2 }, z) < z.r + 1.5);
      if (this.inside && !this.foe) this.hold += 0.25; if (s.counter && !this.countered && this.hold > HOLD * 0.35) this.counter(s.counter); done = this.hold >= HOLD; }
    else if (s.t === 'camp') done = g.bldgs('p').some(b => b.d.hall && b.built >= 1);
    else if (s.t === 'army') done = this.count >= s.n && g.level.p >= (s.lvl || 1);
    else if (s.t === 'smash') done = !g.bldgs('e').some(b => b.type === s.type);
    if (done && this.i < this.list.length - 1) { this.i++; this.t = 0; if (!this.asleep) this.unlock(); this.begin(this.now); g.hooks.stage?.(this.i, this.now); } else if (done && !g.over && (kind(s) || g.L.goal === 'mission')) g.over = 'win'; }
  // the enemy comes back for the place along the road from its base
  counter(units) { this.countered = true; const g = this.g, z = this.zone, R = g.map.roads.map(r => r.pts.find(p => { const d = Math.hypot(p[0] - z.x, p[1] - z.y); return d > 17 && d < 22 && !g.map.seen('p', p[0], p[1]); })).filter(Boolean)[0], a = Math.atan2(g.map.eBase.y - z.y, g.map.eBase.x - z.x), q = R ? { x: R[0], y: R[1] } : { x: z.x + Math.cos(a) * 19, y: z.y + Math.sin(a) * 19 };
    const us = list(units), at = g.map.spread(q.x, q.y, us.length), all = us.map((t, i) => g.addUnit(t, 'e', (at[i] || q).x, (at[i] || q).y)); g.order(all, 'amove', { x: z.x, y: z.y }); g.hooks.wave?.(-1, z); }
  begin(s) { const g = this.g, z = this.zone; if (s.arrive) { const p = place(g, s.arrive.at), us = list(s.arrive.units), at = g.map.spread(p.x, p.y, us.length); us.forEach((t, i) => { const q = at[i] || p; g.addUnit(t, 'p', q.x, q.y); }); } if (s.mend !== undefined && g.map.blown) { const b = g.map.mend(s.mend); g.hooks.mended?.(b); } kind(s)?.begin?.(this, s); if (s.t !== 'camp') return; const want = [];
    for (let i = 0; i < (s.crates || 0); i++) { const a = i * 2.4, r = 4 + (i % 3) * 2.4, p = g.map.spread(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, 1)[0]; if (p && !this.crates.some(c => D(c, p) < 1.2)) this.crates.push({ id: g.id++, x: p.x, y: p.y, give: LOOT[i % 3] }); }
    const w = Math.atan2(this.from.y - z.y, this.from.x - z.x); for (const t of list(s.help)) want.push(t); const at = g.map.spread(z.x + Math.cos(w) * 12, z.y + Math.sin(w) * 12, want.length), us = want.map((t, i) => { const p = at[i] || z; return g.addUnit(t, 'p', p.x, p.y); }); if (us.length) g.order(us, 'move', { x: z.x, y: z.y + 2 }); this.sent = us; }
  // anyone on the ground picks up supplies by walking over them
  loot() { if (!this.crates.length) return; const g = this.g; this.crates = this.crates.filter(c => { const u = g.live.find(u => u.cls === 'unit' && u.side === 'p' && !u.dead && !u.air && !u.inside0 && D(u, c) < 1.3); if (!u) return true; for (const k in c.give) { g.res.p[k] += c.give[k]; g.hooks.gain?.(u, { k, n: c.give[k], found: 1 }); } g.hooks.sound?.('place', u); return false; }); }
}
