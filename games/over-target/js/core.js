// Shared numbers, quality tiers and a seeded random source so a drop can be replayed the same way.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = Math.imul(s ^ s >>> 15, 2246822519) + 3266489917 | 0;
    return (s >>> 0) / 4294967296;
  };
}

export const QUALITY = {
  // buildings is the town budget. collapse is debris from one house; large sites throw more, up to the debris cap.
  light:    { name: 'Light',    dpr: 1,    shadows: 0, shadowSize: 1024, particles: 420,  debris: 1200,  chunks: 16, collapse: 160,  buildings: 900,  trees: 240, bloom: 0, dof: 0, smoke: 18, terrain: 129, haze: 0.00012 },
  balanced: { name: 'Balanced', dpr: 1.1,  shadows: 1, shadowSize: 1536, particles: 900,  debris: 2800,  chunks: 28, collapse: 360,  buildings: 1800, trees: 520, bloom: 1, dof: 0, smoke: 36, terrain: 193, haze: 0.00009 },
  high:     { name: 'High',     dpr: 1.2,  shadows: 1, shadowSize: 2048, particles: 1600, debris: 5200,  chunks: 40, collapse: 700,  buildings: 2600, trees: 800, bloom: 1, dof: 1, smoke: 56, terrain: 225, haze: 0.00007 },
  ultra:    { name: 'Ultra',    dpr: 1.25, shadows: 1, shadowSize: 4096, particles: 2800, debris: 10000, chunks: 56, collapse: 1200, buildings: 3600, trees: 1200, bloom: 1, dof: 1, smoke: 96, terrain: 257, haze: 0.000055 },
};

export const MAP = { size: 9600, half: 4800 };

// Town pads. Terrain flattens these, and the street grids are laid out from the same centres.
export const TOWNS = [
  { id: 'harwick', name: 'Harwick', x: -180, z: 420, r: 340, kind: 'town' },
  { id: 'redmill', name: 'Redmill', x: 1680, z: -260, r: 280, kind: 'industry' },
  { id: 'station', name: 'Low Station', x: 260, z: -1880, r: 260, kind: 'rail' },
  { id: 'chapel', name: 'Chapel End', x: -1760, z: 980, r: 210, kind: 'village' },
  { id: 'ford', name: 'Fordham', x: 420, z: 1760, r: 200, kind: 'village' },
];

// Roads drawn on the terrain and flattened a little under the heightfield.
export const ROADS = [
  [-180, 420, 1680, -260],
  [-180, 420, 260, -1880],
  [-180, 420, -1760, 980],
  [-180, 420, 420, 1760],
  [1680, -260, 260, -1880],
  [260, -1880, 420, 1760],
];

export const CRAFT = {
  stuka: {
    id: 'stuka', era: 'WWII', name: 'Ju 87 Stuka', role: 'Dive bomber',
    blurb: 'Slow, tight turns, steep dives. Four dumb bombs and a pair of machine guns.',
    model: 'models/stuka.glb', scale: 1,
    cruise: 62, min: 38, max: 118, accel: 18, turn: 1.15, pitch: 1.05, roll: 1.7,
    hull: 70, stealth: 0, guns: 2, gunRate: 0.09, gunDmg: 4, gunSpeed: 720,
    bombs: 4, bombKind: 'dumb', bombMass: 250, salvo: 1, rockets: 0, guided: 0,
    dive: 1, engine: 'prop',
  },
  a10: {
    id: 'a10', era: 'Modern', name: 'A-10 Strike', role: 'Close air support',
    blurb: 'Heavy and steady. GAU-8 gun, rockets, and laser-guided bombs over several passes.',
    model: 'models/a10.glb', scale: 1,
    cruise: 118, min: 72, max: 188, accel: 28, turn: 0.92, pitch: 0.88, roll: 1.45,
    hull: 110, stealth: 0.15, guns: 1, gunRate: 0.035, gunDmg: 9, gunSpeed: 980,
    bombs: 4, bombKind: 'guided', bombMass: 500, salvo: 1, rockets: 8, guided: 4,
    dive: 0.35, engine: 'jet',
  },
  drone: {
    id: 'drone', era: 'Future', name: 'Wraith Wing', role: 'Stealth strike drone',
    blurb: 'Fast flying wing. Hard for flak to hold. Six guided bombs from the internal bay.',
    model: 'models/drone.glb', scale: 1,
    cruise: 148, min: 88, max: 230, accel: 36, turn: 0.78, pitch: 0.74, roll: 1.25,
    hull: 80, stealth: 0.55, guns: 0, gunRate: 1, gunDmg: 0, gunSpeed: 0,
    bombs: 6, bombKind: 'guided', bombMass: 400, salvo: 1, rockets: 0, guided: 6,
    dive: 0.15, engine: 'jet',
  },
};

export const KEY = 'over-target-v1';
