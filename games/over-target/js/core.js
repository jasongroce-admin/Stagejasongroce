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
  // collapse is the debris thrown by one building. chunks are the pre-fractured pieces that switch in on a hard hit.
  light:    { name: 'Light',    dpr: 1,    shadows: 0, shadowSize: 1024, particles: 420,  debris: 900,   chunks: 36,  collapse: 280,  bloom: 0, dof: 0, smoke: 18, terrain: 129, haze: 0.00018 },
  balanced: { name: 'Balanced', dpr: 1.15, shadows: 1, shadowSize: 1536, particles: 900,  debris: 2200,  chunks: 90,  collapse: 700,  bloom: 1, dof: 0, smoke: 36, terrain: 193, haze: 0.00014 },
  high:     { name: 'High',     dpr: 1.25, shadows: 1, shadowSize: 2048, particles: 1600, debris: 4200,  chunks: 180, collapse: 1400, bloom: 1, dof: 1, smoke: 56, terrain: 257, haze: 0.00011 },
  ultra:    { name: 'Ultra',    dpr: 1.25, shadows: 1, shadowSize: 4096, particles: 2800, debris: 9000,  chunks: 360, collapse: 2800, bloom: 1, dof: 1, smoke: 96, terrain: 321, haze: 0.00009 },
};

export const MAP = { size: 4200, half: 2100 };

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
