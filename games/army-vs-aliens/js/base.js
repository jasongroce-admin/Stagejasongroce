// More of the Army: the patrol truck and the smaller camp buildings, made from the same part kit as the Tanks game.
import * as THREE from 'three';
import { strip, box, cylX, cylY, cylZ, side, ball, tube, steel, rubber, glass, grille, canvas, wood, paint, aerial, roll } from '../tbg/vehicles.js';
import { tubeGun, Veh, tyre, both, mirror } from '../tbg/fleet.js';
import { Bld, PAINTS, slab, oct, rect, rail, hvac, dish, conc, dark, white, haz, warm, red, blue, optic } from './army.js';
import { seeded } from '../tbg/core.js';
const PI = Math.PI;
let team = PAINTS.p; export const teamPaint = s => { team = PAINTS[s]; };
const soil = paint(0x3f2f20, 0x4c3a28, 0.4, 0x33271b, 0.95), crop = new THREE.MeshStandardMaterial({ color: 0x4f7a2a, roughness: 0.9 }), crop2 = new THREE.MeshStandardMaterial({ color: 0x8a9a3a, roughness: 0.9 }), solar = new THREE.MeshStandardMaterial({ color: 0x0c1a34, roughness: 0.18, metalness: 0.5 }), film = new THREE.MeshStandardMaterial({ color: 0xc4d2cc, roughness: 0.25, metalness: 0.05 }), tent1 = paint(0x6d6a4a, 0x5c5a3e, 0.35, 0x5a4c36, 0.96), net = paint(0x4c5230, 0x6e6840, 0.8, 0x4a3f2c, 0.98);

// Patrol truck: a modern armoured 4x4 with a gun on the roof.
// A stripped-down cross-country motorcycle. `man`: the rider, already sitting.
export function bike(p, man) { const v = new Veh(); v.wmat2 = p; const R = 0.36;
  v.add(v.g, p, [cast2([[-0.05, 0.98, 0.17], [0.16, 1.03, 0.16], [0.38, 0.95, 0.09]]), box(0.5, 0.05, 0.17, -0.78, 0.86, 0, 0.12), box(0.42, 0.04, 0.15, 0.8, 0.82, 0, -0.2), ...both(s => box(0.42, 0.34, 0.16, -0.62, 0.68, s * 0.2))]);
  v.add(v.g, canvas, [ball(0.2, -0.32, 0.93, 0, 1.6, 0.4, 0.75, 12), ...both(s => box(0.44, 0.06, 0.18, -0.62, 0.86, s * 0.2)), roll(-0.72, 0.98, 0, 0.42, 0.09)]);
  v.add(v.g, steel, [tube([[0.42, 0.98, 0], [0.2, 0.55, 0], [-0.1, 0.38, 0], [-0.4, 0.5, 0], [-0.35, 0.85, 0]], 0.028), tube([[0.45, 1.0, 0], [0, 0.86, 0], [-0.5, 0.84, 0]], 0.026), cylZ(0.13, 0.22, 0.02, 0.5, 0, 14), box(0.2, 0.26, 0.16, 0.06, 0.66, 0, 0.25), ...Array.from({ length: 5 }, (_, i) => box(0.25, 0.012, 0.21, 0.07, 0.58 + i * 0.045, 0, 0.25)), ...both(s => [tube([[0.42, 1.08, s * 0.09], [0.58, 0.72, s * 0.09], [0.75, R, s * 0.09]], 0.026), tube([[-0.1, 0.42, s * 0.09], [-0.7, R, s * 0.09]], 0.024), tube([[0.4, 1.1, s * 0.06], [0.38, 1.17, s * 0.2], [0.27, 1.15, s * 0.38]], 0.016), box(0.1, 0.03, 0.12, 0.1, 0.4, s * 0.2), tube([[-0.3, 0.55, s * 0.1], [-0.52, 0.9, s * 0.1]], 0.03)]), tube([[0.16, 0.6, 0.12], [0.1, 0.36, 0.17], [-0.4, 0.4, 0.18], [-0.95, 0.52, 0.2]], 0.034)]);
  v.add(v.g, warm, [cylX(0.075, 0.075, 0.02, 0.6, 1.0, 0, 12)]); v.add(v.g, steel, [cylX(0.06, 0.09, 0.1, 0.5, 1.0, 0, 12)]); v.add(v.g, team, [...both(s => box(0.24, 0.16, 0.01, -0.62, 0.7, s * 0.285)), box(0.2, 0.012, 0.12, 0.8, 0.85, 0, -0.2)]);
  tyre(v, [[0.75, R], [-0.7, R]], R, [0], 0.13); if (man) v.g.add(man); return v; }
const cast2 = P => { const g = new THREE.CatmullRomCurve3(P.map(([x, y]) => new THREE.Vector3(x, y, 0))), q = new THREE.TubeGeometry(g, 10, 1, 12), a = q.attributes.position, n = q.attributes.normal; for (let i = 0; i <= 10; i++) { const k = i / 10 * (P.length - 1), j = Math.min(P.length - 2, k | 0), r = (P[j][2] + (P[j + 1][2] - P[j][2]) * (k - j)) * Math.sqrt(Math.sin(PI * Math.min(0.97, Math.max(0.03, i / 10)))); for (let m = 0; m <= 12; m++) { const e = i * 13 + m, c = g.getPointAt(i / 10); a.setXYZ(e, c.x + n.getX(e) * r, c.y + n.getY(e) * r, n.getZ(e) * r * 0.8); } } q.computeVertexNormals(); return strip(q); };

export function truck(p) { const v = new Veh(); v.wmat2 = p; const W = 1.12;
  v.add(v.g, p, [slab([[-2.6, -0.85], [2.75, -0.85], [2.75, 0.85], [-2.6, 0.85]], 0.55, [[-2.75, -W], [2.95, -W], [2.95, W], [-2.75, W]], 1.0),
    side([[1.15, 0.98], [1.15, 1.62], [2.75, 1.5], [3.0, 1.32], [3.0, 0.98]], 1.72, 0.03), side([[-1.35, 0.98], [-1.35, 2.2], [0.55, 2.24], [1.3, 1.58], [1.3, 0.98]], W * 2 - 0.12, 0.035),
    side([[-2.75, 0.98], [-2.75, 1.7], [-1.35, 1.86], [-1.35, 0.98]], W * 2 - 0.2, 0.03),
    ...both(s => [box(1.25, 0.09, 0.5, 1.95, 1.33, s * 0.98, -0.04), box(1.25, 0.09, 0.5, -1.85, 1.33, s * 0.98), box(0.16, 0.36, 0.09, 1.06, 1.88, s * 1.24), box(0.82, 0.86, 0.07, 0.42, 1.34, s * 1.1), box(0.82, 0.86, 0.07, -0.62, 1.34, s * 1.1)]), box(0.22, 0.28, 2.1, 3.05, 0.86)]);
  v.add(v.g, glass, [box(0.03, 0.62, 0.84, 0.97, 1.95, 0.48, 0.83), box(0.03, 0.62, 0.84, 0.97, 1.95, -0.48, 0.83), ...both(s => [box(0.62, 0.36, 0.03, 0.4, 1.95, s * 1.085), box(0.62, 0.36, 0.03, -0.62, 1.95, s * 1.085)])]);
  v.add(v.g, grille, [box(0.03, 0.3, 1.0, 3.02, 1.18), ...Array.from({ length: 6 }, (_, i) => box(0.04, 0.02, 0.9, 2.0 - i * 0.12, 1.6, 0))]); v.add(v.g, warm, both(s => box(0.03, 0.15, 0.24, 3.03, 1.18, s * 0.72)));
  v.add(v.g, steel, [...both(s => [tube([[3.0, 0.8, s * 0.7], [3.2, 0.95, s * 0.72], [3.18, 1.5, s * 0.72]], 0.035), tube([[-1.3, 0.62, s * 1.15], [0.9, 0.62, s * 1.15]], 0.04)]), tube([[3.18, 1.5, -0.72], [3.2, 1.52, 0], [3.18, 1.5, 0.72]], 0.035), aerial(-2.5, 1.7, 0.85), aerial(-2.5, 1.7, -0.85), cylZ(0.4, 0.24, -2.92, 1.3, 0.3, 20)]);
  v.add(v.g, canvas, [box(0.7, 0.3, 0.7, -2.1, 1.98, 0.4), roll(-2.1, 1.98, -0.45, 0.7, 0.17)]); v.add(v.g, team, [...both(s => box(0.6, 0.22, 0.02, -2.05, 1.5, s * 1.03)), box(0.7, 0.012, 1.2, 0.05, 2.262, 0)]);
  tyre(v, [[1.95, 0.52], [-1.85, 0.52]], 0.52, [-0.95, 0.95], 0.38);
  const t = v.gun(-0.35, 2.24); v.add(t, p, [cylY(0.5, 0.48, 0.1, 0, 0, 0, 26), ...both(s => box(0.75, 0.42, 0.05, 0.05, 0.32, s * 0.46, 0, 0, s * 0.12)), box(0.05, 0.5, 0.34, 0.45, 0.34, 0.3, 0.2), box(0.05, 0.5, 0.34, 0.45, 0.34, -0.3, 0.2)]); v.add(t, steel, [cylY(0.09, 0.07, 0.3, 0.1, 0.1, 0, 10), box(0.24, 0.16, 0.16, 0, 0.42, 0.2)]);
  v.add(v.barrel, steel, [box(0.6, 0.14, 0.12, -0.05), ...tubeGun([[0.25, 0.035], [1.2, 0.028], [1.21, 0.045], [1.34, 0.045]])]); v.add(v.barrel, canvas, [box(0.24, 0.16, 0.14, -0.02, -0.02, -0.16)]);
  return v.arm(-0.35, 2.24, 0.1, 0.42, 1.34, 5.9, 2.3, 2.7); }

// Road bridge: a concrete deck on piers with steel rails. l: length, w: width.
export function deck(l, w, p) { const b = new Bld(); b.add(conc, box(l, 0.7, w, 0, -0.35), ...both(s => box(l, 0.55, 0.35, 0, 0.2, s * (w / 2 - 0.18)))); b.add(steel, ...both(s => [box(l - 1, 0.6, 0.3, 0, -0.95, s * w * 0.3), ...Array.from({ length: Math.round(l / 2.2) }, (_, i, n = Math.round(l / 2.2)) => cylY(0.05, 0.05, 0.75, -l / 2 + (i + 0.5) * l / n, 0.45, s * (w / 2 - 0.18), 6)), tube([[-l / 2 + 0.3, 1.15, s * (w / 2 - 0.18)], [0, 1.15, s * (w / 2 - 0.18)], [l / 2 - 0.3, 1.15, s * (w / 2 - 0.18)]], 0.055)])); const n = Math.max(1, Math.round(l / 8)); for (let i = 0; i < n; i++) { const x = -l / 2 + (i + 0.5) * l / n; b.add(conc, box(1.0, 6.5, w * 0.72, x, -4.4, 0), box(1.4, 0.5, w * 0.85, x, -1.2, 0)); } b.add(dark, ...Array.from({ length: 3 }, (_, i) => box(0.12, 0.02, w - 1, -l / 2 + (i + 0.5) * l / 3, 0.01))); b.add(haz, ...both(s => both(k => box(0.5, 0.75, 0.4, k * (l / 2 - 0.25), 0.4, s * (w / 2 - 0.18))))); return b.done(); }
