// Random maps. The player picks what is switched on, and this file builds a battle from it: the land, both bases, the forces and the goal.
// Everything follows from a short code, so the same code always gives the same map. Nothing is drawn here; js/wildplan.js draws the plan.
// A map is only handed out after the checks in `judge`: every base, well, outpost and road can be reached, and both sides have about as much within reach.
import { UNITS, BUILDINGS, TECH, SIDES, OPENS, OFF, held } from './data.js';
import { T, rng } from './map.js';
import { Game, cx, cy } from './game.js';
import { dress, known } from './looks.js';

// ---------- the switches ----------
// Each list keeps its order, because a code stores a switch by its place in the list. New ones go at the end.
// look: the battlefield in looks.js that lends its ground or its sky. still: the picture for the loading screen.
export const LANDS = [
  { key: 'green', name: 'Green valley', look: 'valley', still: 'valley', say: 'green farmland' },
  { key: 'dry', name: 'Dry hills', look: 'quarry', still: 'quarry', say: 'dry hills and pale stone' },
  { key: 'gold', name: 'Golden fields', look: 'gold', still: 'meadow', say: 'tall golden grass' },
  { key: 'burnt', name: 'Burned forest', look: 'burnt', still: 'burnt', say: 'black trunks and ash' },
  { key: 'snow', name: 'Snow', look: 'pass', still: 'pass', say: 'snow and dark firs', dim: 0.83 },
  { key: 'rust', name: 'Red planet', look: 'rust', still: 'rust', say: 'rust-red sand under a foreign sun', far: true },
  { key: 'lagoon', name: 'Blue lagoon', look: 'lagoon', still: 'lagoon', say: 'palms and white sand, a long way from Earth', far: true },
  { key: 'oil', name: 'Oil country', look: 'oil', still: 'oil', say: 'black earth and old oil fields' },
  { key: 'autumn', name: 'Autumn orchards', look: 'autumn', still: 'autumn', say: 'orchards in red and gold' },
  { key: 'moon', name: 'White moon', look: 'moon', still: 'moon', say: 'hard light, black sky and trees of ice', far: true, dry: true, own: true }, // no air, so no weather and no water
  { key: 'salt', name: 'Salt flats', look: 'salt', still: 'salt', say: 'a white desert with long dust', far: true, dim: 0.83 },
  { key: 'thaw', name: 'Thawing fields', look: 'thaw', still: 'thaw', say: 'brown fields and the last old snow' },
].filter(l => known(l.look));
export const SKIES = [
  { key: 'day', name: 'Clear day', look: 'valley', say: 'The sky is clear' }, { key: 'dusk', name: 'Sunset', look: 'mill', say: 'The sun is going down' }, { key: 'fog', name: 'Morning fog', look: 'dawn', say: 'Morning fog hangs in the low ground' },
  { key: 'rain', name: 'Rain', look: 'storm', say: 'It has not stopped raining since yesterday' }, { key: 'night', name: 'Night', look: 'night', say: 'It is night, and nobody sees as far as by day' },
];
export const FEATS = [
  { key: 'river', name: 'River and bridges' }, { key: 'lake', name: 'Lake', needs: 'river' }, { key: 'woods', name: 'Deep woods' }, { key: 'farms', name: 'Farms and homes' }, { key: 'rocks', name: 'Rocky ground' }, { key: 'sites', name: 'Places to capture' },
];
// What either side may use. Which units belong to a switch is read from data.js, so later ones join in by themselves.
const flies = d => d.air || d.trains?.length && d.trains.every(t => UNITS[t].air) || d.w?.air, heavy = d => d.big && !d.air && !d.carry && d.lvl === 3;
export const FORCES = [
  { key: 'air', name: 'Aircraft', off: (k, d) => flies(d) }, { key: 'heavy', name: 'Tanks and giants', off: (k, d) => heavy(d) }, { key: 'hunt', name: 'Lone hunters', off: (k, d) => d.hunter || Object.values(UNITS).some(u => u.gunTech === k) },
  { key: 'orbit', name: 'Strikes from orbit', off: (k, d) => d.power || d.research?.length && d.research.every(t => TECH[t].power) }, { key: 'new', name: 'Newest weapons', off: k => OPENS[k] > 6 },
];
export const GOALS = [
  { name: 'Surprise' }, { name: 'Destroy the whole base' }, { name: { army: 'Strike the Ark', aliens: 'Strike the Command Post' } }, { name: 'Hold out' }, { name: 'Clear the outposts' }, { name: { army: 'Escort a convoy', aliens: 'Fill the hold with gold' } },
];
export const SIZES = [{ name: 'Surprise' }, { name: 'Small', n: [68, 76] }, { name: 'Medium', n: [88, 100] }, { name: 'Large', n: [112, 124] }];
export const SUPPLY = [{ name: 'Scarce', res: 0.7 }, { name: 'Normal', res: 1 }, { name: 'Plenty', res: 1.6 }];
export const FOES = [{ name: 'Light', diff: 0, enemy: 1, k: 0.6 }, { name: 'Even', diff: 1, enemy: 1, k: 1 }, { name: 'Strong', diff: 1, enemy: 2, k: 1.3 }, { name: 'Brutal', diff: 2, enemy: 2, k: 1.6 }];
export const STARTS = [{ name: 'Small camp' }, { name: 'Field base' }, { name: 'Whole army' }];
export const nameOf = (g, side) => typeof g.name === 'string' ? g.name : g.name[side];

const all = L => 2 ** L.length - 1, SEEDS = 2 ** 18;
export const fresh = () => (Math.random() * SEEDS) | 0;
export const plain = (side = 'army') => ({ side, goal: 0, size: 0, lands: all(LANDS), skies: all(SKIES), feats: all(FEATS), forces: all(FORCES), supply: 1, foe: 1, start: 0, seed: fresh() });
/** Every switch thrown at random, for a player who wants no choices at all. */
export function surprise(side) { const r = Math.random, some = L => L.reduce((m, _, i) => m + (r() < 0.72 ? 2 ** i : 0), 0); return { side: side || (r() < 0.5 ? 'army' : 'aliens'), goal: 0, size: 0, lands: all(LANDS), skies: all(SKIES), feats: some(FEATS) | (r() < 0.7 ? 1 : 0), forces: some(FORCES), supply: (r() * 3) | 0, foe: +(localStorage.getItem('ava.diff') ?? 1), start: (r() * 3) | 0, seed: fresh() }; }

// ---------- codes ----------
// 13 letters and digits. Letters that look like digits are left out, and four bits check for typing mistakes.
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', FIELDS = [['v', 2], ['side', 1], ['goal', 3], ['size', 2], ['lands', 12], ['skies', 6], ['feats', 6], ['forces', 5], ['supply', 2], ['foe', 2], ['start', 2], ['seed', 18]];
const sum = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h ^ h >>> 9 ^ h >>> 18) & 15; };
export function encode(c) { const b = FIELDS.map(([k, n]) => (k === 'v' ? 1 : k === 'side' ? +(c.side === 'aliens') : c[k]).toString(2).padStart(n, '0')).join(''), w = b + sum(b).toString(2).padStart(4, '0'); return w.match(/.{5}/g).map(q => ABC[parseInt(q, 2)]).join('').replace(/^(.{4})(.{4})/, '$1-$2-'); }
/** The switches behind a code, or null when it is not one. */
export function decode(code) { const s = String(code || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); if (s.length !== 13 || [...s].some(c => !ABC.includes(c))) return null; const w = [...s].map(c => ABC.indexOf(c).toString(2).padStart(5, '0')).join(''), b = w.slice(0, 61); if (sum(b) !== parseInt(w.slice(61), 2)) return null;
  const c = {}; let at = 0; for (const [k, n] of FIELDS) { c[k] = parseInt(b.slice(at, at += n), 2); } if (c.v !== 1 || c.goal >= GOALS.length || c.supply >= 3 || c.start >= 3) return null; delete c.v; c.side = c.side ? 'aliens' : 'army'; return c; }

// ---------- building one ----------
const has = (mask, L, key) => { const i = L.findIndex(q => q.key === key); return i >= 0 && !!(mask >> i & 1); };
const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h ^ h >>> 15; };
const list = u => Object.entries(u).flatMap(([k, n]) => Array(Math.max(0, Math.round(n))).fill(k));
// what each side starts with: a small camp, a field base, a whole army
const FORCE = {
  army: [{ units: { engineer: 5, rifleman: 3, gunner: 1 }, bldg: ['hq', 'barracks', 'farm'] }, { units: { engineer: 6, rifleman: 6, gunner: 2, rocket: 2, medic: 1, jeep: 1 }, bldg: ['hq', 'barracks', 'motor', 'farm', 'tower'] }, { units: { engineer: 9, rifleman: 12, gunner: 5, rocket: 5, sniper: 2, medic: 3, tank: 2 }, bldg: ['hq', 'barracks', 'motor', 'workshop', 'depot', 'farm', 'tower', 'tower'] }],
  aliens: [{ units: { mole: 5, grey: 3, toad: 1 }, bldg: ['ark', 'genelab', 'vats'] }, { units: { mole: 6, grey: 5, slothcat: 3, toad: 2, eel: 1, reptile: 1, jelly: 1 }, bldg: ['ark', 'genelab', 'works', 'vats', 'mast'] }, { units: { mole: 9, grey: 10, slothcat: 8, toad: 4, reptile: 4, eel: 3, jelly: 2, tortoise: 2 }, bldg: ['ark', 'genelab', 'works', 'splicer', 'smelter', 'vats', 'mast', 'mast'] }],
};
const POST = { army: [{ rifleman: 4, gunner: 1 }, { rifleman: 5, gunner: 2, rocket: 1 }, { rifleman: 6, gunner: 3, rocket: 2, medic: 1 }], aliens: [{ grey: 3, slothcat: 3 }, { grey: 5, slothcat: 3, toad: 2 }, { grey: 6, reptile: 3, toad: 3, eel: 1 }] };
const KIT = { army: { tow: 'tower', pop: 'tent', drop: 'depot', hide: 'bunker', hero: 'officer', hall: 'hq' }, aliens: { tow: 'mast', pop: 'habitat', drop: 'smelter', hide: 'burrow', hero: 'vael', hall: 'ark' } };
const need = units => list(units).reduce((s, k) => s + UNITS[k].pop, 0);
/** Troops and buildings for one side, with enough room for everyone and nothing that is switched off. */
function camp(side, start, k, more = 0) { const F = FORCE[side][start], K = KIT[side], units = {}; for (const [t, n] of Object.entries(F.units)) if (!held(t)) units[t] = UNITS[t].worker ? n : Math.max(1, Math.round(n * k));
  if (start === 2) for (const [t, d] of Object.entries(UNITS)) if (d.side === side && OPENS[t] > 6 && d.pop < 4 && !held(t)) units[t] = 1; // one of each newer kind
  const bldg = F.bldg.filter(b => !held(b)).concat(Array(more).fill(K.tow)), room = Math.ceil((need(units) + 6 - BUILDINGS[K.hall].pop) / BUILDINGS[K.pop].pop); return { units, bldg: bldg.concat(Array(Math.max(1, room)).fill(K.pop)) }; }

// Plans are laid out with your base at the left and the enemy at the right, a river running from top to bottom between them. Then the whole plan is turned or mirrored.
const PLANS = [{ home: [0.17, 0.8], foe: [0.83, 0.2] }, { home: [0.165, 0.5], foe: [0.835, 0.5] }, { home: [0.17, 0.67], foe: [0.83, 0.33] }];
const turn = k => ([x, y]) => { if (k & 1) x = 1 - x; if (k & 2) y = 1 - y; return k & 4 ? [y, x] : [x, y]; };
// a road through these points without sharp corners
const curve = P => P.length < 3 ? P : P.slice(1).flatMap((b, i) => { const a = P[i], o = P[i - 1] || a, n = P[i + 2] || b; return [0, 1, 2, 3].slice(i ? 1 : 0).concat(4).map(s => { const t = s / 4, q = t * t, c = q * t; return [0, 1].map(k => 0.5 * (2 * a[k] + (b[k] - o[k]) * t + (2 * o[k] - 5 * a[k] + 4 * b[k] - n[k]) * q + (3 * a[k] - o[k] - 3 * b[k] + n[k]) * c)); }); });
const A = ['Copper', "Widow's", 'Crow', "Miller's", 'Ash', 'Lantern', 'Hawthorn', 'Sparrow', "Tanner's", 'Cold', 'Long', "Bishop's", 'Fox', 'Iron', 'Juniper', 'Hollow', "Gunner's", 'Blackbird', 'Mercy', 'Old Harlan', 'Thunder', "Ransom's", 'Quiet', 'Stony'];

/** Builds the battle behind a set of switches. Gives { cfg, code, L, g, facts, fair }: g is the battle as it stands at the first moment. */
export function make(cfg) { const side = cfg.side, them = side === 'army' ? 'aliens' : 'army', R = tag => rng(hash(cfg.seed, tag) || 1), pick = (L, r) => L[Math.min(L.length - 1, (r() * L.length) | 0)], on = (mask, L) => { const q = L.filter((_, i) => mask >> i & 1); return q.length ? q : L; };
  // what is switched off is off for both sides
  OFF.clear(); const no = FORCES.filter((_, i) => !(cfg.forces >> i & 1)); for (const D of [UNITS, BUILDINGS, TECH]) for (const [k, d] of Object.entries(D)) if (no.some(f => f.off(k, d))) OFF.add(k);
  const land = pick(on(cfg.lands, LANDS), R('land')), sky = land.own ? { key: 'own', look: land.look, say: 'Nothing moves but the dust under your boots' } : pick(on(cfg.skies, SKIES), R('sky')), is = k => has(cfg.feats, FEATS, k), foe = FOES[cfg.foe], supply = SUPPLY[cfg.supply];
  const goal = cfg.goal || [1, 1, 2, 2, 3, 4, 4, 5][(R('goal')() * 8) | 0], zs = cfg.size || (goal === 5 ? 2 + (R('size')() * 2 | 0) : 1 + (R('size')() * 3 | 0)), [a, b] = SIZES[zs].n, size = a + ((R('n')() * ((b - a) / 4 + 1)) | 0) * 4;
  const K = KIT[side], E = KIT[them], river = is('river') && !land.dry, farms = is('farms') && !land.far, place = land.own ? land.name : `${land.name}, ${sky.name.toLowerCase()}`; dress(place, land.look, sky.look, land.dim);
  let best = null; for (let k = 0; k < 60; k++) { const L = draft(k), g = new Game({ side, level: { ...L, enemy: Math.max(0, Math.min(3, L.enemy + L.diff - 1)) }, seed: L.seed, diff: L.diff, luck: 1 }), j = judge(g, L); if (j.ok && (!best || j.fair > best.fair)) best = { L, g, fair: j.fair, tries: k + 1 }; if (!best && k === 59) throw new Error('No fair map for ' + encode(cfg)); if (best && best.fair > 0.86 - k * 0.02) break; }
  return { cfg, code: encode(cfg), ...best, land, sky, goal, facts: facts(best.g, land, sky, { river, farms }) };

  function draft(k) { const r = R('map' + k), jit = d => (r() - 0.5) * 2 * d, P = PLANS[goal === 5 ? side === 'army' ? 0 : 1 : (r() * 3) | 0], q = (r() * 8) | 0, at = turn(q), J = ([x, y], d) => at([x + jit(d), y + jit(d)]), home = at(P.home), away = at(P.foe);
    const spans = pick(size < 80 ? [[0.5], [0.28, 0.72], [0.25, 0.6], [0.4, 0.75]] : [[0.2, 0.5, 0.8], [0.2, 0.5, 0.8], [0.3, 0.7], [0.24, 0.62], [0.5]], r).map(s => s + jit(0.03)), ends = [0.04, ...spans, 0.96], gap = ends.slice(1).map((s, i) => [s - ends[i], (s + ends[i]) / 2]).sort((a, b) => b[0] - a[0])[0];
    const wild = { turns: 0.5 + r() * 0.9, phase: r() * 6.283, bend: 0.02 + r() * 0.035, spans, lake: river && is('lake') ? { at: gap[1], size: size * (0.035 + r() * 0.02) } : null, woods: is('woods') ? 0.5 : 0.58, most: Math.round(is('woods') ? Math.min(5200, size * size * (0.33 + r() * 0.06)) : size * size * 0.13), farms: farms ? 1.1 + r() * 0.5 : 0, rocks: is('rocks') ? 1.5 + r() * 0.9 : 0.35, wells: cfg.supply + (size > 84 ? 1 : 0), near: cfg.supply + (size > 100 ? 1 : 0) }; if (goal === 5 && side === 'aliens') { wild.wells = Math.max(2, wild.wells); wild.near = 2; } // the hold takes more than one outcrop can give
    const roads = []; // both bases have a road out of the valley. Without a river, side roads go round the middle as well
    const out = ([x, y], d) => [[x, y], [d < 0 ? 0.01 : 0.99, y + jit(0.08)]]; roads.push(out(P.home, -1).map(at), out(P.foe, 1).map(at));
    if (!river) { const hi = Math.min(P.home[1], P.foe[1]), lo = Math.max(P.home[1], P.foe[1]); roads.push([home, J([P.home[0] + 0.05, hi - 0.1 > 0.12 ? hi - 0.2 : 0.14], 0.03), J([0.52, 0.16], 0.04), away]); if (r() < 0.7 || goal === 4) roads.push([home, J([0.48, 0.86], 0.04), J([P.foe[0] - 0.05, Math.min(0.86, lo + 0.15)], 0.03), away]); }
    const map = { vert: !(q & 4), home, foe: away, roads: roads.map(curve), wild }, L = { name: '', place, size, seed: 1 + hash(cfg.seed, 'seed', k) % 89999, random: true, diff: foe.diff, enemy: foe.enemy, map, river, sites: is('sites') ? size < 80 ? 1 : size < 104 ? 2 : 3 : 0, goal: 'destroy', wave: cfg.foe - 1 + cfg.start, army: Math.round([45, 70, 100, 140][cfg.foe] * (0.7 + 0.2 * zs) * (0.85 + 0.15 * cfg.start)) };
    if (sky.key === 'night') L.night = { p: 0.85, e: 0.85 };
    const mine = camp(side, cfg.start, 1, goal === 3 || goal === 5 ? 1 : 0), foes = camp(them, cfg.start, foe.k * (goal === 3 ? 0.7 : 1) * [1, 1.2, 1.45][cfg.start], cfg.foe + cfg.start); // somebody who attacks at once meets a garrison
    if (cfg.start) foes.bldg.push(...Array(cfg.start).fill(E.hide)); mine.units[K.hero] = 1;
    const res = [{ a: 400, b: 450, c: 150 }, { a: 550, b: 600, c: 300 }, { a: 800, b: 900, c: 550 }][cfg.start]; L.start = { res: Object.fromEntries(Object.entries(res).map(([k, n]) => [k, Math.round(n * supply.res / 50) * 50])), units: list(mine.units), bldg: mine.bldg }; L.enemyStart = { units: list(foes.units), bldg: foes.bldg }; L.startLvl = cfg.start ? 2 : 1; L.enemyLvl = cfg.start ? 2 + (cfg.start > 1 ? 1 : 0) : 1;
    const post = (p, t, tier, tag) => ({ at: J(p, 0.03), bldg: tag ? [E.drop, E.tow, ...(tier && cfg.start + cfg.foe > 2 ? [E.hide] : [])] : [E.tow, ...(tier ? [E.hide] : [])], ...(tag ? { tag } : {}), units: list(Object.fromEntries(Object.entries(POST[them][t]).filter(([k]) => !held(k)).map(([k, n]) => [k, n * (0.7 + 0.3 * cfg.foe)]))) }), t = Math.min(2, (cfg.start + (cfg.foe > 1 ? 1 : 0)));
    const hall = BUILDINGS[E.hall].name; L.target = E.hall;
    if (goal === 1) { delete L.target; L.goal = 'destroy'; } if (goal === 2) L.goal = 'kill'; if (goal === 3) { delete L.target; L.goal = 'survive'; L.time = [0, 480, 600, 720][zs]; }
    if (goal === 4) { L.goal = 'mission'; const spots = P === PLANS[1] ? [[0.6, 0.2], [0.56, 0.52], [0.6, 0.82]] : [[0.58, 0.8], [0.57, 0.5], river ? [0.6, 0.17] : [0.42, 0.18]]; L.camps = spots.map((p, i) => post(p, t, i === 1 ? 1 : 0, 'post')); L.stages = [{ t: 'smash', tag: 'post', goal: 'Destroy the three outposts', mark: 'Outpost', say: `Each one is built around a ${BUILDINGS[E.drop].name}. Break that building and the outpost is finished.` }, { t: 'smash', type: E.hall, say: `Their outposts are gone. Bring everything you have and break the ${hall}.` }]; }
    if (goal === 5 && side === 'army') { L.goal = 'mission'; delete L.target; map.exit = [J([0.7, 0.72], 0.02), at([0.985, 0.8 + jit(0.05)])]; map.by = spans.length >> 1; L.camps = [post([0.62, 0.62], t, 1), post([0.84, 0.75], t, 1)]; const few = n => n * (0.7 + 0.3 * cfg.foe) * (0.8 + 0.25 * cfg.start);
      L.stages = [{ t: 'army', n: L.start.units.filter(u => UNITS[u].w && !UNITS[u].worker).length + 9 + 2 * cfg.foe, say: 'The trucks leave when you have people to send with them. Two nests sit beside the road, so bring a few rockets.' }, { t: 'escort', units: { transport: 5 }, need: 3, hp: 420, to: 'the edge of the map', say: 'They only drive while your troops walk beside them, and they stop when the enemy is close. Go ahead and clear the road.', ambush: [{ at: 0.3, units: list({ slothcat: few(6) }) }, { at: 0.55, units: list({ slothcat: few(4), grey: few(3) }), left: 1 }, { at: 0.8, units: list({ grey: few(4), toad: few(2) }) }] }]; }
    if (goal === 5 && side === 'aliens') { L.goal = 'mission'; delete L.target; L.keep = K.hall; L.keepHp = 2600; const w = n => n * (0.7 + 0.3 * cfg.foe) * (0.8 + 0.25 * cfg.start), u = o => Object.fromEntries(Object.entries(o).filter(([k]) => !held(k)).map(([k, n]) => [k, Math.max(1, Math.round(w(n)))]));
      L.stages = [{ t: 'haul', calm: 1, k: 'c', n: 3000 + 600 * zs, say: 'Put most of your moles on gold, and build a Smelter beside the next outcrop. What you spend still counts. They come from two sides.', waves: { first: 100, every: 64, from: [at([0.24, 0.04]), at([0.24, 0.96])], mix: [{ rifleman: 3 }, { rifleman: 4, gunner: 1 }, { bike: 3, rifleman: 2 }, { rifleman: 5, gunner: 2 }, { jeep: 2, rifleman: 4 }, { rifleman: 5, rocket: 2, gunner: 2 }, { tank: 1, rifleman: 5, gunner: 1 }].map(u) } }]; }
    // an outpost stands in a clearing, with a track to the base behind it
    for (const c of L.camps || []) { (map.open ||= []).push([...c.at, 7]); if (goal === 4) map.roads.push(curve([away, [(away[0] + c.at[0]) / 2 + jit(0.03), (away[1] + c.at[1]) / 2 + jit(0.03)], c.at])); }
    const n = R('name'), tail = river ? wild.lake ? ['Lake', 'Water', 'Mere', 'Shore'] : spans.length === 1 ? ['Bridge', 'Crossing', 'Ford'] : ['River', 'Bend', 'Banks', 'Fords'] : is('rocks') ? ['Ridge', 'Bluff', 'Gap', 'Stones'] : is('woods') ? ['Wood', 'Thicket', 'Hollow'] : ['Flats', 'Field', 'Plain']; L.name = `${pick(A, n)} ${pick(tail, n)}`; L.still = land.still;
    L.story = story(L, goal, land, sky, side, { spans: river ? spans.length : 0 }); L.won = side === 'army' ? `${L.name} is yours, Lieutenant.` : `${L.name} belongs to the Collectors now.`; return L; } }

function story(L, goal, land, sky, side, q) { const A = side === 'army', F = SIDES[A ? 'aliens' : 'army'], hall = BUILDINGS[F.hall].name, cross = q.spans === 1 ? 'There is only one bridge, and they know it too.' : q.spans ? `${q.spans === 2 ? 'Two' : 'Three'} bridges cross the river.` : 'No river in the way, and no river to hide behind.';
  const want = [0, `Leave none of their buildings standing.`, `Find their ${hall} and break it. Nothing else matters.`, `Dig in and hold for ${L.time / 60} minutes. They will keep coming.`, `Three outposts guard the way to their ${hall}. Take them first.`, A ? 'Five trucks full of people need a way out. Walk them through.' : 'There is gold in this ground. Fill the hold before they stop you.'][goal];
  return [`${L.name}: ${land.say}. ${sky.say}.`, `${cross} ${want}`]; }

// ---------- is it a good map? ----------
const open = (M, x, y, d) => { let n = 0; for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (i * i + j * j <= d * d && M.buildable(x + i, y + j)) n++; return n; };
const long = w => { let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i].x - w[i - 1].x, w[i].y - w[i - 1].y); return l; };
/** ok: everything can be reached and everyone has room. fair: 1 when both sides have just as much within reach, less when they don't. */
export function judge(g, L) { const M = g.map, N = M.n, no = why => ({ ok: false, why }), H = ['p', 'e'].map(s => g.bldgs(s).find(b => b.d.hall)); if (!H[0] || !H[1]) return no('no hall'); const door = H.map(h => M.spread(h.x + 2, h.y + h.d.size + 1, 1)[0]); if (!door[0] || !door[1]) return no('no door');
  // how far every tile is from each hall on foot, all at once
  const far = door.map(d => flood(M, d)), reach = (k, x, y, d = 1.9) => { let m = 1e9; for (let j = -Math.ceil(d); j <= d; j++) for (let i = -Math.ceil(d); i <= d; i++) if (M.in(x + i, y + j)) m = Math.min(m, far[k][(y + j) * N + x + i]); return m; }, tile = p => [Math.floor(p.x), Math.floor(p.y)];
  const apart = reach(0, ...tile(door[1])); if (apart > 1e8) return no('no way to the enemy'); if (Math.hypot(H[0].x - H[1].x, H[0].y - H[1].y) < N * 0.5) return no('too close');
  if (g.bldgs('p').length < L.start.bldg.length || g.bldgs('e').filter(b => !b.post).length < L.enemyStart.bldg.length) return no('no room for a base');
  for (const s of ['p', 'e']) for (const b of g.bldgs(s)) if (reach(0, Math.floor(cx(b)), Math.floor(cy(b)), b.d.size / 2 + 1) > 1e8) return no('a building is walled in');
  for (const u of g.live) if (u.cls === 'unit' && !u.air && !u.d.naval && reach(0, ...tile(u)) > 1e8) return no('a unit is shut in');
  // what each side can dig, cut and build on
  const score = [0, 1].map(k => { const A = g.fac['pe'[k]] === 'army', want = A ? 'oil' : 'gold', wells = g.ents.filter(e => e.kind === want).map(e => reach(k, e.x, e.y, 2)).filter(d => d < 1e8).sort((a, b) => a - b), trees = g.ents.filter(e => e.kind === 'tree' && reach(k, e.x, e.y, 1) < 22).length, room = open(M, H[k].x + 2, H[k].y + 2, 13); return { near: wells[0] ?? 1e9, wells: wells.reduce((s, d) => s + 1 / (12 + d), 0), trees, room }; });
  for (const s of score) { if (s.near > 24) return no('no supplies close by'); if (s.trees < 14) return no('no wood close by'); if (s.room < 190) return no('no room to build'); }
  for (const b of g.live) if (b.d?.site && Math.min(reach(0, Math.floor(cx(b)), Math.floor(cy(b)), 3), reach(1, Math.floor(cx(b)), Math.floor(cy(b)), 3)) > 1e8) return no('a place cannot be reached');
  for (const c of g.quest?.camps || []) { if (c.bs.length < c.c.bldg.length) return no('an outpost is missing'); const b = c.bs[0]; if (Math.hypot(b.x - H[0].x, b.y - H[0].y) < Math.min(26, N * 0.3)) return no('an outpost is too close'); }
  if (M.track) { const P = M.track, e = P[P.length - 1]; if (Math.min(e[0], e[1], N - e[0], N - e[1]) > 4) return no('the road ends early'); for (const [x, y] of P) { const i = Math.floor(y) * N + Math.floor(x); if (M.in(Math.floor(x), Math.floor(y)) && (M.t[i] === T.WATER || M.t[i] === T.ROCK || M.block[i] === 2 || M.block[i] === 5)) return no('the road is blocked'); } }
  const gates = [...(L.stages || []).flatMap(s => s.waves?.from || []).map(([x, y]) => [x * N, y * N]), ...(L.goal === 'survive' ? [[M.eBase.x, 3]] : [])]; for (const [x, y] of gates) { const p = M.spread(x, y, 1)[0]; if (!p || reach(0, ...tile(p)) > 1e8) return no('attackers cannot come'); if (reach(0, ...tile(p)) < 26) return no('attackers start too close'); }
  const even = (a, b) => Math.min(a, b) / Math.max(a, b); return { ok: true, apart, score, fair: Math.min(even(score[0].wells, score[1].wells), even(Math.min(score[0].trees, 60), Math.min(score[1].trees, 60)) ** 0.5, even(score[0].room, score[1].room) ** 0.5) }; }
function flood(M, from) { const N = M.n, d = new Float32Array(N * N).fill(1e9), q = new Int32Array(N * N * 2); let a = 0, b = 0; const s = Math.floor(from.y) * N + Math.floor(from.x); d[s] = 0; q[b++] = s; while (a < b) { const i = q[a++], x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, k = Y * N + X; if (M.walk(X, Y) && d[k] > 1e8) { d[k] = d[i] + 1; q[b++] = k; } } } return d; }

const facts = (g, land, sky, q) => { const M = g.map, n = M.bridges.length, s = g.live.filter(b => b.d?.site).length; return [`${M.n} by ${M.n}`, q.river ? `${n} ${n === 1 ? 'bridge' : 'bridges'}` : 'no river', `${g.ents.filter(e => e.kind === 'tree').length} trees`, ...(q.farms ? [`${M.houses.length} homes and barns`] : []), ...(s ? [`${s} ${s === 1 ? 'place' : 'places'} to capture`] : [])]; };
