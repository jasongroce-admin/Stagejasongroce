// Game simulation: units, buildings, resources, orders, combat, research and the enemy AI.
// No drawing here, so it also runs in Node for tests.
import { UNITS, BUILDINGS, TECH, NODES, SIDES, POWERS, PADS, PORTAL, SALVAGE, gap, REFUND, RANKS, reaches, held, OPENS, OFF } from './data.js';
import { Map, T, rng } from './map.js';
import { tricks, job, isJob, wreck, salvage, capture, captureWhy, flip, placeSites, aiTricks } from './tricks.js';
import { Survival, plain } from './survival.js';
import { WAVES } from './perks.js';
import { Quest, landing } from './quest.js';
import { hunt, hunting, charges, wooded, armed } from './hunt.js';
import { HEAVY, sharp, farther, pierce, scorch, sheltered, arsenal, aiArsenal, inf7, veh7 } from './arms.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const cx = e => e.cls === 'bldg' ? e.x + e.d.size / 2 : e.cls === 'node' ? e.x + e.size / 2 : e.x, cy = e => e.cls === 'bldg' ? e.y + e.d.size / 2 : e.cls === 'node' ? e.y + e.size / 2 : e.y;
export const edgeDist = (u, e) => { if (e.cls !== 'bldg' && e.cls !== 'node') return dist(u, e); const s = e.cls === 'bldg' ? e.d.size : e.size; const dx = Math.max(e.x - u.x, 0, u.x - (e.x + s)), dy = Math.max(e.y - u.y, 0, u.y - (e.y + s)); return Math.hypot(dx, dy); };

// how much ground each unit takes up, as a radius in tiles
const ROOM = { tank: 0.95, howitzer: 0.9, jeep: 0.7, bike: 0.5, transport: 0.85, boat: 1, manta: 1, armadillo: 0.9, skiff: 0.75, recon: 0.8, owl: 0.7, tortoise: 1.05, quillback: 0.8, railgun: 0.8, shrimp: 0.85, titan: 1.1, mammoth: 1.15, stealth: 1.2, bat: 1.1, gunship: 1.1, lancebill: 1, octopus: 0.85, giant: 1.0, hound: 0.6, cow: 0.5, slothcat: 0.4, mole: 0.4, chameleon: 0.45, eel: 0.5 }, room = u => ROOM[u.type] || (u.big ? 0.7 : 0.34);

// Can the enemy see this unit? Stealth jets hide until they fire, chameleons once they stand still, hunters among trees.
export const hidden = e => e.cls === 'unit' && !e.dead && !(e.show > 0) && (e.type === 'stealth' || !!e.d.sneak && (e.still || 0) > 1.2 || !!e.d.hunter && !!e.cover);
const NOSE = 1.4; // how close somebody has to come to notice a hunter in the trees
const MOST = 250; // the biggest army a side can feed
const ROUTES = 9000; // map tiles searched for paths in one step
const INSTANT = new Set(['flame', 'rail', 'snap', 'laser', 'flak', 'bullet', 'pulse', 'beam', 'zap', 'sonic', 'melee']);

export class Game {
  constructor(cfg) {
    this.cfg = cfg; this.time = 0; this.ents = []; this.id = 1; this.events = []; this.hooks = {}; this.over = null; this.diff = cfg.diff ?? 1;
    this.fac = { p: cfg.side, e: cfg.side === 'army' ? 'aliens' : 'army' };
    const L = cfg.level; this.L = L; this.map = new Map(L.size, cfg.seed ?? 7, { river: L.river !== false, ...L.map });
    this.boon = plain(); this.brought = { p: { a: 0, b: 0, c: 0 }, e: { a: 0, b: 0, c: 0 } }; this.res = { p: { ...L.start.res }, e: { a: 300, b: 400, c: 150, ...(L.enemyRes || {}) } };
    this.tech = { p: new Set(), e: new Set() }; this.level = { p: 1, e: 1 }; this.powerCd = { p: 0, e: 0 }; this.rallyCd = 0; this.sel = []; this.groups = {}; this.formation = { p: 'box', e: 'box' };
    this.byId = new globalThis.Map(); this.live = []; this.proj = []; this.fx = []; this.portals = []; this.charges = []; this.mines = []; this.waiting = []; this.stats = { p: { killed: 0, lost: 0, built: 0 }, e: { killed: 0, lost: 0, built: 0 } };
    const M = this.map;
    for (const t of M.trees) this.addNode('tree', t.x, t.y, 1, { look: t.kind, v: t.v });
    for (const s of M.spots) this.addNode(s.kind, s.x, s.y, 2);
    const from = L.land ? { x: M.n * L.land[0], y: M.n * L.land[1] } : L.stages?.[0].t === 'take' && !L.stages[0].at ? landing(M) : M.pBase; this.setupSide('p', from, L.start); const foes = L.enemyStart, seat = foes.units || []; // on Recruit the enemy starts with a third fewer fighters
    if (L.hero && this.hero) this.hero.d = { ...this.hero.d, name: L.hero }; // promoted along the way
    if (L.dock) this.moor('p', L.dock, L.ferry || 1);
    this.setupSide('e', M.eBase, this.diff ? foes : { ...foes, units: seat.filter((u, i) => UNITS[u].worker || i % 3) }); placeSites(this, rng((cfg.seed ?? 7) * 31 + 5));
    if (L.enemyLvl) this.level.e = L.enemyLvl; this.level.p = L.startLvl || 1;
    this.quest = L.stages ? new Quest(this, from) : null;
    this.surv = L.survival ? new Survival(this, L.survival, rng((cfg.luck ?? 1) * 97 + 3)) : null;
    this.ai = new AI(this, 'e'); this.visT = 0; this.updateVision();
  }
  // ---------- spawning ----------
  addNode(kind, x, y, size, extra = {}) { const n = { id: this.id++, cls: 'node', kind, x, y, size, amount: NODES[kind].amount, max: NODES[kind].amount, ...extra }; this.ents.push(n); this.byId.set(n.id, n); this.map.mark(x, y, size, kind === 'tree' ? 2 : 3, n.id); return n; }
  setupSide(side, base, start) { const fac = this.fac[side]; const hallT = SIDES[fac].hall; let hall = null;
    const bl = start.bldg || [hallT]; const ring = [[0, 0], [6, 0], [-5, 0], [0, 6], [6, 6], [-5, 6], [0, -5], [6, -5], [-5, -5], [11, 1], [-10, 1], [1, 11], [1, -10], [11, -5], [-10, -5], [11, 7], [-10, 7]], fits = (t, x, y) => !this.siteProblem(t, side, x, y);
    let ri = 0; for (const t of bl) { const d = BUILDINGS[t]; let placed = null;
      while (ri < ring.length && !placed) { const [ox, oy] = ring[ri++]; const x = Math.round(base.x - 2 + ox), y = Math.round(base.y - 2 + oy); if (fits(t, x, y)) placed = this.addBldg(t, side, x, y, true); else { for (let k = 0; k < 30 && !placed; k++) { const xx = x + ((k * 7) % 5) - 2, yy = y + ((k * 3) % 5) - 2; if (fits(t, xx, yy)) placed = this.addBldg(t, side, xx, yy, true); } } }
      for (let q = 5; q < 26 && !placed; q++) for (let a = 0; a < 40 && !placed; a++) { const x = Math.round(base.x - d.size / 2 + Math.cos(a * 0.157 + q) * q), y = Math.round(base.y - d.size / 2 + Math.sin(a * 0.157 + q) * q); if (fits(t, x, y)) placed = this.addBldg(t, side, x, y, true); }
      if (placed && d.hall) hall = placed; }
    hall ||= this.ents.find(e => e.side === side && e.cls === 'bldg'); const h = hall || { x: base.x, y: base.y, d: { size: 0 } };
    const spots = this.map.spread(cx(h), cy(h) + (side === 'p' ? 3 : -3), (start.units || []).length * 4 + 24);
    // workers wait together, with the soldiers in their own group beside them
    const taken = new Set(), spot = far => { const k = spots.findIndex((q, i) => !taken.has(i) && (far ? q.x > h.x + h.d.size + 0.6 : q.x < h.x + h.d.size * 0.6)), n = k >= 0 ? k : spots.findIndex((q, i) => !taken.has(i)); taken.add(n); return spots[n]; };
    (start.units || []).forEach((t, i) => { const s = spot(!UNITS[t].worker) || { x: base.x, y: base.y }; this.addUnit(t, side, s.x, s.y); }); }
  addUnit(type, side, x, y) { const d = UNITS[type].gunTech && this.tech[side].has(UNITS[type].gunTech) ? armed(type) : UNITS[type]; const u = { id: this.id++, cls: 'unit', type, d, side, x, y, rot: side === 'p' ? 3.14 : 0, hp: d.hp, max: d.hp, cd: Math.random(), path: [], order: null, carry: null, anim: 0, moving: false, air: !!d.air, big: !!d.big };
    if (d.hero) { if (side === 'p') this.hero = u; else this.eHero = u; } this.ents.push(u); this.live.push(u); this.byId.set(u.id, u); return u; }
  addBldg(type, side, x, y, built) { const d = BUILDINGS[type]; const b = { id: this.id++, cls: 'bldg', type, d, side, x, y, hp: built ? d.hp : d.hp * 0.1, max: d.hp, built: built ? 1 : 0, queue: [], cd: 0, inside: [], store: d.farm ? 100 : 0 };
    this.map.mark(x, y, d.size, d.wall ? 4 : 1, b.id); this.ents.push(b); this.live.push(b); this.byId.set(b.id, b); return b; }
  // a dock on the bank closest to a spot, with boats in the water beside it
  moor(side, [fx, fy], n) { const A = this.fac[side] === 'army', type = A ? 'boathouse' : 'tidepool', N = this.map.n, s = BUILDINGS[type].size; let best = null, bd = 1e9; for (let y = 2; y < N - 4; y++) for (let x = 2; x < N - 4; x++) { const d = Math.hypot(x - N * fx, y - N * fy); if (d < bd && d < 24 && !this.siteProblem(type, side, x, y)) { bd = d; best = { x, y }; } } if (!best) return; this.addBldg(type, side, best.x, best.y, true); const w = this.map.nearestWalk(best.x + 1, best.y + 1, best.x, best.y, true); if (w) this.map.spread(w.x, w.y, n * 9, true).filter((_, i) => i % 9 === 0).forEach(p => this.addUnit(A ? 'boat' : 'manta', side, p.x, p.y)); }
  // ---------- queries ----------
  get(id) { return this.byId.get(id); }
  alive(e) { return e && !e.dead && !e.gone; }
  units(side) { return this.live.filter(e => e.cls === 'unit' && e.side === side && !e.dead && !e.gone); }
  bldgs(side) { return this.live.filter(e => e.cls === 'bldg' && e.side === side && !e.gone); }
  pop(side) { return this.units(side).reduce((s, u) => s + (u.inside0 ? 0 : u.d.pop), 0) + this.bldgs(side).reduce((s, b) => s + b.queue.filter(q => q.unit).reduce((t, q) => t + UNITS[q.unit].pop * (UNITS[q.unit].squad || 1), 0), 0); }
  popCap(side) { return Math.min(MOST, this.bldgs(side).filter(b => b.built >= 1).reduce((s, b) => s + (b.d.pop || 0), side === 'p' ? this.boon.room : 0)); }
  has(side, type) { return this.bldgs(side).some(b => b.type === type && b.built >= 1); }
  canPay(side, c) { const r = this.res[side]; return (r.a >= (c.a || 0)) && (r.b >= (c.b || 0)) && (r.c >= (c.c || 0)); }
  pay(side, c, k = 1) { const r = this.res[side]; for (const q of ['a', 'b', 'c']) r[q] -= (c[q] || 0) * k; }
  // why can't this building stand here? null means it can. Everyone needs room to walk and drive between buildings.
  siteProblem(type, side, x, y) { const d = BUILDINGS[type], s = d.size; if (!this.map.canPlace(x, y, s)) return 'Something is in the way there';
    for (const b of this.live) if (b.cls === 'bldg' && !b.gone) { const g = gap(type, b.type); if (g && Math.max(b.x - (x + s), x - (b.x + b.d.size), b.y - (y + s), y - (b.y + b.d.size)) < g) return 'Too close. Leave a path around the building'; }
    if (d.shore) { let wet = false; for (let j = -2; j < s + 2 && !wet; j++) for (let i = -2; i < s + 2; i++) if (this.map.float(x + i, y + j)) { wet = true; break; } if (!wet) return 'Must stand beside the river'; }
    return null; }
  // Take a building down for part of its price. A site no one has started on is paid back in full. Returns what stands in the way, or null.
  recycle(b) { if (!this.alive(b) || b.cls !== 'bldg') return 'Nothing to recycle'; if (b.d.site) return 'This place belongs to the valley'; if (b.d.hall && !this.bldgs(b.side).some(o => o !== b && o.d.hall && o.built >= 1)) return `This is your only ${b.d.name}. Build another one first`;
    const back = this.refund(b); this.pay(b.side, back, -1); while (b.queue.length) this.cancel(b, 0); if (b.inside.length) this.eject(b);
    b.gone = true; this.map.mark(b.x, b.y, b.d.size, 0, -1); this.sel = this.sel.filter(s => s !== b); this.fx.push({ k: 'salvage', x: cx(b), y: cy(b), t: 0, T: 0.6, ent: b }); this.hooks.sound?.('place', b); return null; }
  refund(b) { const k = b.built <= 0 ? 1 : REFUND, c = {}; for (const q in b.d.cost) c[q] = Math.floor(b.d.cost[q] * k); return c; }
  // why can't the side make this? null means it can
  why(side, kind, key) {
    const d = kind === 'unit' ? UNITS[key] : kind === 'bldg' ? BUILDINGS[key] : TECH[key], fac = SIDES[this.fac[side]], names = SIDES[this.fac[side]].res;
    if (kind === 'bldg' && side === 'p' && this.quest?.now.t === 'camp' && !d.hall) return `Set up your ${BUILDINGS[fac.hall].name} first`;
    if (OFF.has(key)) return 'Switched off on this map';
    if (held(key, this.L.battle)) return `Opens in battle ${OPENS[key]}`;
    if (d.lvl && this.level[side] < d.lvl) return `Needs ${fac.levels[d.lvl - 1]}. Upgrade your ${BUILDINGS[fac.hall].name}`;
    if (kind === 'tech') { if (this.tech[side].has(key)) return 'Done'; if (d.level && this.level[side] >= d.level) return 'Done'; if (d.level && this.level[side] < d.level - 1) return 'Upgrade the step before first';
      if (this.bldgs(side).some(b => b.queue.some(q => q.tech === key))) return 'Already researching'; for (const n of d.need || []) if (!this.has(side, n)) return `Needs a ${BUILDINGS[n].name}`; }
    if (key === 'orbital' && side === 'p' && this.quest?.fuelling) return 'The rocket is still being fuelled';
    if (kind === 'unit' && d.limit && this.units(side).filter(u => u.type === key).length + this.bldgs(side).reduce((s, b) => s + b.queue.filter(q => q.unit === key).length, 0) >= d.limit) return `You can only have ${d.limit} at a time`;
    if (kind === 'unit' && this.pop(side) + d.pop * (d.squad || 1) > this.popCap(side)) return `Not enough room. Build ${BUILDINGS[fac.pop].name}`;
    if (!this.canPay(side, d.cost || {})) { const miss = ['a', 'b', 'c'].filter(q => this.res[side][q] < ((d.cost || {})[q] || 0)).map(q => names[q]); return `Not enough ${miss.join(' and ')}`; }
    return null;
  }
  // ---------- orders ----------
  order(units, cmd, pt, target, queue) {
    units = units.filter(u => u.cls === 'unit' && this.alive(u) && !u.inside0 && !u.led); if (!units.length) return;
    // right-clicking your own carrier puts the troops on board; a click on an open portal sends them through
    if (target && target.cls === 'unit') { if (target.side === units[0].side) { if (target.d.carry && !target.led) { this.board(units.filter(u => u !== target), target); return; } pt = pt || { x: target.x, y: target.y }; target = null; } }
    if (units[0].side === 'p' && this.quest?.shut(pt || target && { x: cx(target), y: cy(target) })) { this.hooks.toast?.('p', `The bridges are blocked. Take ${this.quest.zone.name} first`); return; }
    if (units[0].side === 'p' && this.map.bank) { const q = pt || target && { x: cx(target), y: cy(target) }; if (q && units.some(u => this.parted(u, q.x, q.y)) && !(cmd === 'move' && this.portals.some(p => p.side === 'p' && [p.a, p.b].some(e => dist(e, q) < 1.8)))) this.hooks.toast?.('p', this.fac.p === 'aliens' ? 'The bridges are gone. Load a Manta Ferry or open a portal to get across' : 'The bridges are gone. Load a boat to get across'); }
    if (pt && cmd === 'move') { const P = this.portals.find(p => p.side === units[0].side && [p.a, p.b].some(e => dist(e, pt) < 1.8)); if (P) { this.enterPortal(units, P); return; } }
    // aircraft go home when told to move onto an airfield; scouts look around where they are sent and then come back by themselves
    if (target && target.cls === 'bldg' && target.side === units[0].side && PADS[target.type]) { for (const u of units.filter(u => u.air)) this.home(u, target); units = units.filter(u => !u.air); if (!units.length) return; }
    if (cmd === 'move' && pt) { for (const u of units.filter(u => u.d.scout)) { if (queue && u.order?.t === 'scout') u.order.pts.push({ x: pt.x, y: pt.y }); else this.scout(u, [{ x: pt.x, y: pt.y }]); } if (units.some(u => u.d.scout)) this.hooks.mark?.(pt.x, pt.y, 'move'); units = units.filter(u => !u.d.scout); if (!units.length) return; }
    if (cmd === 'stop' || cmd === 'hold') { for (const u of units) { u.order = cmd === 'hold' ? { t: 'hold' } : null; u.path = []; u.seek = null; u.target = null; } return; }
    // workers strip wrecks and take weakened enemy buildings; anyone on foot can take an empty place by standing beside it
    if (target && target.scrap && target.dead) { const ws = units.filter(u => u.d.worker); for (const u of ws) salvage(this, u, target); units = units.filter(u => !u.d.worker); if (!units.length) return; pt = pt || { x: target.x, y: target.y }; target = null; }
    if (target && target.cls === 'bldg' && target.side === 'n') { pt = { x: cx(target), y: target.y + target.d.size + 0.8 }; target = null; }
    if (target && target.cls === 'bldg' && target.side !== units[0].side && !target.d.site) { const ws = units.filter(u => u.d.worker); if (ws.length) { const no = captureWhy(target); if (no && ws.length === units.length) { this.hooks.toast?.(units[0].side, no); return; } if (!no) for (const u of ws) capture(this, u, target); units = units.filter(u => !u.d.worker); if (!units.length) { this.hooks.mark?.(cx(target), cy(target), 'attack'); return; } } }
    if (target) {
      if (target.cls === 'node' || (target.cls === 'bldg' && target.side === units[0].side && target.d.farm && target.built >= 1)) { const ws = units.filter(u => u.d.worker); for (const u of ws) this.gather(u, target); units = units.filter(u => !u.d.worker); if (!units.length) return; if (target.cls === 'node') { pt = pt || { x: cx(target), y: cy(target) }; target = null; } }
      if (target && target.cls === 'bldg' && target.side === units[0].side) {
        if (target.built < 1 || target.hp < target.max) { const ws = units.filter(u => u.d.worker); for (const u of ws) this.setBuild(u, target); units = units.filter(u => !u.d.worker); }
        if (target.d.garrison && target.built >= 1) { for (const u of units.filter(u => !u.big && !u.air && !u.d.worker)) { u.order = { t: 'enter', e: target }; this.go(u, cx(target), cy(target), true); } return; }
        if (target.d.drop && units.some(u => u.carry)) { for (const u of units.filter(u => u.carry)) { u.order = { t: 'gather', node: u.lastNode || null, phase: 'back', drop: target }; this.go(u, cx(target), cy(target), true, target); } return; }
        pt = { x: cx(target), y: cy(target) + target.d.size / 2 + 1 }; target = null;
      }
      if (target && target.side && target.side !== units[0].side && target.side !== 'n') { const able = units.filter(u => !u.d.w || reaches(u.d.w, target)); if (!able.length) { this.hooks.toast?.(units[0].side, `${units[0].d.name}s can't reach aircraft`); return; } for (const u of able) { if (!u.d.w) { this.go(u, cx(target), cy(target)); u.order = { t: 'move' }; continue; } u.order = { t: 'attack', e: target }; u.target = target; u.path = []; u.repath = 0; } this.hooks.mark?.(cx(target), cy(target), 'attack'); return; }
    }
    if (!pt) return; this.formMove(units, cmd === 'amove' ? 'amove' : 'move', pt, queue); this.hooks.mark?.(pt.x, pt.y, cmd === 'amove' ? 'attack' : 'move');
  }
  // spread the group into its formation around the clicked spot. Every unit gets its own free tile.
  formMove(units, t, pt, queue) {
    const n = units.length, mx = units.reduce((s, u) => s + u.x, 0) / n, my = units.reduce((s, u) => s + u.y, 0) / n, a = Math.atan2(pt.y - my, pt.x - mx);
    const f = this.formation[units[0].side] || 'box', fx = Math.cos(a), fy = Math.sin(a), lx = -fy, ly = fx, sorted = units.slice().sort((p, q) => (q.big ? 1 : 0) - (p.big ? 1 : 0));
    const slots = []; const cols = Math.ceil(Math.sqrt(n));
    for (let i = 0; i < n; i++) { let ox = 0, oy = 0;
      if (f === 'wedge') { const rk = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; ox = i ? sd * rk * 0.9 : 0; oy = -rk * 0.9; }
      else if (f === 'line') { ox = (i - (n - 1) / 2) * 1.05; oy = 0; }
      else if (f === 'flankL' || f === 'flankR') { const sd = f === 'flankL' ? -1 : 1; ox = sd * (i - (n - 1) / 2) * 0.9; oy = -(i - (n - 1) / 2) * 0.7 * sd * sd; }
      else { ox = (i % cols - (cols - 1) / 2) * 1.05; oy = -Math.floor(i / cols) * 1.05; }
      slots.push({ x: pt.x + lx * ox + fx * oy, y: pt.y + ly * ox + fy * oy }); }
    const swing = (f === 'flankL' || f === 'flankR') && Math.hypot(pt.x - mx, pt.y - my) > 10 ? (f === 'flankL' ? -1 : 1) * Math.min(18, Math.hypot(pt.x - mx, pt.y - my) * 0.45) : 0;
    const used = new Set();
    sorted.forEach((u, i) => { let s = slots[i]; const tx = Math.floor(s.x), ty = Math.floor(s.y);
      if (!u.air && !u.d.naval && (!this.map.walk(tx, ty) || used.has(ty * 1000 + tx))) { const alt = this.map.spread(s.x, s.y, 12).find(p => !used.has(Math.floor(p.y) * 1000 + Math.floor(p.x))); if (alt) s = alt; }
      used.add(Math.floor(s.y) * 1000 + Math.floor(s.x));
      const legs = [{ t, x: s.x, y: s.y }]; if (swing && !u.air) legs.unshift({ t, x: Math.max(1, Math.min(this.map.n - 2, (mx + pt.x) / 2 + lx * swing + (s.x - pt.x))), y: Math.max(1, Math.min(this.map.n - 2, (my + pt.y) / 2 + ly * swing + (s.y - pt.y))) });
      if (queue && u.order && u.order.t !== 'hold') (u.queue ||= []).push(...legs); else { u.queue = legs.slice(1); u.order = legs[0]; u.target = null; this.go(u, legs[0].x, legs[0].y); } });
  }
  /** Does a river without bridges lie between this unit and that spot? */
  parted(u, x, y) { const M = this.map; if (!M.bank || u.air || u.d.naval) return false; const a = M.side(u.x, u.y), b = M.side(x, y); return a > 0 && b > 0 && a !== b; }
  go(u, x, y, adjacent, ent) { u.seek = null; u.goal = { x, y }; u.stuck = 0; u.lastD = 1e9;
    if (u.air) { u.landed = null; u.path = [{ x, y }]; return; }
    if (u.d.naval) { u.path = this.map.path(u.x, u.y, x, y, { water: true, max: 9000 }); return; }
    if (this.parted(u, x, y)) { const p = this.map.shore(u.x, u.y, x, y); x = p.x; y = p.y; ent = null; adjacent = false; } // no way over: as near as the bank allows
    if (ent || adjacent) { const e = ent || this.map.occ[Math.floor(y) * this.map.n + Math.floor(x)]; const tgt = typeof e === 'object' ? e : this.get(e); if (tgt && (tgt.cls === 'bldg' || tgt.cls === 'node')) { const s = tgt.cls === 'bldg' ? tgt.d.size : tgt.size; u.path = this.map.path(u.x, u.y, tgt.x + s / 2, tgt.y + s / 2, { adjacent: true, reach: Math.ceil(s / 2) + 0.5 }); this.trimPath(u, tgt); return; } }
    if (this.map.work > ROUTES) { u.path = []; u.seek = { x, y }; this.waiting.push(u); return; } this.plan(u, x, y); }
  // Finding the way is the costliest sum in the game. Each step only does so much of it, so sending two hundred troops off never stalls the picture. The rest set off a moment later.
  plans() { this.map.work = 0; const Q = this.waiting; let i = 0; while (i < Q.length && this.map.work <= ROUTES) { const u = Q[i++], s = u.seek; if (!s || !this.alive(u) || u.inside0) continue; u.seek = null; this.plan(u, s.x, s.y); } if (i) Q.splice(0, i); }
  plan(u, x, y) { u.path = this.map.path(u.x, u.y, x, y); if (u.path.length) { const last = u.path[u.path.length - 1]; if (Math.hypot(last.x - x, last.y - y) < 0.8) last.x = x, last.y = y; } }
  trimPath(u, tgt) { /* stop at the first waypoint that touches the target */ const i = u.path.findIndex(p => edgeDist(p, tgt) < 0.9); if (i >= 0) u.path.length = i + 1; }
  gather(u, node) { u.order = { t: 'gather', node, phase: 'to' }; u.lastNode = node; this.go(u, cx(node), cy(node), true, node); }
  setBuild(u, site) { u.order = { t: 'build', site }; this.go(u, cx(site), cy(site), true, site); }
  placeBuilding(side, type, x, y, workers) { const d = BUILDINGS[type]; if (this.why(side, 'bldg', type) || this.siteProblem(type, side, x, y)) return null;
    this.pay(side, d.cost); const b = this.addBldg(type, side, x, y, false); for (const w of workers) this.setBuild(w, b); this.hooks.sound?.('place', b); return b; }
  train(b, key) { const isU = !!UNITS[key], w = this.why(b.side, isU ? 'unit' : 'tech', key); if (w) return w; if (b.queue.length >= 5) return 'Queue is full'; const d = isU ? UNITS[key] : TECH[key];
    this.pay(b.side, d.cost); b.queue.push(isU ? { unit: key, t: 0, T: d.build } : { tech: key, t: 0, T: d.time }); return null; }
  cancel(b, i) { const q = b.queue[i]; if (!q) return; b.queue.splice(i, 1); this.pay(b.side, (q.unit ? UNITS[q.unit] : TECH[q.tech]).cost, -1); }
  power(side, x, y) { const key = [...this.tech[side]].find(t => TECH[t].power); if (!key || this.powerCd[side] > 0) return false; const P = POWERS[TECH[key].power];
    this.powerCd[side] = P.cd; this.fx.push({ k: 'strike', kind: TECH[key].power, x, y, t: 0, T: 2.2, side, dmg: P.dmg, r: P.radius }); this.hooks.sound?.('strike'); return true; }
  rally(side) { const hero = side === 'p' ? this.hero : this.eHero; if (!this.alive(hero) || this.rallyCd > 0 && side === 'p') return false; if (side === 'p') this.rallyCd = 45; for (const u of this.units(side)) if (dist(u, hero) < 7) u.rally = 15; this.fx.push({ k: 'ring', x: hero.x, y: hero.y, t: 0, T: 0.8, r: 7, side }); this.hooks.sound?.('rally', hero); return true; }
  // ---------- aircraft ----------
  // where a landed aircraft stands: its place on the airfield
  padAt(b, i) { const p = PADS[b.type][i]; return { x: cx(b) + p[0], y: cy(b) + p[1], h: p[2], rot: p[3] }; }
  freePad(b, u) { const used = new Set(this.live.filter(o => o !== u && o.pad && o.pad.b === b && !o.dead && !o.gone).map(o => o.pad.i)); for (let i = 0; i < PADS[b.type].length; i++) if (!used.has(i)) return i; return -1; }
  // fly back and land. Returns false when there is nowhere to land.
  home(u, at) { let best = null, bd = 1e9; for (const b of at ? [at] : this.bldgs(u.side)) { if (!PADS[b.type] || b.built < 1) continue; const i = this.freePad(b, u), d = edgeDist(u, b); if (i >= 0 && d < bd) { bd = d; best = { b, i }; } } u.pad = best; if (!best) return false; const p = this.padAt(best.b, best.i); u.queue = []; u.target = null; this.go(u, p.x, p.y); u.order = { t: 'land', loop: null }; u.route = null; return true; }
  // look at each point in turn, then come home. loop: do it again after a rest, until told otherwise.
  hunt(units, pt) { hunt(this, units, pt); }
  scout(u, pts, loop = false) { if (!pts.length) return; u.queue = []; u.route = null; u.order = { t: 'scout', pts, i: 0, wait: 0, loop }; this.go(u, pts[0].x, pts[0].y); }
  fly(u, o, dt) {
    if (o.t === 'land') { const P = u.pad; if (!P || !this.alive(P.b)) { u.pad = null; if (this.home(u)) u.order.loop = o.loop; else u.order = null; return; }
      if (this.follow(u, dt)) { const p = this.padAt(P.b, P.i); u.x = p.x; u.y = p.y; u.rot = p.rot; u.landed = P.b; u.rest = 0; u.order = null; u.route = o.loop; } return; }
    const p = o.pts[o.i]; if (!u.path.length || this.follow(u, dt)) { o.wait += dt; const last = o.i === o.pts.length - 1, stay = o.pts.length > 1 ? 1.5 : 10, a = o.wait * 1.1; u.moving = true; u.x = p.x + Math.cos(a) * 1.6 * Math.min(1, o.wait); u.y = p.y + Math.sin(a) * 1.6 * Math.min(1, o.wait); u.rot = a + 1.57;
      if (o.wait >= stay) { if (!last) { o.i++; o.wait = 0; this.go(u, o.pts[o.i].x, o.pts[o.i].y); } else { const loop = o.loop ? o.pts : null; u.order = null; if (this.home(u)) u.order.loop = loop; else if (loop) this.scout(u, loop, true); } } } }
  // on the ground: repairs, and off again when the route repeats. In the air with nothing to do: go home after a while.
  parked(u, dt) { if (u.landed) { if (!this.alive(u.landed)) { u.landed = u.pad = null; return; } u.rest += dt; u.hp = Math.min(u.max, u.hp + dt * 8); if (u.route && u.rest > 6 && u.hp > u.max * 0.6) { const r = u.route; u.route = null; this.scout(u, r, true); } return; } u.idle = (u.idle || 0) + dt; if (u.idle > (u.d.scout ? 4 : 9)) { u.idle = 0; this.home(u); } }
  // ---------- carrying troops ----------
  rides(u) { return !u.big && !u.air && !u.d.naval && !u.d.carry; }
  board(units, c) { const free = c.d.carry - (c.inside?.length || 0), us = units.filter(u => this.rides(u) && u.side === c.side).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, Math.max(0, free)); if (!us.length) { this.hooks.toast?.(c.side, free > 0 ? 'Only troops on foot can ride' : `${c.d.name} is full`); return; }
    if (c.d.naval) { const x = us.reduce((s, u) => s + u.x, 0) / us.length, y = us.reduce((s, u) => s + u.y, 0) / us.length; this.go(c, x, y); c.order = { t: 'move', x, y }; const e = c.path[c.path.length - 1] || c; for (const u of us) { u.order = { t: 'board', e: c }; this.go(u, e.x, e.y); } return; }
    for (const u of us) { u.order = { t: 'board', e: c }; u.target = null; this.go(u, c.x, c.y); } }
  doBoard(u, o, dt) { const c = o.e, r = c.d.naval ? 4.6 : 1.7; if (!this.alive(c) || (c.inside ||= []).length >= c.d.carry) { u.order = null; u.path = []; return; }
    if (dist(u, c) < r) { c.inside.push(u); u.inside0 = c; u.order = null; u.path = []; u.carry = null; this.hooks.sound?.('enter', c); if (this.sel.includes(u)) this.sel = this.sel.filter(s => s !== u); return; }
    if (this.follow(u, dt) || (o.re = (o.re || 0) + dt) > 1.5) { o.re = 0; o.n = (o.n || 0) + 1; if (o.n > 30) { u.order = null; return; } this.go(u, c.x, c.y); } }
  // set everyone down here, or drive to a spot and set them down there
  unload(c, pt) { if (!c.inside?.length) return; if (!pt || dist(c, pt) < 2) { this.disembark(c, pt); return; } this.go(c, pt.x, pt.y); c.order = { t: 'unload', x: pt.x, y: pt.y }; }
  disembark(c, pt, hurt = 0) { const at = pt && (!c.d.naval || dist(c, pt) < 7) ? pt : c, S = this.map.spread(at.x, at.y, c.inside.length), us = c.inside; c.inside = []; us.forEach((u, i) => { const s = S[i] || at; u.inside0 = null; u.x = s.x; u.y = s.y; u.order = null; u.path = []; u.v = null; if (hurt) this.damage(u, u.max * hurt, { kind: 'shell' }, null); }); this.hooks.sound?.('enter', c); return us; }
  // ---------- portals ----------
  portalWhy(u, x, y) { if (!(u.pcd > 0)) { if (Math.hypot(x - u.x, y - u.y) > PORTAL.range) return 'Too far. A portal only reaches a short way'; if (!this.map.explored(u.side, x, y)) return 'Scout that spot first'; if (!this.map.walk(Math.floor(x), Math.floor(y))) return 'Nobody can stand there'; if (!this.canPay(u.side, PORTAL.cost)) return 'Not enough gold'; return null; } return `Ready in ${Math.ceil(u.pcd)}s`; }
  openPortal(u, x, y, group = []) { const no = this.portalWhy(u, x, y); if (no) return no; this.pay(u.side, PORTAL.cost); u.pcd = PORTAL.cd; const a = Math.atan2(y - u.y, x - u.x), s = this.map.spread(u.x + Math.cos(a) * 2, u.y + Math.sin(a) * 2, 1)[0] || { x: u.x, y: u.y };
    const P = { id: this.id++, side: u.side, a: s, b: { x, y }, t: 0, by: u, n: 0 }; this.portals.push(P); u.order = { t: 'channel', p: P }; u.path = []; u.target = null; u.rot = Math.atan2(s.y - u.y, s.x - u.x); this.enterPortal(group.filter(g => g !== u), P); this.hooks.portal?.(P); this.hooks.sound?.('portal', { x: s.x, y: s.y }); return null; }
  enterPortal(us, P) { for (const u of us) if (this.alive(u) && !u.air && !u.d.naval && u.type !== 'giant' && !u.inside0) { u.order = { t: 'portal', p: P }; u.target = null; const e = dist(u, P.a) < dist(u, P.b) ? P.a : P.b; this.go(u, e.x, e.y); } }
  doPortal(u, o, dt) { const P = o.p; if (P.gone) { u.order = null; u.path = []; return; } const near = dist(u, P.a) < dist(u, P.b), e = near ? P.a : P.b, to = near ? P.b : P.a, open = P.t >= PORTAL.warn;
    if (dist(u, e) < (open ? 1.3 : 2.4)) { u.path = []; if (open && P.t >= (P.next || 0)) { P.next = P.t + 0.18; const S = this.map.spread(to.x, to.y, 24), s = S[P.n++ % S.length] || to; this.fx.push({ k: 'warp', x: u.x, y: u.y, t: 0, T: 0.4, side: u.side }, { k: 'warp', x: s.x, y: s.y, t: 0, T: 0.4, side: u.side }); u.x = s.x; u.y = s.y; u.v = null; u.order = null; this.hooks.sound?.('warp', u); } return; }
    if (this.follow(u, dt)) { o.n = (o.n || 0) + 1; if (o.n > 40) u.order = null; else this.go(u, e.x, e.y); } }
  stepPortals(dt) { for (const p of this.portals) { p.t += dt; if (p.t < PORTAL.warn && !this.alive(p.by) || p.t > PORTAL.warn + PORTAL.open) p.gone = true; if (p.t >= PORTAL.warn && !p.on) { p.on = true; this.hooks.sound?.('warp', p.b); } if (p.on) this.map.reveal(p.side, p.b.x, p.b.y, 5, 1); } if (this.portals.some(p => p.gone)) this.portals = this.portals.filter(p => !p.gone); }
  eject(b) { const spots = this.map.spread(cx(b), b.y + b.d.size + 0.5, b.inside.length); b.inside.forEach((u, i) => { u.inside0 = null; const s = spots[i] || { x: cx(b), y: b.y + b.d.size + 0.5 }; u.x = s.x; u.y = s.y; u.order = null; u.path = []; }); b.inside = []; }
  // ---------- damage ----------
  mult(u) { let m = u.rally > 0 ? 1.3 : 1; if (u.edge > 0) m *= u.d.armed ? 1.5 : 2.4; const t = this.tech[u.side]; if (!u.big && !u.air && (t.has('rifles') || t.has('claws'))) m *= 1.25; if (['rocket', 'shell', 'salvo'].includes(u.d.w?.kind) && t.has('aprounds')) m *= 1.3; if (['acid', 'zap', 'shell', 'salvo'].includes(u.d.w?.kind) && t.has('venom')) m *= 1.3; if (sharp(this, u)) m *= 1.2; if (u.side === 'p') { const q = this.boon; m *= u.cls === 'bldg' ? q.tower : u.big || u.air ? q.big : q.foot; } return m * (1 + RANKS.dmg * (u.rank || 0)); }
  // ---------- ranks ----------
  worth(e) { return e.cls === 'bldg' ? e.d.wall ? 0.1 : e.d.hp / 400 : e.d.pop * (e.d.worker ? 0.5 : 1); }
  earn(u, n) { if (u.cls !== 'unit' || u.d.worker || u.dead || u.gone) return; u.xp = (u.xp || 0) + n; while ((u.rank || 0) < 3 && u.xp >= RANKS.need[u.rank || 0] * u.d.pop) { u.rank = (u.rank || 0) + 1; const more = Math.round(u.d.hp * RANKS.hp); u.max += more; u.hp += more; this.stats[u.side].ranks = (this.stats[u.side].ranks || 0) + 1; this.hooks.rank?.(u); } }
  armorOf(e) { let a = e.d.armor || 0; const t = this.tech[e.side] || new Set(); if (e.cls === 'unit' && !e.big && (t.has('helmets') || t.has('hides'))) a += 2; if ((e.big || e.cls === 'bldg') && (t.has('plating') || t.has('plates'))) a += 3; return a; }
  damage(e, dmg, w, src) { if (!this.alive(e) || e.side === 'n') return; // a place that went back to nobody while the shot was on its way
    let k = e.side === 'p' ? e.cls === 'bldg' ? this.boon.wall : this.boon.guard : 1; const big = e.big || e.cls === 'bldg'; if (big && w.vsBig) k *= w.vsBig; if (!big && w.vsSmall) k *= w.vsSmall; if (e.cls === 'bldg' && w.vsBldg) k *= w.vsBldg; if (w.vs?.[e.type]) k *= w.vs[e.type]; if (w.vsAir && e.air) k *= w.vsAir; if (big && HEAVY.has(w.kind) && (this.tech[e.side]?.has('reactive') || this.tech[e.side]?.has('molt'))) k *= 0.75;
    const d = Math.max(1, dmg * k - Math.max(0, this.armorOf(e) - (src && sharp(this, src) ? 2 : 0))); if (this.fields && sheltered(this, e, d, src)) return; if (src) this.earn(src, Math.min(d, e.hp) / e.max * this.worth(e)); e.hp -= d; e.hit = 0.15; if (src) e.lastHitBy = src;
    if (e.side === 'p' && src && src.side === 'e') this.hooks.attacked?.(e);
    if (e.cls === 'unit' && e.side !== 'n' && src && !e.target && !e.order && this.alive(src) && e.d.w && reaches(e.d.w, src)) { e.target = src; }
    if (e.hp <= 0) this.kill(e, src); }
  kill(e, src) { if (e.dead || e.gone) return; if (e.d.site) { flip(this, e, 'n'); e.hp = e.max * 0.6; return; } if (e.cls === 'bldg') { e.gone = true; this.map.mark(e.x, e.y, e.d.size, 0, -1); if (e.inside.length) this.eject(e); this.fx.push({ k: 'boom', x: cx(e), y: cy(e), t: 0, T: 1.2, big: e.d.size, ent: e }); this.hooks.sound?.('collapse', e); }
    else { e.dead = true; e.deadT = 0; wreck(this, e); e.path = []; e.order = null; if (e.inside0) { const b = e.inside0; b.inside = b.inside.filter(x => x !== e); } if (e.inside?.length) this.disembark(e, null, 0.4); this.hooks.sound?.(e.big ? 'boomBig' : 'die', e); if (e.d.w?.boom && !e.blown) this.blow(e, 0.5); else if (e.big && e.type !== 'giant') this.fx.push({ k: 'boom', x: e.x, y: e.y, t: 0, T: 0.8, big: 1, ent: e }); }
    this.stats[e.side === 'p' ? 'p' : 'e'].lost++; if (src) this.stats[src.side]?.killed !== undefined && this.stats[src.side].killed++;
    if (this.sel.includes(e)) this.sel = this.sel.filter(s => s !== e); }
  // everything hostile to `src` within r of a spot, nearest hit hardest
  burst(x, y, r, dmg, w, src, skip) { for (const e of this.live) { if (e === skip || !this.alive(e) || e.cls === 'node' || e.side === src.side || e.side === 'n' || e.inside0 || !reaches(w, e)) continue; const d = edgeDist({ x, y }, e); if (d <= r) this.damage(e, dmg * (1 - 0.5 * d / r), w, src); } }
  // the cow goes off: at full strength when it gets there, at half when it is shot on the way
  blow(u, k = 1) { u.blown = true; const w = u.d.w; this.fx.push({ k: 'boom', x: u.x, y: u.y, t: 0, T: 1, big: 2 }); this.hooks.sound?.('boomBig', u); this.fell(u.x, u.y, w.boom, 90); this.burst(u.x, u.y, w.boom, w.dmg * this.mult(u) * k, w, u); if (!u.dead) this.kill(u, null); u.gone = true; }
  // a giant lands on whatever stood in front of it, friend or foe
  topple(u) { u.down = true; for (const k of [1.2, 2.4]) { const x = u.x + Math.cos(u.rot) * k, y = u.y + Math.sin(u.rot) * k; for (const e of this.live) if (this.alive(e) && e.cls !== 'node' && !e.air && !e.inside0 && edgeDist({ x, y }, e) < 0.9) this.damage(e, 60, { kind: 'melee' }, null); this.fell(x, y, 1, 200); } this.fx.push({ k: 'thud', x: u.x + Math.cos(u.rot) * 1.5, y: u.y + Math.sin(u.rot) * 1.5, t: 0, T: 0.6 }); this.hooks.sound?.('collapse', u); }
  // ---------- main loop ----------
  step(dt) { if (this.over || this.surv?.picking) return; this.time += dt; this.plans(); this.powerCd.p = Math.max(0, this.powerCd.p - dt); this.powerCd.e = Math.max(0, this.powerCd.e - dt); this.rallyCd = Math.max(0, this.rallyCd - dt);
    for (const e of this.live.slice()) { if (e.gone) continue; if (e.cls === 'unit') { if (e.dead) { e.deadT += dt; if (e.type === 'giant' && !e.down && e.deadT > 2.3) this.topple(e); if (e.scrap && e.deadT > 10) { e.deadT = 10; if ((e.lie += dt) > SALVAGE.lie) e.scrap = null; } if (e.deadT > 20) e.gone = true; continue; } this.unit(e, dt); } else if (e.cls === 'bldg') this.bldg(e, dt); }
    this.projectiles(dt); this.effects(dt); charges(this, dt); arsenal(this, dt); tricks(this, dt); this.stepPortals(dt); this.separate(dt);
    this.visT -= dt; if (this.visT <= 0) { this.visT = 0.25; this.updateVision(); }
    this.quest?.step(dt); this.surv?.step(dt); this.ai.step(dt); this.checkEnd();
    this.sweep = (this.sweep || 0) - dt; if (this.sweep <= 0) { this.sweep = 1; const out = e => { if (e.gone) this.byId.delete(e.id); return !e.gone; }; if (this.live.some(e => e.gone)) { this.live = this.live.filter(e => !e.gone); this.ents = this.ents.filter(out); } } }
  updateVision() { const M = this.map; for (const s of ['p', 'e']) { M.vis[s].fill(0); } for (const u of this.surv?.foes || []) if (u.found && this.alive(u)) M.reveal('p', u.x, u.y, 2.5, 1); for (const e of this.live) { if (e.gone || e.dead || e.side === 'n' || e.inside0) continue; const keen = farther(this, e), sight = (e.cls === 'bldg' ? (e.built >= 1 ? e.d.sight : 2) : e.d.sight) * (keen ? Math.max(1, this.L.night?.[e.side] ?? 1) : this.L.night?.[e.side] ?? 1) + keen; M.reveal(e.side, cx(e), cy(e), sight + (e.cls === 'bldg' ? e.d.size / 2 : 0), 1); } }
  lose(why) { if (!this.over) { this.over = 'lose'; this.lostBy = why; } }
  checkEnd() { const L = this.L, t = this.time; if (this.over) return;
    if (L.keep && !this.live.some(e => e.type === L.keep && e.side === 'p' && !e.gone)) return this.lose(`You lost the ${BUILDINGS[L.keep].name}.`);
    if (L.squad) { if (!this.units('p').some(u => u.d.w && !u.held && !u.led)) this.lose('Nobody is left to carry on.'); return; }
    const anyB = s => this.live.some(e => e.cls === 'bldg' && e.side === s && !e.gone && !e.d.wall && !e.d.site), anyU = s => this.units(s).length > 0;
    if (this.surv) { if (!this.surv.hall) this.over = 'lose'; else if (this.surv.beaten >= WAVES) this.over = 'win'; return; }
    if (this.quest?.asleep) { if (!this.units('p').some(u => u.d.w && !u.air)) this.over = 'lose'; return; }
    if (!anyB('p') && !this.units('p').some(u => u.d.worker)) { this.over = 'lose'; return; } if (this.hero && this.hero.dead && L.heroMust) { this.over = 'lose'; return; }
    if (L.goal === 'destroy' && !anyB('e')) this.over = 'win';
    else if (L.goal === 'kill' && !this.live.some(e => e.cls === 'bldg' && e.side === 'e' && e.type === L.target && !e.gone)) this.over = 'win';
    else if (L.goal === 'survive' && t >= L.time) this.over = 'win'; }
  // ---------- units ----------
  unit(u, dt) { u.cd -= dt; if (u.rally > 0) u.rally -= dt; if (u.hit > 0) u.hit -= dt; if (u.rank === 3 && !(u.show > 0) && !(u.hit > 0) && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.01 * dt); u.moving = false; u.shooting = Math.max(0, (u.shooting || 0) - dt); if (u.show > 0) u.show -= dt; if (u.pcd > 0) u.pcd -= dt; if (u.d.hunter && (u.cvT = (u.cvT || 0) - dt) <= 0) { u.cvT = 0.25; u.cover = !u.inside0 && wooded(this, u); } if (u.burn > 0) { u.burn -= dt; this.damage(u, 4 * dt + this.armorOf(u), { kind: 'burn' }, this.alive(u.burnBy) ? u.burnBy : null); if (u.dead) return; } if (u.stun > 0) { u.stun -= dt; return; } const px = u.x, py = u.y; this.act(u, dt); u.still = Math.abs(u.x - px) + Math.abs(u.y - py) > 1e-4 ? 0 : (u.still || 0) + dt; }
  act(u, dt) {
    if (u.held || u.led) return; // prisoners wait, and a convoy is driven by the mission
    if (u.inside0) { if (u.inside0.cls === 'unit') { u.x = u.inside0.x; u.y = u.inside0.y; } else this.garrisonFire(u, dt); return; }
    if (u.d.heal) this.heal(u, dt);
    const o = u.order; if (u.air && o && (o.t === 'land' || o.t === 'scout')) { this.fly(u, o, dt); return; } if (o) u.idle = 0;
    if (isJob(o)) { job(this, u, o, dt); return; }
    if (o?.t === 'hunt') { hunting(this, u, o, dt); return; }
    // look for a fight when idle, holding, or attack-moving; workers and scouts don't start fights
    if (u.d.w && !u.d.worker && (!o || o.t === 'amove' || o.t === 'hold') && (!this.alive(u.target) || u.target.side === u.side) && (u.look = (u.look ?? Math.random() * 0.25) - dt) <= 0) { u.look = 0.2 + Math.random() * 0.1; u.target = u.landed ? null : this.acquire(u, o?.t === 'hold' ? u.d.w.range : u.d.sight); }
    if (u.d.w && this.alive(u.target) && u.target.side !== u.side && (!o || o.t === 'amove' || o.t === 'hold' || o.t === 'attack')) { this.engage(u, u.target, dt, o?.t === 'hold'); return; }
    if (o && o.t === 'attack' && !this.alive(o.e)) { u.order = null; u.target = null; }
    if (!o) { if (u.air) this.parked(u, dt); else if (u.d.worker && u.side === 'e') this.ai.idleWorker(u); return; }
    if (o.t === 'board') { this.doBoard(u, o, dt); return; } if (o.t === 'portal') { this.doPortal(u, o, dt); return; }
    if (o.t === 'channel') { if (o.p.gone || o.p.t >= PORTAL.warn) { u.order = null; if (!o.p.gone && u.follow !== false) this.enterPortal([u], o.p); } return; }
    if (o.t === 'unload') { if (this.follow(u, dt)) { u.order = null; this.disembark(u, o); } return; }
    if (o.t === 'move' || o.t === 'amove') { if (this.follow(u, dt)) { if (u.queue?.length) { u.order = u.queue.shift(); this.go(u, u.order.x, u.order.y); } else u.order = null; } }
    else if (o.t === 'gather') this.doGather(u, o, dt);
    else if (o.t === 'build') this.doBuild(u, o, dt);
    else if (o.t === 'enter') { const b = o.e; if (!this.alive(b)) { u.order = null; return; } if (edgeDist(u, b) < 1.2) { if (b.inside.length < b.d.garrison) { b.inside.push(u); u.inside0 = b; u.order = null; u.path = []; this.hooks.sound?.('enter', b); } else u.order = null; } else if (this.follow(u, dt)) { if (edgeDist(u, b) >= 1.2) this.go(u, cx(b), cy(b), true, b); } }
  }
  acquire(u, r) { const M = this.map; let best = null, bs = 1e9;
    for (const e of this.live) { if (e.side === u.side || e.side === 'n' || !this.alive(e) || e.inside0) continue; if (!reaches(u.d.w, e) || this.quest?.parted(u, e)) continue; if (M.bank && edgeDist(u, e) > u.d.w.range && u.cls !== 'bldg' && this.parted(u, cx(e), cy(e))) continue; if (e.cls === 'bldg' && e.built < 1 && e.d.wall) continue;
      const d = edgeDist(u, e); if (d > r + 0.5 || u.cls === 'bldg' && d < u.d.w.min) continue; if (!this.map.seen(u.side, cx(e), cy(e))) continue; if (d > (e.d.hunter ? NOSE : 2.5) && !u.d.detect && hidden(e) || e.d.disguise && d > e.d.disguise) continue; // nobody fires at what they can't see, or at a cow
      let s = d + (e.cls === 'bldg' ? 6 + (e.d.w ? -4 : 0) : 0) + (e.d.worker ? 2 : 0) + (u.d.w.vsBig > 1 && (e.big || e.cls === 'bldg') ? -3 : 0) + (u.d.w.vsBig < 1 && e.big ? 3 : 0); if (s < bs) { bs = s; best = e; } }
    return best; }
  engage(u, t, dt, hold) { if (!reaches(u.d.w, t) || t.d.hunter && hidden(t) && !u.d.detect && dist(u, t) > NOSE) { u.target = null; if (u.order?.t === 'attack') u.order = null; return; } u.landed = null; u.idle = 0; const d = edgeDist(u, t), w = u.d.blade && d <= u.d.blade.range + 0.3 ? u.d.blade : u.d.w, rng = w.range + (u.air ? 0.5 : 0) + farther(this, u, w) / 4;
    if (w.min && d < w.min) { if (!hold) { const a = Math.atan2(u.y - cy(t), u.x - cx(t)); this.go(u, u.x + Math.cos(a) * 3, u.y + Math.sin(a) * 3); this.follow(u, dt); } else u.target = null; return; }
    if (d > rng) { if (hold) { u.target = null; return; } u.repath = (u.repath || 0) - dt; if (u.repath <= 0 || !u.path.length && !u.seek) { u.repath = 0.8; this.go(u, cx(t), cy(t), t.cls === 'bldg', t.cls === 'bldg' ? t : null); } this.follow(u, dt); if (d > u.d.sight * 1.8 && u.order?.t !== 'attack') u.target = null; return; }
    u.path = []; const want = Math.atan2(cy(t) - u.y, cx(t) - u.x); u.rot = want;
    if (u.cd <= 0) { let cd = w.cd; if (u.rally > 0) cd *= 0.75; u.cd = cd * (0.9 + Math.random() * 0.2); this.fire(u, t, w); } }
  fire(u, t, w, from) { if (u.d.hunter && hidden(u)) u.edge = w.kind === 'melee' ? 1 : 6; const s = from || u; let dmg = w.dmg * this.mult(u); if (w.ramp) { if (u.onto !== t || this.time - (u.ontoT || 0) > 1.2) { u.onto = t; u.heat = 0; } u.ontoT = this.time; u.heat = Math.min(1, u.heat + w.cd / 3.2); dmg *= 1 + (w.ramp - 1) * u.heat; } u.shooting = 0.35; u.show = 2.5; u.shotAt = { x: cx(t), y: cy(t) }; if (u.edge > 0) u.edge--;
    if (w.boom) return this.blow(u);
    if (INSTANT.has(w.kind)) { const hit = w.kind !== 'bullet' && w.kind !== 'pulse' && w.kind !== 'beam' || Math.random() < (t.cls === 'bldg' ? 0.98 : 0.85); if (hit) { this.damage(t, dmg, w, u); if (w.stun && t.d.vehicle && !t.d.steady) t.stun = Math.max(t.stun || 0, w.stun); if (w.grip && t.cls === 'unit' && !t.d.hero && t.type !== 'giant') t.stun = Math.max(t.stun || 0, w.grip); if (w.sweep || w.splash) this.burst(cx(t), cy(t), w.sweep || w.splash, dmg * 0.7, w, u, t); if (w.chain) this.chain(u, t, dmg, w); if (w.line) pierce(this, s, u, t, dmg, w); if (w.burn) scorch(this, u, t, dmg, w); } this.fx.push({ k: w.kind, x: cx(s), y: cy(s), tx: cx(t) + (Math.random() - 0.5) * 0.4, ty: cy(t) + (Math.random() - 0.5) * 0.4, t: 0, T: w.kind === 'beam' ? 0.18 : w.kind === 'rail' || w.kind === 'snap' ? 0.5 : w.kind === 'laser' ? w.cd + 0.05 : w.kind === 'flame' ? 0.3 : 0.12, side: u.side, wide: w.sweep || 0, big: !!u.big, src: u, from, tgt: t }); }
    else { const sp = w.arc ? 0 : w.kind === 'rocket' ? 11 : 14, D = Math.hypot(cx(t) - cx(s), cy(t) - cy(s)); const n = w.kind === 'salvo' ? 3 : 1;
      for (let i = 0; i < n; i++) { const jx = (Math.random() - 0.5) * (w.arc ? 1.6 : 0.3), jy = (Math.random() - 0.5) * (w.arc ? 1.6 : 0.3); this.proj.push({ kind: w.kind, x: cx(s), y: cy(s), sx: cx(s), sy: cy(s), tx: cx(t) + jx, ty: cy(t) + jy, t: -i * 0.15, T: w.arc ? 1.6 + D * 0.05 : Math.max(0.1, D / sp), arc: !!w.arc, dmg: dmg / n * (n > 1 ? 1.2 : 1), w, src: u, from, target: t }); } }
    this.hooks.sound?.(w.kind, u); }
  // lightning goes on from one target to the next, weaker each time
  chain(u, t, dmg, w) { const hit = new Set([t]); let at = t; for (let i = 0; i < w.chain; i++) { dmg *= 0.6; let next = null, bd = 2.6; for (const e of this.live) { if (hit.has(e) || !this.alive(e) || e.cls === 'node' || e.side === u.side || e.side === 'n' || e.inside0) continue; const d = edgeDist({ x: cx(at), y: cy(at) }, e); if (d < bd) { bd = d; next = e; } } if (!next) return; this.fx.push({ k: 'zap', x: cx(at), y: cy(at), tx: cx(next), ty: cy(next), t: 0, T: 0.12, side: u.side, src: u, link: at, tgt: next }); hit.add(next); this.damage(next, dmg, w, u); if (w.stun && next.d.vehicle && !next.d.steady) next.stun = Math.max(next.stun || 0, w.stun * 0.6); at = next; } }
  projectiles(dt) { for (const p of this.proj) { p.t += dt; if (p.t < 0) continue; if ((p.target?.air || p.kind === 'rocket' && p.target?.cls === 'unit') && this.alive(p.target)) { p.tx = p.target.x; p.ty = p.target.y; } // shots follow a plane, and rockets steer after whatever they were fired at
      const k = Math.min(1, p.t / p.T); p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k; p.h = p.arc ? Math.sin(k * Math.PI) * (3 + p.T * 2) : 0.6;
      if (k >= 1) { p.done = true; const sp = p.w.splash || 0; if (sp) { this.fell(p.tx, p.ty, sp, 45); for (const e of this.live) { if (!this.alive(e) || e.side === p.src.side || e.cls === 'node' || e.side === 'n' || !reaches(p.w, e)) continue; const d = edgeDist({ x: p.tx, y: p.ty }, e); if (d <= sp) this.damage(e, p.dmg * (e === p.target ? 1 : 0.6), p.w, p.src); } }
        else if (this.alive(p.target) && edgeDist({ x: p.tx, y: p.ty }, p.target) < 0.8) this.damage(p.target, p.dmg, p.w, p.src);
        this.fx.push({ k: 'hit', kind: p.kind, x: p.tx, y: p.ty, t: 0, T: p.kind === 'shell' || p.arc || p.kind === 'salvo' ? 0.6 : 0.35, big: sp > 1 ? 2 : sp ? 1 : 0, tgt: p.target }); this.hooks.sound?.('impact', p); } }
    this.proj = this.proj.filter(p => !p.done); }
  effects(dt) { for (const f of this.fx) { f.t += dt; if (f.k === 'strike' && !f.done && f.t >= f.T * 0.6) { f.done = true; for (const e of this.live) { if (!this.alive(e) || e.cls === 'node' || e.side === f.side || e.side === 'n') continue; if (edgeDist({ x: f.x, y: f.y }, e) <= f.r) this.damage(e, f.dmg, { kind: 'shell' }, null); } this.fell(f.x, f.y, f.r, 999); this.fx.push({ k: 'boom', x: f.x, y: f.y, t: 0, T: 1.4, big: 3 }); this.hooks.sound?.('boomBig'); } } this.fx = this.fx.filter(f => f.t < f.T); }
  heal(u, dt) { u.healT = (u.healT || 0) - dt; if (u.healT > 0) return; u.healT = 1; for (const e of this.live) if (e.cls === 'unit' && e.side === u.side && this.alive(e) && e !== u && !e.big && e.hp < e.max && dist(e, u) < 3.5) { this.earn(u, Math.min(e.max - e.hp, u.d.heal) / e.max * 0.5); e.hp = Math.min(e.max, e.hp + u.d.heal); if (!u.moving) u.rot = Math.atan2(e.y - u.y, e.x - u.x); this.fx.push({ k: 'heal', x: e.x, y: e.y, t: 0, T: 0.6, src: u }); break; } }
  garrisonFire(u, dt) { const b = u.inside0; if (!u.d.w) return; const r = u.d.w.range + (b.type === 'tower' || b.type === 'mast' ? 2 : 1); if (!this.alive(u.target) || edgeDist(b, u.target) > r) u.target = this.acquire({ ...u, x: cx(b), y: cy(b), d: u.d }, r); if (this.alive(u.target) && u.cd <= 0) { u.cd = u.d.w.cd; this.fire(u, u.target, u.d.w, b); } }
  // walk the path; returns true on arrival. Re-plans when blocked or stuck, so units go around things.
  follow(u, dt) { if (u.seek) { u.moving = false; return false; } if (!u.path.length) return true; const p = u.path[0]; const dx = p.x - u.x, dy = p.y - u.y, d = Math.hypot(dx, dy);
    let sp = u.d.speed * (u.side === 'p' ? this.boon.speed : 1) * (u.rally > 0 ? 1.15 : 1) * (u.order?.st === 'slip' ? 1.3 : 1) * (u.type === 'giant' && u.hp < u.max * 0.4 ? 0.65 : 1) * ((u.big && (this.tech[u.side].has('treads') || this.tech[u.side].has('muscle'))) ? 1.2 : 1); const tt = this.map.t[Math.floor(u.y) * this.map.n + Math.floor(u.x)]; if (!u.air && (tt === T.ROAD || tt === T.BRIDGE)) sp *= 1.15;
    if (d < 0.12 || d < sp * dt) { u.x = p.x; u.y = p.y; u.path.shift(); return !u.path.length; }
    const nx = u.x + dx / d * sp * dt, ny = u.y + dy / d * sp * dt;
    if (u.air || this.map.can(Math.floor(nx), Math.floor(ny), u.d.naval) || !this.map.can(Math.floor(u.x), Math.floor(u.y), u.d.naval)) { u.x = nx; u.y = ny; } else { u.stuck += 1; }
    u.rot = Math.atan2(dy, dx); u.moving = true; u.anim += dt * sp;
    // stuck check: no progress toward the goal for a while -> plan again
    u.chk = (u.chk || 0) + dt; if (u.chk > 1) { u.chk = 0; const gd = u.goal ? Math.hypot(u.goal.x - u.x, u.goal.y - u.y) : 0; if (gd > u.lastD - 0.15) { u.stuck++; if (u.stuck > 2 && u.goal) { u.stuck = 0; const keep = u.path[u.path.length - 1]; u.path = this.map.path(u.x, u.y, keep.x, keep.y, { water: u.d.naval }); if (!u.path.length) return true; } } else u.stuck = 0; u.lastD = gd; }
    return false; }
  // soft push so units don't stack on one spot
  separate(dt) { const us = this.live.filter(e => e.cls === 'unit' && !e.dead && !e.gone && !e.inside0 && !e.landed && !e.led); const cell = new globalThis.Map();
    for (const u of us) { const k = (Math.floor(u.x) * 4096 + Math.floor(u.y)) * 2 + (u.air ? 1 : 0); (cell.get(k) || cell.set(k, []).get(k)).push(u); }
    for (const u of us) { const r = room(u), w = u.big ? 2 : 1; let px = 0, py = 0;
      for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const l = cell.get(((Math.floor(u.x) + i) * 4096 + Math.floor(u.y) + j) * 2 + (u.air ? 1 : 0)); if (!l) continue; for (const o of l) { if (o === u) continue; const rr = r + room(o), dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy); if (d < rr && d > 0.001) { const f = (rr - d) / rr; px += dx / d * f; py += dy / d * f; } else if (d <= 0.001) { px += Math.random() - 0.5; } } }
      // vehicles and big creatures keep their hulls away from banks, walls and trees when there is space to
      if (u.big && !u.air) { const c = r * 0.85, open = (x, y) => this.map.can(Math.floor(x), Math.floor(y), u.d.naval), side = (a, b) => (a ? 0 : 0.35) - (b ? 0 : 0.35); px += side(open(u.x - c, u.y), open(u.x + c, u.y)); py += side(open(u.x, u.y - c), open(u.x, u.y + c)); }
      if (px || py) { const k = Math.min(1, dt * (u.moving ? 2.4 : 4)); const nx = u.x + px * k, ny = u.y + py * k; if (u.air || this.map.can(Math.floor(nx), Math.floor(ny), u.d.naval)) { u.x = nx; u.y = ny; } } } }
  // ---------- workers ----------
  dropFor(u) { let best = null, bd = 1e9; for (const b of this.bldgs(u.side)) { if (b.built < 1 || !b.d.drop) continue; const d = edgeDist(u, b); if (d < bd) { bd = d; best = b; } } return best; }
  resKey(u, node) { const fac = this.fac[u.side]; if (node.cls === 'bldg') return 'a'; return NODES[node.kind][fac]; }
  doGather(u, o, dt) { const node = o.node;
    if (o.phase === 'to') { if (!node || (node.cls === 'node' && node.amount <= 0) || node.gone) { const nn = node && node.cls === 'node' ? this.nearNode(u, node.kind) : null; if (nn) return this.gather(u, nn); u.order = null; return; }
      const key = this.resKey(u, node); if (!key) { u.order = null; this.hooks.toast?.(u.side, node.kind === 'oil' ? 'The Collectors have no use for oil. Look for gold' : 'The Army doesn\'t mine gold. Look for oil'); return; }
      if (edgeDist(u, node) < 1.1) { o.phase = 'work'; o.wt = 0; u.path = []; u.rot = Math.atan2(cy(node) - u.y, cx(node) - u.x); } else if (this.follow(u, dt) && edgeDist(u, node) >= 1.1) { o.tries = (o.tries || 0) + 1; if (o.tries > 3) { const nn = node.cls === 'node' ? this.nearNode(u, node.kind, node) : null; if (nn) return this.gather(u, nn); u.order = null; } else this.go(u, cx(node), cy(node), true, node); } }
    else if (o.phase === 'work') { o.wt += dt; u.working = true; const key = this.resKey(u, node), T0 = node.kind === 'tree' ? 2.6 : node.cls === 'bldg' ? 1.6 : 2.0;
      if (o.wt >= T0 / (this.tech[u.side].has('saws') ? 1.3 : 1)) { u.working = false; let amt = node.kind === 'tree' ? 8 : 10;
        if (node.cls === 'bldg') { amt = Math.min(amt, Math.floor(node.store)); if (amt <= 0) { o.wt = T0 * 0.6; return; } node.store -= amt; } else { amt = Math.min(amt, node.amount); node.amount -= amt; if (node.amount <= 0) this.depleted(node); }
        u.carry = { k: key, n: u.side === 'p' ? Math.round(amt * this.boon.gather) : amt }; o.phase = 'back'; o.drop = this.dropFor(u); if (!o.drop) { u.order = null; this.hooks.toast?.(u.side, 'No drop point. Build a supply building'); return; } this.go(u, cx(o.drop), cy(o.drop), true, o.drop); } }
    else if (o.phase === 'back') { u.working = false; if (!this.alive(o.drop)) { o.drop = this.dropFor(u); if (!o.drop) { u.order = null; return; } this.go(u, cx(o.drop), cy(o.drop), true, o.drop); }
      if (edgeDist(u, o.drop) < 1.1) { if (u.carry) { this.res[u.side][u.carry.k] += u.carry.n; this.brought[u.side][u.carry.k] += u.carry.n; this.hooks.gain?.(u, u.carry); u.carry = null; } if (!o.node || o.node.gone || (o.node.cls === 'node' && o.node.amount <= 0)) { const nn = o.node && o.node.cls === 'node' ? this.nearNode(u, o.node.kind) : null; if (nn) return this.gather(u, nn); u.order = null; return; } o.phase = 'to'; this.go(u, cx(o.node), cy(o.node), true, o.node); }
      else if (this.follow(u, dt) && edgeDist(u, o.drop) >= 1.1) this.go(u, cx(o.drop), cy(o.drop), true, o.drop); } }
  // blasts splinter trees; one that has had enough comes down and opens the way
  fell(x, y, r, n) { const M = this.map; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { if (!M.in(i, j) || M.block[j * M.n + i] !== 2 || Math.hypot(i + 0.5 - x, j + 0.5 - y) > r) continue; const e = this.get(M.occ[j * M.n + i]); if (e && e.amount > 0) { e.amount = Math.max(0, e.amount - n); if (!e.amount) this.depleted(e); } } }
  depleted(n) { n.gone = n.kind !== 'tree'; n.stump = n.kind === 'tree'; this.map.mark(n.x, n.y, n.size, 0, -1); if (n.kind !== 'tree') this.hooks.toast?.('p', `An ${NODES[n.kind].name.toLowerCase()} has run dry`); }
  nearNode(u, kind, not) { let best = null, bd = 1e9; for (const e of this.ents) { if (e.cls !== 'node' || e.kind !== kind || e.amount <= 0 || e === not || e.stump) continue; const d = dist(u, e); if (d < bd && d < 18) { bd = d; best = e; } } return best; }
  doBuild(u, o, dt) { const s = o.site; if (!this.alive(s)) { u.order = null; return; }
    if (edgeDist(u, s) < 1.2) { u.path = []; u.working = true; u.rot = Math.atan2(cy(s) - u.y, cx(s) - u.x);
      if (s.built < 1) { const k = dt / s.d.build; s.built = Math.min(1, s.built + k); s.hp = Math.min(s.max, s.hp + s.max * k * 0.9); if (s.built >= 1) { s.hp = Math.max(s.hp, s.max * 0.95); u.order = null; u.working = false; this.stats[u.side].built++; this.hooks.built?.(s); this.afterBuild(u, s); } }
      else if (s.hp < s.max) { const cost = this.fac[u.side] === 'army' ? 'b' : 'b'; if (this.res[u.side][cost] > 0.2) { s.hp = Math.min(s.max, s.hp + s.max * dt / s.d.build * 0.6); this.res[u.side][cost] -= dt * 0.6; } else u.order = null; if (s.hp >= s.max) { u.order = null; u.working = false; } }
      else { u.order = null; u.working = false; this.afterBuild(u, s); } }
    else { u.working = false; if (this.follow(u, dt) && edgeDist(u, s) >= 1.2) { o.tries = (o.tries || 0) + 1; if (o.tries > 4) u.order = null; else this.go(u, cx(s), cy(s), true, s); } } }
  afterBuild(u, s) { // help with the next unfinished building close by, or go straight back to work after a drop point or a farm
    const next = this.live.filter(b => b.cls === 'bldg' && b.side === u.side && !b.gone && b.built < 1 && edgeDist(u, b) < 14).sort((a, b) => edgeDist(u, a) - edgeDist(u, b))[0]; if (next) return this.setBuild(u, next);
    if (s.d.farm) return this.gather(u, s); if (u.lastNode && !u.lastNode.gone && (u.lastNode.cls === 'bldg' || u.lastNode.amount > 0)) return this.gather(u, u.lastNode); if (s.d.drop || u.lastNode) { const n = this.nearNode(u, this.fac[u.side] === 'army' ? 'tree' : 'tree'); if (n) this.gather(u, n); } }
  // ---------- buildings ----------
  bldg(b, dt) { if (b.hit > 0) b.hit -= dt; if (b.built < 1) return;
    if (b.d.farm) b.store = Math.min(200, b.store + dt * 1.2);
    if (b.queue.length) { const q = b.queue[0]; if (q.unit && this.pop(b.side) - UNITS[q.unit].pop + 0 > this.popCap(b.side) && false) return; q.t += dt * (b.side === 'p' ? this.boon.train : 1); if (q.t >= q.T) { b.queue.shift(); if (q.unit) this.spawnFrom(b, q.unit); else this.finishTech(b.side, q.tech); } }
    if (b.d.w && !b.dark) { b.cd -= dt; const shots = 1; if (!this.alive(b.target) || edgeDist(b, b.target) > b.d.w.range) b.target = this.acquire({ ...b, x: cx(b), y: cy(b), d: { ...b.d, w: b.d.w } }, b.d.w.range); if (this.alive(b.target) && b.cd <= 0) { b.cd = b.d.w.cd; this.fire(b, b.target, b.d.w); } } }
  spawnFrom(b, type) { const D = UNITS[type], n = D.squad || 1, W = D.naval && this.map.nearestWalk(Math.floor(cx(b)), Math.floor(cy(b)), cx(b), cy(b), true), S = W ? [{ x: W.x + 0.5, y: W.y + 0.5 }] : this.map.spread(cx(b), b.y + b.d.size + 0.6, n), out = [];
    if (D.air && PADS[b.type]) { const i = this.freePad(b); const p = i >= 0 ? this.padAt(b, i) : { x: cx(b), y: cy(b), rot: 1.57 }, u = this.addUnit(type, b.side, p.x, p.y); u.rot = p.rot; if (i >= 0) { u.pad = { b, i }; u.landed = b; u.rest = 0; } if (b.rally) this.order([u], 'move', b.rally); this.hooks.trained?.(u); return u; }
    for (let i = 0; i < n; i++) { const s = S[i] || { x: cx(b), y: b.y + b.d.size + 0.6 }, u = this.addUnit(type, b.side, s.x, s.y); u.rot = 1.57; out.push(u); }
    if (b.rally) { if (b.rally.node && UNITS[type].worker) for (const u of out) this.gather(u, b.rally.node); else this.order(out, 'move', b.rally); } this.hooks.trained?.(out[0]); return out[0]; }
  finishTech(side, key) { const d = TECH[key]; if (d.level) { this.level[side] = d.level; this.hooks.levelUp?.(side, d.level); } else { this.tech[side].add(key); for (const u of this.units(side)) if (u.d.gunTech === key) u.d = armed(u.type); } this.hooks.researched?.(side, key); }
}

// ---------- enemy AI ----------
// A simple build order per faction: keep workers busy, grow housing and production, upgrade the hall, then attack in waves.
class AI {
  constructor(g, side) { this.g = g; this.side = side; this.t = 0; this.waveT = [290, 240, 200, 150][g.L.enemy ?? 1] * (g.L.goal === 'survive' ? 0.6 : 1); this.wave = 0; this.r = rng(g.cfg.seed * 3 + 1); this.army = []; }
  fac() { return this.g.fac[this.side]; }
  idleWorker(u) { const g = this.g; const tree = g.nearNode(u, 'tree'), want = this.fac() === 'army' ? 'oil' : 'gold'; const ws = g.units(this.side).filter(w => w.d.worker);
    const onC = ws.filter(w => w.order?.t === 'gather' && w.order.node?.kind === want).length, onA = ws.filter(w => w.order?.t === 'gather' && w.order.node?.cls === 'bldg').length;
    const farm = g.bldgs(this.side).find(b => b.d.farm && b.built >= 1);
    if (farm && onA < 3) return g.gather(u, farm); const n = g.nearNode(u, want); if (n && onC < 3) return g.gather(u, n); if (tree) return g.gather(u, tree); if (n) return g.gather(u, n); }
  step(dt) { const g = this.g, s = this.side; if (g.quest?.quiet || g.surv) return; this.t += dt; if ((this.tick = (this.tick || 0) - dt) > 0) return; this.tick = 1.5;
    const F = this.fac(), B = F === 'army' ? { hall: 'hq', pop: 'tent', farm: 'farm', drop: 'depot', inf: 'barracks', veh: 'motor', up: 'workshop', tow: 'tower', air: 'airstrip', fly: 'stealth', heli: 'gunship', lone: 'hunter', aa: 'flak', haul: 'transport', dock: 'boathouse', boat: 'boat' } : { hall: 'ark', pop: 'habitat', farm: 'vats', drop: 'smelter', inf: 'genelab', veh: 'works', up: 'splicer', tow: 'mast', air: 'aviary', fly: 'bat', heli: 'lancebill', lone: 'strangler', aa: 'archer', haul: 'armadillo', dock: 'tidepool', boat: 'manta' };
    const bl = g.bldgs(s), hall = bl.find(b => b.d.hall && b.built >= 1), ws = g.units(s).filter(u => u.d.worker), diff = g.L.enemy ?? 1;
    if (!hall) { // rebuild the hall if we still have workers
      if (ws.length && g.canPay(s, BUILDINGS[B.hall].cost)) this.place(B.hall, ws.slice(0, 3)); return; }
    // free money trickle by difficulty, so the AI keeps up without micro
    const tr = [0.5, 0.9, 1.4, 2.1][diff]; for (const k of ['a', 'b', 'c']) g.res[s][k] += tr * 1.5;
    if (ws.length < 6 + diff * 2 && !hall.queue.length) g.train(hall, F === 'army' ? 'engineer' : 'mole');
    const have = t => bl.filter(b => b.type === t).length, building = bl.some(b => b.built < 1);
    if (!building && ws.length) { const w = ws.filter(x => x.order?.t !== 'build').slice(0, 2);
      if (diff && have(B.aa) < Math.min(1 + diff, Math.max(g.units('p').filter(u => u.air && u.d.w).length, this.t > 280 ? 1 : 0)) && !g.why(s, 'bldg', B.aa)) this.place(B.aa, w);
      else if (diff && g.level[s] >= 2 && this.t > Math.max(200, this.dockT || 0) && have(B.veh) && !have(B.dock)) this.dock(B.dock, w);
      else if (g.popCap(s) - g.pop(s) < 4 && g.popCap(s) < (g.L.army || 120)) this.place(B.pop, w);
      else if (!have(B.farm)) this.place(B.farm, w); else if (!have(B.inf)) this.place(B.inf, w);
      else if (have(B.tow) < 1 + diff && this.t > 60) this.place(B.tow, w, true);
      else if (aiArsenal(g, this, F, have, w, diff)) { /* one of the newer guns went up */ } else if (g.level[s] >= 2 && !have(B.veh)) this.place(B.veh, w); else if (!have(B.up) && this.t > 150) this.place(B.up, w);
      else if (have(B.inf) < 2 && this.t > 240) this.place(B.inf, w); else if (diff && this.t > 480 - diff * 80 && g.level[s] >= 2 && !held(B.heli, g.L.battle) && !have(B.air)) this.place(B.air, w); }
    // upgrade the hall over time
    if (g.level[s] < 3 && this.t > (g.level[s] === 1 ? 300 : 600) / (1 + diff * 0.3) && !hall.queue.length) g.train(hall, `lvl${g.level[s] + 1}_${F}`);
    // production
    const inf = F === 'army' ? ['rifleman', 'gunner', 'gunner', 'rocket', 'rocket', 'sniper', 'medic'] : ['grey', 'slothcat', 'toad', 'toad', 'reptile', 'reptile', 'eel', 'chameleon', 'jelly', 'nordic'], veh = F === 'army' ? ['bike', 'jeep', 'tank', 'tank', 'howitzer'] : ['hound', 'skiff', 'cow', 'octopus', 'tortoise', 'tortoise', 'quillback', 'giant']; inf7(g, F, inf); veh7(g, F, veh);
    let lone = diff && g.level[s] >= 2 && this.t > 420 - diff * 60 && g.units(s).filter(q => q.type === B.lone).length + bl.filter(b => b.queue.some(q => q.unit === B.lone)).length < (diff > 2 ? 2 : 1);
    { const R = g.res[s], C = UNITS[lone ? B.lone : B.heli].cost; if ((lone || have(B.air)) && R.a < C.a && R.c > 500) { R.c -= (C.a - R.a) * 2; R.a = C.a; } } // aircraft crews eat what the oil or gold can buy
    for (const b of bl) { if (b.built < 1 || b.queue.length >= 2) continue; if (b.type === B.air && !b.queue.length && g.units(s).filter(u => u.type === B.heli).length < diff && !g.why(s, 'unit', B.heli)) g.train(b, B.heli); if (b.type === B.air && !b.queue.length && g.units(s).filter(u => u.type === B.fly).length < diff - 1 && !g.why(s, 'unit', B.fly)) g.train(b, B.fly); if (b.type === B.inf) { const u = inf[(this.r() * inf.length) | 0]; if (lone && !g.why(s, 'unit', B.lone)) { g.train(b, B.lone); lone = false; } else if (!g.why(s, 'unit', u)) g.train(b, u); } if (b.type === B.dock || b.type === B.veh && this.wave) { const t = b.type === B.dock ? B.boat : B.haul; if (diff && !b.queue.length && g.units(s).filter(u => u.type === t).length < (diff > 1 ? 2 : 1) && !g.why(s, 'unit', t)) { g.train(b, t); continue; } } if (b.type === B.veh) { const u = veh[(this.r() * veh.length) | 0]; if (!g.why(s, 'unit', u)) g.train(b, u); } if (b.type === B.up) { for (const t of b.d.research) if (!g.why(s, 'tech', t)) { g.train(b, t); break; } } }
    // idle workers
    for (const w of ws) if (!w.order) this.idleWorker(w);
    // defend: anything hostile near our base. An outpost far from home (post) looks after itself
    const army = g.units(s).filter(u => !u.d.worker && u.d.w && !u.inside0 && !u.d.naval && !u.d.hunter); const threat = g.units('p').find(u => !hidden(u) && bl.some(b => !b.post && !(g.L.camps && b.d.shore) && Math.hypot(u.x - cx(b), u.y - cy(b)) < 12));
    if (threat) { for (const u of army) if (!u.order || u.order.t === 'move') g.order([u], 'amove', { x: threat.x, y: threat.y }); }
    // a Nordic on the march opens a portal past the defences, for everyone around it
    for (const u of army) if (u.d.portal && !(u.pcd > 0) && (!u.order || u.order.t === 'amove' || u.order.t === 'attack')) { const t = g.bldgs('p').filter(b => !b.d.wall).map(b => [dist({ x: cx(b), y: cy(b) }, u), b]).filter(q => q[0] > 7 && q[0] < 15).sort((a, b) => b[0] - a[0])[0]; const pals = army.filter(q => q !== u && !q.air && dist(q, u) < 8); if (t && pals.length >= 3) { const p = g.map.spread(cx(t[1]) + 2, cy(t[1]) + 2.5, 1)[0]; if (p) g.openPortal(u, p.x, p.y, pals); } }
    // the lone hunter goes for the edges of the player's camp
    for (const u of g.units(s)) if (u.d.hunter && !u.order && !u.inside0) { const t = g.units('p').filter(q => q.d.worker), q = t[(this.r() * t.length) | 0] || g.bldgs('p')[0]; if (q) g.hunt([u], { x: cx(q), y: cy(q) }); }
    aiTricks(g, this, army, ws, hall, diff);
    this.ferry(army, diff);
    // attack waves
    if (!g.quest?.calm) this.waveT -= 1.5; if (this.waveT <= 0) { this.wave++; this.waveT = [210, 175, 145, 110][diff] * (g.L.goal === 'survive' ? 0.65 : 1); const idle = army.filter(u => !u.order || u.order.t === 'hold').sort((a, b) => a.d.pop - b.d.pop); if (this.ready?.length) { let n = 8; for (let i = idle.length - 1; i >= 0 && n; i--) if (g.rides(idle[i])) { idle.splice(i, 1); n--; } } const size = Math.min(idle.length, 3 + (this.wave + (g.L.wave || 0)) * (1 + diff));
      if (size >= 3) { const tgt = g.bldgs('p')[0] || g.units('p')[0]; if (tgt && !(g.map.bank && g.parted(idle[0], cx(tgt), cy(tgt)))) { g.formation.e = ['wedge', 'line', 'box', 'flankL', 'flankR'][this.wave % 5]; g.order(idle.slice(0, size), 'amove', { x: cx(tgt), y: cy(tgt) }); g.hooks.wave?.(this.wave, tgt); } } }
    // survive levels: extra raiders arrive from the map edge
    if (g.L.goal === 'survive' && (this.raid = (this.raid || 0) - 1.5) <= 0) { this.raid = 60 - diff * 10; const n = 2 + Math.floor(g.time / 90) + diff; const M = g.map, ex = M.eBase.x, ey = 2; const pool = F === 'army' ? ['rifleman', 'gunner', 'rifleman', 'rocket'] : ['slothcat', 'grey', 'slothcat', 'toad'];
      const us = []; for (let i = 0; i < n; i++) { const p = M.spread(ex + (i % 4), ey + 1, 1)[0]; if (p) us.push(g.addUnit(pool[i % pool.length], s, p.x, p.y)); } const tgt = g.bldgs('p')[0]; if (tgt && us.length) g.order(us, 'amove', { x: cx(tgt), y: cy(tgt) }); g.hooks.wave?.(-1, tgt); }
  }
  // the place nearest home where the bank is close enough to launch boats
  dock(type, ws) { const g = this.g, s = this.side, hall = g.bldgs(s).find(b => b.d.hall); if (!ws.length || !hall || g.why(s, 'bldg', type) || this.t < (this.dockT || 0)) return; this.dockT = this.t + 45; let best = null, bd = 58;
    const hx = Math.floor(cx(hall)), hy = Math.floor(cy(hall)); for (let y = Math.max(0, hy - 58); y <= hy + 58 && y < g.map.n; y++) for (let x = Math.max(0, hx - 58); x <= hx + 58 && x < g.map.n; x++) { const d = Math.hypot(x - hx, y - hy); if (d < bd && d > 5 && !g.siteProblem(type, s, x, y)) { bd = d; best = { x, y }; } } if (best) g.placeBuilding(s, type, best.x, best.y, ws); }
  // ---------- raids by truck, hauler and boat ----------
  // Trucks swing round to the side of the base, boats come up the river. The troops are set down close by and attack from there, and the carrier goes home for more.
  ferry(army, diff) { const g = this.g, s = this.side, T = this.trips ||= [], hall = g.bldgs('p').find(b => b.d.hall) || g.bldgs('p')[0] || g.units('p')[0]; if (!hall) return; const go = us => { us = us.filter(u => g.alive(u) && !u.inside0); if (us.length) g.order(us, 'amove', { x: cx(hall), y: cy(hall) }); };
    for (const t of T) { const c = t.c; t.t += 1.5; if (!g.alive(c)) { t.done = 1; go(t.us); continue; } const late = t.us.filter(u => g.alive(u) && u.order?.t === 'board'), n = c.inside?.length || 0;
      if (t.load) { if (late.length && t.t < (c.d.naval ? 60 : 30)) continue; for (const u of late) { u.order = null; u.path = []; } if (n < 3) { t.done = 1; if (n) g.disembark(c); continue; } t.us = c.inside.slice(); t.load = false; t.t = 0; g.unload(c, t.pt); }
      else if (n) { if (c.order?.t !== 'unload') { if (++t.tries < 3 && t.t < 150) g.unload(c, t.pt); else g.disembark(c); } }
      else { t.done = 1; go(t.us); g.order([c], 'move', t.home); g.stats[s].raids = (g.stats[s].raids || 0) + 1; } }
    this.trips = T.filter(t => !t.done); // carriers waiting for a load. A wave leaves some troops behind for them, and boats and trucks take turns
    this.ready = diff ? g.units(s).filter(c => c.d.carry >= 8 && !c.led && !c.order && c.hp > c.max * 0.5 && !this.trips.some(t => t.c === c)).sort((a, b) => (a.trip || 0) - (b.trip || 0)) : []; if (!diff || this.wave < 2 || this.t < (this.nextTrip || 0)) return;
    for (const c of this.ready) { const us = army.filter(u => g.rides(u) && !u.order && !g.alive(u.target) && dist(u, c) < 62).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, c.d.carry); if (us.length < 4) continue;
      c.trip = this.t; this.nextTrip = this.t + [0, 110, 80, 60][diff]; const pt = c.d.naval ? this.landing(c, hall) : this.flank(c, hall); if (!pt) { this.nextTrip = this.t + 12; continue; } if (c.d.naval) for (const u of us) { u.order = { t: 'board', e: c }; u.target = null; g.go(u, c.x, c.y); } else g.board(us, c); // a boat waits at its own bank
      this.trips.push({ c, us, pt, load: true, t: 0, tries: 0, home: { x: c.x, y: c.y } }); return; } }
  // a quiet spot to the left or right of the base, reached by land
  flank(c, hall) { const g = this.g, M = g.map, hx = cx(hall), hy = cy(hall); if (g.parted(c, hx, hy)) return null; const a0 = Math.atan2(M.eBase.y - hy, M.eBase.x - hx), side = this.r() < 0.5 ? 1 : -1, guns = g.bldgs('p').filter(b => b.d.w); for (const q of [1.5, 1.1, 1.9, -1.5, -1.1, -1.9, 0.6, -0.6]) for (const r of [10, 12, 14]) { const x = Math.floor(hx + Math.cos(a0 + q * side) * r), y = Math.floor(hy + Math.sin(a0 + q * side) * r); if (!M.walk(x, y) || guns.some(b => Math.hypot(cx(b) - x, cy(b) - y) < 8)) continue; if (this.reaches(c, x, y) && this.reaches({ x, y, d: {} }, hx, hy, 5)) return { x: x + 0.5, y: y + 0.5 }; } return null; }
  // the bit of river bank closest to the base, on the base's own side
  landing(c, hall) { const g = this.g, M = g.map, hx = cx(hall), hy = cy(hall), L = []; for (let y = 1; y < M.n - 1; y += 2) for (let x = 1; x < M.n - 1; x += 2) if (M.float(x, y)) { const d = Math.hypot(x - hx, y - hy); if (d > 7) L.push([d, x, y]); } L.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < L.length && i < 60; i += 6) { const [d, x, y] = L[i], p = M.nearestWalk(x, y, hx, hy); if (!p || Math.hypot(p.x - x, p.y - y) > 5) continue; const w = M.path(p.x, p.y, Math.floor(hx), Math.floor(hy), { adjacent: true, ent: hall }), end = w[w.length - 1]; if (!end || Math.hypot(end.x - hx, end.y - hy) > 5) continue; let l = 0, q = p; for (const k of w) { l += Math.hypot(k.x - q.x, k.y - q.y); q = k; } if (l > d * 2 + 8) continue; if (this.reaches(c, x, y)) return { x: p.x + 0.5, y: p.y + 0.5 }; } return null; }
  reaches(u, x, y, near = 3) { const p = this.g.map.path(u.x, u.y, x, y, { water: u.d.naval }), e = p[p.length - 1]; return !!e && Math.hypot(e.x - x, e.y - y) < near; }
  place(type, ws, front) { const g = this.g, s = this.side, d = BUILDINGS[type]; if (!ws.length || g.why(s, 'bldg', type)) return; const hall = g.bldgs(s).find(b => b.d.hall) || ws[0]; const M = g.map, hx = Math.floor(cx(hall)), hy = Math.floor(cy(hall));
    for (let k = 0; k < 120; k++) { const a = this.r() * Math.PI * 2, r = (front ? 7 : 5) + this.r() * (7 + k * 0.06); let x = Math.round(hx + Math.cos(a) * r) - (d.size >> 1), y = Math.round(hy + Math.sin(a) * r) - (d.size >> 1);
      if (front) { const p = M.pBase; x = Math.round(hx + (p.x - hx) * 0.25 + (this.r() - 0.5) * 8); y = Math.round(hy + (p.y - hy) * 0.25 + (this.r() - 0.5) * 8); }
      // keep a ring of free tiles so nothing seals in a worker
      if (M.canPlace(x - 1, y - 1, d.size + 2) && !g.siteProblem(type, s, x, y)) { return g.placeBuilding(s, type, x, y, ws); } } }
}
