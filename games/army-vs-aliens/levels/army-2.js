// Hold the Mill Road. The Army, battle 2. Its name, goal and map size are in index.js.
export default {
  seed: 118,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  start: { res: { a: 400, b: 450, c: 150 }, units: { engineer: 4, rifleman: 2, gunner: 1, officer: 1 }, bldg: ['hq', 'barracks', 'tent'] },
  enemyStart: { bldg: ['ark', 'genelab', 'habitat'], units: { slothcat: 2, grey: 1, mole: 3 } },
  story: [
    'Refugees from the valley are coming down the Mill Road.',
    'The aliens want that road. Dig in with sandbags and towers.',
    'Hold for eight minutes until the convoy is through.',
  ],
};
