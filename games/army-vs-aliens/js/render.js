// Draws the battle on a 2D canvas at whole-pixel scale, so every pixel is sharp.
import { T } from './map.js';
import { PPU, RISE } from './bake.js';
import { TEAM, SIDES } from './data.js';
import { cx, cy } from './game.js';

const S = PPU;
const hex = c => '#' + c.toString(16).padStart(6, '0');
function tileArt(r) { // pixel-art terrain tiles, made once
  const mk = (base, fn) => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, S, S); fn?.(x); return c; };
  const dots = (x, cols, n, w = 1, h = 1) => { for (let i = 0; i < n * S * S / 1024; i++) { x.fillStyle = cols[(r() * cols.length) | 0]; x.fillRect((r() * S) | 0, (r() * S) | 0, w, h); } };
  const blades = (x, cols, n) => { for (let i = 0; i < n * S * S / 1024; i++) { const px = (r() * S) | 0, py = (r() * S) | 0; x.fillStyle = cols[(r() * cols.length) | 0]; x.fillRect(px, py, 1, 2); x.fillRect(px + 1, py - 1, 1, 1); } };
  const A = {};
  A.grass = [0, 1, 2, 3].map(() => mk('#4f7d36', x => { dots(x, ['#477331', '#57873b', '#4a7a33'], 60, 2, 2); blades(x, ['#6a9a44', '#3e6a2a', '#5e9040'], 14); if (r() < 0.12) { x.fillStyle = ['#d8c84a', '#c86a6a'][(r() * 2) | 0]; x.fillRect((r() * 28) | 0, (r() * 28) | 0, 1, 1); } }));
  A.dirt = [0, 1, 2].map(() => mk('#8a6a44', x => { dots(x, ['#7a5c3a', '#9a7a52', '#80623e'], 70, 2, 1); dots(x, ['#6a5034', '#a88a62'], 10, 1, 1); }));
  A.sand = [0, 1].map(() => mk('#c8b27a', x => { dots(x, ['#bca46c', '#d4c08a', '#b89e64'], 60, 1, 1); }));
  A.road = [0, 1].map(() => mk('#9a8466', x => { dots(x, ['#8a7458', '#a89274', '#8e7a5c'], 60, 2, 1); x.fillStyle = '#7e6a50'; x.fillRect(0, 9, S, 2); x.fillRect(0, 21, S, 2); }));
  A.rock = [0, 1].map(() => mk('#6e6862', x => { dots(x, ['#5e5852', '#7e7872', '#8a847c'], 70, 3, 2); x.fillStyle = '#4a4642'; for (let i = 0; i < 4; i++) x.fillRect((r() * 26) | 0, (r() * 26) | 0, 6, 1); x.fillStyle = '#9a948c'; for (let i = 0; i < 5; i++) x.fillRect((r() * 28) | 0, (r() * 28) | 0, 3, 1); }));
  A.water = [0, 1].map(k => mk('#2e5e8e', x => { dots(x, ['#2a5684', '#33669a'], 40, 3, 1); x.fillStyle = '#5a8ab8'; for (let i = 0; i < 6; i++) { const px = (r() * 26) | 0, py = ((r() * 30) | 0); x.fillRect(px + k * 2, py, 4, 1); } }));
  A.bridge = mk('#2e5e8e', x => { x.fillStyle = '#7a5a36'; x.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#8a6a42' : '#6e5030'; x.fillRect(0, i * 4, S, 3); } x.fillStyle = '#4a3420'; x.fillRect(0, 0, S, 2); x.fillRect(0, S - 2, S, 2); });
  A.bridgeV = mk('#2e5e8e', x => { x.fillStyle = '#7a5a36'; x.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#8a6a42' : '#6e5030'; x.fillRect(i * 4, 0, 3, S); } x.fillStyle = '#4a3420'; x.fillRect(0, 0, 2, S); x.fillRect(S - 2, 0, 2, S); });
  return A;
}
const TCOL = ['#4f7d36', '#8a6a44', '#2e5e8e', '#7a5a36', '#9a8466', '#6e6862', '#c8b27a'];

export class Renderer {
  constructor(canvas, game, art) {
    this.cv = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.g = game; this.art = art; this.zoom = 2; this.cam = { x: 0, y: 0 }; this.t = 0;
    let s = 12345; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; this.tiles = tileArt(r); this.chunks = new Map(); this.CH = 8;
    this.marks = []; this.floats = []; this.shake = 0;
    this.shadow = this.ellipse(22, 9, 'rgba(0,0,0,0.32)'); this.shadowBig = this.ellipse(58, 22, 'rgba(0,0,0,0.32)');
    this.selP = this.ring(26, 10, '#40ff40'); this.selE = this.ring(26, 10, '#ff4040'); this.selPB = this.ring(60, 24, '#40ff40'); this.selEB = this.ring(60, 24, '#ff4040'); this.selN = this.ring(26, 10, '#ffe040');
    this.icons = icons();
  }
  ellipse(w, h, col) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.fillStyle = col; for (let j = 0; j < h * 2; j++) { const dy = (j + 0.5 - h) / h, hw = Math.round(w * Math.sqrt(Math.max(0, 1 - dy * dy))); x.fillRect(w - hw, j, hw * 2, 1); } return c; }
  ring(w, h, col) { const c = document.createElement('canvas'); c.width = w * 2 + 2; c.height = h * 2 + 2; const x = c.getContext('2d'); x.fillStyle = col; for (let a = 0; a < 360; a += 2) { const px = Math.round(w + 1 + Math.cos(a * Math.PI / 180) * w), py = Math.round(h + 1 + Math.sin(a * Math.PI / 180) * h); x.fillRect(px, py, 1, 1); } return c; }
  resize(w, h) { const z = this.zoom; this.cv.width = Math.ceil(w / z); this.cv.height = Math.ceil(h / z); this.cv.style.width = this.cv.width * z + 'px'; this.cv.style.height = this.cv.height * z + 'px'; this.x.imageSmoothingEnabled = false; this.clampCam(); }
  get W() { return this.cv.width; } get H() { return this.cv.height; }
  clampCam() { const n = this.g.map.n * S; this.cam.x = Math.max(-40, Math.min(n - this.W + 40, this.cam.x)); this.cam.y = Math.max(-60, Math.min(n - this.H + 60, this.cam.y)); }
  center(tx, ty) { this.cam.x = tx * S - this.W / 2; this.cam.y = ty * S - this.H / 2; this.clampCam(); }
  toWorld(px, py) { return { x: (px / this.zoom + this.cam.x) / S, y: (py / this.zoom + this.cam.y) / S }; }
  // terrain chunks, drawn once and kept, with grass spilling over the edges of dirt and roads
  chunk(ci, cj) { const k = ci * 1000 + cj; if (this.chunks.has(k)) return this.chunks.get(k); const M = this.g.map, N = M.n, C = this.CH; const c = document.createElement('canvas'); c.width = c.height = C * S; const x = c.getContext('2d');
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const tx = ci * C + i, ty = cj * C + j; if (tx >= N || ty >= N) continue; const id = ty * N + tx, t = M.t[id], v = M.v[id]; const A = this.tiles;
      let img = t === T.GRASS ? A.grass[v % 4] : t === T.DIRT ? A.dirt[v % 3] : t === T.WATER ? A.water[0] : t === T.BRIDGE ? (this.bridgeVert(tx, ty) ? A.bridgeV : A.bridge) : t === T.ROAD ? A.road[v % 2] : t === T.ROCK ? A.rock[v % 2] : A.sand[v % 2];
      x.drawImage(img, i * S, j * S);
      if (t === T.WATER) { // shoreline foam where water meets land
        x.fillStyle = '#9ac0d8'; const land = (a, b) => M.in(a, b) && M.t[b * N + a] !== T.WATER && M.t[b * N + a] !== T.BRIDGE;
        if (land(tx, ty - 1)) for (let p = 0; p < S; p += 2) x.fillRect(i * S + p, j * S + (p % 6 ? 0 : 1), 2, 1); if (land(tx, ty + 1)) for (let p = 0; p < S; p += 2) x.fillRect(i * S + p, j * S + S - 1 - (p % 6 ? 0 : 1), 2, 1);
        if (land(tx - 1, ty)) for (let p = 0; p < S; p += 2) x.fillRect(i * S + (p % 6 ? 0 : 1), j * S + p, 1, 2); if (land(tx + 1, ty)) for (let p = 0; p < S; p += 2) x.fillRect(i * S + S - 1 - (p % 6 ? 0 : 1), j * S + p, 1, 2); }
      if (t === T.ROCK) { x.fillStyle = '#3a3632'; if (M.in(tx, ty + 1) && M.t[(ty + 1) * N + tx] !== T.ROCK) x.fillRect(i * S, j * S + S - 3, S, 3); }
      if (t !== T.GRASS && t !== T.WATER && t !== T.BRIDGE && t !== T.ROCK) { // grass edges
        const g = (a, b) => M.in(a, b) && M.t[b * N + a] === T.GRASS; let s2 = v * 7;
        const jag = () => (s2 = (s2 * 13 + 7) % 97) % 4; x.fillStyle = '#4f7d36';
        if (g(tx, ty - 1)) for (let p = 0; p < S; p += 2) x.fillRect(i * S + p, j * S, 2, jag()); if (g(tx, ty + 1)) for (let p = 0; p < S; p += 2) { const h = jag(); x.fillRect(i * S + p, j * S + S - h, 2, h); }
        if (g(tx - 1, ty)) for (let p = 0; p < S; p += 2) x.fillRect(i * S, j * S + p, jag(), 2); if (g(tx + 1, ty)) for (let p = 0; p < S; p += 2) { const w = jag(); x.fillRect(i * S + S - w, j * S + p, w, 2); } } }
    this.chunks.set(k, c); if (this.chunks.size > 40) this.chunks.delete(this.chunks.keys().next().value); return c; }
  bridgeVert(tx, ty) { const M = this.g.map; for (const b of M.bridges) if (b.tiles.includes(ty * M.n + tx)) return b.vert; return false; }
  // ---------- frame ----------
  draw(dt, ui) { const g = this.g, M = g.map, x = this.x, N = M.n, W = this.W, H = this.H; this.t += dt; if (this.shake > 0) this.shake -= dt;
    const camx = Math.round(this.cam.x + (this.shake > 0 ? (Math.random() - 0.5) * 3 : 0)), camy = Math.round(this.cam.y + (this.shake > 0 ? (Math.random() - 0.5) * 3 : 0)); this.cx0 = camx; this.cy0 = camy;
    x.fillStyle = '#101010'; x.fillRect(0, 0, W, H);
    const C = this.CH * S; for (let cj = Math.floor(camy / C); cj <= Math.floor((camy + H) / C); cj++) for (let ci = Math.floor(camx / C); ci <= Math.floor((camx + W) / C); ci++) { if (ci < 0 || cj < 0 || ci * this.CH >= N || cj * this.CH >= N) continue; x.drawImage(this.chunk(ci, cj), ci * C - camx, cj * C - camy); }
    const tx0 = Math.max(0, Math.floor(camx / S)), ty0 = Math.max(0, Math.floor(camy / S)), tx1 = Math.min(N - 1, Math.floor((camx + W) / S) + 1), ty1 = Math.min(N - 1, Math.floor((camy + H) / S) + 2);
    // water shimmer
    const wf = Math.floor(this.t * 1.5) % 2; if (wf) for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (M.t[ty * N + tx] === T.WATER) x.drawImage(this.tiles.water[1], tx * S - camx, ty * S - camy, S, S);
    // alien creep around swarm buildings, and the supply-yard ground marking
    for (const b of g.ents) { if (b.cls !== 'bldg' || b.gone || !this.vis(b)) continue; const ox = b.x * S - camx, oy = b.y * S - camy, s = b.d.size;
      if (g.fac[b.side] === 'aliens' && b.built > 0.3) { const R = s / 2 + 1.6; x.fillStyle = 'rgba(120,50,140,0.32)'; for (let j = -2; j < s + 2; j++) for (let i = -2; i < s + 2; i++) { const dx = i + 0.5 - s / 2, dy = j + 0.5 - s / 2; if (dx * dx + dy * dy < R * R && M.in(b.x + i, b.y + j) && M.t[(b.y + j) * N + b.x + i] !== T.WATER) { for (let p = 0; p < S; p += 4) for (let q = (p / 4) % 2 * 2; q < S; q += 4) x.fillRect(ox + i * S + q, oy + j * S + p, 2, 2); } } }
      if (b.d.drop && b.built >= 1) { x.fillStyle = b.side === 'p' ? 'rgba(255,214,60,0.55)' : 'rgba(255,120,60,0.4)'; const L = s * S + 8; for (let p = 0; p < L; p += 6) { x.fillRect(ox - 4 + p, oy - 4, 3, 2); x.fillRect(ox - 4 + p, oy + s * S + 2, 3, 2); x.fillRect(ox - 4, oy - 4 + p, 2, 3); x.fillRect(ox + s * S + 2, oy - 4 + p, 2, 3); } } }
    // marks under units
    for (const m of this.marks) { m.t += dt; const k = 1 - m.t / 0.6, px = Math.round(m.x * S - camx), py = Math.round(m.y * S - camy); x.fillStyle = m.k === 'attack' ? '#ff4040' : '#40ff40'; const r = Math.round(3 + k * 7); x.fillRect(px - r, py, r * 2, 1); x.fillRect(px, py - Math.round(r / 2), 1, r); } this.marks = this.marks.filter(m => m.t < 0.6);
    // gather drawables, sort by their ground line
    const list = [];
    for (const e of g.ents) { if (e.gone && !(e.cls === 'node' && e.stump)) continue; if (e.inside0) continue;
      if (e.cls === 'unit') { if (e.side !== 'p' && !M.seen('p', e.x, e.y)) continue; if (e.type === 'stealth' && e.side !== 'p' && !(e.shooting > 0)) continue; list.push([e.y + (e.air ? 3 : 0), e]); }
      else if (e.cls === 'bldg') { if (!this.vis(e)) continue; list.push([e.y + e.d.size - 0.05, e]); }
      else if (e.cls === 'node') { if (e.x < tx0 - 3 || e.x > tx1 + 1 || e.y < ty0 - 2 || e.y > ty1 + 3) continue; if (!M.explored('p', e.x, e.y)) continue; list.push([e.y + e.size - 0.1, e]); } }
    list.sort((a, b) => a[0] - b[0]);
    const sel = new Set(g.sel);
    for (const [, e] of list) { if (e.cls === 'node') this.node(e, camx, camy); else if (e.cls === 'bldg') this.bldg(e, camx, camy, sel.has(e)); else this.unit(e, camx, camy, sel.has(e)); }
    // projectiles and effects
    for (const p of g.proj) { if (p.t < 0) continue; const px = Math.round(p.x * S - camx), py = Math.round(p.y * S - camy - (p.h || 0) * S * RISE); this.proj(p, px, py); }
    for (const f of g.fx) this.fx(f, camx, camy);
    // fog: black where never seen, darkened where seen before
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const i = ty * N + tx, f = M.fog.p[i], v = M.vis.p[i]; const px = tx * S - camx, py = ty * S - camy;
      if (!f) { x.fillStyle = '#000'; x.fillRect(px, py, S, S); } else if (!v) { x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(px, py, S, S); } }
    // soft-ish dithered fog edges, still crisp pixels
    x.fillStyle = '#000'; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const i = ty * N + tx; if (M.fog.p[i]) continue; const px = tx * S - camx, py = ty * S - camy;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = tx + dx, b = ty + dy; if (!M.in(a, b) || !M.fog.p[b * N + a]) continue; for (let p = 0; p < S; p += 2) for (let q = 0; q < 6; q += 2) if (((p + q) >> 1) % 2 === 0) { if (dx === 1) x.fillRect(px + S + q, py + p, 2, 2); if (dx === -1) x.fillRect(px - 2 - q, py + p, 2, 2); if (dy === 1) x.fillRect(px + p, py + S + q, 2, 2); if (dy === -1) x.fillRect(px + p, py - 2 - q, 2, 2); } } }
    // floating gain numbers
    x.font = '8px monospace'; x.textBaseline = 'top'; for (const f of this.floats) { f.t += dt; const px = Math.round(f.x * S - camx), py = Math.round(f.y * S - camy - 26 - f.t * 14); x.fillStyle = '#000'; x.fillText(f.s, px + 1, py + 1); x.fillStyle = f.c; x.fillText(f.s, px, py); } this.floats = this.floats.filter(f => f.t < 1.2);
    ui?.overlay(x, camx, camy);
  }
  vis(e) { const M = this.g.map; if (e.side === 'p') return true; const s = e.d?.size || 1; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (M.explored('p', e.x + i, e.y + j)) return true; return false; }
  node(e, camx, camy) { const P = this.art.props, x = this.x; let img;
    if (e.kind === 'tree') img = e.stump ? P.stump : P.tree[(e.look ? 3 : 0) + (e.v % 3)]; else if (e.kind === 'oil') img = P.oil[Math.floor(this.t * 3 + e.id) % 4]; else img = P.crystal[e.amount / e.max > 0.66 ? 0 : e.amount / e.max > 0.33 ? 1 : 2];
    x.drawImage(img.img, e.x * S - camx - img.ax, e.y * S - camy - img.ay);
    if (e.kind !== 'tree' && this.hover === e) this.bar(e.x * S - camx + S - 15, e.y * S - camy - 30, 30, e.amount / e.max, '#60d0ff'); }
  bldg(b, camx, camy, sel) { const x = this.x, key = b.side + ':' + b.type, A = this.art; const ox = b.x * S - camx, oy = b.y * S - camy, s = b.d.size;
    if (sel) { const r = b.side === 'p' ? '#40ff40' : '#ff4040'; x.fillStyle = r; const L = s * S; for (let p = 0; p < 6; p++) { x.fillRect(ox + p, oy, 1, 1); x.fillRect(ox, oy + p, 1, 1); x.fillRect(ox + L - 1 - p, oy, 1, 1); x.fillRect(ox + L - 1, oy + p, 1, 1); x.fillRect(ox + p, oy + L - 1, 1, 1); x.fillRect(ox, oy + L - 1 - p, 1, 1); x.fillRect(ox + L - 1 - p, oy + L - 1, 1, 1); x.fillRect(ox + L - 1, oy + L - 1 - p, 1, 1); } }
    if (b.built < 1) { const site = A.site[b.side + ':' + s]; x.drawImage(site.img, ox - site.ax, oy - site.ay); if (b.built > 0.35) { const im = A.bldg[key], k = (b.built - 0.35) / 0.65, hh = Math.round(im.h * k); x.drawImage(im.img, 0, im.h - hh, im.w, hh, ox - im.ax, oy - im.ay + im.h - hh, im.w, hh); x.drawImage(site.img, 0, site.h - 10, site.w, 10, ox - site.ax, oy - site.ay + site.h - 10, site.w, 10); }
      this.bar(ox + 2, oy + s * S - 6, s * S - 4, b.built, '#f0c040'); }
    else { const im = A.bldg[key]; x.drawImage(im.img, ox - im.ax, oy - im.ay);
      if (b.hit > 0) { x.globalAlpha = 0.35; x.globalCompositeOperation = 'lighter'; x.drawImage(im.img, ox - im.ax, oy - im.ay); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
      if (b.hp < b.max * 0.5) this.burn(ox + s * S * 0.5, oy - 10, b.hp < b.max * 0.25 ? 3 : 1, b.id);
      if (b.queue.length && b.side === 'p') this.bar(ox + 2, oy + s * S - 6, s * S - 4, b.queue[0].t / b.queue[0].T, '#40c0ff');
      if (b.d.farm) { const k = b.store / 200; this.bar(ox + 2, oy + s * S - 10, s * S - 4, k, '#9ae040'); }
      if (b.d.drop) { const ic = this.icons.drop; x.drawImage(ic, Math.round(ox + s * S / 2 - 6), oy - 24 - Math.round(Math.sin(this.t * 3) * 1)); }
      if (b.inside?.length) for (let i = 0; i < b.inside.length; i++) { x.fillStyle = TEAM[b.side].css; x.fillRect(ox + 4 + i * 5, oy - 6, 3, 3); } }
    if (sel || b.hp < b.max) if (b.built >= 1) this.bar(ox + 2, oy - 4 - (b.d.drop ? 0 : 0), s * S - 4, b.hp / b.max, b.hp > b.max * 0.5 ? '#40e040' : b.hp > b.max * 0.25 ? '#e0c040' : '#e04040'); }
  burn(px, py, n, seed) { const x = this.x; for (let i = 0; i < n * 4; i++) { const ph = (this.t * 3 + i * 0.37 + seed) % 1, a = (i * 2.4 + seed); const fx = Math.round(px + Math.cos(a) * 10), fy = Math.round(py + 8 - ph * 22); x.fillStyle = ph < 0.3 ? '#ffd040' : ph < 0.6 ? '#f06020' : 'rgba(60,50,50,0.6)'; const r = ph < 0.6 ? 2 : 3; x.fillRect(fx, fy, r, r); } }
  bar(px, py, w, k, col) { const x = this.x; px = Math.round(px); py = Math.round(py); x.fillStyle = '#000'; x.fillRect(px - 1, py - 1, w + 2, 4); x.fillStyle = '#3a3a3a'; x.fillRect(px, py, w, 2); x.fillStyle = col; x.fillRect(px, py, Math.round(w * Math.max(0, Math.min(1, k))), 2); }
  unit(u, camx, camy, sel) { const x = this.x, sh = this.art.units[u.side + ':' + u.type]; if (!sh) return; const px = Math.round(u.x * S - camx), py = Math.round(u.y * S - camy);
    const big = sh.cw > 120; const shd = big ? this.shadowBig : this.shadow;
    if (!u.dead) x.drawImage(shd, px - shd.width / 2 + (u.air ? 6 : 0), py - shd.height / 2 + (u.air ? 4 : 0));
    if (sel && !u.dead) { const r = big ? (u.side === 'p' ? this.selPB : this.selEB) : (u.side === 'p' ? this.selP : this.selE); x.drawImage(r, px - r.width / 2, py - r.height / 2); }
    let a = Math.PI / 2 - u.rot; let d = Math.round(a / (Math.PI / 4)); d = ((d % 8) + 8) % 8;
    const F = sh.frames; let col;
    if (u.dead) col = F.die.c0 + Math.min(F.die.n - 1, Math.floor(u.deadT * 5));
    else if (u.shooting > 0) col = F.shoot.c0 + (u.shooting > 0.22 ? 1 : 0);
    else if (u.working && F.work) col = F.work.c0 + (Math.floor(this.t * 4 + u.id) % F.work.n);
    else if (u.moving || u.air) col = F.walk.c0 + (Math.floor((u.anim || this.t * 2) * (big ? 3 : 4)) % F.walk.n);
    else col = F.idle.c0;
    if (u.dead && u.deadT > 14) x.globalAlpha = Math.max(0, 1 - (u.deadT - 14) / 6);
    const bob = u.air ? Math.round(Math.sin(this.t * 3 + u.id) * 1) : 0;
    x.drawImage(sh.img, col * sh.cw, d * sh.ch, sh.cw, sh.ch, px - sh.ax, py - sh.ay + bob, sh.cw, sh.ch);
    if (u.hit > 0 && !u.dead) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5; x.drawImage(sh.img, col * sh.cw, d * sh.ch, sh.cw, sh.ch, px - sh.ax, py - sh.ay + bob, sh.cw, sh.ch); x.globalCompositeOperation = 'source-over'; }
    x.globalAlpha = 1;
    if (u.dead) return;
    // muzzle flash
    if (u.shooting > 0.25 && u.d.w && u.d.w.kind !== 'melee') { const fx = Math.cos(u.rot), fy = Math.sin(u.rot), L = big ? 36 : 16, hgt = Math.round(sh.top * 0.62); const mx = Math.round(px + fx * L), my = Math.round(py + fy * L * 0.8 - hgt);
      x.fillStyle = u.d.w.kind === 'beam' ? '#c0f0ff' : u.d.w.kind === 'acid' || u.d.w.kind === 'spore' ? '#c0ff60' : '#fff4a0'; x.fillRect(mx - 1, my - 1, 3, 3); x.fillStyle = u.d.w.kind === 'acid' ? '#60c020' : '#ffa020'; x.fillRect(mx - 2, my, 1, 1); x.fillRect(mx + 2, my, 1, 1); x.fillRect(mx, my - 2, 1, 1); x.fillRect(mx, my + 2, 1, 1); }
    // what a worker is carrying, so the supply runs are easy to follow
    if (u.carry) { const ic = this.icons[SIDES[this.g.fac[u.side]].resIcon[u.carry.k]]; if (ic) x.drawImage(ic, px - 4, py - sh.top - 12); }
    if (u.rally > 0) { x.fillStyle = '#ffd040'; x.fillRect(px - 1, py - sh.top - 14, 3, 3); }
    if (sel || u.hp < u.max) this.bar(px - (big ? 18 : 11), py - sh.top - 6, big ? 36 : 22, u.hp / u.max, u.hp > u.max * 0.5 ? '#40e040' : u.hp > u.max * 0.25 ? '#e0c040' : '#e04040'); }
  proj(p, px, py) { const x = this.x;
    if (p.kind === 'rocket' || p.kind === 'salvo') { x.fillStyle = '#d0d0c8'; x.fillRect(px - 1, py - 1, 3, 2); const bx = Math.round(px - (p.tx - p.sx) / (p.T || 1) * 0.06 * S), by = Math.round(py - (p.ty - p.sy) / (p.T || 1) * 0.06 * S); x.fillStyle = '#ff9020'; x.fillRect(bx, by, 2, 2); x.fillStyle = 'rgba(200,200,200,0.5)'; x.fillRect(bx * 2 - px, by * 2 - py, 2, 2); }
    else if (p.kind === 'shell') { x.fillStyle = '#ffe080'; x.fillRect(px - 1, py - 1, 2, 2); }
    else if (p.kind === 'acid') { x.fillStyle = '#9aff40'; x.fillRect(px - 2, py - 1, 4, 3); x.fillStyle = '#e0ffb0'; x.fillRect(px - 1, py - 1, 1, 1); }
    else if (p.kind === 'spore') { x.fillStyle = '#e0c040'; x.fillRect(px - 2, py - 2, 5, 5); x.fillStyle = '#806010'; x.fillRect(px, py, 2, 2); } }
  fx(f, camx, camy) { const x = this.x, px = Math.round(f.x * S - camx), py = Math.round(f.y * S - camy), k = f.t / f.T;
    if (f.k === 'bullet') { const tx = Math.round(f.tx * S - camx), ty = Math.round(f.ty * S - camy); this.line(px, py - 22, tx, ty - 16, k < 0.5 ? '#fff0a0' : '#c0a040', 1); }
    else if (f.k === 'beam') { const tx = Math.round(f.tx * S - camx), ty = Math.round(f.ty * S - camy); this.line(px, py - 24, tx, ty - 16, f.side === 'p' ? '#a0e8ff' : '#ff60c0', 2); }
    else if (f.k === 'hit' || f.k === 'boom') { const big = f.k === 'boom' ? 1 + (f.big || 1) : f.big ? 1 + f.big * 0.5 : 0.5; const R = Math.round((4 + k * 10) * big); const cols = f.kind === 'acid' || f.kind === 'spore' ? ['#e0ff90', '#9ae040', '#4a7a20'] : ['#fff0a0', '#ff9020', '#5a4a40'];
      const n = Math.round(6 * big); for (let i = 0; i < n; i++) { const a = i * 2.4 + f.x * 7, r = R * (0.4 + (i % 3) * 0.3); const q = Math.round(2 + big * (1 - k) * 2); x.fillStyle = k < 0.3 ? cols[0] : k < 0.65 ? cols[1] : cols[2]; x.fillRect(Math.round(px + Math.cos(a) * r - q / 2), Math.round(py - 6 * big + Math.sin(a) * r * 0.7 - k * 8 - q / 2), q, q); }
      if (f.k === 'boom' && f.t < 0.05) this.shake = 0.25; }
    else if (f.k === 'strike') { if (f.kind === 'orbital') { const w = Math.round(2 + (1 - Math.abs(k - 0.6) * 2) * 8); x.fillStyle = 'rgba(160,220,255,0.8)'; x.fillRect(px - w, py - 400, w * 2, 400); x.fillStyle = '#fff'; x.fillRect(px - Math.max(1, w / 3), py - 400, Math.max(2, w * 2 / 3), 400); }
      else { const fy = Math.round(py - (1 - Math.min(1, k / 0.6)) * 300), fx2 = Math.round(px - (1 - Math.min(1, k / 0.6)) * 120); x.fillStyle = '#ff8020'; x.fillRect(fx2 - 5, fy - 5, 10, 10); x.fillStyle = '#ffe060'; x.fillRect(fx2 - 3, fy - 3, 6, 6); x.fillStyle = 'rgba(255,120,40,0.5)'; for (let i = 1; i < 8; i++) x.fillRect(fx2 - i * 6, fy - i * 15, 6, 6); }
      if (k < 0.6) { x.fillStyle = 'rgba(255,60,60,0.8)'; const r = f.r * S; for (let a = 0; a < 360; a += 6) x.fillRect(Math.round(px + Math.cos(a / 57.3) * r), Math.round(py + Math.sin(a / 57.3) * r * 0.9), 2, 2); } }
    else if (f.k === 'heal') { x.fillStyle = '#60ff80'; const yy = py - 22 - Math.round(k * 10); x.fillRect(px - 1, yy - 3, 3, 7); x.fillRect(px - 3, yy - 1, 7, 3); }
    else if (f.k === 'ring') { x.fillStyle = '#ffd040'; const r = f.r * S * k; for (let a = 0; a < 360; a += 4) x.fillRect(Math.round(px + Math.cos(a / 57.3) * r), Math.round(py + Math.sin(a / 57.3) * r * 0.9), 2, 2); } }
  line(x0, y0, x1, y1, col, w) { const x = this.x; x.fillStyle = col; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) x.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w); }
  // ---------- minimap ----------
  minimap(cv) { const g = this.g, M = g.map, N = M.n, x = cv.getContext('2d'), k = cv.width / N; if (!this.mmBase || this.mmBase.width !== cv.width) { this.mmBase = document.createElement('canvas'); this.mmBase.width = this.mmBase.height = cv.width; const b = this.mmBase.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { b.fillStyle = TCOL[M.t[j * N + i]]; b.fillRect(Math.floor(i * k), Math.floor(j * k), Math.ceil(k), Math.ceil(k)); } }
    x.imageSmoothingEnabled = false; x.drawImage(this.mmBase, 0, 0);
    for (const e of g.ents) { if (e.gone && !e.stump || e.dead || e.inside0) continue; if (e.cls === 'node') { if (e.kind === 'tree' && !e.stump && M.explored('p', e.x, e.y)) { x.fillStyle = '#2a4a20'; x.fillRect(Math.floor(e.x * k), Math.floor(e.y * k), Math.ceil(k), Math.ceil(k)); } else if (e.kind !== 'tree' && M.explored('p', e.x, e.y)) { x.fillStyle = e.kind === 'oil' ? '#202020' : '#60e0ff'; x.fillRect(Math.floor(e.x * k), Math.floor(e.y * k), Math.ceil(k * 2), Math.ceil(k * 2)); } continue; }
      if (e.side !== 'p' && (e.cls === 'unit' ? !M.seen('p', e.x, e.y) : !this.vis(e))) continue; if (e.type === 'stealth' && e.side !== 'p' && !(e.shooting > 0)) continue;
      x.fillStyle = e.side === 'p' ? '#50ff50' : '#ff4040'; if (e.cls === 'bldg') x.fillRect(Math.floor(e.x * k), Math.floor(e.y * k), Math.ceil(e.d.size * k), Math.ceil(e.d.size * k)); else x.fillRect(Math.floor(e.x * k) - 1, Math.floor(e.y * k) - 1, 2, 2); }
    const img = x.getImageData(0, 0, cv.width, cv.height), d = img.data; for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) { const t = Math.floor(j / k) * N + Math.floor(i / k); const p = (j * cv.width + i) * 4; if (!M.fog.p[t]) { d[p] = d[p + 1] = d[p + 2] = 0; } else if (!M.vis.p[t]) { d[p] *= 0.55; d[p + 1] *= 0.55; d[p + 2] *= 0.55; } } x.putImageData(img, 0, 0);
    x.strokeStyle = '#fff'; x.lineWidth = 1; x.strokeRect(Math.floor(this.cam.x / S * k) + 0.5, Math.floor(this.cam.y / S * k) + 0.5, Math.floor(this.W / S * k), Math.floor(this.H / S * k)); }
}
// tiny pixel icons for resources, carried loads and drop points
export function icons() { const mk = (rows, pal) => { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const x = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } })); return c; };
  const I = {};
  I.lumber = mk(['........', '..kkkkk.', '.kbbbbbk', '.kbybbbk', '.kbbbbbk', '..kkkkk.', '........'], { k: '#2a1a0a', b: '#8a5a2a', y: '#d8b070' });
  I.fuel = mk(['..kkk...', '.kgggk..', 'kggwggk.', 'kgggggk.', 'kgggggk.', 'kgggggk.', '.kkkkk..'], { k: '#101010', g: '#3a6a3a', w: '#d0d0d0' });
  I.ration = mk(['.kkkkkk.', 'kbbbbbbk', 'kbwwwwbk', 'kbbbbbbk', 'kbbbbbbk', '.kkkkkk.'], { k: '#2a1a0a', b: '#c8a050', w: '#f0e8c0' });
  I.biomass = mk(['..kkkk..', '.kggggk.', 'kgglgggk', 'kggggggk', '.kggggk.', '..kkkk..'], { k: '#101808', g: '#6ab030', l: '#d0ff90' });
  I.crystal = mk(['...k....', '..kck...', '.kcwck..', '.kccck..', 'kcccccsk', '.kkkkkk.'], { k: '#082028', c: '#40d0ff', w: '#e0ffff', s: '#2090c0' });
  I.ichor = mk(['...k....', '..kpk...', '.kpppk..', 'kpplppk.', 'kpppppk.', '.kkkkk..'], { k: '#200820', p: '#c040c8', l: '#ffc0ff' });
  I.drop = mk(['.kkkkkkkkkk.', 'kyyyyyyyyyyk', 'kykkkkkkkkyk', 'kykbbkkggkyk', 'kykbbkkggkyk', 'kykkkkkkkkyk', 'kyyyyyyyyyyk', '.kkkkkkkkkk.', '.....kk.....', '.....kk.....'], { k: '#1a1408', y: '#f0c020', b: '#8a5a2a', g: '#3a8a3a' });
  return I; }
