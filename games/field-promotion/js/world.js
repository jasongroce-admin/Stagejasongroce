// Battlefield: height map, ground, water, scenery, path grid and fog of war.
import * as THREE from 'three';
import { THEMES } from './data.js';
import { treeGeo, houseGeo, hedgeGeo, hedgehogGeo, rubbleGeo, grassGeo, mix } from './models.js';

export const SIZE = 256, HALF = 128, CELL = 2, N = SIZE / CELL;

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6; }; }
function makeNoise(r) {
  const P = 64, g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[((y % P + P) % P) * P + ((x % P + P) % P)];
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
  return (x, y, oct = 4) => { let a = 0, f = 1, amp = 1, t = 0; for (let i = 0; i < oct; i++) { a += n(x * f, y * f) * amp; t += amp; f *= 2.03; amp *= 0.5; } return a / t; };
}

// Art style. The comic look swaps every lit material for a flat toon one; the post pass in comic.js adds the ink.
// The realistic look is the normal one since December 2026 (see GRAPHICS-LOG.md). It is drawn by js/real/ and never comes here.
export const look = { comic: (() => { try { return localStorage.getItem('fieldPromotion.look2') === 'comic'; } catch (e) { return false; } })() };
let _grad = null;
function gradient() { if (_grad) return _grad; const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 220, 220, 220, 255, 255, 255, 255, 255]); _grad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true; return _grad; }
export function surf(p = {}) { if (!look.comic) return new THREE.MeshStandardMaterial(p); const q = { ...p }; delete q.roughness; delete q.metalness; delete q.flatShading; delete q.normalScale; if (q.normalMap) delete q.normalMap; q.gradientMap = gradient(); return new THREE.MeshToonMaterial(q); }

// Fog of war shader patch for any standard material (terrain, scenery, instanced or not).
export const fogUniforms = { fpFog: { value: null }, fpOn: { value: 1 } };
export function patchFog(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.fpFog = fogUniforms.fpFog; sh.uniforms.fpOn = fogUniforms.fpOn;
    sh.vertexShader = 'varying vec2 vFpUV;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 fpW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        fpW = instanceMatrix * fpW;
      #endif
      fpW = modelMatrix * fpW; vFpUV = (fpW.xz + ${HALF.toFixed(1)}) / ${SIZE.toFixed(1)};`);
    sh.fragmentShader = 'uniform sampler2D fpFog; uniform float fpOn; varying vec2 vFpUV;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (fpOn > 0.5) { vec2 f = texture2D(fpFog, vFpUV).rg; float k = mix(0.3, mix(0.55, 1.0, f.r), f.g); gl_FragColor.rgb *= k; gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.05,0.06,0.07), (1.0 - f.g) * 0.35); }`);
  };
  mat.customProgramCacheKey = () => 'fpfog';
  return mat;
}

export class World {
  constructor(battle, seed, playerAttacks) {
    this.b = battle; this.theme = THEMES[battle.theme] || THEMES.steppe; this.r = rng(seed); this.noise = makeNoise(this.r);
    this.playerAttacks = playerAttacks;
    this.grid = new Uint8Array(N * N); this.occ = new Uint16Array(N * N);
    this.H = new Float32Array((N + 1) * (N + 1));
    this.seaSouth = this.theme.sea && (battle.beach || battle.island) ? (playerAttacks ? 1 : -1) : 0; // which edge the sea is on (+1 south / player side)
    this.river = battle.id === 'bzura' || battle.id === 'sedan' || battle.id === 'budapest';
    this.pBase = new THREE.Vector3(0, 0, 92); this.eBase = new THREE.Vector3(0, 0, -92);
    if (this.seaSouth === 1) this.pBase.z = 88; if (this.seaSouth === -1) this.eBase.z = -88;
    this.road = []; this.makeRoad(); this.heights(); this.blockStatic();
    this.spots = this.placeSpots(); this.trees = this.genTrees();
    this.fogData = new Uint8Array(N * N * 4); this.seen = new Uint8Array(N * N); this.vis = new Uint8Array(N * N);
  }
  makeRoad() { const r = this.r; let x = this.pBase.x, z = this.pBase.z; const pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; z = this.pBase.z + (this.eBase.z - this.pBase.z) * t; x = Math.sin(t * Math.PI * 2 + r() * 0.6) * 22 * Math.sin(t * Math.PI); pts.push(new THREE.Vector2(x, z)); }
    this.road = pts; }
  roadDist(x, z) { let d = 1e9; for (let i = 0; i < this.road.length - 1; i++) { const a = this.road[i], b = this.road[i + 1], dx = b.x - a.x, dz = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz))); const ex = a.x + dx * t - x, ez = a.y + dz * t - z; d = Math.min(d, ex * ex + ez * ez); } return Math.sqrt(d); }
  rawH(x, z) {
    const th = this.theme, n = this.noise; let h = (n(x / 60 + 7, z / 60 + 3) - 0.5) * 14 + (n(x / 18, z / 18, 3) - 0.5) * 3;
    if (th.mountain) { const d = Math.hypot(x - 25, z + 40); h += Math.max(0, 34 - d * 0.55) + (n(x / 30, z / 30) - 0.4) * 16; }
    if (th.desert) h = (n(x / 45, z / 30) - 0.5) * 9 + Math.sin(x / 17 + n(x / 40, z / 40) * 4) * 1.5;
    if (th.city) h *= 0.35; if (th.snow) h *= 1.1;
    if (this.seaSouth) { const s = this.seaSouth, edge = s * z; // distance toward the sea edge
      if (th.bluffs) h += edge < 52 ? 9 : edge < 68 ? 9 - (edge - 52) / 16 * 9 : 0;
      if (edge > 100) h = Math.min(h, -2.5 - (edge - 100) * 0.35); else if (edge > 74) h = Math.min(h, 1.2 - (edge - 74) * 0.12); }
    if (this.river) { const rz = 4 + Math.sin(x / 30) * 10, d = Math.abs(z - rz); if (d < 9) { const bridge = [-70, 0, 66].some(bx => Math.abs(x - bx) < 6); h = bridge ? Math.min(h, 0.6) : Math.min(h, -2.2 + d * 0.2); } }
    if (!this.seaSouth && !this.river && h < 0) h *= 0.12; // no lakes on dry maps
    // flatten the two bases and the road
    for (const b of [this.pBase, this.eBase]) { const d = Math.hypot(x - b.x, z - b.z); if (d < 42) { const t = Math.min(1, Math.max(0, (d - 26) / 16)); h = h * t + (this.baseH ?? 1) * (1 - t); } }
    const rd = this.roadDist(x, z); if (rd < 7) h = h * (rd / 7) + Math.min(h, 3) * (1 - rd / 7);
    return h;
  }
  heights() { this.baseH = 1; const s = N + 1; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.H[j * s + i] = this.rawH(i * CELL - HALF, j * CELL - HALF); }
  h(x, z) { const fx = Math.max(0, Math.min(N - 0.001, (x + HALF) / CELL)), fz = Math.max(0, Math.min(N - 0.001, (z + HALF) / CELL)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, s = N + 1, H = this.H;
    return (H[j * s + i] * (1 - u) + H[j * s + i + 1] * u) * (1 - v) + (H[(j + 1) * s + i] * (1 - u) + H[(j + 1) * s + i + 1] * u) * v; }
  normalAt(x, z) { const e = 1; return new THREE.Vector3(this.h(x - e, z) - this.h(x + e, z), 2 * e, this.h(x, z - e) - this.h(x, z + e)).normalize(); }
  water(x, z) { return this.h(x, z) < -0.6; }
  cellOf(x, z) { return [Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / CELL))), Math.max(0, Math.min(N - 1, Math.floor((z + HALF) / CELL)))]; }
  blocked(cx, cz) { return cx < 0 || cz < 0 || cx >= N || cz >= N || this.grid[cz * N + cx] > 0 || this.occ[cz * N + cx] > 0; }
  blockStatic() { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL - HALF + 1, z = j * CELL - HALF + 1, h = this.h(x, z);
    const sl = Math.max(Math.abs(this.h(x + 1, z) - this.h(x - 1, z)), Math.abs(this.h(x, z + 1) - this.h(x, z - 1))) / 2;
    if (h < -0.9 || sl > 0.9 || i === 0 || j === 0 || i === N - 1 || j === N - 1) this.grid[j * N + i] = 1; } }
  // Footprint add/remove for buildings (val +1 / -1).
  footprint(x, z, size, val) { const r = size / 2; const [a, b] = this.cellOf(x - r + 0.5, z - r + 0.5), [c, d] = this.cellOf(x + r - 0.5, z + r - 0.5);
    for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) this.occ[j * N + i] = Math.max(0, this.occ[j * N + i] + val); }
  canPlace(x, z, size) { const r = size / 2; const [a, b] = this.cellOf(x - r, z - r), [c, d] = this.cellOf(x + r, z + r); let lo = 1e9, hi = -1e9;
    for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) { if (this.grid[j * N + i] || this.occ[j * N + i]) return false; const hh = this.H[j * (N + 1) + i]; lo = Math.min(lo, hh); hi = Math.max(hi, hh); }
    return hi - lo < 3.2 && Math.abs(x) < HALF - r - 4 && Math.abs(z) < HALF - r - 4; }
  freeNear(x, z, rad = 30) { let [cx, cz] = this.cellOf(x, z); for (let r = 0; r < rad; r++) for (let k = 0; k < 8 * Math.max(1, r); k++) { const a = k / (8 * Math.max(1, r)) * Math.PI * 2, i = Math.round(cx + Math.cos(a) * r), j = Math.round(cz + Math.sin(a) * r); if (!this.blocked(i, j)) return new THREE.Vector3(i * CELL - HALF + 1, 0, j * CELL - HALF + 1); } return new THREE.Vector3(x, 0, z); }
  // A* over the grid with 8 neighbours, then string-pulling by line of sight.
  findPath(ax, az, bx, bz, maxIter = 9000) {
    let [sx, sz] = this.cellOf(ax, az), [tx, tz] = this.cellOf(bx, bz);
    if (this.blocked(tx, tz)) { const f = this.freeNear(bx, bz, 12); [tx, tz] = this.cellOf(f.x, f.z); }
    if (this.blocked(sx, sz)) { const f = this.freeNear(ax, az, 6); [sx, sz] = this.cellOf(f.x, f.z); }
    if (this.lineFree(sx, sz, tx, tz)) return [new THREE.Vector3(tx * CELL - HALF + 1, 0, tz * CELL - HALF + 1)];
    const start = sz * N + sx, goal = tz * N + tx, g = this._g || (this._g = new Float32Array(N * N)), came = this._c || (this._c = new Int32Array(N * N)), stamp = this._s || (this._s = new Uint32Array(N * N));
    this._st = (this._st || 0) + 1; const st = this._st; const heap = []; const hv = (i) => { const x = i % N, z = (i / N) | 0, dx = Math.abs(x - tx), dz = Math.abs(z - tz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    stamp[start] = st; g[start] = 0; came[start] = -1; push(start, hv(start)); let best = start, bestH = hv(start), it = 0;
    const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (heap.length && it++ < maxIter) { const [, cur] = pop(); if (cur === goal) { best = cur; break; }
      const cx = cur % N, cz = (cur / N) | 0;
      for (const [dx, dz, c] of D) { const nx = cx + dx, nz = cz + dz; if (this.blocked(nx, nz)) continue; if (dx && dz && (this.blocked(cx + dx, cz) || this.blocked(cx, cz + dz))) continue;
        const ni = nz * N + nx, ng = g[cur] + c; if (stamp[ni] === st && g[ni] <= ng) continue; stamp[ni] = st; g[ni] = ng; came[ni] = cur; const hh = hv(ni); if (hh < bestH) { bestH = hh; best = ni; } push(ni, ng + hh * 1.05); } }
    const cells = []; for (let c = best; c !== -1 && cells.length < 4000; c = came[c]) cells.push(c); cells.reverse();
    const out = []; let anchor = cells[0];
    for (let k = 1; k < cells.length; k++) { const a = anchor, c = cells[k]; if (!this.lineFree(a % N, (a / N) | 0, c % N, (c / N) | 0)) { anchor = cells[k - 1]; out.push(anchor); } }
    out.push(cells[cells.length - 1]);
    return out.map(c => new THREE.Vector3((c % N) * CELL - HALF + 1, 0, ((c / N) | 0) * CELL - HALF + 1));
  }
  lineFree(x0, z0, x1, z1) { const dx = Math.abs(x1 - x0), dz = Math.abs(z1 - z0), sx = x0 < x1 ? 1 : -1, sz = z0 < z1 ? 1 : -1; let e = dx - dz, x = x0, z = z0, n = 0;
    while (n++ < 400) { if (this.blocked(x, z)) return false; if (x === x1 && z === z1) return true; const e2 = 2 * e; if (e2 > -dz) { e -= dz; x += sx; if (this.blocked(x, z)) return false; } if (e2 < dx) { e += dx; z += sz; } } return true; }
  placeSpots() {
    const r = this.r, out = { ammo: [], fuel: [], loot: [], scenery: [] };
    const ok = (x, z, clear = 8) => { if (Math.abs(x) > 112 || Math.abs(z) > 112) return false; for (let a = 0; a < 6; a++) { const xx = x + Math.cos(a) * clear, zz = z + Math.sin(a) * clear; if (this.water(xx, zz)) return false; const [i, j] = this.cellOf(xx, zz); if (this.grid[j * N + i]) return false; } return true; };
    const pick = (cx, cz, rad, clear) => { for (let t = 0; t < 60; t++) { const a = r() * 6.283, d = rad * Math.sqrt(r()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (ok(x, z, clear)) return new THREE.Vector3(x, 0, z); } return this.freeNear(cx, cz); };
    const sgn = Math.sign(this.pBase.z);
    out.ammo.push(pick(this.pBase.x - 34, this.pBase.z - sgn * 8, 10, 6), pick(this.eBase.x + 34, this.eBase.z + sgn * 8, 10, 6), pick(-70, 20, 24, 6), pick(70, -20, 24, 6), pick(-40, -45, 18, 6), pick(40, 45, 18, 6));
    out.fuel.push(pick(this.pBase.x + 36, this.pBase.z - sgn * 14, 10, 6), pick(this.eBase.x - 36, this.eBase.z + sgn * 14, 10, 6), pick(-90, -10, 20, 6), pick(90, 10, 20, 6));
    for (let i = 0; i < 7; i++) out.loot.push(pick((r() - 0.5) * 170, (r() - 0.5) * 110, 20, 2));
    return out;
  }
  genTrees() { const th = this.theme, r = rng(this.b.id.length * 53 + 5), out = [], n = th.treeN;
    const ok = (x, z) => !this.nearSpots(x, z, 4) && !this.water(x, z) && this.h(x, z) > 0.4 && Math.abs(x) < 120 && Math.abs(z) < 120;
    // clumps everywhere, plus two woods near each base so engineers have timber close by
    const clumps = []; for (let k = 0; k < n; k++) clumps.push([(r() - 0.5) * 240, (r() - 0.5) * 240, th.jungle ? 5 : 3]);
    for (const b of [this.pBase, this.eBase]) for (const sx of [-1, 1]) clumps.push([b.x + sx * (46 + r() * 10), b.z + (r() - 0.5) * 20, 14]);
    for (const [cx, cz, cnt] of clumps) for (let j = 0; j < cnt; j++) { const x = cx + (r() - 0.5) * (cnt > 6 ? 22 : 16), z = cz + (r() - 0.5) * (cnt > 6 ? 22 : 16); if (ok(x, z)) { const t = { x, z, ry: r() * 6.28, s: 0.8 + r() * 0.5, i: out.length }; out.push(t); const [ci, cj] = this.cellOf(x, z); if (th.jungle || th.trees === 'pine') { this.grid[cj * N + ci] = 2; t.cell = cj * N + ci; } } }
    return out; }
  cutTree(t) { this.art?.cut(t.i); if (t.cell != null && this.grid[t.cell] === 2) this.grid[t.cell] = 0; if (this.treeMesh) { this.treeMat.makeScale(0, 0, 0); this.treeMesh.setMatrixAt(t.i, this.treeMat); this.treeMesh.instanceMatrix.needsUpdate = true; } }
  nearSpots(x, z, d) { const s = this.spots; for (const p of [this.pBase, this.eBase]) if (Math.hypot(x - p.x, z - p.z) < 40 + d) return true; for (const p of [...s.ammo, ...s.fuel]) if (Math.hypot(x - p.x, z - p.z) < 9 + d) return true; return this.roadDist(x, z) < 6 + d; }

  // -------- visuals --------
  build(scene, quality = 1) {
    const th = this.theme, r = rng(this.b.id.length * 977 + 13), s = N + 1;
    if (this.art) { this.scatter(scene, r, quality); return this.art.ground; } // the realistic look brings its own land
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), c2 = new THREE.Color();
    const g0 = new THREE.Color(th.ground[0]), g1 = new THREE.Color(th.ground[1]), g2 = new THREE.Color(th.ground[2]), sand = new THREE.Color(th.sand || 0xc8b98c), road = new THREE.Color(th.snow ? 0xb8b4a8 : th.desert ? 0xb08a5a : 0x7a6a4e), mud = new THREE.Color(0x5a4a38);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = this.h(x, z); pos.setY(i, h);
      const n1 = this.noise(x / 25, z / 25, 3), n2 = this.noise(x / 6 + 50, z / 6, 2);
      c.copy(g0).lerp(g1, n1); c.lerp(g2, Math.max(0, n2 - 0.55) * 1.6);
      const sl = Math.abs(this.h(x + 1.5, z) - this.h(x - 1.5, z)) + Math.abs(this.h(x, z + 1.5) - this.h(x, z - 1.5));
      if (sl > 1.4) c.lerp(c2.set(th.snow ? 0x8a8a84 : 0x7a6e5a), Math.min(1, (sl - 1.4) / 2));
      if (this.seaSouth && h < 2.2) c.lerp(sand, Math.min(1, (2.2 - h) / 1.6));
      if (this.river && h < 0.3) c.lerp(mud, 0.7);
      const rd = this.roadDist(x, z); if (rd < 4.5) c.lerp(road, (1 - rd / 4.5) * 0.8);
      for (const b of [this.pBase, this.eBase]) { const d = Math.hypot(x - b.x, z - b.z); if (d < 30) c.lerp(road, (1 - d / 30) * 0.35); }
      if (th.fields && !this.nearSpots(x, z, 0)) { const fx = Math.floor((x + 300) / 26), fz = Math.floor((z + 300) / 18); const k = (fx * 7 + fz * 13) % 5; if (k < 2) c.lerp(c2.set(k ? 0xb4a04a : 0x8a9a3a), 0.45); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const detail = this.detailTex(); detail.repeat.set(48, 48);
    const mat = patchFog(surf({ vertexColors: true, map: detail, roughness: th.snow ? 0.85 : 0.96, metalness: 0 }));
    const ground = new THREE.Mesh(geo, mat); ground.receiveShadow = true; ground.name = 'ground'; scene.add(ground);
    // skirt so the edge of the map does not look cut off
    const skirt = this.seaSouth ? null : new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 6, SIZE * 6).rotateX(-Math.PI / 2), surf({ color: mix(th.ground[0], th.fog, 0.4), roughness: 1 })); if (skirt) { skirt.position.y = -3; scene.add(skirt); }
    if (this.seaSouth || this.river) {
      const wt = this.waterTex(); wt.repeat.set(30, 30);
      const wm = surf({ color: this.river ? 0x3a4a44 : 0x2c4a5a, roughness: 0.18, metalness: 0.1, normalMap: wt, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity: 0.88 });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 6, SIZE * 6).rotateX(-Math.PI / 2), wm); water.position.y = -0.7; water.name = 'water'; scene.add(water); this.waterMesh = water;
    }
    this.scatter(scene, r, quality);
    return ground;
  }
  detailTex() { if (typeof document === 'undefined') return null; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), img = x.createImageData(256, 256), rr = rng(7);
    const cm = look.comic; for (let i = 0; i < 256 * 256; i++) { const v = cm ? 236 + rr() * 19 : 205 + rr() * 50 - (rr() < 0.04 ? 60 : 0); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0); x.globalAlpha = cm ? 0.1 : 0.15; for (let i = 0; i < (cm ? 120 : 300); i++) { x.fillStyle = rr() < 0.5 ? '#000' : '#fff'; x.beginPath(); x.arc(rr() * 256, rr() * 256, 2 + rr() * 8, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  waterTex() { if (typeof document === 'undefined') return null; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), img = x.createImageData(128, 128), nz = makeNoise(rng(3));
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const a = nz(i / 16, j / 16, 3), b = nz(i / 16 + 0.08, j / 16, 3), c = nz(i / 16, j / 16 + 0.08, 3), k = (j * 128 + i) * 4; img.data[k] = 128 + (a - b) * 900; img.data[k + 1] = 128 + (a - c) * 900; img.data[k + 2] = 255; img.data[k + 3] = 255; }
    x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  scatter(scene, r, quality) {
    const th = this.theme, inst = (kind, make, list, mat, shadow = true) => { if (!list.length) return null; if (this.art) return this.art.place(kind, list, r); const geo = make(), m = new THREE.InstancedMesh(geo, mat, list.length); const d = new THREE.Object3D();
      list.forEach((p, i) => { d.position.set(p.x, this.h(p.x, p.z) - 0.1, p.z); d.rotation.set(0, p.ry ?? r() * 6.28, 0); d.scale.setScalar(p.s ?? (0.8 + r() * 0.5)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
      m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
    const mat = patchFog(surf({ vertexColors: true, roughness: 0.9, flatShading: false }));
    const free = (x, z, d) => !this.nearSpots(x, z, d) && !this.water(x, z) && this.h(x, z) > 0.4;
    const block = (x, z, rad) => { const [a, b] = this.cellOf(x - rad, z - rad), [c, d] = this.cellOf(x + rad, z + rad); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) this.grid[j * N + i] = 2; };
    // trees, in clumps
    this.treeMesh = inst('trees', () => treeGeo(th.trees), this.trees, mat); if (this.art) this.treeMesh = null; this.treeMat = new THREE.Matrix4();
    // ground clutter: grass tufts and stones, thinned on low quality
    if (!th.snow) { const gr = [], rk = [], n2 = quality < 1 ? 900 : 2200; for (let k = 0; k < n2; k++) { const x = (r() - 0.5) * 250, z = (r() - 0.5) * 250; if (this.water(x, z) || this.roadDist(x, z) < 3) continue; (r() < (th.desert || th.city ? 0.6 : 0.12) ? rk : gr).push({ x, z, s: 0.7 + r() * 0.8 }); }
      inst('grass', () => grassGeo(th.desert ? 'dry' : 'grass'), gr, mat, false); inst('rocks', () => grassGeo('rock'), rk, mat, false); }
    else if (this.art) this.art.place('grass', [{}], () => 0);
    // distant hills on the horizon so the world does not end at the map edge
    if (!this.art) { const hills = new THREE.Group(), hm = surf({ color: mix(th.ground[0], th.fog, 0.55), roughness: 1, flatShading: true }); for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, d = 330 + r() * 90; const m = new THREE.Mesh(new THREE.ConeGeometry(60 + r() * 70, 25 + r() * 45, 6), hm); m.position.set(Math.cos(a) * d, -4, Math.sin(a) * d); hills.add(m); } if (!this.seaSouth) scene.add(hills); }
    if (th.jungle || th.trees === 'palm') { const sc = []; for (let k = 0; k < 160; k++) { const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240; if (free(x, z, 2)) sc.push({ x, z }); } inst('scrub', () => treeGeo('scrub'), sc, mat, false); }
    // houses and ruins
    const houses = []; const hk = th.houses;
    if (hk === 'city') { for (let gx = -5; gx <= 5; gx++) for (let gz = -4; gz <= 4; gz++) { const x = gx * 20 + (r() - 0.5) * 3, z = gz * 20 + (r() - 0.5) * 3; if (r() < 0.62 && free(x, z, 8)) houses.push({ x, z, ry: (r() < 0.5 ? 0 : Math.PI / 2), s: 1, i: houses.length }); } }
    else if (hk !== 'none') { const villages = [[-60, 5], [65, -10], [0, -30], [-20, 40]]; for (const [vx, vz] of villages) for (let j = 0; j < 6; j++) { const x = vx + (r() - 0.5) * 34, z = vz + (r() - 0.5) * 26; if (free(x, z, 6)) houses.push({ x, z, ry: r() * 6.28, s: 1, i: houses.length }); } }
    const byKind = [[], [], [], []]; houses.forEach(h => byKind[h.i % 4].push(h));
    byKind.forEach((list, i) => { inst('house' + i, () => houseGeo(hk === 'none' ? 'village' : hk, i), list, mat); list.forEach(h => block(h.x, h.z, hk === 'city' ? 4.5 : 3.2)); });
    this.houses = houses;
    if (th.city) { const rub = []; for (let k = 0; k < 90; k++) { const x = (r() - 0.5) * 220, z = (r() - 0.5) * 200; if (free(x, z, 3)) rub.push({ x, z }); } inst('rubble', () => rubbleGeo(), rub, mat); }
    if (th.hedges) { const hed = []; for (let row = -3; row <= 3; row++) { const z = row * 26 + 6; for (let x = -118; x < 118; x += 4.2) { if (((x + 300) / 4.2 | 0) % 9 < 2) continue; if (free(x, z, 3)) { hed.push({ x, z, ry: 0, s: 1 }); block(x, z, 1.6); } } } inst('hedges', () => hedgeGeo(), hed, mat); }
    if (th.obstacles && this.seaSouth) { const ob = []; for (let k = 0; k < 70; k++) { const x = (r() - 0.5) * 230, edge = 76 + r() * 20, z = edge * this.seaSouth; if (this.h(x, z) > -0.5 && Math.abs(x - this.pBase.x) > 12) ob.push({ x, z, s: 1 }); } inst('traps', () => hedgehogGeo(), ob, mat); }
    if (this.river) { const br = []; for (const bx of [-70, 0, 66]) { const rz = 4 + Math.sin(bx / 30) * 10; br.push({ x: bx, z: rz, ry: 0, s: 1 }); } if (this.art) { this.art.place('bridges', br, r); return; } const k = new THREE.BoxGeometry(10, 0.5, 20); const bm = new THREE.InstancedMesh(k, patchFog(surf({ color: 0x6a5a48, roughness: 0.9 })), br.length); const d = new THREE.Object3D(); br.forEach((b, i) => { d.position.set(b.x, 0.5, b.z); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); }); bm.receiveShadow = true; scene.add(bm); }
  }
  // fog of war: units = [{x,z,sight}] for the player side. Also records explored cells.
  updateFog(viewers) {
    const vis = this.vis; vis.fill(0);
    for (const v of viewers) { const [cx, cz] = this.cellOf(v.x, v.z), rr = Math.ceil(v.sight / CELL), r2 = rr * rr;
      for (let j = -rr; j <= rr; j++) { const z = cz + j; if (z < 0 || z >= N) continue; for (let i = -rr; i <= rr; i++) { const x = cx + i; if (x < 0 || x >= N || i * i + j * j > r2) continue; vis[z * N + x] = 1; this.seen[z * N + x] = 1; } } }
    const d = this.fogData; for (let k = 0; k < N * N; k++) { d[k * 4] = vis[k] * 255; d[k * 4 + 1] = this.seen[k] * 255; }
    if (this.fogTex) this.fogTex.needsUpdate = true;
  }
  visible(x, z) { const [i, j] = this.cellOf(x, z); return this.vis[j * N + i] === 1; }
  explored(x, z) { const [i, j] = this.cellOf(x, z); return this.seen[j * N + i] === 1; }
  makeFogTex() { const t = new THREE.DataTexture(this.fogData, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.fogTex = t; fogUniforms.fpFog.value = t; return t; }
}
