// Battle simulation: units, buildings, economy, combat, enemy commander, and the 3D view of it all.
import * as THREE from 'three';
import { NATIONS, UNITS, BUILDINGS, TECH, DMG, CAMP } from './data.js';
import { World, HALF, patchFog, surf, look } from './world.js';
import * as M from './models.js';
import { FX } from './fx.js';

const TAU = Math.PI * 2, rnd = Math.random;
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const angTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const LOOT = [
  { k: 'ammo', text: 'Ammunition cache: +150 munitions' }, { k: 'fuel', text: 'Fuel drums: +120 fuel' }, { k: 'food', text: 'Ration crates: +150 food' },
  { k: 'weapons', text: 'Captured weapons: this unit is now a veteran' }, { k: 'medkit', text: 'Medical supplies: nearby troops healed' }, { k: 'intel', text: 'Enemy maps found: their base is revealed' },
  { k: 'mg42', text: 'Captured machine gun: this unit fires faster' }, { k: 'dozer', text: 'Air drop: a bulldozer has landed for you' }, { k: 'wood', text: 'Lumber stack: +150 lumber' },
];

export class Game {
  constructor(o) {
    this.o = o; this.b = o.battle; this.nat = { p: o.nation, e: o.enemyNation }; this.side = o.side;
    this.attacker = this.b.attacker === o.side ? 'p' : 'e'; this.diff = o.difficulty ?? 1; this.rank = o.rank ?? 0;
    this.world = new World(this.b, o.seed ?? (this.b.id.length * 131 + 7), this.attacker === 'p');
    this.ents = []; this.nextId = 1; this.time = 0; this.sel = []; this.groups = {}; this.formation = { p: 'col', e: 'col' }; this.proj = []; this.over = null;
    this.res = { p: { food: 0, wood: 0, ammo: 0, fuel: 0 }, e: { food: 0, wood: 0, ammo: 0, fuel: 0 } }; this.tech = { p: new Set(), e: new Set() };
    this.hooks = o.hooks || {}; this.stats = { kills: 0, lost: 0, built: 0, loot: 0 };
    this.defendTime = this.attacker === 'e' ? [11, 14, 17][this.diff] * 60 : 0;
    this.strikeCd = 0; this.rallyCd = 0; this.rallyT = 0;
    if (o.scene) this.view = new (o.View || View)(this, o.scene, o.quality ?? 1, o.renderer);
    this.setup(); this.ai = new AI(this);
  }
  toast(t, kind) { this.hooks.toast?.(t, kind); }
  // ---------------- setup ----------------
  setup() {
    const w = this.world, P = w.pBase, E = w.eBase, attackP = this.attacker === 'p', beach = !!(this.b.beach && w.seaSouth);
    this.res.p = attackP ? { food: 300, wood: 260, ammo: 220, fuel: 140 } : { food: 300, wood: 220, ammo: 280, fuel: 140 };
    this.res.e = { food: 120, wood: 200, ammo: 120, fuel: 80 };
    const sP = Math.sign(P.z), toward = -sP; // player looks toward -z (enemy is north)
    this.spawnB('hq', 'p', P.x, P.z, true);
    if (!attackP) { this.spawnB('barracks', 'p', P.x - 22, P.z + 4, true); this.spawnB('farm', 'p', P.x + 22, P.z + 6, true);
      for (const dx of [-26, 0, 26]) this.spawnB('bunker', 'p', P.x + dx, P.z + toward * 30, true);
      for (const dx of [-14, 14, -40, 40]) this.spawnB('sandbags', 'p', P.x + dx, P.z + toward * 34, true); }
    const U = (t, n, x, z) => { for (let i = 0; i < n; i++) this.spawnU(t, 'p', x + (i % 4) * 2.4 - 3.6, z + Math.floor(i / 4) * 2.4); };
    const front = P.z + toward * 18;
    U('worker', 4, P.x - 10, P.z + toward * 9); this.officer = this.spawnU('officer', 'p', P.x, front - toward * 2);
    U('rifle', beach ? 8 : attackP ? 5 : 6, P.x - 6, front); U('mg', attackP ? 1 : 2, P.x + 6, front); if (!attackP || beach) U('at', 1, P.x + 10, front);
    if (!beach && this.b.year >= 1940 && !this.world.theme.jungle) U('jeep', 1, P.x + 14, front + 4);
    if (attackP && this.b.year >= 1943) U('dozer', 1, P.x - 16, P.z + toward * 4);
    if (this.b.id === 'kursk' || this.b.id === 'alamein') { U('tank', 2, P.x - 14, front + 4); this.tech.p.add('tier2'); this.view?.hqLevel?.(); }
    // enemy base
    this.spawnB('hq', 'e', E.x, E.z, true);
    const eT = -toward; const place = (t, dx, dz) => { const p = this.findSpot(t, E.x + dx, E.z + eT * dz); if (p) this.spawnB(t, 'e', p.x, p.z, true); };
    place('barracks', -24, 6); place('motor', 24, 8); place('supply', -10, -14); place('supply', 12, -16); place('farm', -36, -8); place('workshop', 36, -6);
    const nb = attackP ? [2, 3, 5][this.diff] : 1;
    for (let i = 0; i < nb; i++) place('bunker', (i - (nb - 1) / 2) * 26, 30 + (i % 2) * 6);
    if (attackP) { for (let i = 0; i < 4; i++) place('sandbags', -45 + i * 30, 36); if (this.b.year >= 1941) place('atgun', 14, 26); }
    if (this.b.year >= 1941) place('flak', -8, 12);
    place('tower', -40, 24); place('tower', 40, 24); if (attackP && this.diff > 0) place('mortar', 0, 16);
    // man the enemy bunkers and towers
    for (const bb of this.ents.filter(e => e.side === 'e' && e.cls === 'bldg' && e.d.garrison)) for (let i = 0; i < Math.min(2, bb.d.garrison); i++) { const u = this.spawnU(i ? 'mg' : 'rifle', 'e', bb.x, bb.z); (bb.inside ||= []).push(u); u.inside = bb; }
    if (this.diff >= 1 && this.b.year >= 1940) place('airfield', 0, -30);
    const EU = (t, n, x, z) => { for (let i = 0; i < n; i++) this.spawnU(t, 'e', x + (i % 4) * 2.4, z + Math.floor(i / 4) * 2.4); };
    const ef = E.z + eT * 20;
    EU('rifle', 6, E.x - 8, ef); EU('mg', 2, E.x + 6, ef); EU('at', 1, E.x + 12, ef); EU('worker', 3, E.x - 12, E.z - eT * 8);
    if (this.b.year >= 1941 && !this.world.theme.jungle) EU('tank', this.b.id === 'kursk' ? 3 : 1, E.x, ef + eT * 6);
    if (this.b.year >= 1943) this.tech.e.add('tier2');
    // resources and loot
    for (const p of w.spots.ammo) this.spawnR('ammo', p.x, p.z, 1600);
    for (const p of w.spots.fuel) this.spawnR('fuel', p.x, p.z, 1300);
    for (const t of w.trees) { const e = this.spawnR('wood', t.x, t.z, 80); e.tree = t; e.r = 1.4; }
    for (const p of w.spots.loot) { const L = LOOT[(rnd() * LOOT.length) | 0]; this.add({ cls: 'loot', side: 'n', type: L.k, text: L.text, x: p.x, z: p.z, hp: 1, maxHp: 1, r: 1 }); }
    this.view?.initCamera(P); this.revealAt(P.x, P.z); this.revealAt(P.x, P.z - Math.sign(P.z) * 24);
  }
  findSpot(type, x, z) { const s = BUILDINGS[type].size; for (let r = 0; r < 30; r += 2) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (this.world.canPlace(px, pz, s + 1)) return { x: px, z: pz }; } return null; }
  add(e) { e.id = this.nextId++; e.y = this.world.h(e.x, e.z); e.rot = e.rot ?? (e.side === 'p' ? Math.PI : 0); this.ents.push(e); this.view?.make(e); return e; }
  spawnU(type, side, x, z) {
    const d = UNITS[type], f = this.world.freeNear(x, z, 8); const plating = this.tech[side].has('plating') && (d.kind === 'light' || d.kind === 'armor');
    let hp = d.hp * (plating ? 1.2 : 1); if (type === 'officer') hp += this.rank * 45; if (side === 'e') hp *= [0.9, 1, 1.12][this.diff];
    const e = this.add({ cls: 'unit', side, type, kind: d.kind, x: f.x, z: f.z, hp, maxHp: hp, d, r: d.kind === 'inf' ? 0.6 : d.kind === 'air' ? 3 : type === 'jeep' ? 1.8 : 2.6, order: null, path: [], cd: rnd(), cd2: 0, vet: 0, kills: 0, carry: null, anim: rnd() * 10, tur: 0, rt: rnd() * 0.4 });
    if (d.kind === 'air') { e.y = 28; e.alt = 28; e.patrol = { x: e.x, z: e.z - 20 * Math.sign(e.z || 1) }; e.vel = 0; }
    return e;
  }
  spawnB(type, side, x, z, done) {
    const d = BUILDINGS[type]; let hp = d.hp * (d.fort && this.tech[side].has('concrete') ? 1.5 : 1);
    const e = this.add({ cls: 'bldg', side, type, d, x, z, hp: done ? hp : hp * 0.1, maxHp: hp, built: done ? 1 : 0, r: d.size / 2, queue: [], stock: 0, cd: 0, rot: side === 'p' ? Math.PI : 0, rally: null });
    this.world.footprint(x, z, d.size, 1); return e;
  }
  spawnR(type, x, z, amount) { return this.add({ cls: 'res', side: 'n', type, x, z, amount, hp: 1, maxHp: 1, r: 3.5 }); }
  remove(e) { e.gone = true; if (e.tree) this.world.cutTree(e.tree); if (e.cls === 'bldg') this.world.footprint(e.x, e.z, e.d.size, -1); this.view?.drop(e); }
  // ---------------- queries ----------------
  mine(side) { return this.ents.filter(e => e.side === side && !e.dead && !e.gone); }
  hash() { const H = new Map(); for (const e of this.ents) { if (e.dead || e.gone || e.cls === 'res' || e.cls === 'loot' || e.inside) continue; const k = ((e.x + HALF) >> 4) * 64 + ((e.z + HALF) >> 4); let a = H.get(k); if (!a) H.set(k, a = []); a.push(e); } this.H = H; }
  near(x, z, r, fn) { const r16 = Math.ceil(r / 16), cx = (x + HALF) >> 4, cz = (z + HALF) >> 4, r2 = r * r; for (let i = -r16; i <= r16; i++) for (let j = -r16; j <= r16; j++) { const a = this.H.get((cx + i) * 64 + cz + j); if (a) for (const e of a) { const dd = (e.x - x) ** 2 + (e.z - z) ** 2; if (dd <= (r + e.r) ** 2) fn(e, dd); } } }
  enemyOf(s) { return s === 'p' ? 'e' : 'p'; }
  canSee(side, e) { if (side === 'e') return true; return e.side === 'p' || this.world.visible(e.x, e.z) || (e.cls === 'bldg' && this.world.explored(e.x, e.z)); }
  popUsed(side) { let n = 0; for (const e of this.ents) if (e.side === side && e.cls === 'unit' && !e.dead && !e.gone) n += e.d.pop; for (const e of this.ents) if (e.side === side && e.cls === 'bldg' && !e.gone) for (const q of e.queue) if (UNITS[q.type]) n += UNITS[q.type].pop; return n; }
  popCap(side) { if (side === 'e') return 200; let n = 0; for (const e of this.ents) if (e.side === side && e.cls === 'bldg' && !e.gone && e.built >= 1 && e.d.pop) n += e.d.pop; return Math.min(200, n); }
  has(side, type) { return this.ents.some(e => e.side === side && e.cls === 'bldg' && e.type === type && !e.gone && e.built >= 1); }
  tier(side) { const t = this.tech[side]; return t.has('tier4') ? 4 : t.has('tier3') ? 3 : t.has('tier2') ? 2 : 1; }
  canAfford(side, c) { const r = this.res[side]; return (r.food >= (c.food || 0)) && (r.wood >= (c.wood || 0)) && (r.ammo >= (c.ammo || 0)) && (r.fuel >= (c.fuel || 0)); }
  pay(side, c, k = 1) { const r = this.res[side]; r.food -= (c.food || 0) * k; r.wood -= (c.wood || 0) * k; r.ammo -= (c.ammo || 0) * k; r.fuel -= (c.fuel || 0) * k; }
  // Why something cannot be made yet ('' when it can).
  why(side, kind, key) {
    const d = kind === 'unit' ? UNITS[key] : kind === 'bldg' ? BUILDINGS[key] : TECH[key];
    if (d.tier && this.tier(side) < d.tier) return `Needs camp level ${d.tier}: ${CAMP[d.tier - 1]} (upgrade at the Command Post)`;
    if (kind === 'tech' && key === 'airstrike' && !this.has(side, 'signals')) return 'Needs a Signals Post';
    if (d.need && kind === 'bldg' && !this.has(side, d.need)) return `Needs a ${BUILDINGS[d.need].name}`;
    if (d.dozer && !this.ents.some(e => e.side === side && e.type === 'dozer' && !e.dead && !e.gone)) return 'Needs a bulldozer (build one at the Motor Pool)';
    if (d.need && kind === 'tech' && !this.tech[side].has(d.need)) return `Needs ${TECH[d.need].name}`;
    if (kind === 'tech' && (this.tech[side].has(key) || this.ents.some(e => e.side === side && e.queue?.some(q => q.type === key)))) return 'Already researched';
    if (kind === 'unit' && this.popUsed(side) + d.pop > this.popCap(side)) return 'Not enough room. Build a supply house.';
    if (!this.canAfford(side, d.cost)) return 'Not enough supplies';
    return '';
  }
  // ---------------- orders (from the player UI or the AI) ----------------
  order(units, cmd, pt, target, queue) {
    units = units.filter(u => u.cls === 'unit' && !u.dead); if (!units.length) return;
    if (cmd === 'stop') { for (const u of units) { u.order = null; u.path = []; u.target = null; } return; }
    if (cmd === 'hold') { for (const u of units) { u.order = { t: 'hold' }; u.path = []; } return; }
    if (target && target.cls === 'bldg' && target.side === units[0].side && target.built >= 1 && target.d.garrison && units.some(u => u.kind === 'inf' && u.type !== 'worker')) { for (const u of units.filter(u => u.kind === 'inf' && u.type !== 'worker')) { u.order = { t: 'enter', b: target }; u.target = null; u.path = this.world.findPath(u.x, u.z, target.x, target.z); } return; }
    if (target && target.cls === 'bldg' && target.side === units[0].side && target.built < 1) { for (const u of units.filter(u => u.type === 'worker' || u.type === 'dozer')) this.setBuild(u, target); return; }
    if (target && target.cls === 'res' || (target && target.cls === 'bldg' && target.side === units[0].side && target.d.farm)) { const ws = units.filter(u => u.type === 'worker'); for (const u of ws) this.gather(u, target); units = units.filter(u => u.type !== 'worker'); if (!units.length) return; }
    if (target && target.side && target.side !== units[0].side && target.side !== 'n') { for (const u of units) { u.order = { t: 'attack', e: target }; u.target = target; u.path = []; u.repath = 0; } this.view?.marker(target.x, target.z, 'attack'); return; }
    if (!pt) return; const n = units.length, cols = Math.ceil(Math.sqrt(n)), cx = units.reduce((s, u) => s + u.x, 0) / n, cz = units.reduce((s, u) => s + u.z, 0) / n, yaw = Math.atan2(pt.x - cx, pt.z - cz);
    const form = n > 1 ? (this.formation?.[units[0].side] || 'col') : 'col', dist = Math.hypot(pt.x - cx, pt.z - cz);
    // vehicles lead, infantry follow; the officer goes to the middle of a spear or a wall
    const sorted = units.slice().sort((a, b) => (a.d.kind === 'inf') - (b.d.kind === 'inf') || (a.type === 'officer') - (b.type === 'officer'));
    const lx = Math.cos(yaw), lz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw); // left and forward of the march
    // a flank swings out to one side on the way, then closes in on the target
    const swing = (form === 'flankL' || form === 'flankR') && dist > 20 ? (form === 'flankL' ? 1 : -1) * Math.min(40, dist * 0.5) : 0;
    sorted.forEach((u, i) => { const sp = u.d.kind === 'inf' ? 2.6 : 6; let ox, oz;
      if (form === 'wedge') { const rk = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; ox = i ? sd * rk * sp * 0.9 : 0; oz = rk * sp * 0.8; }
      else if (form === 'line') { const per = Math.max(8, Math.ceil(n / 2)), row = Math.floor(i / per), inRow = Math.min(per, n - row * per); ox = (i % per - (inRow - 1) / 2) * sp * 1.1; oz = row * sp; }
      else if (form === 'flankL' || form === 'flankR') { const sd = form === 'flankL' ? -1 : 1; ox = sd * (i - (n - 1) / 2) * sp; oz = (i - (n - 1) / 2) * sp * 0.7 + (n - 1) * sp * 0.35; }
      else { const row = Math.floor(i / cols), col = i % cols; ox = (col - (cols - 1) / 2) * sp; oz = row * sp; }
      const tx = pt.x + lx * ox - fx * oz, tz = pt.z + lz * ox - fz * oz;
      const o = { t: cmd === 'amove' ? 'amove' : 'move', x: tx, z: tz }, legs = [o];
      if (swing && u.kind !== 'air') { const mx = cx + (pt.x - cx) * 0.55 + lx * swing + lx * ox - fx * oz, mz = cz + (pt.z - cz) * 0.55 + lz * swing + lz * ox - fz * oz; const lim = 120; legs.unshift({ t: o.t, x: Math.max(-lim, Math.min(lim, mx)), z: Math.max(-lim, Math.min(lim, mz)) }); }
      if (queue && u.order && u.order.t !== 'hold') { (u.queue ||= []).push(...legs); } else { u.order = legs[0]; u.queue = legs.slice(1); u.target = null; u.path = u.kind === 'air' ? [] : this.world.findPath(u.x, u.z, legs[0].x, legs[0].z); if (u.kind === 'air') u.patrol = { x: tx, z: tz }; } u.dest = { x: pt.x, z: pt.z, cmd }; });
    this.view?.marker(pt.x, pt.z, cmd === 'amove' ? 'attack' : 'move');
  }
  gather(u, node) { u.order = { t: 'gather', node }; u.target = null; u.path = this.world.findPath(u.x, u.z, node.x, node.z); u.phase = 'to'; }
  setBuild(u, site) { u.order = { t: 'build', site }; u.target = null; u.path = this.world.findPath(u.x, u.z, site.x, site.z); }
  placeBuilding(side, type, x, z, workers) {
    const d = BUILDINGS[type]; if (this.why(side, 'bldg', type) || !this.world.canPlace(x, z, d.size)) return null;
    this.pay(side, d.cost); const b = this.spawnB(type, side, x, z, false); for (const w of workers) this.setBuild(w, b); this.hooks.sound?.('build', b); return b;
  }
  train(b, type) { const d = UNITS[type] || TECH[type]; const kind = UNITS[type] ? 'unit' : 'tech'; const w = this.why(b.side, kind, type); if (w) return w; if (b.queue.length >= 6) return 'Queue is full'; this.pay(b.side, d.cost); b.queue.push({ type, t: 0, T: d.time * (b.side === 'e' ? 1 : 1) }); return ''; }
  cancel(b, i) { const q = b.queue[i]; if (!q) return; const d = UNITS[q.type] || TECH[q.type]; this.pay(b.side, d.cost, -1); b.queue.splice(i, 1); }
  airstrike(x, z) { if (this.strikeCd > 0 || !this.tech.p.has('airstrike')) return false; this.strikeCd = 90; this.view?.bombers(x, z, 'p'); this.toast('Bombers inbound', 'good'); this.hooks.sound?.('plane'); return true; }
  rally() { if (this.rallyCd > 0 || !this.officer || this.officer.dead) return false; this.rallyCd = 60; this.rallyT = 15; this.toast('Rally! Nearby troops move and fight harder', 'good'); this.hooks.say?.('Follow me, men!'); return true; }
  // ---------------- simulation ----------------
  update(dt) {
    if (this.over) { this.view?.update(dt); return; }
    this.time += dt; this.strikeCd = Math.max(0, this.strikeCd - dt); this.rallyCd = Math.max(0, this.rallyCd - dt); this.rallyT = Math.max(0, this.rallyT - dt);
    this.hash();
    for (const e of this.ents) { if (e.gone) continue; if (e.cls === 'unit') this.unit(e, dt); else if (e.cls === 'bldg') this.bldg(e, dt); else if (e.cls === 'loot') this.lootCheck(e); }
    this.separate(dt); this.projectiles(dt); this.ai.update(dt);
    if ((this._fogT = (this._fogT || 0) - dt) <= 0) { this._fogT = 0.2; const radio = this.tech.p.has('radio') ? 1.25 : 1; this.world.updateFog(this.ents.filter(e => e.side === 'p' && !e.dead && !e.gone && (e.cls === 'unit' || e.built > 0)).map(e => ({ x: e.x, z: e.z, sight: (e.d.sight || 14) * radio }))); }
    if ((this._gc = (this._gc || 0) + 1) % 120 === 0) this.ents = this.ents.filter(e => !e.gone);
    this.checkEnd(); this.view?.update(dt);
  }
  checkEnd() {
    const hq = (s) => this.ents.some(e => e.side === s && e.cls === 'bldg' && e.type === 'hq' && !e.gone && e.built >= 1);
    if (!hq('e')) return this.end(true, 'The enemy command post has fallen.');
    if (!hq('p') && !this.ents.some(e => e.side === 'p' && e.type === 'hq' && !e.gone)) return this.end(false, 'Your command post was destroyed.');
    if (this.defendTime && this.time >= this.defendTime) return this.end(true, 'You held the line until relief arrived.');
  }
  end(win, why) { if (this.over) return; this.over = { win, why, time: this.time }; this.hooks.end?.(win, why, this.stats); }
  mult(u) { let k = 1 + u.vet * 0.12; if (u.kind === 'inf' && this.tech[u.side].has('rifles')) k *= 1.2; if (u.side === 'p' && this.officer && !this.officer.dead && u !== this.officer && dist2(u, this.officer) < 18 * 18) k *= 1.15 + this.rank * 0.03; if (u.side === 'p' && this.rallyT > 0 && this.officer && dist2(u, this.officer) < 26 * 26) k *= 1.3; if (u.side === 'e') k *= [0.85, 1, 1.15][this.diff]; return k; }
  unit(u, dt) {
    if (u.dead) { u.deadT += dt; if (u.deadT > (u.kind === 'inf' ? 12 : 35)) this.remove(u); return; }
    if (u.kind === 'air') return this.plane(u, dt);
    u.cd -= dt; u.cd2 -= dt; u.rt -= dt; u.moving = false;
    if (u.kind === 'inf' && this.tech[u.side].has('medics') && this.time - (u.hitT || 0) > 8 && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 2 * dt);
    if (u.type === 'officer' && this.time - (u.hitT || 0) > 6) u.hp = Math.min(u.maxHp, u.hp + 4 * dt);
    if (u.inside) return this.garrisoned(u, dt);
    const o = u.order;
    if (o?.t === 'enter') { const b = o.b; if (b.gone || b.inside?.length >= b.d.garrison) { u.order = null; return; } if (this.reach(u, b)) { (b.inside ||= []).push(u); u.inside = b; u.order = null; u.path = []; this.sel = this.sel.filter(s => s !== u); if (u.side === 'p') this.hooks.sound?.('click'); return; } if (!u.path.length) u.path = this.world.findPath(u.x, u.z, b.x, b.z); this.follow(u, dt); u.y = this.world.h(u.x, u.z); return; }
    if (o?.t === 'gather') return this.worker(u, dt);
    if (o?.t === 'build') return this.builder(u, dt);
    // pick a target
    if (u.rt <= 0) { u.rt = 0.35 + rnd() * 0.2;
      if (u.target && (u.target.dead || u.target.gone || (u.side === 'p' && !this.canSee('p', u.target)))) u.target = null;
      if (o?.t === 'attack' && (o.e.dead || o.e.gone)) { u.order = null; }
      if (!u.target && o?.t !== 'move' && !(o?.t === 'attack') && u.d.w.dmg > 0) u.target = this.acquire(u);
      if (o?.t === 'attack') u.target = o.e; }
    const t = u.target, w = u.d.w;
    if (t && !t.dead && !t.gone) {
      const d = Math.sqrt(dist2(u, t)) - t.r, inRange = d <= w.range && (!w.min || d >= w.min);
      if (inRange) { u.path = []; this.faceAndFire(u, t, dt); }
      else if (o?.t !== 'hold' && u.type !== 'worker') { const leash = !o || o.t === 'amove' || o.t === 'attack'; if (leash) { u.repath = (u.repath || 0) - dt; if (u.repath <= 0 || !u.path.length) { u.repath = 1.2; u.path = this.world.findPath(u.x, u.z, t.x, t.z); } this.follow(u, dt); } else if (u.path.length) this.follow(u, dt); }
      else if (u.path.length) this.follow(u, dt);
      if (u.d.w2 && u.cd2 <= 0) { const t2 = this.acquire(u, true); if (t2 && dist2(u, t2) < u.d.w2.range ** 2) { u.cd2 = u.d.w2.cd; this.fire(u, t2, u.d.w2, true); } }
    } else {
      u.target = null;
      if (u.path.length) this.follow(u, dt);
      else if (o && (o.t === 'move' || o.t === 'amove') && Math.hypot(o.x - u.x, o.z - u.z) > 5 && (o.re = (o.re || 0) + 1) < 4) { u.path = this.world.findPath(u.x, u.z, o.x, o.z); }
      else if (o && (o.t === 'move' || o.t === 'amove')) { if (u.queue?.length) { const n = u.queue.shift(); u.order = n; u.path = this.world.findPath(u.x, u.z, n.x, n.z); } else u.order = null; }
    }
    u.y = this.world.h(u.x, u.z);
  }
  garrisoned(u, dt) {
    const b = u.inside; if (b.gone) { this.eject(b); return; } u.x = b.x; u.z = b.z; u.y = b.y + (b.d.perch || 2) - 1.2; u.cd -= dt; u.rt -= dt; u.moving = false;
    const range = u.d.w.range + (b.d.perch || 2);
    if (u.rt <= 0) { u.rt = 0.4; let best = null, bd = 1e18; const vehOnly = u.d.w.wclass === 'at'; this.near(b.x, b.z, range, (e, dd) => { if (e.side !== this.enemyOf(u.side) || e.dead || e.gone || e.cls !== 'unit' || e.inside || e.kind === 'air') return; if (u.side === 'p' && !this.canSee('p', e)) return; const sc = dd + (vehOnly && e.kind === 'inf' ? 3000 : 0) + (!vehOnly && e.kind === 'armor' ? 3000 : 0); if (sc < bd) { bd = sc; best = e; } }); u.target = best; }
    const t = u.target; if (t && !t.dead && !t.gone && u.cd <= 0) { u.rot = angTo(u, t); u.cd = u.d.w.cd * (0.9 + rnd() * 0.2) * (u.type === 'rifle' && this.tech[u.side].has('auto') ? 0.65 : 1); this.fire(u, t, u.d.w); }
  }
  eject(b) { const list = b.inside || []; b.inside = []; list.forEach((u, i) => { if (u.dead) return; u.inside = null; const a = i / Math.max(1, list.length) * TAU; const f = this.world.freeNear(b.x + Math.cos(a) * (b.r + 2), b.z + Math.sin(a) * (b.r + 2), 6); u.x = f.x; u.z = f.z; u.y = this.world.h(u.x, u.z); u.order = null; u.path = []; if (b.gone) u.hp = Math.max(5, u.hp * 0.7); }); }
  acquire(u, small) {
    const s = this.enemyOf(u.side), sight = (u.d.sight + (u.type === 'arty' ? 45 : 0)) * (u.side === 'p' && this.tech.p.has('radio') ? 1.25 : 1); let best = null, bs = 1e18; const vehOnly = u.d.w.wclass === 'at' && !small;
    this.near(u.x, u.z, sight, (e, dd) => { if (e.side !== s || e.dead || e.gone || (e.cls === 'bldg' && e.built <= 0)) return; if (u.side === 'p' && !this.canSee('p', e)) return; if (e.kind === 'air' && (DMG[(small ? u.d.w2 : u.d.w).wclass].air || 0) < 0.2) return;
      const wc = (small ? u.d.w2 : u.d.w).wclass, eff = DMG[wc][e.cls === 'bldg' ? 'bldg' : e.kind] ?? 1; let score = dd + (1 - Math.min(1, eff)) * 3500; if (e.cls === 'bldg') score += e.d.w ? 200 : 2500; if (vehOnly && e.kind === 'inf') score += 3000; if (small && e.kind !== 'inf') score += 5000; if (u.d.w.wclass === 'cannon' && e.kind === 'armor') score -= 300;
      if (score < bs) { bs = score; best = e; } });
    return best;
  }
  faceAndFire(u, t, dt) {
    const want = angTo(u, t);
    if (u.kind === 'inf') { u.rot += wrap(want - u.rot) * Math.min(1, dt * 8); u.aim = 1; }
    else if (u.view?.turret || u.type === 'tank' || u.type === 'heavy') { u.tur += wrap(want - u.rot - u.tur) * Math.min(1, dt * 2.5); if (Math.abs(wrap(want - u.rot - u.tur)) > 0.25) return; }
    else { u.rot += Math.sign(wrap(want - u.rot)) * Math.min(Math.abs(wrap(want - u.rot)), (u.d.turn || 2) * dt); if (Math.abs(wrap(want - u.rot)) > 0.3) return; }
    if (u.cd <= 0) { let cd = u.d.w.cd; if (u.mgBoost) cd *= 0.7; if (u.type === 'rifle' && this.tech[u.side].has('auto')) cd *= 0.65; u.cd = cd * (0.9 + rnd() * 0.2); this.fire(u, t, u.d.w); }
  }
  muzzle(u) { const v = u.view; if (u.kind === 'inf') { const pr = u.look?.pose === 'prone', kn = u.look?.pose === 'kneel', f = pr ? 2.6 : 0.8; return { x: u.x + Math.sin(u.rot) * f, y: u.y + (pr ? 0.35 : kn ? 1.15 : 1.45), z: u.z + Math.cos(u.rot) * f }; }
    const a = u.rot + (u.tur || 0), gz = v?.gunZ ?? 2, gy = v?.gunY ?? 1.6; return { x: u.x + Math.sin(a) * gz, y: u.y + gy, z: u.z + Math.cos(a) * gz }; }
  fire(u, t, w, secondary) {
    const m = secondary ? { x: u.x, y: u.y + (u.kind === 'inf' ? 1.4 : 1.8), z: u.z } : this.muzzle(u), ty = t.y + (t.kind === 'inf' ? 1.0 : t.cls === 'bldg' ? 1.5 : t.kind === 'air' ? 0 : 1.2);
    const dmg = w.dmg * this.mult(u) * (w.wclass === 'small' && u.mgBoost ? 1.1 : 1); if (u.kind === 'inf' && !secondary) u.kick = 1;
    if (w.flame) { this.damage(t, dmg, w.wclass, u); this.near(t.x, t.z, 2.2, (e) => { if (e !== t && e.side === t.side && !e.dead) this.damage(e, dmg * 0.4, w.wclass, u); }); this.view?.flame(u, m, t); return; }
    if (w.proj) { const sp = w.proj === 'arc' ? 0 : w.proj === 'rocket' ? 55 : 160; const spread = w.proj === 'arc' ? 4 + Math.sqrt(dist2(u, t)) * 0.05 : t.kind === 'inf' ? 1.2 : 0.3;
      this.proj.push({ x: m.x, y: m.y, z: m.z, sx: m.x, sy: m.y, sz: m.z, tx: t.x + (rnd() - 0.5) * spread, ty, tz: t.z + (rnd() - 0.5) * spread, t: 0, T: w.proj === 'arc' ? 2.6 : Math.sqrt(dist2(m, t)) / sp, kind: w.proj, dmg, w, src: u, target: t });
      this.view?.shot(u, m, w); return; }
    const hitK = t.kind === 'inf' ? (this.cover(t) ? 0.55 : 0.75) : 0.92; if (rnd() < hitK) this.damage(t, dmg, w.wclass, u);
    this.view?.tracer(u, m, { x: t.x + (rnd() - 0.5), y: ty + (rnd() - 0.5) * 0.6, z: t.z + (rnd() - 0.5) }, w);
  }
  cover(t) { let c = false; if (this.H) this.near(t.x, t.z, 3, (e) => { if (e.cls === 'bldg' && (e.type === 'sandbags' || e.type === 'bunker') && e.side === t.side) c = true; }); return c || this.world.grid[this.world.cellOf(t.x, t.z)[1] * 128 + this.world.cellOf(t.x, t.z)[0]] === 2; }
  projectiles(dt) {
    for (const p of this.proj) { p.t += dt; const k = Math.min(1, p.t / p.T); p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k; p.y = p.sy + (p.ty - p.sy) * k + (p.kind === 'arc' ? Math.sin(k * Math.PI) * 38 : 0);
      if (k >= 1) { p.done = true; const splash = p.w.splash || 0;
        if (splash) { this.H && this.near(p.tx, p.tz, splash, (e) => { if (e.side === p.src.side || e.dead || e.gone) return; const dd = Math.sqrt(dist2(e, { x: p.tx, z: p.tz })); const f = e === p.target ? 1 : Math.max(0.2, 1 - dd / (splash + e.r)); this.damage(e, p.dmg * f, p.w.wclass, p.src); }); }
        else if (p.target && !p.target.dead && dist2(p.target, { x: p.tx, z: p.tz }) < (p.target.r + 1.5) ** 2) this.damage(p.target, p.dmg, p.w.wclass, p.src);
        this.view?.impact(p); } }
    this.proj = this.proj.filter(p => !p.done);
  }
  damage(t, dmg, wclass, src) {
    if (t.dead || t.gone) return; const kind = t.cls === 'bldg' ? 'bldg' : t.kind; let k = DMG[wclass]?.[kind] ?? 1;
    if (src && this.tech[src.side]?.has('apRounds') && kind === 'armor') k *= 1.25;
    if (t.kind === 'inf' && wclass === 'small' && this.cover(t)) k *= 0.7;
    t.hp -= dmg * k; t.hitT = this.time; if (t.side === 'p' && src && (this.time - (this._alarm || -99) > 25) && t.cls === 'bldg') { this._alarm = this.time; this.toast(`${t.d.name} is under attack`, 'bad'); this.hooks.sound?.('alarm'); this.hooks.ping?.(t.x, t.z); }
    if (t.cls === 'unit' && !t.target && src && !src.dead && t.order?.t !== 'move' && t.type !== 'worker') t.target = src;
    if (t.type === 'worker' && src && t.side === 'p' && !t.fleeT) t.fleeT = this.time;
    if (t.hp <= 0) this.kill(t, src);
  }
  kill(t, src) {
    if (src && !src.dead && src.cls === 'unit') { src.kills++; const v = src.kills >= 12 ? 3 : src.kills >= 7 ? 2 : src.kills >= 3 ? 1 : 0; if (v > src.vet) { src.vet = v; if (src.side === 'p') this.toast(`${this.unitName(src)} is now a veteran (${'★'.repeat(v)})`, 'good'); } }
    if (t.side === 'e') this.stats.kills++; else if (t.cls === 'unit') this.stats.lost++;
    if (t === this.officer) { t.hp = 0; t.dead = true; t.deadT = 0; this.toast('You are wounded and carried back to the command post. You will return shortly.', 'bad'); this.officerBack = this.time + 40; this.view?.die(t); this.sel = this.sel.filter(s => s !== t); return; }
    if (t.cls === 'bldg') { this.view?.collapse(t); this.remove(t); if (t.inside?.length) { this.eject(t); if (t.side === 'p') this.toast(`The ${t.d.name} fell. The men inside fight on.`, 'bad'); } }
    else { t.dead = true; t.deadT = 0; this.view?.die(t); }
    this.sel = this.sel.filter(s => s !== t);
  }
  unitName(u) { return NATIONS[this.nat[u.side]].names[u.type] || { dozer: 'Bulldozer' }[u.type] || u.type; }
  follow(u, dt) {
    const p = u.path[0]; if (!p) return; const dx = p.x - u.x, dz = p.z - u.z, d = Math.hypot(dx, dz);
    let sp = u.d.speed * (this.world.roadDist(u.x, u.z) < 4 ? 1.2 : 1) * (u.side === 'p' && this.rallyT > 0 && this.officer && dist2(u, this.officer) < 26 * 26 ? 1.3 : 1);
    const nrm = this.world.normalAt(u.x, u.z); sp *= Math.max(0.55, nrm.y);
    if (u.kind === 'inf' && u.carry && u.carry.n > 0) sp *= 0.85;
    const want = Math.atan2(dx, dz);
    if (u.kind === 'inf') { u.rot += wrap(want - u.rot) * Math.min(1, dt * 10); }
    else { const da = wrap(want - u.rot), tr = (u.d.turn || 2) * dt; u.rot += Math.max(-tr, Math.min(tr, da)); if (Math.abs(da) > 1.2) sp *= 0.25; else if (Math.abs(da) > 0.5) sp *= 0.6; }
    const step = Math.min(d, sp * dt); if (u.kind === 'inf') { u.x += dx / d * step; u.z += dz / d * step; } else { u.x += Math.sin(u.rot) * step; u.z += Math.cos(u.rot) * step; }
    u.moving = true; u.anim += step;
    if (d < (u.path.length > 1 ? 1.8 : 0.6) + (u.kind === 'inf' ? 0 : 1.2)) u.path.shift();
    // stuck check
    u.stuck = (u.stuck || 0) + (step < sp * dt * 0.2 ? dt : -dt); if (u.stuck > 2) { u.stuck = 0; const last = u.path[u.path.length - 1]; if (last) u.path = this.world.findPath(u.x, u.z, last.x, last.z); }
  }
  separate(dt) {
    for (const a of this.ents) { if (a.cls !== 'unit' || a.dead || a.gone || a.kind === 'air' || a.inside) continue;
      this.near(a.x, a.z, a.r + 2.6, (b) => { if (b === a || b.cls !== 'unit' || b.dead || b.kind === 'air') return; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 0.01, min = a.r + b.r; if (d < min) { const push = (min - d) * 0.5 * Math.min(1, dt * 8), wa = b.kind !== 'inf' && a.kind === 'inf' ? 1.6 : 1; a.x += dx / d * push * wa; a.z += dz / d * push * wa; } });
      const [cx, cz] = this.world.cellOf(a.x, a.z); if (this.world.blocked(cx, cz)) { const f = this.world.freeNear(a.x, a.z, 4); a.x += (f.x - a.x) * Math.min(1, dt * 4); a.z += (f.z - a.z) * Math.min(1, dt * 4); } }
  }
  dropOff(u) { let best = null, bd = 1e18; for (const e of this.ents) if (e.side === u.side && e.cls === 'bldg' && !e.gone && e.built >= 1 && e.d.drop) { const d = dist2(u, e); if (d < bd) { bd = d; best = e; } } return best; }
  worker(u, dt) {
    const o = u.order, n = o.node, cap = this.tech[u.side].has('trucks') ? 15 : 10;
    if (n.gone || (n.cls === 'res' && n.amount <= 0)) { // find another node of the same type nearby
      const alt = this.ents.filter(e => !e.gone && ((e.cls === 'res' && e.type === n.type && e.amount > 0) || (e.cls === 'bldg' && e.d?.farm && e.side === u.side && n.d?.farm))).sort((a, b) => dist2(a, u) - dist2(b, u))[0];
      if (alt && dist2(alt, u) < 80 * 80 && !(u.carry && u.carry.n >= cap)) { o.node = alt; u.path = this.world.findPath(u.x, u.z, alt.x, alt.z); return; }
      if (!u.carry || !u.carry.n) { u.order = null; return; } u.phase = 'back'; }
    if (u.phase === 'to') { if (this.reach(u, n)) { u.phase = 'work'; u.path = []; u.work = 0; } else { if (!u.path.length) u.path = this.world.findPath(u.x, u.z, n.x, n.z); this.follow(u, dt); } }
    else if (u.phase === 'work') { u.work += dt; u.aim = 0; u.digging = true; const rate = n.cls === 'bldg' ? 0.3 : n.type === 'wood' ? 0.55 / (this.tech[u.side].has('saws') ? 1.4 : 1) : 0.5; const kind = n.cls === 'bldg' ? 'food' : n.type;
      if (!u.carry || u.carry.k !== kind) u.carry = { k: kind, n: 0 };
      while (u.work > rate && u.carry.n < cap) { u.work -= rate; if (n.cls === 'bldg') { if (n.stock >= 1) { n.stock -= 1; u.carry.n++; } else break; } else { if (n.amount > 0) { n.amount--; u.carry.n++; } else break; } }
      if (n.cls === 'res' && n.amount <= 0 && !n.gone) { this.remove(n); if (u.side === 'p' && n.type !== 'wood') this.toast(`A ${n.type === 'ammo' ? 'munitions' : 'fuel'} drop point has run dry`); }
      u.rot = angTo(u, n); if (u.carry.n >= cap || (n.cls === 'res' && n.amount <= 0)) { u.phase = 'back'; u.digging = false; const d = this.dropOff(u); if (d) u.path = this.world.findPath(u.x, u.z, d.x, d.z); } }
    else if (u.phase === 'back') { const d = this.dropOff(u); if (!d) { u.order = null; return; }
      if (this.reach(u, d)) { if (u.carry) { this.res[u.side][u.carry.k] += u.carry.n; if (u.side === 'p') this.view?.floatText(d, `+${u.carry.n} ${u.carry.k}`); u.carry = null; } u.phase = 'to'; u.path = this.world.findPath(u.x, u.z, n.x, n.z); }
      else { if (!u.path.length) u.path = this.world.findPath(u.x, u.z, d.x, d.z); this.follow(u, dt); } }
    u.y = this.world.h(u.x, u.z);
  }
  builder(u, dt) {
    const s = u.order.site; if (s.gone || s.built >= 1) { u.order = null; u.digging = false; if (s.built >= 1 && s.d.farm && !s.gone) this.gather(u, s); else this.autoNext(u); return; }
    if (this.reach(u, s)) { u.path = []; u.digging = true; u.rot = angTo(u, s); const k = dt / s.d.time * (u.side === 'e' ? 1.5 : 1) * (u.type === 'dozer' ? 2 : 1); s.built = Math.min(1, s.built + k); s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.9 * k);
      if (s.built >= 1) { this.stats.built++; if (s.side === 'p') { this.toast(`${s.d.name} complete`, 'good'); this.hooks.sound?.('done'); } this.view?.finish(s); } }
    else { if (!u.path.length) u.path = this.world.findPath(u.x, u.z, s.x, s.z); this.follow(u, dt); }
    u.y = this.world.h(u.x, u.z);
  }
  reach(u, b) { const k = b.cls === 'bldg' ? b.r * 1.42 + 2.6 : b.r + 2; return dist2(u, b) < k * k; }
  autoNext(u) { const site = this.ents.find(e => e.side === u.side && e.cls === 'bldg' && e.built < 1 && !e.gone && dist2(e, u) < 40 * 40); if (site) this.setBuild(u, site); }
  bldg(b, dt) {
    if (b.built < 1) return; const d = b.d;
    if (d.farm) b.stock = Math.min(200, b.stock + dt * 2 * (this.tech[b.side].has('rations') ? 1.4 : 1));
    if (d.drop && b.type === 'hq' && b.side === 'p') this.res.p.food += dt * 0.4; // field kitchen ration trickle
    if (d.heal && (this._healT = (this._healT || 0) + dt) > 0.5) { this._healT = 0; this.near(b.x, b.z, d.heal, (e) => { if (e.side === b.side && e.cls === 'unit' && e.kind === 'inf' && !e.dead && e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + 2.5); if (rnd() < 0.05) this.view?.floatText(e, '+'); } }); }
    if (d.w) { b.cd -= dt; b.rt = (b.rt || 0) - dt; if (b.rt <= 0) { b.rt = 0.4; b.target = null; let best = null, bd = 1e18;
        this.near(b.x, b.z, d.w.range, (e, dd) => { if (e.side !== this.enemyOf(b.side) || e.dead || e.gone || e.cls !== 'unit') return; if (d.w.min && dd < d.w.min ** 2) return; if (d.w.proj === 'arc' && e.kind === 'air') return; if (d.w.vehOnly && e.kind === 'inf') return; if (e.kind === 'air' && !d.w.air && rnd() < 0.7) return; if (b.side === 'p' && !this.canSee('p', e)) return; const sc = dd - (d.w.air && e.kind === 'air' ? 1e4 : 0); if (sc < bd) { bd = sc; best = e; } }); b.target = best; }
      if (b.target && b.cd <= 0 && !b.target.dead) { b.cd = d.w.cd; b.tur = angTo(b, b.target) - b.rot; const w = { ...d.w, dmg: d.w.dmg }; if (w.proj) { const arc = w.proj === 'arc', sp = arc ? 5 : 0.3; this.proj.push({ x: b.x, y: b.y + 1.2, z: b.z, sx: b.x, sy: b.y + 1.2, sz: b.z, tx: b.target.x + (rnd() - 0.5) * sp, ty: b.target.y + 1, tz: b.target.z + (rnd() - 0.5) * sp, t: 0, T: arc ? 2.4 : Math.sqrt(dist2(b, b.target)) / 160, kind: arc ? 'arc' : 'shell', dmg: w.dmg, w, src: b, target: b.target }); this.view?.shot(b, { x: b.x, y: b.y + 1.2, z: b.z }, w); }
        else { const m = { x: b.x + Math.sin(angTo(b, b.target)) * 2.6, y: b.y + (b.type === 'flak' ? 2 : 1.4), z: b.z + Math.cos(angTo(b, b.target)) * 2.6 }; const ty = b.target.kind === 'air' ? b.target.y + (rnd() - 0.5) * 3 : b.target.y + 1; if (rnd() < (b.target.kind === 'air' ? 0.55 : 0.8)) this.damage(b.target, w.dmg, w.wclass, b); this.view?.tracer(b, m, { x: b.target.x + (rnd() - 0.5) * 2, y: ty, z: b.target.z + (rnd() - 0.5) * 2 }, w); if (b.type === 'flak') this.view?.flakBurst(b.target); } } }
    const q = b.queue[0]; if (q) { const ud = UNITS[q.type]; if (ud && this.popUsed(b.side) > this.popCap(b.side)) { q.wait = true; return; } q.wait = false;
      q.t += dt; if (q.t >= q.T) { b.queue.shift();
        if (ud) { const fwd = b.rot, sx = b.x + Math.sin(fwd) * (b.r + 3), sz = b.z + Math.cos(fwd) * (b.r + 3); const u = this.spawnU(q.type, b.side, sx, sz);
          if (b.rally) { if (b.rally.node) { if (u.type === 'worker') this.gather(u, b.rally.node); } else this.order([u], 'move', b.rally); } else this.order([u], 'move', { x: sx + Math.sin(fwd) * 6, z: sz + Math.cos(fwd) * 6 });
          if (b.side === 'p') { this.hooks.sound?.('radio'); this.hooks.say?.(['Ready for orders, sir.', 'Reporting for duty.', 'Unit ready.', 'Standing by.'][(rnd() * 4) | 0]); } }
        else { this.tech[b.side].add(q.type); if (b.side === 'p') { this.toast(TECH[q.type].level ? `Camp level ${TECH[q.type].level}: ${TECH[q.type].name}. New units and defences unlocked.` : `Research complete: ${TECH[q.type].name}`, 'good'); this.hooks.sound?.('done'); } if (TECH[q.type].level) this.view?.hqLevel?.(); if (q.type === 'plating') for (const e of this.mine(b.side)) if (e.cls === 'unit' && (e.kind === 'light' || e.kind === 'armor')) { e.maxHp *= 1.2; e.hp *= 1.2; } if (q.type === 'concrete') for (const e of this.mine(b.side)) if (e.cls === 'bldg' && e.d.fort) { e.maxHp *= 1.5; e.hp *= 1.5; } } } }
    if (b.side === 'p' && this.officer?.dead && this.officerBack && this.time > this.officerBack && b.type === 'hq') { const o = this.officer; o.dead = false; o.hp = o.maxHp; o.x = b.x + 4; o.z = b.z - Math.sign(b.z) * 10; o.order = null; o.path = []; o.target = null; this.officerBack = 0; this.view?.revive(o); this.toast('You are back on your feet and ready to lead.', 'good'); }
  }
  lootCheck(l) { if (l.gone) return; this.near(l.x, l.z, 2.5, (e) => { if (l.gone || e.cls !== 'unit' || e.dead || e.kind === 'air' || e.side === 'n') return; this.takeLoot(l, e); }); }
  takeLoot(l, u) {
    this.remove(l); const s = u.side, r = this.res[s];
    if (l.type === 'ammo') r.ammo += 150; else if (l.type === 'fuel') r.fuel += 120; else if (l.type === 'food') r.food += 150;
    else if (l.type === 'weapons') { u.vet = Math.max(u.vet, 2); u.maxHp *= 1.25; u.hp = u.maxHp; }
    else if (l.type === 'medkit') this.near(u.x, u.z, 20, (e) => { if (e.side === s && e.cls === 'unit' && !e.dead) e.hp = e.maxHp; });
    else if (l.type === 'intel' && s === 'p') { for (const e of this.ents) if (e.side === 'e' && e.cls === 'bldg' && !e.gone) this.revealAt(e.x, e.z); }
    else if (l.type === 'mg42') u.mgBoost = true; else if (l.type === 'dozer') { const dz = this.spawnU('dozer', s, l.x + 3, l.z + 3); this.view?.fx.dust(dz.x, dz.y + 1, dz.z, 12); } else if (l.type === 'wood') r.wood += 150;
    if (s === 'p') { this.stats.loot++; this.toast(l.text, 'good'); this.hooks.sound?.('done'); }
  }
  revealAt(x, z) { const w = this.world, [cx, cz] = w.cellOf(x, z); for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const a = cx + i, b = cz + j; if (a >= 0 && b >= 0 && a < 128 && b < 128 && i * i + j * j < 100) w.seen[b * 128 + a] = 1; } }
  plane(u, dt) {
    u.cd -= dt; u.rt -= dt; const P = u.patrol || { x: u.x, z: u.z };
    if (u.rt <= 0) { u.rt = 0.5; if (!u.target || u.target.dead || u.target.gone) u.target = null; if (!u.target) { let best = null, bd = 1e18; this.near(P.x, P.z, 55, (e, dd) => { if (e.side !== this.enemyOf(u.side) || e.dead || e.gone || e.cls !== 'unit') return; if (u.side === 'p' && !this.canSee('p', e)) return; const s = dd - (e.kind === 'air' ? 3000 : 0); if (s < bd) { bd = s; best = e; } }); u.target = best; } }
    let gx = P.x + Math.cos(this.time * 0.6 + u.id) * 34, gz = P.z + Math.sin(this.time * 0.6 + u.id) * 34, alt = 30;
    const t = u.target; if (t) { gx = t.x; gz = t.z; alt = t.kind === 'air' ? t.y : 14; const d = Math.sqrt(dist2(u, t)); if (d < 14) { u.pull = 2.2; } }
    if (u.pull > 0) { u.pull -= dt; gx = u.x + Math.sin(u.rot) * 50; gz = u.z + Math.cos(u.rot) * 50; alt = 34; }
    const want = Math.atan2(gx - u.x, gz - u.z), da = wrap(want - u.rot), tr = 1.4 * dt; u.bank = Math.max(-0.9, Math.min(0.9, da * 1.5)); u.rot += Math.max(-tr, Math.min(tr, da));
    u.x += Math.sin(u.rot) * u.d.speed * dt; u.z += Math.cos(u.rot) * u.d.speed * dt; u.x = Math.max(-HALF + 5, Math.min(HALF - 5, u.x)); u.z = Math.max(-HALF + 5, Math.min(HALF - 5, u.z));
    const ground = this.world.h(u.x, u.z); u.y += (Math.max(ground + 10, alt + ground * 0.5) - u.y) * Math.min(1, dt * 1.2); u.pitch = Math.max(-0.5, Math.min(0.5, (alt - u.y) * 0.05));
    if (t && !t.dead && u.cd <= 0 && !(u.pull > 0)) { const d = Math.sqrt(dist2(u, t)); if (d < u.d.w.range && Math.abs(da) < 0.35) { u.cd = u.d.w.cd; const m = { x: u.x + Math.sin(u.rot) * 2, y: u.y - 0.4, z: u.z + Math.cos(u.rot) * 2 }; if (rnd() < 0.5) this.damage(t, u.d.w.dmg * this.mult(u), 'aircannon', u); this.view?.tracer(u, m, { x: t.x + (rnd() - 0.5) * 2, y: t.y + 0.5, z: t.z + (rnd() - 0.5) * 2 }, u.d.w); } }
  }
}

// ---------------- enemy commander ----------------
class AI {
  constructor(g) { this.g = g; this.t = 0; this.wave = 0; this.next = [420, 300, 220][g.diff] * (g.attacker === 'e' ? 0.75 : 1); this.prodT = 0; this.tierT = 0; this.defT = 0; this.buildT = 30; }
  update(dt) {
    const g = this.g, s = 'e', r = g.res.e, k = [0.7, 1, 1.35][g.diff] * (g.attacker === 'e' ? 1.35 : 1) * (1 + g.time / 900);
    r.food += 2.1 * k * dt; r.wood += 2 * k * dt; r.ammo += 1.8 * k * dt; r.fuel += 1.2 * k * dt; this.t += dt;
    const lv = (t, at) => { if (g.time > at && !g.tech.e.has(t)) { g.tech.e.add(t); g.view?.hqLevel?.(); } };
    lv('tier2', [360, 260, 200][g.diff]); lv('tier3', [780, 600, 450][g.diff]); if (g.b.year >= 1942) lv('tier4', [1300, 1000, 760][g.diff]);
    if (g.time > 500 && g.diff > 1) { g.tech.e.add('apRounds'); g.tech.e.add('rifles'); }
    // production
    this.prodT -= dt; if (this.prodT <= 0) { this.prodT = 3;
      const army = g.ents.filter(e => e.side === s && e.cls === 'unit' && !e.dead && !e.gone), cap = [14, 22, 32][g.diff] + (g.attacker === 'e' ? 6 : 0);
      if (army.length < Math.min(cap, [6, 8, 10][g.diff] + g.time / [45, 32, 24][g.diff])) for (const b of g.ents) { if (b.side !== s || b.cls !== 'bldg' || b.gone || b.built < 1 || !b.d.trains || b.queue.length >= 2) continue;
        let opts = b.d.trains.filter(t => !g.why(s, 'unit', t) || g.why(s, 'unit', t) === 'Not enough room. Build a supply house.');
        if (b.type === 'hq') opts = army.filter(e => e.type === 'worker').length < 4 ? ['worker'] : [];
        if (g.world.theme.jungle) opts = opts.filter(t => t !== 'heavy');
        if (!opts.length) continue; const wts = { rifle: 5, mg: 2, at: 2, jeep: 1, ht: 2, tank: 4, heavy: 2, arty: 1.2, fighter: 1, worker: 1 };
        let tot = 0; for (const o of opts) tot += wts[o] || 1; let x = rnd() * tot, pick = opts[0]; for (const o of opts) { x -= wts[o] || 1; if (x <= 0) { pick = o; break; } }
        const d = UNITS[pick]; if (g.canAfford(s, d.cost)) { g.pay(s, d.cost); b.queue.push({ type: pick, t: 0, T: d.time * 0.9 }); } } }
    // give idle workers a job
    for (const w of g.ents) if (w.side === s && w.type === 'worker' && !w.dead && !w.gone && !w.order) { const farm = g.ents.find(e => e.side === s && e.cls === 'bldg' && e.d.farm && !e.gone); if (farm) g.gather(w, farm); }
    // defend the base
    this.defT -= dt; if (this.defT <= 0) { this.defT = 2; const base = g.world.eBase; let threat = null;
      g.near(base.x, base.z, 60, (e) => { if (e.side === 'p' && !e.dead && e.cls === 'unit' && e.kind !== 'air') threat = threat || e; });
      if (threat) { const idle = g.ents.filter(e => e.side === s && e.cls === 'unit' && !e.dead && !e.gone && e.type !== 'worker' && (!e.order || e.order.t === 'move') && dist2(e, base) < 80 * 80); g.order(idle, 'amove', { x: threat.x, z: threat.z }); } }
    // attack waves
    if (g.time > this.next) { this.wave++; this.next = g.time + Math.max(90, [200, 160, 125][g.diff] - this.wave * 5);
      const army = g.ents.filter(e => e.side === s && e.cls === 'unit' && !e.dead && !e.gone && e.type !== 'worker'), keep = g.attacker === 'e' ? 2 : 4, size = Math.min(army.length - keep, 2 + this.wave * 2 + g.diff * 2);
      const tgts = g.ents.filter(e => e.side === 'p' && e.cls === 'bldg' && !e.gone).sort((a, b) => dist2(a, g.world.eBase) - dist2(b, g.world.eBase));
      if (size > 2 && tgts[0]) { g.formation.e = ['wedge', 'line', 'col', 'flankL', 'flankR'][this.wave % 5]; const grp = army.filter(u => this.wave > 1 || u.kind !== 'armor').sort((a, b) => dist2(a, tgts[0]) - dist2(b, tgts[0])).slice(0, size); g.order(grp, 'amove', { x: tgts[0].x, z: tgts[0].z }); if (this.wave === 1) g.toast('Scouts report enemy troops moving toward your lines', 'bad'); else g.toast('Enemy attack incoming', 'bad'); g.hooks.sound?.('alarm'); g.hooks.ping?.(grp[0].x, grp[0].z); }
      if (g.attacker === 'e' && g.world.seaSouth === -1) { // landing reinforcements from the sea edge
        for (let i = 0; i < 2 + this.wave + g.diff; i++) { const x = (rnd() - 0.5) * 120, z = -96 + rnd() * 6; const u = g.spawnU(rnd() < 0.7 ? 'rifle' : 'mg', 'e', x, z); g.order([u], 'amove', { x: x * 0.5, z: 40 }); } } }
  }
}

// ---------------- the 3D view ----------------
const SOLDIER_MAX = 420;
export class View {
  constructor(g, scene, quality, renderer) { this.g = g; this.scene = scene; this.q = quality; this.setup(renderer); }
  setup() {
    const { g, scene, q: quality } = this, th = g.world.theme;
    scene.background = new THREE.Color(th.sky[1]); scene.fog = new THREE.Fog(th.fog, 170, 460);
    const hemi = new THREE.HemisphereLight(th.sky[0], th.ground[0], th.snow ? 1.1 : 0.85); scene.add(hemi);
    const sun = new THREE.DirectionalLight(th.desert ? 0xfff0d0 : th.snow ? 0xe8eef8 : 0xfff4e0, th.snow ? 1.7 : 2.4); sun.position.set(80, 140, 60); sun.castShadow = true;
    const S = sun.shadow; S.mapSize.set(quality < 1 ? 1024 : 2048, quality < 1 ? 1024 : 2048); S.camera.left = -110; S.camera.right = 110; S.camera.top = 110; S.camera.bottom = -110; S.camera.near = 10; S.camera.far = 400; S.bias = -0.0004; S.normalBias = 0.6; this.sun = sun; scene.add(sun, sun.target);
    this.sky(th); this.ground = g.world.build(scene, quality); g.world.makeFogTex();
    this.fx = new FX(scene, g.world, quality); this.atlas = M.emblemAtlas();
    this.vmat = surf({ vertexColors: true, roughness: 0.72, metalness: 0.28 });
    this.bmat = patchFog(surf({ vertexColors: true, roughness: 0.88, metalness: 0.05 }));
    this.dmat = surf({ map: this.atlas, transparent: true, alphaTest: 0.4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 });
    this.cache = {}; this.rings = []; this.markers = []; this.floats = []; this.wrecks = [];
    this.soldiers(); this.time = 0; this.strikes = []; this.markerMats();
  }
  markerMats() { this.ringGeo = M.ringGeo(); this.ringMat = [new THREE.MeshBasicMaterial({ color: 0x7cff6a, transparent: true, opacity: 0.85, depthWrite: false }), new THREE.MeshBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.85, depthWrite: false })];
  }
  sky(th) { const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 8), new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false })); sunDisc.position.set(320, 420, 240); this.scene.add(sunDisc); this.sunDisc = sunDisc; const g = new THREE.SphereGeometry(900, 24, 12), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(th.sky[0]) }, b: { value: new THREE.Color(th.sky[1]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec3 vP; void main(){ float t = clamp(vP.y*1.6, 0.0, 1.0); gl_FragColor = vec4(mix(b, a, t), 1.0); }' }); this.skyMesh = new THREE.Mesh(g, m); this.scene.add(this.skyMesh); }
  initCamera(p) { this.camStart = p; }
  natCol(side) { const n = NATIONS[this.g.nat[side]], th = this.g.world.theme; let c = n.veh; if (th.desert && n.desertVeh) c = n.desertVeh; if (n.earlyVeh && this.g.b.year < 1943 && !th.desert) c = n.earlyVeh; if (th.snow && side === 'p' && rnd() < 0) c = 0xd8dcd8; return c; }
  model(type, side) {
    const key = type + side; if (this.cache[key]) return this.cache[key]; const n = NATIONS[this.g.nat[side]], col = this.natCol(side); let m;
    if (type === 'tank') m = M.tankModel(n.tank, col, n.emblem); else if (type === 'heavy') m = M.tankModel(n.heavy, col, n.emblem);
    else if (type === 'jeep') m = M.lightModel(n.jeep, col, n.emblem); else if (type === 'ht') m = M.lightModel(n.ht, col, n.emblem); else if (type === 'arty') m = M.lightModel('arty', col, n.emblem);
    else if (type === 'fighter') m = M.planeModel(n.plane.spec, n.plane.col, n.plane.emblem); else if (type === 'dozer') m = M.lightModel('dozer', col, n.emblem);
    return (this.cache[key] = m);
  }
  make(e) {
    const g = this.g; let obj;
    if (e.cls === 'unit' && e.kind === 'inf') { e.si = this.allocSoldier(e); return; }
    if (e.cls === 'unit') { const m = this.model(e.type, e.side); obj = new THREE.Group(); const hull = new THREE.Mesh(m.hull, this.vmat); hull.castShadow = true; obj.add(hull); if (m.hullDecal) obj.add(new THREE.Mesh(m.hullDecal, this.dmat));
      if (m.turret) { const t = new THREE.Group(); t.position.set(...m.turretPos); const tm = new THREE.Mesh(m.turret, this.vmat); tm.castShadow = true; t.add(tm); if (m.turretDecal) t.add(new THREE.Mesh(m.turretDecal, this.dmat)); obj.add(t); e.tobj = t; }
      if (m.prop) { const p = new THREE.Mesh(m.prop, this.vmat); p.position.z = m.propZ; obj.add(p); e.prop = p; }
      e.view = { gunZ: m.gunZ, gunY: m.gunY, turret: !!m.turret }; }
    else if (e.cls === 'bldg') { const k = 'b' + e.type + e.side; const m = this.cache[k] || (this.cache[k] = M.buildingModel(e.type, e.side === 'p' ? this.g.side : (this.g.side === 'allies' ? 'axis' : 'allies'), g.world.theme)); obj = new THREE.Group(); const mesh = new THREE.Mesh(m.geo, this.bmat); mesh.castShadow = true; mesh.receiveShadow = true; obj.add(mesh); e.mesh = mesh;
      if (e.type === 'flak') { const gun = new THREE.Mesh(this.cache.flakgun || (this.cache.flakgun = M.flakGunGeo()), this.vmat); gun.position.y = 1.8; gun.rotation.x = -0.7; const piv = new THREE.Group(); piv.add(gun); piv.position.y = 0; obj.add(piv); e.tobj = piv; }
      if (m.flag) { const f = this.flag(e.side); f.position.set(m.flag.x, m.flag.y, m.flag.z); obj.add(f); e.flag = f; }
      if (e.built < 1) mesh.scale.y = 0.12; if (e.type === 'hq' || e.type === 'workshop') this.fx?.emit({ kind: 'smoke', x: e.x + (e.side === 'p' ? -2.6 : 2.6), y: e.y + 6.5, z: e.z + (e.side === 'p' ? 1 : -1), rate: 0.5, spread: 0.3 }); }
    else if (e.cls === 'res' && e.type === 'wood') { return; }
    else if (e.cls === 'res') { const der = e.type === 'fuel' && e.id % 2 === 0, key = der ? 'rderrick' : 'r' + e.type; obj = new THREE.Mesh(this.cache[key] || (this.cache[key] = der ? M.derrickModel() : M.dropModel(e.type)), this.bmat); obj.castShadow = true; e.flare = this.fx?.emit({ kind: 'flare', x: e.x + 1, y: e.y + 0.6, z: e.z, rate: 0.35, col: e.type === 'ammo' ? 0xd04040 : 0xd0b040 }); }
    else if (e.cls === 'loot') { obj = new THREE.Group(); const c = new THREE.Mesh(this.cache.loot || (this.cache.loot = M.lootModel()), this.vmat); c.castShadow = true; obj.add(c); const glow = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.7, depthWrite: false })); glow.position.y = 0.08; obj.add(glow); e.glow = glow; }
    if (obj) { obj.position.set(e.x, e.y, e.z); obj.rotation.y = e.rot; this.scene.add(obj); e.obj = obj; }
  }
  flag(side) { const n = NATIONS[this.g.nat[side]], geo = new THREE.PlaneGeometry(2.4, 1.5, 8, 4); geo.translate(1.2, 0, 0); let mat;
    if (typeof document !== 'undefined') { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 60; const x = cv.getContext('2d'); const c = n.flag; const horiz = ['germany', 'hungary', 'ussr', 'poland', 'japan', 'china'].includes(this.g.nat[side]);
      if (this.g.nat[side] === 'japan') { x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 60); x.fillStyle = '#bc002d'; x.beginPath(); x.arc(48, 30, 17, 0, 7); x.fill(); }
      else if (this.g.nat[side] === 'ussr') { x.fillStyle = '#cc0000'; x.fillRect(0, 0, 96, 60); x.fillStyle = '#ffd700'; x.font = '18px serif'; x.fillText('★', 8, 22); }
      else if (this.g.nat[side] === 'us') { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#fff' : '#b22234'; x.fillRect(0, i * 60 / 7, 96, 60 / 7 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, 40, 32); }
      else if (this.g.nat[side] === 'uk') { x.fillStyle = '#012169'; x.fillRect(0, 0, 96, 60); x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(96, 60); x.moveTo(96, 0); x.lineTo(0, 60); x.stroke(); x.strokeStyle = '#c8102e'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#fff'; x.fillRect(38, 0, 20, 60); x.fillRect(0, 21, 96, 18); x.fillStyle = '#c8102e'; x.fillRect(42, 0, 12, 60); x.fillRect(0, 25, 96, 10); }
      else if (this.g.nat[side] === 'china') { x.fillStyle = '#fe0000'; x.fillRect(0, 0, 96, 60); x.fillStyle = '#000095'; x.fillRect(0, 0, 48, 30); x.fillStyle = '#fff'; x.beginPath(); x.arc(24, 15, 8, 0, 7); x.fill(); }
      else if (this.g.nat[side] === 'germany') { x.fillStyle = '#5a5e52'; x.fillRect(0, 0, 96, 60); x.fillStyle = '#111'; x.fillRect(40, 10, 16, 40); x.fillRect(28, 22, 40, 16); x.fillStyle = '#eee'; x.fillRect(44, 14, 8, 32); x.fillRect(32, 26, 32, 8); } // war ensign style iron cross on field grey
      else for (let i = 0; i < 3; i++) { x.fillStyle = c[i]; if (horiz) x.fillRect(0, i * 20, 96, 20); else x.fillRect(i * 32, 0, 32, 60); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; mat = surf({ map: t, side: THREE.DoubleSide, roughness: 0.9 }); }
    else mat = surf(); const m = new THREE.Mesh(geo, mat); m.userData.base = geo.attributes.position.array.slice(); return m; }
  drop(e) { if (e.obj) { this.scene.remove(e.obj); } if (e.si != null) this.freeSoldier(e.si); if (e.flare) e.flare.dur = 0.01; if (e.ring) { e.ring.visible = false; } }
  finish(b) { if (b.mesh) b.mesh.scale.y = 1; this.fx.dust(b.x, b.y + 1, b.z, 8); }
  collapse(b) { this.fx.explode(b.x, b.y + 2, b.z, 1.8); this.fx.emit({ kind: 'fire', x: b.x, y: b.y + 1, z: b.z, spread: b.r, rate: 0.08, dur: 18 }); this.g.hooks.sound?.('boom', b);
    const ruin = new THREE.Mesh(this.cache.rubble || (this.cache.rubble = M.rubbleGeo()), this.bmat); ruin.position.set(b.x, b.y, b.z); ruin.scale.setScalar(b.r / 2.5); this.scene.add(ruin); }
  die(u) { if (u.kind === 'inf') { u.fall = 0; this.g.hooks.sound?.('rifle', u); return; }
    if (u.kind === 'air') { u.crash = true; }
    this.fx.explode(u.x, u.y + 1, u.z, u.kind === 'armor' ? 1.3 : 0.9); this.g.hooks.sound?.('boom', u);
    if (u.obj && u.kind !== 'air') { u.obj.traverse(o => { if (o.isMesh && o.material === this.vmat) { o.material = this.wreckMat || (this.wreckMat = surf({ vertexColors: true, color: 0x3a3632, roughness: 0.95 })); } }); if (u.tobj) { u.tobj.rotation.z = (rnd() - 0.5) * 0.5; u.tobj.position.y += 0.15; } }
    u.burn = this.fx.emit({ kind: 'fire', x: u.x, y: u.y + 1.5, z: u.z, spread: 1.2, rate: 0.1, dur: 22 }); }
  revive(u) { u.fall = null; }
  // ----- instanced soldiers -----
  soldiers() {
    const parts = M.soldierParts(), mk = (geo, color) => { const m = new THREE.InstancedMesh(geo, surf({ color: color ?? 0xffffff, vertexColors: !color && !!geo.attributes.color, roughness: 0.88 }), SOLDIER_MAX); m.count = 0; m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return m; };
    this.sp = { torso: mk(parts.torso), legL: mk(parts.leg), legR: mk(parts.leg), shinL: mk(parts.shin), shinR: mk(parts.shin), armL: mk(parts.arm), armR: mk(parts.arm), head: mk(parts.head), handL: mk(parts.hand, 0xffffff), handR: mk(parts.hand, 0xffffff), band: mk(parts.band, 0xffffff) };
    this.helmets = {}; for (const st of new Set([NATIONS[this.g.nat.p].helmet, NATIONS[this.g.nat.e].helmet, 'cap', 'fieldcap', 'hood', 'mask'])) { this.helmets[st] = mk(M.helmetGeo(st)); this.helmets[st].material.side = THREE.DoubleSide; }
    this.weps = {}; for (const w of ['rifle', 'mg', 'at', 'shovel', 'smg', 'axe', 'sniper', 'flamer']) this.weps[w] = mk(M.weaponGeo(w));
    this.backs = {}; for (const b of ['pack', 'ammo', 'tanks', 'radio', 'log', 'can', 'crate', 'sack', 'map', 'tools', 'ghillie', 'mgpack', 'officer']) this.backs[b] = mk(M.backGeo(b));
    this.slots = []; this.freeSlots = []; for (let i = SOLDIER_MAX - 1; i >= 0; i--) this.freeSlots.push(i);
    this.uniforms();
  }
  uniforms() {
    this.uniCol = {}; for (const s of ['p', 'e']) { const n = NATIONS[this.g.nat[s]]; let c = n.uni; if (this.g.world.theme.desert && ['uk', 'germany', 'italy'].includes(this.g.nat[s])) c = 0xb09a6a; if (this.g.world.theme.snow && this.g.nat[s] === 'ussr') c = 0xc8ccc8; if (this.g.world.theme.jungle && this.g.nat[s] === 'us') c = 0x5a6440; this.uniCol[s] = new THREE.Color(c); }
    this.skins = [0xe8c4a0, 0xd8a880, 0xc8946c, 0xb07a52, 0x8a5a3a, 0xe0b890].map(c => new THREE.Color(c));
    if (['japan', 'china'].includes(this.g.nat.p) || ['japan', 'china'].includes(this.g.nat.e)) this.skinsAsia = [0xe6c49a, 0xd8b088, 0xcca078].map(c => new THREE.Color(c));
  }
  // Each role has its own silhouette, gear and arm band, so a glance tells them apart.
  // Engineers wear burnt orange on both sides.
  look(u) { const nat = NATIONS[this.g.nat[u.side]], asia = ['japan', 'china'].includes(this.g.nat[u.side]); const pal = asia && this.skinsAsia ? this.skinsAsia : this.skins;
    const r = (u.id * 9301 + 49297) % 233280 / 233280, base = this.uniCol[u.side];
    const tint = { mg: 0x34342a, at: 0x6a6448, sniper: 0x3e5a26, flamer: 0x24241f, officer: 0x8a7050 }[u.type];
    const uni = base.clone(); if (u.type === 'worker') uni.lerp(new THREE.Color(0xc4561a), 0.88); else if (tint) uni.lerp(new THREE.Color(tint), u.type === 'at' ? 0.3 : 0.45); uni.multiplyScalar(0.94 + r * 0.12);
    const head = { worker: 'fieldcap', officer: 'cap', sniper: 'hood', flamer: 'mask' }[u.type] || nat.helmet;
    const back = { mg: 'mgpack', flamer: 'tanks', officer: 'officer', at: 'pack', rifle: 'pack', sniper: 'ghillie', worker: 'tools' }[u.type];
    const wep = { mg: 'mg', at: 'at', worker: 'shovel', officer: 'smg', sniper: 'sniper', flamer: 'flamer' }[u.type] || 'rifle';
    const band = { mg: 0xc8301e, at: 0xe8b41e, sniper: 0x3c9a3c, flamer: 0xeeeee4, officer: 0xd8b040 }[u.type];
    const w = { mg: 1.14, officer: 1.02, sniper: 0.94, flamer: 1.08, worker: 1.04 }[u.type] || 1, h = (u.type === 'officer' ? 1.04 : 1) * (0.95 + ((u.id * 7) % 11) / 100);
    const pose = { mg: 'prone', sniper: 'prone', at: 'kneel', rifle: u.id % 3 ? 'kneel' : 'stand' }[u.type] || 'stand';
    return { skin: pal[Math.floor(r * 997) % pal.length], h, w, uni, head, back, wep, pose, band: band != null ? new THREE.Color(band) : null, helm: uni.clone().multiplyScalar(u.type === 'worker' ? 0.82 : 0.8) }; }
  allocSoldier(e) { const i = this.freeSlots.pop(); if (i == null) return null; this.slots[i] = e; e.look = this.look(e); e.pk = 0; e.pp = 0; return i; }
  freeSoldier(i) { this.slots[i] = null; this.freeSlots.push(i); }
  updateSoldiers(dt) {
    const m4 = new THREE.Matrix4(), root = new THREE.Matrix4(), tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
    const all = [...Object.values(this.sp), ...Object.values(this.helmets), ...Object.values(this.weps), ...Object.values(this.backs)]; let max = 0;
    const put = (mesh, px, py, pz, rx, ry, rz, base = root) => { e3.set(rx, ry, rz); q.setFromEuler(e3); tmp.compose(v.set(px, py, pz), q, one.set(1, 1, 1)); m4.multiplyMatrices(base, tmp); if (mesh) mesh.setMatrixAt(this._i, m4); return m4; };
    for (let i = 0; i < SOLDIER_MAX; i++) { const u = this.slots[i]; this._i = i;
      if (!u || u.inside || (u.side === 'e' && !u.dead && !this.g.world.visible(u.x, u.z)) || (u.side === 'e' && u.dead && !this.g.world.explored(u.x, u.z))) { if (u || i < this._max) for (const m of all) m.setMatrixAt(i, hide); if (u) max = i + 1; continue; }
      max = i + 1; const L = u.look; let fallen = 0, sink = 0; if (u.dead) { u.fall = Math.min(1, (u.fall || 0) + dt * 2.2); fallen = u.fall; if (u.deadT > 9) sink = (u.deadT - 9) * 0.25; }
      const aiming = !u.moving && u.aim && u.target && !u.dead, wk = u.type === 'worker' ? (u.digging && !u.moving ? (u.order?.node?.type === 'wood' ? 'axe' : 'shovel') : u.carry?.n ? null : 'rifle') : L.wep;
      // settle into the role's firing pose, and stand up again to move
      const wantK = aiming && L.pose === 'kneel' ? 1 : 0, wantP = (aiming || u.pp > 0.5 && !u.moving && u.target) && L.pose === 'prone' && !u.dead ? 1 : 0;
      u.pk += (wantK - u.pk) * Math.min(1, dt * 6); u.pp += (wantP - u.pp) * Math.min(1, dt * (wantP ? 3 : 7)); const pk = u.pk, pp = u.pp;
      u.kick = Math.max(0, (u.kick || 0) - dt * (u.type === 'sniper' ? 2.2 : u.type === 'at' ? 3 : 9)); const kick = u.kick;
      const walk = u.moving ? Math.sin(u.anim * 2.3) : 0, bob = u.moving ? Math.abs(Math.cos(u.anim * 2.3)) * 0.05 : Math.sin(this.time * 1.6 + i) * 0.01, dig = u.digging && !u.moving ? Math.sin(this.time * 7 + i) : 0;
      const sc = L.h; e3.set(-fallen * Math.PI / 2 + pp * Math.PI / 2 + pk * 0.12 - kick * 0.06 * (1 - pp), u.rot, 0, 'YXZ'); q.setFromEuler(e3);
      root.compose(v.set(u.x, u.y - sink + fallen * 0.15 - pk * 0.36 + pp * 0.24 + bob, u.z), q, one.set(sc * L.w, sc, sc * L.w));
      // legs: walk swing, one knee down when kneeling, straight and apart when prone
      const legs = (sd, thigh, shin, tR, kR) => { const hip = put(thigh, 0.12 * sd, 0.88, 0, tR, 0, pp * 0.12 * sd).clone(); put(shin, 0, -0.44, 0, kR, 0, 0, hip); };
      const wl = walk * 0.6 * (1 - pk) * (1 - pp); // front knee up, back knee on the ground when kneeling
      legs(1, this.sp.legL, this.sp.shinL, wl - pk * 1.45, Math.max(0, -wl) * 0.9 + pk * 1.45); legs(-1, this.sp.legR, this.sp.shinR, -wl + pk * 0.12, Math.max(0, wl) * 0.9 + pk * 1.5);
      this.sp.torso.setMatrixAt(i, root);
      const neck = new THREE.Matrix4().makeTranslation(0, 1.5, 0).multiply(new THREE.Matrix4().makeRotationX(-pp * 0.9)).multiply(new THREE.Matrix4().makeTranslation(0, -1.5, 0)); const headM = root.clone().multiply(neck); // look up when lying down
      this.sp.head.setMatrixAt(i, headM);
      // arms and the weapon, by what the soldier holds and is doing
      let aR = -walk * 0.5, aL = walk * 0.5, zR = 0, zL = 0, wp = [0.06, 1.2, 0.2], wr = [-1.1, 0.5, 0.2];
      if (wk === 'at') { aR = -1.15; aL = -1.55; zL = 0.35; wp = [0.22, 1.6, 0.02]; wr = [aiming ? 0 : -0.12, 0, 0]; }
      else if (wk === 'mg' && !aiming) { aR = -0.75 - walk * 0.1; aL = -1.05; zL = 0.3; wp = [0.12, 1.02, 0.32]; wr = [0.1, 0, 0]; }
      else if (wk === 'flamer') { aR = -0.85; aL = -1.1; zL = 0.3; wp = [0.14, 1.05, 0.36]; wr = [aiming ? 0 : 0.15, aiming ? Math.sin(this.time * 6 + i) * 0.18 : 0, 0]; }
      if (aiming && wk !== 'at' && wk !== 'flamer') { aR = -1.48; aL = -1.5; zR = -0.18; zL = 0.32; wp = [0.13, 1.44, 0.34]; wr = [0, 0, 0]; }
      if (pp > 0.01) { const k = pp; aR = aR * (1 - k) - 2.75 * k; aL = aL * (1 - k) - 2.8 * k; zR *= 1 - k; zL = zL * (1 - k) + 0.25 * k; wp = [wp[0] * (1 - k) + 0.1 * k, wp[1] * (1 - k) + 1.98 * k, wp[2] * (1 - k) + 0.16 * k]; wr = [wr[0] * (1 - k) - Math.PI / 2 * k, wr[1] * (1 - k), wr[2] * (1 - k)]; }
      if (dig) { aR = aL = -0.9 + dig * 0.5; wp = [0.1, 1.0, 0.45]; wr = [-0.8 + dig * 0.4, 0, 0]; }
      if (u.carry?.n && !u.digging) { aR = aL = -0.35 - walk * 0.1; }
      aR += kick * 0.22; aL += kick * 0.16;
      const armR = put(this.sp.armR, 0.33, 1.47, 0, aR, 0, zR).clone(), armL = put(this.sp.armL, -0.33, 1.47, 0, aL, 0, zL).clone();
      this.sp.handR.setMatrixAt(i, armR); this.sp.handL.setMatrixAt(i, armL); this.sp.band.setMatrixAt(i, L.band ? armL : hide);
      for (const k in this.helmets) this.helmets[k].setMatrixAt(i, k === L.head ? headM : hide);
      const recoil = kick * (wk === 'sniper' ? 0.16 : wk === 'at' ? 0.2 : 0.09) * (pp > 0.5 ? (wk === 'sniper' ? 0.5 : 0.6) : 1);
      const wm = wk ? put(null, wp[0], wp[1] + (pp > 0.5 ? recoil : 0), wp[2] - (pp > 0.5 ? 0 : recoil), wr[0], wr[1], wr[2]) : hide; for (const k in this.weps) this.weps[k].setMatrixAt(i, k === wk ? wm : hide);
      const bk = u.carry?.n ? { wood: 'log', fuel: 'can', ammo: 'crate', food: 'sack' }[u.carry.k] : L.back; for (const k in this.backs) this.backs[k].setMatrixAt(i, k === bk ? root : hide);
      const c = u.dead ? L.uni.clone().multiplyScalar(0.7) : L.uni;
      for (const m of [this.sp.torso, this.sp.legL, this.sp.legR, this.sp.shinL, this.sp.shinR, this.sp.armL, this.sp.armR]) m.setColorAt(i, c);
      this.sp.head.setColorAt(i, L.skin); this.sp.handL.setColorAt(i, L.skin); this.sp.handR.setColorAt(i, L.skin); if (L.band) this.sp.band.setColorAt(i, L.band); this.helmets[L.head].setColorAt(i, L.helm);
    }
    this._max = max; for (const m of all) { m.count = max; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  flame(u, m, t) { if (!this.g.world.visible(m.x, m.z)) return; const dx = t.x - m.x, dz = t.z - m.z; for (let i = 0; i < 4; i++) { const k = 0.7 + rnd() * 0.5; this.fx.p(this.fx.fire, m.x, m.y - 0.2, m.z, { vx: dx * k * 1.8, vy: 1 + rnd() * 1.5, vz: dz * k * 1.8, drag: 1.6, life: 0.45, s0: 0.6, s1: 2.6, c0: [1, 0.85, 0.4], c1: [0.8, 0.2, 0.02] }); } if (rnd() < 0.2) this.fx.p(this.fx.smoke, t.x, t.y + 1, t.z, { vy: 2, life: 2, s0: 1, s1: 4, c0: [0.15, 0.13, 0.1], a: 0.5 }); this.g.hooks.sound?.('flame', u); }
  hqLevel() { for (const s of ['p', 'e']) { const lv = this.g.tier(s); for (const b of this.g.ents) { if (b.type !== 'hq' || b.side !== s || b.gone || !b.obj) continue; if (b.hqLv === lv) continue; b.hqLv = lv; if (b.extras) b.obj.remove(b.extras); const geo = M.hqExtras(lv, s); if (geo) { b.extras = new THREE.Mesh(geo, this.bmat); b.extras.castShadow = true; b.extras.receiveShadow = true; b.obj.add(b.extras); } if (s === 'p' && lv > 1) this.fx.dust(b.x, b.y + 2, b.z, 14); } } }
  // ----- effects hooks -----
  shot(u, m, w) { const d = this.camDist(m); if (w.proj === 'shell') { this.fx.flash(m.x, m.y, m.z, 1.4); this.fx.dust(m.x, m.y - 1, m.z, 4); this.g.hooks.sound?.('cannon', u); }
    else if (w.proj === 'rocket') { this.fx.flash(m.x, m.y, m.z, 0.8); this.g.hooks.sound?.('rocket', u); } else if (w.proj === 'arc') { this.fx.flash(m.x, m.y, m.z, 2); this.fx.dust(m.x, m.y - 1, m.z, 8); this.g.hooks.sound?.('cannon', u); } }
  tracer(u, a, b, w) { const small = w.wclass === 'small'; if (!this.g.world.visible(a.x, a.z) && !this.g.world.visible(b.x, b.z)) return;
    if (small && rnd() < (w.cd < 0.5 ? 0.6 : 0.25)) this.fx.tracer(a.x, a.y, a.z, b.x, b.y, b.z, 0xffd070, 0.12); else if (!small) this.fx.tracer(a.x, a.y, a.z, b.x, b.y, b.z, w.wclass === 'flak' ? 0xffa040 : 0xfff0b0, 0.1);
    if (rnd() < 0.5) this.fx.flash(a.x, a.y, a.z, small ? 0.35 : 0.6); if (rnd() < 0.3) this.fx.hit(b.x, Math.max(b.y, this.g.world.h(b.x, b.z) + 0.2), b.z, 'ground');
    this.g.hooks.sound?.(w.cd < 0.5 ? 'mg' : w.wclass === 'flak' ? 'flak' : u.type === 'sniper' ? 'sniper' : 'rifle', u); }
  flakBurst(t) { if (t.kind === 'air') { const x = t.x + (rnd() - 0.5) * 8, y = t.y + (rnd() - 0.5) * 5, z = t.z + (rnd() - 0.5) * 8; this.fx.p(this.fx.smoke, x, y, z, { life: 2.5, s0: 2, s1: 5, c0: [0.12, 0.11, 0.1], a: 0.8, drag: 1 }); this.fx.flash(x, y, z, 0.6); } }
  impact(p) { const big = p.kind === 'arc' ? 1.3 : p.kind === 'bomb' ? 1.8 : p.kind === 'rocket' ? 0.6 : 0.8; const y = this.g.world.h(p.x, p.z); if (this.g.world.visible(p.x, p.z) || p.kind === 'bomb') { this.fx.explode(p.x, Math.max(y, p.y - 1), p.z, big); if (p.target?.kind === 'armor') this.fx.hit(p.x, p.y, p.z, 'metal'); } this.g.hooks.sound?.('boom', p); }
  marker(x, z, kind) { const m = new THREE.Mesh(this.ringGeo, kind === 'attack' ? this.ringMat[1] : this.ringMat[0]); m.position.set(x, this.g.world.h(x, z) + 0.15, z); m.scale.setScalar(2.5); this.scene.add(m); this.markers.push({ m, t: 0 }); }
  floatText(e, t) { this.floats.push({ x: e.x, y: e.y + 5, z: e.z, t: 0, text: t }); }
  bombers(x, z, side) { const sgn = side === 'p' ? 1 : -1, m = this.model('fighter', side); for (let i = 0; i < 3; i++) { const o = new THREE.Group(); o.add(new THREE.Mesh(m.hull, this.vmat)); if (m.hullDecal) o.add(new THREE.Mesh(m.hullDecal, this.dmat)); o.scale.setScalar(1.6); o.rotation.y = sgn > 0 ? Math.PI : 0; this.scene.add(o); this.strikes.push({ o, x: x + (i - 1) * 8, z0: sgn * 140 + i * 6, tz: z, z: sgn * 140 + i * 6, dir: -sgn, dropped: 0, side }); } }
  camDist(p) { return this.camTarget ? Math.hypot(p.x - this.camTarget.x, p.z - this.camTarget.z) : 0; }
  update(dt) {
    this.time += dt; const g = this.g, w = g.world;
    for (const e of g.ents) { if (e.gone || !e.obj) continue;
      const vis = e.side === 'p' || e.side === 'n' ? (e.cls === 'loot' || e.cls === 'res' ? w.explored(e.x, e.z) : true) : e.cls === 'bldg' ? w.explored(e.x, e.z) : w.visible(e.x, e.z) || e.dead && w.explored(e.x, e.z);
      e.obj.visible = vis; if (e.flare) e.flare.paused = !vis; if (!vis) continue;
      if (e.cls === 'unit') { if (e.kind === 'air') { if (e.dead) { e.crashY = (e.crashY ?? e.y); e.crashY -= dt * 18; e.obj.position.set(e.x += Math.sin(e.rot) * 20 * dt, Math.max(w.h(e.x, e.z), e.crashY), e.z += Math.cos(e.rot) * 20 * dt); e.obj.rotation.z += dt * 3; } else { e.obj.position.set(e.x, e.y, e.z); e.obj.rotation.set(-(e.pitch || 0), e.rot, -(e.bank || 0), 'YXZ'); } if (e.prop) e.prop.rotation.z += dt * 50; continue; }
        const n = w.normalAt(e.x, e.z); e.obj.position.set(e.x, e.y + (e.dead ? -Math.max(0, e.deadT - 25) * 0.15 : 0), e.z); e.obj.rotation.set(0, e.rot, 0); e.obj.rotation.x = -n.z * 0.6; e.obj.rotation.z = n.x * 0.6;
        if (e.tobj) e.tobj.rotation.y = e.tur || 0; if (e.moving && rnd() < 0.15 && !w.theme.jungle) this.fx.dust(e.x - Math.sin(e.rot) * 2, e.y + 0.3, e.z - Math.cos(e.rot) * 2, 1, w.theme.snow ? 0xe8ecf0 : w.theme.desert ? 0xc8b080 : 0x8a7a5a); }
      else if (e.cls === 'bldg') { if (e.type === 'hq' && e.hqLv !== this.g.tier(e.side) && e.built >= 1) this.hqLevel(); if (e.built < 1 && e.mesh) e.mesh.scale.y = 0.12 + 0.88 * e.built; if (e.tobj) e.tobj.rotation.y = (e.tur || 0); if (e.flag) { const p = e.flag.geometry.attributes.position, b = e.flag.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 2.2 - this.time * 5) * 0.18 * x / 2.4); } p.needsUpdate = true; } }
      else if (e.cls === 'loot') { e.obj.position.y = e.y + 0.1 + Math.sin(this.time * 2 + e.id) * 0.1; e.obj.rotation.y += dt * 0.6; e.glow.material.opacity = 0.4 + Math.sin(this.time * 4) * 0.3; }
      else if (e.cls === 'res') { if (e.flare) e.flare.paused = false; const k = Math.max(0.35, Math.min(1, e.amount / 1600 + 0.2)); e.obj.scale.set(1, k, 1); }
    }
    this.rest(dt);
    if (w.waterMesh?.material.normalMap) { w.waterMesh.material.normalMap.offset.x += dt * 0.01; w.waterMesh.material.normalMap.offset.y += dt * 0.006; }
    this.updateSoldiers(dt); this.fx.update(dt); this.rings_();
  }
  // Bombers, order markers and floating numbers, the same in both looks.
  rest(dt) { const g = this.g, w = g.world;
    for (const s of this.strikes) { s.z += s.dir * 60 * dt; s.o.position.set(s.x, w.h(s.x, s.z) + 40, s.z); if (!s.dropped && Math.abs(s.z - s.tz) < 16) { s.dropped = 1; for (let i = 0; i < 4; i++) g.proj.push({ x: s.x, y: 38, z: s.z, sx: s.x, sy: 38, sz: s.z, tx: s.x + (rnd() - 0.5) * 10, ty: w.h(s.x, s.tz), tz: s.tz + (i - 1.5) * 7, t: 0, T: 1.4 + i * 0.12, kind: 'bomb', dmg: 160, w: { wclass: 'bomb', splash: 9 }, src: { side: s.side, x: s.x, z: s.z }, target: null }); } }
    this.strikes = this.strikes.filter(s => { const keep = Math.abs(s.z) < 170; if (!keep) this.scene.remove(s.o); return keep; });
    for (const m of this.markers) { m.t += dt; m.m.scale.setScalar(2.5 * (1 - m.t * 1.2) + 0.3); m.m.material.opacity = 0.85; if (m.t > 0.7) this.scene.remove(m.m); } this.markers = this.markers.filter(m => m.t <= 0.7);
    for (const f of this.floats) { f.t += dt; f.y += dt * 2; } this.floats = this.floats.filter(f => f.t < 1.6);
  }
  rings_() { const sel = this.g.sel; let i = 0; for (const e of sel) { if (e.dead || e.gone) continue; let r = this.rings[i]; if (!r) { r = new THREE.Mesh(this.ringGeo, this.ringMat[0]); this.scene.add(r); this.rings.push(r); } r.visible = true; r.material = this.ringMat[e.side === 'p' ? 0 : 1]; r.position.set(e.x, (e.kind === 'air' ? this.g.world.h(e.x, e.z) : e.y) + 0.12, e.z); r.scale.setScalar(e.cls === 'bldg' ? e.r * 1.15 : e.r + 0.4); i++; } for (; i < this.rings.length; i++) this.rings[i].visible = false; }
  follow(t, d) { this.camTarget = t; this.sun.position.set(t.x + 80, 140, t.z + 60); this.sun.target.position.set(t.x, 0, t.z); this.skyMesh.position.set(t.x, 0, t.z); this.sunDisc?.position.set(t.x + 320, 420, t.z + 240); const half = Math.min(140, Math.max(60, d * 0.9)); const S = this.sun.shadow.camera; if (S.right !== half) { S.left = -half; S.right = half; S.top = half; S.bottom = -half; S.updateProjectionMatrix(); } }
}
