// Light, land, plants, weather and picture grade of each kind of battlefield in the realistic look.
// Ground colours: g grass, d dirt, r rock (a dark and a light shade of each). patch: higher means less bare earth.
const sky = { zen: 0x3f74ae, hor: 0xd3dbdc, gnd: 0x7d7a56, sun: 0xfff0d6, c1: 0x97a3ae, c2: 0xffffff, cloud: 0.45, elev: 44, az: 14, power: 3.9, amb: 0.8, haze: 0.0011 };
const land = { g1: 0x465a2a, g2: 0x84894a, d1: 0x57432e, d2: 0x8d7050, r1: 0x5d574c, r2: 0x958c7c, patch: 0.68, wet: 0, snow: 0 };
const flora = { tree: 'leaf', t1: 0x3a5628, t2: 0x6c8440, bark: 0x4a3a2c, grass: 9000, b1: 0x5a6c34, b2: 0x97995a, rocks: 130, rock: 0x928b80 };
const make = (o) => ({ grade: { ex: 1.05, sat: 1.0, tint: [1, 1, 1] }, clouds: 0.75, mist: 0.13, wind: 1.2, war: 0.12, ...o, sky: { ...sky, ...o.sky }, land: { ...land, ...o.land }, flora: { ...flora, ...o.flora } });
export const LOOKS = {
  // the Russian and Polish plain in summer: ripe grass, big sky
  steppe: make({ land: { g1: 0x55602c, g2: 0xa09a56, patch: 0.66 }, flora: { b1: 0x74773a, b2: 0xb3a865, t1: 0x3d5729, t2: 0x78873f }, sky: { sun: 0xffedcc, elev: 42 } }),
  bocage: make({ land: { g1: 0x3c5626, g2: 0x748544, patch: 0.74 }, flora: { grass: 12000, t1: 0x31502a, t2: 0x5f7c3b, b1: 0x4c6a30, b2: 0x8a9a55 }, mist: 0.18, sky: { cloud: 0.55 } }),
  // a grey June morning on the Channel
  beach: make({ sky: { zen: 0x5f7c98, hor: 0xc9d2d6, sun: 0xfff2e0, c1: 0x7f8c98, c2: 0xe8ecee, cloud: 0.7, power: 3.2, amb: 1.0, haze: 0.0016 }, land: { g1: 0x47592c, g2: 0x7d874c, sand: 0xc2ae84, patch: 0.66 }, water: 0x1f3a40, grade: { ex: 1.08, sat: 0.96, tint: [0.99, 1, 1.02] }, mist: 0.25 }),
  // Sicily: strong sun, dry grass, pale stone
  beachdry: make({ sky: { zen: 0x2f6cb4, hor: 0xe2e0d2, sun: 0xffeccb, cloud: 0.25, elev: 52, power: 4.3 }, land: { g1: 0x6b6b38, g2: 0xb0a266, d1: 0x7a6242, d2: 0xb39a70, r1: 0x857c68, r2: 0xc4b89c, sand: 0xd2bd8e, patch: 0.55 }, flora: { tree: 'olive', t1: 0x55633a, t2: 0x8a9462, b1: 0x8a8448, b2: 0xc2b476, rocks: 220, rock: 0xb8ac94 }, water: 0x12414e, mist: 0.05 }),
  desert: make({ sky: { zen: 0x3c78b8, hor: 0xeadcc0, sun: 0xffe9c4, cloud: 0.18, elev: 50, power: 4.4, amb: 0.85, haze: 0.0016 }, land: { g1: 0xa98a5a, g2: 0xc9ab78, d1: 0xa58658, d2: 0xc8a874, r1: 0x8c7452, r2: 0xc2a67c, patch: 0.5, dune: 1 }, flora: { tree: 'palm', t1: 0x56682f, t2: 0x8a9350, bark: 0x6d5a40, grass: 1600, b1: 0x8f8450, b2: 0xc4b278, rocks: 320, rock: 0xb09468 }, weather: { kind: 4, color: 0xe2c898, count: 500 }, clouds: 0.35, mist: 0, wind: 2.6 }),
  // the Ardennes at Christmas: low sun, blue shadows
  snow: make({ sky: { zen: 0x5d7fa6, hor: 0xd8dfe6, gnd: 0xb4bcc6, sun: 0xffe9d2, c1: 0x8d9aaa, c2: 0xeef2f6, cloud: 0.6, elev: 30, power: 3.0, amb: 0.82, haze: 0.002 }, land: { g1: 0x4b5134, g2: 0x7d7a54, d1: 0x4a3d30, d2: 0x786654, snow: 0.86, patch: 0.6 }, flora: { tree: 'pine', t1: 0x2a4028, t2: 0x4a5f3c, grass: 2200, b1: 0x7b7350, b2: 0xaca27a }, weather: { kind: 2, color: 0xffffff, count: 1100 }, grade: { ex: 0.92, sat: 0.96, tint: [0.99, 1, 1.03] }, mist: 0.185 }),
  snowcity: make({ sky: { zen: 0x6f8196, hor: 0xc4cbd2, gnd: 0xa4abb2, sun: 0xffe6cc, c1: 0x7a8694, c2: 0xd5dbe0, cloud: 0.8, elev: 32, power: 2.8, amb: 0.9, haze: 0.003 }, land: { g1: 0x55543e, g2: 0x76715a, d1: 0x453c33, d2: 0x6e6154, snow: 0.62, patch: 0.45 }, flora: { tree: 'bare', bark: 0x2e2823, grass: 500, rocks: 60 }, weather: { kind: 2, color: 0xffffff, count: 1500 }, war: 0.7, grade: { ex: 1.0, sat: 0.9, tint: [0.99, 1, 1.03] }, mist: 0.18 }),
  // smoke over a broken city
  city: make({ sky: { zen: 0x66788c, hor: 0xc6c2b8, sun: 0xffe6c4, c1: 0x7f8488, c2: 0xd8d4cc, cloud: 0.72, elev: 38, power: 3.2, amb: 0.95, haze: 0.0032 }, land: { g1: 0x545638, g2: 0x7c7a54, d1: 0x4c4238, d2: 0x7c6e5e, patch: 0.42 }, flora: { tree: 'bare', bark: 0x352c25, grass: 2200, rocks: 60 }, war: 0.65, grade: { ex: 1.1, sat: 0.92, tint: [1.01, 1, 0.98] } }),
  mountain: make({ sky: { zen: 0x3a6eaa, hor: 0xd4dce0, cloud: 0.5, elev: 40 }, land: { g1: 0x545c34, g2: 0x8f8a58, d1: 0x65543c, d2: 0x9a8262, r1: 0x6d675c, r2: 0xaaa293, patch: 0.6 }, flora: { tree: 'olive', t1: 0x4a5a34, t2: 0x7d8854, rocks: 300, rock: 0x9b9488 }, mist: 0.18 }),
  jungle: make({ sky: { zen: 0x4d82a8, hor: 0xd2dcd4, sun: 0xfff0d0, cloud: 0.6, elev: 50, power: 3.8, amb: 0.88, haze: 0.0024 }, land: { g1: 0x2f4a20, g2: 0x5f7a38, d1: 0x4e3a28, d2: 0x7d5f42, patch: 0.74, wet: 0.3 }, flora: { tree: 'palm', t1: 0x33521f, t2: 0x6c8a3a, bark: 0x5d4c38, grass: 13000, b1: 0x3f5f26, b2: 0x7d9648, scrub: 1 }, mist: 0.2, grade: { ex: 1.1, sat: 1.0, tint: [1.01, 1, 0.98] } }),
  // Iwo Jima: black ash and sulphur haze
  volcanic: make({ sky: { zen: 0x5c7a94, hor: 0xcfcfc4, sun: 0xffeccc, cloud: 0.5, elev: 42, power: 3.7, amb: 0.92, haze: 0.002 }, land: { g1: 0x4c4c34, g2: 0x73704e, d1: 0x35302c, d2: 0x5c544c, r1: 0x3b3632, r2: 0x6e665e, sand: 0x3f3a36, patch: 0.4 }, flora: { tree: 'scrub', t1: 0x46532c, t2: 0x74794a, grass: 2600, b1: 0x5c5c3a, b2: 0x8a8558, rocks: 320, rock: 0x4a4541 }, water: 0x16343f, grade: { ex: 1.2, sat: 0.98, tint: [1, 1, 1] } }),
};
export const lookOf = (theme) => LOOKS[theme] || LOOKS.steppe;
