// Gold Fever. The Army, battle 3. Its name, goal and map size are in index.js.
export default {
  seed: 135,
  enemy: 1, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  start: { res: { a: 400, b: 500, c: 200 }, units: { engineer: 4, rifleman: 1, gunner: 2, officer: 1 }, bldg: ['hq'] },
  enemyStart: { bldg: ['ark', 'genelab', 'habitat', 'smelter', 'mast'], units: { grey: 2, slothcat: 2, mole: 3 } },
  story: [
    'The aliens are stripping the gold out of the quarry, and they never stop at one hill.',
    'Upgrade your camp to a Field Base, build a Motor Pool and bring jeeps.',
    'Destroy their Landing Ark to stop the mining.',
  ],
};
