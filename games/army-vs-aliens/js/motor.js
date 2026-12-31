// The Army's vehicles, modelled in Blender and packed into one small file, vehicles/army.vhc (its README says how it was made).
// Only the right half of most shapes is stored. The left half, the wheels and the track links are laid out here,
// and one material paints everything, so a whole tank takes three draws.
import * as THREE from 'three';
import { coat, shadows } from './coat.js';
import { box, unzig as zig } from './crate.js';
import { expand, sizeable, match } from './shell.js';

let FILE = null, asked = null; const M4 = THREE.Matrix4;
/** Fetches the vehicles. */
export const garage = () => asked ||= box('../vehicles/army.vhc').then(f => { FILE = f; }, e => { asked = null; throw e; });
export const parked = key => !!FILE?.head.v[key];

// ---------- the material ----------
// kind of surface: colour, second colour, roughness, metal, how it is drawn (0 paint, 1 plain, 2 light, 3 glass), and how patchy
const LOOK = { canvas: [0x6e6748, 0x5a5238, .96, 0, 0, .5], wood: [0x7a5a34, 0x5e4124, .85, 0, 0, .5], steel: [0x34353a, 0x1f1f20, .5, .65, 1, 0], rubber: [0x1d1c1b, 0x35302a, .95, 0, 1, 0], glass: [0x0c1418, 0x66747c, .07, .2, 3, 0], grille: [0x0c0b0a, 0x1c1a17, .9, 0, 1, 0], warm: [0xffd9a0, 0, .4, 0, 2, 1.7], red: [0xff2a10, 0, .4, 0, 2, 1.6], track: [0x3b3733, 0x57432f, .6, .3, 0, .45], white: [0xc8c4b8, 0x8d897e, .5, 0, 1, 0], haz: [0xa87a1c, 0x8c6414, .6, 0, 0, .4], camo: [0x565a38, 0x343c25, .95, 0, 0, .52], skin: [0xa87858, 0x8a5c42, .6, 0, 1, 0], dark: [0x24231f, 0x171614, .8, 0, 1, 0],
  hull: [0x8f8c80, 0x6a675c, .45, .35, 0, .5], tech: [0x33383d, 0x6a6e70, .38, .75, 1, 0], gold: [0xe0a02c, 0xb87a18, .28, .85, 1, 0], glow: [0x1c8cff, 0, .4, 0, 2, 2] };
const TEAM = { p: [0x1d4f96, 0x1a4688, .6, 0, 0, .4], e: [0x9c241a, 0x861d15, .6, 0, 0, .4] };
const metal = ([c1, c2, camo, dirt, rough], side) => coat(FILE.head.kinds.map(k => { const [a, b, r, m, how, patch] = k === 'paint' ? [c1, c2, rough, .1, 0, camo] : k === 'team' ? TEAM[side] : k === 'glow' && side === 'e' ? [0xff3c10, 0, .4, 0, 2, 2] : LOOK[k] || LOOK.steel; return [a, b, r, m, how, patch, dirt]; }));

// ---------- laying out a vehicle ----------
const unzig = r => zig(FILE, r);
const shapes = new Map(), H = THREE.DataUtils.toHalfFloat;
function open(key) { if (shapes.has(key)) return shapes.get(key); const V = FILE.head.v[key], U = V.q / 1000, out = {}; for (const p of V.parts) {
    const d = unzig(p.p), n = d.length / 3, pos = new Int32Array(n * 3); for (let c = 0; c < 3; c++) for (let i = 0, v = 0; i < n; i++) pos[i * 3 + c] = v += d[c * n + i]; const tri = unzig(p.i); for (let i = 0, top = 0; i < tri.length; i++) { tri[i] = top - tri[i]; if (tri[i] === top) top++; }
    const kw = new Uint8Array(FILE.buf, FILE.at + p.k[0], p.k[1]), da = new Int8Array(FILE.buf, FILE.at + p.a[0], p.a[1]), ao = new Uint8Array(n); for (let i = 0, v = 0; i < n; i++) ao[i] = (v += da[i]) * 17; const l = unzig(p.l), T = l.length / 3, low = new Int32Array(l.length); for (let i = 0, v = 0; i < T; i++) { v += l[i]; low[i * 3] = v; low[i * 3 + 1] = v + l[T + i]; low[i * 3 + 2] = v + l[T + i] + l[T * 2 + i]; }
    const E = expand(pos, tri, kw), N = E.from.length, far = Uint16Array.from(sizeable(pos, tri, 200 / V.q).flatMap(t => [E.ix[t * 3], E.ix[t * 3 + 1], E.ix[t * 3 + 2]])), lowIx = match(pos, low, E); const wheel = /^w\d|link/.test(p.node); (out[p.node] ||= []).push({ m: p.m, N, P: Float32Array.from({ length: N * 3 }, (_, i) => pos[E.from[i / 3 | 0] * 3 + i % 3] * U), D: E.nor, K: E.mat, A: E.from.map(q => ao[q]), ix: [E.ix, wheel ? lowIx : far, lowIx] }); }
  shapes.set(key, out); return out; }

// Collects copies of shapes into one mesh with three levels of detail that share their corners.
class Heap { constructor(moves) { this.P = []; this.N = []; this.M = []; this.ix = [[], [], []]; this.moves = moves; this.W = []; this.Q = []; this.n = 0; }
  put(s, mat, flip, lift, aW, next, reach) { const e = mat.elements, o = this.n; for (let i = 0; i < s.N; i++) { const j = i * 3, x = s.P[j], y = s.P[j + 1], z = flip ? -s.P[j + 2] : s.P[j + 2], a = s.D[j], b = s.D[j + 1], c = flip ? -s.D[j + 2] : s.D[j + 2], k = s.K[i]; this.P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); const u = e[0] * a + e[4] * b + e[8] * c, v = e[1] * a + e[5] * b + e[9] * c, w = e[2] * a + e[6] * b + e[10] * c, l = 127 / (Math.hypot(u, v, w) || 1); this.N.push(u * l, v * l, w * l, 0); this.M.push(k & 127, s.A[i], k & 128 ? 255 : 0, lift);
      if (this.moves) { this.W.push(H(aW[0]), H(aW[1]), H(aW[2]), H(aW[3])); if (next) { const f = next.elements; this.Q.push(H(f[0] * x + f[4] * y + f[8] * z + f[12]), H(f[1] * x + f[5] * y + f[9] * z + f[13]), H(f[2] * x + f[6] * y + f[10] * z + f[14])); } else this.Q.push(0, 0, 0); } }
    s.ix.forEach((q, l) => { const t = this.ix[l]; for (let i = 0; i < q.length; i += 3) t.push(o + q[i], o + q[i + (flip ? 2 : 1)], o + q[i + (flip ? 1 : 2)]); }); this.n += s.N; }
  done() { const at = { position: new THREE.BufferAttribute(new Float32Array(this.P), 3), normal: new THREE.BufferAttribute(new Int8Array(this.N), 4, true), aM: new THREE.BufferAttribute(new Uint8Array(this.M), 4) }; if (this.moves) { at.aW = new THREE.Float16BufferAttribute(this.W, 4); at.aP1 = new THREE.Float16BufferAttribute(this.Q, 3); } const T = this.n < 65536 ? Uint16Array : Uint32Array;
    return this.ix.map(ix => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(new T(ix), 1)); return g; }); } }

const built = new Map(), I = new M4(), at = (x, y, z) => new M4().makeTranslation(x, y, z);
/** One vehicle in one side's colours, shaped like the models batch.js makes. skin: the arguments of paint(). */
export function vehicle(key, side, scale, skin, extra = '') { const V = FILE.head.v[key], nodes = ['hull', 'turret', 'barrel'], rest = [I]; if (V.nodes.turret) rest.push(at(...V.nodes.turret), at(...V.nodes.barrel || [0, 0, 0]).multiply(new M4().makeRotationZ(V.pitch || 0)));
  const id = key + extra; let L = built.get(id); if (!L) { const S = open(key); L = []; const still = rest.map(() => new Heap(false)), go = new Heap(true);
    nodes.forEach((n, k) => { if (still[k]) for (const s of [...(S[n] || []), ...(!k && extra && S[extra] || [])]) { const lift = k ? Math.round((V.nodes.turret[1] + (k > 1 ? V.nodes.barrel?.[1] || 0 : 0)) * 20) : 0; still[k].put(s, I, false, lift); if (s.m) still[k].put(s, I, true, lift); } });
    for (const w of V.wheels) for (const [x, y, z] of w.at) for (const f of z && !w.one ? [0, 1] : [0]) for (const s of S[w.n]) go.put(s, at(x, y, f ? -z : z), !!f, 0, [x, y, w.r, 1]);
    if (V.links) { const { at: A, z, k, len } = V.links, n = A.length / 3, where = (i, s) => { i = i % n * 3; return new M4().makeRotationZ(A[i + 2] / 1000).scale(new THREE.Vector3(k * 1.02, 1, 1)).setPosition(A[i] / 1000, A[i + 1] / 1000, s * z); }; for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (const q of S.link) go.put(q, where(i, s), false, 0, [0, 0, len / n, 2], where(i + 1, s)); }
    still.forEach((h, k) => h.n && L.push({ node: k, lod: h.done(), mode: 'still' })); if (go.n) L.push({ node: 0, lod: go.done(), mode: 'roll' }); built.set(id, L); }
  const mat = metal(skin, side), parts = L.map(({ node, lod: [g, far, low], mode }) => ({ node, mat, g, far, low, mode, shared: true }));
  const dark = L.dark ||= shadows(L, rest.length);
  return { kind: 'rigid', scale: scale * (V.grow || 1), rest, parts, dark, mode: 'roll', muzzle: null }; }
