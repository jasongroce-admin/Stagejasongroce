// Tanks, guns, planes and soldiers of the realistic look. Each kind is built once and drawn as copies.
import * as THREE from 'three';
import { NATIONS, UNITS } from '../data.js';
import { View } from '../game.js';
import { RealView } from './view.js';
import { paint } from '../../tbg/vehicles.js';
import { vehicle } from '../../tbg/more.js';
import { ARMY } from '../../tbg/people.js';
import { Pool, rigid } from '../../tbg/batch.js';
import { plane } from '../../tbg/planes.js';
import { man } from './men.js';

const PI = Math.PI, rnd = Math.random, KIT = { us: 'us', uk: 'uk', ussr: 'su', germany: 'de', japan: 'jp', france: 'fr', poland: 'pl', china: 'cn', italy: 'it', hungary: 'hu' };
const HULL = { panzer4: 'pz4h', m13: 'm14', scoutcar: 'dingo', armoredcar: 'sdkfz222', halftrack: 'm3', t34: 't34-85' }, MARK = { star: 'star', redstar: 'red', starbar: 'star' };
// second colour of the paint, and how much of it there is
const CAMO = { germany: [0x4e5535, 0.52], italy: [0x5d6238, 0.45], japan: [0x584a30, 0.5], france: [0x6a5236, 0.48], poland: [0x66583a, 0.45], hungary: [0x6a5a3a, 0.45], us: [0x3e4428, 0.4], uk: [0x3c4030, 0.45], ussr: [0x39472a, 0.4], china: [0x4c5030, 0.4] };
const PLANE = { mustang: 'p51us', yak: 'yakru', i16: 'i16cn' };
const BIG = 0.9, TALL = 1.32, BAND = { mg: 0xc8301e, at: 0xe8b41e, sniper: 0x3c9a3c, flamer: 0xe8e8de, officer: 0xd8b040 }, LOAD = { wood: 'log', fuel: 'can', ammo: 'crate', food: 'sack' };
const WAIT = 0.18, m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
const place = (x, y, z, yaw, s, n, tilt = 1) => { q1.setFromAxisAngle(up, yaw - PI / 2); if (n) { q2.setFromUnitVectors(up, nv.set(n.x * tilt, 1, n.z * tilt).normalize()); q1.premultiply(q2); } return m4.compose(pv.set(x, y, z), q1, sv.setScalar(s)); };

Object.assign(RealView.prototype, {
  setupArmy() { this.pools = new Map(); this.models = {}; View.prototype.uniforms.call(this); this.queue = []; for (const s of ['p', 'e']) for (const t of ['rifle', 'worker', 'mg', 'at', 'tank', 'jeep']) this.queue.push([s, t]); this.warm = 0; },
  freeArmy() { for (const p of this.pools.values()) p.free(); this.pools.clear(); },
  spec(type, side) { const nat = this.g.nat[side], n = NATIONS[nat]; if (type === 'tank' || type === 'heavy' || type === 'jeep' || type === 'ht') { const k = type === 'tank' ? n.tank : type === 'heavy' ? n.heavy : n[type]; if (k === 'halftrack' && nat !== 'us') return 'sdkfz251'; if (k === 't34' && this.g.b.year < 1944) return 't34'; if (k === 'jeep' && nat === 'hungary') return 'kubel'; return HULL[k] || k; } return { arty: 'how105', dozer: 'dozer', atgun: ['germany', 'hungary'].includes(nat) ? 'pak40' : nat === 'japan' ? 'type1' : 'pak38', howitzer: 'how105', flak: 'flak' }[type]; },
  paint(side, extra) { const nat = this.g.nat[side], c = CAMO[nat], a = new THREE.Color(this.natCol(side)); a.lerp(new THREE.Color(nat === 'germany' && this.g.b.year >= 1943 ? 0x9a8656 : a), nat === 'germany' ? 0.55 : 0); let b = new THREE.Color(c[0]); if (this.g.world.theme.desert) b = a.clone().multiplyScalar(0.8); if (this.g.world.theme.snow) b = b.lerp(new THREE.Color(0xc4c8ca), 0.55); if (extra) a.set(extra); return paint(a.getHex(), b.getHex(), c[1], new THREE.Color(this.L.land.d1).lerp(new THREE.Color(this.L.land.d2), 0.45).getHex()); },
  // A vehicle or gun, ready to draw as copies.
  hull(type, side) { const id = type + side; if (this.models[id]) return this.models[id]; const nat = this.g.nat[side], n = NATIONS[nat], k = this.spec(type, side); ARMY.n = KIT[nat]; const v = vehicle(this.paint(side, type === 'dozer' ? 0xa8842c : 0), k, MARK[n.emblem] || n.emblem); ARMY.n = null; const m = rigid(v), s = v.scale || 1; m.scale = s * BIG; m.gunZ = v.turret ? ((v.muzzle ?? 1) + 0.75) * 0.9 * BIG * s : 2; m.gunY = (v.mh || 1.5) * s * BIG; m.wide = (v.zs ? Math.abs(v.zs[0]) : 0.8) * s * BIG; m.fixed = v.fixed; m.lift = v.lift || 0; m.far = v.hl || 2; m.tracked = !!v.trk; return (this.models[id] = m); },
  dress(side) { const nat = this.g.nat[side], th = this.g.world.theme, n = NATIONS[nat], o = { coat: new THREE.Color(n.uni).multiplyScalar(1.12), legs: new THREE.Color(n.uni).multiplyScalar(0.9) }; if (th.desert && ['uk', 'germany', 'italy'].includes(nat)) { o.coat = new THREE.Color(0xa08c62); o.legs = new THREE.Color(0x948058); o.sand = 1; } if (th.snow && ['ussr', 'germany'].includes(nat)) { o.coat = new THREE.Color(nat === 'ussr' ? 0xb9bdbd : 0xa9adb0); o.legs = new THREE.Color(nat === 'ussr' ? 0xa4a69e : 0x8c9092); o.white = 1; } if (th.jungle && nat === 'us') { o.coat = new THREE.Color(0x59623e); o.legs = new THREE.Color(0x525a3a); } return o; },
  trooper(role, side, tool) { const id = 'm' + role + side + tool; if (this.models[id]) return this.models[id]; const how = { mg: 'prone', sniper: 'prone', at: tool === 'tube' ? 'tube' : 'kneel', flamer: 'hose', kneel: 'kneel' }[role] || 'stand', r = role === 'kneel' ? 'rifle' : role; return (this.models[id] = man(KIT[this.g.nat[side]], r, tool, how, { ...this.dress(side), band: BAND[r] })); },
  toolOf(type, side) { if (type === 'at') { const s = NATIONS[this.g.nat[side]].names.at; return /Rifle|Boys|Solothurn|rifle/.test(s) || this.g.nat[side] === 'france' ? 'atrifle' : 'tube'; } return { mg: 'lmg', sniper: 'sniper', flamer: 'lance', officer: 'smg', worker: 'shovel' }[type] || 'rifle'; },
  pool(id, model) { let p = this.pools.get(id); if (!p) this.pools.set(id, p = new Pool(this.scene, model(), 16)); return p; },
  makeUnit(e) { if (e.kind === 'inf') { e.look = this.look(e); e.st = 0; return; }
    if (e.kind === 'air') { const o = this.fighter(e.side); o.position.set(e.x, e.y, e.z); this.scene.add(o); e.obj = o; e.view = { gunZ: 4, gunY: 0, turret: false }; return; }
    const m = this.hull(e.type, e.side); e.view = { gunZ: m.gunZ, gunY: m.gunY, turret: m.rest.length > 1 && !m.fixed && e.type !== 'arty' }; e.roll = 0; e.px = e.x; e.pz = e.z; e.pr = 0; },
  fighter(side) { const p = NATIONS[this.g.nat[side]].plane.spec, k = this.g.nat[side] === 'hungary' ? 'bf109hu' : PLANE[p] || p, o = new THREE.Group(), a = plane(k); a.rotation.y = -PI / 2; o.add(a); o.prop = a.prop; return o; },
  gunOf(e, gun) { if (gun) { e.gun = gun; e.tur ??= 0; } },
  drop(e) { if (e.obj) this.scene.remove(e.obj); if (e.flare) e.flare.dur = 0.01; e.obj = null; },
  die(u) { if (u.kind === 'inf') { u.fall = 0; this.g.hooks.sound?.('rifle', u); return; } if (u.kind === 'air') u.crash = true; this.fx.explode(u.x, u.y + 0.8, u.z, u.kind === 'armor' ? 1.25 : 0.9); if (u.kind !== 'air') { this.fx.f.debris(u.x, u.y + 1, u.z, 1.3); u.jam = (rnd() - 0.5) * 1.4; } this.g.hooks.sound?.('boom', u); u.burn = this.fx.emit({ kind: 'fire', x: u.x, y: u.y + 1.3, z: u.z, spread: 1.3, rate: 0.1, dur: 24 }); },
  // ---------- drawing the army each frame ----------
  army(dt) { const g = this.g, w = g.world, far = (this.camD || 40) > 75; for (const p of this.pools.values()) p.begin(); const jungle = w.theme.jungle;
    if (this.queue.length && (this.warm += dt) > 0.7) { this.warm = 0.35; const [s, t] = this.queue.shift(); if (UNITS[t].kind === 'inf') this.trooper(t, s, this.toolOf(t, s)); else this.hull(t, s); }
    for (const e of g.ents) { if (e.gone) continue;
      if (e.gun && e.built >= 1 && this.shows(e)) { this.crewGun(e, dt); continue; } if (e.cls !== 'unit' || e.inside) continue;
      if (e.kind === 'air') { this.fly(e, dt); continue; } if (!this.shows(e)) { e.px = e.x; e.pz = e.z; continue; }
      if (e.kind === 'inf') this.soldier(e, dt); else this.drive(e, dt, jungle); }
    for (const p of this.pools.values()) p.end(!far); },
  drive(e, dt, jungle) { const w = this.g.world, m = this.hull(e.type, e.side), n = w.normalAt(e.x, e.z), d = Math.hypot(e.x - e.px, e.z - e.pz); if (d > 0 && d < 4) { const f = (e.x - e.px) * Math.sin(e.rot) + (e.z - e.pz) * Math.cos(e.rot) < 0 ? -1 : 1; e.roll += f * d / m.scale; e.pr += d; } e.px = e.x; e.pz = e.z;
    const s = Math.sin(e.rot), c = Math.cos(e.rot); if (e.pr > 0.25) { e.pr = 0; for (const k of [-1, 1]) this.land.print(e.x + c * k * m.wide - s * 1.6, e.z - s * k * m.wide - c * 1.6, m.tracked ? 34 : 18, m.tracked ? 0.26 : 0.2); }
    e.rec = Math.max(0, (e.rec || 0) - dt * 2.4); e.tn = e.tn ?? 0; const y = e.y - (e.dead ? 0.1 + Math.max(0, e.deadT - 25) * 0.15 : 0.02), M = place(e.x, y, e.z, e.rot, m.scale, n, 0.85); if (e.rec > 0.5 && !e.dead) M.multiply(new THREE.Matrix4().makeRotationZ((e.rec - 0.5) * 0.05));
    this.pool('v' + e.type + e.side, () => m).add(M, e.dead ? 0.16 : 1, e.roll, m.fixed ? 0 : e.dead ? (e.tur || 0) + (e.jam || 0) : e.type === 'arty' ? 0 : e.tur || 0, e.rec * e.rec * 0.5, 0, 0, 0, e.dead ? -0.09 : m.lift);
    if (e.moving && !e.dead && rnd() < (jungle ? 0.05 : 0.22)) this.fx.dust(e.x - s * 2.4, e.y + 0.25, e.z - c * 2.4, 1, 1); },
  fly(e, dt) { const w = this.g.world, o = e.obj; if (!o) return; o.visible = this.shows(e); if (o.prop) o.prop.rotation.x += dt * 40; if (e.dead) { e.crashY = (e.crashY ?? e.y) - dt * 18; e.x += Math.sin(e.rot) * 20 * dt; e.z += Math.cos(e.rot) * 20 * dt; const y = Math.max(w.h(e.x, e.z), e.crashY); o.position.set(e.x, y, e.z); if (y > w.h(e.x, e.z)) { o.rotation.z += dt * 3; this.fx.f.smoke(e.x, y, e.z, 1.4, 3, 0.05, 0.6, 1); } } else { o.position.set(e.x, e.y, e.z); o.rotation.set(-(e.pitch || 0), e.rot, -(e.bank || 0), 'YXZ'); } },
  soldier(e, dt) { const w = this.g.world, L = e.look, t = e.type, wk = t === 'worker'; let tool = this.toolOf(t, e.side), role = t; if (wk && e.carry?.n && !e.dead) tool = LOAD[e.carry.k] || 'crate'; else if (wk && (e.order?.node?.type === 'wood')) tool = 'axe'; else if (t === 'rifle' && L.pose === 'kneel') role = 'kneel';
    e.kick = Math.max(0, (e.kick || 0) - dt * (t === 'sniper' ? 2.2 : t === 'at' ? 3 : 9)); e.ph = (e.ph ?? e.id * 0.37) + (e.moving ? dt * (e.d.speed || 4.5) * 0.62 : 0);
    let a, b, k, st, y = e.y; const aiming = !e.moving && e.aim && e.target && !e.dead;
    if (e.dead) { e.fall = Math.min(1, (e.fall || 0) + dt * 1.9); const f = 16 + e.fall * 3; a = Math.floor(f); b = Math.min(19, a + 1); k = f - a; st = 4; if (e.deadT > 9) y -= (e.deadT - 9) * 0.22; }
    else if (e.moving) { const f = (e.ph * 12 / 2.1) % 12; a = Math.floor(f); b = (a + 1) % 12; k = f - a; st = 1; }
    else if (wk && e.digging && !CARRIES.has(tool)) { const f = (this.time * 5 + e.id) % 4; a = 20 + Math.floor(f); b = 20 + (a - 19) % 4; k = f % 1; st = 3; }
    else if (aiming && !CARRIES.has(tool)) { a = 14; b = 15; k = Math.min(1, e.kick); st = 2; }
    else { a = 12; b = 13; k = 0.5 + 0.5 * Math.sin(this.time * 0.6 + e.id); st = 0; }
    // ease from one stance to the next
    if (st !== e.st) { e.from = e.near ?? a; e.st = st; e.ease = 0; } e.near = k > 0.5 ? b : a; e.ease = (e.ease ?? 1) + dt / (st === 2 && (t === 'mg' || t === 'sniper') ? 0.42 : WAIT); if (e.ease < 1 && e.from < 20 + (tool === 'axe' || tool === 'shovel' ? 4 : 0)) { b = e.near; a = e.from; k = e.ease * e.ease * (3 - 2 * e.ease); }
    const s = TALL * L.h; this.pool('m' + role + e.side + tool, () => this.trooper(role, e.side, tool)).add(place(e.x, y, e.z, e.rot, s, st === 2 && L.pose === 'prone' || e.dead ? w.normalAt(e.x, e.z) : null), e.dead ? 0.72 : 0.92 + (e.id % 7) * 0.026, 0, 0, 0, a, b, k); },
  // Dug-in guns turn towards their target; their crews kneel round them.
  crewGun(e, dt) { const G = e.gun, want = e.tur || 0; e.at ??= want; let d = want - e.at; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; e.at += d * Math.min(1, dt * 3); e.rec = Math.max(0, (e.rec || 0) - dt * 2); const yaw = e.rot + e.at;
    if (G.kind !== 'crew') { const m = this.hull(G.kind, e.side), s = m.scale * G.k; this.pool('g' + G.kind + e.side, () => m).add(place(e.x, e.y, e.z, G.kind === 'flak' ? e.rot : yaw, s), 1, 0, G.kind === 'flak' ? e.at : 0, e.rec * e.rec * 0.6, 0, 0, 0, G.kind === 'flak' ? (e.target?.kind === 'air' || !e.target ? 0.75 : 0.1) : G.kind === 'howitzer' ? 0.5 : 0); }
    if (G.kind === 'crew' || G.kind === 'flak') { const p = this.pool('mkneel' + e.side + 'rifle', () => this.trooper('kneel', e.side, 'rifle')); for (const [r, a] of [[1.35, 1.9], [1.45, -1.9]]) p.add(place(e.x + Math.sin(yaw + a) * r, e.y, e.z + Math.cos(yaw + a) * r, yaw - a * 0.3, TALL), 1, 0, 0, 0, 14, 15, e.rec * 0.4); } },
  // ---------- shooting ----------
  shot(u, m, w) { const dir = u.rot + (u.tur || 0), snd = (k) => this.g.hooks.sound?.(k, u); u.rec = 1; if (u.cls === 'bldg') { const f = u.type === 'mortar' ? 0.5 : 2.4; m = { x: m.x + Math.sin(dir) * f, y: m.y + 0.4, z: m.z + Math.cos(dir) * f }; } if (!this.g.world.visible(m.x, m.z)) { snd(w.proj === 'rocket' ? 'rocket' : 'cannon'); return; }
    if (w.proj === 'shell') { this.fx.muzzle(m.x, m.y, m.z, dir, u.type === 'heavy' ? 1 : 0.8); snd('cannon'); } else if (w.proj === 'rocket') { this.fx.muzzle(m.x, m.y, m.z, dir, 0.35); this.fx.muzzle(m.x - Math.sin(dir) * 1.8, m.y, m.z - Math.cos(dir) * 1.8, dir + PI, 0.3); snd('rocket'); } else if (w.proj === 'arc') { this.fx.muzzle(m.x, m.y, m.z, dir, u.type === 'mortar' ? 0.4 : 0.95); snd('cannon'); } },
  flame(u, m, t) { if (this.g.world.visible(m.x, m.z)) this.fx.flame(m.x, m.y - 0.35, m.z, t.x, t.y + 0.8, t.z); this.g.hooks.sound?.('flame', u); },
  flakBurst(t) { if (t.kind !== 'air') return; const r = (k) => (rnd() - 0.5) * k, x = t.x + r(8), y = t.y + r(5), z = t.z + r(8); this.fx.flash(x, y, z, 0.6); for (let i = 0; i < 3; i++) this.fx.f.smoke(x + r(1), y + r(1), z + r(1), 1.4, 4, 0.05, 0.8, 0.2); },
  bombers(x, z, side) { const s = side === 'p' ? 1 : -1; for (let i = 0; i < 3; i++) { const o = this.fighter(side); o.scale.setScalar(1.25); o.rotation.y = s > 0 ? PI : 0; this.scene.add(o); this.strikes.push({ o, x: x + (i - 1) * 9, z0: s * 140 + i * 6, tz: z, z: s * 140 + i * 6, dir: -s, dropped: 0, side }); } },
  // ---------- pictures for the buttons ----------
  iconObj(type, side) { const kind = UNITS[type].kind; if (kind === 'air') { const o = this.fighter(side); o.rotation.y = 0.3; return o; }
    const inf = kind === 'inf', model = inf ? this.trooper(type, side, this.toolOf(type, side)) : this.hull(type, side), o = new THREE.Group(), p = new Pool(o, model, 1); p.begin(); p.add(place(0, 0, 0, 0.35, inf ? 1 : model.scale), 1, 0, 0.12, 0, inf ? 12 : 0, 12, 0, 0); p.end(true); const b = new THREE.Box3(); if (inf) b.set(new THREE.Vector3(-0.45, 0.62, -0.35), new THREE.Vector3(0.45, 1.86, 0.45)); else { const l = model.far, h = (model.gunY || 1.5) + 0.55; b.set(new THREE.Vector3(-1.3, 0, -l), new THREE.Vector3(1.3, h, l)); } o.userData.box = b; o.userData.free = () => p.free(); return o; },
});
const CARRIES = new Set(Object.values(LOAD));
export { RealView };
