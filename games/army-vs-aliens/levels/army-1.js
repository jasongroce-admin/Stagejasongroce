// Landfall. The Army, battle 1. Its name, goal and map size are in index.js.
export default {
  seed: 101,
  enemy: 0, // how strong the computer plays, 0 to 3
  enemyLvl: 1, // the step its base has reached
  start: { res: { a: 300, b: 300, c: 100 }, units: { engineer: 3, rifleman: 2, officer: 1 }, bldg: ['hq'] },
  enemyStart: { bldg: ['ark'], units: { grey: 1, slothcat: 1, mole: 2 } },
  story: [
    'The sky over Harlan Valley split open three days ago. They came for our gold.',
    'Captain Reyes is dead, and the radio says you are in command now, Lieutenant.',
    'A small landing site sits past the old mill. Build a camp, train riflemen, and clear it out before it grows.',
  ],
};
