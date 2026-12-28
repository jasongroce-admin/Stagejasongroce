// Steel and Fire. The aliens, battle 4. Its name, goal and map size are in index.js.
export default {
  seed: 157,
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  start: { res: { a: 500, b: 600, c: 300 }, units: { mole: 5, grey: 2, octopus: 1, eel: 1, vael: 1 }, bldg: ['ark', 'genelab'] },
  enemyStart: { bldg: ['hq', 'barracks', 'tent', 'tent', 'motor', 'tower', 'tower'], units: { bike: 2, jeep: 1, rocket: 2, gunner: 1, rifleman: 2, engineer: 3 } },
  story: [
    'The humans bring machines that roll on iron.',
    'Storm eels stall their engines, and wheelhounds run down their trucks.',
    'Wipe out the rail yard.',
  ],
};
