// Tile map: terrain, rivers with bridges, forests, resource spots, path finding and fog of war.
export const T = { GRASS: 0, DIRT: 1, WATER: 2, BRIDGE: 3, ROAD: 4, ROCK: 5, SAND: 6 };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function noise2(r) { const N = 64, g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[((y % N + N) % N) * N + ((x % N + N) % N)], sm = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; }

export class Map {
  constructor(n, seed, opt = {}) {
    this.n = n; this.seed = seed; const r = this.r = rng(seed * 7919 + 13), N = n;
    this.t = new Uint8Array(N * N); this.v = new Uint8Array(N * N); // terrain and a variant number for looks
    this.block = new Uint8Array(N * N);   // 1 = building, 2 = tree, 3 = resource node, 4 = wall (set by the game)
    this.occ = new Int32Array(N * N).fill(-1); // id of what blocks a tile
    const nz = noise2(r), nz2 = noise2(r);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; this.v[i] = (r() * 255) | 0; const k = nz(x / 7, y / 7); if (k > 0.72) this.t[i] = T.DIRT; }
    // bases: player bottom-left, enemy top-right
    this.pBase = { x: Math.round(N * 0.18), y: Math.round(N * 0.8) }; this.eBase = { x: Math.round(N * 0.8), y: Math.round(N * 0.2) };
    // river across the map, from one edge to the other, with bridges where the road crosses
    this.bridges = [];
    if (opt.river !== false) { const vert = r() < 0.5; let p = N * (0.4 + r() * 0.2); const path = [];
      for (let s = 0; s < N; s++) { p += (r() - 0.5) * 1.2 + (N / 2 - p) * 0.02; path.push(p); }
      for (let s = 0; s < N; s++) { const c = path[s], w = 0.9 + nz2(s / 9, 3) * 1.3; for (let o = Math.floor(c - w); o <= Math.ceil(c + w); o++) { const x = vert ? o : s, y = vert ? s : o; if (x < 0 || y < 0 || x >= N || y >= N) continue; this.t[y * N + x] = Math.abs(o - c) <= w ? T.WATER : this.t[y * N + x]; } }
      for (let s = 0; s < N; s++) { const c = path[s]; for (let o = Math.floor(c - 5); o <= Math.ceil(c + 5); o++) { const x = vert ? o : s, y = vert ? s : o; if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x; if (this.t[i] !== T.WATER && this.near(x, y, T.WATER, 1)) this.t[i] = T.SAND; } }
      // three bridges, spread along the river
      for (const f of [0.2, 0.5, 0.8]) { const s = Math.round(N * f + (r() - 0.5) * N * 0.06); const c = Math.round(path[s]); const bw = 2; const b = { tiles: [] };
        for (let o = c - 7; o <= c + 7; o++) for (let k = 0; k < bw; k++) { const x = vert ? o : s + k, y = vert ? s + k : o; if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x; if (this.t[i] === T.WATER) { this.t[i] = T.BRIDGE; b.tiles.push(i); } }
        if (b.tiles.length) { b.vert = !vert; this.bridges.push(b); } }
      this.river = { vert, path };
    }
    // rocky outcrops that nothing can cross
    for (let k = 0; k < Math.round(N / 14); k++) { const cx = (r() * N) | 0, cy = (r() * N) | 0; if (this.distBase(cx, cy) < 12) continue; const rad = 1 + r() * 2.2;
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (this.in(x, y) && Math.hypot(x - cx, y - cy) <= rad && this.t[y * N + x] <= T.DIRT) this.t[y * N + x] = T.ROCK; }
    // a dirt road from base to base, crossing the middle bridge
    const mid = this.bridges[1] ? this.bridges[1].tiles[0] : null; const wp = [this.pBase, mid != null ? { x: mid % N, y: (mid / N) | 0 } : { x: N / 2, y: N / 2 }, this.eBase];
    for (let s = 0; s < 2; s++) { const a = wp[s], b = wp[s + 1], L = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); for (let k = 0; k <= L; k++) { const x = Math.round(a.x + (b.x - a.x) * k / L + Math.sin(k / 6) * 1.5), y = Math.round(a.y + (b.y - a.y) * k / L); for (let o = 0; o < 2; o++) { const xx = x + o, i = y * N + xx; if (this.in(xx, y) && (this.t[i] <= T.DIRT || this.t[i] === T.SAND)) this.t[i] = T.ROAD; } } }
    // forests from noise, kept out of bases and roads
    this.trees = []; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (this.t[i] !== T.GRASS && this.t[i] !== T.DIRT) continue; const f = nz2(x / 6 + 40, y / 6); const db = this.distBase(x, y);
      if ((f > 0.6 && db > 7) || (db > 6 && db < 11 && f > 0.48) || r() < 0.012 && db > 6) this.trees.push({ x, y, kind: f > 0.75 ? 0 : r() < 0.5 ? 0 : 1, v: (r() * 6) | 0 }); }
    // make sure each base has a wood line close by
    for (const B of [this.pBase, this.eBase]) { const a = r() * Math.PI * 2; for (let k = 0; k < 26; k++) { const x = Math.round(B.x + Math.cos(a) * 8 + (r() - 0.5) * 6), y = Math.round(B.y + Math.sin(a) * 8 + (r() - 0.5) * 6); if (this.in(x, y) && this.t[y * N + x] <= T.DIRT && this.distBase(x, y) > 6 && !this.trees.some(t => t.x === x && t.y === y)) this.trees.push({ x, y, kind: r() < 0.5 ? 0 : 1, v: (r() * 6) | 0 }); } }
    // oil wells and crystal outcrops (2x2): one of each near each base, more in the middle
    this.spots = []; const put = (kind, cx, cy) => { for (let t = 0; t < 40; t++) { const x = Math.round(cx + (r() - 0.5) * 6), y = Math.round(cy + (r() - 0.5) * 6); if (this.free2(x, y)) { this.spots.push({ kind, x, y }); this.trees = this.trees.filter(tr => !(tr.x >= x - 1 && tr.x <= x + 2 && tr.y >= y - 1 && tr.y <= y + 2)); return; } } };
    for (const B of [this.pBase, this.eBase]) { const d = B === this.pBase ? 1 : -1; put('oil', B.x + 7 * d, B.y - 2 * d); put('crystal', B.x + 2 * d, B.y - 7 * d); }
    for (let k = 0; k < Math.round(N / 28); k++) { put('oil', N * (0.3 + r() * 0.4), N * (0.3 + r() * 0.4)); put('crystal', N * (0.3 + r() * 0.4), N * (0.3 + r() * 0.4)); }
    this.rocks = []; for (let k = 0; k < N * 0.6; k++) { const x = (r() * N) | 0, y = (r() * N) | 0; if (this.t[y * N + x] <= T.DIRT && !this.trees.some(t => t.x === x && t.y === y) && this.distBase(x, y) > 5) this.rocks.push({ x, y, v: (r() * 3) | 0 }); }
    // fog of war per side: 0 never seen, 1 seen before, 2 in sight now
    this.fog = { p: new Uint8Array(N * N), e: new Uint8Array(N * N) }; this.vis = { p: new Uint16Array(N * N), e: new Uint16Array(N * N) };
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n; }
  near(x, y, t, d) { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (this.in(x + i, y + j) && this.t[(y + j) * this.n + x + i] === t) return true; return false; }
  distBase(x, y) { return Math.min(Math.hypot(x - this.pBase.x, y - this.pBase.y), Math.hypot(x - this.eBase.x, y - this.eBase.y)); }
  free2(x, y) { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { if (!this.in(x + i, y + j)) return false; const t = this.t[(y + j) * this.n + x + i]; if (t !== T.GRASS && t !== T.DIRT) return false; } return this.distBase(x, y) > 4.5 && !this.spots.some(s => Math.abs(s.x - x) < 4 && Math.abs(s.y - y) < 4); }
  // can a ground unit stand on this tile?
  walk(x, y) { if (!this.in(x, y)) return false; const i = y * this.n + x, t = this.t[i]; return t !== T.WATER && t !== T.ROCK && !this.block[i]; }
  buildable(x, y) { if (!this.in(x, y)) return false; const i = y * this.n + x, t = this.t[i]; return (t === T.GRASS || t === T.DIRT || t === T.SAND || t === T.ROAD) && !this.block[i]; }
  canPlace(x, y, s, ignoreUnits) { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (!this.buildable(x + i, y + j)) return false; return true; }
  mark(x, y, s, v, id) { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (this.in(x + i, y + j)) { const k = (y + j) * this.n + x + i; this.block[k] = v; this.occ[k] = v ? id : -1; } }

  // A* on the tile grid. 8 directions, never cutting a blocked corner, so units do not snag on buildings.
  // If the goal can't be reached, it returns the path to the closest reachable tile, so units always get as near as they can.
  path(sx, sy, gx, gy, opts = {}) {
    const N = this.n; sx = Math.floor(sx); sy = Math.floor(sy); gx = Math.max(0, Math.min(N - 1, Math.floor(gx))); gy = Math.max(0, Math.min(N - 1, Math.floor(gy)));
    const ok = (x, y) => this.walk(x, y) || (opts.through && opts.through(x, y)) || (x === sx && y === sy);
    if (!ok(gx, gy) && !opts.adjacent) { const g = this.nearestWalk(gx, gy, sx, sy); if (g) { gx = g.x; gy = g.y; } }
    const S = sy * N + sx, G = gy * N + gx; if (S === G) return [];
    const gs = this._g ||= new Float32Array(N * N), from = this._f ||= new Int32Array(N * N), seen = this._s ||= new Uint32Array(N * N); this._stamp = (this._stamp || 0) + 1; const st = this._stamp;
    const heap = new Heap(); const h = (x, y) => { const dx = Math.abs(x - gx), dy = Math.abs(y - gy); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
    gs[S] = 0; seen[S] = st; from[S] = -1; heap.push(S, h(sx, sy)); let best = S, bestH = h(sx, sy), n = 0; const max = opts.max || 6000;
    const adjGoal = opts.adjacent ? (x, y) => Math.abs(x - gx) <= (opts.reach || 1) && Math.abs(y - gy) <= (opts.reach || 1) : null;
    while (heap.size && n++ < max) { const c = heap.pop(), cx = c % N, cy = (c / N) | 0;
      if (c === G || (adjGoal && adjGoal(cx, cy))) { best = c; break; }
      const hc = h(cx, cy); if (hc < bestH) { bestH = hc; best = c; }
      for (let d = 0; d < 8; d++) { const dx = DX[d], dy = DY[d], nx = cx + dx, ny = cy + dy; if (!this.in(nx, ny) || !ok(nx, ny)) continue;
        if (dx && dy && (!ok(cx + dx, cy) || !ok(cx, cy + dy))) continue; // no corner cutting
        const ni = ny * N + nx, ng = gs[c] + (dx && dy ? 1.414 : 1) + (this.t[ni] === T.ROAD || this.t[ni] === T.BRIDGE ? -0.15 : 0);
        if (seen[ni] !== st || ng < gs[ni]) { seen[ni] = st; gs[ni] = ng; from[ni] = c; heap.push(ni, ng + h(nx, ny)); } } }
    const out = []; for (let c = best; c !== S && c >= 0; c = from[c]) out.push({ x: c % N + 0.5, y: ((c / N) | 0) + 0.5 }); out.reverse();
    return this.smooth(sx + 0.5, sy + 0.5, out);
  }
  // string-pull: skip waypoints when there's a clear straight line, so walks look natural
  smooth(x, y, pts) { if (pts.length < 3) return pts; const out = []; let ax = x, ay = y, i = 0;
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !this.line(ax, ay, pts[j].x, pts[j].y)) j--; out.push(pts[j]); ax = pts[j].x; ay = pts[j].y; i = j + 1; } return out; }
  line(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 3); for (let k = 1; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      for (const [ox, oy] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) if (!this.walk(Math.floor(x + ox), Math.floor(y + oy))) return false; } return true; }
  nearestWalk(gx, gy, sx, sy) { for (let r = 1; r < 14; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = gx + i, y = gy + j; if (this.walk(x, y)) { const d = Math.hypot(x - sx, y - sy) * 0.05 + Math.hypot(i, j); if (d < bd) { bd = d; best = { x, y }; } } } if (best) return best; } return null; }
  // free tiles around a spot, for spreading a group out at its destination
  spread(x, y, n) { const out = [], used = new Set(); for (let r = 0; r < 12 && out.length < n; r++) for (let j = -r; j <= r && out.length < n; j++) for (let i = -r; i <= r && out.length < n; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const tx = Math.floor(x) + i, ty = Math.floor(y) + j, k = ty * this.n + tx; if (this.walk(tx, ty) && !used.has(k)) { used.add(k); out.push({ x: tx + 0.5, y: ty + 0.5 }); } } return out; }
  // fog of war
  reveal(side, x, y, r, add) { const N = this.n, V = this.vis[side], F = this.fog[side], r2 = r * r; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const dx = i + 0.5 - x, dy = j + 0.5 - y; if (dx * dx + dy * dy > r2) continue; const k = j * N + i; V[k] += add; if (add > 0) F[k] = 2; else if (V[k] === 0) F[k] = 1; } }
  seen(side, x, y) { const i = Math.floor(y) * this.n + Math.floor(x); return this.in(Math.floor(x), Math.floor(y)) && this.vis[side][i] > 0; }
  explored(side, x, y) { const i = Math.floor(y) * this.n + Math.floor(x); return this.in(Math.floor(x), Math.floor(y)) && this.fog[side][i] > 0; }
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
class Heap { constructor() { this.k = []; this.p = []; this.size = 0; }
  push(k, p) { let i = this.size++; this.k[i] = k; this.p[i] = p; while (i > 0) { const q = (i - 1) >> 1; if (this.p[q] <= p) break; this.k[i] = this.k[q]; this.p[i] = this.p[q]; i = q; } this.k[i] = k; this.p[i] = p; }
  pop() { const top = this.k[0], lk = this.k[--this.size], lp = this.p[this.size]; let i = 0; while (true) { let c = 2 * i + 1; if (c >= this.size) break; if (c + 1 < this.size && this.p[c + 1] < this.p[c]) c++; if (this.p[c] >= lp) break; this.k[i] = this.k[c]; this.p[i] = this.p[c]; i = c; } this.k[i] = lk; this.p[i] = lp; return top; } }
