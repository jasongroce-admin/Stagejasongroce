// Which 3D model stands for each unit and building, and how big it is on the field. One tile is 3 metres.
import * as THREE from 'three';
import { UNITS } from './data.js';
import { troop } from './troops.js';
import { TEAMC, parts, cloth, TOOLS } from './soldier.js';
import { Rigs, POSES } from '../tbg/rig.js';
import { hired, man } from './men.js';
import { vehicle } from './motor.js';
import { being, SUIT } from './skin.js';
import { house } from './house.js';
import { armed, weapon } from './arsenal.js';

// how each vehicle is painted: two colours, how patchy, dust, and how dull
const GREEN = [0x4d5638, 0x3a412b, 0.75, 0x5a4a35, 0.72], GREY = [0x4a5058, 0x3c4148, 0.3, 0x43464a, 0.5];
// Soldiers and creatures stand a little taller than life beside the vehicles, so they read from the strategy camera.
export const MAN = 1.42;
const MEN = { engineer: { v: 1, role: 'engineer', gun: 'carbine' }, rifleman: { v: 0, gun: 'carbine' }, gunner: { v: 3, gun: 'lmg' }, rocket: { v: 2, pal: 'sand', gun: 'tube' }, sniper: { v: 0, role: 'sniper', gun: 'longrifle' }, medic: { v: 2, role: 'medic', gun: 'medkit' }, officer: { v: 0, role: 'officer', gun: 'carbine' } };
MEN.flamer = { v: 2, gun: 'lmg' };
MEN.hunter = { v: 2, role: 'jungle', gun: 'knife' };
// The vehicles come from vehicles/army.vhc: size on the field and paint.
const RIDE = { bike: [1.3, GREEN], jeep: [0.72, GREEN], transport: [0.72, GREEN], boat: [0.744, GREEN], tank: [0.66, GREEN], howitzer: [0.624, GREEN], stealth: [0.4, GREY], gunship: [0.6, [0x414a38, 0x2f372b, 0.5, 0x4a463a, 0.6]], recon: [0.62, [0xb9bdb8, 0xa4a8a4, 0.3, 0x8a8a84, 0.5]], skiff: [0.72, [0x8f8c80, 0x6a675c, 0.5, 0x4c3c2a, 0.45]] };
// Everything that stands still comes from buildings/base.vhc, made to life size; the numbers only trim it to its tiles.
const BASE = { hq: 0.98, tent: 1, farm: 1, depot: 1, barracks: 1, motor: 0.98, workshop: 1, tower: 1, flak: 1, bunker: 0.98, airstrip: 0.98, launch: 0.98, boathouse: 1, sandbags: 1 };
// The creatures come from aliens/creatures.vhc.
const BEAST = { mole: 0.95, slothcat: 0.85, toad: 0.9, jelly: 1, chameleon: 0.85, eel: 0.9, hound: 0.88, octopus: 0.95, tortoise: 0.98, quillback: 0.98, bat: 0.85, owl: 0.85, lancebill: 0.82, grey: 1.35, reptile: 1.32, nordic: 1.32, vael: 1.35, giant: 1.12, cow: 1.05, armadillo: 0.9, manta: 0.9, strangler: 0.9, newt: 1.12, shrimp: 1, mammoth: 1 };
const CAMP = { ark: 0.98, habitat: 1, vats: 1, smelter: 1, genelab: 1, works: 0.98, splicer: 1, mast: 1, archer: 0.95, burrow: 0.98, aviary: 0.98, caller: 0.98, tidepool: 1, fence: 1 };
const WALKER = { titan: 1 }, NEST = { barnacle: 1, prism: 1, nautilus: 1 }; // newer pieces, from arsenal/
const SITE = { station: 1, radio: 1, clinic: 1, landmine: 1.1, puffer: 1.1, supplies: 1.25, oil: 0.74, gold1: 1, gold2: 1, gold3: 1 };
const team = side => { if (side !== 'n') TEAMC.v = side === 'p' ? 0x2a5cb0 : 0xa82a1e; };
const done = new Map();
// A model ready for the battlefield. Kept for the next battle, because the shapes do not change.
export function model(key, side) { const lively = hired(key), id = side + ':' + key + (lively ? '+' : ''); if (done.has(id)) return done.get(id); team(side); let m;
  if (lively) m = man(key, TEAMC.v, MAN); else if (MEN[key]) m = troop({ ...MEN[key], side }, MAN); else if (RIDE[key]) { const [s, skin] = RIDE[key]; m = vehicle(key, side, s, skin); }
  else if (BEAST[key]) m = being(key, BEAST[key], SUIT[side]); else if (armed(key)) m = WALKER[key] ? being(key, WALKER[key], SUIT[side]) : weapon(key, side, SUIT[side]); else m = house(key, side, BASE[key] || CAMP[key] || SITE[key]);
  m.key = key; done.set(id, m); return m; }
// ---------- what the alien lab changes ----------
// Which finished upgrades show on this creature, as a short code. '' means it looks as it was born.
export function variant(key, tech) { const u = UNITS[key]; if (key === 'hunter') return tech.has('belts') ? 'belts' : ''; if (!u || u.side !== 'aliens' || !(BEAST[key] || key === 'skiff')) return ''; const hot = ['acid', 'zap', 'shell', 'salvo', 'flame'].includes(u.w?.kind); return (key === 'skiff' ? ['plates'] : u.big ? ['muscle', 'plates', hot && 'venom'] : u.air ? [] : ['claws', 'hides', hot && 'venom', key === 'strangler' && 'collar']).filter(t => t && tech.has(t)).join('+'); }
// Makes the changed shape during a battle. The caller frees the model when it is done with it.
export function* remodel(key, side, v) { let m; team(side);
  if (MEN[key]) m = hired(key) ? man(key, TEAMC.v, MAN, v) : troop({ ...MEN[key], gun: 'belt', side }, MAN);
  else if (key === 'skiff') { const [k, skin] = RIDE.skiff; m = vehicle(key, side, k * 1.04, skin, 'plates'); }
  else m = being(key, BEAST[key] * (v.includes('muscle') ? 1.09 : 1), SUIT[side], v);
  m.key = key; m.v = v; return m; }
export const retire = m => { if (m?.v && m.vat?.tV) { m.vat.tV.value.dispose(); m.vat.tVn.value.dispose(); } };
export const ALIEN = k => !!(k === 'skiff' || BEAST[k] || CAMP[k] || NEST[k]);

// one soldier in one pose, as plain shapes
function posedMan(o, pose, fine) { const g = new THREE.Group(), P = parts(o.pal || 'green', o.v, o.role || '', fine), mat = cloth(o.pal || 'green'), tool = TOOLS[o.gun](); class Show extends Rigs { set() { return P; } tool() { return tool; } push(q, m) { const x = new THREE.Mesh(q, mat); x.applyMatrix4(m); x.castShadow = x.receiveShadow = true; g.add(x); } } new Show(null).draw('', new THREE.Matrix4(), { ...pose, tool: o.gun }); return g; }

const HERO = { hip: [0, 0.82, 0], lean: 0.1, nod: -0.02, twist: -0.1, feet: [[-0.2, 0.075, 0.15], [0.24, 0.075, -0.12]], hands: [[0.24, 0.24, 0.2], [0.34, 0.3, -0.16]], aim: 0.45, tyaw: -0.35, look: 0.1 };
// The drawn soldiers at full detail, for the unit pictures.
export function figure(key, side) { team(side); const o = MEN[key]; if (key === 'hunter') return posedMan(o, HERO, true); return posedMan(o, o.gun === 'tube' ? { ...POSES.kneel(0), hip: [0, 0.84, 0], feet: [[-0.2, 0.075, 0.13], [0.2, 0.075, -0.1]], aim: 0.02 } : { ...POSES.stand(0.6), look: 0.12 }, true); }
export const isMan = k => !!MEN[k];
