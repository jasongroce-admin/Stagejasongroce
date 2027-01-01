// Hold the Woods. The aliens, battle 2. Its name, goal and map size are in index.js.
export default {
  seed: 123,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  start: { res: { a: 600, b: 600, c: 200 }, units: { mole: 6, slothcat: 5, grey: 6, toad: 4, jelly: 1, vael: 1 }, bldg: ['ark', 'genelab', 'habitat', 'vats', 'mast', 'mast'] },
  enemyStart: { bldg: ['hq', 'barracks', 'tent'], units: { rifleman: 2, gunner: 1, engineer: 3 } },
  story: [
    'The humans are angry. Their soldiers march on the landing site.',
    'Build storm masts and light fences.',
    'Hold for eight minutes while the ark refuels.',
  ],
};
