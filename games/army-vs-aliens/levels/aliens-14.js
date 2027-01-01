// Three Clocks. The aliens, battle 14: three rockets, each with a countdown of its own. Its name, goal and map size are in index.js.
export default {
  seed: 457, map: { river: false, homes: false, home: [0.16, 0.5], foe: [0.88, 0.5], roads: [[[0.16, 0.5], [0.4, 0.2]], [[0.16, 0.5], [0.56, 0.84]], [[0.16, 0.5], [0.5, 0.5], [0.74, 0.3], [0.88, 0.5]]] },
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 3, // the step its base has reached
  army: 46, // how big an army the computer builds up to
  start: { res: { a: 1400, b: 1100, c: 700 }, units: { mole: 12, grey: 10, slothcat: 7, toad: 4, reptile: 4, newt: 2, jelly: 3, tortoise: 1, mammoth: 1, nordic: 1, vael: 1 }, bldg: ['ark', 'genelab', 'genelab', 'works', 'splicer', 'smelter', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'habitat', 'vats', 'vats', 'prism'] },
  startLvl: 3,
  enemyStart: { bldg: ['hq', 'barracks', 'motor', 'workshop', 'tower', 'laser', 'shield', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent'], units: { engineer: 6, rifleman: 8, gunner: 3, rocket: 3, medic: 1, tank: 1 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'race', tag: 'rocket', goal: 'Destroy the rockets', times: [270, 480, 690], max: 1, late: 'A rocket is away! You cannot lose another one', lost: 'Two rockets got away. They know the way to your home now.', say: 'Three rockets, three clocks. The nearest one leaves first, in four and a half minutes. Only one of them may get away.' },
    { t: 'smash', type: 'hq', say: 'No more rockets. They are all still here, and now they have nowhere to go.', arrive: { at: [0.24, 0.5], units: { mammoth: 1, tortoise: 1, grey: 6, toad: 3, reptile: 3 } } },
  ],
  camps: [
    { at: [0.41, 0.19], bldg: ['launch', 'tower', 'bunker'], tag: 'rocket', name: 'North rocket', units: { rifleman: 9, gunner: 3, rocket: 1 } },
    { at: [0.57, 0.83], bldg: ['launch', 'tower', 'laser'], tag: 'rocket', name: 'South rocket', units: { rifleman: 9, gunner: 3, rocket: 3, flamer: 1 }, answer: { units: { bike: 4, rifleman: 4 }, from: [0.84, 0.8] } },
    { at: [0.74, 0.28], bldg: ['launch', 'shield', 'laser'], tag: 'rocket', name: 'East rocket', units: { rifleman: 9, gunner: 3, rocket: 3, railgun: 1, flamer: 1 }, answer: { units: { tank: 1, rifleman: 5 }, from: [0.9, 0.3] } },
  ],
  tips: [
    'The clock over each ring shows when that rocket leaves. Go north first, and go now.',
    'Keep building while your army is away. You need fresh troops for the second rocket before the first one burns.',
  ],
  story: [
    'The humans found something in the ice besides old bones: a map. The way from star to star, back to the place where the Collectors come from.',
    'They have copied it three times, and each copy sits in the nose of a rocket on the salt flats.',
    'If two get away, they will find us at home. So no sleep, Vael, and no mercy for rockets.',
  ],
  won: 'Salt and ash come down like snow. Vael finds the last copy of the map in the wreck and looks at it for a while. There is a small green valley on it, marked with a cross.',
};
