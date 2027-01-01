// Breaker's Yard. The Army, battle 4. Its name, goal and map size are in index.js.
export default {
  seed: 152,
  enemy: 2, // how strong the computer plays, 0 to 3
  enemyLvl: 2, // the step its base has reached
  start: { res: { a: 500, b: 600, c: 300 }, units: { engineer: 5, rifleman: 3, gunner: 2, rocket: 2, medic: 1, officer: 1 }, bldg: ['hq', 'barracks', 'tent', 'tower'] },
  enemyStart: { bldg: ['ark', 'genelab', 'habitat', 'habitat', 'works', 'mast', 'mast'], units: { octopus: 2, cow: 1, grey: 1, toad: 1, slothcat: 2, mole: 3 } },
  story: [
    'Something with eight arms is swinging rail girders through our lines.',
    'Rifles barely scratch it. Rocket troopers can stop it. And if you see a lone cow, shoot it.',
    'Clear the rail yard of every alien building.',
  ],
};
