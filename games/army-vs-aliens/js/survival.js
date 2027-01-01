// Survival: 20 waves from the edges of the map against one base. After each wave the player picks one of three random bonuses.
// What the bonuses change is kept in g.boon, which game.js reads. No drawing here.
import { UNITS, BUILDINGS, SIDES } from './data.js';
import { WAVES } from './perks.js';

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), BREAK = 40, FIRST = 100;
export const plain = () => ({ foot: 1, big: 1, tower: 1, guard: 1, wall: 1, gather: 1, train: 1, speed: 1, regen: 0, mend: 0, room: 0 });

// what comes, from which wave on, and how much of a wave's strength one takes up
const POOL = {
  aliens: [['grey', 1, 1], ['slothcat', 1, 1], ['toad', 3, 1.2], ['hound', 4, 1.7], ['reptile', 5, 2.4], ['eel', 6, 1.5], ['cow', 7, 1.6], ['newt', 7, 1.5], ['octopus', 8, 4], ['lancebill', 9, 4], ['chameleon', 9, 1.5], ['tortoise', 11, 6], ['quillback', 13, 5], ['shrimp', 14, 5], ['giant', 15, 12], ['mammoth', 17, 12]],
  army: [['rifleman', 1, 1], ['gunner', 1, 1.1], ['bike', 4, 1.6], ['jeep', 4, 2.6], ['rocket', 5, 1.5], ['sniper', 7, 1.5], ['flamer', 7, 1.5], ['medic', 7, 1], ['gunship', 9, 4], ['tank', 10, 6], ['howitzer', 13, 5], ['railgun', 14, 5], ['titan', 17, 12]],
};
const BOSS = { aliens: { 5: { octopus: 2 }, 10: { tortoise: 2, lancebill: 1 }, 15: { giant: 2 }, 20: { giant: 3, tortoise: 3, vael: 1 } }, army: { 5: { jeep: 3 }, 10: { tank: 2, gunship: 1 }, 15: { tank: 4, howitzer: 2 }, 20: { tank: 6, gunship: 3, officer: 1 } } };
const TECHS = { aliens: [[8, 'claws'], [12, 'hides'], [16, 'venom']], army: [[8, 'rifles'], [12, 'helmets'], [16, 'aprounds']] };

// The bonuses. from: the first wave after which it can turn up. most: how often it can be taken.
const pct = (k, by, down) => g => { g.boon[k] *= down ? 1 - by : 1 + by; };
export function bonuses(g) { const A = g.fac.p === 'army', R = SIDES[g.fac.p].res, drop = us => s => { const h = s.hall, at = g.map.spread(h.x + 2, h.y + h.d.size + 2, us.length); us.forEach((t, i) => { const p = at[i] || at[0]; if (p) g.addUnit(t, 'p', p.x, p.y); }); }, many = (t, n) => Array(n).fill(t);
  return {
    drop: { name: 'Supply drop', desc: `+350 ${R.a}, +350 ${R.b}, +200 ${R.c}`, do: () => { g.res.p.a += 350; g.res.p.b += 350; g.res.p.c += 200; } },
    squad: { name: 'Reinforcements', desc: A ? '6 Riflemen and 2 Machine Gunners join you' : '6 Grey Troopers and 2 Acid Toads join you', unit: A ? 'rifleman' : 'grey', do: drop([...many(A ? 'rifleman' : 'grey', 6), ...many(A ? 'gunner' : 'toad', 2)]) },
    riders: { name: 'Fast riders', desc: A ? '4 Motorcycles join you' : '4 Wheelhounds join you', from: 3, unit: A ? 'bike' : 'hound', do: drop(many(A ? 'bike' : 'hound', 4)) },
    column: { name: 'Heavy column', desc: A ? '2 Battle Tanks join you' : '2 Siege Tortoises join you', from: 6, unit: A ? 'tank' : 'tortoise', do: drop(many(A ? 'tank' : 'tortoise', 2)) },
    wings: { name: 'Air support', desc: A ? '2 Attack Helicopters join you' : '2 Lancebills join you', from: 8, unit: A ? 'gunship' : 'lancebill', do: drop(many(A ? 'gunship' : 'lancebill', 2)) },
    aim: { name: 'Steady aim', desc: 'Troops on foot do 15% more damage', most: 4, do: () => pct('foot', 0.15)(g) },
    heavy: { name: 'Heavy hitters', desc: `${A ? 'Vehicles and aircraft do' : 'Big creatures and flyers do'} 20% more damage`, from: 4, most: 4, do: () => pct('big', 0.2)(g) },
    eyes: { name: 'Watchful towers', desc: 'Towers and other armed buildings do 35% more damage', most: 3, do: () => pct('tower', 0.35)(g) },
    tough: { name: 'Tough as nails', desc: 'Your units take 10% less damage', most: 4, do: () => pct('guard', 0.1, 1)(g) },
    thick: { name: 'Thick walls', desc: 'Your buildings are repaired now and take 20% less damage', most: 3, do: () => { pct('wall', 0.2, 1)(g); for (const b of g.bldgs('p')) if (b.built >= 1) b.hp = b.max; } },
    dress: { name: 'Field dressing', desc: 'Your units slowly heal by themselves', most: 3, do: () => { g.boon.regen += 0.006; } },
    mend: { name: 'Night shift', desc: 'Your buildings slowly repair themselves', most: 2, do: () => { g.boon.mend += 0.004; } },
    hands: { name: 'Quick hands', desc: 'Workers bring back 25% more', most: 3, do: () => pct('gather', 0.25)(g) },
    fast: { name: 'Fast training', desc: 'Units and research are ready 25% sooner', most: 3, do: () => pct('train', 0.33)(g) },
    march: { name: 'Forced march', desc: 'Your units move 12% faster', most: 2, do: () => pct('speed', 0.12)(g) },
    room: { name: 'Bigger camp', desc: 'Room for 20 more', most: 3, do: () => { g.boon.room += 20; } },
    vets: { name: 'Battle hardened', desc: 'Every fighting unit you have now gains a rank', from: 4, most: 3, do: () => { for (const u of g.units('p')) if (!u.d.worker && u.d.w && (u.rank || 0) < 3) { const q = u.xp || 0; g.earn(u, 1e-6); let n = 0; const r = u.rank || 0; while ((u.rank || 0) === r && n++ < 60) g.earn(u, 1); u.xp = Math.max(u.xp, q); } } },
  }; }

export class Survival {
  constructor(g, perks, r) { this.g = g; this.r = r; this.wave = 0; this.beaten = 0; this.left = FIRST; this.fight = false; this.taken = {}; this.count = perks.choice ? 4 : 3; this.foes = []; this.ways = this.entries(); this.from = this.pick();
    const A = g.fac.p === 'army', hall = this.hall, put = (t, n) => { const at = g.map.spread(hall.x + 1, hall.y + hall.d.size + 2, n * 3); for (let i = 0; i < n; i++) { const p = at[i * 2 % at.length]; if (p) g.addUnit(t, 'p', p.x, p.y); } };
    if (perks.hands) put(A ? 'engineer' : 'mole', perks.hands * 2); if (perks.squad) put(A ? 'rifleman' : 'grey', perks.squad * 3); for (const k of ['a', 'b', 'c']) g.res.p[k] += 150 * (perks.stores || 0); g.boon.foot *= 1 + 0.05 * (perks.drill || 0); g.boon.big *= 1 + 0.05 * (perks.drill || 0); g.boon.wall *= 1 - 0.1 * (perks.walls || 0);
    if (perks.camp) { const t = A ? 'workshop' : 'splicer'; let b = null; for (let q = 5; q < 14 && !b; q++) for (let a = 0; a < 24 && !b; a++) { const x = Math.round(hall.x + Math.cos(a * 0.262) * q), y = Math.round(hall.y + Math.sin(a * 0.262) * q); if (!g.siteProblem(t, 'p', x, y)) b = g.addBldg(t, 'p', x, y, true); } } }
  get hall() { return this.g.bldgs('p').find(b => b.d.hall); }
  // places along the edges of the map from which the base can be reached on foot
  entries() { const M = this.g.map, n = M.n, h = this.hall, out = []; for (let k = 0; k < 28; k++) { const t = 3 + (k % 7) / 6 * (n - 6), s = (k / 7) | 0, q = [{ x: t, y: 2, side: 'north' }, { x: n - 3, y: t, side: 'east' }, { x: t, y: n - 3, side: 'south' }, { x: 2, y: t, side: 'west' }][s]; if (D(q, h) < 30) continue; const p = M.spread(q.x, q.y, 1)[0]; if (!p || D(p, q) > 6) continue; const way = M.path(p.x, p.y, h.x + 2, h.y + h.d.size + 1), e = way[way.length - 1]; if (e && D(e, h) < 9) out.push({ ...p, side: q.side }); } return out.length ? out : [{ ...M.eBase, side: 'north' }]; }
  pick() { const w = this.wave + 1, n = w < 5 ? 1 : w < 13 ? 2 : 3, L = this.ways.slice(), out = []; while (out.length < n && L.length) { const c = L.splice((this.r() * L.length) | 0, 1)[0]; if (!out.some(o => D(o, c) < 22)) out.push(c); } return out; }
  sides() { return [...new Set(this.from.map(p => p.side))].join(' and the '); }
  step(dt) { const g = this.g; if (this.picking) return; const q = g.boon; if ((this.sec = (this.sec || 0) - dt) <= 0) { this.sec = 1; if (q.regen) for (const u of g.units('p')) u.hp = Math.min(u.max, u.hp + u.max * q.regen); if (q.mend) for (const b of g.bldgs('p')) if (b.built >= 1) b.hp = Math.min(b.max, b.hp + b.max * q.mend); if (this.fight) this.drive(); }
    if (!this.fight) { this.left -= dt; if (this.left <= 0) this.launch(); } }
  launch() { const g = this.g; this.wave++; this.fight = true; this.age = 0; const w = this.wave, F = g.fac.e, diff = [0.7, 1, 1.35][g.diff] || 1; for (const [n, t] of TECHS[F]) if (w >= n) g.tech.e.add(t); g.level.e = 3;
    let left = (2.5 + w * 2.5 + w * w * 0.1) * diff; const open = POOL[F].filter(p => p[1] <= w), late = open.slice(-5), kinds = [open[(this.r() * Math.min(3, open.length)) | 0], late[(this.r() * late.length) | 0], late[(this.r() * late.length) | 0]], us = [];
    const boss = BOSS[F][w]; if (boss) { for (const [t, n] of Object.entries(boss)) for (let i = 0; i < Math.max(1, Math.round(n * (diff < 1 ? 0.6 : diff))); i++) us.push(t); left *= 0.6; }
    for (let i = 0; left > 0 && us.length < 110; i++) { const [t, , c] = kinds[i % 3 && this.r() < 0.65 ? i % 3 : 0]; us.push(t); left -= c; }
    this.foes = []; const h = this.hall, k = this.from.length; this.from.forEach((p, j) => { const mine = us.filter((_, i) => i % k === j), at = g.map.spread(p.x, p.y, mine.length * 2); mine.forEach((t, i) => { const s = at[i * 2 % at.length] || at[0] || p, u = g.addUnit(t, 'e', s.x, s.y); u.max = u.hp = Math.round(u.hp * (1 + Math.max(0, w - 8) * 0.025)); this.foes.push(u); }); }); if (h) g.order(this.foes, 'amove', { x: h.x + 2, y: h.y + h.d.size + 1 }); g.hooks.surge?.(w, !!boss, this.sides()); }
  // keep them coming, and do not let one lost straggler hold up the game
  drive() { const g = this.g, h = this.hall; this.age++; this.foes = this.foes.filter(u => g.alive(u)); if (!this.foes.length) { this.fight = false; this.beaten = this.wave; if (this.wave < WAVES) this.offer(); return; }
    const t = h || g.bldgs('p')[0]; if (t) for (const u of this.foes) if (!u.order && !g.alive(u.target) || u.still > 8 && !(u.shooting > 0) && !(u.stun > 0)) { u.target = null; g.order([u], 'amove', { x: t.x + t.d.size / 2, y: t.y + t.d.size + 1 }); }
    if (this.age > 90 && this.foes.length <= 3 || this.age > 240) for (const u of this.foes) { if (t && D(u, t) > 18 && this.age > (this.foes.length <= 3 ? 160 : 300)) g.kill(u, null); else u.found = true; } }
  offer() { const g = this.g, all = this.all ||= bonuses(g), can = Object.keys(all).filter(k => this.wave >= (all[k].from || 0) && (this.taken[k] || 0) < (all[k].most || 99)), out = []; while (out.length < this.count && can.length) out.push(can.splice((this.r() * can.length) | 0, 1)[0]); this.from = this.pick(); this.left = BREAK; this.picking = out.map(k => ({ key: k, name: all[k].name, desc: all[k].desc, unit: all[k].unit, had: this.taken[k] || 0 })); g.hooks.choose?.(this.picking); }
  choose(i) { const c = this.picking?.[i]; if (!c) return false; this.taken[c.key] = (this.taken[c.key] || 0) + 1; this.picking = null; this.all[c.key].do(this); return true; }
  now() { if (!this.fight && !this.picking) this.left = Math.min(this.left, 0.01); }
}
