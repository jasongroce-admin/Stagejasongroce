// Gold outcrop: broken quartz rock split by thick seams, with nuggets and loose lumps round its foot. This is what the aliens came for.
import * as THREE from 'three';
import { strip, paint } from '../tbg/vehicles.js';
import { Bld } from './army.js';
import { seeded, noise2 } from '../tbg/core.js';
const rock = paint(0x6f6a62, 0x57524a, 0.5, 0x544836, 0.92), quartz = new THREE.MeshStandardMaterial({ color: 0xcfc7b6, roughness: 0.4 });
const gold = new THREE.MeshStandardMaterial({ color: 0xffb727, roughness: 0.27, metalness: 0.72, emissive: 0x6a3c00, emissiveIntensity: 0.55 });
// A lump with flat broken faces.
const lump = (r, x, y, z, sy, k, rough = 0.34, d = 1) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r, q = 1 - rough / 2 + rough * noise2(X * 1.7 + k * 3.1 + 9, Z * 1.7 + Y * 2.3 + k + 9, 7); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * sy, p.getZ(i) * q); } g.computeVertexNormals(); return strip(g).rotateY(k * 1.3).translate(x, y, z); };
// The skin of a boulder along a crooked band, lifted a little: a seam of gold that follows the rock exactly.
const seam = (g, c, dir, o, w, k) => { const p = g.attributes.position.array, out = []; for (let i = 0; i < p.length; i += 9) { const x = (p[i] + p[i + 3] + p[i + 6]) / 3 - c[0], y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3 - c[1], z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3 - c[2]; if (y > -0.1 && Math.abs(x * dir[0] + y * dir[1] + z * dir[2] - o - 0.22 * Math.sin(k + x * 2.3 + z * 3.1)) < w) for (let j = 0; j < 9; j++) out.push(c[j % 3] + (p[i + j] - c[j % 3]) * 1.035); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); q.computeVertexNormals(); return strip(q); };
export function goldRock(seed = 1) { const b = new Bld(), r = seeded(seed * 7 + 2), M = [[0, 0.5, 0, 1.2, 1.2], [1.2, 0.3, 0.5, 0.85, 0.95], [-1.1, 0.3, 0.65, 0.9, 0.95], [-0.35, 0.25, -1.2, 0.9, 0.85], [1.0, 0.15, -0.95, 0.65, 0.8]];
  M.forEach(([x, y, z, R, h], i) => { const k = seed * 5 + i, g = lump(R, x, y, z, h, k, 0.4, 5); b.add(rock, g); const a = r() * 3.14; for (let s = 0; s < (i ? 1 : 2); s++) b.add(gold, seam(g, [x, y, z], [Math.cos(a + s * 1.4), 0.25, Math.sin(a + s * 1.4)], (r() - 0.5) * R * 0.4, 0.15 * R, k + s));
    for (let s = 0; s < (i ? 3 : 5); s++) { const t = r() * 6.28, q = 0.45 + r() * 0.45; b.add(gold, lump(0.2 + r() * 0.2, x + Math.cos(t) * R * q * 0.92, y + Math.sqrt(1 - q * q) * R * h * 0.82, z + Math.sin(t) * R * q * 0.92, 0.8, s + k * 2, 0.5)); } });
  for (let i = 0; i < 3; i++) { const a = i * 2.2 + seed; b.add(quartz, lump(0.3, Math.cos(a) * 0.95, 0.75 + r() * 0.3, Math.sin(a) * 0.95, 1.1, i, 0.5)); }
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, R = 1.7 + r() * 0.8, s = 0.09 + r() * 0.17; b.add(i % 3 ? gold : rock, lump(i % 3 ? s : s * 2, Math.cos(a) * R, s * 0.5, Math.sin(a) * R, 0.7, i, 0.5)); } return b.done(); }
