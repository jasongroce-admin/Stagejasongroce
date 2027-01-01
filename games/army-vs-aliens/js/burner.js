// The Flame Trooper: the rifleman's body and moves with other kit. His gun, tanks and mask come from arsenal/seven.vhc.
import * as THREE from 'three';
import { GOT } from './men.js';
import { kit } from './arsenal.js';
const HUE = { green: [0x50573a], steel: [0x55585a], brass: [0x9a7428], dark: [0x17181a], flame: [0xffa030], rubber: [0x1c1c1e], tankred: [0x8c3a1c], canvas: [0x5c5238], haz: [0xc8921e], lens: [0x0b1014] }, WEAR = [0x5c4a38, 0x3a2e24, 0x241e1a, 0x7c6448].map(c => new THREE.Color(c)); // scorched brown
export function enlist() { const M = GOT.rifle, K = kit('flamer'); if (!M || !K || GOT.flamer) return; const a = M.at, n = M.n, J = a.aB.array, P = a.position.array, HAND = 55, BACK = 2, FACE = 5; // bones: the rifle's own, the chest and the head
  const off = new Uint8Array(n); for (let i = 0; i < n; i++) off[i] = J[i * 4] === HAND || J[i * 4] === BACK && P[i * 3 + 2] < -0.145 && a.aK.array[i * 4] !== 1 ? 1 : 0; // he leaves the rifle and the rucksack behind
  const add = K.parts.map((s, k) => ({ ...s, bone: [HAND, BACK, FACE][k] })), N = n + add.reduce((t, s) => t + s.n, 0), at = {}; for (const k in a) { const q = a[k], b = new q.array.constructor(N * q.itemSize); b.set(q.array); at[k] = new THREE.BufferAttribute(b, q.itemSize, q.normalized); }
  const col = new Uint8Array(N * 4); col.set(M.col); const more = [[], [], [], []]; let o = n; const C = new THREE.Color();
  for (const s of add) { for (let i = 0; i < s.n; i++) { const j = o + i; at.position.array.set(s.pos.subarray(i * 3, i * 3 + 3), j * 3); at.normal.array.set(s.nor.subarray(i * 3, i * 3 + 3), j * 4); at.aB.array.set([s.bone, 0, 0, 0], j * 4); at.aS.array.set([255, 0, 0, 0], j * 4); at.aK.array.set([0, s.ao[i], s.edge[i], s.bone === HAND ? 255 : 0], j * 4); C.set(HUE[s.look[i]][0]); col.set([C.r, C.g, C.b].map(v => Math.round(Math.sqrt(v) * 255)), j * 4); } [0, 0, 1, 2].forEach((l, d) => { for (const i of s.ix[l]) more[d].push(o + i); }); o += s.n; }
  const ix = M.ix.map((q, d) => { const t = []; for (let i = 0; i < q.array.length; i += 3) { const [x, y, z] = [q.array[i], q.array[i + 1], q.array[i + 2]]; if (!(off[x] && off[y] && off[z])) t.push(x, y, z); } return new THREE.BufferAttribute(new (N < 65536 ? Uint16Array : Uint32Array)([...t, ...more[Math.min(d, 3)]]), 1); });
  GOT.flamer = { ...M, key: 'flamer', n: N, at, col, ix, mat: null, code: null, camo: WEAR }; }
