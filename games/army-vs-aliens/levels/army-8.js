// The Road Out. The Army, battle 8: see a convoy across the river to the edge of the valley. Its name, goal and map size are in index.js.
export default {
  seed: 220, map: { vert: true, exit: [[0.72, 0.72], [0.985, 0.8]], by: 1 }, // the convoy's own road, over the middle bridge
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  army: 45, // how big an army the computer builds up to
  wave: -1, // its first attacks are one size smaller
  hero: 'Captain',
  start: { res: { a: 600, b: 650, c: 300 }, units: { engineer: 6, rifleman: 6, gunner: 2, rocket: 2, medic: 2, jeep: 1, officer: 1 }, bldg: ['hq', 'barracks', 'motor', 'tent', 'tent', 'tent'] },
  startLvl: 2,
  enemyStart: { bldg: ['ark', 'genelab', 'genelab', 'works', 'habitat', 'habitat', 'habitat', 'mast'], units: { mole: 4, grey: 5, slothcat: 5, toad: 2 } },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'army', n: 24, say: 'The trucks leave when you have people to send with them. Two nests sit on the road across the river, so a few rockets will help.' },
    { t: 'escort', units: { transport: 5 }, need: 3, hp: 420, to: 'the valley gate', say: 'They only drive while your troops walk beside them, and they stop when the enemy is close. Go ahead, clear the road, and watch the trees.',
      ambush: [{ at: 0.2, units: { slothcat: 8 } }, { at: 0.42, units: { slothcat: 6, grey: 5 }, left: 1 }, { at: 0.6, units: { hound: 6, slothcat: 4 } }, { at: 0.74, units: { slothcat: 6, grey: 3 }, both: 1 }, { at: 0.88, units: { grey: 7, toad: 3, reptile: 3, octopus: 1 }, left: 1 }] },
  ],
  camps: [
    { at: [0.63, 0.6], bldg: ['mast', 'burrow'], units: { grey: 7, toad: 3, slothcat: 3 } },
    { at: [0.84, 0.74], bldg: ['mast', 'mast', 'burrow'], units: { grey: 6, reptile: 4, toad: 3, eel: 1 } },
  ],
  story: [
    'Six hundred people have been living in the cellars under Harlan. The valley gate is open again, and five trucks will take them through.',
    'The road crosses the middle bridge and runs past two alien nests. The woods on both sides are not empty.',
    'Raise an escort, Captain. At least three trucks have to reach the gate.',
  ],
  won: 'The last truck rolls through the gate with its lights off. Somebody in the back is singing.',
};
