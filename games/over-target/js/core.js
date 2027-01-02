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

// Flight numbers are metres per second. The design note lists the published knots, km/h, feet and bomb weights.
export const CRAFT = {
  stuka: {
    id: 'stuka', era: 'WWII', name: 'Ju 87 Stuka', role: 'Dive bomber',
    blurb: 'Dive brakes, a 70° dive, reflector sight, and an automatic pull-out after release.',
    model: 'models/stuka.glb', scale: 1,
    cruise: 89, min: 42, max: 114, stall: 31, thrust: 16, drag: 7.2, induced: 3.4,
    maxBank: 0.85, maxPitch: 0.55, brakeDrag: 2.4, diveMax: 167, diveAngle: 1.22,
    startY: 1400, runY: 1400, sight: 'dive',
    hull: 70, stealth: 0, guns: 2, gunRate: 0.09, gunDmg: 4, gunSpeed: 720,
    bombs: 4, bombKind: 'dumb', bombMass: 250, bombName: 'SC 250', salvo: 1, stick: 1, rockets: 0, guided: 0,
    dive: 1, engine: 'prop', releaseAlt: 450, warnAlt: 700,
  },
  b17: {
    id: 'b17', era: 'WWII', name: 'B-17 Flying Fortress', role: 'Heavy bomber',
    blurb: 'Norden-style sight. Set the run, steer with the PDI, and the sight drops the stick.',
    model: 'models/b17.glb', scale: 1,
    cruise: 81, min: 48, max: 128, stall: 42, thrust: 12, drag: 6.4, induced: 4.2,
    maxBank: 0.42, maxPitch: 0.28, brakeDrag: 1, diveMax: 0, diveAngle: 0,
    startY: 1200, runY: 1200, sight: 'norden',
    hull: 140, stealth: 0, guns: 0, gunRate: 1, gunDmg: 0, gunSpeed: 0,
    bombs: 8, bombKind: 'dumb', bombMass: 227, bombName: 'AN-M64 500 lb', salvo: 8, stick: 8, rockets: 0, guided: 0,
    dive: 0, engine: 'prop', releaseAlt: 1200, warnAlt: 0,
  },
  a10: {
    id: 'a10', era: 'Modern', name: 'A-10 Strike', role: 'Close air support',
    blurb: 'CCIP and CCRP on the HUD, a targeting pod with laser, and the GAU-8 pipper.',
    model: 'models/a10.glb', scale: 1,
    cruise: 154, min: 72, max: 196, stall: 62, thrust: 22, drag: 8.5, induced: 3.1,
    maxBank: 0.95, maxPitch: 0.5, brakeDrag: 1.3, diveMax: 0, diveAngle: 0,
    startY: 900, runY: 900, sight: 'hud',
    hull: 110, stealth: 0.15, guns: 1, gunRate: 0.035, gunDmg: 9, gunSpeed: 1010,
    bombs: 6, bombKind: 'guided', bombMass: 227, bombName: 'Mk 82 / GBU-12', salvo: 1, stick: 1, rockets: 8, guided: 4,
    dive: 0.35, engine: 'jet', releaseAlt: 0, warnAlt: 0,
  },
  drone: {
    id: 'drone', era: 'Future', name: 'Wraith Wing', role: 'Stealth strike drone',
    blurb: 'Sensor-fused pod, GPS or laser bombs, and a glide bomb released from standoff.',
    model: 'models/drone.glb', scale: 1,
    cruise: 216, min: 78, max: 278, stall: 67, thrust: 28, drag: 7.4, induced: 2.6,
    maxBank: 1.05, maxPitch: 0.48, brakeDrag: 1, diveMax: 0, diveAngle: 0,
    startY: 1800, runY: 1800, sight: 'tgp',
    hull: 80, stealth: 0.55, guns: 0, gunRate: 1, gunDmg: 0, gunSpeed: 0,
    bombs: 6, bombKind: 'guided', bombMass: 113, bombName: 'SDB-class', salvo: 1, stick: 1, rockets: 0, guided: 6,
    dive: 0.15, engine: 'jet', releaseAlt: 0, warnAlt: 0, glide: 1,
  },
};

export const KEY = 'over-target-v1';
