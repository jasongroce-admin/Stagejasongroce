// Tricks of the field: land mines, wrecks to salvage, and buildings to capture. Rules only, no drawing.
import { UNITS, BUILDINGS, MINE, SITES, CAPTURE, SALVAGE } from './data.js';
import { cx, cy, edgeDist } from './game.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const foot = u => u.cls === 'unit' && !u.dead && !u.gone && !u.inside0 && !u.big && !u.air && !u.d.naval && !u.d.carry;

// ---------- mines ----------
export const mineOf = (g, side) => g.fac[side] === 'army' ? 'landmine' : 'puffer';
export const minesLeft = (g, side) => MINE.max - g.mines.filter(m => m.side === side).length;
export function layMines(g, units, pt) { const u = units.filter(u => u.d.worker && g.alive(u)).sort((a, b) => (a.order?.t === 'mine' ? 0 : 1) - (b.order?.t === 'mine' ? 0 : 1) || D(a, pt) - D(b, pt))[0]; if (!u) return 'Select a worker first'; const x = Math.floor(pt.x) + 0.5, y = Math.floor(pt.y) + 0.5; if (!g.map.walk(Math.floor(x), Math.floor(y))) return 'A mine needs open ground'; if (g.mines.some(m => m.side === u.side && D(m, { x, y }) < 0.9)) return 'There is a mine there already'; if (minesLeft(g, u.side) <= 0) return `You can only have ${MINE.max} mines at a time`;
  const was = u.order; if (was?.t === 'mine') was.pts.push({ x, y }); else { u.order = { t: 'mine', pts: [{ x, y }], w: 0, back: was?.t === 'gather' ? was.node : null }; u.target = null; g.go(u, x, y); } return null; }
function blow(g, m, k = 1) { m.gone = true; const w = MINE.w; g.fx.push({ k: 'boom', x: m.x, y: m.y, t: 0, T: 0.9, big: 1 }); g.hooks.sound?.('shell', m); g.hooks.sound?.('impact', m); g.burst(m.x, m.y, w.r, w.dmg * k, w, m.by && !m.by.gone ? m.by : { side: m.side, d: {} }); g.fell(m.x, m.y, 1, 30); for (const o of g.mines) if (!o.gone && o !== m && D(o, m) < 1.5) o.fuse = Math.min(o.fuse ?? 9, 0.18); }
function mines(g, dt) { if (!g.mines.length) return; g.mineT = (g.mineT || 0) - dt; const look = g.mineT <= 0; if (look) g.mineT = 0.1; const us = look ? g.live.filter(u => u.cls === 'unit' && !u.dead && !u.gone && !u.inside0 && !u.air && !u.d.naval) : [];
  for (const m of g.mines) { m.t += dt; if (m.fuse !== undefined && (m.fuse -= dt) <= 0) { blow(g, m); continue; } if (!look || m.t < MINE.arm) continue;
    for (const u of us) { if (u.side === m.side || u.side === 'n') continue; const d = D(u, m); if (!m.spot && (u.d.worker || u.d.detect || u.d.hunter) && d < MINE.notice) { m.spot = true; g.hooks.spotted?.(m, u); } if (d < (u.big ? 1 : 0.6) && !(m.spot && u.order?.t === 'defuse')) { blow(g, m); break; } } }
  if (g.mines.some(m => m.gone)) g.mines = g.mines.filter(m => !m.gone); }

// ---------- wrecks ----------
// Machines and big creatures leave something worth having. The body lies there until somebody strips it or it rusts away.
export function wreck(g, e) { if (e.d.naval || e.air || e.type === 'giant' || e.blown || !(e.d.vehicle || e.big)) return; const c = e.d.cost, k = SALVAGE.share / (e.d.squad || 1), scrap = { b: Math.round((c.b || 0) * k), c: Math.round((c.c || 0) * k + (c.a || 0) * k * 0.4) }; if (scrap.b + scrap.c >= 12) { e.scrap = scrap; e.lie = 0; } }
export const wrecksNear = (g, x, y, r) => g.live.filter(e => e.scrap && e.dead && !e.gone && Math.hypot(e.x - x, e.y - y) < r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
export function salvage(g, u, e, back) { u.order = { t: 'salvage', e, w: 0, back: back ?? (u.order?.t === 'gather' ? u.order.node : null) }; u.target = null; u.carry = null; g.go(u, e.x, e.y); }

// ---------- captures ----------
export function capture(g, u, b) { u.order = { t: 'capture', e: b, back: null }; u.target = null; g.go(u, cx(b), cy(b), true, b); }
export const captureWhy = b => b.d.wall ? 'Walls can\'t be captured' : b.built < 1 ? 'It isn\'t finished yet' : b.hp > b.max * CAPTURE.weak ? 'Shoot it down to half its health first, then capture it' : null;
export function flip(g, b, side) { const from = b.side; if (b.inside.length) g.eject(b); b.side = side; b.queue = []; b.rally = null; b.target = null; b.cap = null; b.taken = side !== 'n' && !b.d.site; if (side !== 'n') b.hp = Math.max(b.hp, b.max * 0.5); g.sel = g.sel.filter(s => s !== b); for (const u of g.live) { if (u.target === b) u.target = null; if (u.order?.e === b) { u.order = null; u.path = []; } if (u.pad?.b === b) { u.pad = null; u.landed = null; } } g.map.reveal(side === 'n' ? from : side, cx(b), cy(b), 3, 1); g.fx.push({ k: 'ring', x: cx(b), y: cy(b), t: 0, T: 0.8, r: b.d.size, side }); g.hooks.captured?.(b, from); }
// Places nobody owns: whoever stands beside one alone for long enough raises a flag there. The other side can take it back the same way.
function sites(g, dt) { g.siteT = (g.siteT || 0) - dt; if (g.siteT > 0) return; const q = 0.25; g.siteT = q; for (const b of g.live) { if (b.cls !== 'bldg' || b.gone || !b.d.site) continue; const n = { p: 0, e: 0 }; for (const u of g.live) if (foot(u) && u.side !== 'n' && edgeDist(u, b) < CAPTURE.reach) n[u.side]++;
    const s = n.p && !n.e ? 'p' : n.e && !n.p ? 'e' : null; if (s && s !== b.side) { if (b.cap?.side !== s) b.cap = { side: s, t: 0, T: CAPTURE.site }; b.cap.t += q * (1 + 0.25 * Math.min(4, n[s] - 1)); if (b.cap.t >= b.cap.T) flip(g, b, s); } else if (b.cap && !(n.p && n.e)) { b.cap.t -= q * 2; if (b.cap.t <= 0) b.cap = null; }
    if (b.side === 'n') continue; if (b.d.pays) { g.res[b.side].c += b.d.pays * q; g.brought[b.side].c += b.d.pays * q; b.paid = (b.paid || 0) + b.d.pays * q; if (b.paid >= 10) { b.paid -= 10; g.hooks.gain?.(b, { k: 'c', n: 10 }); } }
    if (b.d.cures) for (const u of g.live) if (u.cls === 'unit' && u.side === b.side && !u.dead && !u.gone && !u.inside0 && !u.d.vehicle && !u.air && u.hp < u.max && !(u.hit > 0) && edgeDist(u, b) < b.d.aid) u.hp = Math.min(u.max, u.hp + b.d.cures * q); } }
// where they stand: beside the roads between the two camps, spread out
export function placeSites(g, r) { const M = g.map, n = g.L.sites ?? (M.n < 70 ? 0 : M.n < 110 ? 2 : 3), kinds = SITES.slice(), got = []; const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), pts = M.roads.flatMap(R => R.pts); if (!pts.length) return;
  for (let i = 0; i < n; i++) { const type = g.L.siteKinds?.[i] || kinds[((M.n >> 2) + i) % kinds.length], s = BUILDINGS[type].size; let best = null, bs = 1e9; for (let k = 0; k < 420; k++) { const q = pts[(r() * pts.length) | 0], a = r() * 6.283, d = 3 + r() * 4, x = Math.round(q[0] + Math.cos(a) * d - s / 2), y = Math.round(q[1] + Math.sin(a) * d - s / 2), c = { x: x + s / 2, y: y + s / 2 }, p = far(c, M.pBase), e = far(c, M.eBase); if (p < 17 || e < 17 || got.some(o => far(o, c) < M.n * 0.2) || !M.canPlace(x - 1, y - 1, s + 2)) continue; const f = Math.abs(p - e) * (i ? 0.4 : 1) + r() * 6; if (f < bs) { bs = f; best = { x, y, c }; } } if (best) { got.push(best.c); g.addBldg(type, 'n', best.x, best.y, true); } } }

// ---------- what workers do about all this ----------
const JOBS = { mine: 1, salvage: 1, capture: 1, defuse: 1 };
export const isJob = o => !!JOBS[o?.t];
export const jobName = u => ({ mine: 'Laying mines', salvage: 'Stripping a wreck', capture: 'Capturing', defuse: 'Defusing a mine' })[u.order?.t] || '';
const over = (g, u, o) => { u.working = false; u.path = []; if (o.back && !o.back.gone && !o.back.stump) g.gather(u, o.back); else u.order = null; };
export function job(g, u, o, dt) {
  if (o.t === 'mine') { const p = o.pts[0]; if (!p) return over(g, u, o); if (D(u, p) < 1) { u.path = []; u.working = true; u.rot = Math.atan2(p.y - u.y, p.x - u.x); if ((o.w += dt) >= MINE.dig) { o.w = 0; o.pts.shift(); u.working = false; if (!g.canPay(u.side, MINE.cost)) { g.hooks.toast?.(u.side, 'Not enough supplies for more mines'); return over(g, u, o); } if (minesLeft(g, u.side) > 0) { g.pay(u.side, MINE.cost); g.mines.push({ x: p.x, y: p.y, side: u.side, t: 0, by: u, id: g.id++ }); g.hooks.sound?.('place', u); } if (o.pts[0]) g.go(u, o.pts[0].x, o.pts[0].y); else over(g, u, o); } }
    else if (g.follow(u, dt)) { if ((o.miss = (o.miss || 0) + 1) > 3) { o.pts.shift(); o.miss = 0; } if (o.pts[0]) g.go(u, o.pts[0].x, o.pts[0].y); } return; }
  const e = o.e;
  if (o.t === 'defuse') { if (e.gone) return over(g, u, o); if (D(u, e) < 1) { u.path = []; u.working = true; if ((o.w = (o.w || 0) + dt) > MINE.dig) { u.working = false; e.gone = true; g.mines = g.mines.filter(m => m !== e); g.res[u.side].c += MINE.cost.c; g.hooks.gain?.(u, { k: 'c', n: MINE.cost.c }); g.hooks.sound?.('place', u); over(g, u, o); } } else if (g.follow(u, dt)) { if ((o.miss = (o.miss || 0) + 1) > 3) return over(g, u, o); g.go(u, e.x, e.y); } return; }
  if (o.t === 'salvage') { if (!e.scrap || e.gone) { const n = wrecksNear(g, u.x, u.y, 9)[0]; if (n) return salvage(g, u, n, o.back); return over(g, u, o); }
    if (D(u, e) < (e.big ? 1.7 : 1.2)) { u.path = []; u.working = true; u.rot = Math.atan2(e.y - u.y, e.x - u.x); if ((o.w += dt) >= SALVAGE.time) { u.working = false; for (const k of ['b', 'c']) if (e.scrap[k]) { g.res[u.side][k] += e.scrap[k]; g.hooks.gain?.(k === 'b' ? { x: e.x, y: e.y - 0.7, side: u.side } : { x: e.x, y: e.y, side: u.side }, { k, n: e.scrap[k] }); } g.stats[u.side].salvaged = (g.stats[u.side].salvaged || 0) + 1; e.scrap = null; g.hooks.sound?.('place', u); } }
    else if (g.follow(u, dt)) { if ((o.miss = (o.miss || 0) + 1) > 3) return over(g, u, o); g.go(u, e.x, e.y); } return; }
  // capture: stay beside it until the flag changes
  if (!g.alive(e) || e.side === u.side) return over(g, u, o); if (edgeDist(u, e) < 1.3) { u.path = []; u.working = true; u.rot = Math.atan2(cy(e) - u.y, cx(e) - u.x); if (captureWhy(e)) { u.working = false; return over(g, u, o); } if (e.cap?.side !== u.side) e.cap = { side: u.side, t: 0, T: CAPTURE.time }; e.cap.t += dt; e.cap.at = g.time; if (e.cap.t >= e.cap.T) { u.working = false; flip(g, e, u.side); over(g, u, o); } }
  else { u.working = false; if (g.follow(u, dt)) { if ((o.miss = (o.miss || 0) + 1) > 3) return over(g, u, o); g.go(u, cx(e), cy(e), true, e); } } }

export function tricks(g, dt) { mines(g, dt); sites(g, dt); if ((g.capT = (g.capT || 0) - dt) <= 0) { g.capT = 0.5; for (const b of g.live) if (b.cap && !b.d.site && g.time - (b.cap.at ?? 0) > 0.6) { b.cap.t -= 1; if (b.cap.t <= 0) b.cap = null; } } }

// ---------- the computer ----------
export function aiTricks(g, ai, army, ws, hall, diff) { const s = ai.side, foe = s === 'p' ? 'e' : 'p', h = { x: cx(hall), y: cy(hall) }; if (!diff) return;
  // strip wrecks close to home
  if (ai.t > (ai.scrapT || 0)) { ai.scrapT = ai.t + 8; const w = wrecksNear(g, h.x, h.y, 17).find(e => !ws.some(u => u.order?.e === e) && !g.units(foe).some(q => D(q, e) < 9)); const u = w && ws.filter(u => u.order?.t === 'gather').sort((a, b) => D(a, w) - D(b, w))[0]; if (u) salvage(g, u, w); }
  // a few mines on the way in
  if (ai.t > (ai.mineT || 200) && g.res[s].c > 120 && MINE.max - minesLeft(g, s) < 3 * diff) { ai.mineT = ai.t + 38; const road = g.map.roads[(ai.r() * g.map.roads.length) | 0]?.pts.filter(p => { const d = Math.hypot(p[0] - h.x, p[1] - h.y); return d > 11 && d < 20; }); const p = road?.[(ai.r() * road.length) | 0], u = ws.find(u => u.order?.t === 'gather'); if (p && u && !g.units(foe).some(q => Math.hypot(q.x - p[0], q.y - p[1]) < 12)) layMines(g, [u], { x: p[0] + ai.r() * 1.6 - 0.8, y: p[1] + ai.r() * 1.6 - 0.8 }); }
  // a small group goes for the nearest place it does not hold
  if (ai.t > (ai.siteT || 110)) { ai.siteT = ai.t + 45 - diff * 5; const S = g.live.filter(b => b.d?.site && !b.gone && b.side !== s).sort((a, b) => Math.hypot(cx(a) - h.x, cy(a) - h.y) - Math.hypot(cx(b) - h.x, cy(b) - h.y))[0], us = S && army.filter(u => foot(u) && !u.order && !g.alive(u.target)).slice(0, 2 + diff); if (us?.length >= 2) { const p = g.map.spread(cx(S), S.y + S.d.size + 0.6, 1)[0]; if (p) g.order(us, 'amove', p); } } }
