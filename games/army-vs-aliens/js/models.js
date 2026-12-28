// Which 3D model stands for each unit and building, and how big it is on the field. One tile is 3 metres.
import * as THREE from 'three';
import { paint } from '../tbg/vehicles.js';
import * as A from './army.js';
import * as B from './base.js';
import * as X from './aliens.js';
import * as D from './buildings.js';
import * as C from './creatures.js';
import { goldRock } from './gold.js';
import { troop } from './troops.js';
import { TEAMC, parts, cloth, TOOLS } from './soldier.js';
import { Rigs, POSES } from '../tbg/rig.js';
import { rigid, grown, creature } from './batch.js';

const green = () => paint(0x4d5638, 0x3a412b, 0.75, 0x5a4a35, 0.72), grey = () => paint(0x4a5058, 0x3c4148, 0.3, 0x43464a, 0.5);
// Soldiers and creatures stand a little taller than life beside the vehicles, so they read from the strategy camera.
export const MAN = 1.42;
const MEN = { engineer: { v: 1, role: 'engineer', gun: 'carbine' }, rifleman: { v: 0, gun: 'carbine' }, gunner: { v: 3, gun: 'lmg' }, rocket: { v: 2, pal: 'sand', gun: 'tube' }, sniper: { v: 0, role: 'sniper', gun: 'longrifle' }, medic: { v: 2, role: 'medic', gun: 'medkit' }, officer: { v: 0, role: 'officer', gun: 'carbine' } };
const RIDE = { jeep: [() => B.truck(green()), 0.6], tank: [() => A.abrams(green()), 0.55], howitzer: [() => A.rockets(green()), 0.52], stealth: [() => A.jet(grey()), 0.4], recon: [() => A.drone(paint(0xb9bdb8, 0xa4a8a4, 0.3, 0x8a8a84, 0.5)), 0.62] };
// The Army's buildings are made to life size; the numbers only trim them to their tiles.
const BASE = { hq: [D.command, 0.98], tent: [D.tent, 1], farm: [D.farm, 1], depot: [D.depot, 1], barracks: [D.barracks, 1], motor: [D.factory, 0.98], workshop: [D.workshop, 1], tower: [D.tower, 1], bunker: [D.bunker, 0.98], airstrip: [D.airstrip, 0.98], launch: [D.launch, 0.98], sandbags: [D.barrier, 1] };
const BEAST = { drone: [C.drone, 1.0], skitter: [X.crawler, 0.68], spitter: [C.spitter, 0.86], brute: [C.bruiser, 1.02], psion: [C.psion, 0.92], stalker: [C.stalker, 0.78], skimmer: [C.skimmer, 1.0], behemoth: [X.brute, 0.82], mortar: [C.mortar, 0.8], wasp: [X.flyer, 0.75], eye: [C.eyeSpore, 1.0], overseer: [C.overseer, 1.02] };
const NEST = { core: [X.hive, 0.5], nest: [C.nest, 0.92], pool: [X.pool, 0.8], harvester: [C.harvester, 0.92], pit: [C.pit, 0.92], forge: [C.forge, 0.98], chamber: [C.chamber, 0.95], spine: [X.spire, 0.62], carapace: [C.shellBunker, 0.9], roost: [C.roost, 0.98], beacon: [C.beacon, 0.95], wall: [C.thorn, 0.9] };
const skins = side => side === 'p' ? X.HIVE.tide : X.HIVE.ember;
const team = side => { A.setTeam(side); B.teamPaint(side); D.teamPaint(side); TEAMC.v = side === 'p' ? 0x2a5cb0 : 0xa82a1e; };
const done = new Map();
// A model ready for the battlefield. Kept for the next battle, because the shapes do not change.
export function model(key, side) { const id = side + ':' + key; if (done.has(id)) return done.get(id); team(side); let m; X.DET.k = 0.62;
  if (MEN[key]) m = troop({ ...MEN[key], side }, MAN); else if (RIDE[key]) { const [f, s] = RIDE[key]; m = rigid(f(), s); } else if (BASE[key]) { const [f, s] = BASE[key]; m = rigid(f(BASE_PAINT()), s); m.fine = 0.3; }
  else if (BEAST[key]) { const [f, s] = BEAST[key]; X.DET.k = 0.5; m = creature(f, skins(side), s); } else if (NEST[key]) { const [f, s] = NEST[key]; X.DET.k = 0.7; m = grown(f(skins(side)), skins(side), s); m.fine = 0.3; }
  else if (key === 'oil') { m = rigid(A.pump(A.white), 0.74); m.fine = 0.3; } else if (key.startsWith('gold')) m = rigid(goldRock(+key.slice(4) || 1), 1);
  X.DET.k = 1; m.key = key; done.set(id, m); return m; }
let bp; const BASE_PAINT = () => bp ||= paint(0x5a5f48, 0x4a4f3b, 0.5, 0x5a4a35, 0.7);
export const ALIEN = k => !!(BEAST[k] || NEST[k]);

// ---------- full-detail figures for the unit pictures ----------
export function figure(key, side) { team(side); X.DET.k = 1; const S = skins(side), g = new THREE.Group();
  if (MEN[key]) { const o = MEN[key], P = parts(o.pal || 'green', o.v, o.role || '', true), mat = cloth(o.pal || 'green'), tool = TOOLS[o.gun](); class Show extends Rigs { set() { return P; } tool() { return tool; } push(q, m) { const x = new THREE.Mesh(q, mat); x.applyMatrix4(m); x.castShadow = x.receiveShadow = true; g.add(x); } } const pose = o.gun === 'tube' ? { ...POSES.kneel(0), hip: [0, 0.84, 0], feet: [[-0.2, 0.075, 0.13], [0.2, 0.075, -0.1]], aim: 0.02 } : { ...POSES.stand(0.6), look: 0.12 }; new Show(null).draw('', new THREE.Matrix4(), { ...pose, tool: o.gun }); return g; }
  const t = RIDE[key] || BASE[key]; if (t) { const v = t[0](RIDE[key] ? undefined : BASE_PAINT()); return v.g || v; } if (BEAST[key]) return BEAST[key][0](S, 0.7, 0.15); if (NEST[key]) return NEST[key][0](S); return g; }
export const isMan = k => !!MEN[k];
