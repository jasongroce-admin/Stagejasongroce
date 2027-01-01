// The light, land and weather of each battlefield. All of them are the same green valley at different times and in different states.
const day = { zen: 0x3f74ae, hor: 0xd6dcda, gnd: 0x7d7a56, sun: 0xfff0d2, c1: 0x97a3ae, c2: 0xffffff, cloud: 0.45, elev: 40, az: 158, power: 5.0, amb: 0.8, haze: 0.0012 };
const land = { uG1: 0x3a4f28, uG2: 0x76804a, uD1: 0x54402c, uD2: 0x8a6d4c, uR1: 0x5d574c, uR2: 0x958c7c, uPatch: 0.72 };
const flora = { bh: 0.55, grass: 9000, g1: 0x5a6c34, g2: 0x97995a, gs: 1, rocks: 50, rs: 0.42, rockC: 0x928b80, trees: 150, tree: 'leaf', bark: 0x4a3a2c, t1: 0x3a5628, t2: 0x6c8440, ts: 0.7 };
const base = { sky: day, ground: land, flora, water: { y: -1.7, color: 0x1d4a4a }, grade: { ex: 1.2, sat: 1.0, tint: [1, 1, 1] }, wind: [-1.2, -1.2], war: 0.1, mist: 0.09, clouds: 0.75 };
const mix = o => ({ ...base, ...o, sky: { ...day, ...o.sky }, ground: { ...land, ...o.ground }, flora: { ...flora, ...o.flora } });
const LOOKS = {
  valley: base,
  // low golden sun at the end of the day
  mill: mix({ sky: { zen: 0x4f6f9a, hor: 0xe6cfa8, sun: 0xffdca4, c1: 0xa89a92, c2: 0xfff0d4, elev: 32, az: 164, power: 4.2, amb: 0.95 }, flora: { g2: 0xb0a258, t2: 0x727a34 }, grade: { ex: 1.3, sat: 1.06, tint: [1.02, 1, 0.98] }, mist: 0.1 }),
  // dry grass and pale stone
  quarry: mix({ ground: { uG1: 0x59602f, uG2: 0x98945a, uD1: 0x685540, uD2: 0xa48c68, uR1: 0x76705f, uR2: 0xb8ae98, uPatch: 0.6 }, flora: { g1: 0x74733a, g2: 0xb0a868, rocks: 150, rockC: 0xb0a690, t1: 0x3f5226, t2: 0x767a3c } }),
  // grey sky and thin rain
  yard: mix({ sky: { zen: 0x6a7884, hor: 0xb4bcbc, sun: 0xf0ece4, c1: 0x7c858c, c2: 0xd0d4d4, cloud: 0.85, power: 2.5, amb: 1.05, haze: 0.0022 }, ground: { uWet: 0.35 }, weather: { kind: 1, color: 0xc8d4dc, count: 1300 }, mist: 0.12, clouds: 0.3, grade: { ex: 1.08, sat: 0.9, tint: [0.98, 1, 1.02] } }),
  // black trunks, ash and drifting embers under a red dusk
  burnt: mix({ sky: { zen: 0x54566a, hor: 0xd8a47a, sun: 0xffc08a, c1: 0x6e5a56, c2: 0xe8b890, cloud: 0.6, elev: 30, az: 160, power: 3.7, amb: 0.86, haze: 0.002 }, ground: { uG1: 0x3a4022, uG2: 0x6e6a3c, uD1: 0x2e2620, uD2: 0x5a4a3c, uPatch: 0.5 }, flora: { tree: 'dead', bark: 0x1f1a17, g1: 0x565428, g2: 0x88804a, ts: 0.8 }, weather: { kind: 3, color: 0xff7a28, count: 260, glow: 3 }, mist: 0.08, war: 0.5, grade: { ex: 1.45, sat: 0.92, tint: [0.97, 1, 1.03], hi: [1.03, 1, 0.96] } }),
  // the last light, with the ground glowing around the crater
  crater: mix({ sky: { zen: 0x33466e, hor: 0xc49a8e, sun: 0xffd0a8, c1: 0x5e5a72, c2: 0xd8b0a4, cloud: 0.55, elev: 33, az: 162, power: 3.3, amb: 0.95, haze: 0.0018 }, ground: { uG1: 0x39482a, uG2: 0x6a7040, uD1: 0x3e3026, uD2: 0x6c5644 }, weather: { kind: 3, color: 0xff7a28, count: 160, glow: 3 }, mist: 0.07, grade: { ex: 1.5, sat: 0.98, tint: [0.96, 1, 1.05], hi: [1.03, 1, 0.96] } }),
  // a clear night under a high moon: blue and dim, with lamps in the windows. Everything still has to be easy to see
  night: mix({ sky: { zen: 0x1a2a4c, hor: 0x40587c, gnd: 0x2a3040, sun: 0xa8c4f4, c1: 0x1c2638, c2: 0x5a6e90, cloud: 0.35, elev: 46, az: 150, power: 3.6, amb: 1.7, haze: 0.0016, star: 0.9 }, ground: { uG1: 0x33452c, uG2: 0x667450 }, flora: { g1: 0x4a5c38, g2: 0x7c8658 }, water: { y: -1.7, color: 0x0e2438 }, mist: 0.1, clouds: 0.2, night: 1, grade: { ex: 1.9, sat: 0.86, tint: [0.9, 0.98, 1.14], lo: [0.82, 0.96, 1.24], hi: [0.98, 1, 1.04] } }),
  // the same night out on the plain, with smoke in the air
  plain: mix({ sky: { zen: 0x1c2844, hor: 0x5c5a70, gnd: 0x2c2c38, sun: 0xb4c6ee, c1: 0x262a3a, c2: 0x6a6c88, cloud: 0.5, elev: 42, az: 168, power: 3.6, amb: 1.7, haze: 0.002, star: 0.6 }, ground: { uG1: 0x4a4e30, uG2: 0x7c7a50, uPatch: 0.6 }, flora: { g1: 0x5c5c38, g2: 0x8a8658 }, water: { y: -1.7, color: 0x0e2438 }, weather: { kind: 3, color: 0xff7a28, count: 90, glow: 3 }, mist: 0.1, clouds: 0.2, night: 1, war: 0.25, grade: { ex: 1.85, sat: 0.9, tint: [0.94, 0.98, 1.1], lo: [0.86, 0.96, 1.2], hi: [1.02, 1, 1] } }),
  // early morning with fog in the low ground
  dawn: mix({ sky: { zen: 0x6c86a8, hor: 0xe8c8b0, sun: 0xffd6b0, c1: 0xa29aa4, c2: 0xffe8dc, cloud: 0.5, elev: 30, az: 20, power: 3.7, amb: 0.95, haze: 0.0026 }, flora: { g2: 0x8c9460, t2: 0x64783c }, mist: 0.16, clouds: 0.4, grade: { ex: 1.3, sat: 0.96, tint: [1.02, 1, 1] } }),
  // a wide dry field under a tall bright sky
  field: mix({ sky: { zen: 0x356cb0, hor: 0xdce2dc, cloud: 0.3, elev: 48, az: 140, power: 5.0 }, ground: { uG1: 0x565c30, uG2: 0x9a9258, uD1: 0x6a563c, uD2: 0xa08864, uPatch: 0.56 }, flora: { g1: 0x7c783c, g2: 0xb8a862, t1: 0x3e5228, t2: 0x707c3e }, war: 0.2, grade: { ex: 1.18, sat: 1.0, tint: [1.01, 1, 0.99] } }),
  // a storm moving off over the river
  storm: mix({ sky: { zen: 0x4c5c70, hor: 0xa8b4b8, sun: 0xe8e6dc, c1: 0x5c6874, c2: 0xb8c2c6, cloud: 0.9, elev: 38, az: 150, power: 2.5, amb: 1.05, haze: 0.0024 }, ground: { uG1: 0x324a28, uG2: 0x627644, uWet: 0.4 }, weather: { kind: 1, color: 0xc8d4dc, count: 900 }, mist: 0.14, clouds: 0.35, grade: { ex: 1.14, sat: 0.92, tint: [0.97, 1, 1.03] } }),
  // yellow grass and a low gold sun
  gold: mix({ sky: { zen: 0x5a7ca8, hor: 0xf0d090, sun: 0xffd27c, c1: 0xb09878, c2: 0xfff0c8, cloud: 0.4, elev: 30, az: 166, power: 4.3, amb: 0.95 }, ground: { uG1: 0x666230, uG2: 0xb09c50, uD1: 0x6c5234, uD2: 0xa8845a, uPatch: 0.6 }, flora: { g1: 0x9a8a38, g2: 0xd0b458, t1: 0x5c6428, t2: 0xa08a38 }, grade: { ex: 1.25, sat: 1.05, tint: [1.03, 1, 0.97] } }),
};
const PLACE = { 'Mill Road crossing': 'mill', 'Valley woods': 'mill', 'Quarry ridge': 'quarry', 'Old rail yard': 'yard', 'Burned forest': 'burnt', 'The Mothership crater': 'crater', 'Harlan Fort': 'crater', 'Blackwater Woods': 'night', 'Harlan road': 'dawn', 'The launch field': 'field', 'Harlan river': 'storm', 'The launch field at night': 'plain', 'The gold meadows': 'gold' };
export const lookOf = place => LOOKS[PLACE[place] || 'valley'];
