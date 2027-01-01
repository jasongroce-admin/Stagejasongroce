// Shut the Doors. The Army, battle 14: three landers keep dropping troops until somebody breaks them. Its name, goal and map size are in index.js.
export default {
  seed: 419, map: { river: false, open: [[0.11, 0.18, 8], [0.85, 0.15, 8], [0.6, 0.9, 8]], home: [0.5, 0.52], foe: [0.86, 0.14], roads: [[[0.5, 0.52], [0.14, 0.2]], [[0.5, 0.52], [0.86, 0.14]], [[0.5, 0.52], [0.62, 0.92]]] },
  enemy: 0, // there is no enemy base here, only the landers
  enemyLvl: 1, // the step its base has reached
  army: 1, // how big an army the computer builds up to
  hero: 'Major',
  keep: 'hq', // lost when this falls
  start: { res: { a: 1300, b: 1300, c: 800 }, units: { engineer: 12, rifleman: 10, gunner: 5, rocket: 4, medic: 3, sniper: 2, flamer: 2, tank: 1, officer: 1 }, bldg: ['hq', 'barracks', 'barracks', 'motor', 'workshop', 'depot', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'tent', 'farm', 'farm', 'tower', 'tower', 'laser', 'mortar', 'shield'] },
  startLvl: 3,
  enemyStart: { bldg: [], units: [] },
  // what a stage can be: js/quest.js and js/errands.js
  stages: [
    { t: 'smash', tag: 'door', goal: 'Break the three landers', mark: 'Lander', say: 'Each lander drops a fresh pack about once a minute, a little bigger every time. Hold the middle, pick one, and go. With every door you shut, the rest gets easier.' },
  ],
  camps: [
    { at: [0.15, 0.2], bldg: ['ark', 'mast', 'mast'], tag: 'door', drops: { first: 50, every: 62, units: { slothcat: 6, grey: 2 } }, hp: 3200, units: { grey: 12, slothcat: 8, toad: 4, reptile: 2 } },
    { at: [0.86, 0.15], bldg: ['ark', 'prism', 'burrow'], tag: 'door', drops: { first: 75, every: 68, units: { grey: 5, toad: 3, reptile: 2 } }, hp: 3600, units: { grey: 13, reptile: 5, toad: 4, newt: 2, tortoise: 1 } },
    { at: [0.62, 0.9], bldg: ['ark', 'mast', 'burrow'], tag: 'door', drops: { first: 105, every: 80, units: { tortoise: 1, grey: 5, newt: 1 } }, hp: 4000, units: { grey: 13, toad: 5, tortoise: 2, shrimp: 1, reptile: 3 } },
  ],
  tips: [
    'Put your Shield Generator, Laser Turret and Mortar Pit where the three roads meet. They buy you time to build an army.',
    'Go for one lander with everything you have. Two small attacks are worth less than one big one.',
    'The workshop has Plasma Rounds now. Press the button there as soon as you can pay for it.',
  ],
  story: [
    'Three landers came down in the orchards this morning, among the red leaves, and their doors have not closed since.',
    'They walk out in rows, pick up a rifle from a rack, and come this way. Nobody knows how many are left inside.',
    'You are standing exactly in the middle, Major. Somebody had to. Shut those doors, one after the other.',
  ],
  won: 'The last door falls in, and the orchard is so quiet that you can hear apples drop. Now there is only one ship left, and it is landing where it all began.',
};
