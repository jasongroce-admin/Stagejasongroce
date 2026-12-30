// Which 3D model stands for each unit and building, and how big it is on the field. One tile is 3 metres.
import * as THREE from 'three';
import { paint } from '../tbg/vehicles.js';
import * as A from './army.js';
import * as B from './base.js';
import { DET } from './shapes.js';
import * as M from './mutants.js';
import * as W from './visitors.js';
import * as N from './arks.js';
import * as D from './buildings.js';
import * as C from './carriers.js';
import * as R from './airwar.js';
import * as Y from './sites.js';
import { MUT } from './hide.js';
import { strangler } from './strangler.js';
import { UNITS } from './data.js';
import { goldRock } from './gold.js';
import { troop } from './troops.js';
import { TEAMC, parts, cloth, TOOLS } from './soldier.js';
import { Rigs, POSES } from '../tbg/rig.js';
import { rigid, creature, creatureSteps } from './batch.js';
import { hired, man } from './men.js';

const green = () => paint(0x4d5638, 0x3a412b, 0.75, 0x5a4a35, 0.72), grey = () => paint(0x4a5058, 0x3c4148, 0.3, 0x43464a, 0.5);
// Soldiers and creatures stand a little taller than life beside the vehicles, so they read from the strategy camera.
export const MAN = 1.42;
const MEN = { engineer: { v: 1, role: 'engineer', gun: 'carbine' }, rifleman: { v: 0, gun: 'carbine' }, gunner: { v: 3, gun: 'lmg' }, rocket: { v: 2, pal: 'sand', gun: 'tube' }, sniper: { v: 0, role: 'sniper', gun: 'longrifle' }, medic: { v: 2, role: 'medic', gun: 'medkit' }, officer: { v: 0, role: 'officer', gun: 'carbine' } };
MEN.hunter = { v: 2, role: 'jungle', gun: 'knife' };
const RIDE = { bike: [() => B.bike(green(), rider()), 1.3], jeep: [() => B.truck(green()), 0.6], transport: [() => C.lorry(green()), 0.72], boat: [() => C.boat(green()), 0.62], tank: [() => A.abrams(green()), 0.55], howitzer: [() => A.rockets(green()), 0.52], stealth: [() => A.jet(grey()), 0.4], gunship: [() => R.gunship(paint(0x414a38, 0x2f372b, 0.5, 0x4a463a, 0.6)), 0.6], recon: [() => A.drone(paint(0xb9bdb8, 0xa4a8a4, 0.3, 0x8a8a84, 0.5)), 0.62] };
// The Army's buildings are made to life size; the numbers only trim them to their tiles.
const BASE = { hq: [D.command, 0.98], tent: [D.tent, 1], farm: [D.farm, 1], depot: [D.depot, 1], barracks: [D.barracks, 1], motor: [D.factory, 0.98], workshop: [D.workshop, 1], tower: [D.tower, 1], flak: [R.flak, 1], bunker: [D.bunker, 0.98], airstrip: [D.airstrip, 0.98], launch: [D.launch, 0.98], boathouse: [C.boathouse, 1], sandbags: [D.barrier, 1] };
const BEAST = { mole: [M.mole, 0.95], slothcat: [M.slothcat, 0.85], toad: [M.toad, 0.9], jelly: [M.jelly, 1], chameleon: [M.chameleon, 0.85], eel: [M.eel, 0.9], hound: [M.hound, 0.88], octopus: [M.octopus, 0.95], tortoise: [M.tortoise, 0.98], quillback: [M.porcupine, 0.98], bat: [M.bat, 0.85], owl: [M.owl, 0.85], lancebill: [R.lancebill, 0.82], grey: [W.grey, 1.35], reptile: [W.reptile, 1.32], nordic: [W.nordic, 1.32], vael: [W.vael, 1.35], giant: [W.giant, 1.12], cow: [W.cow, 1.05], armadillo: [C.armadillo, 0.9], manta: [C.manta, 0.9] };
BEAST.strangler = [(S, ph, at) => strangler(!!(MUT.on && MUT.collar))(S, ph, at), 0.9];
const SKIFF = 0.72;
const CAMP = { ark: [N.ark, 0.98], habitat: [N.habitat, 1], vats: [N.vats, 1], smelter: [N.smelter, 1], genelab: [N.geneLab, 1], works: [N.beastWorks, 0.98], splicer: [N.splicer, 1], mast: [N.mast, 1], archer: [R.archer, 0.95], burrow: [N.burrow, 0.98], aviary: [N.aviary, 0.98], caller: [N.caller, 0.98], tidepool: [C.tidepool, 1], fence: [N.fence, 1] };
const SITE = { station: [Y.station, 1], radio: [Y.radio, 1], clinic: [Y.clinic, 1], landmine: [Y.landmine, 1.1], puffer: [Y.puffer, 1.1], supplies: [Y.supplies, 1.25] };
const team = side => { if (side === 'n') { D.teamPaint('n'); return; } A.setTeam(side); B.teamPaint(side); D.teamPaint(side); C.teamPaint(side); R.teamPaint(side); TEAMC.v = side === 'p' ? 0x2a5cb0 : 0xa82a1e; };
const done = new Map();
// A model ready for the battlefield. Kept for the next battle, because the shapes do not change.
export function model(key, side) { const lively = hired(key), id = side + ':' + key + (lively ? '+' : ''); if (done.has(id)) return done.get(id); team(side); let m; DET.k = 0.62;
  if (lively) m = man(key, TEAMC.v, MAN); else if (MEN[key]) m = troop({ ...MEN[key], side }, MAN); else if (RIDE[key]) { const [f, s] = RIDE[key]; m = rigid(f(), s); } else if (BASE[key]) { const [f, s] = BASE[key]; m = rigid(f(BASE_PAINT()), s); m.fine = 0.3; }
  else if (SITE[key]) { const [f, s] = SITE[key]; m = rigid(f(), s); m.fine = 0.2; }
  else if (key === 'skiff') m = rigid(C.skiff(M.SUIT[side]), SKIFF);
  else if (BEAST[key]) { const [f, s] = BEAST[key]; DET.k = 0.5; m = creature(f, M.SUIT[side], s); } else if (CAMP[key]) { const [f, s] = CAMP[key]; DET.k = 0.7; m = rigid(f(M.SUIT[side]), s); m.fine = 0.3; }
  else if (key === 'oil') { m = rigid(A.pump(A.white), 0.74); m.fine = 0.3; } else if (key.startsWith('gold')) m = rigid(goldRock(+key.slice(4) || 1), 1);
  DET.k = 1; m.key = key; done.set(id, m); return m; }
let bp; const BASE_PAINT = () => bp ||= paint(0x5a5f48, 0x4a4f3b, 0.5, 0x5a4a35, 0.7);
// ---------- what the alien lab changes ----------
// Which finished upgrades show on this creature, as a short code. '' means it looks as it was born.
export function variant(key, tech) { const u = UNITS[key]; if (key === 'hunter') return tech.has('belts') ? 'belts' : ''; if (!u || u.side !== 'aliens' || !(BEAST[key] || key === 'skiff')) return ''; const hot = ['acid', 'zap', 'shell', 'salvo'].includes(u.w?.kind); return (key === 'skiff' ? ['plates'] : u.big ? ['muscle', 'plates', hot && 'venom'] : u.air ? [] : ['claws', 'hides', hot && 'venom', key === 'strangler' && 'collar']).filter(t => t && tech.has(t)).join('+'); }
// Makes the changed creature a little at a time. The caller frees the model when it is done with it.
function dresser(side, v, k0 = 0.5) { const flags = Object.fromEntries(v.split('+').map(t => [t, true])), S = M.SUIT[side]; let pick, tall; return f => (...a) => { const k = DET.k; team(side); DET.k = k0; Object.assign(MUT, { on: true, S, claws: 0, hides: 0, muscle: 0, plates: 0, venom: 0, collar: 0, ...flags, pick, tall }); try { return f(...a); } finally { pick = MUT.pick; tall = MUT.tall; MUT.on = false; DET.k = k; } }; }
export function* remodel(key, side, v) { const dress = dresser(side, v), S = M.SUIT[side];
  if (MEN[key]) { team(side); const m = hired(key) ? man(key, TEAMC.v, MAN, v) : troop({ ...MEN[key], gun: 'belt', side }, MAN); m.key = key; m.v = v; return m; }
  if (key === 'skiff') { const m = dress(() => rigid(C.skiff(S), SKIFF * 1.04))(); m.key = key; m.v = v; return m; }
  const [f, s] = BEAST[key], m = yield* creatureSteps(dress(f), S, s * (v.includes('muscle') ? 1.09 : 1)); m.key = key; m.v = v; return m; }
export const retire = m => { if (m?.v && m.vat?.tV) { m.vat.tV.value.dispose(); m.vat.tVn.value.dispose(); } };
export const ALIEN = k => !!(k === 'skiff' || BEAST[k] || CAMP[k]);

// one soldier in one pose, as plain shapes
function posedMan(o, pose, fine) { const g = new THREE.Group(), P = parts(o.pal || 'green', o.v, o.role || '', fine), mat = cloth(o.pal || 'green'), tool = TOOLS[o.gun](); class Show extends Rigs { set() { return P; } tool() { return tool; } push(q, m) { const x = new THREE.Mesh(q, mat); x.applyMatrix4(m); x.castShadow = x.receiveShadow = true; g.add(x); } } new Show(null).draw('', new THREE.Matrix4(), { ...pose, tool: o.gun }); return g; }
// sitting astride, gun across the bars
const rider = () => posedMan({ v: 1, gun: 'carbine' }, { hip: [-0.22, 0.93, 0], lean: 0.32, nod: -0.12, feet: [[0.12, 0.42, 0.24], [0.12, 0.42, -0.24]], hands: [[0.36, 0.2, 0.26], [0.36, 0.2, -0.26]], aim: 0.05, tyaw: 0.05 }, false);

const HERO = { hip: [0, 0.82, 0], lean: 0.1, nod: -0.02, twist: -0.1, feet: [[-0.2, 0.075, 0.15], [0.24, 0.075, -0.12]], hands: [[0.24, 0.24, 0.2], [0.34, 0.3, -0.16]], aim: 0.45, tyaw: -0.35, look: 0.1 };
// ---------- full-detail figures for the unit pictures ----------
export function figure(key, side, v = '') { if (v) return dresser(side, v, 1)(() => figure(key, side))(); team(side); DET.k = 1; const g = new THREE.Group();
  if (MEN[key]) { const o = MEN[key]; if (key === 'hunter') return posedMan(MUT.on && MUT.belts ? { ...o, gun: 'belt' } : o, HERO, true); return posedMan(o, o.gun === 'tube' ? { ...POSES.kneel(0), hip: [0, 0.84, 0], feet: [[-0.2, 0.075, 0.13], [0.2, 0.075, -0.1]], aim: 0.02 } : { ...POSES.stand(0.6), look: 0.12 }, true); }
  const t = RIDE[key] || BASE[key]; if (t) { const v = t[0](RIDE[key] ? undefined : BASE_PAINT()); return v.g || v; } if (SITE[key]) { const v = SITE[key][0](); return v.g || v; } if (key === 'skiff') return C.skiff(M.SUIT[side]).g; if (BEAST[key]) return BEAST[key][0](M.SUIT[side], 0.7, 0.15); if (CAMP[key]) { const v = CAMP[key][0](M.SUIT[side]); return v.g || v; } return g; }
export const isMan = k => !!MEN[k];
