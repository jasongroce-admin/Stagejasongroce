// The Nursery. The aliens, battle 11: look after three hatching pools at once. Its name, goal and map size are in index.js.
export default {
  seed: 367, map: { river: false, homes: false, open: [[0.42, 0.22, 7], [0.47, 0.51, 7], [0.42, 0.79, 7]], home: [0.2, 0.52], foe: [0.87, 0.5], roads: [[[0.2, 0.52], [0.42, 0.24], [0.66, 0.1], [0.87, 0.5]], [[0.2, 0.52], [0.46, 0.52], [0.87, 0.5]], [[0.2, 0.52], [0.42, 0.8], [0.66, 0.92], [0.87, 0.5]]] },
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 30, // how big an army the computer builds up to
  start: { res: { a: 1300, b: 1000, c: 500 }, units: { mole: 12, grey: 8, slothcat: 4, toad: 2, reptile: 2, newt: 1, jelly: 3, shrimp: 1, tortoise: 1, vael: 1 }, bldg: ['ark', 'genelab', 'genelab', 'works', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat'] },
  startLvl: 2,
  enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tower', 'laser', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 6, rifleman: 6, gunner: 2, rocket: 2, medic: 1 } },
  posts: [
    { at: [0.42, 0.22], bldg: ['vats', 'prism'], hp: 1700, name: 'North pool', units: { grey: 4, toad: 1 } },
    { at: [0.47, 0.51], bldg: ['vats', 'mast'], hp: 1700, name: 'Middle pool', units: { grey: 4, toad: 1 } },
    { at: [0.42, 0.79], bldg: ['vats', 'prism'], hp: 1700, name: 'South pool', units: { grey: 4, toad: 1 } },
  ],
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'guard', calm: 1, goal: 'Guard the pools until the young hatch', need: 2, time: 360, lost: 'Two of the three pools are gone.', say: 'They come for one pool at a time. Watch the small map, keep a strong group in the middle, and put a Prism Coral or a Barnacle Mortar beside each pool.',
      waves: { first: 60, every: 52, from: [[0.68, 0.04], [0.74, 0.5], [0.68, 0.96]], mix: [{ rifleman: 4 }, { rifleman: 5, gunner: 1 }, { bike: 4, rifleman: 3 }, { rifleman: 6, rocket: 2 }, { jeep: 2, rifleman: 4 }, { rifleman: 6, gunner: 2, flamer: 1 }, { tank: 1, rifleman: 5 }, { railgun: 1, rifleman: 5, gunner: 1 }, { tank: 1, rifleman: 5, flamer: 1 }] } },
    { t: 'smash', type: 'hq', say: 'They have hatched, and the big ones have come down to the water to see. They all know who did this. Finish it.', arrive: { at: [0.47, 0.51], units: { slothcat: 12, newt: 2, hound: 6, toad: 3, tortoise: 2, giant: 1 } } },
  ],
  tips: [
    'A ring on the small map shows each pool. The arrow at the edge of the screen shows where they come from.',
    'Jump between places: press H for the ark, or click the small map.',
  ],
  story: [
    'There is one warm world on the way home, all palms and white sand, and the young have always been raised there.',
    'The humans followed the ark. They are on the beach now, and they do not know what the pools are. Or perhaps they do.',
    'The eggs need six more minutes. Keep at least two of the three pools, Vael.',
  ],
  won: 'The young sleep in a pile on the warm sand. Something small and very sharp is chewing on a Command Post sign.',
};
