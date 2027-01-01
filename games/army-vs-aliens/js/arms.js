// The newer weapons, which open every third battle from battle 7 on, one for each side: fire, shots that go through a whole line,
// beams that grow hotter, shield domes and walkers that tread on people. The numbers are in data.js. No drawing here.
import { TECH, held, reaches } from './data.js';
import { cx, cy, edgeDist } from './game.js';

/** Hits that reactive armour and molting shells take the sting out of. */
export const HEAVY = new Set(['rocket', 'shell', 'salvo', 'rail', 'snap', 'zap', 'sonic']);
const foot = u => u.cls === 'unit' && !u.big && !u.air, TOWERS = new Set(['tower', 'mast', 'laser', 'prism', 'mortar', 'barnacle']);
/** Does this shooter fire plasma or star venom? */
export const sharp = (g, u) => { const t = g.tech[u.side]; return !!t && (t.has('plasma') || t.has('starvenom')) && (foot(u) || TOWERS.has(u.type)); };
/** Tiles that night sights or owl eyes add to what someone on foot can see. A quarter of it goes on the reach of a gun. */
export const farther = (g, u, w) => { const t = g.tech[u.side]; return t && (t.has('nightsight') || t.has('owleyes')) && foot(u) && !(w && w.kind === 'melee') ? 2 : 0; };

// a rail shot or a shock wave goes on past its target: half as strong for everyone else in the line
export function pierce(g, s, u, t, dmg, w) { const ax = cx(s), ay = cy(s), dx = cx(t) - ax, dy = cy(t) - ay, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, far = l + 3; g.fell(cx(t), cy(t), 0.8, 60);
  for (const e of g.live) { if (e === t || !g.alive(e) || e.cls === 'node' || e.side === u.side || e.side === 'n' || e.inside0 || !reaches(w, e)) continue; const px = cx(e) - ax, py = cy(e) - ay, k = px * ux + py * uy, r = e.cls === 'bldg' ? e.d.size / 2 : 0.55; if (k > 0.5 && k < far && Math.abs(px * uy - py * ux) < r) g.damage(e, dmg * 0.5, w, u); } }
// fire sticks to whoever it touches, and finds its way into bunkers
export function scorch(g, u, t, dmg, w) { if (t.cls === 'unit') { if (!t.d.vehicle) { t.burn = w.burn; t.burnBy = u; } } else if (t.inside?.length) for (const q of t.inside.slice()) if (q.side !== u.side) g.damage(q, dmg * 0.35 + g.armorOf(q), w, u); }
/** A dome takes the hit for everyone under it, as long as the shot comes from outside. */
export function sheltered(g, e, d, src) { const x = cx(e), y = cy(e); for (const b of g.fields) { if (b.side !== e.side || b.charge <= 0 || !g.alive(b)) continue; const r = b.d.field.r, bx = cx(b), by = cy(b); if (Math.hypot(x - bx, y - by) > r || src && Math.hypot(cx(src) - bx, cy(src) - by) <= r + 0.4) continue;
    b.charge -= d; b.rest = b.d.field.wait; b.flash = 0.35; b.from = src ? Math.atan2(cy(src) - by, cx(src) - bx) : null; if (b.charge <= 0) { b.charge = 0; g.fx.push({ k: 'burst', x: bx, y: by, r, t: 0, T: 0.7, side: b.side }); g.hooks.sound?.('warp', b); } return true; } return false; }

/** Every step: domes fill up again, and walkers put their feet down. */
export function arsenal(g, dt) { let F = null;
  for (const e of g.live) { const d = e.d; if (!d || !d.field && !d.tread || !g.alive(e)) continue;
    if (d.field) { if (e.built < 1) continue; (F ||= []).push(e); e.charge ??= d.field.hp; if (e.flash > 0) e.flash -= dt; if (e.rest > 0) e.rest -= dt; else e.charge = Math.min(d.field.hp, e.charge + d.field.regen * dt); }
    else if ((e.tread = (e.tread || 0) - dt) <= 0) { const T = d.tread; let hit = 0; for (const q of g.live) if (q.cls === 'unit' && q.side !== e.side && q.side !== 'n' && !q.big && !q.air && !q.inside0 && g.alive(q) && Math.hypot(q.x - e.x, q.y - e.y) < T.r) { g.damage(q, T.dmg, { kind: 'melee' }, e); hit = 1; } e.tread = hit ? T.cd : 0.3; if (hit) g.fx.push({ k: 'thud', x: e.x, y: e.y, t: 0, T: 0.5 }); } }
  g.fields = F; }

// ---------- the enemy uses them too ----------
const open = (g, k) => !held(k, g.L.battle);
export function inf7(g, F, L) { const k = F === 'army' ? 'flamer' : 'newt'; if (open(g, k)) L.push(k); }
export function veh7(g, F, L) { const A = F === 'army', r = A ? 'railgun' : 'shrimp', t = A ? 'titan' : 'mammoth'; if (open(g, r)) L.push(r); if (open(g, t)) L.push(t); }
/** Puts up the next of the newer guns when it is time. Says whether it did. */
export function aiArsenal(g, ai, F, have, w, diff) { const A = F === 'army', t = ai.t - (g.L.guns || 0), [m, l, d] = A ? ['mortar', 'laser', 'shield'] : ['barnacle', 'prism', 'nautilus'];
  for (const [k, n, from] of [[m, g.L.battle > 9 ? 1 + (diff >> 1) : 1, 210], [l, 1 + (diff >> 1), 420], [d, 1, 520]]) if (open(g, k) && t > from - diff * 30 && have(k) < n && !g.why(ai.side, 'bldg', k)) { ai.place(k, w, k !== d); return true; } return false; }
