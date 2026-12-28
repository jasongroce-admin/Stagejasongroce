// First Landing. The aliens, battle 1. Its name, goal and map size are in index.js.
export default {
  seed: 106,
  enemy: 0, // how strong the computer plays, 0 to 3
  enemyLvl: 1, // the step its base has reached
  start: { res: { a: 300, b: 300, c: 100 }, units: { mole: 3, grey: 1, slothcat: 1, vael: 1 }, bldg: ['ark'] },
  enemyStart: { bldg: ['hq'], units: { rifleman: 2, engineer: 2 } },
  story: [
    'The home world is running dry. This green one is full of gold.',
    'You are Vael, the eldest Grey, and the landing is yours to lead.',
    'A small human camp is close. Set your moles to work, raise troops, and clear it.',
  ],
};
