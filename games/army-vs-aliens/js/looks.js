// The light, land and weather of each battlefield. All of them are the same green valley at different times and in different states.
const day = { zen: 0x3f74ae, hor: 0xd6dcda, gnd: 0x7d7a56, sun: 0xfff0d2, c1: 0x97a3ae, c2: 0xffffff, cloud: 0.45, elev: 44, az: 128, power: 3.9, amb: 0.8, haze: 0.0012 };
const land = { uG1: 0x44592a, uG2: 0x7f8a48, uD1: 0x54402c, uD2: 0x8a6d4c, uR1: 0x5d574c, uR2: 0x958c7c, uPatch: 0.72 };
const flora = { bh: 0.55, grass: 9000, g1: 0x5a6c34, g2: 0x97995a, gs: 1, rocks: 50, rs: 0.42, rockC: 0x928b80, trees: 150, tree: 'leaf', bark: 0x4a3a2c, t1: 0x3a5628, t2: 0x6c8440, ts: 0.7 };
const base = { sky: day, ground: land, flora, water: { y: -1.7, color: 0x1c3a36 }, grade: { ex: 0.98, sat: 1.02, tint: [1, 1, 1] }, wind: [-1.2, -1.2], war: 0.1 };
const mix = o => ({ ...base, ...o, sky: { ...day, ...o.sky }, ground: { ...land, ...o.ground }, flora: { ...flora, ...o.flora } });
const LOOKS = {
  valley: base,
  // low golden sun at the end of the day
  mill: mix({ sky: { zen: 0x4f6f9a, hor: 0xe6cfa8, sun: 0xffdca4, c1: 0xa89a92, c2: 0xfff0d4, elev: 36, az: 142, power: 4.2, amb: 0.95 }, flora: { g2: 0xb0a258, t2: 0x727a34 }, grade: { ex: 1.14, sat: 1.0, tint: [1.02, 1, 0.97] } }),
  // dry grass and pale stone
  quarry: mix({ ground: { uG1: 0x59602f, uG2: 0x98945a, uD1: 0x685540, uD2: 0xa48c68, uR1: 0x76705f, uR2: 0xb8ae98, uPatch: 0.6 }, flora: { g1: 0x74733a, g2: 0xb0a868, rocks: 150, rockC: 0xb0a690, t1: 0x3f5226, t2: 0x767a3c } }),
  // grey sky and thin rain
  yard: mix({ sky: { zen: 0x6a7884, hor: 0xb4bcbc, sun: 0xf0ece4, c1: 0x7c858c, c2: 0xd0d4d4, cloud: 0.85, power: 2.5, amb: 1.05, haze: 0.0022 }, ground: { uWet: 0.35 }, weather: { kind: 1, color: 0xc8d4dc, count: 1300 }, grade: { ex: 1.08, sat: 0.9, tint: [0.98, 1, 1.02] } }),
  // black trunks, ash and drifting embers under a red dusk
  burnt: mix({ sky: { zen: 0x54566a, hor: 0xd8a47a, sun: 0xffc08a, c1: 0x6e5a56, c2: 0xe8b890, cloud: 0.6, elev: 28, az: 144, power: 3.7, amb: 0.86, haze: 0.002 }, ground: { uG1: 0x3a4022, uG2: 0x6e6a3c, uD1: 0x2e2620, uD2: 0x5a4a3c, uPatch: 0.5 }, flora: { tree: 'dead', bark: 0x1f1a17, g1: 0x565428, g2: 0x88804a, ts: 0.8 }, weather: { kind: 3, color: 0xff7a28, count: 260, glow: 3 }, war: 0.5, grade: { ex: 1.45, sat: 0.92, tint: [1, 1, 0.98] } }),
  // the last light, with the ground glowing around the crater
  crater: mix({ sky: { zen: 0x33466e, hor: 0xc49a8e, sun: 0xffd0a8, c1: 0x5e5a72, c2: 0xd8b0a4, cloud: 0.55, elev: 32, az: 132, power: 3.3, amb: 0.95, haze: 0.0018 }, ground: { uG1: 0x39482a, uG2: 0x6a7040, uD1: 0x3e3026, uD2: 0x6c5644 }, weather: { kind: 3, color: 0xff7a28, count: 160, glow: 3 }, grade: { ex: 1.5, sat: 0.98, tint: [0.99, 1, 1.02] } }),
};
const PLACE = { 'Mill Road crossing': 'mill', 'Valley woods': 'mill', 'Quarry ridge': 'quarry', 'Old rail yard': 'yard', 'Burned forest': 'burnt', 'The Mothership crater': 'crater', 'Harlan Fort': 'crater' };
export const lookOf = place => LOOKS[PLACE[place] || 'valley'];
