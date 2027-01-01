// Tile map: terrain, rivers with bridges, forests, resource spots, path finding and fog of war.
export const T = { GRASS: 0, DIRT: 1, WATER: 2, BRIDGE: 3, ROAD: 4, ROCK: 5, SAND: 6 };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function noise2(r) { const N = 64, g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[((y % N + N) % N) * N + ((x % N + N) % N)], sm = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; }

export class Map {
  constructor(n, seed, opt = {}) { const W = opt.wild; // what a random map asks for, see js/wild.js. The battles of the campaign have none
    if (W) this.once = new Uint32Array(n * n); this.n = n; this.seed = seed; const r = this.r = rng(seed * 7919 + 13), N = n;
    this.t = new Uint8Array(N * N); this.v = new Uint8Array(N * N); // terrain and a variant number for looks
    this.block = new Uint8Array(N * N);   // 1 = building, 2 = tree, 3 = resource node, 4 = wall (set by the game)
    this.occ = new Int32Array(N * N).fill(-1); // id of what blocks a tile
    const nz = noise2(r), nz2 = noise2(r);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; this.v[i] = (r() * 255) | 0; const k = nz(x / 7, y / 7); if (k > 0.72) this.t[i] = T.DIRT; }
    // bases: player bottom-left, enemy top-right, unless the battle says otherwise
    const spot = ([x, y]) => ({ x: Math.round(N * x), y: Math.round(N * y) }); this.pBase = spot(opt.home || [0.18, 0.8]); this.eBase = spot(opt.foe || [0.8, 0.2]);
    // river across the map, from one edge to the other, with bridges where the roads cross. path: its middle, wid: half its width, both in tiles
    this.bridges = []; this.roads = [];
    if (opt.river !== false) { const toss = r() < 0.5, vert = opt.vert ?? toss; let p = N * (0.42 + r() * 0.16), path = [], wid = [];
      for (let s = 0; s < N; s++) { p += (r() - 0.5) * 2.2 + (N / 2 - p) * 0.03; path.push(p); wid.push(1.25 + nz2(s / 9, 3) * 1.0); }
      const blur = a => a.map((_, i) => { let t = 0, n = 0; for (let k = -4; k <= 4; k++) if (a[i + k] !== undefined) { t += a[i + k]; n++; } return t / n; }); path = blur(blur(path)); wid = blur(wid); if (W) { path = path.map((p, s) => p + Math.sin(s / N * 6.283 * W.turns + W.phase) * W.bend * N); if (W.lake) wid = wid.map((w, s) => { const k = Math.abs(s / N - W.lake.at) / 0.12; return k < 1 ? w + Math.cos(k * 1.571) ** 2 * W.lake.size : w; }); }
      const each = f => { for (let s = 0; s < N; s++) for (let o = Math.floor(path[s] - 3 - wid[s]); o <= Math.ceil(path[s] + 3 + wid[s]); o++) { const x = vert ? o : s, y = vert ? s : o; if (this.in(x, y)) f(y * N + x, Math.abs(o + 0.5 - path[s]) - wid[s], x, y); } };
      each((i, d) => { if (d <= 0.15) this.t[i] = T.WATER; else if (d <= 1.1) this.t[i] = T.SAND; });
      // three bridges, spread along the river, each three tiles wide
      for (const f of W?.spans || [0.2, 0.5, 0.8]) { const s = Math.round(N * f + (r() - 0.5) * N * 0.06), b = { tiles: [], s, w: 3, vert: !vert, a: 1e9, b: -1e9 };
        for (let k = 0; k < 3; k++) for (let o = Math.floor(path[s + 1] - 7); o <= path[s + 1] + 7; o++) { const x = vert ? o : s + k, y = vert ? s + k : o; if (this.in(x, y) && this.t[y * N + x] === T.WATER) { b.a = Math.min(b.a, o); b.b = Math.max(b.b, o + 1); } }
        for (let k = 0; k < 3; k++) for (let o = b.a; o < b.b; o++) { const i = vert ? (s + k) * N + o : o * N + s + k; if (this.t[i] === T.WATER) { this.t[i] = T.BRIDGE; b.tiles.push(i); } }
        if (b.tiles.length) this.bridges.push(b); }
      this.river = { vert, path, wid };
    }
    // roads: from base to base over the middle bridge, and side tracks over the other two
    const lay = (pts, wide) => { const line = []; for (let q = 1; q < pts.length; q++) { const a = pts[q - 1], b = pts[q], L = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y))), bend = a.straight ? 0 : Math.min(2.2, L * 0.09) * (q % 2 ? 1 : -1), nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
        for (let k = q > 1 ? 1 : 0; k <= L; k++) { const t = k / L, w = Math.sin(t * Math.PI) * Math.sin(t * 7) * bend, x = a.x + (b.x - a.x) * t + nx * w, y = a.y + (b.y - a.y) * t + ny * w; line.push([x, y]); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const xx = Math.floor(x - 0.5 + i), yy = Math.floor(y - 0.5 + j), c = yy * N + xx; if (this.in(xx, yy) && (this.t[c] <= T.DIRT || this.t[c] === T.SAND)) this.t[c] = T.ROAD; } } } this.roads.push({ pts: line, wide }); };
    const ends = b => { const m = b.s + 1.5, e = [b.a - 1.5, b.b + 1.5].map(o => b.vert ? { x: m, y: o } : { x: o, y: m }), v = this.river.vert, near = v ? this.pBase.x < N / 2 : this.pBase.y < N / 2; if (!near) e.reverse(); e[0].straight = 1; return e; };
    const P = { x: this.pBase.x, y: this.pBase.y }, E = { x: this.eBase.x, y: this.eBase.y };
    if (this.bridges.length) this.bridges.forEach((b, i) => lay([P, ...ends(b), E], i === (W ? this.bridges.length >> 1 : 1))); else lay([P, { x: N / 2, y: N / 2 }, E], true);
    // a road of its own for a convoy, over one of the bridges and on to the edge of the map. Nothing may be built on it
    const hold = () => { this.keep = new Uint8Array(N * N); for (const [x, y] of this.track) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.in(Math.floor(x) + i, Math.floor(y) + j)) this.keep[(Math.floor(y) + j) * N + Math.floor(x) + i] = 1;; };
    if (opt.exit) { const b = this.bridges[opt.by ?? 1], way = [P, ...(b ? ends(b) : []), ...opt.exit.map(spot)]; lay(way, true); this.track = this.roads[this.roads.length - 1].pts; hold(); }
    if (opt.track) { lay(opt.track.map(spot), true); this.track = this.roads[this.roads.length - 1].pts; hold(); }
    for (const q of opt.roads || []) lay(q.map(spot), false);
    // blown bridges: the roads still lead to them, but there is no way over. bank: which side of the river each tile is on
    if (opt.blown) { this.blown = this.bridges; this.bridges = []; for (const b of this.blown) for (const i of b.tiles) this.t[i] = T.WATER; const B = this.bank = new Uint8Array(N * N); [this.pBase, this.eBase].forEach((c, k) => { const todo = [c.y * N + c.x]; while (todo.length) { const i = todo.pop(), x = i % N; if (B[i] || this.t[i] === T.WATER) continue; B[i] = k + 1; if (x) todo.push(i - 1); if (x < N - 1) todo.push(i + 1); if (i >= N) todo.push(i - N); if (i < N * N - N) todo.push(i + N); } }); }
    // farms beside the roads: homes, barns and at times a church. They stand in the way until something knocks them down
    this.houses = []; const clear = (x, y, w, h, pad) => { for (let j = -pad; j < h + pad; j++) for (let i = -pad; i < w + pad; i++) { if (!this.in(x + i, y + j)) return false; const c = (y + j) * N + x + i; if (this.block[c] || (this.t[c] !== T.GRASS && this.t[c] !== T.DIRT && !(this.t[c] === T.ROAD && (i < 0 || j < 0 || i >= w || j >= h)))) return false; } return true; };
    const want = opt.homes === false ? 0 : Math.round(N / 11 * (W?.farms ?? 1)); let church = N > 58; for (let k = 0; k < 500 && this.houses.length < want; k++) { const R = this.roads[(r() * this.roads.length) | 0].pts, q = R[(r() * R.length) | 0], a = r() * 6.283, d = 3.5 + r() * 4, kind = church && this.houses.length === 2 ? 'church' : r() < 0.3 ? 'barn' : 'house', [w, h] = { church: [5, 3], barn: [4, 3], house: [3, 2] }[kind], x = Math.round(q[0] + Math.cos(a) * d - w / 2), y = Math.round(q[1] + Math.sin(a) * d - h / 2);
      if (this.distBase(x + w / 2, y + h / 2) < 13 || !clear(x, y, w, h, 1)) continue; this.houses.push({ x, y, w, h, kind, v: (r() * 100) | 0 }); if (kind === 'church') church = false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.block[(y + j) * N + x + i] = 5; }
    // rocky outcrops that nothing can cross, kept off the roads and the river
    for (let k = 0; k < Math.round(N / 9 * (W?.rocks ?? 1)); k++) { const cx = (r() * N) | 0, cy = (r() * N) | 0; if (this.distBase(cx, cy) < 12) continue; const rad = 1 + r() * 2.2; let ok = true; for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1 && ok; y++) for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++) if (this.in(x, y) && (this.t[y * N + x] > T.DIRT || this.block[y * N + x])) { ok = false; break; } if (!ok) continue;
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (this.in(x, y) && Math.hypot(x - cx, y - cy) <= rad) this.t[y * N + x] = T.ROCK; }
    // forests from noise, kept out of bases and roads
    this.trees = []; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if ((this.t[i] !== T.GRASS && this.t[i] !== T.DIRT) || this.block[i]) continue; const f = W ? nz2((x + nz(y / 5, x / 9) * 7) / 6.5 + 40, (y + nz(x / 5 + 20, y / 9) * 7) / 6.5) : nz2(x / 6 + 40, y / 6); const db = this.distBase(x, y);
      if ((f > (W?.woods ?? 0.6) && db > 7) || (db > 6 && db < 11 && f > 0.48) || r() < 0.012 && db > 6) this.trees.push({ x, y, kind: f > 0.75 ? 0 : r() < 0.5 ? 0 : 1, v: (r() * 6) | 0 }); }
    // clearings the battle asks for: [x, y, radius in tiles]
    for (const [x, y, d] of opt.open || []) this.trees = this.trees.filter(t => Math.hypot(t.x - x * N, t.y - y * N) > d);
    // no more trees than asked for: the woods get thinner from their edges in
    if (W && this.trees.length > W.most) { const key = t => nz2((t.x + nz(t.y / 5, t.x / 9) * 7) / 6.5 + 40, (t.y + nz(t.x / 5 + 20, t.y / 9) * 7) / 6.5) + (t.v === 5 ? 0.2 : 0), at = this.trees.map(key).sort((p, q) => q - p)[W.most]; this.trees = this.trees.filter(t => key(t) > at); }
    // make sure each base has a wood line close by
    for (const B of [this.pBase, this.eBase]) { const a = r() * Math.PI * 2; for (let k = 0; k < 26; k++) { const x = Math.round(B.x + Math.cos(a) * 8 + (r() - 0.5) * 6), y = Math.round(B.y + Math.sin(a) * 8 + (r() - 0.5) * 6); if (this.in(x, y) && this.t[y * N + x] <= T.DIRT && !this.block[y * N + x] && this.distBase(x, y) > 6 && !this.trees.some(t => t.x === x && t.y === y)) this.trees.push({ x, y, kind: r() < 0.5 ? 0 : 1, v: (r() * 6) | 0 }); } }
    // oil wells and gold outcrops (2x2): one of each near each base, more in the middle
    this.spots = []; const put = (kind, cx, cy) => { for (let t = 0; t < 40; t++) { const x = Math.round(cx + (r() - 0.5) * 6), y = Math.round(cy + (r() - 0.5) * 6); if (this.free2(x, y)) { this.spots.push({ kind, x, y }); this.trees = this.trees.filter(tr => !(tr.x >= x - 1 && tr.x <= x + 2 && tr.y >= y - 1 && tr.y <= y + 2)); return; } } };
    // on a random map the wells lie on the side that faces the middle, and the ones further out come in pairs, one as far from you as the other is from the enemy
    if (W) { const mx = this.pBase.x + this.eBase.x, my = this.pBase.y + this.eBase.y; for (const B of [this.pBase, this.eBase]) { const sx = B.x < N / 2 ? 1 : -1, sy = B.y < N / 2 ? 1 : -1; put('oil', B.x + 7 * sx, B.y + 2 * sy); put('gold', B.x + 2 * sx, B.y + 7 * sy); } for (let k = 0; k < W.wells; k++) { const x = N * (0.22 + r() * 0.56), y = N * (0.22 + r() * 0.56); for (const [a, b] of [[x, y], [mx - x, my - y]]) { put('oil', a, b); put('gold', a, b); } } }
    else for (const B of [this.pBase, this.eBase]) { const d = B === this.pBase ? 1 : -1; put('oil', B.x + 7 * d, B.y - 2 * d); put('gold', B.x + 2 * d, B.y - 7 * d); }
    if (!W) for (let k = 0; k < Math.round(N / 28); k++) { put('oil', N * (0.3 + r() * 0.4), N * (0.3 + r() * 0.4)); put('gold', N * (0.3 + r() * 0.4), N * (0.3 + r() * 0.4)); }
    this.rocks = []; for (let k = 0; k < N * 0.6; k++) { const x = (r() * N) | 0, y = (r() * N) | 0; if (this.t[y * N + x] <= T.DIRT && !this.block[y * N + x] && !this.trees.some(t => t.x === x && t.y === y) && this.distBase(x, y) > 5) this.rocks.push({ x, y, v: (r() * 3) | 0 }); }
    // long battles on the big maps need more than one well and one outcrop within reach of each base
    if (W ? W.near > 1 : N >= 100) for (const B of [this.pBase, this.eBase]) for (const kind of ['oil', 'gold']) { const near = () => this.spots.filter(s => s.kind === kind && Math.hypot(s.x - B.x, s.y - B.y) < 22).length; for (let k = 0; k < 24 && near() < 2; k++) { const a = r() * 6.283, d = 12 + r() * 5, x = B.x + Math.cos(a) * d, y = B.y + Math.sin(a) * d; if (x > 6 && y > 6 && x < N - 7 && y < N - 7) put(kind, x, y); } }
    this.rocks = this.rocks.filter(k => !this.spots.some(s => k.x >= s.x - 1 && k.x <= s.x + 2 && k.y >= s.y - 1 && k.y <= s.y + 2));
    // fog of war per side: 0 never seen, 1 seen before, 2 in sight now
    this.fog = { p: new Uint8Array(N * N), e: new Uint8Array(N * N) }; this.vis = { p: new Uint16Array(N * N), e: new Uint16Array(N * N) };
  }
  // a home fell down: its ground is open again
  open(h) { for (let j = 0; j < h.h; j++) for (let i = 0; i < h.w; i++) { const k = (h.y + j) * this.n + h.x + i; if (this.block[k] === 5) this.block[k] = 0; } }
  in(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n; }
  near(x, y, t, d) { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (this.in(x + i, y + j) && this.t[(y + j) * this.n + x + i] === t) return true; return false; }
  distBase(x, y) { return Math.min(Math.hypot(x - this.pBase.x, y - this.pBase.y), Math.hypot(x - this.eBase.x, y - this.eBase.y)); }
  free2(x, y) { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { if (!this.in(x + i, y + j)) return false; const t = this.t[(y + j) * this.n + x + i]; if ((t !== T.GRASS && t !== T.DIRT) || this.block[(y + j) * this.n + x + i]) return false; } return this.distBase(x, y) > 4.5 && !this.spots.some(s => Math.abs(s.x - x) < 4 && Math.abs(s.y - y) < 4); }
  // can a ground unit stand on this tile?
  walk(x, y) { if (!this.in(x, y)) return false; const i = y * this.n + x, t = this.t[i]; return t !== T.WATER && t !== T.ROCK && !this.block[i]; }
  // can a boat float on this tile? Boats fit under the bridges.
  float(x, y) { if (!this.in(x, y)) return false; const t = this.t[y * this.n + x]; return t === T.WATER || t === T.BRIDGE; }
  can(x, y, w) { return w ? this.float(x, y) : this.walk(x, y); }
  buildable(x, y) { if (!this.in(x, y)) return false; const i = y * this.n + x, t = this.t[i]; return !this.keep?.[i] && (t === T.GRASS || t === T.DIRT || t === T.SAND || t === T.ROAD) && !this.block[i]; }
  canPlace(x, y, s, ignoreUnits) { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (!this.buildable(x + i, y + j)) return false; return true; }
  mark(x, y, s, v, id) { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (this.in(x + i, y + j)) { const k = (y + j) * this.n + x + i; this.block[k] = v; this.occ[k] = v ? id : -1; } }

  // A* on the tile grid. 8 directions, never cutting a blocked corner, so units do not snag on buildings.
  // If the goal can't be reached, it returns the path to the closest reachable tile, so units always get as near as they can.
  path(sx, sy, gx, gy, opts = {}) {
    const N = this.n; sx = Math.floor(sx); sy = Math.floor(sy); gx = Math.max(0, Math.min(N - 1, Math.floor(gx))); gy = Math.max(0, Math.min(N - 1, Math.floor(gy)));
    const w = !!opts.water, ok = (x, y) => this.can(x, y, w) || (opts.through && opts.through(x, y)) || (x === sx && y === sy);
    if (!ok(gx, gy) && !opts.adjacent) { const g = this.nearestWalk(gx, gy, sx, sy, w); if (g) { gx = g.x; gy = g.y; } }
    const S = sy * N + sx, G = gy * N + gx; if (S === G) return [];
    const gs = this._g ||= new Float32Array(N * N), from = this._f ||= new Int32Array(N * N), seen = this._s ||= new Uint32Array(N * N); this._stamp = (this._stamp || 0) + 1; const st = this._stamp;
    const heap = new Heap(); const h = (x, y) => { const dx = Math.abs(x - gx), dy = Math.abs(y - gy); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
    gs[S] = 0; seen[S] = st; from[S] = -1; heap.push(S, h(sx, sy) * 1.2); let best = S, bestH = h(sx, sy), n = 0; const max = opts.max || 30000;
    const adjGoal = opts.adjacent ? (x, y) => Math.abs(x - gx) <= (opts.reach || 1) && Math.abs(y - gy) <= (opts.reach || 1) : null;
    while (heap.size && n++ < max) { this.work = (this.work || 0) + 1; const c = heap.pop(), cx = c % N, cy = (c / N) | 0;
      if (this.once) { if (this.once[c] === st) { n--; continue; } this.once[c] = st; } // random maps look at each tile once, because a long way round a lake would use up the search
      if (c === G || (adjGoal && adjGoal(cx, cy))) { best = c; break; }
      const hc = h(cx, cy); if (hc < bestH) { bestH = hc; best = c; }
      for (let d = 0; d < 8; d++) { const dx = DX[d], dy = DY[d], nx = cx + dx, ny = cy + dy; if (!this.in(nx, ny) || !ok(nx, ny)) continue;
        if (dx && dy && (!ok(cx + dx, cy) || !ok(cx, cy + dy))) continue; // no corner cutting
        const ni = ny * N + nx, ng = gs[c] + (dx && dy ? 1.414 : 1) + (this.t[ni] === T.ROAD || this.t[ni] === T.BRIDGE ? -0.15 : 0);
        if (seen[ni] !== st || ng < gs[ni]) { seen[ni] = st; gs[ni] = ng; from[ni] = c; heap.push(ni, ng + h(nx, ny) * 1.2); } } }
    const out = []; for (let c = best; c !== S && c >= 0; c = from[c]) out.push({ x: c % N + 0.5, y: ((c / N) | 0) + 0.5 }); out.reverse();
    return this.smooth(sx + 0.5, sy + 0.5, out, w);
  }
  // string-pull: skip waypoints when there's a clear straight line, so walks look natural
  smooth(x, y, pts, w) { if (pts.length < 3) return pts; const out = []; let ax = x, ay = y, i = 0;
    while (i < pts.length) { let j = pts.length - 1; while (j > i && !this.line(ax, ay, pts[j].x, pts[j].y, w)) j--; out.push(pts[j]); ax = pts[j].x; ay = pts[j].y; i = j + 1; } return out; }
  line(x0, y0, x1, y1, w) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 3); for (let k = 1; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      for (const [ox, oy] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) if (!this.can(Math.floor(x + ox), Math.floor(y + oy), w)) return false; } return true; }
  nearestWalk(gx, gy, sx, sy, w) { for (let r = 1; r < (w ? 60 : 14); r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = gx + i, y = gy + j; if (this.can(x, y, w)) { const d = Math.hypot(x - sx, y - sy) * 0.05 + Math.hypot(i, j); if (d < bd) { bd = d; best = { x, y }; } } } if (best) return best; } return null; }
  // free tiles around a spot, for spreading a group out at its destination
  spread(x, y, n, w) { const out = [], used = new Set(); for (let r = 0; r < 12 && out.length < n; r++) for (let j = -r; j <= r && out.length < n; j++) for (let i = -r; i <= r && out.length < n; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const tx = Math.floor(x) + i, ty = Math.floor(y) + j, k = ty * this.n + tx; if (this.can(tx, ty, w) && !used.has(k)) { used.add(k); out.push({ x: tx + 0.5, y: ty + 0.5 }); } } return out; }
  /** Lay a blown bridge again. From then on there is a way round for everyone. */
  mend(i) { const b = this.blown[i]; for (const k of b.tiles) this.t[k] = T.BRIDGE; this.bridges.push(b); this.bank = null; return b; }
  /** Which side of a river without bridges a spot is on. 0 when there is always a way round. */
  side(x, y) { return this.bank && this.in(Math.floor(x), Math.floor(y)) ? this.bank[Math.floor(y) * this.n + Math.floor(x)] : 0; }
  /** The open ground closest to a spot across the river, on the side of someone standing at x, y. */
  shore(x, y, gx, gy) { const s = this.side(x, y); gx = Math.floor(gx); gy = Math.floor(gy); for (let r = 1; r < this.n; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : 2 * r) { const X = gx + i, Y = gy + j, d = i * i + j * j; if (d < bd && this.walk(X, Y) && this.bank[Y * this.n + X] === s) { bd = d; best = { x: X + 0.5, y: Y + 0.5 }; } } if (best) return best; } return { x, y }; }
  // fog of war
  reveal(side, x, y, r, add) { const N = this.n, V = this.vis[side], F = this.fog[side], r2 = r * r; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const dx = i + 0.5 - x, dy = j + 0.5 - y; if (dx * dx + dy * dy > r2) continue; const k = j * N + i; V[k] += add; if (add > 0) F[k] = 2; else if (V[k] === 0) F[k] = 1; } }
  seen(side, x, y) { const i = Math.floor(y) * this.n + Math.floor(x); return this.in(Math.floor(x), Math.floor(y)) && this.vis[side][i] > 0; }
  explored(side, x, y) { const i = Math.floor(y) * this.n + Math.floor(x); return this.in(Math.floor(x), Math.floor(y)) && this.fog[side][i] > 0; }
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
class Heap { constructor() { this.k = []; this.p = []; this.size = 0; }
  push(k, p) { let i = this.size++; this.k[i] = k; this.p[i] = p; while (i > 0) { const q = (i - 1) >> 1; if (this.p[q] <= p) break; this.k[i] = this.k[q]; this.p[i] = this.p[q]; i = q; } this.k[i] = k; this.p[i] = p; }
  pop() { const top = this.k[0], lk = this.k[--this.size], lp = this.p[this.size]; let i = 0; while (true) { let c = 2 * i + 1; if (c >= this.size) break; if (c + 1 < this.size && this.p[c + 1] < this.p[c]) c++; if (this.p[c] >= lp) break; this.k[i] = this.k[c]; this.p[i] = this.p[c]; i = c; } this.k[i] = lk; this.p[i] = lp; return top; } }
