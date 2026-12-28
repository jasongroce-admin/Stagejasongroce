// Soldiers on the battlefield. The jointed figure from the Tanks game is posed frame by frame here, and the frames are
// handed to the graphics card, so a hundred running soldiers cost one draw.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { Rigs, POSES } from '../tbg/rig.js';
import { parts, cloth, TOOLS } from './soldier.js';
import { posed } from './batch.js';
const F = 0.075, S = Math.sin, C = Math.cos, NONE = new THREE.Matrix4().makeScale(0, 0, 0), I = new THREE.Matrix4();
// Takes the place of the drawing rig and just writes down where each part goes.
class Recorder extends Rigs { constructor(p, tools) { super(null); this.p = p; this.t = tools; }
  set() { return this.p; } tool() { return null; }
  push(g, m) { this.out.push([g, m ? m.clone() : I]); }
  shot(pose, active) { this.out = []; const at = {}; const real = this.push; this.push = (g, m) => { if (g) this.out.push([g, m.clone()]); else at.m = m.clone(); }; this.draw('', I, { ...pose, tool: active ? 'x' : null }); this.push = real;
    for (const k in this.t) this.out.push([this.t[k], k === active ? at.m : pose.drop && k === pose.drop ? pose.dropAt : NONE]); if (pose.load) this.out.at(-1)[1] = pose.load;
    return mergeGeometries(this.out.map(([g, m]) => { const q = g.clone().applyMatrix4(m); if (m === NONE) q.attributes.normal.array.fill(0.5); return q; })); } }
const aimAt = (kick, kneel) => kneel ? POSES.kneel(0, kick) : { hip: [0, 0.84, 0], lean: 0.12, nod: 0.05, twist: 0, feet: [[-0.2, F, 0.13], [0.24, F, -0.1]], hands: [[0.19 - kick * 0.05, 0.43, 0.1], [0.45 - kick * 0.05, 0.45, -0.02]], aim: kick * 0.07, tyaw: 0.06 };
const lowTube = p => ({ ...p, aim: (p.aim || 0) * 0.3, tyaw: 0.05 });
// knife work: low and coiled, a flat-out sprint, and a slash that carries the whole body through
const crouch = { hip: [0, 0.7, 0], lean: 0.34, nod: -0.12, feet: [[-0.3, F, 0.17], [0.28, F, -0.15]], hands: [[0.34, 0.2, 0.2], [0.28, 0.32, -0.2]], aim: 0.25, tyaw: -0.5 }, stab = p => p;
const sprint = t => { const s = S(t), c = C(t); return { hip: [0, 0.8 + Math.abs(c) * 0.04, 0], lean: 0.42, nod: -0.2, feet: [[s * 0.44, F + Math.max(0, c) * 0.32, 0.09], [-s * 0.44, F + Math.max(0, -c) * 0.32, -0.09]], hands: [[0.16 - s * 0.24, 0.2 + Math.max(0, -s) * 0.1, 0.24], [0.16 + s * 0.24, 0.2 + Math.max(0, s) * 0.1, -0.24]], aim: 0.35, tyaw: -0.25 }; };
const swing = k => k ? { hip: [0.16, 0.66, 0], lean: 0.52, twist: 0.5, nod: -0.25, feet: [[-0.42, F, 0.16], [0.44, F, -0.14]], hands: [[0.5, 0.3, -0.12], [0.02, 0.3, -0.34]], aim: -0.25, tyaw: 0.7 } : { hip: [-0.05, 0.76, 0], lean: 0.12, twist: -0.45, nod: 0, feet: [[-0.3, F, 0.17], [0.28, F, -0.15]], hands: [[0.12, 0.62, 0.4], [0.4, 0.36, -0.1]], aim: 0.9, tyaw: -0.4 };
const lying = new THREE.Matrix4().makeRotationX(1.5).setPosition(0.75, 0.06, 0.35);
const carry = t => { const s = S(t), c = C(t); return { hip: [0, 0.85 + Math.abs(c) * 0.025, 0], lean: 0.12, feet: [[s * 0.33, F + Math.max(0, c) * 0.2, 0.09], [-s * 0.33, F + Math.max(0, -c) * 0.2, -0.09]], hands: [[0.1, 0.56, 0.2], [0.24, 0.3 + s * 0.05, -0.14]], load: new THREE.Matrix4().makeRotationZ(0.05).setPosition(0.02, 1.44 + Math.abs(c) * 0.025, 0.2) }; };
const work = t => { const k = S(t); return { hip: [0, 0.72, 0], lean: 0.42 + k * 0.05, nod: 0.12, feet: [[-0.24, F, 0.15], [0.26, F, -0.13]], hands: [[0.44, 0.3 + k * 0.2, 0.06], [0.38, 0.2, -0.12]], aim: -0.2 + k * 0.6 }; };
const LAST = 38;
export const CLIP = { run: 0, idle: 12, aim: 14, kneel: 16, work: 18, carry: 22, die: 34, frames: LAST };
// kind: camouflage, gun and role of one troop type.
export function troop({ pal = 'green', v = 0, role = '', gun = 'carbine', side = null }, scale) {
  const P = parts(pal, v, role, false), tools = { [gun]: TOOLS[gun]() }; if (role === 'engineer') tools.wrench = TOOLS.wrench(); tools.load = TOOLS.load();
  const R = new Recorder(P, tools), fr = [], tube = gun === 'tube', knife = gun === 'knife', hip = gun === 'belt', fix = p => tube ? lowTube(p) : knife ? stab(p) : hip ? { ...p, hands: [[0.16, 0.2, 0.17], [0.47, 0.26, -0.02]], aim: (p.aim || 0) * 0.5 } : p;
  for (let i = 0; i < 12; i++) { const p = POSES.run(i / 12 * Math.PI * 2); fr.push(R.shot(tube ? { ...p, aim: 0.25, tyaw: 0.25 } : knife ? sprint(i / 12 * Math.PI * 2) : p, gun)); }
  for (const [a, look, twist] of [[0, -0.5, 0], [1.5, 0.55, 0.08]]) fr.push(R.shot(knife ? { ...crouch, look, twist } : { ...POSES.stand(a), look, twist }, gun));
  fr.push(R.shot(knife ? swing(0) : fix(aimAt(0)), gun), R.shot(knife ? swing(1) : fix(aimAt(1)), gun), R.shot(knife ? swing(0) : fix(aimAt(0, 1)), gun), R.shot(knife ? swing(1) : fix(aimAt(1, 1)), gun));
  for (let i = 0; i < 4; i++) fr.push(R.shot(work(i / 4 * Math.PI * 2), role === 'engineer' ? 'wrench' : gun));
  for (let i = 0; i < 12; i++) fr.push(R.shot(carry(i / 12 * Math.PI * 2), null));
  const D = [{ hip: [-0.02, 0.62, 0], lean: 0.35, roll: 0.1, nod: 0.3, feet: [[-0.3, F, 0.14], [0.2, F, -0.12]], hands: [[0.3, 0.1, 0.2], [0.35, 0.15, -0.2]] }, { hip: [0.05, 0.36, 0], lean: 0.9, roll: 0.2, nod: 0.3, feet: [[-0.5, F, 0.16], [-0.3, F, -0.12]], hands: [[0.4, 0.35, 0.25], [0.3, 0.5, -0.25]] }, { hip: [0.12, 0.17, 0], lean: 1.42, roll: 0.12, look: 0.6, feet: [[-0.68, F, 0.2], [-0.62, F, -0.14]], hands: [[0.12, 0.62, 0.34], [0.05, 0.2, -0.4]] }];
  D.push(D[2]); for (const d of D) fr.push(R.shot({ ...d, drop: gun, dropAt: lying }, null));
  const m = posed(fr, cloth(pal), scale); m.clip = CLIP; m.role = role; return m; }
